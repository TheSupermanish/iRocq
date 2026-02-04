# Rocq - Confidential Invoice Factoring

Rocq is a decentralized invoice factoring platform where invoice data stays private. Sellers encrypt invoices with iExec DataProtector, a TEE (Trusted Execution Environment) scores them without seeing raw data, and buyers fund them on a marketplace using only anonymized risk metadata.

---

## How It Works

```
Seller                          TEE (Intel SGX)                    Buyer
  |                                  |                               |
  |-- encrypt invoice (AES-256) ---->|                               |
  |   via DataProtector              |                               |
  |                                  |-- score risk inside enclave   |
  |                                  |   (no raw data leaves TEE)    |
  |<-- risk tier + brackets ---------|                               |
  |                                  |                               |
  |-- list on marketplace ---------->|                               |
  |   (only tier/bracket/discount)   |                               |
  |                                  |                               |
  |                                  |               browse listings |
  |                                  |               fund invoice ---|
  |<-- receive funds (smart contract)                                |
```

1. **Protect** - Seller encrypts invoice data client-side. iExec DataProtector stores the encrypted blob on IPFS and registers an on-chain dataset NFT.
2. **Score** - Seller grants TEE iApp access. The iApp decrypts data inside Intel SGX, computes a risk tier (A/B/C), and outputs only the anonymized score. Raw data never leaves the enclave.
3. **List** - Scored invoice goes on the marketplace with risk tier, amount bracket, maturity bucket, and discount rate. No PII exposed.
4. **Fund** - Buyer reviews anonymized metadata and funds the invoice at the listed discount.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4 |
| Wallet | Reown AppKit (WalletConnect), Wagmi, Viem |
| Data Privacy | iExec DataProtector (AES-256 encryption, IPFS, on-chain NFT) |
| TEE Scoring | Python iApp running in Intel SGX via iExec |
| Database | MongoDB Atlas (Mongoose), GridFS for encrypted files |
| File Encryption | AES-256-GCM via Web Crypto API, key derived from wallet signature |
| Smart Contract | Solidity (RocqMarketplace.sol) |
| Chain | iExec Bellecour (Chain ID 134) |

---

## Setup

### Prerequisites

- Node.js 18+
- npm
- Docker (for iApp local testing)
- A Web3 wallet (MetaMask, Coinbase Wallet, Brave Wallet, or WalletConnect-compatible)

### 1. Install dependencies

```bash
npm install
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

# (Optional) Deployed iApp address on Bellecour - enables real TEE scoring and grant access
NEXT_PUBLIC_SCORING_IAPP_ADDRESS=0x...
```

### 3. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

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

### Deploy to Bellecour

```bash
cd iapp
npx @iexec/iapp deploy --chain bellecour
```

This is interactive - it builds the Docker image, pushes to Docker Hub, and registers the app on-chain. After deployment, add the app address to `.env.local`:

```env
NEXT_PUBLIC_SCORING_IAPP_ADDRESS=0x<deployed-address>
```

Without a deployed iApp, the dashboard uses mock scoring (simulated locally).

---

## Project Structure

