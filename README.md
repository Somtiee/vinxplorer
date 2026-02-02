**VINXPLORER**

VinXplorer is a focused, multi-chain wallet transaction explorer built to fetch on-chain history and export it into an AwakenTax-compatible CSV. It’s designed for one purpose: turning raw blockchain data into clean, tax-ready records—without shortcuts, guesswork, or hidden logic.

At its core, VinXplorer prioritizes accuracy, strict wallet-and-chain isolation, and full client-side transparency. No chains are mixed. No addresses are merged. What you load is exactly what you export.

---

### What VinXplorer Does Well

VinXplorer lets you view wallet transactions across multiple chains and export them directly into a CSV that AwakenTax accepts without modification. Each session is locked to a single wallet and a single chain, ensuring the data stays clean and auditable from start to finish.

All processing happens client-side. There’s no backend, no data persistence, and no silent transformations. If a wallet is empty or an API responds unexpectedly, VinXplorer handles it cleanly without breaking the flow.

The interface is fully responsive on mobile while keeping the desktop UI unchanged.

---

### Supported Blockchains

VinXplorer currently supports six active chains, each queried using the most reliable source available:

* Polkadot — Subscan API
* HydraDX — Subscan API
* Astar — Subscan API
* Moonbeam — Etherscan-compatible API
* Moonriver — Etherscan-compatible API
* Ronin — Sky Mavis Explorer / Ronin RPC

Each chain is queried independently. Data from one chain can never appear in another.

---

### API Providers

To ensure accuracy and consistency, VinXplorer integrates only with established providers:

* **Subscan Pro API** for Polkadot, HydraDX, and Astar
* **Etherscan-compatible APIs** for Moonbeam and Moonriver
* **Ronin Chain (Sky Mavis)** for Ronin transactions, including RON and ERC-20 transfers

All API keys are stored securely using environment variables and are never exposed in the UI.

---

### AwakenTax-Compatible CSV Export

The main value of VinXplorer is its CSV export, built specifically to match AwakenTax’s strict import requirements.

The process is straightforward:

1. Transactions are fetched from the selected chain’s API.
2. All responses are normalized into a unified internal structure (`TxnRow`).
3. The data is transformed using the `formatAwakenCsv` utility.
4. The final CSV is generated client-side using PapaParse.

The resulting file is ready for AwakenTax—no cleanup required.

---

### CSV Rules and Formatting

VinXplorer follows AwakenTax rules exactly.

* Dates use local time and are formatted as `MM/DD/YYYY HH:MM:SS`.
* Fees are only populated for sent transactions.
* Zero values are exported as blank cells, never as `0`.
* All numeric values are exported as absolute values.
* Transactions are tagged as Receive, Send, Swap, or Contract Interaction.

The CSV formatting logic lives in `src/utils/formatAwakenCsv.ts`, while chain configuration and fetch logic are defined in `src/chains/index.ts`.

---

### Data Isolation Guarantee

VinXplorer never mixes data—by design.

* No cross-wallet leakage
* No cross-chain contamination
* No merging of previous searches

Transactions load only after clicking **Load Data**. Editing the input field does not affect existing results. A new search fully replaces the old one, and CSV exports always reflect only the currently loaded wallet and chain.

---

### Mobile Behavior

The desktop layout is intentionally locked and unchanged. On mobile devices, the UI adapts without hiding or restructuring data:

* Inputs stack vertically
* Buttons expand to full width
* The transaction table scrolls horizontally
* No columns are hidden or converted into cards

You see the same data—just laid out sensibly for smaller screens.

---

### Tech Stack

VinXplorer is built with a lean, modern stack:

* React with TypeScript
* Vite
* Tailwind CSS
* PapaParse for CSV generation
* Native Fetch API

No backend. No unnecessary dependencies.

---

### Project Philosophy

VinXplorer is intentionally not bloated, not opinionated, and not backend-dependent. It exists to do one thing extremely well: convert raw blockchain transactions into clean, tax-ready CSVs.

Simple, correct, and auditable beats complex every time.

---

**Built by Vincent**
For AwakenTax
