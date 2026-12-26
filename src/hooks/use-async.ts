"use client";
import { useEffect, useState } from "react";
export function useAsync<T>(load: () => Promise<T>, key: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>();
  const id = `${key}:${attempt}`;
  useEffect(() => {
    let live = true;
    load().then((data) => live && setResult({ key: id, data }), (e: Error) => live && setResult({ key: id, error: e.message }));
    return () => { live = false; };
    // `load` is identified by `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const current = result?.key === id ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !current, retry: () => setAttempt((a) => a + 1) };
}
