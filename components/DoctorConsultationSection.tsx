'use client';

import DoctorPlanMeetingButton from '@/components/DoctorPlanMeetingButton';

const DoctorConsultationSection = () => {
  return (
    <div className="rounded-[20px] border border-brand/30 bg-brand-soft p-6 text-white">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Muayene İşlemleri</h2>
          <p className="text-sm text-white/80">
            Hasta seçerek görüntülü görüşme ve chat odası açın
          </p>
        </div>
        <DoctorPlanMeetingButton />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-white/20 bg-white/10 p-4">
          <p className="font-semibold">Görüntülü Görüşme</p>
          <p className="mt-1 text-sm text-white/80">
            Kamera ve mikrofon ile canlı muayene
          </p>
        </div>
        <div className="rounded-xl border border-white/20 bg-white/10 p-4">
          <p className="font-semibold">Anlık Mesajlaşma</p>
          <p className="mt-1 text-sm text-white/80">
            Görüşme sırasında yazılı iletişim
          </p>
        </div>
        <div className="rounded-xl border border-white/20 bg-white/10 p-4">
          <p className="font-semibold">Hasta Bildirimi</p>
          <p className="mt-1 text-sm text-white/80">
            Hasta ana sayfasında davet görünür
          </p>
        </div>
      </div>
    </div>
  );
};

export default DoctorConsultationSection;
