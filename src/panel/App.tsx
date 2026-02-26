import { useState, useEffect, useCallback, useRef } from 'react';
import { useLogs } from './hooks/useLogs';
import { useFilters } from './hooks/useFilters';
import { useTags } from './hooks/useTags';
import { useNoiseReduction } from './hooks/useNoiseReduction';
import { useStorage } from './hooks/useStorage';
import { LogList } from './components/LogList';
import { FilterBar } from './components/FilterBar';
import { TagSidebar } from './components/TagSidebar';
import { NoiseControls } from './components/NoiseControls';
import { ExportMenu } from './components/ExportMenu';

export default function App() {
  const { logs, addLog, clearLogs } = useLogs();
  const { tagRegistry, getTagColor } = useTags(logs);
  const { filters, setFilters, filteredLogs } = useFilters(logs, tagRegistry);
  const { noiseSettings, setNoiseSettings, processedLogs } = useNoiseReduction(filteredLogs);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [preserveLog, setPreserveLog] = useStorage('ct-preserve-log', false);
  const [groupByTag, setGroupByTag] = useStorage('ct-group-by-tag', false);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const preserveLogRef = useRef(preserveLog);
  preserveLogRef.current = preserveLog;

  const togglePin = useCallback((id: string) => {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  useEffect(() => {
    const tabId = chrome.devtools.inspectedWindow.tabId;
    let port: chrome.runtime.Port | null = null;
    let disposed = false;

    function connect() {
      if (disposed) return;
      try {
        port = chrome.runtime.connect({ name: 'consoletags-panel' });
        port.postMessage({ type: 'init', tabId });

        port.onMessage.addListener((msg) => {
          if (msg.type === 'consoletags-log') {
            addLog(msg.payload);
          } else if (msg.type === 'consoletags-navigation') {
            if (!preserveLogRef.current) {
              clearLogs();
            }
          }
        });

        port.onDisconnect.addListener(() => {
          port = null;
          if (!disposed) {
            setTimeout(connect, 500);
          }
        });
      } catch {
        // Retry on error
        if (!disposed) setTimeout(connect, 1000);
      }
    }

    connect();

    return () => {
      disposed = true;
      port?.disconnect();
    };
  }, [addLog, clearLogs]);

  const handleExport = useCallback(
    (format: 'json' | 'text') => {
      const data = processedLogs;
      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      }
      return data
        .map((log) => {
          const tags = log.tags.length ? `[${log.tags.join(', ')}] ` : '';
          const time = new Date(log.timestamp).toISOString();
          const msg = log.args
            .map((a) => (a.type === 'string' ? a.value : JSON.stringify(a)))
            .join(' ');
          return `${time} ${log.level.toUpperCase()} ${tags}${msg}`;
        })
        .join('\n');
    },
    [processedLogs]
  );

  return (
    <div className="app">
      <div className="toolbar">
        <FilterBar
          filters={filters}
          onFiltersChange={setFilters}
          onClear={clearLogs}
          preserveLog={preserveLog}
          onPreserveLogChange={setPreserveLog}
        />
        <button
          className={`btn btn-icon ${groupByTag ? 'btn-active' : ''}`}
          onClick={() => setGroupByTag(!groupByTag)}
          title="Group consecutive logs by tag"
        >
          ≡
        </button>
        <NoiseControls settings={noiseSettings} onChange={setNoiseSettings} />
        <ExportMenu logs={processedLogs} onExport={handleExport} />
        <button
          className="btn btn-icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          title="Toggle tag sidebar"
        >
          ☰
        </button>
      </div>
      <div className="main-area">
        {sidebarOpen && (
          <TagSidebar
            tags={tagRegistry}
            activeTags={filters.activeTags}
            getColor={getTagColor}
            onToggleTag={(tag) => {
              const next = new Set(filters.activeTags);
              if (next.has(tag)) next.delete(tag);
              else next.add(tag);
              setFilters({ ...filters, activeTags: next });
            }}
          />
        )}
        <LogList
          logs={processedLogs}
          getTagColor={getTagColor}
          pinnedIds={pinnedIds}
          onTogglePin={togglePin}
          groupByTag={groupByTag}
        />
      </div>
      <div className="status-bar">
        {processedLogs.length} / {logs.length} logs
      </div>
    </div>
  );
}
