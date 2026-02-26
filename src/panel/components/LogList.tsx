import { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { LogEntry } from '../lib/messageTypes';
import { LogEntryRow } from './LogEntry';

interface LogListProps {
  logs: LogEntry[];
  getTagColor: (tag: string) => string;
  pinnedIds: Set<string>;
  onTogglePin: (id: string) => void;
  groupByTag: boolean;
}

const ROW_HEIGHT = 28;

/** A virtual row is either a group header or a log entry */
type VirtualItem =
  | { kind: 'header'; tag: string; count: number; key: string }
  | { kind: 'entry'; log: LogEntry; prevTimestamp?: number; key: string };

export function LogList({ logs, getTagColor, pinnedIds, onTogglePin, groupByTag }: LogListProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const scrollLock = useRef(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = useCallback((tag: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }, []);

  // Build pinned logs and virtual items list
  const pinnedLogs = useMemo(
    () => logs.filter((l) => pinnedIds.has(l.id)),
    [logs, pinnedIds]
  );

  const items: VirtualItem[] = useMemo(() => {
    if (!groupByTag) {
      return logs.map((log, i) => ({
        kind: 'entry' as const,
        log,
        prevTimestamp: i > 0 ? logs[i - 1].timestamp : undefined,
        key: log.id,
      }));
    }

    // Group consecutive logs by their first tag (or "_untagged")
    const result: VirtualItem[] = [];
    let i = 0;
    while (i < logs.length) {
      const tag = logs[i].tags[0] || '_untagged';
      let j = i + 1;
      while (j < logs.length && (logs[j].tags[0] || '_untagged') === tag) j++;
      const count = j - i;

      if (tag !== '_untagged' && count > 1) {
        const headerKey = `hdr-${tag}-${i}`;
        result.push({ kind: 'header', tag, count, key: headerKey });

        if (!collapsedGroups.has(tag)) {
          for (let k = i; k < j; k++) {
            result.push({
              kind: 'entry',
              log: logs[k],
              prevTimestamp: k > 0 ? logs[k - 1].timestamp : undefined,
              key: logs[k].id,
            });
          }
        }
      } else {
        for (let k = i; k < j; k++) {
          result.push({
            kind: 'entry',
            log: logs[k],
            prevTimestamp: k > 0 ? logs[k - 1].timestamp : undefined,
            key: logs[k].id,
          });
        }
      }
      i = j;
    }
    return result;
  }, [logs, groupByTag, collapsedGroups]);

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 20,
    measureElement: (el) => el.getBoundingClientRect().height,
  });

  // Auto-scroll to bottom when new logs arrive (if scroll-locked)
  useEffect(() => {
    if (scrollLock.current && items.length > 0) {
      virtualizer.scrollToIndex(items.length - 1, { align: 'end' });
    }
  }, [items.length, virtualizer]);

  const handleScroll = useCallback(() => {
    const el = parentRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < ROW_HEIGHT * 2;
    scrollLock.current = atBottom;
  }, []);

  return (
    <div className="log-list" ref={parentRef} onScroll={handleScroll}>
      {/* Pinned logs (always visible at top) */}
      {pinnedLogs.length > 0 && (
        <div className="pinned-section">
          <div className="pinned-header">Pinned ({pinnedLogs.length})</div>
          {pinnedLogs.map((log, i) => (
            <LogEntryRow
              key={`pin-${log.id}`}
              entry={log}
              getTagColor={getTagColor}
              prevTimestamp={i > 0 ? pinnedLogs[i - 1].timestamp : undefined}
              pinned
              onTogglePin={onTogglePin}
            />
          ))}
        </div>
      )}
      {/* Virtualized main list */}
      <div
        style={{
          height: virtualizer.getTotalSize(),
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const item = items[virtualRow.index];
          return (
            <div
              key={item.key}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              {item.kind === 'header' ? (
                <div
                  className="tag-group-header"
                  onClick={() => toggleGroup(item.tag)}
                >
                  <span className="tag-group-toggle">
                    {collapsedGroups.has(item.tag) ? '▶' : '▼'}
                  </span>
                  <span
                    className="tag-group-swatch"
                    style={{ background: getTagColor(item.tag) }}
                  />
                  <span className="tag-group-label">{item.tag}</span>
                  <span className="tag-group-count">{item.count}</span>
                </div>
              ) : (
                <LogEntryRow
                  entry={item.log}
                  getTagColor={getTagColor}
                  prevTimestamp={item.prevTimestamp}
                  pinned={pinnedIds.has(item.log.id)}
                  onTogglePin={onTogglePin}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
