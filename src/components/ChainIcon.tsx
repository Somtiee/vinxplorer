import React from 'react';
import { ChainKey } from '../chains/types';

interface ChainIconProps {
  chainKey: ChainKey | string;
  className?: string;
}

export const ChainIcon: React.FC<ChainIconProps> = ({ chainKey, className = "w-5 h-5" }) => {
  // Common circle background wrapper
  const Wrapper = ({ color, children }: { color: string, children: React.ReactNode }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="12" fill={color} />
      {children}
    </svg>
  );

  switch (chainKey) {
    case 'polkadot':
      return (
        <Wrapper color="#E6007A">
          <path d="M8 7V17M8 7H12C14.2091 7 16 8.79086 16 11C16 13.2091 14.2091 15 12 15H8" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <circle cx="15.5" cy="8.5" r="1.5" fill="white" fillOpacity="0.3" />
          <circle cx="14" cy="16" r="1.5" fill="white" fillOpacity="0.3" />
        </Wrapper>
      );
    case 'ronin':
      return (
        <Wrapper color="#1273EA">
          <path d="M8 7V17M8 7H12C14.2091 7 16 8.79086 16 11C16 13.2091 14.2091 15 12 15H8M12 15L16 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </Wrapper>
      );
    case 'moonbeam':
      return (
        <Wrapper color="#1E1E1E">
          <path d="M14.5 9C14.5 10.6569 13.1569 12 11.5 12C9.84315 12 8.5 10.6569 8.5 9C8.5 7.34315 9.84315 6 11.5 6C13.1569 6 14.5 7.34315 14.5 9Z" fill="#53CBC9" />
          <path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 9.1365 3.20454 6.55422 5.1325 4.67232" stroke="#53CBC9" strokeWidth="2" strokeLinecap="round" />
        </Wrapper>
      );
    case 'moonriver':
      return (
        <Wrapper color="#1E1E1E">
          <path d="M14.5 9C14.5 10.6569 13.1569 12 11.5 12C9.84315 12 8.5 10.6569 8.5 9C8.5 7.34315 9.84315 6 11.5 6C13.1569 6 14.5 7.34315 14.5 9Z" fill="#F2B705" />
          <path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 9.1365 3.20454 6.55422 5.1325 4.67232" stroke="#F2B705" strokeWidth="2" strokeLinecap="round" />
        </Wrapper>
      );
    case 'astar':
      return (
        <Wrapper color="#1b6dc1">
           <path d="M12 6L13.5 10.5H18L14.5 13.5L16 18L12 15L8 18L9.5 13.5L6 10.5H10.5L12 6Z" fill="white" />
        </Wrapper>
      );
    case 'hydradx':
      return (
        <Wrapper color="#F628A8">
          <path d="M8 8V16M16 8V16M8 12H16" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </Wrapper>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="12" fill="#9CA3AF" />
          <path d="M12 8V16M8 12H16" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};
