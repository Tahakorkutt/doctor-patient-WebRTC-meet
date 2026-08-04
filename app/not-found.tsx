import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#161925] p-6 text-white">
      <h1 className="text-2xl font-bold">Sayfa bulunamadı</h1>
      <Link href="/sign-in" className="text-[#0E78F9] hover:underline">
        Giriş sayfasına dön
      </Link>
    </main>
  );
}
