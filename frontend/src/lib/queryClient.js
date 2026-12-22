import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, err) => {
        if (err?.status === 401 || err?.status === 403 || err?.status === 404) return false;
        return count < 1;
      },
      refetchOnWindowFocus: false,
    },
  },
});
