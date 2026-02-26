// ConsoleTags Helper Library - standalone IIFE
// Include this script in your page to use ctag() and console.tag()
(function () {
  'use strict';

  const SENTINEL = '__CT__';

  function encodeTags(tags: string[]): string {
    return `${SENTINEL}${JSON.stringify({ tags })}${SENTINEL}`;
  }

  // ctag('TAG', ...args) - simple tagged logging
  (window as any).ctag = function (tag: string, ...args: unknown[]) {
    const prefix = encodeTags([tag]);
    if (args.length > 0 && typeof args[0] === 'string') {
      args[0] = prefix + args[0];
    } else {
      args.unshift(prefix);
    }
    console.log(...args);
  };

  // console.tag('TAG1', 'TAG2').log(...), .warn(...), etc.
  const origConsole = {
    log: console.log,
    info: console.info,
    warn: console.warn,
    error: console.error,
    debug: console.debug,
  };

  type Method = 'log' | 'info' | 'warn' | 'error' | 'debug';

  function createTaggedProxy(tags: string[]) {
    const prefix = encodeTags(tags);
    const proxy: Record<string, (...args: unknown[]) => void> = {};

    for (const method of ['log', 'info', 'warn', 'error', 'debug'] as Method[]) {
      proxy[method] = function (...args: unknown[]) {
        if (args.length > 0 && typeof args[0] === 'string') {
          args[0] = prefix + args[0];
        } else {
          args.unshift(prefix);
        }
        origConsole[method](...args);
      };
    }

    return proxy;
  }

  (console as any).tag = function (...tags: string[]) {
    return createTaggedProxy(tags);
  };
})();
