import useSWR from 'swr';

export interface RatesData {
  solKzt: number;
  solUsd: number;
}

const fetcher = (url: string) => fetch(url).then(r => r.json());

export function useRates() {
  const { data, error, isLoading } = useSWR<RatesData>('/api/rates', fetcher, { 
    refreshInterval: 60000,
    fallbackData: { solKzt: 100000, solUsd: 200 } // Default optimistic fallback
  });

  return {
    rates: data || { solKzt: 100000, solUsd: 200 },
    isLoading,
    isError: error
  };
}
