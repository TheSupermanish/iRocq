# iRocq - Confidential Invoice Factoring

iRocq is a decentralized invoice factoring platform where invoice data stays private. Sellers encrypt invoices with iExec DataProtector, a TEE (Trusted Execution Environment) scores them without seeing raw data, and funders finance them on a marketplace using only anonymized risk metadata — all settled in stablecoin on Arbitrum Sepolia.

---

## The Problem

### Small businesses can't access capital — and when they can, they sacrifice privacy

**A $5.7 trillion financing gap.** Across 119 emerging markets and developing economies, [the IFC estimates a $5.7 trillion MSME finance gap](https://www.smefinanceforum.org/sites/default/files/Data%20Sites%20downloads/IFC%20Report_MAIN%20Final%203%2025.pdf) — 40% of formal small businesses are credit-constrained. The [global trade finance gap has doubled to $2.5 trillion](https://www.ifc.org/en/interviews/2025/scaling-up-supply-chain-finance-could-unlock-billions-for-sme-s) between 2017 and 2025. SMEs — the backbone of every economy — can't get the working capital they need to grow.

**Invoice factoring exists, but it's broken.** Traditional factoring is a [$3.46 trillion market](https://www.thebusinessresearchcompany.com/report/invoice-factoring-global-market-report) growing at 11.9% CAGR. It lets businesses sell unpaid invoices at a discount for immediate cash. But the process is [painful](https://www.fundthrough.com/invoice-factoring-small-business/): mountains of paperwork, credit checks, hidden fees (1–5% base rate [plus application fees, wire fees, monthly minimums](https://www.trevipay.com/resource-center/blog/how-much-does-invoice-factoring-cost/)), and weeks of back-and-forth. Worse, only businesses with strong credit histories or high-value collateral qualify — exactly the ones who need it least.

**Privacy is a dealbreaker.** To get funded, sellers must hand over sensitive business data — client names, exact amounts, payment terms, bank details — to the factor. In 2024, [44% of companies reported being affected by invoice fraud](https://www.factorcloud.com/blogs/how-factoring-businesses-can-protect-against-fraud-in-2026), with an average loss of $22,000 per incident. Hackers [target invoicing systems](https://searchinform.com/articles/cybersecurity/cyber-threats/fraud/type/financial-fraud/invoice-fraud/) to steal vendor information and manipulate payment details. Double-financing fraud (selling the same invoice to multiple factors) costs the industry billions. The more parties that see your raw financial data, the more attack surface exists.

**Blockchain protocols are emerging, but ignore privacy.** Projects like [Centrifuge](https://centrifuge.io/) and [Goldfinch](https://goldfinch.finance/) are pioneering on-chain receivables financing — [active on-chain private credit now exceeds $18.9 billion](https://app.rwa.xyz/). But these protocols require borrowers to fully disclose financial details to auditors or pool managers. There's no mechanism for a funder to evaluate invoice quality *without* seeing the raw data. For businesses in competitive markets, this is untenable.

### The Opportunity: Confidential Scoring via TEE

What if a funder could evaluate invoice risk **without ever seeing the invoice?**

[Confidential computing](https://confidentialcomputing.io/wp-content/uploads/sites/10/2023/03/CCC_outreach_whitepaper_updated_November_2022.pdf) using Trusted Execution Environments (TEEs) makes this possible. Data is encrypted client-side, sent to a secure hardware enclave (Intel SGX), processed in isolation, and only the anonymized result (a risk tier) comes out. Not even the cloud operator or enclave host can read the data. [Swiss Re](https://www.bobsguide.com/confidential-computing-in-finance/) already uses TEEs to protect proprietary risk models from cloud infrastructure operators. [Multiple banks use TEEs](https://www.anjuna.io/blog/financial-services-confidential-computing-key-use-cases) for collaborative fraud detection without sharing customer data.

iRocq applies this pattern to invoice factoring:

- **Seller** encrypts invoice data (client, amount, terms) in the browser — raw data never leaves their device unencrypted
- **TEE** decrypts inside Intel SGX, runs a risk scoring algorithm, outputs only an anonymized tier (A/B/C) + bracket metadata
- **Funder** sees risk tier, amount range, maturity bucket, and seller reputation — enough to make an informed decision, without any PII
- **Smart contract** handles the fund flow (deposit, funding, settlement, default) with seller collateral for accountability
- **Privacy flip** — after funding, the seller can optionally grant the funder encrypted data access via DataProtector for due diligence

### Use Cases

| Scenario | How iRocq Helps |
|----------|----------------|
| **SME in emerging market** needs working capital but has no credit history | Seller protects invoice, TEE scores it based on invoice quality (not credit score), global funders can participate |
| **Cross-border supplier** doesn't want to share client details with a foreign factor | Data stays encrypted; funder sees only risk metadata and on-chain seller reputation |
| **Competitive industry** where client lists are trade secrets | Invoice data (who your clients are, what they pay) is never exposed — only anonymized brackets |
| **High-fraud market** where double-financing is common | Each invoice is a unique on-chain DataProtector NFT — impossible to sell the same invoice twice |
| **DeFi yield seeker** looking for real-world asset exposure | Fund real invoices with stablecoin, earn the discount spread, protected by seller deposit collateral |

### Why Now

- **RWA tokenization is exploding** — [2026 is predicted to be the year tokenization moves "from pilots to standard on-chain products"](https://finance.yahoo.com/news/6-rwa-predictions-2026-pilots-130013023.html), with invoices and private credit as key asset classes
- **iExec DataProtector on Arbitrum** — confidential computing is now available on a major L2, making it practical for real DeFi applications
- **Regulatory tailwinds** — GDPR, data sovereignty laws, and cross-border data restrictions make privacy-preserving finance more important than ever
- **$5.7T gap** — the market need is massive and growing, especially in emerging economies where [women-owned MSMEs alone face a $1.9 trillion gap](https://www.smefinanceforum.org/data-sites/msme-finance-gap)

---

## Our Solution

iRocq tackles each of these problems with a specific technical mechanism:

### 1. Privacy Without Sacrifice

> **Problem:** Sellers must expose client names, amounts, and terms to get funded. Every party that sees the data is an attack vector.

**How we fix it:** Invoice data is encrypted with AES-256 **in the seller's browser** before it ever leaves their device. iExec DataProtector stores the encrypted blob on IPFS and mints an on-chain dataset NFT as proof of ownership. When the invoice needs scoring, a Python iApp decrypts and processes it **inside an Intel SGX enclave** — a hardware-isolated environment where not even the server operator can read the data. The only output is an anonymized risk tier (A/B/C) and bracket metadata. The funder never sees the raw invoice — they see:

```
Risk: Tier A  |  Amount: 10k–50k  |  Maturity: 30d  |  Discount: 5%  |  Ask: 8,000 mUSDC
```

That's enough to make a funding decision. No client names, no exact amounts, no PII.

**After funding**, the seller can optionally execute a **privacy flip** — granting the funder encrypted data access via DataProtector for due diligence, but only through an authorized TEE app (raw data still never exposed in the clear).

### 2. Eliminate Double-Financing Fraud

> **Problem:** [44% of companies](https://www.factorcloud.com/blogs/how-factoring-businesses-can-protect-against-fraud-in-2026) are affected by invoice fraud. A common scheme is selling the same invoice to multiple factors.

**How we fix it:** Each protected invoice becomes a **unique on-chain DataProtector NFT** on Arbitrum Sepolia. The NFT's address is the canonical identifier for that invoice across the entire system — stored in MongoDB, referenced in the marketplace contract, and visible on-chain. You physically cannot list the same NFT twice because the smart contract tracks listing status. One invoice = one NFT = one listing = one funder. The blockchain is the single source of truth.

### 3. Score the Invoice, Not the Business

> **Problem:** Traditional factors require robust credit history and high-value collateral. 40% of SMEs in emerging markets are [credit-constrained](https://www.smefinanceforum.org/data-sites/msme-finance-gap) — they don't qualify.

**How we fix it:** The TEE risk scorer evaluates the **invoice itself** — amount, payment terms, maturity, client reliability indicators — not the seller's credit score. A first-time seller with a solid invoice from a reputable client can get a Tier A score. The scoring algorithm runs deterministically inside the enclave, producing consistent results regardless of who submits the invoice. This opens factoring to businesses that are invisible to traditional finance.

### 4. Cut the Middlemen, Cut the Fees

> **Problem:** Traditional factoring charges [1–5% base fees plus hidden costs](https://www.trevipay.com/resource-center/blog/how-much-does-invoice-factoring-cost/) (application fees, wire fees, monthly minimums, credit check fees). The process takes weeks.

**How we fix it:** iRocq is a **direct peer-to-peer marketplace**. The seller lists, the funder funds, the smart contract settles. No factor company in the middle taking a cut. The only cost is gas fees on Arbitrum Sepolia (fractions of a cent) and the discount the seller sets themselves. The entire flow — from encryption to listing to funding — happens in minutes, not weeks. The seller controls the ask amount and discount rate.

### 5. Skin in the Game + On-Chain Reputation

> **Problem:** How does a funder trust an anonymous seller? Traditional factors solve this with extensive due diligence — which adds cost and destroys privacy.

**How we fix it:** Two mechanisms create accountability without revealing identity:

**Registration deposit** — Sellers must stake mUSDC as collateral (min 100 mUSDC) before they can list. If a seller defaults on a funded invoice, the funder calls `claimDefault()` and the smart contract **slashes the seller's deposit** (up to the ask amount) directly to the funder's wallet. This makes defaulting expensive.

**On-chain reputation** — The contract tracks every seller's stats publicly:
```
totalListed: 12  |  totalFunded: 10  |  totalSettled: 9  |  totalDefaulted: 1
```
A funder can check `getSellerProfile(address)` before funding. A seller with 9/10 settled invoices is demonstrably reliable — no credit bureau needed, no PII exposed.

**Optional KYC** — Sellers can verify their identity through the mock Plaid bank verification flow. Verified sellers get an on-chain `verified` flag that funders can filter by. This is opt-in: sellers choose whether to add this trust signal.

### 6. Transparent Settlement On-Chain

> **Problem:** In traditional factoring, settlement happens behind closed doors. Disputes are common and resolution is slow.

**How we fix it:** Every fund flow is an on-chain ERC-20 transfer, fully auditable:

| Action | On-Chain Effect |
|--------|----------------|
| **Fund** | Funder's mUSDC → Contract escrow. On full funding: askAmount-1% to seller, 1% to platform |
| **Settle** | Seller's mUSDC (faceValue) → Contract. Funders redeem pro-rata shares |
| **Redeem** | Contract → Funder (pro-rata share of repaid faceValue, includes discount yield) |
| **Default** | Seller's deposit → Funders (slashed pro-rata via `claimDefault`) |
| **Cancel** | Contract → Funders (escrowed funds refunded) |

No escrow black box. No dispute resolution committee. The contract is the arbiter. Every transaction has a hash, every state change emits an event, and anyone can verify the full history on [Arbiscan](https://sepolia.arbiscan.io/).

---

## How It Works

```
Seller                          TEE (Intel SGX)                    Funder
  |                                  |                               |
  |-- register + deposit mUSDC ----->|                               |
  |   (skin-in-the-game)            |                               |
  |                                  |                               |
  |-- encrypt invoice (AES-256) --->|                               |
  |   via DataProtector              |                               |
  |                                  |-- score risk inside enclave   |
  |                                  |   (no raw data leaves TEE)    |
  |<-- risk tier + brackets --------|                               |
  |                                  |                               |
  |-- list on marketplace + ask --->|                               |
  |   (only tier/bracket/discount)   |                               |
  |                                  |                               |
  |                                  |               browse listings |
  |                                  |     fund invoice (mUSDC) ------|
  |<-- receive askAmount (mUSDC) ----                                |
  |                                  |                               |
  |-- repay funder (settle) ------->|                               |
  |   or funder claims default       |<-- deposit slashed to funder  |
```

### Full Flow

1. **Register** - Seller deposits mUSDC as collateral (min 100 mUSDC). Optionally verifies identity via mock Plaid bank link.
2. **Protect** - Seller encrypts invoice data client-side. iExec DataProtector stores the encrypted blob on IPFS and registers an on-chain dataset NFT.
3. **Score** - Seller grants TEE iApp access. The iApp decrypts data inside Intel SGX, computes a risk tier (A/B/C), and outputs only the anonymized score. Raw data never leaves the enclave.
4. **List** - Scored invoice goes on the marketplace with risk tier, amount bracket, maturity bucket, discount rate, and ask amount. No PII exposed.
5. **Fund** - Funder reviews anonymized metadata and funds the invoice. mUSDC is transferred directly to the seller. A privacy flip grants the funder encrypted data access via DataProtector.
6. **Settle** - Seller repays the funder (>= ask amount) in mUSDC. On default, funder claims the seller's registration deposit as partial compensation.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4 |
| Wallet | Reown AppKit (WalletConnect), Wagmi, Viem |
| Data Privacy | iExec DataProtector (AES-256 encryption, IPFS, on-chain NFT) |
| TEE Scoring | Python iApp running in Intel SGX via iExec |
| Smart Contracts | Solidity — RocqMarketplace + MockUSD (ERC-20) |
| Chain | Arbitrum Sepolia (Chain ID 421614) |
| Database | MongoDB Atlas (Mongoose), GridFS for encrypted files |
| File Encryption | AES-256-GCM via Web Crypto API, key derived from wallet signature |
| Notifications | Sonner (toast notifications) |
| Package Manager | Bun |

---

## Setup

### Prerequisites

- Node.js 18+ / Bun
- Docker (for iApp local testing)
- A Web3 wallet (MetaMask, Coinbase Wallet, Brave Wallet, or WalletConnect-compatible)

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment variables

Copy the example and fill in your values:

```bash
cp .env.example .env.local
```

```env
# Reown AppKit project ID - get one at https://cloud.reown.com/app
NEXT_PUBLIC_REOWN_PROJECT_ID=your_project_id

# MongoDB Atlas connection string - get one at https://cloud.mongodb.com (free tier)
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/?appName=YourApp

# (Optional) Deployed iApp address on Arbitrum Sepolia
# Without this, the dashboard uses mock scoring
NEXT_PUBLIC_SCORING_IAPP_ADDRESS=

# (Optional) Deployed contracts on Arbitrum Sepolia
# Without these, listing uses off-chain DB only
NEXT_PUBLIC_MOCKUSD_ADDRESS=
NEXT_PUBLIC_MARKETPLACE_ADDRESS=

# Admin private key for server-side contract calls (e.g. verifySeller)
# ADMIN_PRIVATE_KEY=
```

### 3. Start the dev server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Smart Contracts

Deployed on **Arbitrum Sepolia** (chain ID 421614). Two contracts:

### Mock USDC (mUSDC) — ERC-20 Stablecoin

A test stablecoin with open minting. Anyone can call `mint(address, amount)` for testing.

- Symbol: **mUSDC**, 6 decimals (like USDC)
- Source: `contracts/MockUSD.sol`

### RocqMarketplace (V2 — Hybrid Escrow)

The core marketplace contract. All fund flows use mUSDC via ERC-20 `transferFrom` with a **hybrid escrow model** and **1% platform fee**.

| Function | Description |
|----------|-------------|
| `registerSeller(deposit)` | Register as a seller with mUSDC deposit (min 100 mUSDC) |
| `topUpDeposit(amount)` | Add to existing deposit |
| `withdrawDeposit(amount)` | Withdraw deposit (no active funded listings) |
| `verifySeller(seller)` | Admin marks seller as verified (e.g. after Plaid/Stripe) |
| `listInvoice(...)` | List with `faceValue` + `discountBps` (min 4%). Contract computes askAmount. |
| `fundInvoice(listingId, amount)` | Fund a listing — mUSDC goes to **contract escrow**. On full funding: auto-releases `askAmount - 1% fee` to seller, `fee` to platform. |
| `settleInvoice(listingId)` | Seller repays `faceValue` to contract. Funders can then redeem. |
| `redeemFunds(listingId)` | Funder claims pro-rata share of repaid `faceValue`. Earns the discount as yield. |
| `cancelInvoice(listingId)` | Seller cancels — contract refunds escrowed funds to funders. |
| `claimDefault(listingId)` | Funder claims default — slashes seller's deposit (pro-rata). |
| `getSellerProfile(seller)` | View seller stats (deposit, verified, listed/funded/settled/defaulted counts) |

**Escrow flow:**
```
FUND:    funder --mUSDC--> contract (escrow)
FULL:    contract --askAmount-fee--> seller, --fee--> platform
SETTLE:  seller --faceValue--> contract
REDEEM:  contract --proRataShare--> funder (each claims individually)
CANCEL:  contract --refund--> funders (from escrow)
DEFAULT: contract --slashedDeposit--> funders (pro-rata)
```

**Trust model:**
- Seller deposits mUSDC as collateral on registration
- Funds held in smart contract escrow until fully funded (not sent directly to seller)
- 1% platform fee deducted on full funding
- On default, funder reclaims `min(deposit, contribution)` from seller's deposit (pro-rata)
- Seller reputation tracked on-chain: totalListed, totalFunded, totalSettled, totalDefaulted

### Compile & Deploy

```bash
# Compile contracts
bun run compile

# Deploy to Arbitrum Sepolia
DEPLOYER_PRIVATE_KEY=0x... bun run deploy:sepolia

# Reuse existing MockUSD when redeploying marketplace only
DEPLOYER_PRIVATE_KEY=0x... REUSE_MOCKUSD=0x... bun run deploy:sepolia
```

After deployment, add the contract addresses to `.env.local`:

```env
NEXT_PUBLIC_MOCKUSD_ADDRESS=0x...
NEXT_PUBLIC_MARKETPLACE_ADDRESS=0x...
```

---

## iApp (TEE Risk Scorer)

The `iapp/` directory contains a Python application that runs inside iExec's TEE. It receives encrypted invoice data, decrypts it inside Intel SGX, and outputs a risk score.

### How protected data arrives

iExec DataProtector serializes each field with [Borsh](https://borsh.io/) encoding and packs them into a zip file. The iApp deserializes strings (u32 length-prefix + UTF-8), floats (f64 little-endian IEEE 754), and booleans (single byte).

### Local testing

```bash
cd iapp

# Generate mock protected data (borsh + zip format)
node create-mock.mjs

# Test the iApp in Docker
npx @iexec/iapp test --protectedData default
```

Expected output: `Scoring complete: Tier A | 10k-50k | 30d`

### Deploy to Arbitrum Sepolia

```bash
cd iapp
npx @iexec/iapp deploy --chain arbitrum-sepolia-testnet
```

After deployment, add the app address to `.env.local`:

```env
NEXT_PUBLIC_SCORING_IAPP_ADDRESS=0x<deployed-address>
```

Without a deployed iApp, the dashboard uses mock scoring (simulated locally).

---

## Project Structure

```
iRocq/
├── src/
│   ├── app/
│   │   ├── page.tsx                        # Landing page
│   │   ├── layout.tsx                      # Root layout with Web3 providers + Toaster
│   │   ├── error.tsx                       # Error boundary
│   │   ├── globals.css                     # Global styles and theme
│   │   ├── dashboard/page.tsx              # Seller dashboard (register, protect, score, list)
│   │   ├── marketplace/page.tsx            # Browse listed invoices
│   │   ├── invoice/[id]/page.tsx           # Invoice detail (fund, settle, cancel, default)
│   │   ├── verify/page.tsx                 # Verify protected data + process via TEE
│   │   └── api/
│   │       ├── invoices/
│   │       │   ├── route.ts                # POST create, GET list by owner
│   │       │   └── [id]/
│   │       │       ├── route.ts            # GET single, PATCH update
│   │       │       └── files/route.ts      # POST upload encrypted file, GET list/download
│   │       ├── marketplace/route.ts        # GET open listings
│   │       └── verify-seller/route.ts      # POST mock Plaid seller verification
│   ├── components/
│   │   ├── Navbar.tsx                      # Navigation bar
│   │   ├── InvoiceForm.tsx                 # Create invoice form
│   │   ├── InvoiceList.tsx                 # Invoice list with verify, grant, file upload
│   │   ├── InvoiceCard.tsx                 # Marketplace invoice card
│   │   ├── FilterBar.tsx                   # Risk/amount/maturity filters
│   │   ├── RiskBadge.tsx                   # A/B/C risk tier badge
│   │   ├── GrantAccessPanel.tsx            # Grant DataProtector access to users
│   │   ├── PlaidMockModal.tsx              # Mock Plaid bank verification flow
│   │   └── StepProgress.tsx                # Protect > Score > List progress
│   ├── lib/
│   │   ├── api.ts                          # Client-side fetch wrapper for API routes
│   │   ├── crypto.ts                       # AES-256-GCM encrypt/decrypt (Web Crypto)
│   │   ├── mongodb.ts                      # Mongoose connection singleton
│   │   ├── gridfs.ts                       # MongoDB GridFS upload/download helpers
│   │   └── contractMappings.ts             # Risk tier / amount bracket / maturity ↔ uint8 mappings
│   ├── models/
│   │   └── Invoice.ts                      # Mongoose schema (invoice + listing + scoring + files)
│   ├── hooks/
│   │   ├── useDataProtector.ts             # React hook for iExec DataProtector SDK
│   │   └── useChainSwitch.ts               # ensureArbitrumSepolia() chain switching helper
│   ├── config/
│   │   ├── wagmiConfig.ts                  # Wagmi + Reown AppKit configuration
│   │   ├── wagmiNetworks.ts                # Bellecour, Arbitrum, Arbitrum Sepolia
│   │   └── marketplaceAbi.ts               # Contract ABIs + addresses from env
│   ├── context/
│   │   └── index.tsx                       # Web3 context providers
│   └── types/
│       └── invoice.ts                      # TypeScript types (Invoice, MarketplaceListing, etc.)
├── contracts/
│   ├── RocqMarketplace.sol                 # Marketplace contract (register, list, fund, settle, default)
│   └── MockUSD.sol                         # ERC-20 test stablecoin
├── scripts/
│   └── deploy.js                           # Hardhat deployment script
├── hardhat.config.ts                       # Hardhat config (Arbitrum Sepolia network)
├── test/                                   # Contract tests (56 tests)
├── iapp/
│   ├── src/app.py                          # Python risk scorer (borsh + zip deserialization)
│   ├── Dockerfile                          # Alpine Python 3.13 container
│   ├── iapp.config.json                    # iExec iApp config
│   ├── create-mock.mjs                     # Generate mock protected data for testing
│   └── mock/protectedData/default          # Binary mock data (borsh-serialized zip)
├── package.json
├── tsconfig.json
└── .env.example
```

---

## Database Schema

Single `invoices` collection with embedded sub-documents:

```
Invoice
├── invoiceId               (string, unique)
├── name                    (string)
├── owner                   (string, wallet address)
├── status                  (draft → protecting → protected → scoring → scored → listed → funded → settled | defaulted)
├── protectedDataAddress    (string, iExec on-chain dataset address)
├── riskTier                (A | B | C)
├── amountBracket           (1k-10k | 10k-50k | 50k-100k | 100k-500k | 500k+)
├── maturityBucket          (30d | 60d | 90d | 120d)
├── discountBps             (number, basis points)
├── askAmount               (string, mUSDC amount seller wants)
├── txHash                  (string, DataProtector transaction hash)
├── listing                 (embedded)
│   ├── status              (open | funded | settled | cancelled | defaulted)
│   ├── listingId           (number, on-chain listing ID)
│   ├── discountBps
│   ├── askAmount
│   ├── funder
│   ├── fundedAmount
│   ├── listedAt
│   ├── fundedAt
│   ├── listingTxHash
│   └── fundingTxHash
├── scoring                 (embedded)
│   ├── riskTier
│   ├── scoredAt
│   ├── taskId
│   └── dealId
├── files[]                 (embedded array)
│   ├── filename
│   ├── mimeType
│   ├── size
│   ├── storageKey          (GridFS ObjectId)
│   └── iv                  (AES-GCM initialization vector)
└── grantLog[]              (embedded array)
    ├── grantedTo
    ├── app
    ├── volume
    └── grantedAt
```

Encrypted file blobs are stored in MongoDB GridFS (`invoiceFiles` bucket). Files are encrypted client-side with AES-256-GCM before upload; only the wallet owner can decrypt.

---

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/invoices` | Create an invoice record |
| GET | `/api/invoices?owner=0x...` | List invoices by wallet address |
| GET | `/api/invoices/[id]` | Get single invoice |
| PATCH | `/api/invoices/[id]` | Update invoice (status, scoring, listing, grants) |
| POST | `/api/invoices/[id]/files` | Upload encrypted file (FormData: file, iv, filename, mimeType) |
| GET | `/api/invoices/[id]/files` | List file refs, or download with `?fileId=` |
| GET | `/api/marketplace` | Get all invoices with listing status "open" |
| POST | `/api/verify-seller` | Mock Plaid seller verification (admin calls `verifySeller` on-chain) |

---

## Encrypted File Upload Flow

1. User clicks "Upload File" on an invoice in the dashboard
2. Wallet signs a message (no gas) to derive an encryption key
3. PBKDF2 derives a 256-bit AES key from the signature
4. File is encrypted with AES-256-GCM in the browser
5. Ciphertext + IV sent to `/api/invoices/[id]/files`
6. Server stores the blob in MongoDB GridFS, metadata in `invoice.files[]`
7. Only the wallet owner can decrypt (same signature required)

---

## Compatible Wallets

- MetaMask
- Coinbase Wallet
- Brave Wallet
- WalletConnect
- Zerion

---

## Development

```bash
bun run dev          # Start dev server
bun run build        # Production build
bun start            # Start production server
bun run lint         # Lint code
bun run compile      # Compile Solidity contracts
bun run deploy:sepolia  # Deploy contracts to Arbitrum Sepolia
```

---

## Resources

- [iExec Documentation](https://docs.iex.ec/)
- [iExec DataProtector](https://docs.iex.ec/references/dataProtector)
- [iExec iApp Generator](https://docs.iex.ec/references/iapp-generator/getting-started)
- [Reown AppKit](https://docs.reown.com/appkit/next/core/installation)
- [MongoDB Atlas](https://cloud.mongodb.com)
- [Arbitrum Sepolia](https://sepolia.arbiscan.io/)
