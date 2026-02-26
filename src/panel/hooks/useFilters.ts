import { useState, useMemo, useCallback } from 'react';
import type { LogEntry, LogLevel } from '../lib/messageTypes';
import { formatArgsToString } from '../lib/logFormatter';

export interface FilterState {
  levels: Set<LogLevel>;
  activeTags: Set<string>;
  searchQuery: string;
  hideThirdParty: boolean;
  collapseRepeats: boolean;
}

const ALL_LEVELS: LogLevel[] = ['log', 'info', 'warn', 'error', 'debug'];

function createDefaultFilters(): FilterState {
  return {
    levels: new Set(ALL_LEVELS),
    activeTags: new Set<string>(),
    searchQuery: '',
    hideThirdParty: false,
    collapseRepeats: true,
  };
}

export function useFilters(logs: LogEntry[], tagRegistry: Map<string, string>) {
  const [filters, setFiltersRaw] = useState<FilterState>(createDefaultFilters);

  const setFilters = useCallback((next: FilterState) => {
    setFiltersRaw(next);
  }, []);

  const filteredLogs = useMemo(() => {
    const { levels, activeTags, searchQuery, hideThirdParty } = filters;
    const hasActiveTagFilter = activeTags.size > 0;

    let searchRe: RegExp | null = null;
    if (searchQuery) {
      // Support /regex/ syntax
      const reMatch = /^\/(.+)\/([gimsuy]*)$/.exec(searchQuery);
      if (reMatch) {
        try {
          searchRe = new RegExp(reMatch[1], reMatch[2]);
        } catch {
          searchRe = null;
        }
      }
    }
    const searchLower = searchQuery.toLowerCase();

    return logs.filter((log) => {
      // Level filter
      if (!levels.has(log.level)) return false;

      // Third-party filter
      if (hideThirdParty && log.isThirdParty) return false;

      // Tag filter: if any tags are active, log must have at least one matching tag
      if (hasActiveTagFilter) {
        const hasMatch = log.tags.some((t) => activeTags.has(t));
        if (!hasMatch) return false;
      }

      // Search filter
      if (searchQuery) {
        const text = formatArgsToString(log.args);
        const tagText = log.tags.join(' ');
        const combined = `${text} ${tagText}`;

        if (searchRe) {
          if (!searchRe.test(combined)) return false;
        } else {
          if (!combined.toLowerCase().includes(searchLower)) return false;
        }
      }

      return true;
    });
  }, [logs, filters]);

  return { filters, setFilters, filteredLogs };
}
