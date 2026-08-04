'use client';

import Image from 'next/image';
import Link from 'next/link';

import BrandLogo from '@/components/BrandLogo';
import { getDisplayName } from '@/lib/auth-types';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/button';

const DoctorNavbar = () => {
  const { user, logout } = useAuth();

  if (!user || user.role !== 'doctor') return null;

  return (
    <nav className="flex-between fixed z-50 w-full border-b border-gray-200 bg-white px-6 py-4 lg:px-10">
      <Link href="/doctor" className="flex items-center">
        <BrandLogo height={40} />
      </Link>

      <div className="flex items-center gap-3">
        <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 sm:inline">
          {user.specialty}
        </span>
        <div className="flex items-center gap-2">
          <Image
            src={user.imageUrl}
            width={32}
            height={32}
            alt={getDisplayName(user)}
            className="rounded-full"
          />
          <span className="text-sm text-black max-sm:hidden">
            {getDisplayName(user)}
          </span>
        </div>
        <Button
          onClick={logout}
          className="bg-gray-100 text-black hover:bg-gray-200"
        >
          Çıkış
        </Button>
      </div>
    </nav>
  );
};

export default DoctorNavbar;
