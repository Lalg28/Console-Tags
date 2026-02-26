import { useState, useMemo, useCallback } from 'react';
import type { LogEntry, LogLevel } from '../lib/messageTypes';
import { useStorage } from './useStorage';

export interface NoiseSettings {
  collapseRepeats: boolean;
  hideThirdParty: boolean;
  minLevel: LogLevel | 'all';
  mutePatterns: string[]; // regex strings
}

const DEFAULT_SETTINGS: NoiseSettings = {
  collapseRepeats: true,
  hideThirdParty: false,
  minLevel: 'all',
  mutePatterns: [],
};

const LEVEL_ORDER: Record<string, number> = {
  debug: 0,
  log: 1,
  info: 2,
  warn: 3,
  error: 4,
};

export function useNoiseReduction(logs: LogEntry[]) {
  const [noiseSettings, setNoiseSettingsRaw] = useStorage<NoiseSettings>(
    'consoletags-noise-settings',
    DEFAULT_SETTINGS
  );

  const setNoiseSettings = useCallback(
    (settings: NoiseSettings) => {
      setNoiseSettingsRaw(settings);
    },
    [setNoiseSettingsRaw]
  );

  const processedLogs = useMemo(() => {
    let result = logs;

    // Min level filter
    if (noiseSettings.minLevel !== 'all') {
      const minOrder = LEVEL_ORDER[noiseSettings.minLevel] ?? 0;
      result = result.filter((log) => (LEVEL_ORDER[log.level] ?? 0) >= minOrder);
    }

    // Hide third-party
    if (noiseSettings.hideThirdParty) {
      result = result.filter((log) => !log.isThirdParty);
    }

    // Mute patterns
    if (noiseSettings.mutePatterns.length > 0) {
      const regexes = noiseSettings.mutePatterns
        .map((p) => {
          try {
            return new RegExp(p, 'i');
          } catch {
            return null;
          }
        })
        .filter((r): r is RegExp => r !== null);

      if (regexes.length > 0) {
        result = result.filter((log) => {
          const text = log.args.map((a) => (a.type === 'string' ? a.value : '')).join(' ');
          return !regexes.some((re) => re.test(text));
        });
      }
    }

    return result;
  }, [logs, noiseSettings]);

  return { noiseSettings, setNoiseSettings, processedLogs };
}
