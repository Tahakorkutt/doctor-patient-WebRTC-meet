import DoctorActiveMeetingBanner from '@/components/DoctorActiveMeetingBanner';
import DoctorConsultationSection from '@/components/DoctorConsultationSection';
import DoctorNotifications from '@/components/DoctorNotifications';
import LiveClock from '@/components/LiveClock';
import PatientList from '@/components/PatientList';

const DoctorDashboard = () => {
  return (
    <section className="flex size-full flex-col gap-5 text-brand">
      <div className="h-[280px] w-full rounded-[20px] bg-brand-soft text-white">
        <div className="flex h-full flex-col justify-between p-8 lg:p-11">
          <span className="inline-block w-fit rounded-full bg-white/20 px-4 py-1 text-sm text-white/90">
            Doktor Paneli
          </span>
          <LiveClock />
        </div>
      </div>

      <DoctorActiveMeetingBanner />

      <DoctorNotifications />

      <PatientList />

      <DoctorConsultationSection />
    </section>
  );
};

export default DoctorDashboard;
