import { TxnRow } from '../types';
import { ChainConfig } from './types';

const RONIN_API_KEY = import.meta.env.VITE_RONIN_API_KEY || '';

interface RoninTx {
  transactionHash: string;
  blockNumber: number;
  from: string;
  to: string;
  value: string; // Hex string
  gasUsed: number;
  gasPrice: string; // Hex string
  blockTime: number; // Unix timestamp in seconds
  input: string;
  status: number; // 1 for success
}

interface RoninTokenTransfer {
  transactionHash: string;
  blockNumber: number;
  from: string;
  to: string;
  value: string; // Decimal string or raw integer string? Docs show "1", "35". Usually raw units.
  tokenStandard: 'ERC20' | 'ERC721' | 'ERC1155';
  tokenSymbol?: string; // Might be missing
  tokenName?: string;   // Might be missing
  decimals: number;
  contractAddress: string;
  blockTime: number;
}

interface RoninResponse<T> {
  result: {
    items: T[];
    paging: {
      nextCursor: string | null;
    };
  };
}

const RON_DECIMALS = 18;

const formatValue = (value: string, decimals: number): string => {
  if (!value || value === '0') return '0';
  try {
    // Value from token transfers might be decimal string or integer string.
    // If it contains '.', it's already formatted? No, usually APIs return raw integer as string.
    // But docs example showed "1", "35".
    // Let's assume raw integer string.
    
    // Handle hex if it starts with 0x
    const valBig = value.startsWith('0x') ? BigInt(value) : BigInt(value);
    
    if (valBig === 0n) return '0';
    
    if (decimals === 0) return valBig.toString();

    const divisor = BigInt(10 ** decimals);
    const integerPart = valBig / divisor;
    const remainder = valBig % divisor;
    
    let decimalPart = remainder.toString().padStart(decimals, '0');
    // Remove trailing zeros
    decimalPart = decimalPart.replace(/0+$/, '');
    
    if (decimalPart.length > 0) {
      return `${integerPart}.${decimalPart}`;
    }
    return integerPart.toString();
  } catch (e) {
    console.error('Error formatting value:', value, decimals, e);
    return '0';
  }
};

const formatRon = (weiHex: string): string => formatValue(weiHex, RON_DECIMALS);

const calculateFee = (gasUsed: number, gasPriceHex: string): string => {
  try {
    const gasPrice = BigInt(gasPriceHex || '0x0');
    const feeWei = BigInt(gasUsed) * gasPrice;
    return formatValue(feeWei.toString(), RON_DECIMALS);
  } catch (e) {
    return '0';
  }
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchAllPages = async <T>(
  endpointPath: string, 
  params: Record<string, string> = {}
): Promise<T[]> => {
  let allItems: T[] = [];
  let cursor: string | null = null;
  let hasMore = true;
  const limit = 100;

  // Safety break removed
  // let pageCount = 0;
  // const MAX_PAGES = 50; 

  if (!RONIN_API_KEY) {
    throw new Error('Missing Ronin API Key. Please configure VITE_RONIN_API_KEY in .env file.');
  }

  while (hasMore) {
    let retries = 3;
    let success = false;
    let data: RoninResponse<T> | null = null;

    while (retries > 0 && !success) {
      try {
        const headers: Record<string, string> = {
          'Accept': 'application/json',
        };
        if (RONIN_API_KEY) {
          headers['X-API-KEY'] = RONIN_API_KEY;
        }

        const url = new URL(`https://api-gateway.skymavis.com/skynet/ronin/web3/v2${endpointPath}`);
        url.searchParams.append('limit', limit.toString());
        if (cursor) {
          url.searchParams.append('cursor', cursor);
        }
        Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, v));

        const response = await fetch(url.toString(), {
          method: 'GET',
          headers,
        });

        if (!response.ok) {
          throw new Error(`Ronin API error: ${response.status} ${response.statusText}`);
        }

        data = await response.json();
        success = true;

      } catch (error) {
        console.warn(`Attempt ${4 - retries} failed for Ronin fetch (${endpointPath}):`, error);
        retries--;
        if (retries === 0) {
          console.error(`Failed to fetch Ronin data (${endpointPath}) after multiple attempts.`);
          throw error;
        }
        await wait(1500);
      }
    }

    if (data && data.result && data.result.items) {
      const items = data.result.items;
      if (items.length > 0) {
        allItems = [...allItems, ...items];
        
        if (data.result.paging && data.result.paging.nextCursor) {
          cursor = data.result.paging.nextCursor;
        } else {
          hasMore = false;
        }
      } else {
        hasMore = false;
      }
    } else {
      hasMore = false;
    }
    
    // pageCount++; // No longer needed
  }
  
  return allItems;
};

