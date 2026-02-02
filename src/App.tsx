import { useState, useEffect, useRef } from 'react'
import { TxnRow } from './types'
import { formatAwakenCsv } from './utils/formatAwakenCsv'
import { chains } from './chains'
import { ChainSelector } from './components/ChainSelector'
import { TransactionTable } from './TransactionTable'

function App() {
  // State: Input (Draft) vs Loaded (Committed)
  const [inputAddress, setInputAddress] = useState('')
  const [loadedAddress, setLoadedAddress] = useState('')
  
  const [selectedChain, setSelectedChain] = useState('')
  const [loadedChain, setLoadedChain] = useState('')

  const [transactions, setTransactions] = useState<TxnRow[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDark, setIsDark] = useState(false)
  // Track the latest load request to prevent race conditions
  const lastRequestId = useRef(0)


  // Initialize theme
  useEffect(() => {
    const isDarkMode = localStorage.theme === 'dark' || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
    
    setIsDark(isDarkMode)
    if (isDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [])

  // Update favicon based on theme
  useEffect(() => {
    const link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null
    if (link) {
      link.href = isDark ? '/light-logo.png' : '/dark-logo.png'
      link.removeAttribute('media')
      
      document.querySelectorAll("link[rel~='icon']").forEach((el) => {
        if (el !== link) el.remove()
      })
    }
  }, [isDark])

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark')
      localStorage.theme = 'light'
      setIsDark(false)
    } else {
      document.documentElement.classList.add('dark')
      localStorage.theme = 'dark'
      setIsDark(true)
    }
  }

  const handleLoadTransactions = async () => {
    setError(null)
    
    if (!inputAddress) {
      setError('Please enter a wallet address')
      return
    }

    if (!selectedChain) {
      setError('Please select a chain')
      return
    }

    const chainConfig = chains.find((c) => c.key === selectedChain)
    if (!chainConfig) {
      setError('Selected chain is not supported yet')
      return
    }

    // Increment request ID to invalidate any previous pending requests
    const requestId = ++lastRequestId.current

    // Commit the draft state to loaded state
    setLoadedAddress(inputAddress)
    setLoadedChain(selectedChain)
    
    // Clear previous transactions IMMEDIATELY
    // This ensures no stale data is ever shown while loading
    setTransactions(() => [])
    setIsLoading(true)

    try {
      const data = await chainConfig.fetcher(inputAddress)
      
      console.log(`Fetched ${data.length} transactions for ${selectedChain}`)
      
      // SAFETY CHECK: Filter data to ensure it only contains transactions for the selected chain
      // This protects against any potential fetcher pollution or data mixing
      const filteredData = data.filter(tx => tx.chain === selectedChain)
      
      if (filteredData.length !== data.length) {
        console.error(`CRITICAL: Filtered out ${data.length - filteredData.length} mismatched transactions! Fetcher returned mixed data.`)
      }

      // Only update state if this is still the latest request
      if (requestId === lastRequestId.current) {
        console.log(`[App] Setting ${filteredData.length} transactions for ${selectedChain} (REPLACING state)`)
        setTransactions(filteredData)
        setIsLoading(false)
      } else {
        console.log(`[App] Request ID mismatch (req=${requestId}, curr=${lastRequestId.current}), ignoring result to prevent mixing`)
      }
    } catch (err: any) {
      if (requestId === lastRequestId.current) {
        console.error(err)
        setError(err.message || 'Failed to fetch transactions')
        setIsLoading(false)
      }
    }
  }

  const handleDownloadCsv = () => {
    if (transactions.length === 0) return

    const csvContent = formatAwakenCsv(transactions)
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    
    // Use loadedChain for the filename since transactions belong to it
    link.setAttribute('href', url)
    link.setAttribute('download', `vinxplorer-${loadedChain}-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex flex-col items-center py-6 px-4 transition-colors duration-200">
      {/* Header */}
      <header className="w-full max-w-6xl flex justify-between items-center mb-10 px-2">
        <div 
          className="cursor-pointer hover:opacity-80 transition-opacity"
          onClick={() => window.location.reload()}
        >
          <img
            src={isDark ? "/light-logo.png" : "/dark-logo.png"}
            alt="VinXplorer"
            className="h-14 md:h-16 w-auto object-contain"
          />
        </div>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-full bg-white dark:bg-gray-800 shadow-sm hover:shadow-md text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-all duration-200 cursor-pointer"
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          aria-label="Toggle theme"
        >
          {isDark ? (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
            </svg>
          )}
        </button>
      </header>

      <div className="w-full max-w-6xl flex flex-col gap-8">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg w-full transition-colors duration-200">
          <div className="text-center mb-8">
            <p className="text-gray-600 dark:text-gray-400 text-sm transition-all duration-300 hover:text-blue-600 dark:hover:text-blue-400 hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] cursor-default">
             A Multi-chain transaction viewer & Awaken CSV exporter
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-4">
              {/* Wallet Address Input */}
              <div className="flex-1">
                <div className="flex justify-between items-end mb-1">
                  <label htmlFor="wallet" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Wallet Address
                  </label>
                </div>
                <input
                  type="text"
                  id="wallet"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors bg-white dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                  placeholder="Enter wallet address"
                  value={inputAddress}
                  onChange={(e) => {
                    setInputAddress(e.target.value)
                    // DO NOT clear transactions on input change
                  }}
                />
              </div>

              {/* Chain Dropdown */}
              <div className="w-full md:w-64">
                <label htmlFor="chain" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Select Chain
                </label>
                <ChainSelector
                  chains={chains}
                  selectedChain={selectedChain}
                  onChange={(chainKey) => setSelectedChain(chainKey)}
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm rounded-md border border-red-200 dark:border-red-800">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col md:flex-row gap-3 pt-2 justify-center">
              <button
                className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white py-2 px-6 rounded-md font-medium transition-colors cursor-pointer disabled:bg-blue-400 dark:disabled:bg-blue-800 whitespace-nowrap"
                onClick={handleLoadTransactions}
                disabled={isLoading}
              >
                {isLoading ? 'Loading...' : 'Load Data'}
              </button>
              <button
                className={`w-full md:w-auto py-2 px-6 rounded-md font-medium border transition-colors whitespace-nowrap ${
                  transactions.length > 0
                    ? 'bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white cursor-pointer border-transparent'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed border-gray-200 dark:border-gray-600'
                }`}
                disabled={transactions.length === 0}
                onClick={handleDownloadCsv}
              >
                Download CSV {transactions.length > 0 && `(${transactions.length})`}
              </button>
            </div>
          </div>
        </div>

        {/* Transaction Table */}
        <div className="w-full">
          <TransactionTable 
            key={`${loadedChain}-${loadedAddress}`}
            transactions={transactions} 
            isLoading={isLoading} 
            chain={loadedChain}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 mb-4 flex items-center gap-2 text-sm text-gray-400 dark:text-gray-600">
        <span>Built by 0xVincentee for Awakentax</span>
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
        </span>
      </div>
    </div>
  )
}

export default App
