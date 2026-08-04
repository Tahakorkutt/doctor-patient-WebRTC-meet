'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';
import { Meeting } from '@/lib/meeting-types';

const ActiveMeetingBanner = () => {
  const router = useRouter();
  const { token } = useAuth();
  const [meeting, setMeeting] = useState<Meeting | null>(null);

  useEffect(() => {
    const loadMeeting = async () => {
      if (!token) return;

      try {
        const { meeting: activeMeeting } = await api.getPatientActiveMeeting(token);
        setMeeting(activeMeeting);
      } catch {
        setMeeting(null);
      }
    };

    loadMeeting();
    const interval = setInterval(loadMeeting, 5000);
    return () => clearInterval(interval);
  }, []);

  if (!meeting?.doctor) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-brand/30 bg-brand/10 px-6 py-4">
      <div>
        <p className="text-sm text-brand">Aktif görüşme daveti</p>
        <p className="text-lg font-semibold text-brand">
          {meeting.doctor.fullName} sizi görüşmeye davet ediyor
        </p>
        <p className="text-sm text-brand/80">{meeting.doctor.specialty}</p>
        <p className="mt-1 text-xs text-brand/70">
          Görüşme ücreti: 200 ₺ (iyzico ile ödeme gerekir)
        </p>
      </div>

      <Button
        className="bg-brand px-6 hover:bg-brand/90"
        onClick={() => router.push(`/meeting/${meeting.id}`)}
      >
        Görüşmeye Katıl
      </Button>
    </div>
  );
};

export default ActiveMeetingBanner;
