import type { StackFrame } from './messageTypes';

const V8_FRAME_RE = /^\s+at\s+(?:(.+?)\s+\()?(.+?):(\d+):(\d+)\)?$/;
const ANONYMOUS_FRAME_RE = /^\s+at\s+(.+?):(\d+):(\d+)$/;

const THIRD_PARTY_PATTERNS = [
  /node_modules/,
  /\/cdn\./,
  /cdnjs\.cloudflare/,
  /unpkg\.com/,
  /jsdelivr\.net/,
  /webpack:\/\/\/webpack\//,
  /extensions:\/\//,
  /chrome-extension:\/\//,
  /^native /,
];

export function parseStack(rawStack: string): StackFrame[] {
  const frames: StackFrame[] = [];
  const lines = rawStack.split('\n');

  for (const line of lines) {
    const match = V8_FRAME_RE.exec(line) || ANONYMOUS_FRAME_RE.exec(line);
    if (!match) continue;

    if (match.length === 5) {
      frames.push({
        functionName: match[1] || '<anonymous>',
        fileName: match[2],
        lineNumber: parseInt(match[3], 10),
        columnNumber: parseInt(match[4], 10),
      });
    } else if (match.length === 4) {
      frames.push({
        functionName: '<anonymous>',
        fileName: match[1],
        lineNumber: parseInt(match[2], 10),
        columnNumber: parseInt(match[3], 10),
      });
    }
  }

  return frames;
}

export function isThirdPartyFrame(frame: StackFrame): boolean {
  return THIRD_PARTY_PATTERNS.some((p) => p.test(frame.fileName));
}

export function isThirdPartyStack(rawStack: string): boolean {
  const frames = parseStack(rawStack);
  if (frames.length === 0) return false;
  // Consider third-party if the first meaningful frame is third-party
  return isThirdPartyFrame(frames[0]);
}

export function getOriginFromStack(rawStack: string): string | undefined {
  const frames = parseStack(rawStack);
  return frames[0]?.fileName;
}
