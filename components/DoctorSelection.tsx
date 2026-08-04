'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import Loader from '@/components/Loader';
import BrandLogo from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';
import { DoctorListItem } from '@/lib/doctor-types';
import { getAuthToken } from '@/lib/auth-storage';
import { setSelectedDoctor } from '@/lib/selection-storage';
import { cn } from '@/lib/utils';

const DoctorSelection = () => {
  const router = useRouter();
  const { user, isLoaded } = useAuth();
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [doctors, setDoctors] = useState<DoctorListItem[]>([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedDoctor, setSelectedDoctorState] =
    useState<DoctorListItem | null>(null);
  const [isLoadingSpecialties, setIsLoadingSpecialties] = useState(true);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoaded) return;

    if (!user) {
      router.replace('/sign-in');
      return;
    }

    if (user.role === 'doctor') {
      router.replace('/doctor');
    }
  }, [isLoaded, user, router]);

  useEffect(() => {
    if (!isLoaded || !user || user.role !== 'patient') return;

    const loadSpecialties = async () => {
      try {
        const { specialties: list } = await api.getSpecialties();
        setSpecialties(list);
      } catch {
        setError('Bölümler yüklenemedi. Lütfen tekrar deneyin.');
      } finally {
        setIsLoadingSpecialties(false);
      }
    };

    loadSpecialties();
  }, [isLoaded, user]);

  useEffect(() => {
    if (!selectedSpecialty) {
      setDoctors([]);
      setSelectedDoctorState(null);
      return;
    }

    const loadDoctors = async () => {
      setIsLoadingDoctors(true);
      setError('');
      setSelectedDoctorState(null);

      try {
        const { doctors: list } = await api.getDoctors(selectedSpecialty);
        setDoctors(list);
      } catch {
        setError('Doktorlar yüklenemedi. Lütfen tekrar deneyin.');
      } finally {
        setIsLoadingDoctors(false);
      }
    };

    loadDoctors();
  }, [selectedSpecialty]);

  const handleContinue = async () => {
    if (!selectedDoctor) return;

    setSelectedDoctor({
      id: selectedDoctor.id,
      fullName: selectedDoctor.fullName,
      specialty: selectedDoctor.specialty,
      imageUrl: selectedDoctor.imageUrl,
    });

    const token = getAuthToken();
    if (token) {
      try {
        await api.saveDoctorSelection(token, selectedDoctor.id);
      } catch {
        // Local selection still works if sync fails.
      }
    }

    router.push('/');
  };

  if (!isLoaded || !user || user.role !== 'patient') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader />
      </div>
    );
  }

  if (isLoadingSpecialties) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-white">
      <section className="relative hidden w-1/2 overflow-hidden bg-brand-soft lg:flex">
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div className="rounded-xl bg-white px-4 py-3">
            <BrandLogo height={52} />
          </div>

          <div className="max-w-lg space-y-4">
            <span className="inline-block rounded-full bg-white/20 px-4 py-1 text-sm font-medium text-white/90">
              Randevu Hazırlığı
            </span>
            <h1 className="text-5xl font-extrabold leading-tight">
              Bölüm ve doktorunuzu seçin.
            </h1>
            <p className="text-lg text-white/80">
              Görüşme başlamadan önce hangi bölümden ve hangi doktorla
              görüşeceğinizi belirleyin.
            </p>
          </div>

          <p className="text-sm text-white/80">
            Güvenli ve şifreli tele-sağlık platformu
          </p>
        </div>
      </section>

      <section className="flex w-full flex-col justify-center px-6 py-10 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-xl space-y-8">
          <div className="space-y-2 lg:hidden">
            <div className="inline-block rounded-xl bg-white px-3 py-2">
              <BrandLogo height={40} />
            </div>
            <h2 className="text-2xl font-bold text-brand">
              Bölüm ve doktor seçimi
            </h2>
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <div className="space-y-4">
            <div>
              <h3 className="mb-3 text-lg font-semibold text-brand">
                1. Bölüm seçin
              </h3>
              <div className="flex flex-wrap gap-3">
                {specialties.map((specialty) => (
                  <button
                    key={specialty}
                    type="button"
                    onClick={() => setSelectedSpecialty(specialty)}
                    className={cn(
                      'rounded-xl border px-4 py-2 text-sm font-medium transition-colors',
                      selectedSpecialty === specialty
                        ? 'border-brand bg-brand text-white'
                        : 'border-brand/30 bg-brand/10 text-brand hover:border-brand/60',
                    )}
                  >
                    {specialty}
                  </button>
                ))}
              </div>
            </div>

            {selectedSpecialty && (
              <div>
                <h3 className="mb-3 text-lg font-semibold text-brand">
                  2. Doktor seçin
                </h3>

                {isLoadingDoctors ? (
                  <div className="flex justify-center py-8">
                    <Loader />
                  </div>
                ) : doctors.length === 0 ? (
                  <p className="rounded-lg border border-brand/30 bg-brand/10 px-4 py-6 text-center text-brand/80">
                    Bu bölümde henüz doktor bulunmuyor.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {doctors.map((doctor) => (
                      <button
                        key={doctor.id}
                        type="button"
                        onClick={() => setSelectedDoctorState(doctor)}
                        className={cn(
                          'flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-colors',
                          selectedDoctor?.id === doctor.id
                            ? 'border-brand bg-brand/20'
                            : 'border-brand/30 bg-brand/10 hover:border-brand/60',
                        )}
                      >
                        <Image
                          src={doctor.imageUrl}
                          alt={doctor.fullName}
                          width={48}
                          height={48}
                          className="rounded-full"
                        />
                        <div>
                          <p className="font-semibold text-brand">
                            {doctor.fullName}
                          </p>
                          <p className="text-sm text-brand/80">
                            {doctor.specialty}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <Button
            type="button"
            className="w-full bg-brand py-6 text-base hover:bg-brand/90"
            disabled={!selectedDoctor}
            onClick={handleContinue}
          >
            Devam Et
          </Button>
        </div>
      </section>
    </div>
  );
};

export default DoctorSelection;
