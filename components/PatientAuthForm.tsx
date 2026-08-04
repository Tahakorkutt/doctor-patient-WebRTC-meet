'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

import BrandLogo from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/providers/AuthProvider';

const PatientAuthForm = ({ mode }: { mode: 'login' | 'register' }) => {
  const router = useRouter();
  const { loginPatient, registerPatient } = useAuth();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLogin = mode === 'login';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      if (isLogin) {
        await loginPatient(email, password);
      } else {
        await registerPatient(email, username, password);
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
              Hasta Girişi
            </span>
            <h1 className="text-5xl font-extrabold leading-tight text-brand">
              Doktorunuzla güvenli video görüşmesi.
            </h1>
            <p className="text-lg text-brand/80">
              Randevularınıza katılın, görüşme linkinizi kullanın ve sağlık
              danışmanlığınızı evinizden alın.
            </p>
          </div>

          <p className="text-sm text-brand/70">
            Demo: hasta@yoom.com / password123
          </p>
        </div>
      </section>

      <section className="flex w-full items-center justify-center bg-brand-soft px-6 py-10 lg:w-1/2">
        <div className="w-full max-w-md rounded-2xl border border-white/20 bg-white/10 p-8 shadow-2xl backdrop-blur-sm">
          <div className="mb-8 space-y-2 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-white">
              {isLogin ? 'Hasta Girişi' : 'Hasta Kaydı'}
            </h2>
            <p className="text-white/80">
              {isLogin
                ? 'Hesabınıza giriş yaparak görüşmelerinize katılın.'
                : 'Yeni hasta hesabı oluşturun.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-white/90" htmlFor="username">
                  Ad Soyad
                </label>
                <Input
                  id="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Adınız Soyadınız"
                  className="border-none bg-white/20 text-white placeholder:text-white/50"
                  required
                />
              </div>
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
                placeholder="hasta@email.com"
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
                <button
                  type="button"
                  onClick={() => router.push('/sign-up')}
                  className="font-semibold text-white hover:underline"
                >
                  Kayıt olun
                </button>
              </p>
            ) : (
              <p>
                Zaten hesabınız var mı?{' '}
                <button
                  type="button"
                  onClick={() => router.push('/sign-in')}
                  className="font-semibold text-white hover:underline"
                >
                  Giriş yapın
                </button>
              </p>
            )}
            <p>
              Doktor musunuz?{' '}
              <button
                type="button"
                onClick={() => router.push('/doctor/sign-in')}
                className="font-semibold text-white hover:underline"
              >
                Doktor girişi
              </button>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PatientAuthForm;
