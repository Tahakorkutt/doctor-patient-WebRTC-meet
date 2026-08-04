import { DoctorListItem } from '@/lib/doctor-types';
import { PatientListItem } from '@/lib/patient-types';

export type MeetingStatus = 'active' | 'ended';

export type Meeting = {
  id: string;
  doctorId: string;
  patientId: string;
  status: MeetingStatus;
  createdAt: string;
  endedAt: string | null;
  doctor: DoctorListItem | null;
  patient: PatientListItem | null;
};

export type MeetingMessage = {
  id: string;
  meetingId: string;
  senderId: string;
  senderRole: 'patient' | 'doctor';
  senderName: string;
  content: string;
  fileName?: string | null;
  fileUrl?: string | null;
  fileMime?: string | null;
  fileSize?: number | null;
  createdAt: string;
};

export type MeetingSignal = {
  id: string;
  meetingId: string;
  senderId: string;
  signalType: 'offer' | 'answer' | 'ice';
  payload: RTCSessionDescriptionInit | RTCIceCandidateInit;
  createdAt: string;
};
