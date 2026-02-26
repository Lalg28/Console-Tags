# ConsoleTags

A Chrome DevTools extension that replaces the noisy, unstructured browser console with a
dedicated panel for tagged, filterable, and searchable logs.

## Features

- **Tagged logging** — Auto-detects `[TAG] message` bracket notation or use the helper
  library for explicit tagging with `ctag('API', data)` and `console.tag('DB').warn('slow query')`
- **Multi-level filtering** — Toggle log levels (debug, log, info, warn, error), filter by
  tags, search with text or `/regex/` patterns
- **Noise reduction** — Collapse repeated messages (×N badge), hide third-party logs
  (node_modules, CDNs, extensions), set minimum severity, mute patterns with custom regex
- **Source attribution** — Every log shows `filename:line` parsed from the call stack,
  plus a time delta (`+12ms`, `+1.2s`) from the previous log
- **Pin important logs** — Bookmark any log entry to keep it visible at the top of the panel
- **Tag grouping** — Group consecutive logs by tag under collapsible headers
- **Object inspection** — Expandable tree view for objects, arrays, and errors with
  syntax highlighting, circular reference detection, and depth-limited serialization
- **Export** — Download filtered logs as JSON or formatted text, or copy to clipboard
- **Preserve log** — Optionally keep logs across page navigations
- **Performant** — Virtualized list rendering, batched state updates, 2000 msg/sec
  throttle safety, never breaks the host page

## Architecture

```
Page (injected.ts)  →  content_script.ts  →  background.ts  →  panel (React)
   MAIN world           ISOLATED world        Service Worker     DevTools panel
```

Console methods are intercepted in the page's MAIN world, serialized with depth/size
limits, bridged through the content script to the service worker, and streamed to the
React panel over a persistent port connection. Logs are buffered in the service worker
so nothing is lost before the panel opens.

## Tech Stack

TypeScript (strict) · React 19 · Vite · Chrome Manifest V3 · @tanstack/react-virtual

## Quick Start

```bash
npm install
npm run build
```

1. Open `chrome://extensions`, enable Developer mode
2. Click "Load unpacked", select the `dist/` directory
3. Open DevTools on any page → navigate to the **ConsoleTags** tab

## Helper Library

Include `dist/consoletags-lib.js` in your page for explicit tagging:

```js
// Simple tagged log
ctag('API', 'Response:', data);

// Fluent API — works with log, info, warn, error, debug
console.tag('AUTH', 'PERF').warn('Token refresh took', ms, 'ms');
```

Tags are auto-assigned distinct colors and appear as filterable badges in the sidebar.

## Development

```bash
npm run dev       # Watch mode
npm run build     # Production build
npm run typecheck # TypeScript validation
```

## License

MIT
