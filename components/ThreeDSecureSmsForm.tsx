'use client';

import { Loader2, MessageSquareText, ShieldCheck, Smartphone } from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';

import BrandLogo from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type ThreeDSecureSmsFormProps = {
  amount: string;
  maskedPhone: string;
  sandboxHint?: string;
  isSubmitting: boolean;
  onSubmit: (smsCode: string) => Promise<void>;
  onCancel: () => void;
};

const ThreeDSecureSmsForm = ({
  amount,
  maskedPhone,
  sandboxHint,
  isSubmitting,
  onSubmit,
  onCancel,
}: ThreeDSecureSmsFormProps) => {
  const [smsCode, setSmsCode] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(smsCode.trim());
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="overflow-hidden rounded-[28px] border border-dark-3 bg-white shadow-[0_24px_80px_rgba(14,120,249,0.18)]">
        <div className="bg-gradient-to-br from-blue-1 to-dark-4 px-6 py-8 text-center text-white">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <p className="text-sm font-medium text-sky-3">3D Secure Doğrulama</p>
          <h2 className="mt-2 text-2xl font-bold">SMS Kodu Girin</h2>
          <p className="mt-2 text-sm text-sky-1">
            Bankanız işlemi onaylamak için telefonunuza bir doğrulama kodu
            gönderdi.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 px-6 py-8">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-1/10">
                  <Smartphone className="h-5 w-5 text-blue-1" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Doğrulama numarası</p>
                  <p className="font-semibold text-slate-800">{maskedPhone}</p>
                </div>
              </div>
              <BrandLogo height={28} />
            </div>
          </div>

          <div className="space-y-3">
            <label
              htmlFor="sms-code"
              className="flex items-center gap-2 text-sm font-medium text-slate-700"
            >
              <MessageSquareText className="h-4 w-4 text-blue-1" />
              SMS Doğrulama Kodu
            </label>

            <Input
              ref={inputRef}
              id="sms-code"
              value={smsCode}
              onChange={(event) =>
                setSmsCode(event.target.value.replace(/\D/g, '').slice(0, 6))
              }
              placeholder="• • • • • •"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              className="h-14 border-slate-200 bg-white text-center text-2xl font-bold tracking-[0.5em] text-slate-900 placeholder:tracking-normal"
              required
            />

            <p className="text-center text-xs text-slate-500">
              Telefonunuza gelen 6 haneli kodu girin. Kod birkaç dakika içinde
              geçerliliğini yitirir.
            </p>
          </div>

          {sandboxHint && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-800">
              <span className="font-medium">Test ortamı:</span> doğrulama kodu{' '}
              <span className="font-mono font-bold">{sandboxHint}</span>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 px-4 py-3 text-center">
            <p className="text-xs text-slate-500">İşlem tutarı</p>
            <p className="text-xl font-bold text-slate-900">{amount} ₺</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row-reverse">
            <Button
              type="submit"
              disabled={isSubmitting || smsCode.length < 4}
              className="flex-1 bg-blue-1 py-6 text-base font-semibold hover:bg-blue-1/90"
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Doğrulanıyor...
                </span>
              ) : (
                'Onayla'
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting}
              className="flex-1 border-slate-200 py-6 text-base text-slate-700 hover:bg-slate-50"
            >
              İptal
            </Button>
          </div>
        </form>
      </div>

      <p className="mt-4 text-center text-xs text-sky-2">
        Bu adım bankanızın 3D Secure güvenlik doğrulamasıdır.
      </p>
    </div>
  );
};

export default ThreeDSecureSmsForm;
