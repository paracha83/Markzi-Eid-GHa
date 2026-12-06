import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { madrasaApi } from '../services/api';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { MadrasaDatabase } from '../types/database';

export const MADRASA_QUERY_KEY = ['madrasa-db'] as const;

export function useMadrasaData() {
  const { user } = useAuth();
  const configured = isSupabaseConfigured();

  const query = useQuery<MadrasaDatabase>({
    queryKey: [...MADRASA_QUERY_KEY, user?.id ?? 'anon', user?.role ?? 'none'],
    queryFn: () => madrasaApi.fetchAll(user?.role),
    enabled: Boolean(configured && user && user.is_active),
    staleTime: 10_000,
  });

  const theme = query.data?.madrasa_settings.theme ?? 'light';
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return query;
}

export function useInvalidateMadrasa() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: MADRASA_QUERY_KEY });
}
