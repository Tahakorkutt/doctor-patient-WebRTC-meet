'use client';

import { useEffect, useState } from 'react';

const formatTime = (date: Date) =>
  date.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'full',
  }).format(date);

type LiveClockProps = {
  timeClassName?: string;
};

const LiveClock = ({
  timeClassName = 'text-4xl font-extrabold lg:text-6xl',
}: LiveClockProps) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const update = () => setNow(new Date());
    update();

    const intervalId = window.setInterval(update, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <h1 className={timeClassName}>{formatTime(now)}</h1>
      <p className="text-lg font-medium text-white/90 lg:text-2xl">
        {formatDate(now)}
      </p>
    </div>
  );
};

export default LiveClock;
