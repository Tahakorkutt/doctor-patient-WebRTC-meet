export type DoctorListItem = {
  id: string;
  role: 'doctor';
  email: string;
  fullName: string;
  specialty: string;
  imageUrl: string;
  createdAt: string;
};

export type SelectedDoctor = {
  id: string;
  fullName: string;
  specialty: string;
  imageUrl: string;
};
