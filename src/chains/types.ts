import type { TxnRow } from '../types';

export type ChainKey = 
  | 'polkadot'
  | 'ronin'
  | 'arbitrum'
  | 'astar'
  | 'moonbeam'
  | 'moonriver'
  | 'hydradx';

export interface ChainConfig {
  key: ChainKey;
  name: string;
  nativeSymbol: string;
  badgeClasses: string;
  fetcher: (address: string) => Promise<TxnRow[]>;
}
