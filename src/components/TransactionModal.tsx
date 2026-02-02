import { TxnRow } from '../types';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: TxnRow | null;
}

export function TransactionModal({ isOpen, onClose, transaction }: TransactionModalProps) {
  if (!isOpen || !transaction) return null;

  const isSent = !!transaction.sentQty;
  const amount = isSent ? transaction.sentQty : transaction.receivedQty;
  const currency = isSent ? transaction.sentCurrency : transaction.receivedCurrency;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-200 dark:border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            Transaction Details
          </h3>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors rounded-lg p-1 hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          
          {/* Main Info Card */}
          <div className="flex flex-col gap-4 p-4 rounded-lg bg-gray-50 dark:bg-gray-700/30 border border-gray-100 dark:border-gray-700">
            <div className="flex justify-between items-start">
              <div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium uppercase tracking-wide mb-2 ${
                  isSent 
                    ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' 
                    : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                }`}>
                  {isSent ? 'Sent' : 'Received'}
                </span>
                <div className="text-3xl font-bold text-gray-900 dark:text-white">
                  {amount} <span className="text-lg text-gray-500 dark:text-gray-400 font-normal">{currency}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Fee</div>
                <div className="font-medium text-gray-900 dark:text-white">
                  {transaction.feeQty ? `${transaction.feeQty} ${transaction.feeCurrency}` : '-'}
                </div>
              </div>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 gap-4 text-sm">
            
            <div className="group">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Transaction Hash</label>
              <div className="font-mono break-all text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-900/50 p-3 rounded border border-gray-100 dark:border-gray-700">
                {transaction.txHash}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Date (Local)</label>
                <div className="text-gray-900 dark:text-white">
                  {new Date(transaction.date).toLocaleString()}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Chain</label>
                <div className="flex items-center gap-2">
                  <span className="capitalize text-gray-900 dark:text-white font-medium">{transaction.chain}</span>
                  {transaction.blockNumber && (
                    <span className="text-xs text-gray-500 dark:text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">
                      Block #{transaction.blockNumber}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">From</label>
                <div className="font-mono text-xs sm:text-sm break-all text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900/30 p-2 rounded border border-gray-100 dark:border-gray-700/50">
                  {transaction.from}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">To</label>
                <div className="font-mono text-xs sm:text-sm break-all text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900/30 p-2 rounded border border-gray-100 dark:border-gray-700/50">
                  {transaction.to}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
