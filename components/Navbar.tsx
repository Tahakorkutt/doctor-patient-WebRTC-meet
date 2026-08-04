'use client';

import Image from 'next/image';
import Link from 'next/link';

import BrandLogo from '@/components/BrandLogo';
import { getDisplayName } from '@/lib/auth-types';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import MobileNav from './MobileNav';

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="flex-between fixed z-50 w-full border-b border-gray-200 bg-white px-6 py-4 lg:px-10">
      <Link href="/" className="flex items-center">
        <BrandLogo height={44} priority className="max-sm:h-9" />
      </Link>

      <div className="flex items-center gap-4 sm:gap-6">
        {user && (
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex items-center gap-3 rounded-full bg-gray-100 py-1.5 pl-1.5 pr-4">
              <Image
                src={user.imageUrl}
                width={36}
                height={36}
                alt=""
                className="rounded-full"
              />
              <div className="hidden min-w-0 sm:block">
                <p className="truncate text-sm font-semibold text-black">
                  {getDisplayName(user)}
                </p>
              </div>
            </div>

            <Button
              onClick={logout}
              className="bg-gray-100 px-5 text-black hover:bg-gray-200"
            >
              Çıkış
            </Button>
          </div>
        )}

        <MobileNav />
      </div>
    </nav>
  );
};

export default Navbar;
