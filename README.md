# 🚗 DriveToken — RWA Taxi Marketplace on Solana

> **Solana Hackathon Submission** — Real-World Asset (RWA) tokenization of taxi fleet vehicles on the Solana blockchain.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Solana](https://img.shields.io/badge/Solana-Devnet-9945FF?logo=solana)](https://solana.com)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![Anchor](https://img.shields.io/badge/Anchor-0.30-orange)](https://www.anchor-lang.com)

---

## 🎯 Concept

**DriveToken** allows anyone to **tokenize their taxi vehicle** and raise capital from investors on-chain. Investors buy fractional tokens of a real, working car and earn proportional daily yield from its Yandex Fleet earnings — all settled automatically via Solana smart contracts.

```
Car Owner  →  Tokenize Car  →  Token Sale  →  Investors earn daily yield
    ↑                                                      ↓
Yandex Fleet  →  Oracle Sync  →  on-chain income data  ←  Claim Yield
```

### Key Features
- 🏎️ **Car tokenization** — mint Token-2022 fractional tokens for any taxi vehicle
- 💸 **Real Yield** — Yandex Fleet API syncs daily net earnings (after 24% platform commission deduction) to the blockchain
- 📊 **Dynamic APY** — calculated from real on-chain income data using `created_at` timestamp precision
- 💱 **SOL-native + KZT display** — all values stored as SOL lamports, displayed with live KZT equivalent via Binance API
- 🔒 **Oracle Access Control** — only the designated platform authority can publish income data (prevents yield inflation)
- ⚡ **SWR Caching** — frontend caches RPC responses to avoid Devnet rate limits

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    Solana Devnet                          │
│  ┌─────────────────────────────────────────────────────┐ │
│  │  drivetoken program (2dX82DcsdLC87yn...)            │ │
│  │  ┌────────────────────────────────────────────────┐ │ │
│  │  │  CarAccount PDA                                │ │ │
│  │  │  • owner, mint, make, model, year              │ │ │
│  │  │  • token_price_lamports, total_tokens          │ │ │
│  │  │  • total_income, total_mileage, total_rides     │ │ │
│  │  │  • created_at, last_update                     │ │ │
│  │  │  • yield_available, yield_distributed          │ │ │
│  │  └────────────────────────────────────────────────┘ │ │
│  └─────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
         ↑ publishOracle (Oracle Authority only)
         │
┌─────────────────────┐      ┌──────────────────────────┐
│  Next.js Backend    │      │  Yandex Fleet API        │
│  /api/oracle/sync   │←────→│  /v1/parks/orders/list   │
│  (Bearer token)     │      │  Net income = price×0.76 │
└─────────────────────┘      └──────────────────────────┘
         │
┌─────────────────────┐      ┌──────────────────────────┐
│  Next.js Frontend   │      │  Binance API             │
│  SWR Data Layer     │←────→│  SOL/USDT live rates     │
│  KZT display        │      │  → KZT conversion        │
└─────────────────────┘      └──────────────────────────┘
```

---

## 📦 Project Structure

```
solana-hackathon/
├── programs/
│   └── drivetoken/
│       └── src/lib.rs        # Anchor smart contract
├── tests/
│   └── drivetoken.ts         # Anchor integration tests
├── frontend/
│   ├── src/
│   │   ├── app/              # Next.js App Router pages
│   │   ├── components/       # UI components (CarCard, etc.)
│   │   ├── hooks/            # useRates (Binance SOL/KZT)
│   │   ├── lib/
│   │   │   └── yandexFleet.ts  # Yandex Fleet API integration
│   │   └── utils/
│   │       └── anchor.ts     # Blockchain data layer
│   └── .env.example          # Environment variable template
├── Anchor.toml
└── Cargo.toml
```

---

## 🚀 Quick Start

### Prerequisites
- [Rust & Cargo](https://rustup.rs/)
- [Solana CLI](https://docs.solana.com/cli/install-solana-cli-tools) (`>= 1.18`)
- [Anchor CLI](https://www.anchor-lang.com/docs/installation) (`= 0.30.1`)
- [Node.js](https://nodejs.org/en/) (`>= 18`)

### 1. Clone & Build Smart Contract

```bash
git clone https://github.com/your-username/drivetoken-solana
cd drivetoken-solana

# Build the Anchor program
anchor build

# Deploy to Devnet
anchor deploy --provider.cluster devnet
```

### 2. Run the Frontend

```bash
cd frontend

# Copy environment config
cp .env.example .env
# Edit .env — fill in ORACLE_PRIVATE_KEY, Yandex API keys, Program ID

npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 3. Oracle Sync (Manual)

```bash
# Trigger daily Yandex sync (requires CRON_SECRET in .env)
curl -X POST http://localhost:3000/api/oracle/sync \
  -H "Authorization: Bearer your-cron-secret"
```

---

## 🔑 Environment Variables

See [`frontend/.env.example`](./frontend/.env.example) for the full list.

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Solana RPC endpoint (default: devnet) |
| `NEXT_PUBLIC_PROGRAM_ID` | Deployed program address |
| `ORACLE_PRIVATE_KEY` | Base64-encoded oracle keypair (signs oracle txs) |
| `CRON_SECRET` | Bearer token to protect `/api/oracle/sync` |
| `YANDEX_API_KEY` | Yandex Fleet API key |
| `NEXT_PUBLIC_YANDEX_PARK_ID` | Yandex Fleet Park ID |

---

## 📜 Smart Contract Instructions

| Instruction | Description |
|---|---|
| `initialize_car` | Tokenize a car — creates CarAccount PDA + Token-2022 Mint |
| `buy_tokens` | Investor purchases fractional tokens, SOL goes to vault |
| `publish_oracle` | Oracle-only: publish Yandex income/mileage/rides data |
| `deposit_yield` | Car owner deposits SOL yield for distribution |
| `claim_yield` | Investor claims proportional yield from vault |

---

## 🧪 Tests

```bash
# Run Anchor test suite
anchor test
```

Tests cover: car initialization, token purchase math, oracle access control (`UnauthorizedOracle`), yield deposit & proportional claim.

---

## 💡 Income Calculation

Net income from Yandex is calculated as:

```
Net Income = Gross Fare × 0.76
```

*Deductions: 22% Yandex platform commission + 2% transaction costs*

APY projection:
```
APY = (Net Daily Income / (Token Price × Total Supply)) × 365 × 100%
```

Where `Net Daily Income = Total On-Chain Income / Days Since Tokenization`

---

## 🌍 Market

Kazakhstan taxi market — integrated with **Yandex Fleet** (dominant platform, >70% market share). Vehicles are tokenized in **SOL** with real-time **KZT** display (Binance rate feed).

---

## 📄 License

MIT © 2026 DriveToken Team