```
rocq/
├── src/
│   ├── app/
│   │   ├── page.tsx                        # Landing page
│   │   ├── layout.tsx                      # Root layout with Web3 providers
│   │   ├── globals.css                     # Global styles and theme
│   │   ├── dashboard/page.tsx              # Seller dashboard (protect, score, list)
│   │   ├── marketplace/page.tsx            # Browse listed invoices
│   │   ├── invoice/[id]/page.tsx           # Invoice detail + funding
│   │   ├── verify/page.tsx                 # Verify protected data + process via TEE
│   │   └── api/
│   │       ├── invoices/
│   │       │   ├── route.ts                # POST create, GET list by owner
│   │       │   └── [id]/
│   │       │       ├── route.ts            # GET single, PATCH update
│   │       │       └── files/route.ts      # POST upload encrypted file, GET list/download
│   │       └── marketplace/route.ts        # GET open listings
│   ├── components/
│   │   ├── Navbar.tsx                      # Navigation bar
│   │   ├── InvoiceForm.tsx                 # Create invoice form
│   │   ├── InvoiceList.tsx                 # Invoice list with verify, grant, file upload
│   │   ├── InvoiceCard.tsx                 # Marketplace invoice card
│   │   ├── FilterBar.tsx                   # Risk/amount/maturity filters
│   │   ├── RiskBadge.tsx                   # A/B/C risk tier badge
│   │   ├── GrantAccessPanel.tsx            # Grant DataProtector access to users
│   │   └── StepProgress.tsx                # Protect > Score > List progress
│   ├── lib/
│   │   ├── api.ts                          # Client-side fetch wrapper for API routes
│   │   ├── crypto.ts                       # AES-256-GCM encrypt/decrypt (Web Crypto)
│   │   ├── mongodb.ts                      # Mongoose connection singleton
│   │   └── gridfs.ts                       # MongoDB GridFS upload/download helpers
│   ├── models/
│   │   └── Invoice.ts                      # Mongoose schema (invoice + listing + scoring + files)
│   ├── hooks/
│   │   └── useDataProtector.ts             # React hook for iExec DataProtector SDK
│   ├── config/
│   │   ├── wagmiConfig.ts                  # Wagmi + Reown AppKit configuration
│   │   └── wagmiNetworks.ts                # Bellecour, Arbitrum, Arbitrum Sepolia
│   ├── context/
│   │   └── index.tsx                       # Web3 context providers
│   └── types/
│       └── invoice.ts                      # TypeScript types (Invoice, MarketplaceListing, etc.)
├── contracts/
│   └── RocqMarketplace.sol                 # Solidity marketplace contract
├── iapp/
│   ├── src/app.py                          # Python risk scorer (borsh + zip deserialization)
│   ├── Dockerfile                          # Alpine Python 3.13 container
│   ├── iapp.config.json                    # iExec iApp config
│   ├── create-mock.mjs                     # Generate mock protected data for testing
│   └── mock/protectedData/default          # Binary mock data (borsh-serialized zip)
├── next.config.ts                          # Webpack aliases and fallbacks
├── package.json
├── tsconfig.json
└── .env.example
```

---

## Database Schema

Single `invoices` collection with embedded sub-documents:

```
Invoice
├── invoiceId          (string, unique)
├── name               (string)
├── owner              (string, wallet address)
├── status             (draft → protecting → protected → scoring → scored → listed → funded → settled)
├── protectedDataAddress  (string, iExec on-chain dataset address)
├── riskTier           (A | B | C)
├── amountBracket      (1k-10k | 10k-50k | 50k-100k | 100k-500k | 500k+)
├── maturityBucket     (30d | 60d | 90d | 120d)
├── discountBps        (number, basis points)
├── txHash             (string, DataProtector transaction hash)
├── listing            (embedded)
│   ├── status         (open | funded | settled)
│   ├── discountBps
│   ├── funder
│   ├── listedAt
│   └── fundedAt
├── scoring            (embedded)
│   ├── riskTier
│   ├── scoredAt
│   └── taskId
├── files[]            (embedded array)
│   ├── filename
│   ├── mimeType
│   ├── size
│   ├── storageKey     (GridFS ObjectId)
│   └── iv             (AES-GCM initialization vector)
└── grantLog[]         (embedded array)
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

## Smart Contract

`contracts/RocqMarketplace.sol` is a minimal Solidity contract for on-chain marketplace operations:

- `listInvoice()` - Seller lists a scored invoice with anonymized metadata
- `fundInvoice()` - Buyer funds an open listing (ETH transferred to seller)
- `settleInvoice()` - Seller marks invoice as settled after maturity
- `cancelInvoice()` - Seller cancels an open listing
- `getOpenListings()` - View all open listings

---

## Compatible Wallets

iExec Bellecour works with:

- MetaMask
- Coinbase Wallet
- Brave Wallet
- WalletConnect
- Zerion

---

## Development

```bash
npm run dev       # Start dev server
npm run build     # Production build
npm start         # Start production server
npm run lint      # Lint code
```

---

## Resources

- [iExec Documentation](https://docs.iex.ec/)
- [iExec DataProtector](https://docs.iex.ec/references/dataProtector)
- [iExec iApp Generator](https://docs.iex.ec/references/iapp-generator/getting-started)
- [Reown AppKit](https://docs.reown.com/appkit/next/core/installation)
- [MongoDB Atlas](https://cloud.mongodb.com)
