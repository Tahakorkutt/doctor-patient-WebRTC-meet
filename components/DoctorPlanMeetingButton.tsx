'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Video } from 'lucide-react';

import Loader from '@/components/Loader';
import MeetingModal from '@/components/MeetingModal';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { PatientListItem } from '@/lib/patient-types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/providers/AuthProvider';
import { useToast } from '@/components/ui/use-toast';

const DoctorPlanMeetingButton = () => {
  const router = useRouter();
  const { toast } = useToast();
  const { token } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientListItem | null>(
    null,
  );
  const [isLoadingPatients, setIsLoadingPatients] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const loadPatients = async () => {
      if (!token) return;

      setIsLoadingPatients(true);

      try {
        const { patients: list } = await api.getPatients(token);
        setPatients(list);
      } catch {
        toast({ title: 'Hastalar yüklenemedi' });
      } finally {
        setIsLoadingPatients(false);
      }
    };

    loadPatients();
  }, [isOpen, toast, token]);

  const startMeeting = async () => {
    if (!selectedPatient || !token) return;

    setIsStarting(true);

    try {
      const { meeting } = await api.createMeeting(token, selectedPatient.id);
      setIsOpen(false);
      setSelectedPatient(null);
      router.push(`/meeting/${meeting.id}`);
    } catch {
      toast({ title: 'Görüşme başlatılamadı' });
    } finally {
      setIsStarting(false);
    }
  };

  const closeModal = () => {
    setIsOpen(false);
    setSelectedPatient(null);
  };

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 bg-brand px-5 hover:bg-brand/90"
      >
        <Video size={18} />
        Görüşme Planla
      </Button>

      <MeetingModal
        isOpen={isOpen}
        onClose={closeModal}
        title="Görüşme Planla"
        buttonText={isStarting ? 'Oda açılıyor...' : 'Görüşme Odasına Git'}
        buttonDisabled={!selectedPatient || isStarting}
        handleClick={startMeeting}
      >
        <p className="text-sm text-white/80">
          Hasta seçin. Görüntülü görüşme ve yazışma ekranı açılacak.
        </p>

        {isLoadingPatients ? (
          <div className="flex justify-center py-8">
            <Loader />
          </div>
        ) : patients.length === 0 ? (
          <p className="text-center text-white/80">Kayıtlı hasta bulunamadı.</p>
        ) : (
          <div className="max-h-[320px] space-y-3 overflow-y-auto">
            {patients.map((patient) => (
              <button
                key={patient.id}
                type="button"
                onClick={() => setSelectedPatient(patient)}
                className={cn(
                  'flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-colors',
                  selectedPatient?.id === patient.id
                    ? 'border-white bg-white/20'
                    : 'border-white/20 bg-white/10 hover:border-white/40',
                )}
              >
                <Image
                  src={patient.imageUrl}
                  alt={patient.username}
                  width={44}
                  height={44}
                  className="rounded-full"
                />
                <div>
                  <p className="font-semibold text-white">{patient.username}</p>
                  <p className="text-sm text-white/80">{patient.email}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </MeetingModal>
    </>
  );
};

export default DoctorPlanMeetingButton;
