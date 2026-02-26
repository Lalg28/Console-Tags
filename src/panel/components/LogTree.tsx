import { useState, useCallback } from 'react';
import type { SerializedArg } from '../lib/messageTypes';

interface LogTreeProps {
  data: SerializedArg;
  depth?: number;
}

export function LogTree({ data, depth = 0 }: LogTreeProps) {
  const [expanded, setExpanded] = useState(depth < 1);
  const toggle = useCallback(() => setExpanded((e) => !e), []);

  const indent = depth * 16;

  switch (data.type) {
    case 'string':
      return <span className="tree-string">"{data.value}"</span>;
    case 'number':
      return <span className="tree-number">{data.value}</span>;
    case 'boolean':
      return <span className="tree-boolean">{String(data.value)}</span>;
    case 'null':
      return <span className="tree-null">null</span>;
    case 'undefined':
      return <span className="tree-undefined">undefined</span>;
    case 'bigint':
      return <span className="tree-number">{data.value}n</span>;
    case 'symbol':
      return <span className="tree-symbol">Symbol({data.description})</span>;
    case 'function':
      return <span className="tree-function">ƒ {data.name}()</span>;
    case 'circular':
      return <span className="tree-circular">[Circular]</span>;
    case 'truncated':
      return <span className="tree-truncated">[{data.reason}]</span>;
    case 'error':
      return (
        <span className="tree-error">
          {data.name}: {data.message}
        </span>
      );
    case 'array':
      if (data.value.length === 0) return <span className="tree-bracket">[]</span>;
      return (
        <span className="tree-node">
          <span className="tree-summary" onClick={toggle}>
            <span className="tree-toggle">
              {expanded ? '▼' : '▶'}
            </span>
            <span className="tree-bracket">Array({data.value.length})</span>
          </span>
          {expanded && (
            <div className="tree-children" style={{ paddingLeft: indent }}>
              {data.value.map((item, i) => (
                <div key={i} className="tree-entry">
                  <span className="tree-key">{i}: </span>
                  <LogTree data={item} depth={depth + 1} />
                </div>
              ))}
            </div>
          )}
        </span>
      );
    case 'object': {
      const entries = Object.entries(data.value);
      if (entries.length === 0) return <span className="tree-bracket">{'{}'}</span>;
      const label = data.className ? `${data.className} ` : '';
      return (
        <span className="tree-node">
          <span className="tree-summary" onClick={toggle}>
            <span className="tree-toggle">
              {expanded ? '▼' : '▶'}
            </span>
            <span className="tree-bracket">
              {label}
              {'{'}…{'}'}
            </span>
          </span>
          {expanded && (
            <div className="tree-children" style={{ paddingLeft: indent }}>
              {entries.map(([key, val]) => (
                <div key={key} className="tree-entry">
                  <span className="tree-key">{key}: </span>
                  <LogTree data={val} depth={depth + 1} />
                </div>
              ))}
            </div>
          )}
        </span>
      );
    }
  }
}
