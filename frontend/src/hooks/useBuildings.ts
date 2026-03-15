"use client";

import { useState, useEffect, useRef } from "react";
import { BuildingData } from "@/types/building";

interface UseBuildings {
  data: BuildingData | null;
  loading: boolean;
  error: string | null;
}

export function useBuildings(url: string): UseBuildings {
  const [data, setData] = useState<BuildingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);
    setError(null);

    fetch(url, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json: BuildingData) => {
        setData(json);
        setLoading(false);
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        setError(e.message ?? "Unknown error");
        setLoading(false);
      });

    return () => ctrl.abort();
  }, [url]);

  return { data, loading, error };
}
