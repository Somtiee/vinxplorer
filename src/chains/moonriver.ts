import { ChainConfig } from './types';
import { fetchEvmTransactions } from './moonbeam';

export const moonriverChain: ChainConfig = {
  key: 'moonriver',
  name: 'Moonriver',
  nativeSymbol: 'MOVR',
  badgeClasses: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  fetcher: (address) => fetchEvmTransactions(address, 1285, 'moonriver', 'MOVR'),
};
