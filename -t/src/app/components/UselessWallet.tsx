'use client';

import { useEffect, useState } from 'react';
import { USELESS_MINT } from '../lib/useless';

type PublicKey = { toBase58(): string };
type PhantomProvider = {
  isPhantom?: boolean;
  publicKey?: PublicKey | null;
  connect(): Promise<{ publicKey: PublicKey }>;
  disconnect(): Promise<void>;
  on(event: 'accountChanged' | 'disconnect', listener: (key?: PublicKey | null) => void): void;
  removeListener(event: 'accountChanged' | 'disconnect', listener: (key?: PublicKey | null) => void): void;
};

function phantomProvider() {
  const provider = (window as Window & {
    phantom?: { solana?: PhantomProvider };
  }).phantom?.solana;
  return provider?.isPhantom ? provider : undefined;
}

export default function UselessWallet() {
  const [address, setAddress] = useState('');
  const [balance, setBalance] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [balanceError, setBalanceError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const provider = phantomProvider();
    if (!provider) return;
    const changed = (key?: PublicKey | null) => {
      setBalance(null);
      setBalanceError('');
      setAddress(key?.toBase58() ?? '');
      setError('');
    };
    const disconnected = () => changed(null);
    provider.on('accountChanged', changed);
    provider.on('disconnect', disconnected);
    if (provider.publicKey) changed(provider.publicKey);
    return () => {
      provider.removeListener('accountChanged', changed);
      provider.removeListener('disconnect', disconnected);
    };
  }, []);

  useEffect(() => {
    if (!address) return;
    const controller = new AbortController();
    fetch('/api/useless-balance?owner=' + encodeURIComponent(address), {
      signal: controller.signal, cache: 'no-store',
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || typeof data.balance !== 'string') {
          throw new Error('Balance unavailable. Please try again.');
        }
        if (!controller.signal.aborted) setBalance(data.balance);
      })
      .catch(() => {
        if (!controller.signal.aborted) setBalanceError('Balance unavailable. Please try again.');
      });
    return () => controller.abort();
  }, [address, refresh]);

  async function connect() {
    setError('');
    const provider = phantomProvider();
    if (!provider) {
      setMissing(true);
      return;
    }
    setMissing(false);
    setBusy(true);
    try {
      const result = await provider.connect();
      setBalance(null);
      setBalanceError('');
      setAddress(result.publicKey.toBase58());
      setRefresh(value => value + 1);
    } catch {
      setError('Connection was not completed. You can try again.');
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setError('');
    try {
      await phantomProvider()?.disconnect();
      setAddress('');
      setBalance(null);
      setBalanceError('');
    } catch {
      setError('Could not disconnect. Please try again in Phantom.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="USELESS token wallet" className="relative z-20 mx-4 mt-8 w-full max-w-sm rounded-2xl border border-violet-400/30 bg-black/90 p-5 text-white shadow-xl">
      <p className="text-xs uppercase tracking-widest text-violet-300">Solana mainnet</p>
      <h2 className="mt-1 text-2xl font-semibold">$USELESS</h2>
      <p className="mt-2 text-sm text-neutral-300">Connect Phantom to view your USELESS balance. Connecting does not authorize spending or sign transactions.</p>
      {address ? (
        <div className="mt-4 space-y-3">
          <p className="break-all text-xs text-neutral-400" title={address}>{address}</p>
          <div aria-live="polite">
            <p className="text-xs text-neutral-400">Your balance</p>
            <p className="break-all text-2xl font-semibold">{balance === null ? (balanceError ? 'Unavailable' : 'Loading…') : balance + ' USELESS'}</p>
          </div>
          {balanceError && <p role="alert" className="text-sm text-amber-300">{balanceError}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => { setBalance(null); setBalanceError(''); setRefresh(value => value + 1); }} className="rounded-lg border border-neutral-600 px-3 py-2 text-sm">Refresh balance</button>
            <button type="button" disabled={busy} onClick={disconnect} className="rounded-lg border border-neutral-600 px-3 py-2 text-sm disabled:opacity-50">Disconnect</button>
          </div>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={connect} className="mt-4 w-full rounded-xl bg-violet-400 px-4 py-3 font-semibold text-black hover:bg-violet-300 disabled:opacity-50">{busy ? 'Connecting…' : 'Connect Phantom'}</button>
      )}
      {missing && (
        <p className="mt-3 text-sm text-neutral-300">On mobile, open this site inside Phantom’s in-app browser. On desktop, <a href="https://phantom.com/download" target="_blank" rel="noopener noreferrer" className="underline">install Phantom</a>.</p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-amber-300">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        <a href={'https://phantom.com/tokens/solana/' + USELESS_MINT} target="_blank" rel="noopener noreferrer" className="text-violet-300 underline">View / trade in Phantom</a>
        <a href={'https://solscan.io/token/' + USELESS_MINT} target="_blank" rel="noopener noreferrer" className="text-neutral-300 underline">Token explorer</a>
      </div>
      <p className="mt-3 break-all text-xs text-neutral-400">Mint: {USELESS_MINT}</p>
      <p className="mt-2 text-xs text-neutral-400">Balance lookup sends your public address to a Solana RPC service. USELESS is a volatile meme token.</p>
    </section>
  );
}
