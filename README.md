VINXPLORER!!!

VinXplorer is a focused, multi-chain wallet transaction explorer built to fetch on-chain transaction history and export it into an AwakenTax-compatible CSV format.

The project prioritizes:

✅ Accuracy

✅ Strict wallet + chain isolation

✅ Tax-ready exports

✅ Client-side transparency

✅ No mixing of chains or addresses

✨ Key Features

🔍 Multi-chain wallet transaction viewer

📄 AwakenTax-compatible CSV exporter

🧱 Strict data isolation (one wallet + one chain at a time)

⚡ Client-side processing (no backend required)

📱 Fully mobile-responsive (desktop UI remains untouched)

🧼 Clean handling of empty wallets & API edge cases

⛓️ Supported Chains

VinXplorer currently supports 6 active blockchains:

Chain	Data Source
Polkadot	Subscan API
HydraDX	Subscan API
Astar	Subscan API
Moonbeam	Etherscan-compatible API
Moonriver	Etherscan-compatible API
Ronin	Ronin Chain (Sky Mavis Explorer / RPC)


🔑 API Providers

VinXplorer integrates with the following trusted data providers:

Subscan Pro API
Used for Polkadot, HydraDX, Astar
🔗 https://pro.subscan.io/api_service

Etherscan-Compatible APIs
Used for Moonbeam & Moonriver

Ronin Chain (Sky Mavis)
Used for Ronin (RON & ERC-20 transfers)
🔗 https://roninchain.com

API keys are stored securely via environment variables.

📦 CSV Export (AwakenTax Compatible)

The core value of VinXplorer is its AwakenTax-ready CSV export.

🧠 How It Works

Fetch

Raw transactions are fetched from chain-specific APIs.

Normalize

All chain responses are normalized into a unified internal structure:

TxnRow


Format

The formatAwakenCsv utility transforms normalized data into a strict CSV layout required by AwakenTax.

Export

CSV is generated client-side using papaparse.

📄 CSV Rules & Behavior

The exported CSV follows AwakenTax requirements exactly:

Columns
Date
Received Quantity
Received Currency
Sent Quantity
Sent Currency
Fee Amount
Fee Currency
Transaction Hash
Notes
Tag

Formatting Rules

🕒 Date

Local time

Format: MM/DD/YYYY HH:MM:SS

💸 Fees

Only populated for Sent transactions

🔢 Zero Values

Converted to blank cells

Never exported as 0

➕ Absolute Values

Negative amounts are converted to positive values

🏷️ Tags

Receive

Send

Swap

Contract Interaction

🧩 Code Reference

CSV formatting logic lives here:

src/utils/formatAwakenCsv.ts


Chain configuration and fetchers:

src/chains/index.ts

🛡️ Data Isolation Guarantee

VinXplorer never mixes data:

❌ No cross-wallet leakage

❌ No cross-chain contamination

❌ No merging of previous searches

Rules:

Transactions load only after clicking “Load Data”

Editing the input field does not wipe existing results

New searches replace old data entirely

CSV export includes only the currently loaded wallet + chain

📱 Mobile Responsiveness

Desktop UI is locked and untouched

Mobile layout:

Inputs stack vertically

Buttons expand to full width

Transaction table scrolls horizontally

No columns hidden

No card conversion

🧰 Tech Stack

React + TypeScript

Vite

Tailwind CSS

PapaParse (CSV generation)

Native Fetch API

🎯 Project Philosophy

VinXplorer is intentionally:

Not bloated

Not opinionated

Not backend-dependent

It exists to do one thing extremely well:

Convert raw blockchain transactions into clean, tax-ready CSVs.

👨‍💻 Built By

Vincent
For AwakenTax

“Simple, correct, and auditable beats complex every time.”



Just tell me 👍
