'use client';

import { CreditCard, Loader2 } from 'lucide-react';
import { FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type CardPaymentDetails = {
  cardHolderName: string;
  cardNumber: string;
  expireMonth: string;
  expireYear: string;
  cvc: string;
};

type PaymentCardFormProps = {
  amount: string;
  isSubmitting: boolean;
  onSubmit: (card: CardPaymentDetails) => Promise<void>;
  onBack?: () => void;
};

const formatCardNumber = (value: string) =>
  value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ')
    .trim();

const PaymentCardForm = ({
  amount,
  isSubmitting,
  onSubmit,
  onBack,
}: PaymentCardFormProps) => {
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');

  const handleExpiryChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);

    if (digits.length <= 2) {
      setExpiry(digits);
      return;
    }

    setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const [expireMonth, expireYear] = expiry.split('/');

    await onSubmit({
      cardHolderName,
      cardNumber: cardNumber.replace(/\s/g, ''),
      expireMonth: expireMonth || '',
      expireYear: expireYear || '',
      cvc,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-blue-1" />
          <h2 className="text-xl font-bold text-white">Kart Bilgileri</h2>
        </div>
        <p className="text-sm text-sky-1">
          Ödeme sonrası bankanız 3D Secure SMS doğrulaması isteyebilir.
        </p>
      </div>

      <div className="rounded-2xl border border-blue-1/20 bg-gradient-to-br from-blue-1/10 to-dark-2 p-4 text-center">
        <p className="text-xs text-sky-2">Ödenecek tutar</p>
        <p className="text-3xl font-extrabold text-white">{amount} ₺</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-sky-1">Kart Üzerindeki İsim</label>
          <Input
            value={cardHolderName}
            onChange={(event) => setCardHolderName(event.target.value)}
            placeholder="AD SOYAD"
            className="border-dark-3 bg-dark-2 text-white placeholder:text-sky-2"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-sky-1">Kart Numarası</label>
          <Input
            value={cardNumber}
            onChange={(event) =>
              setCardNumber(formatCardNumber(event.target.value))
            }
            placeholder="0000 0000 0000 0000"
            inputMode="numeric"
            className="border-dark-3 bg-dark-2 font-mono text-white placeholder:text-sky-2"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-sky-1">Son Kullanma</label>
            <Input
              value={expiry}
              onChange={(event) => handleExpiryChange(event.target.value)}
              placeholder="AA/YY"
              inputMode="numeric"
              className="border-dark-3 bg-dark-2 font-mono text-white placeholder:text-sky-2"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-sky-1">CVC</label>
            <Input
              value={cvc}
              onChange={(event) =>
                setCvc(event.target.value.replace(/\D/g, '').slice(0, 4))
              }
              placeholder="123"
              inputMode="numeric"
              className="border-dark-3 bg-dark-2 font-mono text-white placeholder:text-sky-2"
              required
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        {onBack && (
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={isSubmitting}
            className="border-dark-3 bg-dark-2 text-white hover:bg-dark-3"
          >
            Geri
          </Button>
        )}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 bg-blue-1 py-6 text-base font-semibold hover:bg-blue-1/90"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Doğrulama hazırlanıyor...
            </span>
          ) : (
            '3D Secure ile Öde'
          )}
        </Button>
      </div>
    </form>
  );
};

export default PaymentCardForm;
