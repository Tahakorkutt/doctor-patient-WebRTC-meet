'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="tr">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#161925] p-6 text-white">
        <h1 className="text-2xl font-bold">Kritik hata</h1>
        <p className="max-w-md text-center text-[#C9DDFF]">
          Uygulama beklenmedik bir hatayla karşılaştı.
        </p>
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-[#0E78F9] px-4 py-2 font-semibold text-white"
        >
          Tekrar Dene
        </button>
      </body>
    </html>
  );
}
