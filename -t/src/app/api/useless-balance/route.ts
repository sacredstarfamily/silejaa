import { USELESS_MINT } from '../../lib/useless';

export const dynamic = 'force-dynamic';

type TokenAccount = {
  account: { data: { parsed: { info: {
    owner: string; mint: string; tokenAmount: { amount: string; decimals: number };
  } } } };
};

const headers = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const owner = new URL(request.url).searchParams.get('owner') ?? '';
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(owner)) {
    return Response.json({ error: 'Invalid wallet address' }, { status: 400, headers });
  }

  try {
    const response = await fetch(process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'getTokenAccountsByOwner',
        params: [owner, { mint: USELESS_MINT }, { encoding: 'jsonParsed', commitment: 'confirmed' }],
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('RPC unavailable');
    const payload: { error?: unknown; result?: { value: TokenAccount[] } } = await response.json();
    if (payload.error || !Array.isArray(payload.result?.value)) throw new Error('Invalid RPC response');

    let total = BigInt(0);
    let decimals: number | undefined;
    for (const entry of payload.result.value) {
      const info = entry.account.data.parsed.info;
      const amount = info.tokenAmount;
      if (info.owner !== owner || info.mint !== USELESS_MINT ||
          !/^\d+$/.test(amount.amount) || !Number.isInteger(amount.decimals) ||
          amount.decimals < 0 || amount.decimals > 255 ||
          (decimals !== undefined && decimals !== amount.decimals)) throw new Error('Invalid token data');
      decimals = amount.decimals;
      total += BigInt(amount.amount);
    }
    const precision = decimals ?? 0;
    const raw = total.toString().padStart(precision + 1, '0');
    const balance = precision === 0 ? raw :
      raw.slice(0, -precision) + ('.' + raw.slice(-precision)).replace(/\.?0+$/, '');
    return Response.json({ balance }, { headers });
  } catch {
    return Response.json({ error: 'Balance unavailable' }, { status: 502, headers });
  }
}
