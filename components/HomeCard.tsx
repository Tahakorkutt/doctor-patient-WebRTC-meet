'use client';

import Image from 'next/image';

import { cn } from '@/lib/utils';

interface HomeCardProps {
  className?: string;
  img: string;
  title: string;
  description: string;
  handleClick?: () => void;
}

const HomeCard = ({ className, img, title, description, handleClick }: HomeCardProps) => {
  const isClickable = Boolean(handleClick);

  return (
    <section
      className={cn(
        'flex w-full min-h-[260px] flex-col justify-between rounded-[14px] bg-brand-soft px-4 py-6 text-white',
        isClickable ? 'cursor-pointer' : 'cursor-default',
        className
      )}
      onClick={handleClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={
        isClickable
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                handleClick?.();
              }
            }
          : undefined
      }
    >
      <div className="flex-center size-12 rounded-[10px] glassmorphism">
        <Image src={img} alt="" width={27} height={27} />
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="min-h-[64px] text-2xl font-bold leading-8">{title}</h1>
        <p className="min-h-[56px] text-lg font-normal leading-7 text-white/90">
          {description}
        </p>
      </div>
    </section>
  );
};

export default HomeCard;
