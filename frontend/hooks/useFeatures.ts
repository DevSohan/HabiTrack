'use client';

import { useQueries, useQuery } from '@tanstack/react-query';
import { fetchFeatures } from '@/lib/fetchFeatures';
import { Address, FeatureResponse, FeatureType } from '@/types';

export const useFeatures = (featureType: string, address: Address, radius: number) => {
  return useQuery<FeatureResponse>({
    queryKey: ['features', featureType, address, radius],
    queryFn: () => fetchFeatures(featureType, address, radius),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
};

export const useMultiFeatures = (
  features: FeatureType[],
  address: Address,
  radius: number,
) =>
  useQueries({
    queries: features.map((feature) => ({
      queryKey: ['features', feature, address, radius],
      queryFn: () => fetchFeatures(feature, address, radius),
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    })),
  });
