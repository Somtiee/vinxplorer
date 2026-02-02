import type { ChainKey } from './chains/types';

export interface TxnRow {
  chain: ChainKey;
  date: string; // UTC ISO string
  receivedQty: string | null;
  receivedCurrency: string | null;
  sentQty: string | null;
  sentCurrency: string | null;
  feeQty: string | null;
  feeCurrency: string | null;
  txHash: string;
  from: string;
  to: string;
  blockNumber?: number;
  notes?: string;
  tag?: string;
}
