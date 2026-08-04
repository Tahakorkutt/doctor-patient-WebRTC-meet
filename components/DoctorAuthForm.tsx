'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FormEvent, useState } from 'react';

import BrandLogo from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/providers/AuthProvider';

const DoctorAuthForm = ({ mode }: { mode?: 'login' | 'register' }) => {
  const pathname = usePathname();
  const { loginDoctor, registerDoctor } = useAuth();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLogin = !pathname.includes('/sign-up');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      if (isLogin) {
        await loginDoctor(email, password);
      } else {
        await registerDoctor({
          email,
          fullName,
          specialty,
          password,
        });
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Bir hata oluştu.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-dark-2">
      <section className="relative hidden w-1/2 overflow-hidden bg-white lg:flex">
        <div className="relative z-10 flex flex-col justify-between p-12 text-brand">
          <div className="rounded-xl bg-white px-4 py-3">
            <BrandLogo height={52} />
          </div>

          <div className="max-w-lg space-y-4">
            <span className="inline-block rounded-full bg-brand/10 px-4 py-1 text-sm font-medium text-brand">
              Doktor Girişi
            </span>
            <h1 className="text-5xl font-extrabold leading-tight text-brand">
              Hastalarınızla online muayene odası.
            </h1>
            <p className="text-lg text-brand/80">
              Güvenli video görüşmeleri başlatın, randevularınızı yönetin ve
              hasta takibini tek panelden yapın.
            </p>
          </div>

          <p className="text-sm text-brand/70">
            Demo: doktor@yoom.com / password123
          </p>
        </div>
      </section>

      <section className="flex w-full items-center justify-center bg-brand-soft px-6 py-10 lg:w-1/2">
        <div className="w-full max-w-md rounded-2xl border border-white/20 bg-white/10 p-8 shadow-2xl backdrop-blur-sm">
          <div className="mb-8 space-y-2 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-white">
              {isLogin ? 'Doktor Girişi' : 'Doktor Kaydı'}
            </h2>
            <p className="text-white/80">
              {isLogin
                ? 'Hekim hesabınızla giriş yapın.'
                : 'Yeni doktor hesabı oluşturun.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/90" htmlFor="fullName">
                    Ad Soyad
                  </label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Dr. Ad Soyad"
                    className="border-none bg-white/20 text-white placeholder:text-white/50"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/90" htmlFor="specialty">
                    Uzmanlık
                  </label>
                  <Input
                    id="specialty"
                    value={specialty}
                    onChange={(event) => setSpecialty(event.target.value)}
                    placeholder="Kardiyoloji"
                    className="border-none bg-white/20 text-white placeholder:text-white/50"
                    required
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-white/90" htmlFor="email">
                E-posta
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="doktor@hastane.com"
                className="border-none bg-white/20 text-white placeholder:text-white/50"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-white/90" htmlFor="password">
                Şifre
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="border-none bg-white/20 text-white placeholder:text-white/50"
                required
              />
            </div>

            {error && (
              <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-white text-base font-semibold text-brand hover:bg-white/90"
            >
              {isSubmitting
                ? 'Lütfen bekleyin...'
                : isLogin
                  ? 'Giriş Yap'
                  : 'Kayıt Ol'}
            </Button>
          </form>

          <div className="mt-6 space-y-3 text-center text-sm text-white/80">
            {isLogin ? (
              <p>
                Hesabınız yok mu?{' '}
                <Link
                  href="/doctor/sign-up"
                  className="font-semibold text-white underline-offset-2 hover:underline"
                >
                  Kayıt olun
                </Link>
              </p>
            ) : (
              <p>
                Zaten hesabınız var mı?{' '}
                <Link
                  href="/doctor/sign-in"
                  className="font-semibold text-white underline-offset-2 hover:underline"
                >
                  Giriş yapın
                </Link>
              </p>
            )}
            <p>
              Hasta mısınız?{' '}
              <Link
                href="/sign-in"
                className="font-semibold text-white underline-offset-2 hover:underline"
              >
                Hasta girişi
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default DoctorAuthForm;
