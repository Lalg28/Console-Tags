import { memo, useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { LogEntry as LogEntryType, SerializedArg } from '../lib/messageTypes';
import { TagBadge } from './TagBadge';
import { LogTree } from './LogTree';
import { formatArgToString, formatArgsToString } from '../lib/logFormatter';

const LEVEL_ICONS: Record<string, string> = {
  log: '●',
  info: 'ℹ',
  warn: '⚠',
  error: '✖',
  debug: '◆',
};

const LEVEL_CLASSES: Record<string, string> = {
  log: 'level-log',
  info: 'level-info',
  warn: 'level-warn',
  error: 'level-error',
  debug: 'level-debug',
};

interface LogEntryProps {
  entry: LogEntryType;
  getTagColor: (tag: string) => string;
  prevTimestamp?: number;
  pinned?: boolean;
  onTogglePin?: (id: string) => void;
}

function hasComplexArg(args: SerializedArg[]): boolean {
  return args.some((a) => a.type === 'object' || a.type === 'array' || a.type === 'error');
}

function formatTimeDiff(ms: number): string {
  if (ms < 1) return '';
  if (ms < 1000) return `+${Math.round(ms)}ms`;
  if (ms < 60_000) return `+${(ms / 1000).toFixed(1)}s`;
  return `+${(ms / 60_000).toFixed(1)}m`;
}

/** Extract just the filename from a full path/URL */
function shortFileName(path: string): string {
  try {
    const url = new URL(path);
    const parts = url.pathname.split('/');
    return parts[parts.length - 1] || url.pathname;
  } catch {
    const parts = path.split('/');
    return parts[parts.length - 1] || path;
  }
}

export const LogEntryRow = memo(function LogEntryRow({
  entry,
  getTagColor,
  prevTimestamp,
  pinned,
  onTogglePin,
}: LogEntryProps) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const actionBtnRef = useRef<HTMLButtonElement>(null);
  const [menuPos, setMenuPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const time = new Date(entry.timestamp);
  const timeStr = time.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
  } as Intl.DateTimeFormatOptions);

  const isComplex = hasComplexArg(entry.args);
  const preview = entry.args.map(formatArgToString).join(' ');

  // Time diff from previous log
  const diff = prevTimestamp != null ? entry.timestamp - prevTimestamp : 0;
  const diffStr = formatTimeDiff(diff);

  // Source file:line from stack
  const callerFrame = entry.stack?.[0];
  const sourceLabel = callerFrame
    ? `${shortFileName(callerFrame.fileName)}:${callerFrame.lineNumber}`
    : undefined;

  // Action menu toggle
  const handleActionClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (actionBtnRef.current) {
      const rect = actionBtnRef.current.getBoundingClientRect();
      setMenuPos({ x: rect.right, y: rect.bottom + 2 });
    }
    setMenuOpen((prev) => !prev);
  }, []);

  // Close menu on any click outside
  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    // Use setTimeout so the current click event doesn't immediately close
    const id = setTimeout(() => window.addEventListener('click', close), 0);
    return () => {
      clearTimeout(id);
      window.removeEventListener('click', close);
    };
  }, [menuOpen]);

  const copyText = useCallback(() => {
    navigator.clipboard.writeText(formatArgsToString(entry.args));
    setMenuOpen(false);
  }, [entry.args]);

  const copyJSON = useCallback(() => {
    navigator.clipboard.writeText(JSON.stringify(entry, null, 2));
    setMenuOpen(false);
  }, [entry]);

  const copyLine = useCallback(() => {
    const tags = entry.tags.length ? `[${entry.tags.join(', ')}] ` : '';
    const msg = formatArgsToString(entry.args);
    const src = sourceLabel ? ` (${sourceLabel})` : '';
    navigator.clipboard.writeText(`${timeStr} ${entry.level.toUpperCase()} ${tags}${msg}${src}`);
    setMenuOpen(false);
  }, [entry, timeStr, sourceLabel]);

  return (
    <div
      className={`log-entry ${LEVEL_CLASSES[entry.level]} ${expanded ? 'expanded' : ''} ${pinned ? 'pinned' : ''}`}
    >
      <div
        className="log-entry-row"
        onClick={() => setExpanded(!expanded)}
      >
        <span className="log-time">
          {timeStr}
          {diffStr && <span className="log-time-diff">{diffStr}</span>}
        </span>
        <span className={`log-level-icon ${LEVEL_CLASSES[entry.level]}`}>
          {LEVEL_ICONS[entry.level]}
        </span>
        {entry.tags.map((tag) => (
          <TagBadge key={tag} tag={tag} color={getTagColor(tag)} />
        ))}
        <span className={`log-message ${expanded ? 'log-message-expanded' : ''}`} title={expanded ? undefined : preview}>
          {preview}
        </span>
        {entry.repeatCount > 1 && <span className="log-repeat">&times;{entry.repeatCount}</span>}
        {sourceLabel && <span className="log-source" title={callerFrame!.fileName}>{sourceLabel}</span>}
        {(isComplex || preview.length > 80) && (
          <span className="log-expand-hint">{expanded ? '▼' : '▶'}</span>
        )}
        <button
          ref={actionBtnRef}
          className="log-action-btn"
          onClick={handleActionClick}
          title="Actions"
        >
          &#x22EF;
        </button>
      </div>
      {expanded && isComplex && (
        <div className="log-entry-detail">
          {entry.args.map((arg, i) => (
            <div key={i} className="log-arg-tree">
              <LogTree data={arg} />
            </div>
          ))}
        </div>
      )}
      {menuOpen && createPortal(
        <div
          className="log-context-menu"
          style={{ left: menuPos.x, top: menuPos.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button className="log-context-item" onClick={copyText}>Copy message</button>
          <button className="log-context-item" onClick={copyLine}>Copy formatted line</button>
          <button className="log-context-item" onClick={copyJSON}>Copy as JSON</button>
          {onTogglePin && (
            <button className="log-context-item" onClick={() => { onTogglePin(entry.id); setMenuOpen(false); }}>
              {pinned ? 'Unpin' : 'Pin to top'}
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  );
});
