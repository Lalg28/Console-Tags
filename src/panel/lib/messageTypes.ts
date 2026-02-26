export type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

export interface StackFrame {
  functionName: string;
  fileName: string;
  lineNumber: number;
  columnNumber: number;
}

export type SerializedArg =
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

export interface LogEntry {
  id: string;
  level: LogLevel;
  args: SerializedArg[];
  timestamp: number;
  tags: string[];
  stack?: StackFrame[];
  rawStack?: string;
  origin?: string; // URL of the script that generated the log
  isThirdParty?: boolean;
  groupKey?: string; // for dedup
  repeatCount: number;
}

export interface ConsoleTagsMessage {
  source: 'consoletags-injected';
  payload: {
    level: LogLevel;
    args: SerializedArg[];
    stack?: string;
    timestamp: number;
  };
}

export interface BackgroundMessage {
  type: 'consoletags-log';
  tabId: number;
  payload: ConsoleTagsMessage['payload'];
}
