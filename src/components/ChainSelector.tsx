import React, { useState, useRef, useEffect } from 'react';
import { ChainConfig } from '../chains/types';
import { ChainIcon } from './ChainIcon';

interface ChainSelectorProps {
  chains: ChainConfig[];
  selectedChain: string;
  onChange: (chainKey: string) => void;
}

export const ChainSelector: React.FC<ChainSelectorProps> = ({ chains, selectedChain, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedChainConfig = chains.find(c => c.key === selectedChain);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (chainKey: string) => {
    onChange(chainKey);
    setIsOpen(false);
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors bg-white dark:bg-gray-700 dark:text-white flex items-center justify-between min-h-[42px]"
      >
        <span className="flex items-center gap-3">
          {selectedChainConfig ? (
            <>
              <ChainIcon chainKey={selectedChainConfig.key} className="w-5 h-5 flex-shrink-0" />
              <span className="truncate">{selectedChainConfig.name}</span>
            </>
          ) : (
            <span className="text-gray-500 dark:text-gray-400">Select a chain...</span>
          )}
        </span>
        {/* Chevron Icon */}
        <svg 
          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${isOpen ? 'transform rotate-180' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-auto">
          <ul className="py-1">
            {chains.map((chain) => (
              <li key={chain.key}>
                <button
                  type="button"
                  onClick={() => handleSelect(chain.key)}
                  className={`w-full px-4 py-2 text-left flex items-center gap-3 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors ${
                    selectedChain === chain.key ? 'bg-blue-50 dark:bg-gray-600' : ''
                  }`}
                >
                  <ChainIcon chainKey={chain.key} className="w-5 h-5 flex-shrink-0" />
                  <span className="text-gray-900 dark:text-white truncate">{chain.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
