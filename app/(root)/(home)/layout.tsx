import { Metadata } from 'next';
import { ReactNode } from 'react';

import Navbar from '@/components/Navbar';

import { BRAND_NAME } from '@/lib/branding';

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: 'Metropol Hastanesi tele-sağlık platformu',
};

const RootLayout = ({ children }: Readonly<{children: ReactNode}>) => {
  return (
    <main className="relative min-h-screen bg-white">
      <Navbar />

      <section className="flex min-h-screen flex-1 flex-col bg-white px-6 pb-6 pt-28 max-md:pb-14 sm:px-14">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </section>
    </main>
  );
};

export default RootLayout;
