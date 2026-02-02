import { TxnRow } from '../types';
import { ChainConfig } from './types';

const SUBSCAN_API_KEY = (import.meta.env.VITE_SUBSCAN_API_KEY as string) || '';

interface SubscanTransfer {
  from: string;
  to: string;
  amount: string;
  fee: string;
  extrinsic_index: string;
  success: boolean;
  hash: string;
  block_timestamp: number;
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

const HDX_DECIMALS = 12;

const formatHdx = (raw: string): string => {
  if (!raw || raw === '0') return '0';
  
  // If it has a decimal point, assume it is already formatted or handles as float
  if (raw.includes('.')) return raw;

  try {
    const val = BigInt(raw);
    const divisor = BigInt(10 ** HDX_DECIMALS);
    const integer = val / divisor;
    const remainder = val % divisor;
    
    if (remainder === 0n) return integer.toString();
    
    let fraction = remainder.toString().padStart(HDX_DECIMALS, '0');
    // Trim trailing zeros
    fraction = fraction.replace(/0+$/, '');
    return `${integer}.${fraction}`;
  } catch (error) {
    console.warn(`Failed to format HDX amount: ${raw}`, error);
    return raw;
  }
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const parseJsonSafely = async (response: Response): Promise<SubscanResponse | null> => {
  const text = await response.text();
  if (!text || text.trim().length === 0) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const fetchHydradxTransactions = async (address: string): Promise<TxnRow[]> => {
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
          'Accept': 'application/json',
        };
        if (SUBSCAN_API_KEY) {
          headers['X-API-Key'] = SUBSCAN_API_KEY;
        }

        const response = await fetch('https://hydration.api.subscan.io/api/v2/scan/transfers', {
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
          const errorBody = await parseJsonSafely(response.clone());
          if (errorBody && errorBody.message) {
            errorMessage = errorBody.message;
          }
          throw new Error(`Subscan API error: ${errorMessage}`);
        }

        const resData = await parseJsonSafely(response);
        if (!resData) {
          transfers = [];
          success = true;
          break;
        }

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
      const amount = formatHdx(t.amount);
      const fee = formatHdx(t.fee);

      return {
        chain: 'hydradx',
        date: new Date(t.block_timestamp * 1000).toISOString(),
        receivedQty: isSent ? null : amount,
        receivedCurrency: isSent ? null : 'HDX',
        sentQty: isSent ? amount : null,
        sentCurrency: isSent ? 'HDX' : null,
        feeQty: isSent ? fee : null,
        feeCurrency: isSent ? 'HDX' : null,
        txHash: t.hash,
        from: t.from,
        to: t.to,
        blockNumber: t.block_num,
        notes: isSent ? `To: ${t.to}` : `From: ${t.from}`,
        tag: isSent ? 'Send' : 'Receive',
      };
    });
};

export const hydradxChain: ChainConfig = {
  key: 'hydradx',
  name: 'HydraDX',
  nativeSymbol: 'HDX',
  // Using teal/cyan for HydraDX
  badgeClasses: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300',
  fetcher: fetchHydradxTransactions,
};
