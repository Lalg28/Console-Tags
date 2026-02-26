import { useState, useCallback, useEffect, useRef } from 'react';
import type { LogEntry } from '../lib/messageTypes';

interface ExportMenuProps {
  logs: LogEntry[];
  onExport: (format: 'json' | 'text') => string;
}

export function ExportMenu({ logs, onExport }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const downloadFile = useCallback(
    (format: 'json' | 'text') => {
      const content = onExport(format);
      const ext = format === 'json' ? 'json' : 'txt';
      const mime = format === 'json' ? 'application/json' : 'text/plain';
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `consoletags-export.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      setOpen(false);
    },
    [onExport]
  );

  const copyToClipboard = useCallback(() => {
    const content = onExport('text');
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
    setOpen(false);
  }, [onExport]);

  return (
    <div className="export-menu" ref={ref}>
      <button
        className="btn btn-icon"
        onClick={() => setOpen(!open)}
        title="Export logs"
      >
        ⤓
      </button>
      {open && (
        <div className="export-dropdown">
          <button className="export-option" onClick={() => downloadFile('json')}>
            Export as JSON
          </button>
          <button className="export-option" onClick={() => downloadFile('text')}>
            Export as Text
          </button>
          <button className="export-option" onClick={copyToClipboard}>
            {copied ? 'Copied!' : 'Copy to Clipboard'}
          </button>
        </div>
      )}
    </div>
  );
}
