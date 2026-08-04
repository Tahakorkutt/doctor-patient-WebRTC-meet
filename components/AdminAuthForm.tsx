'use client';

import { FormEvent, useState } from 'react';

import BrandLogo from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/providers/AuthProvider';

const AdminAuthForm = () => {
  const { loginAdmin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await loginAdmin(email, password);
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
    <div className="flex min-h-screen bg-white">
      <section className="relative hidden w-1/2 overflow-hidden bg-white lg:flex">
        <div className="relative z-10 flex flex-col justify-between p-12 text-brand">
          <div className="rounded-xl bg-white px-4 py-3">
            <BrandLogo height={52} />
          </div>

          <div className="max-w-lg space-y-4">
            <span className="inline-block rounded-full bg-brand/10 px-4 py-1 text-sm font-medium text-brand">
              Yönetim Paneli
            </span>
            <h1 className="text-5xl font-extrabold leading-tight text-brand">
              Hastane operasyonlarını tek ekrandan izleyin.
            </h1>
            <p className="text-lg text-brand/80">
              Doktor ve hasta sayılarını, görüşme sürelerini ve durumlarını
              anlık takip edin.
            </p>
          </div>

          <p className="text-sm text-brand/70">
            Admin hesabını Postman ile oluşturabilirsiniz.
          </p>
        </div>
      </section>

      <section className="flex w-full items-center justify-center bg-brand-soft px-6 py-10 lg:w-1/2">
        <div className="w-full max-w-md rounded-2xl border border-white/20 bg-white/10 p-8 shadow-2xl backdrop-blur-sm">
          <div className="mb-8 space-y-2 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-white">Admin Girişi</h2>
            <p className="text-white/80">
              Yönetim paneline erişmek için giriş yapın.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="email"
              placeholder="E-posta"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="border-none bg-white/20 text-white placeholder:text-white/60"
            />
            <Input
              type="password"
              placeholder="Şifre"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="border-none bg-white/20 text-white placeholder:text-white/60"
            />

            {error && (
              <p className="rounded-lg bg-red-500/20 px-3 py-2 text-sm text-white">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-white text-brand hover:bg-white/90"
            >
              {isSubmitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
};

export default AdminAuthForm;
