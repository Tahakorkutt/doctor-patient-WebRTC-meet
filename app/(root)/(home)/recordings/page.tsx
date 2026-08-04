import PatientMeetingHistory from '@/components/PatientMeetingHistory';

const RecordingsPage = () => {
  return (
    <section className="flex size-full flex-col gap-10 text-brand">
      <div>
        <h1 className="text-3xl font-bold">Görüşme Kayıtları</h1>
        <p className="mt-2 text-brand/80">
          Doktorunuzla yaptığınız görüşmelerin tarih ve saat bilgileri
        </p>
      </div>

      <PatientMeetingHistory />
    </section>
  );
};

export default RecordingsPage;
