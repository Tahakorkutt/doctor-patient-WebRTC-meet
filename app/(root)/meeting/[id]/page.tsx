'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader } from 'lucide-react';

import Alert from '@/components/Alert';
import DemoMeetingRoom from '@/components/DemoMeetingRoom';
import MeetingPaymentGate from '@/components/MeetingPaymentGate';
import MeetingRoom from '@/components/MeetingRoom';
import MeetingSetup from '@/components/MeetingSetup';
import TelehealthMeetingRoom from '@/components/TelehealthMeetingRoom';
import { useGetCallById } from '@/hooks/useGetCallById';
import { useUser } from '@/hooks/useUser';
import { api } from '@/lib/api';
import { IS_STREAM_ENABLED } from '@/lib/config';
import { Meeting } from '@/lib/meeting-types';
import { StreamCall, StreamTheme } from '@stream-io/video-react-sdk';

const MeetingPage = () => {
  const { id } = useParams();
  const { isLoaded, user, token } = useUser();
  const { call, isCallLoading } = useGetCallById(id);
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [telehealthMeeting, setTelehealthMeeting] = useState<Meeting | null>(null);
  const [isTelehealthLoading, setIsTelehealthLoading] = useState(true);

  useEffect(() => {
    const loadTelehealthMeeting = async () => {
      if (!id || !user || !token) {
        setIsTelehealthLoading(false);
        return;
      }

      try {
        const { meeting } = await api.getMeeting(token, String(id));
        console.log('[MeetingPage] görüşme yüklendi', {
          meetingId: meeting.id,
          doctorId: meeting.doctorId,
          patientId: meeting.patientId,
          userId: user.id,
          userRole: user.role,
          isMeetingDoctor: meeting.doctorId === user.id,
          isMeetingPatient: meeting.patientId === user.id,
        });
        setTelehealthMeeting(meeting);
      } catch (loadError) {
        console.error('[MeetingPage] görüşme yüklenemedi', loadError);
        setTelehealthMeeting(null);
      } finally {
        setIsTelehealthLoading(false);
      }
    };

    if (isLoaded) {
      loadTelehealthMeeting();
    }
  }, [id, isLoaded, token, user]);

  if (!isLoaded || isTelehealthLoading || (IS_STREAM_ENABLED && isCallLoading)) {
    return <Loader />;
  }

  if (telehealthMeeting && user && token) {
    const isMeetingDoctor = user.id === telehealthMeeting.doctorId;
    const isMeetingPatient = user.id === telehealthMeeting.patientId;

    if (!isMeetingDoctor && !isMeetingPatient) {
      return (
        <Alert title="Bu görüşmeye katılma yetkiniz yok. Hasta iseniz farklı tarayıcıda hasta hesabıyla giriş yapın; doktor oturumu açıksa önce çıkış yapın." />
      );
    }

    if (isMeetingPatient) {
      return (
        <MeetingPaymentGate meeting={telehealthMeeting} user={user} />
      );
    }

    return (
      <TelehealthMeetingRoom
        key={`${telehealthMeeting.id}-${token}`}
        meeting={telehealthMeeting}
        user={user}
        authToken={token}
      />
    );
  }

  if (!IS_STREAM_ENABLED) {
    return <DemoMeetingRoom meetingId={String(id)} />;
  }

  if (!call) {
    return (
      <p className="text-center text-3xl font-bold text-white">
        Görüşme bulunamadı
      </p>
    );
  }

  const notAllowed =
    call.type === 'invited' &&
    (!user || !call.state.members.find((member) => member.user.id === user.id));

  if (notAllowed) {
    return <Alert title="Bu görüşmeye katılma yetkiniz yok" />;
  }

  return (
    <main className="h-screen w-full">
      <StreamCall call={call}>
        <StreamTheme>
          {!isSetupComplete ? (
            <MeetingSetup setIsSetupComplete={setIsSetupComplete} />
          ) : (
            <MeetingRoom />
          )}
        </StreamTheme>
      </StreamCall>
    </main>
  );
};

export default MeetingPage;
