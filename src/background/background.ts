// Service worker - routes messages from content scripts to DevTools panel ports
// Buffers recent logs per tab so nothing is lost before the panel connects.
// Re-injects scripts into already-loaded tabs when a panel first connects.

const MAX_BUFFER_SIZE = 5000;

const panelPorts = new Map<number, chrome.runtime.Port>();
const logBuffers = new Map<number, Array<{ type: string; payload: unknown }>>();
const injectedTabs = new Set<number>();

function getBuffer(tabId: number) {
  let buf = logBuffers.get(tabId);
  if (!buf) {
    buf = [];
    logBuffers.set(tabId, buf);
  }
  return buf;
}

function bufferMessage(tabId: number, msg: { type: string; payload: unknown }) {
  const buf = getBuffer(tabId);
  buf.push(msg);
  if (buf.length > MAX_BUFFER_SIZE) {
    buf.splice(0, buf.length - MAX_BUFFER_SIZE);
  }
}

function flushBuffer(tabId: number, port: chrome.runtime.Port) {
  const buf = logBuffers.get(tabId);
  if (!buf || buf.length === 0) return;

  for (const msg of buf) {
    try {
      port.postMessage(msg);
    } catch {
      break;
    }
  }
  logBuffers.set(tabId, []);
}

// Inject scripts into a tab that was already loaded before the extension was
// installed or before a page refresh. This ensures the MAIN-world console
// overrides and the ISOLATED-world bridge are both active.
async function ensureInjected(tabId: number) {
  if (injectedTabs.has(tabId)) return;
  injectedTabs.add(tabId);

  try {
    // Inject the MAIN-world console interceptor
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['injected.js'],
      world: 'MAIN',
    });

    // Inject the ISOLATED-world bridge
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content_script.js'],
    });
  } catch {
    // Tab might be a chrome:// page or otherwise restricted
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'consoletags-panel') return;

  port.onMessage.addListener(function onInit(msg) {
    if (msg.type === 'init' && typeof msg.tabId === 'number') {
      panelPorts.set(msg.tabId, port);
      port.onMessage.removeListener(onInit);

      // Make sure the tab has our scripts running
      ensureInjected(msg.tabId);

      // Flush any buffered logs for this tab
      flushBuffer(msg.tabId, port);
    }
  });

  port.onDisconnect.addListener(() => {
    for (const [id, p] of panelPorts) {
      if (p === port) {
        panelPorts.delete(id);
        break;
      }
    }
  });
});

chrome.runtime.onMessage.addListener((message, sender) => {
  // Forward navigation events to the panel so it can clear logs when
  // "Preserve log" is disabled.
  if (message.type === 'consoletags-navigation') {
    const tabId = sender.tab?.id;
    if (!tabId) return;

    // Clear the buffer for this tab — stale logs shouldn't survive navigations
    // unless the panel explicitly preserves them.
    logBuffers.delete(tabId);

    const port = panelPorts.get(tabId);
    if (port) {
      try {
        port.postMessage({ type: 'consoletags-navigation' });
      } catch {
        panelPorts.delete(tabId);
      }
    }
    return;
  }

  if (message.type !== 'consoletags-log') return;
  if (!sender.tab?.id) return;

  const tabId = sender.tab.id;

  // Mark this tab as having active scripts
  injectedTabs.add(tabId);

  const outMsg = {
    type: 'consoletags-log',
    payload: message.payload,
  };

  const port = panelPorts.get(tabId);
  if (port) {
    try {
      port.postMessage(outMsg);
    } catch {
      panelPorts.delete(tabId);
      bufferMessage(tabId, outMsg);
    }
  } else {
    bufferMessage(tabId, outMsg);
  }
});

// Clean up when tabs close
chrome.tabs.onRemoved.addListener((tabId) => {
  panelPorts.delete(tabId);
  logBuffers.delete(tabId);
  injectedTabs.delete(tabId);
});
