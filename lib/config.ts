export const IS_STREAM_ENABLED = Boolean(
  process.env.NEXT_PUBLIC_STREAM_API_KEY,
);

export const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
