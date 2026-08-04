'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';
import { Meeting } from '@/lib/meeting-types';

const DoctorActiveMeetingBanner = () => {
  const router = useRouter();
  const { token } = useAuth();
  const [meeting, setMeeting] = useState<Meeting | null>(null);

  useEffect(() => {
    if (!token) return;

    const loadMeeting = async () => {
      try {
        const { meeting: activeMeeting } =
          await api.getDoctorActiveMeeting(token);
        setMeeting(activeMeeting);
      } catch {
        setMeeting(null);
      }
    };

    void loadMeeting();
    const interval = setInterval(loadMeeting, 5000);
    return () => clearInterval(interval);
  }, [token]);

  if (!meeting) return null;

  const patientName =
    meeting.patient && 'username' in meeting.patient
      ? meeting.patient.username
      : 'Hasta';

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-emerald-300 bg-emerald-50 px-6 py-4">
      <div>
        <p className="text-sm text-emerald-700">Aktif görüşme devam ediyor</p>
        <p className="text-lg font-semibold text-emerald-900">
          {patientName} ile görüşmeye kaldığınız yerden dönebilirsiniz
        </p>
        <p className="mt-1 text-xs text-emerald-700/80">
          Elektrik veya bağlantı kesintisinde görüşme kaydı açık kalır.
        </p>
      </div>

      <Button
        className="bg-emerald-700 px-6 text-white hover:bg-emerald-800"
        onClick={() => router.push(`/meeting/${meeting.id}`)}
      >
        Görüşmeye Dön
      </Button>
    </div>
  );
};

export default DoctorActiveMeetingBanner;
