/* eslint-disable camelcase */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import HomeCard from './HomeCard';
import MeetingModal from './MeetingModal';
import TurkishDatePicker from './TurkishDatePicker';
import { useUser } from '@/hooks/useUser';
import Loader from './Loader';
import { Textarea } from './ui/textarea';
import { useToast } from './ui/use-toast';
import { api } from '@/lib/api';
import { getAuthToken } from '@/lib/auth-storage';
import { getSelectedDoctor } from '@/lib/selection-storage';

const initialValues = {
  dateTime: new Date(),
  description: '',
};

const MeetingTypeList = () => {
  const router = useRouter();
  const [meetingState, setMeetingState] = useState<
    'isScheduleMeeting' | undefined
  >(undefined);
  const [values, setValues] = useState(initialValues);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [appointmentCreated, setAppointmentCreated] = useState(false);
  const { user } = useUser();
  const { toast } = useToast();
  const selectedDoctor = getSelectedDoctor();

  const createAppointment = async () => {
    if (!user) return;

    const token = getAuthToken();
    if (!token) return;

    if (!selectedDoctor) {
      toast({ title: 'Önce doktor seçmelisiniz' });
      router.push('/select-doctor');
      return;
    }

    if (!values.dateTime) {
      toast({ title: 'Lütfen tarih ve saat seçin' });
      return;
    }

    if (values.dateTime.getTime() < Date.now()) {
      toast({ title: 'Geçmiş bir tarih seçemezsiniz' });
      return;
    }

    setIsSubmitting(true);

    try {
      await api.createAppointment(token, {
        scheduledAt: values.dateTime.toISOString(),
        description: values.description,
      });

      setAppointmentCreated(true);
      toast({
        title: 'Randevu oluşturuldu',
        description: 'Doktorunuza bildirim gönderildi.',
      });
    } catch (error) {
      toast({
        title:
          error instanceof Error
            ? error.message
            : 'Randevu oluşturulamadı',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const closeScheduleModal = () => {
    setMeetingState(undefined);
    setAppointmentCreated(false);
    setValues(initialValues);
  };

  if (!user) return <Loader />;

  return (
    <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
      <HomeCard
        img="/icons/schedule.svg"
        title="Randevu Planla"
        description="Doktorunuzla randevu alın"
        className="bg-brand"
        handleClick={() => setMeetingState('isScheduleMeeting')}
      />
      <HomeCard
        img="/icons/Video.svg"
        title="Görüntülü Görüşme"
        description="Kamera ve mikrofon ile canlı muayene"
        className="bg-brand"
      />
      <HomeCard
        img="/icons/chat.svg"
        title="Anlık Mesajlaşma"
        description="Görüşme sırasında yazılı iletişim alanı"
        className="bg-brand"
      />
      <HomeCard
        img="/icons/recordings.svg"
        title="Kayıtları Görüntüle"
        description="Doktor görüşme geçmişiniz"
        className="bg-brand"
        handleClick={() => router.push('/recordings')}
      />

      <MeetingModal
        isOpen={meetingState === 'isScheduleMeeting' && !appointmentCreated}
        onClose={closeScheduleModal}
        title="Randevu Oluştur"
        buttonText={isSubmitting ? 'Oluşturuluyor...' : 'Randevu Oluştur'}
        buttonDisabled={isSubmitting}
        handleClick={createAppointment}
      >
        {selectedDoctor ? (
          <p className="rounded-lg bg-white/10 px-4 py-3 text-sm text-white/90">
            Doktor: <span className="font-semibold text-white">{selectedDoctor.fullName}</span>
            {' · '}
            {selectedDoctor.specialty}
          </p>
        ) : (
          <p className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">
            Randevu almak için önce doktor seçmelisiniz.
          </p>
        )}

        <div className="flex flex-col gap-2.5">
          <label className="text-base font-normal leading-[22.4px] text-white/80">
            Açıklama (isteğe bağlı)
          </label>
          <Textarea
            className="border-none bg-white/10 text-white placeholder:text-white/50 focus-visible:ring-0 focus-visible:ring-offset-0"
            placeholder="Şikayetinizi veya notunuzu yazın..."
            onChange={(e) =>
              setValues({ ...values, description: e.target.value })
            }
          />
        </div>

        <div className="flex w-full flex-col gap-2.5">
          <label className="text-base font-normal leading-[22.4px] text-white/80">
            Tarih ve saat seçin
          </label>
          <TurkishDatePicker
            selected={values.dateTime}
            onChange={(date) => setValues({ ...values, dateTime: date! })}
            showTimeSelect
            timeFormat="HH:mm"
            timeIntervals={15}
            minDate={new Date()}
            className="w-full rounded bg-white/10 p-2 text-white focus:outline-none"
            calendarClassName="turkish-datepicker"
          />
        </div>
      </MeetingModal>

      <MeetingModal
        isOpen={meetingState === 'isScheduleMeeting' && appointmentCreated}
        onClose={closeScheduleModal}
        title="Randevu Oluşturuldu"
        className="text-center"
        buttonText="Tamam"
        handleClick={closeScheduleModal}
        image="/icons/checked.svg"
      >
        <p className="text-white/80">
          Randevunuz kaydedildi. Doktorunuza bildirim gönderildi.
        </p>
      </MeetingModal>
    </section>
  );
};

export default MeetingTypeList;
