declare function ctag(tag: string, ...args: unknown[]): void;

interface TaggedConsole {
  log(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
  debug(...args: unknown[]): void;
}

interface Console {
  tag(...tags: string[]): TaggedConsole;
}
