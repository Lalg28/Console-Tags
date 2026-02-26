import { useCallback } from 'react';
import type { FilterState } from '../hooks/useFilters';
import type { LogLevel } from '../lib/messageTypes';

interface FilterBarProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  onClear: () => void;
  preserveLog: boolean;
  onPreserveLogChange: (value: boolean) => void;
}

const LEVELS: { level: LogLevel; label: string; className: string }[] = [
  { level: 'debug', label: 'DBG', className: 'level-debug' },
  { level: 'log', label: 'LOG', className: 'level-log' },
  { level: 'info', label: 'INF', className: 'level-info' },
  { level: 'warn', label: 'WRN', className: 'level-warn' },
  { level: 'error', label: 'ERR', className: 'level-error' },
];

export function FilterBar({ filters, onFiltersChange, onClear, preserveLog, onPreserveLogChange }: FilterBarProps) {
  const toggleLevel = useCallback(
    (level: LogLevel) => {
      const next = new Set(filters.levels);
      if (next.has(level)) {
        next.delete(level);
      } else {
        next.add(level);
      }
      onFiltersChange({ ...filters, levels: next });
    },
    [filters, onFiltersChange]
  );

  const onSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onFiltersChange({ ...filters, searchQuery: e.target.value });
    },
    [filters, onFiltersChange]
  );

  return (
    <div className="filter-bar">
      <div className="level-toggles">
        {LEVELS.map(({ level, label, className }) => (
          <button
            key={level}
            className={`btn btn-level ${className} ${filters.levels.has(level) ? 'active' : ''}`}
            onClick={() => toggleLevel(level)}
            title={`Toggle ${level} logs`}
          >
            {label}
          </button>
        ))}
      </div>
      <input
        type="text"
        className="search-input"
        placeholder="Filter... (/regex/ supported)"
        value={filters.searchQuery}
        onChange={onSearchChange}
      />
      <label className="preserve-log-toggle" title="When enabled, logs are not cleared on page reload">
        <input
          type="checkbox"
          checked={preserveLog}
          onChange={(e) => onPreserveLogChange(e.target.checked)}
        />
        Preserve log
      </label>
      <button className="btn btn-clear" onClick={onClear} title="Clear all logs">
        ⊘
      </button>
    </div>
  );
}
