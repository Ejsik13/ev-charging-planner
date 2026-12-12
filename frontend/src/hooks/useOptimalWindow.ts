import { useCallback, useState } from "react";
import { fetchOptimalWindow } from "../api/energyApi";
import type { OptimalWindowResponse } from "../types/api";

export function useOptimalWindow() {
  const [result, setResult] = useState<OptimalWindowResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const calculate = useCallback(async (hours: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOptimalWindow(hours);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  return { result, loading, error, calculate };
}
