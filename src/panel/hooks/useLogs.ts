import { useRef, useState, useCallback } from 'react';
import type { LogEntry, SerializedArg, LogLevel } from '../lib/messageTypes';
import { extractTags, computeGroupKey } from '../lib/logFormatter';
import { parseStack, isThirdPartyStack, getOriginFromStack } from '../lib/stackTraceParser';

let nextId = 0;

export function useLogs() {
  const logsRef = useRef<LogEntry[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const pendingFlush = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    pendingFlush.current = null;
    setLogs([...logsRef.current]);
  }, []);

  const scheduleFlush = useCallback(() => {
    if (pendingFlush.current !== null) return;
    pendingFlush.current = setTimeout(flush, 32);
  }, [flush]);

  const addLog = useCallback(
    (payload: { level: LogLevel; args: SerializedArg[]; stack?: string; timestamp: number }) => {
      try {
        if (!payload || !Array.isArray(payload.args)) return;

        const { tags, cleanArgs } = extractTags(payload.args);
        const groupKey = computeGroupKey(payload.level, cleanArgs);
        const stack = payload.stack ? parseStack(payload.stack) : undefined;
        const isThirdParty = payload.stack ? isThirdPartyStack(payload.stack) : false;
        const origin = payload.stack ? getOriginFromStack(payload.stack) : undefined;

        const last = logsRef.current[logsRef.current.length - 1];
        if (last && last.groupKey === groupKey) {
          last.repeatCount++;
        } else {
          const entry: LogEntry = {
            id: `log-${nextId++}`,
            level: payload.level,
            args: cleanArgs,
            timestamp: payload.timestamp,
            tags,
            stack,
            rawStack: payload.stack,
            origin,
            isThirdParty,
            groupKey,
            repeatCount: 1,
          };
          logsRef.current.push(entry);
        }

        scheduleFlush();
      } catch {
        // Never break the panel
      }
    },
    [scheduleFlush]
  );

  const clearLogs = useCallback(() => {
    logsRef.current = [];
    nextId = 0;
    if (pendingFlush.current !== null) {
      clearTimeout(pendingFlush.current);
      pendingFlush.current = null;
    }
    setLogs([]);
  }, []);

  return { logs, addLog, clearLogs };
}
