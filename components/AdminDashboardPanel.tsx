'use client';

import { useEffect, useState } from 'react';
import { Activity, Stethoscope, Users, Video } from 'lucide-react';

import Loader from '@/components/Loader';
import LiveClock from '@/components/LiveClock';
import { api } from '@/lib/api';
import { AdminDashboard } from '@/lib/admin-types';
import { useAuth } from '@/providers/AuthProvider';

const formatDateTime = (value: string | null) => {
  if (!value) return '—';

  return new Date(value).toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const statusLabel = (status: 'active' | 'ended') =>
  status === 'active' ? 'Devam ediyor' : 'Tamamlandı';

const AdminDashboardPanel = () => {
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    let isMounted = true;

    const load = async () => {
      try {
        const data = await api.admin.getDashboard(token);
        if (!isMounted) return;
        setDashboard(data);
        setError('');
      } catch (loadError) {
        if (!isMounted) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Panel yüklenemedi.',
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void load();
    const interval = window.setInterval(load, 8000);

    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, [token]);

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">
        {error || 'Dashboard verisi alınamadı.'}
      </div>
    );
  }

  const { stats, meetings, doctors, patients } = dashboard;

  const cards = [
    {
      label: 'Toplam Doktor',
      value: stats.totalDoctors,
      icon: Stethoscope,
    },
    {
      label: 'Toplam Hasta',
      value: stats.totalPatients,
      icon: Users,
    },
    {
      label: 'Toplam Görüşme',
      value: stats.totalMeetings,
      icon: Video,
    },
    {
      label: 'Aktif Görüşme',
      value: stats.activeMeetings,
      icon: Activity,
    },
  ];

  return (
    <section className="flex size-full flex-col gap-6 text-brand">
      <div className="h-[220px] w-full rounded-[20px] bg-brand-soft text-white">
        <div className="flex h-full flex-col justify-between p-8 lg:p-11">
          <span className="inline-block w-fit rounded-full bg-white/20 px-4 py-1 text-sm text-white/90">
            Admin Dashboard
          </span>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold lg:text-4xl">
                Operasyon Özeti
              </h1>
              <p className="mt-2 text-white/80">
                Doktor, hasta ve görüşme metriklerini canlı izleyin.
              </p>
            </div>
            <LiveClock />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="rounded-2xl border border-brand/10 bg-white p-5 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-brand/70">{card.label}</p>
                <span className="rounded-full bg-brand/10 p-2 text-brand">
                  <Icon className="size-4" />
                </span>
              </div>
              <p className="text-3xl font-bold text-brand">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand/10 bg-white shadow-sm">
        <div className="border-b border-brand/10 px-5 py-4">
          <h2 className="text-lg font-semibold text-brand">Görüşmeler</h2>
          <p className="text-sm text-brand/70">
            Doktor, hasta, başlangıç, bitiş, süre ve durum
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-brand/5 text-brand/80">
              <tr>
                <th className="px-5 py-3 font-medium">Doktor</th>
                <th className="px-5 py-3 font-medium">Hasta</th>
                <th className="px-5 py-3 font-medium">Başlama</th>
                <th className="px-5 py-3 font-medium">Bitiş</th>
                <th className="px-5 py-3 font-medium">Süre</th>
                <th className="px-5 py-3 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody>
              {meetings.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-brand/60"
                  >
                    Henüz görüşme kaydı yok.
                  </td>
                </tr>
              ) : (
                meetings.map((meeting) => (
                  <tr
                    key={meeting.id}
                    className="border-t border-brand/5 text-brand"
                  >
                    <td className="px-5 py-3 font-medium">
                      {meeting.doctorName}
                    </td>
                    <td className="px-5 py-3">{meeting.patientName}</td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {formatDateTime(meeting.startedAt)}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {formatDateTime(meeting.endedAt)}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {meeting.duration}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          meeting.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {statusLabel(meeting.status)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-brand/10 bg-white shadow-sm">
          <div className="border-b border-brand/10 px-5 py-4">
            <h2 className="text-lg font-semibold text-brand">Doktorlar</h2>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {doctors.map((doctor) => (
              <div
                key={doctor.id}
                className="flex items-center justify-between border-t border-brand/5 px-5 py-3"
              >
                <div>
                  <p className="font-medium text-brand">{doctor.fullName}</p>
                  <p className="text-xs text-brand/60">{doctor.specialty}</p>
                </div>
                <p className="text-xs text-brand/50">{doctor.email}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-brand/10 bg-white shadow-sm">
          <div className="border-b border-brand/10 px-5 py-4">
            <h2 className="text-lg font-semibold text-brand">Hastalar</h2>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {patients.map((patient) => (
              <div
                key={patient.id}
                className="flex items-center justify-between border-t border-brand/5 px-5 py-3"
              >
                <div>
                  <p className="font-medium text-brand">{patient.username}</p>
                  <p className="text-xs text-brand/60">
                    Kayıt: {formatDateTime(patient.createdAt)}
                  </p>
                </div>
                <p className="text-xs text-brand/50">{patient.email}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default AdminDashboardPanel;
