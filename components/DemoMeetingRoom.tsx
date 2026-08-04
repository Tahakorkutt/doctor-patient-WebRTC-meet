'use client';

type DemoMeetingRoomProps = {
  meetingId: string;
};

const DemoMeetingRoom = ({ meetingId }: DemoMeetingRoomProps) => {
  return (
    <main className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-dark-1 p-6 text-white">
      <div className="flex size-32 items-center justify-center rounded-full bg-dark-3">
        <span className="text-5xl">📹</span>
      </div>
      <h1 className="text-3xl font-bold">Demo Meeting</h1>
      <p className="max-w-md text-center text-sky-2">
        Demo modundasınız. Görüşme arayüzü önizlemesi.
      </p>
      <p className="rounded bg-dark-3 px-4 py-2 text-sm">
        Meeting ID: <span className="font-mono">{meetingId}</span>
      </p>
    </main>
  );
};

export default DemoMeetingRoom;
