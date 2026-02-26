import { useState, useEffect, useCallback } from 'react';

export function useStorage<T>(key: string, defaultValue: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(defaultValue);

  useEffect(() => {
    try {
      chrome.storage.local.get(key, (result) => {
        if (chrome.runtime.lastError) {
          // Swallow storage errors (e.g. "Frame tree node for given frame not found")
          return;
        }
        if (result[key] !== undefined) {
          setValue(result[key] as T);
        }
      });
    } catch {
      // chrome.storage might not be available in this context
    }
  }, [key]);

  const set = useCallback(
    (newValue: T) => {
      setValue(newValue);
      try {
        chrome.storage.local.set({ [key]: newValue }, () => {
          // Check lastError to prevent unchecked runtime.lastError warnings
          if (chrome.runtime.lastError) { /* ignore */ }
        });
      } catch {
        // ignore
      }
    },
    [key]
  );

  return [value, set];
}
