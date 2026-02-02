import { TxnRow } from '../types';
import { ChainConfig } from './types';

const SUBSCAN_API_KEY = (import.meta.env.VITE_SUBSCAN_API_KEY as string) || '';

interface SubscanTransfer {
  from: string;
  to: string;
  amount: string; // in Planck/Wei
  fee: string; // in Planck/Wei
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

const ASTR_DECIMALS = 18;

const formatAstr = (raw: string | number): string => {
  const str = String(raw);
  if (!str || str === '0') return '0';

  // If it has a decimal point, assume it is already formatted or handles as float
  if (str.includes('.')) {
    return str;
  }

  try {
    const val = BigInt(str);
    const divisor = BigInt(10 ** ASTR_DECIMALS);
    const integer = val / divisor;
    const remainder = val % divisor;
    
    if (remainder === 0n) return integer.toString();
    
    let fraction = remainder.toString().padStart(ASTR_DECIMALS, '0');
    // Trim trailing zeros
    fraction = fraction.replace(/0+$/, '');
    return `${integer}.${fraction}`;
  } catch (error) {
    console.warn(`Failed to format Astar amount: ${str}`, error);
    return str;
  }
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchAstarTransactions = async (address: string): Promise<TxnRow[]> => {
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

        const response = await fetch('https://astar.api.subscan.io/api/v2/scan/transfers', {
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
          throw error;
        }
        await wait(1500);
      }
    }

    if (transfers.length > 0) {
      allTransfers = [...allTransfers, ...transfers];
      
      if (transfers.length < row) {
        hasMore = false;
      } else {
        page++;
      }
    } else {
      hasMore = false;
    }
  }

  // Filter and map to TxnRow
  return allTransfers
    .filter((t) => t.success)
    .map((t) => {
      const isSent = t.from.toLowerCase() === address.toLowerCase();
      const amount = formatAstr(t.amount);
      const fee = formatAstr(t.fee);

      return {
        chain: 'astar',
        date: new Date(t.block_timestamp * 1000).toISOString(),
        receivedQty: isSent ? null : amount,
        receivedCurrency: isSent ? null : 'ASTR',
        sentQty: isSent ? amount : null,
        sentCurrency: isSent ? 'ASTR' : null,
        feeQty: isSent ? fee : null,
        feeCurrency: isSent ? 'ASTR' : null,
        txHash: t.hash,
        from: t.from,
        to: t.to,
        blockNumber: t.block_num,
        notes: isSent ? `To: ${t.to}` : `From: ${t.from}`,
        tag: isSent ? 'Send' : 'Receive',
      };
    });
};

export const astarChain: ChainConfig = {
  key: 'astar',
  name: 'Astar',
  nativeSymbol: 'ASTR',
  badgeClasses: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  fetcher: fetchAstarTransactions,
};