const fetchRoninTransactions = async (address: string): Promise<TxnRow[]> => {
  // 1. Fetch Normal Txs and Token Transfers in parallel
  const [normalTxs, tokenTransfers] = await Promise.all([
    fetchAllPages<RoninTx>(`/accounts/${address}/txs`),
    fetchAllPages<RoninTokenTransfer>(`/accounts/${address}/tokens/transfers`)
  ]);

  // 2. Filter Token Transfers for ERC20 only
  const erc20Transfers = tokenTransfers.filter(t => t.tokenStandard === 'ERC20');

  // 3. Merge by Transaction Hash
  const txMap = new Map<string, Partial<TxnRow>>();

  // Helper to get or create entry
  const getEntry = (hash: string, date: string, block: number, from: string, to: string) => {
    if (!txMap.has(hash)) {
      txMap.set(hash, {
        chain: 'ronin',
        txHash: hash,
        date: date,
        blockNumber: block,
        from: from, // Default, might be overwritten if current view is token specific
        to: to,
        // Initialize nulls
        sentQty: null, sentCurrency: null,
        receivedQty: null, receivedCurrency: null,
        feeQty: null, feeCurrency: null
      });
    }
    return txMap.get(hash)!;
  };

  // Process Normal Txs (Source of Truth for Fee and Native Transfers)
  normalTxs.forEach(tx => {
    // Filter failed txs
    if (tx.status !== 1) return;

    const date = new Date(tx.blockTime * 1000).toISOString();
    const entry = getEntry(tx.transactionHash, date, tx.blockNumber, tx.from, tx.to);
    
    const isSent = tx.from.toLowerCase() === address.toLowerCase();
    
    // Fee (only for sent txs)
    if (isSent) {
      entry.feeQty = calculateFee(tx.gasUsed, tx.gasPrice);
      entry.feeCurrency = 'RON';
    }

    // Native RON Transfer Logic
    // Only consider simple transfers or where value > 0
    // If it's a contract call with value, it's a transfer.
    // If it's a contract call with 0 value (e.g. token transfer), we ignore value here.
    if (tx.value && tx.value !== '0x' && tx.value !== '0x0') {
      const amount = formatRon(tx.value);
      if (amount !== '0') {
        if (isSent) {
          entry.sentQty = amount;
          entry.sentCurrency = 'RON';
          entry.to = tx.to; // Ensure 'to' is correct for simple transfer
        } else if (tx.to.toLowerCase() === address.toLowerCase()) {
          entry.receivedQty = amount;
          entry.receivedCurrency = 'RON';
          entry.from = tx.from;
        }
      }
    }
  });

  // Process ERC20 Transfers
  erc20Transfers.forEach(tx => {
    const date = new Date(tx.blockTime * 1000).toISOString();
    
    // We might have an existing entry from Normal Txs
    // If so, we merge. If not, we create.
    // Note: 'from' and 'to' in token transfer might differ from tx origin (e.g. swap router)
    // But for TxnRow, 'from' and 'to' usually refer to the Tx initiator/recipient or the transfer sender/receiver.
    // For consistency with other chains, if we have a token transfer, we focus on that movement.
    
    let entry: Partial<TxnRow>;
    if (txMap.has(tx.transactionHash)) {
      entry = txMap.get(tx.transactionHash)!;
    } else {
      // Create new if strictly internal/token tx (though usually accompanied by normal tx)
      entry = getEntry(tx.transactionHash, date, tx.blockNumber, tx.from, tx.to);
    }

    const isSent = tx.from.toLowerCase() === address.toLowerCase();
    const isReceived = tx.to.toLowerCase() === address.toLowerCase();
    
    if (!isSent && !isReceived) return; // Irrelevant transfer in a relevant tx?

    const amount = formatValue(tx.value, tx.decimals);
    // Symbol fallback
    const symbol = tx.tokenSymbol || 'ERC20'; 

    if (isSent) {
      // If we already have a sentQty (e.g. RON), this might be a second transfer (batch?)
      // TxnRow only supports one sent field. We prioritize Token if RON is 0, or just overwrite?
      // Or maybe we prioritize the one with actual value?
      // For Swaps: Sent RON -> Recv Token. 
      // Sent: RON, Recv: Token. Perfect.
      
      // What if Sent Token A -> Recv Token B? (Swap tokens)
      // We set Sent = Token A. Recv = Token B. Perfect.
      
      // What if Sent Token A -> Sent Token B? (Batch send)
      // We can only show one. Overwrite or ignore?
      // Let's overwrite for now, or keep first? 
      // Usually keeping the first encountered is stable.
      if (!entry.sentQty) {
        entry.sentQty = amount;
        entry.sentCurrency = symbol;
        // Update 'to' to be the recipient of the token
        entry.to = tx.to;
      }
    }
    
    if (isReceived) {
      if (!entry.receivedQty) {
        entry.receivedQty = amount;
        entry.receivedCurrency = symbol;
        // Update 'from' to be the sender of the token
        entry.from = tx.from;
      }
    }
  });

  // Convert Map to Array and Finalize
  const results = Array.from(txMap.values())
    .filter(row => {
      // Filter out rows with no value transfer AND no fee?
      // Actually, we want to see all relevant txs.
      // But if it's just an approval (value 0, no token transfer), we should show it if we have fee?
      // User said "Fetch Normal... and ERC20...".
      // If a Normal Tx has 0 value and no token transfer, it's likely a contract interaction (Vote, Approve).
      // If we want to hide "noise", we might filter.
      // But "Transaction count should closely match Ronin explorer". Explorer shows everything.
      // So we keep it.
      return true;
    })
    .map(row => {
      const isSent = row.from?.toLowerCase() === address.toLowerCase();
      // Generate Note/Tag
      let notes = row.notes;
      let tag = row.tag;
      
      if (!notes) {
        if (row.sentQty && row.receivedQty) {
          notes = `Swap ${row.sentQty} ${row.sentCurrency} -> ${row.receivedQty} ${row.receivedCurrency}`;
          tag = 'Swap';
        } else if (row.sentQty) {
          notes = `To: ${row.to}`;
          tag = 'Send';
        } else if (row.receivedQty) {
          notes = `From: ${row.from}`;
          tag = 'Receive';
        } else {
          notes = 'Contract Interaction';
          tag = 'Interaction';
        }
      }

      return {
        ...row,
        notes,
        tag
      } as TxnRow;
    });

  // Sort by date descending
  const finalResults = results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  console.log(`[Ronin] Returning ${finalResults.length} transactions (strictly 'ronin')`);
  return finalResults;
};

export const roninChain: ChainConfig = {
  key: 'ronin',
  name: 'Ronin',
  nativeSymbol: 'RON',
  badgeClasses: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  fetcher: fetchRoninTransactions,
};
