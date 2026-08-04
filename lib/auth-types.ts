export type UserRole = 'patient' | 'doctor' | 'admin';

export type PatientUser = {
  id: string;
  role: 'patient';
  email: string;
  username: string;
  imageUrl: string;
  createdAt: string;
};

export type DoctorUser = {
  id: string;
  role: 'doctor';
  email: string;
  fullName: string;
  specialty: string;
  imageUrl: string;
  createdAt: string;
};

export type AdminUser = {
  id: string;
  role: 'admin';
  email: string;
  fullName: string;
  imageUrl: string;
  createdAt: string;
};

export type AuthUser = PatientUser | DoctorUser | AdminUser;

export type AuthResponse = {
  user: AuthUser;
  token: string;
};

export const getDisplayName = (user: AuthUser) => {
  if (user.role === 'doctor' || user.role === 'admin') {
    return user.fullName;
  }

  return user.username;
};
