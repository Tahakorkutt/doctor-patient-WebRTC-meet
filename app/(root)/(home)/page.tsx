import ActiveMeetingBanner from '@/components/ActiveMeetingBanner';
import LiveClock from '@/components/LiveClock';
import MeetingTypeList from '@/components/MeetingTypeList';
import PatientNotifications from '@/components/PatientNotifications';
import SelectedDoctorBanner from '@/components/SelectedDoctorBanner';

const Home = () => {
  return (
    <section className="flex size-full flex-col gap-5 text-brand">
      <SelectedDoctorBanner />
      <ActiveMeetingBanner />

      <PatientNotifications />

      <div className="h-[303px] w-full rounded-[20px] bg-brand-soft text-white">
        <div className="flex h-full flex-col justify-between max-md:px-5 max-md:py-8 lg:p-11">
          <h2 className="glassmorphism max-w-[320px] rounded py-2 text-center text-base font-normal">
            Yaklaşan randevunuz için hazır olun
          </h2>
          <LiveClock timeClassName="text-4xl font-extrabold lg:text-7xl" />
        </div>
      </div>

      <MeetingTypeList />
    </section>
  );
};

export default Home;
