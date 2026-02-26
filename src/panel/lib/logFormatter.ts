import type { SerializedArg } from './messageTypes';

export function formatArgToString(arg: SerializedArg): string {
  switch (arg.type) {
    case 'string':
      return arg.value;
    case 'number':
    case 'boolean':
      return String(arg.value);
    case 'null':
      return 'null';
    case 'undefined':
      return 'undefined';
    case 'bigint':
      return `${arg.value}n`;
    case 'symbol':
      return `Symbol(${arg.description})`;
    case 'function':
      return `ƒ ${arg.name}()`;
    case 'circular':
      return '[Circular]';
    case 'truncated':
      return `[${arg.reason}]`;
    case 'error':
      return `${arg.name}: ${arg.message}`;
    case 'array':
      return `[${arg.value.map(formatArgToString).join(', ')}]`;
    case 'object': {
      const prefix = arg.className ? `${arg.className} ` : '';
      const entries = Object.entries(arg.value)
        .map(([k, v]) => `${k}: ${formatArgToString(v)}`)
        .join(', ');
      return `${prefix}{${entries}}`;
    }
  }
}

export function formatArgsToString(args: SerializedArg[]): string {
  return args.map(formatArgToString).join(' ');
}

const TAG_BRACKET_RE = /^\[([A-Z][A-Z0-9_-]*)\]\s*/;
const CT_SENTINEL_RE = /^__CT__(\{.*?\})__CT__/;

export function extractTags(args: SerializedArg[]): { tags: string[]; cleanArgs: SerializedArg[] } {
  if (args.length === 0) return { tags: [], cleanArgs: args };

  const first = args[0];
  if (first.type !== 'string') return { tags: [], cleanArgs: args };

  // Check for helper lib sentinel: __CT__{"tags":["TAG1"]}__CT__
  const ctMatch = CT_SENTINEL_RE.exec(first.value);
  if (ctMatch) {
    try {
      const parsed = JSON.parse(ctMatch[1]);
      if (Array.isArray(parsed.tags)) {
        const remaining = first.value.slice(ctMatch[0].length);
        const cleanFirst: SerializedArg = remaining
          ? { type: 'string', value: remaining }
          : args[1] ?? { type: 'string', value: '' };
        const cleanArgs = remaining ? [cleanFirst, ...args.slice(1)] : args.slice(1);
        return { tags: parsed.tags, cleanArgs: cleanArgs.length ? cleanArgs : args };
      }
    } catch {
      // Fall through to bracket detection
    }
  }

  // Check for bracket notation: [TAG] at start
  const tags: string[] = [];
  let text = first.value;
  let match: RegExpExecArray | null;

  while ((match = TAG_BRACKET_RE.exec(text)) !== null) {
    tags.push(match[1]);
    text = text.slice(match[0].length);
  }

  if (tags.length > 0) {
    const cleanFirst: SerializedArg = text ? { type: 'string', value: text } : args[1] ?? { type: 'string', value: '' };
    const cleanArgs = text ? [cleanFirst, ...args.slice(1)] : args.slice(1);
    return { tags, cleanArgs: cleanArgs.length ? cleanArgs : args };
  }

  return { tags: [], cleanArgs: args };
}

// Generate a groupKey for dedup - normalize UUIDs, timestamps, numbers
export function computeGroupKey(level: string, args: SerializedArg[]): string {
  const raw = `${level}:${formatArgsToString(args)}`;
  // Strip UUIDs
  let normalized = raw.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<UUID>');
  // Strip ISO timestamps
  normalized = normalized.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[\w.:-]*/g, '<TS>');
  // Strip large numbers (IDs)
  normalized = normalized.replace(/\b\d{6,}\b/g, '<NUM>');
  return normalized;
}
