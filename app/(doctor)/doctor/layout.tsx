import { Metadata } from 'next';
import { ReactNode } from 'react';

import DoctorNavbar from '@/components/DoctorNavbar';
import StreamVideoProvider from '@/providers/StreamClientProvider';

import { BRAND_NAME } from '@/lib/branding';

export const metadata: Metadata = {
  title: `${BRAND_NAME} Doktor Paneli`,
  description: 'Metropol Hastanesi doktor görüşme paneli',
};

const DoctorLayout = ({ children }: { children: ReactNode }) => {
  return (
    <StreamVideoProvider>
      <main className="relative min-h-screen bg-white">
        <DoctorNavbar />
        <section className="px-6 pb-6 pt-28 sm:px-14">
          <div className="w-full">{children}</div>
        </section>
      </main>
    </StreamVideoProvider>
  );
};

export default DoctorLayout;
