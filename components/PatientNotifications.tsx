'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { getAuthToken } from '@/lib/auth-storage';
import { PatientNotification } from '@/lib/appointment-types';

const formatDate = (value: string) =>
  new Date(value).toLocaleString('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

const PatientNotifications = () => {
  const [notifications, setNotifications] = useState<PatientNotification[]>([]);

  const loadNotifications = async () => {
    const token = getAuthToken();
    if (!token) return;

    try {
      const { notifications: list } = await api.getPatientNotifications(token);
      setNotifications(list);
    } catch {
      setNotifications([]);
    }
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const handleMarkRead = async (id: string) => {
    const token = getAuthToken();
    if (!token) return;

    await api.markPatientNotificationRead(token, id);
    loadNotifications();
  };

  const handleMarkAllRead = async () => {
    const token = getAuthToken();
    if (!token) return;

    await api.markAllPatientNotificationsRead(token);
    loadNotifications();
  };

  return (
    <div className="rounded-[20px] border border-brand/30 bg-brand-soft text-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 px-6 py-4">
        <div>
          <h2 className="text-xl font-bold text-white">Bildirimler</h2>
          <p className="text-sm text-white/80">
            {unreadCount > 0
              ? `${unreadCount} yeni bildirim`
              : 'Randevu bildirimleriniz'}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            onClick={handleMarkAllRead}
            className="bg-white/20 text-white hover:bg-white/30"
          >
            Tümünü okundu işaretle
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="px-6 py-8 text-center text-white/80">
          Henüz randevu bildirimi bulunmuyor.
        </p>
      ) : (
        <ul className="divide-y divide-white/20">
          {notifications.map((notification) => (
            <li
              key={notification.id}
              className={`px-6 py-4 ${notification.isRead ? 'opacity-70' : 'bg-white/10'}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-white">{notification.message}</p>
                  <p className="mt-1 text-xs text-white/70">
                    {formatDate(notification.createdAt)}
                  </p>
                  {notification.appointment && (
                    <>
                      <p className="mt-2 text-sm text-white/90">
                        Randevu:{' '}
                        {formatDate(notification.appointment.scheduledAt)}
                      </p>
                      {notification.appointment.description && (
                        <p className="mt-1 text-sm text-white/80">
                          {notification.appointment.description}
                        </p>
                      )}
                      <span className="mt-2 inline-block rounded-full bg-white/20 px-3 py-1 text-xs text-white">
                        {notification.appointment.status === 'pending'
                          ? 'Beklemede'
                          : notification.appointment.status}
                      </span>
                    </>
                  )}
                </div>

                {!notification.isRead && (
                  <Button
                    onClick={() => handleMarkRead(notification.id)}
                    className="bg-white text-brand hover:bg-white/90"
                  >
                    Okundu
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default PatientNotifications;
