import { DoctorListItem } from '@/lib/doctor-types';
import { PatientListItem } from '@/lib/patient-types';

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled';

export type Appointment = {
  id: string;
  doctorId: string;
  patientId: string;
  scheduledAt: string;
  description: string;
  status: AppointmentStatus;
  createdAt: string;
  doctor: DoctorListItem | null;
  patient: PatientListItem | null;
};

export type DoctorNotification = {
  id: string;
  doctorId: string;
  patientId: string;
  appointmentId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  patient: PatientListItem | null;
  appointment: Appointment | null;
};

export type PatientNotification = {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  doctor: DoctorListItem | null;
  appointment: Appointment | null;
};
