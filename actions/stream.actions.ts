'use server';

import { cookies } from 'next/headers';
import { StreamClient } from '@stream-io/node-sdk';

import { API_URL } from '@/lib/config';

const STREAM_API_KEY = process.env.NEXT_PUBLIC_STREAM_API_KEY;
const STREAM_API_SECRET = process.env.STREAM_SECRET_KEY;

const getAuthenticatedUserId = async () => {
  const cookieStore = cookies();
  const token = cookieStore.get('yoom_token')?.value;
  const role = cookieStore.get('yoom_role')?.value || 'patient';

  if (!token) {
    throw new Error('User is not authenticated');
  }

  const endpoint =
    role === 'doctor' ? '/api/doctor/auth/me' : '/api/patient/auth/me';

  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
  });

  const payload = await response.json();

  if (!response.ok || !payload.success) {
    throw new Error('User is not authenticated');
  }

  return payload.data.user.id as string;
};

export const tokenProvider = async () => {
  if (!STREAM_API_KEY) throw new Error('Stream API key secret is missing');
  if (!STREAM_API_SECRET) throw new Error('Stream API secret is missing');

  const userId = await getAuthenticatedUserId();
  const streamClient = new StreamClient(STREAM_API_KEY, STREAM_API_SECRET);

  const expirationTime = Math.floor(Date.now() / 1000) + 3600;
  const issuedAt = Math.floor(Date.now() / 1000) - 60;

  const token = streamClient.createToken(userId, expirationTime, issuedAt);

  return token;
};
