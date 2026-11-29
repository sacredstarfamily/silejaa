import Image from 'next/image';
import WalletPanel from './components/WalletPanel';

export default function Home() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-black px-6 py-16 text-white">
      <svg aria-hidden="true" viewBox="0 0 304 112" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-30">
        <g stroke="currentColor" strokeWidth=".5" fill="none">
          <polygon className="silejaa-star" points="152,4 170,38 204,56 170,74 152,108 134,74 100,56 134,38" />
          <circle cx="152" cy="56" r="26" />
        </g>
      </svg>
      <div className="silejaa-intro flex w-full max-w-md flex-col items-center gap-6 text-center">
        <Image src="/sileejaa.svg" alt="Sileejaa" width={280} height={58} priority />
        <h1 className="text-xl font-medium">A simple and fast way to create a website</h1>
        <WalletPanel />
      </div>
    </main>
  );
}
