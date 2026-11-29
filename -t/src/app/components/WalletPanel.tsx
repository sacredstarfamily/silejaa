'use client';

import { useEffect, useState } from 'react';

type PublicKey = { toString(): string };
type Provider = {
  isPhantom?: boolean;
  connect: () => Promise<{ publicKey: PublicKey }>;
  disconnect: () => Promise<void>;
  on: (event: string, listener: (key?: PublicKey | null) => void) => void;
  off: (event: string, listener: (key?: PublicKey | null) => void) => void;
};
const getProvider = () => (window as Window & { phantom?: { solana?: Provider } }).phantom?.solana;
const mint = process.env.NEXT_PUBLIC_USELESS_MINT;
const rpc = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const validKey = (value: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);

export default function WalletPanel() {
  const [address, setAddress] = useState('');
  const [balance, setBalance] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const provider = getProvider();
    if (!provider?.isPhantom) return;
    const update = (key?: PublicKey | null) => {
      setAddress(key?.toString() || '');
      setBalance('');
      setMessage('');
    };
    provider.on('accountChanged', update);
    provider.on('disconnect', update);
    return () => {
      provider.off('accountChanged', update);
      provider.off('disconnect', update);
    };
  }, []);

  async function connect() {
    const provider = getProvider();
    if (!provider?.isPhantom) {
      setMessage('Open this page in the Phantom browser or install the Phantom extension.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { publicKey } = await provider.connect();
      setAddress(publicKey.toString());
      setBalance('');
    } catch {
      setMessage('Wallet connection was cancelled or failed.');
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    try {
      await getProvider()?.disconnect();
      setAddress('');
      setBalance('');
      setMessage('');
    } catch {
      setMessage('Unable to disconnect. Try again in Phantom.');
    }
  }

  async function readBalance() {
    if (!address || !mint || !validKey(mint)) return;
    setBusy(true);
    setMessage('');
    setBalance('');
    try {
      const response = await fetch(rpc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTokenAccountsByOwner', params: [address, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }] }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error('RPC unavailable');
      const data = await response.json() as { error?: unknown; result?: { value: Array<{ account: { data: { parsed: { info: { tokenAmount: { amount: string; decimals: number } } } } } }> } };
      if (data.error || !data.result) throw new Error('RPC error');
      const amounts = data.result.value.map(item => item.account.data.parsed.info.tokenAmount);
      const decimals = amounts[0]?.decimals ?? 0;
      const raw = amounts.reduce((sum, item) => sum + BigInt(item.amount), BigInt(0)).toString().padStart(decimals + 1, '0');
      if (getProvider() && address) {
        // Ignore results if the provider account changed while the request was pending.
        const current = (getProvider() as Provider & { publicKey?: PublicKey }).publicKey;
        if (current && current.toString() !== address) return;
        setBalance(decimals ? raw.slice(0, -decimals) + '.' + raw.slice(-decimals) : raw);
      }
    } catch {
      setMessage('Unable to read token balance. Try again or check the configured RPC.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full rounded-2xl border border-white/20 bg-white/5 p-5 text-sm">
      <h2 className="mb-2 text-lg font-semibold">Solana wallet</h2>
      <p className="mb-4 text-white/70">Connect Phantom to view your USELESS token balance. No transactions or signatures are requested.</p>
      {address ? (
        <>
          <p className="mb-4 break-all font-mono text-xs" aria-label="Connected wallet address">{address}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" disabled={busy || !mint || !validKey(mint)} onClick={readBalance} className="rounded-lg bg-violet-600 px-4 py-2 font-medium disabled:opacity-50">Check USELESS balance</button>
            <button type="button" disabled={busy} onClick={disconnect} className="rounded-lg border border-white/30 px-4 py-2 disabled:opacity-50">Disconnect</button>
          </div>
          {balance !== '' && <p className="mt-4 break-all" role="status">{balance} USELESS</p>}
        </>
      ) : (
        <button type="button" disabled={busy} onClick={connect} className="rounded-lg bg-violet-600 px-5 py-3 font-semibold disabled:opacity-50">{busy ? 'Connecting…' : 'Connect Phantom'}</button>
      )}
      {(!mint || !validKey(mint)) && <p className="mt-3 text-white/60">Token mint is not configured.</p>}
      {mint && validKey(mint) && <a className="mt-3 block underline" href={'https://explorer.solana.com/address/' + mint} target="_blank" rel="noopener noreferrer">View token on Solana Explorer</a>}
      {message && <p className="mt-3 text-amber-200" role="status">{message}</p>}
    </section>
  );
}
