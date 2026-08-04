'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

import Loader from '@/components/Loader';
import { api } from '@/lib/api';
import { getAuthToken } from '@/lib/auth-storage';
import { PatientListItem } from '@/lib/patient-types';

const PatientList = () => {
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadPatients = async () => {
      const token = getAuthToken();

      if (!token) {
        setError('Oturum bulunamadı.');
        setIsLoading(false);
        return;
      }

      try {
        const { patients: list } = await api.getPatients(token);
        setPatients(list);
      } catch {
        setError('Hastalar yüklenemedi.');
      } finally {
        setIsLoading(false);
      }
    };

    loadPatients();
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
        {error}
      </p>
    );
  }

  if (patients.length === 0) {
    return (
      <div className="rounded-[20px] border border-brand/30 bg-brand-soft px-6 py-10 text-center text-white">
        <p className="text-lg font-medium">Henüz kayıtlı hasta yok</p>
        <p className="mt-2 text-sm text-white/80">
          Hastalar kayıt oldukça burada listelenecek.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-brand/30 bg-brand-soft text-white">
      <div className="border-b border-white/20 px-6 py-4">
        <h2 className="text-xl font-bold">Hastalarım</h2>
        <p className="text-sm text-white/80">{patients.length} hasta kayıtlı</p>
      </div>

      <ul className="divide-y divide-white/20">
        {patients.map((patient) => (
          <li
            key={patient.id}
            className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-white/10"
          >
            <Image
              src={patient.imageUrl}
              alt={patient.username}
              width={48}
              height={48}
              className="rounded-full"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{patient.username}</p>
              <p className="truncate text-sm text-white/80">{patient.email}</p>
            </div>
            <span className="hidden rounded-full bg-white/20 px-3 py-1 text-xs font-medium sm:inline">
              Hasta
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default PatientList;
