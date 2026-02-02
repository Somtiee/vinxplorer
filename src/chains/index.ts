import { ChainConfig } from './types';
import { polkadotChain } from './polkadot';
import { roninChain } from './ronin';
import { moonbeamChain } from './moonbeam';
import { moonriverChain } from './moonriver';
import { astarChain } from './astar';
import { hydradxChain } from './hydradx';

export const chains: ChainConfig[] = [
  polkadotChain,
  roninChain,
  moonbeamChain,
  moonriverChain,
  astarChain,
  hydradxChain,
];
