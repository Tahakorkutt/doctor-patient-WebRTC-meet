import { useAuth } from '@/providers/AuthProvider';

export const useUser = () => {
  const { user, token, isLoaded } = useAuth();

  return { user, token, isLoaded };
};
