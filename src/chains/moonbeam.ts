import { TxnRow } from '../types';
import { ChainConfig, ChainKey } from './types';

interface EtherscanTx {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  nonce: string;
  blockHash: string;
  transactionIndex: string;
  from: string;
  to: string;
  value: string;
  gas: string;
  gasPrice: string;
  isError: string;
  txreceipt_status: string;
  input: string;
  contractAddress: string;
  cumulativeGasUsed: string;
  gasUsed: string;
  confirmations: string;
  methodId: string;
  functionName: string;
  tokenName?: string;
  tokenSymbol?: string;
  tokenDecimal?: string;
}

interface EtherscanResponse {
  status: string;
  message: string;
  result: EtherscanTx[] | string;
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const formatUnits = (value: string, decimals: number): string => {
  if (!value || value === '0') return '0';
  const val = BigInt(value);
  const divisor = BigInt(10 ** decimals);
  const integer = val / divisor;
  const remainder = val % divisor;
  
  if (remainder === 0n) return integer.toString();
  
  let fraction = remainder.toString().padStart(decimals, '0');
  fraction = fraction.replace(/0+$/, '');
  return `${integer}.${fraction}`;
};

const calculateFee = (gasUsed: string, gasPrice: string): string => {
  const used = BigInt(gasUsed);
  const price = BigInt(gasPrice);
  const feeWei = used * price;
  return formatUnits(feeWei.toString(), 18);
};

export const fetchEvmTransactions = async (
  address: string,
  chainId: number,
  chainKey: ChainKey,
  nativeSymbol: string
): Promise<TxnRow[]> => {
  const API_KEY = import.meta.env.VITE_MOONSCAN_API_KEY;
  if (!API_KEY) {
    throw new Error('Missing Moonscan API Key');
  }

  const fetchList = async (action: 'txlist' | 'tokentx'): Promise<EtherscanTx[]> => {
    let allTxs: EtherscanTx[] = [];
    // Use block-based pagination to bypass 10k transaction limit
    let endBlock = 99999999;
    let startBlock = 0;
    const offset = 1000; // Use larger batches for efficiency (up to 10k allowed by some plans, 1000 for free usually)
    let hasMore = true;

    while (hasMore) {
      let retries = 3;
      let success = false;
      let items: EtherscanTx[] = [];

      while (retries > 0 && !success) {
        try {
          const url = new URL('https://api.etherscan.io/v2/api');
          url.searchParams.append('chainid', chainId.toString());
          url.searchParams.append('module', 'account');
          url.searchParams.append('action', action);
          url.searchParams.append('address', address);
          url.searchParams.append('startblock', startBlock.toString());
          url.searchParams.append('endblock', endBlock.toString());
          url.searchParams.append('sort', 'desc'); // Fetch newest first
          url.searchParams.append('page', '1'); // Always page 1 of the block range
          url.searchParams.append('offset', offset.toString());
          url.searchParams.append('apikey', API_KEY);

          const response = await fetch(url.toString());
          const data: EtherscanResponse = await response.json();

          if (data.status === '1' && Array.isArray(data.result)) {
            items = data.result;
            success = true;
          } else if (data.message === 'No transactions found') {
            items = [];
            success = true;
            hasMore = false;
          } else {
             // Enhanced error logging
             const errorMsg = typeof data.result === 'string' ? data.result : data.message;
             console.warn(`EVM API error (${action}) for ${chainKey}:`, errorMsg);
             
             if (typeof errorMsg === 'string' && errorMsg.includes('Max rate limit reached')) {
                throw new Error('Rate limit');
             }
             if (data.message.includes('No transactions found')) {
                 items = [];
                 success = true;
                 hasMore = false;
             } else {
                 items = [];
                 success = true;
                 hasMore = false;
             }
          }
        } catch (error) {
          console.warn(`Attempt ${4 - retries} failed for ${chainKey} ${action}:`, error);
          retries--;
          if (retries === 0) {
            console.error(`Failed to fetch ${chainKey} ${action} after retries.`);
            hasMore = false; 
          }
          await wait(1000);
        }
      }

      if (items.length > 0) {
        allTxs = [...allTxs, ...items];
        
        // Find the lowest block number in this batch
        const oldestBlockInBatch = parseInt(items[items.length - 1].blockNumber);
        
        // If we received fewer items than requested, we are done
        if (items.length < offset) {
          hasMore = false;
        } else {
          // Move the window: set endBlock to the oldest block we just fetched.
          // Since Etherscan sorts desc, we want to fetch things *older* than or equal to this block.
          // WARNING: This might re-fetch the transactions in this block.
          // Deduplication is handled by txMap in the parent function.
          // To avoid infinite loops if a block has > offset transactions (rare but possible),
          // we should check if endBlock is changing.
          
          if (endBlock === oldestBlockInBatch) {
              // We are stuck in a massive block? 
              // If we can't go deeper, we have to stop or decrement.
              // If we decrement, we miss the rest of the block.
              // For now, let's just decrement to avoid infinite loop.
              endBlock = oldestBlockInBatch - 1;
          } else {
              endBlock = oldestBlockInBatch;
          }

          if (endBlock <= startBlock) {
              hasMore = false;
          }
        }
      } else {
        hasMore = false;
      }
      
      await wait(200);
    }
    return allTxs;
  };

  const [normalTxs, tokenTxs] = await Promise.all([
    fetchList('txlist'),
    fetchList('tokentx')
  ]);

  const txMap = new Map<string, TxnRow>();

  // Process Normal Txs
  normalTxs.forEach(tx => {
    if (tx.isError === '1') return;

    const isSent = tx.from.toLowerCase() === address.toLowerCase();
    const fee = isSent ? calculateFee(tx.gasUsed, tx.gasPrice) : null;
    const amount = formatUnits(tx.value, 18);
    const hasValue = tx.value !== '0';

    // Base row from normal tx
    const row: TxnRow = {
      chain: chainKey,
      date: new Date(parseInt(tx.timeStamp) * 1000).toISOString(),
      receivedQty: (isSent || !hasValue) ? null : amount,
      receivedCurrency: (isSent || !hasValue) ? null : nativeSymbol,
      sentQty: (isSent && hasValue) ? amount : null,
      sentCurrency: (isSent && hasValue) ? nativeSymbol : null,
      feeQty: fee,
      feeCurrency: isSent ? nativeSymbol : null,
      txHash: tx.hash,
      from: tx.from,
      to: tx.to,
      blockNumber: parseInt(tx.blockNumber),
      notes: isSent ? `To: ${tx.to}` : `From: ${tx.from}`,
      tag: isSent ? 'Send' : 'Receive',
    };

    // Refine tag/notes if it's a contract call with 0 value
    if (tx.input !== '0x' && !hasValue) {
        row.notes = 'Contract Interaction';
        row.tag = 'Contract';
    }

    txMap.set(tx.hash, row);
  });

  // Process/Merge Token Txs
  tokenTxs.forEach(tx => {
     const isSent = tx.from.toLowerCase() === address.toLowerCase();
     const decimals = tx.tokenDecimal ? parseInt(tx.tokenDecimal) : 18;
     const amount = formatUnits(tx.value, decimals);
     const symbol = tx.tokenSymbol || 'Unknown';

     const existing = txMap.get(tx.hash);

     if (existing) {
         // Update existing row
         // If we are sending token, override sentQty/Currency
         if (isSent) {
             existing.sentQty = amount;
             existing.sentCurrency = symbol;
             existing.tag = 'Send';
             existing.notes = `To: ${tx.to}`;
         } else {
             // Receiving token
             existing.receivedQty = amount;
             existing.receivedCurrency = symbol;
             existing.tag = 'Receive';
             existing.notes = `From: ${tx.from}`;
         }
     } else {
         // Create new row
         txMap.set(tx.hash, {
             chain: chainKey,
             date: new Date(parseInt(tx.timeStamp) * 1000).toISOString(),
             receivedQty: isSent ? null : amount,
             receivedCurrency: isSent ? null : symbol,
             sentQty: isSent ? amount : null,
             sentCurrency: isSent ? symbol : null,
             feeQty: null, // Fee usually in normal tx, if missing here, assume 0 or paid by other
             feeCurrency: null,
             txHash: tx.hash,
             from: tx.from,
             to: tx.to,
             blockNumber: parseInt(tx.blockNumber),
             notes: isSent ? `To: ${tx.to}` : `From: ${tx.from}`,
             tag: isSent ? 'Send' : 'Receive',
         });
     }
  });

  return Array.from(txMap.values()).sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
};

export const moonbeamChain: ChainConfig = {
  key: 'moonbeam',
  name: 'Moonbeam',
  nativeSymbol: 'GLMR',
  badgeClasses: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300',
  fetcher: (address) => fetchEvmTransactions(address, 1284, 'moonbeam', 'GLMR'),
};
