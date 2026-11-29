# Silejaa

Next.js app lives in the `-t/` directory.

## Vercel settings
- Root Directory: `-t`
- Framework: Next.js
- Node.js: 22.x
- Build Command: `npm run build`
- Output Directory: framework default

This draft upgrades Next.js and React. The existing lockfile must be refreshed before merging. Run from the repository root:

```sh
cd ./-t
npm install
npm run lint
npm run typecheck
npm run build
git add package-lock.json
```

Commit the regenerated lockfile, then use `npm ci` for repeatable installs. Do not bypass security deployment checks.

Optional environment variables:
- `NEXT_PUBLIC_USELESS_MINT`: verified mainnet SPL token mint; balance lookup is disabled until configured.
- `NEXT_PUBLIC_SOLANA_RPC_URL`: browser-safe, mainnet RPC endpoint; no private API credentials. Public Solana RPC is the fallback and may be rate limited.

Wallet connection and token balance queries are read-only. No signing or transfers.
