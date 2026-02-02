import { useState, useEffect } from 'react';
import { TxnRow } from './types';
import { chains } from './chains';
import { TransactionModal } from './components/TransactionModal';

interface TransactionTableProps {
  transactions: TxnRow[];
  isLoading: boolean;
  chain?: string;
}

export function TransactionTable({ transactions, isLoading, chain }: TransactionTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [selectedTx, setSelectedTx] = useState<TxnRow | null>(null);

  // Reset to first page when transactions change
  useEffect(() => {
    setCurrentPage(1);
  }, [transactions]);

  const totalPages = Math.ceil(transactions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTransactions = transactions.slice(startIndex, startIndex + itemsPerPage);

  const handlePrevious = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNext = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  // Grid Template Definitions
  // Mobile: Same as desktop but scrollable
  // Desktop: Date | Type | Chain | Amount | Fee | Hash | Notes
  const gridTemplate = "grid grid-cols-[160px_90px_80px_1fr_1fr_130px_2fr] md:grid-cols-[180px_100px_80px_1fr_1fr_140px_2fr] gap-4 items-center min-w-[1000px] md:min-w-0";

  return (
    <div className="mt-8 w-full flex flex-col gap-4">
      <div className="rounded-lg shadow-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden flex flex-col">
        <div className="overflow-x-auto -webkit-overflow-scrolling-touch">
          {/* Header */}
          <div className={`${gridTemplate} px-4 py-3 md:px-6 md:py-3 text-xs font-bold text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700`}>
            <div className="whitespace-nowrap">Date (Local)</div>
            <div>Type</div>
            <div>Chain</div>
            <div className="text-right">Amount</div>
            <div className="text-right">Fee</div>
            <div>Hash</div>
            <div>Notes</div>
          </div>

          {/* Body */}
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {isLoading ? (
              // Skeleton Rows
              Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={`skeleton-${index}`}
                  className={`${gridTemplate} px-4 py-3 md:px-6 md:py-4 animate-pulse bg-white dark:bg-gray-800`}
                >
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-16"></div>
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20 ml-auto"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16 ml-auto"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                </div>
              ))
            ) : transactions.length === 0 ? (
              // Empty State
              <div className="py-12 text-center min-w-full">
                <div className="flex flex-col items-center justify-center space-y-3">
                  <p className="text-xl font-medium text-gray-500 dark:text-gray-400">
                    No transactions found
                  </p>
                  <div className="text-sm text-gray-400 dark:text-gray-500 flex flex-col items-center gap-2">
                     Enter a wallet address and load transactions
                  </div>
                </div>
              </div>
            ) : (
              paginatedTransactions.map((tx) => {
                const isSent = !!tx.sentQty;
                const amount = isSent ? tx.sentQty : tx.receivedQty;
                const currency = isSent ? tx.sentCurrency : tx.receivedCurrency;
                const chainConfig = chains.find((c) => c.key === tx.chain);

                return (
                  <div 
                    key={tx.txHash} 
                    className={`${gridTemplate} px-4 py-3 md:px-6 md:py-4 transition-colors duration-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 cursor-pointer text-sm`}
                  >
                    {/* Date */}
                    <div className="whitespace-nowrap text-gray-500 dark:text-gray-400">
                      {new Date(tx.date).toLocaleString()}
                    </div>

                    {/* Type */}
                    <div>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          isSent
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                            : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                        }`}
                      >
                        {isSent ? 'Sent' : 'Received'}
                      </span>
                    </div>

                    {/* Chain */}
                    <div className="flex items-center">
                      {chainConfig && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${chainConfig.badgeClasses}`}>
                          {chainConfig.nativeSymbol}
                        </span>
                      )}
                    </div>

                    {/* Amount */}
                    <div className="text-right font-medium text-gray-900 dark:text-white truncate">
                      {amount} {currency}
                    </div>

                    {/* Fee */}
                    <div className="text-right text-gray-500 dark:text-gray-400">
                      {tx.feeQty ? `${tx.feeQty} ${tx.feeCurrency}` : '-'}
                    </div>

                    {/* Hash */}
                    <div className="font-mono text-xs">
                      <button
                        className="text-blue-600 dark:text-blue-400 transition-colors duration-200 hover:text-blue-700 dark:hover:text-blue-300 hover:underline relative z-10 text-left"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTx(tx);
                        }}
                      >
                        {tx.txHash.slice(0, 6)}...{tx.txHash.slice(-6)}
                      </button>
                    </div>

                    {/* Notes */}
                    <div className="text-gray-500 dark:text-gray-400 truncate" title={tx.notes}>
                      {tx.notes}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Pagination Controls - only show when content is loaded */}
      {!isLoading && transactions.length > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-300">Rows per page:</span>
          <select
            className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1); // Reset to page 1 when changing page size
            }}
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <div className="text-sm font-medium text-gray-600 dark:text-gray-300">
           Total Transactions: {transactions.length}
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600 dark:text-gray-300">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              className={`px-3 py-1 rounded border text-sm font-medium transition-colors ${
                currentPage === 1
                  ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed border-gray-200 dark:border-gray-600'
                  : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 border-gray-300 dark:border-gray-600 cursor-pointer'
              }`}
              onClick={handlePrevious}
              disabled={currentPage === 1}
            >
              Back
            </button>
            <button
              className={`px-3 py-1 rounded border text-sm font-medium transition-colors ${
                currentPage === totalPages
                  ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed border-gray-200 dark:border-gray-600'
                  : 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-gray-600 border-blue-200 dark:border-gray-600 cursor-pointer'
              }`}
              onClick={handleNext}
              disabled={currentPage === totalPages}
            >
              Next &gt;&gt;
            </button>
          </div>
          </div>
        </div>
      )}

      {/* Transaction Details Modal */}
      <TransactionModal 
        isOpen={!!selectedTx} 
        onClose={() => setSelectedTx(null)} 
        transaction={selectedTx} 
      />
    </div>
  );
}
