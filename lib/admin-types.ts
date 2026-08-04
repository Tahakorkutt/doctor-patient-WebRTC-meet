export type AdminDashboardStats = {
  totalDoctors: number;
  totalPatients: number;
  totalMeetings: number;
  activeMeetings: number;
  endedMeetings: number;
};

export type AdminMeetingRow = {
  id: string;
  doctorId: string;
  patientId: string;
  doctorName: string;
  patientName: string;
  status: 'active' | 'ended';
  startedAt: string;
  endedAt: string | null;
  duration: string;
};

export type AdminDoctorRow = {
  id: string;
  fullName: string;
  email: string;
  specialty: string;
  createdAt: string;
};

export type AdminPatientRow = {
  id: string;
  username: string;
  email: string;
  createdAt: string;
};

export type AdminDashboard = {
  stats: AdminDashboardStats;
  meetings: AdminMeetingRow[];
  doctors: AdminDoctorRow[];
  patients: AdminPatientRow[];
};
