import { SelectedDoctor } from '@/lib/doctor-types';

const DOCTOR_KEY = 'yoom_doctor';

export const setSelectedDoctor = (doctor: SelectedDoctor) => {
  if (typeof window === 'undefined') return;

  localStorage.setItem(DOCTOR_KEY, JSON.stringify(doctor));
  document.cookie = `yoom_doctor_id=${doctor.id}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
};

export const getSelectedDoctor = (): SelectedDoctor | null => {
  if (typeof window === 'undefined') return null;

  const raw = localStorage.getItem(DOCTOR_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as SelectedDoctor;
  } catch {
    return null;
  }
};

export const clearSelectedDoctor = () => {
  if (typeof window === 'undefined') return;

  localStorage.removeItem(DOCTOR_KEY);
  document.cookie = 'yoom_doctor_id=; path=/; max-age=0; SameSite=Lax';
};

export const hasSelectedDoctor = () => Boolean(getSelectedDoctor());
