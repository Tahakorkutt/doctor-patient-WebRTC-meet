'use client';

import { useCallback, useEffect, useState } from 'react';
import { CreditCard, ShieldCheck, Video } from 'lucide-react';

import Loader from '@/components/Loader';
import BrandLogo from '@/components/BrandLogo';
import PaymentCardForm, { CardPaymentDetails } from '@/components/PaymentCardForm';
import TelehealthMeetingRoom from '@/components/TelehealthMeetingRoom';
import ThreeDSecureSmsForm from '@/components/ThreeDSecureSmsForm';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { AuthUser } from '@/lib/auth-types';
import { api } from '@/lib/api';
import { Meeting } from '@/lib/meeting-types';
import { useAuth } from '@/providers/AuthProvider';

type MeetingPaymentGateProps = {
  meeting: Meeting;
  user: AuthUser;
};

type PaymentStep = 'summary' | 'card' | 'sms';

type ThreeDSSession = {
  sessionId: string;
  maskedPhone: string;
  sandboxHint?: string;
};

const MeetingPaymentGate = ({ meeting, user }: MeetingPaymentGateProps) => {
  const { toast } = useToast();
  const { token } = useAuth();
  const [isPaid, setIsPaid] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentStep, setPaymentStep] = useState<PaymentStep>('summary');
  const [threeDSSession, setThreeDSSession] = useState<ThreeDSSession | null>(
    null,
  );
  const [amount, setAmount] = useState('200.00');

  const checkStatus = useCallback(async () => {
    if (!token) return;

    try {
      const status = await api.getMeetingPaymentStatus(token, meeting.id);
      setIsPaid(status.paid);
      setAmount(status.amount);
    } catch {
      setIsPaid(false);
    } finally {
      setIsLoading(false);
    }
  }, [meeting.id, token]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    console.log('[MeetingPaymentGate]', {
      meetingId: meeting.id,
      doctorId: meeting.doctorId,
      patientId: meeting.patientId,
      userId: user.id,
      userRole: user.role,
      isPaid,
      isLoading,
      hasToken: Boolean(token),
    });
  }, [isLoading, isPaid, meeting, token, user.id, user.role]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const paymentResult = params.get('payment');

    if (paymentResult === 'success') {
      toast({
        title: 'Ödeme başarılı',
        description: 'Görüşmeye katılabilirsiniz.',
      });
      checkStatus();
    }

    if (paymentResult === 'failed') {
      toast({
        title: 'Ödeme başarısız',
        description: 'Lütfen tekrar deneyin.',
      });
    }
  }, [toast, checkStatus]);

  const handleCardSubmit = async (card: CardPaymentDetails) => {
    if (!token) return;

    setIsSubmitting(true);

    try {
      const result = await api.initializeCardPayment(token, meeting.id, card);

      if (result.paid) {
        setIsPaid(true);
        return;
      }

      if (result.sessionId) {
        setThreeDSSession({
          sessionId: result.sessionId,
          maskedPhone: result.maskedPhone,
          sandboxHint: result.sandboxHint,
        });
        setPaymentStep('sms');
      }
    } catch (error) {
      toast({
        title: 'Ödeme başlatılamadı',
        description:
          error instanceof Error ? error.message : 'Bir hata oluştu.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSmsSubmit = async (smsCode: string) => {
    if (!token || !threeDSSession) return;

    setIsSubmitting(true);

    try {
      const result = await api.verifyThreeDSSms(
        token,
        threeDSSession.sessionId,
        smsCode,
      );

      if (result.success) {
        toast({
          title: 'Ödeme başarılı',
          description: 'Görüşmeye yönlendiriliyorsunuz.',
        });
        setIsPaid(true);
      }
    } catch (error) {
      toast({
        title: 'Doğrulama başarısız',
        description:
          error instanceof Error ? error.message : 'SMS kodu doğrulanamadı.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetPaymentFlow = () => {
    setPaymentStep('summary');
    setThreeDSSession(null);
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-dark-1">
        <Loader />
      </div>
    );
  }

  if (isPaid) {
    if (!token) {
      return (
        <div className="flex h-screen items-center justify-center bg-dark-1">
          <Loader />
        </div>
      );
    }

    return (
      <TelehealthMeetingRoom
        key={`${meeting.id}-${token}`}
        meeting={meeting}
        user={user}
        authToken={token}
      />
    );
  }

  return (
    <main className="flex min-h-screen bg-dark-2">
      <section className="relative hidden w-[42%] overflow-hidden bg-white xl:flex">
        <div className="relative z-10 flex flex-col justify-between p-10 text-brand">
          <div className="rounded-xl bg-white px-4 py-3">
            <BrandLogo height={48} />
          </div>

          <div className="max-w-md space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-1.5 text-sm font-medium text-brand">
              <Video className="h-4 w-4" />
              Görüntülü Muayene
            </span>

            <h1 className="text-4xl font-extrabold leading-tight text-brand">
              {paymentStep === 'sms'
                ? 'Bankanızdan gelen SMS kodunu onaylayın'
                : 'Görüşmeye katılmak için ödeme gerekli'}
            </h1>

            <p className="text-brand/80">
              {paymentStep === 'sms'
                ? 'Kart bilgileriniz alındı. Şimdi telefonunuza gelen 3D Secure doğrulama kodunu girerek işlemi tamamlayın.'
                : 'Doktorunuzla görüntülü görüşmeye başlamadan önce tek seferlik muayene ücretini ödemeniz gerekir.'}
            </p>

            {meeting.doctor && (
              <div className="rounded-2xl border border-brand/20 bg-brand/5 p-5">
                <p className="text-sm text-brand/70">Muayene doktorunuz</p>
                <p className="mt-1 text-xl font-semibold text-brand">
                  {meeting.doctor.fullName}
                </p>
                <p className="text-sm text-brand/80">{meeting.doctor.specialty}</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-brand/70">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand" />
              3D Secure
            </span>
            <span className="inline-flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-brand" />
              iyzico altyapısı
            </span>
          </div>
        </div>
      </section>

      <section className="flex w-full flex-1 items-center justify-center bg-brand-soft p-6 lg:p-10">
        <div
          className={`w-full ${
            paymentStep === 'sms' ? 'max-w-xl' : 'max-w-lg'
          }`}
        >
          <div className="mb-6 xl:hidden">
            <div className="inline-block rounded-xl bg-white px-3 py-2">
              <BrandLogo height={36} />
            </div>
          </div>

          {paymentStep === 'summary' && (
            <div className="space-y-6 rounded-[24px] border border-dark-3 bg-dark-1 p-6 shadow-2xl sm:p-8">
              <div className="space-y-2 text-center sm:text-left">
                <h2 className="text-2xl font-bold text-white">
                  Görüşme Ödemesi
                </h2>
                <p className="text-sky-1">
                  Kart bilgilerinizi girdikten sonra bankanızın SMS doğrulama
                  ekranına yönlendirileceksiniz.
                </p>
              </div>

              {meeting.doctor && (
                <div className="rounded-xl border border-dark-3 bg-dark-2 px-5 py-4 xl:hidden">
                  <p className="text-xs text-sky-2">Doktor</p>
                  <p className="font-semibold text-white">
                    {meeting.doctor.fullName}
                  </p>
                  <p className="text-sm text-sky-1">
                    {meeting.doctor.specialty}
                  </p>
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-blue-1/30 bg-gradient-to-br from-blue-1/15 to-dark-2">
                <div className="px-6 py-5 text-center">
                  <p className="text-sm text-sky-2">Ödenecek tutar</p>
                  <p className="mt-1 text-4xl font-extrabold text-white">
                    {amount}{' '}
                    <span className="text-2xl font-semibold text-sky-1">₺</span>
                  </p>
                </div>
              </div>

              <Button
                onClick={() => setPaymentStep('card')}
                className="w-full bg-blue-1 py-6 text-base font-semibold shadow-lg shadow-blue-1/25 hover:bg-blue-1/90"
              >
                Kart ile Ödemeye Devam Et
              </Button>
            </div>
          )}

          {paymentStep === 'card' && (
            <div className="rounded-[24px] border border-dark-3 bg-dark-1 p-6 shadow-2xl sm:p-8">
              <PaymentCardForm
                amount={amount}
                isSubmitting={isSubmitting}
                onSubmit={handleCardSubmit}
                onBack={() => setPaymentStep('summary')}
              />
            </div>
          )}

          {paymentStep === 'sms' && threeDSSession && (
            <ThreeDSecureSmsForm
              amount={amount}
              maskedPhone={threeDSSession.maskedPhone}
              sandboxHint={threeDSSession.sandboxHint}
              isSubmitting={isSubmitting}
              onSubmit={handleSmsSubmit}
              onCancel={resetPaymentFlow}
            />
          )}
        </div>
      </section>
    </main>
  );
};

export default MeetingPaymentGate;
