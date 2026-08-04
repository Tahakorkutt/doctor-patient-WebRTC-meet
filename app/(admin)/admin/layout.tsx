import { ReactNode } from 'react';

import AdminNavbar from '@/components/AdminNavbar';

const AdminLayout = ({ children }: { children: ReactNode }) => {
  return (
    <main className="relative min-h-screen bg-white">
      <AdminNavbar />
      <div className="px-6 pb-10 pt-28 sm:px-14">{children}</div>
    </main>
  );
};

export default AdminLayout;
