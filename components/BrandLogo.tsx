import Image from 'next/image';

import { BRAND_LOGO_ALT, BRAND_LOGO_SRC } from '@/lib/branding';
import { cn } from '@/lib/utils';

type BrandLogoProps = {
  className?: string;
  height?: number;
  priority?: boolean;
};

const BrandLogo = ({
  className,
  height = 40,
  priority = false,
}: BrandLogoProps) => {
  const width = Math.round(height * 4.2);

  return (
    <Image
      src={BRAND_LOGO_SRC}
      alt={BRAND_LOGO_ALT}
      width={width}
      height={height}
      priority={priority}
      className={cn('h-auto w-auto object-contain', className)}
      style={{ height, width: 'auto', maxWidth: width }}
    />
  );
};

export default BrandLogo;
