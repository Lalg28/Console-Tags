// IIFE - standalone, no imports. Runs in MAIN world.
// Must NEVER throw or break the host page.
(function () {
  'use strict';

  // Guard against double-injection (e.g. manifest + scripting API)
  if ((window as any).__CONSOLETAGS_INJECTED__) return;
  (window as any).__CONSOLETAGS_INJECTED__ = true;

  try {
    const MAX_DEPTH = 5;
    const MAX_KEYS = 100;
    const MAX_ARRAY_LEN = 100;
    const MAX_STRING_LEN = 10000;

    type SerializedArg =
      | { type: 'string'; value: string }
      | { type: 'number'; value: number }
      | { type: 'boolean'; value: boolean }
      | { type: 'null' }
      | { type: 'undefined' }
      | { type: 'object'; value: Record<string, SerializedArg>; className?: string }
      | { type: 'array'; value: SerializedArg[] }
      | { type: 'error'; name: string; message: string; stack?: string }
      | { type: 'function'; name: string }
      | { type: 'symbol'; description: string }
      | { type: 'bigint'; value: string }
      | { type: 'circular' }
      | { type: 'truncated'; reason: string };

    type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

    const originals = {
      log: console.log,
      info: console.info,
      warn: console.warn,
      error: console.error,
      debug: console.debug,
    };

    function serialize(val: unknown, depth: number, seen: WeakSet<object>): SerializedArg {
      if (depth > MAX_DEPTH) {
        return { type: 'truncated', reason: 'max depth exceeded' };
      }

      if (val === null) return { type: 'null' };
      if (val === undefined) return { type: 'undefined' };

      const t = typeof val;

      if (t === 'string') {
        const s = val as string;
        return { type: 'string', value: s.length > MAX_STRING_LEN ? s.slice(0, MAX_STRING_LEN) + '...' : s };
      }
      if (t === 'number') return { type: 'number', value: val as number };
      if (t === 'boolean') return { type: 'boolean', value: val as boolean };
      if (t === 'bigint') return { type: 'bigint', value: String(val) };
      if (t === 'symbol') return { type: 'symbol', description: (val as symbol).description ?? '' };
      if (t === 'function') return { type: 'function', name: (val as Function).name || 'anonymous' };

      // Object types
      const obj = val as object;

      if (seen.has(obj)) return { type: 'circular' };
      seen.add(obj);

      if (val instanceof Error) {
        return { type: 'error', name: val.name, message: val.message, stack: val.stack };
      }

      if (Array.isArray(val)) {
        const items = val.slice(0, MAX_ARRAY_LEN).map((v) => serialize(v, depth + 1, seen));
        if (val.length > MAX_ARRAY_LEN) {
          items.push({ type: 'truncated', reason: `${val.length - MAX_ARRAY_LEN} more items` });
        }
        return { type: 'array', value: items };
      }

      // Plain object
      try {
        const keys = Object.keys(obj).slice(0, MAX_KEYS);
        const result: Record<string, SerializedArg> = {};
        for (const key of keys) {
          result[key] = serialize((obj as Record<string, unknown>)[key], depth + 1, seen);
        }
        const className = obj.constructor?.name;
        return {
          type: 'object',
          value: result,
          className: className !== 'Object' ? className : undefined,
        };
      } catch {
        return { type: 'truncated', reason: 'serialization error' };
      }
    }

    function captureStack(): string | undefined {
      try {
        const err = new Error();
        const stack = err.stack;
        if (!stack) return undefined;
        // Remove first 3 lines: Error, captureStack, intercept wrapper
        const lines = stack.split('\n');
        return lines.slice(3).join('\n');
      } catch {
        return undefined;
      }
    }

    function intercept(level: LogLevel) {
      const original = originals[level];
      console[level] = function (...args: unknown[]) {
        // Always call the original first
        original.apply(console, args);

        try {
          const serialized = args.map((a) => serialize(a, 0, new WeakSet()));
          const stack = captureStack();

          window.postMessage(
            {
              source: 'consoletags-injected',
              payload: {
                level,
                args: serialized,
                stack,
                timestamp: Date.now(),
              },
            },
            '*'
          );
        } catch {
          // Never break the page
        }
      };
    }

    (Object.keys(originals) as LogLevel[]).forEach(intercept);
  } catch {
    // Never break the page
  }
})();
