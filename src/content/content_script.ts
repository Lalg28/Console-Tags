// Content script - ISOLATED world
// Bridges window.postMessage from injected.js (MAIN world) to chrome.runtime

// Notify the panel that a new page navigation occurred so it can clear logs
// if "Preserve log" is off.
try {
  chrome.runtime.sendMessage({ type: 'consoletags-navigation' });
} catch {
  // Extension context may not be ready yet
}

const THROTTLE_LIMIT = 2000;
const THROTTLE_WINDOW_MS = 1000;
let messageCount = 0;
let windowStart = Date.now();
let dropWarningScheduled = false;
let droppedCount = 0;

function sendMessage(payload: unknown) {
  try {
    chrome.runtime.sendMessage({
      type: 'consoletags-log',
      payload,
    });
  } catch {
    // Extension context invalidated (reload, etc.)
  }
}

// NOTE: We intentionally do NOT check event.source === window.
// In Chrome's isolated world, the MAIN world's window and the ISOLATED
// world's window can be different JS references despite sharing the DOM,
// so that identity check silently drops every message.
// The event.data.source sentinel is sufficient to verify origin.
window.addEventListener('message', (event) => {
  if (!event.data || event.data.source !== 'consoletags-injected') return;

  // Sliding window throttle
  const now = Date.now();
  if (now - windowStart >= THROTTLE_WINDOW_MS) {
    messageCount = 0;
    windowStart = now;
  }

  messageCount++;

  if (messageCount > THROTTLE_LIMIT) {
    droppedCount++;
    if (!dropWarningScheduled) {
      dropWarningScheduled = true;
      setTimeout(() => {
        sendMessage({
          level: 'warn',
          args: [
            {
              type: 'string',
              value: `[CONSOLETAGS] Throttled: ${droppedCount} messages dropped (>${THROTTLE_LIMIT}/s)`,
            },
          ],
          timestamp: Date.now(),
        });
        droppedCount = 0;
        dropWarningScheduled = false;
      }, THROTTLE_WINDOW_MS);
    }
    return;
  }

  sendMessage(event.data.payload);
});
