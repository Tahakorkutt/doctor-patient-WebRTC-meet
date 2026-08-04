'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

import Loader from '@/components/Loader';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';
import { Meeting } from '@/lib/meeting-types';

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('tr-TR', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

const formatDuration = (createdAt: string, endedAt: string | null) => {
  if (!endedAt) return null;

  const totalMinutes = Math.max(
    1,
    Math.round(
      (new Date(endedAt).getTime() - new Date(createdAt).getTime()) / 60000,
    ),
  );

  if (totalMinutes < 60) {
    return `${totalMinutes} dk`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours} sa ${minutes} dk` : `${hours} sa`;
};

const PatientMeetingHistory = () => {
  const { token } = useAuth();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadMeetings = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const { meetings: history } = await api.getPatientMeetings(token);
        setMeetings(history);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Görüşme geçmişi yüklenemedi',
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadMeetings();
  }, [token]);

  if (isLoading) return <Loader />;

  if (error) {
    return <p className="text-lg font-medium text-red-500">{error}</p>;
  }

  if (!meetings.length) {
    return (
      <div className="rounded-[20px] bg-brand-soft px-6 py-10 text-white">
        <h2 className="text-2xl font-bold">Henüz görüşme kaydı yok</h2>
        <p className="mt-2 text-white/80">
          Doktorunuzla görüştüğünüzde burada tarih, saat ve doktor bilgileri
          görünecek.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {meetings.map((meeting) => {
        const duration = formatDuration(meeting.createdAt, meeting.endedAt);
        const doctorName = meeting.doctor?.fullName || 'Doktor';
        const specialty = meeting.doctor?.specialty;
        const isActive = meeting.status === 'active';

        return (
          <section
            key={meeting.id}
            className="flex min-h-[220px] w-full flex-col justify-between rounded-[14px] bg-brand-soft px-5 py-8 text-white"
          >
            <article className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-3">
                <Image
                  src="/icons/recordings.svg"
                  alt="görüşme kaydı"
                  width={28}
                  height={28}
                />
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-white/15 text-white/80'
                  }`}
                >
                  {isActive ? 'Devam ediyor' : 'Tamamlandı'}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <h2 className="text-2xl font-bold">{doctorName}</h2>
                {specialty ? (
                  <p className="text-sm text-white/80">{specialty}</p>
                ) : null}
                <p className="text-base font-normal">
                  Başlangıç: {formatDateTime(meeting.createdAt)}
                </p>
                {meeting.endedAt ? (
                  <p className="text-base font-normal text-white/85">
                    Bitiş: {formatDateTime(meeting.endedAt)}
                  </p>
                ) : null}
                {duration ? (
                  <p className="text-sm text-white/70">Süre: {duration}</p>
                ) : null}
              </div>
            </article>
          </section>
        );
      })}
    </div>
  );
};

export default PatientMeetingHistory;
