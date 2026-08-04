import { API_URL } from '@/lib/config';
import { AuthResponse, AuthUser, UserRole } from '@/lib/auth-types';
import { AdminDashboard } from '@/lib/admin-types';
import { Appointment, DoctorNotification, PatientNotification } from '@/lib/appointment-types';
import { DoctorListItem } from '@/lib/doctor-types';
import { Meeting, MeetingMessage } from '@/lib/meeting-types';
import { PatientListItem } from '@/lib/patient-types';

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

const request = async <T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const payload: ApiResponse<T> = await response.json();

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || 'Request failed.');
  }

  return payload.data as T;
};

const authEndpoints = {
  patient: '/api/patient/auth',
  doctor: '/api/doctor/auth',
  admin: '/api/admin/auth',
} as const;

const createAuthApi = (role: UserRole) => ({
  login: (email: string, password: string) =>
    request<AuthResponse>(`${authEndpoints[role]}/login`, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (body: Record<string, string>) =>
    request<AuthResponse>(`${authEndpoints[role]}/register`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMe: (token: string) =>
    request<{ user: AuthUser }>(
      `${authEndpoints[role]}/me`,
      { method: 'GET' },
      token,
    ),
});

export const api = {
  patient: createAuthApi('patient'),
  doctor: createAuthApi('doctor'),
  admin: {
    ...createAuthApi('admin'),
    getDashboard: (token: string) =>
      request<AdminDashboard>(
        '/api/admin/dashboard',
        { method: 'GET' },
        token,
      ),
  },

  getSpecialties: () =>
    request<{ specialties: string[] }>('/api/doctors/specialties', {
      method: 'GET',
    }),

  getDoctors: (specialty?: string) => {
    const query = specialty
      ? `?specialty=${encodeURIComponent(specialty)}`
      : '';

    return request<{ doctors: DoctorListItem[] }>(
      `/api/doctors${query}`,
      { method: 'GET' },
    );
  },

  getPatients: (token: string) =>
    request<{ patients: PatientListItem[] }>(
      '/api/doctor/patients',
      { method: 'GET' },
      token,
    ),

  createMeeting: (token: string, patientId: string) =>
    request<{ meeting: Meeting }>(
      '/api/doctor/meetings',
      {
        method: 'POST',
        body: JSON.stringify({ patientId }),
      },
      token,
    ),

  getDoctorActiveMeeting: (token: string) =>
    request<{ meeting: Meeting | null }>(
      '/api/doctor/meetings/active',
      { method: 'GET' },
      token,
    ),

  getPatientActiveMeeting: (token: string) =>
    request<{ meeting: Meeting | null }>(
      '/api/patient/meetings/active',
      { method: 'GET' },
      token,
    ),

  getPatientMeetings: (token: string) =>
    request<{ meetings: Meeting[] }>(
      '/api/patient/meetings',
      { method: 'GET' },
      token,
    ),

  saveDoctorSelection: (token: string, doctorId: string) =>
    request<{ selection: { patientId: string; doctorId: string } }>(
      '/api/patient/meetings/selection',
      {
        method: 'POST',
        body: JSON.stringify({ doctorId }),
      },
      token,
    ),

  getMeeting: (token: string, meetingId: string) =>
    request<{ meeting: Meeting }>(
      `/api/meetings/${meetingId}`,
      { method: 'GET' },
      token,
    ),

  endMeeting: (token: string, meetingId: string) =>
    request<{ meeting: Meeting }>(
      `/api/meetings/${meetingId}/end`,
      { method: 'POST' },
      token,
    ),

  getMeetingMessages: (token: string, meetingId: string, since?: string) => {
    const query = since ? `?since=${encodeURIComponent(since)}` : '';

    return request<{ messages: MeetingMessage[] }>(
      `/api/meetings/${meetingId}/messages${query}`,
      { method: 'GET' },
      token,
    );
  },

  sendMeetingMessage: (
    token: string,
    meetingId: string,
    content: string,
    senderName: string,
  ) =>
    request<{ message: MeetingMessage }>(
      `/api/meetings/${meetingId}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ content, senderName }),
      },
      token,
    ),

  sendMeetingFile: async (
    token: string,
    meetingId: string,
    file: File,
    senderName: string,
    content = '',
  ) => {
    const url = `${API_URL}/api/meetings/${meetingId}/messages/file`;
    console.log('[ChatFile] fetch', { url, fileName: file.name });

    const formData = new FormData();
    formData.append('file', file);
    formData.append('senderName', senderName);
    if (content.trim()) {
      formData.append('content', content.trim());
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    console.log('[ChatFile] fetch status', response.status, response.statusText);

    const payload: ApiResponse<{ message: MeetingMessage }> =
      await response.json();

    console.log('[ChatFile] fetch payload', payload);

    if (!response.ok || !payload.success) {
      throw new Error(payload.message || 'Dosya gönderilemedi.');
    }

    return payload.data as { message: MeetingMessage };
  },

  getMeetingSignals: (token: string, meetingId: string, since?: string) => {
    const query = since ? `?since=${encodeURIComponent(since)}` : '';

    return request<{
      signals: Array<{
        id: string;
        signalType: 'ready' | 'offer' | 'answer' | 'ice' | 'screen-share';
        payload:
          | RTCSessionDescriptionInit
          | RTCIceCandidateInit
          | { active: boolean }
          | { sessionId?: string }
          | Record<string, never>;
        createdAt: string;
      }>;
    }>(`/api/meetings/${meetingId}/signals${query}`, { method: 'GET' }, token);
  },

  sendMeetingSignal: (
    token: string,
    meetingId: string,
    signalType: 'ready' | 'offer' | 'answer' | 'ice' | 'screen-share',
    payload:
      | RTCSessionDescriptionInit
      | RTCIceCandidateInit
      | { active: boolean }
      | { sessionId?: string }
      | Record<string, never>,
  ) =>
    request(
      `/api/meetings/${meetingId}/signals`,
      {
        method: 'POST',
        body: JSON.stringify({ signalType, payload }),
      },
      token,
    ),

  clearMeetingSignals: (token: string, meetingId: string) =>
    request(
      `/api/meetings/${meetingId}/signals/clear`,
      { method: 'POST' },
      token,
    ),

  createAppointment: (
    token: string,
    data: { scheduledAt: string; description?: string },
  ) =>
    request<{ appointment: Appointment }>(
      '/api/patient/appointments',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      token,
    ),

  getPatientAppointments: (token: string) =>
    request<{ appointments: Appointment[] }>(
      '/api/patient/appointments',
      { method: 'GET' },
      token,
    ),

  getDoctorAppointments: (token: string) =>
    request<{ appointments: Appointment[] }>(
      '/api/doctor/appointments',
      { method: 'GET' },
      token,
    ),

  getDoctorNotifications: (token: string, unreadOnly = false) => {
    const query = unreadOnly ? '?unread=true' : '';

    return request<{ notifications: DoctorNotification[] }>(
      `/api/doctor/appointments/notifications${query}`,
      { method: 'GET' },
      token,
    );
  },

  markNotificationRead: (token: string, notificationId: string) =>
    request<{ notification: DoctorNotification }>(
      `/api/doctor/appointments/notifications/${notificationId}/read`,
      { method: 'POST' },
      token,
    ),

  markAllNotificationsRead: (token: string) =>
    request(`/api/doctor/appointments/notifications/read-all`, {
      method: 'POST',
    }, token),

  getPatientNotifications: (token: string, unreadOnly = false) => {
    const query = unreadOnly ? '?unread=true' : '';

    return request<{ notifications: PatientNotification[] }>(
      `/api/patient/appointments/notifications${query}`,
      { method: 'GET' },
      token,
    );
  },

  markPatientNotificationRead: (token: string, notificationId: string) =>
    request<{ notification: PatientNotification }>(
      `/api/patient/appointments/notifications/${notificationId}/read`,
      { method: 'POST' },
      token,
    ),

  markAllPatientNotificationsRead: (token: string) =>
    request('/api/patient/appointments/notifications/read-all', {
      method: 'POST',
    }, token),

  getMeetingPaymentStatus: (token: string, meetingId: string) =>
    request<{
      paid: boolean;
      amount: string;
      currency: string;
    }>(`/api/patient/payments/meetings/${meetingId}/status`, {
      method: 'GET',
    }, token),

  initiateMeetingPayment: (token: string, meetingId: string) =>
    request<{
      paid: boolean;
      checkoutFormContent?: string;
      paymentPageUrl?: string;
      amount: string;
      currency: string;
    }>(`/api/patient/payments/meetings/${meetingId}/initiate`, {
      method: 'POST',
    }, token),

  initializeCardPayment: (
    token: string,
    meetingId: string,
    card: {
      cardHolderName: string;
      cardNumber: string;
      expireMonth: string;
      expireYear: string;
      cvc: string;
    },
  ) =>
    request<{
      paid: boolean;
      sessionId?: string;
      maskedPhone: string;
      sandboxHint?: string;
      amount: string;
      currency: string;
    }>(`/api/patient/payments/meetings/${meetingId}/card`, {
      method: 'POST',
      body: JSON.stringify(card),
    }, token),

  verifyThreeDSSms: (token: string, sessionId: string, smsCode: string) =>
    request<{
      success: boolean;
      meetingId: string;
    }>(`/api/patient/payments/3ds/${sessionId}/verify`, {
      method: 'POST',
      body: JSON.stringify({ smsCode }),
    }, token),
};
