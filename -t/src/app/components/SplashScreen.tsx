import Image from 'next/image';

export default function SplashScreen() {
  return <div className="silejaa-intro flex min-h-dvh items-center justify-center bg-black"><Image src="/sileejaa.svg" alt="Sileejaa" width={280} height={58} priority /></div>;
}
