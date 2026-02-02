import { TxnRow } from '../types';
import { ChainConfig, ChainKey } from './types';

const SUBSCAN_API_KEY = (import.meta.env.VITE_SUBSCAN_API_KEY as string) || '';

interface SubscanTransfer {
  from: string;
  to: string;
  amount: string; // in Planck
  fee: string; // in Planck
  extrinsic_index: string;
  success: boolean;
  hash: string;
  block_timestamp: number; // Unix timestamp in seconds
  block_num: number;
}

interface SubscanResponse {
  code: number;
  message: string;
  data: {
    count: number;
    transfers: SubscanTransfer[] | null;
  };
}

const DOT_DECIMALS = 10;

const formatDot = (planck: string): string => {
  if (!planck) return '0';
  const val = parseFloat(planck) / Math.pow(10, DOT_DECIMALS);
  return val.toString();
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchPolkadotTransactions = async (address: string): Promise<TxnRow[]> => {
  let allTransfers: SubscanTransfer[] = [];
  let page = 0;
  const row = 100;
  let hasMore = true;

  while (hasMore) {
    let retries = 3;
    let success = false;
    let transfers: SubscanTransfer[] = [];

    while (retries > 0 && !success) {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (SUBSCAN_API_KEY) {
          headers['X-API-Key'] = SUBSCAN_API_KEY;
        }

        const response = await fetch('https://polkadot.api.subscan.io/api/v2/scan/transfers', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            address: address,
            row: row,
            page: page,
          }),
        });

        if (!response.ok) {
          let errorMessage = response.statusText;
          try {
            const errorBody = await response.json();
            if (errorBody && errorBody.message) {
              errorMessage = errorBody.message;
            }
          } catch {
            // ignore JSON parse error
          }
          throw new Error(`Subscan API error: ${errorMessage}`);
        }

        const resData: SubscanResponse = await response.json();

        if (resData.code !== 0) {
          throw new Error(`Subscan API error code ${resData.code}: ${resData.message}`);
        }

        transfers = resData.data.transfers || [];
        success = true;

      } catch (error) {
        console.warn(`Attempt ${4 - retries} failed for page ${page}:`, error);
        retries--;
        if (retries === 0) {
          console.error(`Failed to fetch page ${page} after multiple attempts.`);
          throw error; // Re-throw to stop the entire process and notify UI
        }
        await wait(1500); // Wait 1.5s before retry
      }
    }

    if (transfers.length > 0) {
      allTransfers = [...allTransfers, ...transfers];
      
      // Stop if we received fewer items than requested, meaning we've reached the end
      if (transfers.length < row) {
        hasMore = false;
      } else {
        page++;
      }
    } else {
      // Empty list returned, strictly stop
      hasMore = false;
    }
  }

  // Deduplicate based on hash + event_idx (or just hash if unique enough for transfers)
  // Subscan transfers usually unique by hash + extrinsic_index if multiple transfers in one tx
  // Using Map to ensure uniqueness by hash (simplest for now, or hash+index)
  // But standard transfer list from Subscan shouldn't have dups if paginated correctly.
  // We'll trust the sequential pagination for consistency.
  
  const results = allTransfers.map((t) => {
    const isSent = t.from.toLowerCase() === address.toLowerCase();
    const amount = formatDot(t.amount);
    const fee = formatDot(t.fee);

    return {
      date: new Date(t.block_timestamp * 1000).toISOString(),
      receivedQty: isSent ? null : amount,
      receivedCurrency: isSent ? null : 'DOT',
      sentQty: isSent ? amount : null,
      sentCurrency: isSent ? 'DOT' : null,
      feeQty: isSent ? fee : null,
      feeCurrency: isSent ? 'DOT' : null,
      txHash: t.hash,
      from: t.from,
      to: t.to,
      blockNumber: t.block_num,
      notes: isSent ? `To: ${t.to}` : `From: ${t.from}`,
      tag: isSent ? 'Send' : 'Receive',
      chain: 'polkadot' as ChainKey,
    };
  });
  
  console.log(`[Polkadot] Returning ${results.length} transactions (strictly 'polkadot')`);
  return results;
};

export const polkadotChain: ChainConfig = {
  key: 'polkadot',
  name: 'Polkadot',
  nativeSymbol: 'DOT',
  badgeClasses: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
  fetcher: fetchPolkadotTransactions,
};
