"use client";

import { useState, useEffect } from "react";
import { PointCloudData } from "@/types/pointCloud";

interface UsePointCloudResult {
  data: PointCloudData | null;
  loading: boolean;
  error: string | null;
}

export function usePointCloud(dataUrl: string): UsePointCloudResult {
  const [data, setData] = useState<PointCloudData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);

    fetch(dataUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<PointCloudData>;
      })
      .then((json) => {
        if (!cancelled) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dataUrl]);

  return { data, loading, error };
}
