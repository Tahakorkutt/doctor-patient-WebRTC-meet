'use client';

import { CreditCard, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import BrandLogo from '@/components/BrandLogo';

type IyzicoCheckoutFormProps = {
  html: string;
  amount: string;
};

const steps = [
  { id: 1, label: 'Kart Bilgileri', icon: CreditCard },
  { id: 2, label: '3D Secure', icon: ShieldCheck },
  { id: 3, label: 'Onay', icon: Lock },
];

const IyzicoCheckoutForm = ({ html, amount }: IyzicoCheckoutFormProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFormReady, setIsFormReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !html) return;

    setIsFormReady(false);
    container.innerHTML = html;

    const scripts = container.querySelectorAll('script');

    scripts.forEach((oldScript) => {
      const newScript = document.createElement('script');

      Array.from(oldScript.attributes).forEach((attribute) => {
        newScript.setAttribute(attribute.name, attribute.value);
      });

      newScript.textContent = oldScript.textContent;
      oldScript.parentNode?.replaceChild(newScript, oldScript);
    });

    const markReady = () => {
      const iframe = container.querySelector('iframe');
      if (iframe) {
        setIsFormReady(true);
      }
    };

    const observer = new MutationObserver(markReady);
    observer.observe(container, { childList: true, subtree: true });

    const readyTimer = window.setTimeout(markReady, 2500);

    return () => {
      observer.disconnect();
      window.clearTimeout(readyTimer);
    };
  }, [html]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-blue-1/20 bg-gradient-to-br from-blue-1/10 via-dark-2 to-dark-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-1/20">
                <ShieldCheck className="h-5 w-5 text-blue-1" />
              </div>
              <h2 className="text-lg font-semibold text-white">
                Güvenli Ödeme
              </h2>
            </div>
            <p className="text-sm text-sky-1">
              Kart bilgilerinizi girin. Bankanız işlemi onaylamak için 3D
              Secure doğrulaması isteyebilir.
            </p>
          </div>

          <div className="rounded-xl border border-dark-3 bg-dark-1 px-4 py-2 text-right">
            <p className="text-xs text-sky-2">Toplam tutar</p>
            <p className="text-2xl font-bold text-white">{amount} ₺</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === 0;
            const isUpcoming = index > 0;

            return (
              <div
                key={step.id}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                  isActive
                    ? 'border-blue-1/50 bg-blue-1/15'
                    : 'border-dark-3 bg-dark-1/60'
                }`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isActive
                      ? 'bg-blue-1 text-white'
                      : 'bg-dark-3 text-sky-2'
                  }`}
                >
                  {isUpcoming ? step.id : <Icon className="h-3.5 w-3.5" />}
                </div>
                <span
                  className={`text-xs font-medium sm:text-sm ${
                    isActive ? 'text-white' : 'text-sky-2'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-dark-3 bg-white shadow-[0_20px_60px_rgba(14,120,249,0.12)]">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
          <div className="flex items-center gap-2 text-slate-600">
            <Lock className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-medium">256-bit SSL şifreli bağlantı</span>
          </div>
          <BrandLogo height={24} />
        </div>

        {!isFormReady && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/95">
            <Loader2 className="h-8 w-8 animate-spin text-blue-1" />
            <p className="text-sm font-medium text-slate-600">
              Ödeme formu yükleniyor...
            </p>
            <p className="text-xs text-slate-400">
              Lütfen birkaç saniye bekleyin
            </p>
          </div>
        )}

        <div ref={containerRef} className="iyzico-checkout min-h-[560px] p-1" />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-sky-2">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-blue-1" />
          3D Secure koruması
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-blue-1" />
          Kart bilgileriniz saklanmaz
        </span>
        <span>iyzico ödeme altyapısı</span>
      </div>
    </div>
  );
};

export default IyzicoCheckoutForm;
