'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { SelectedDoctor } from '@/lib/doctor-types';
import { getSelectedDoctor } from '@/lib/selection-storage';

const SelectedDoctorBanner = () => {
  const router = useRouter();
  const [doctor, setDoctor] = useState<SelectedDoctor | null>(null);

  useEffect(() => {
    setDoctor(getSelectedDoctor());
  }, []);

  if (!doctor) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-brand/30 bg-brand-soft px-6 py-4 text-white">
      <div className="flex items-center gap-4">
        <Image
          src={doctor.imageUrl}
          alt={doctor.fullName}
          width={48}
          height={48}
          className="rounded-full"
        />
        <div>
          <p className="text-sm text-white/80">Seçili doktorunuz</p>
          <p className="text-lg font-semibold text-white">{doctor.fullName}</p>
          <p className="text-sm text-white/90">{doctor.specialty}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => router.push('/select-doctor')}
        className="rounded-lg border border-white/40 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white hover:text-brand"
      >
        Değiştir
      </button>
    </div>
  );
};

export default SelectedDoctorBanner;
