import { useMemo, useCallback, useRef } from 'react';
import type { LogEntry } from '../lib/messageTypes';
import { PALETTE } from '../lib/colorPalette';
import { useStorage } from './useStorage';

export function useTags(logs: LogEntry[]) {
  const [colorOverrides, setColorOverrides] = useStorage<Record<string, string>>(
    'consoletags-color-overrides',
    {}
  );

  // Stable counter that only increments — ensures each new tag gets the next
  // color in the palette regardless of re-renders.
  const assignmentIndex = useRef(0);
  const assignedColors = useRef(new Map<string, string>());

  // Auto-discover all tags from logs, assigning colors sequentially so
  // every tag is guaranteed a distinct color (up to palette length, then cycles).
  const tagRegistry = useMemo(() => {
    const map = new Map<string, string>();
    for (const log of logs) {
      for (const tag of log.tags) {
        if (!map.has(tag)) {
          let color = colorOverrides[tag];
          if (!color) {
            // Reuse a previously assigned color for this tag, or pick the next one
            if (!assignedColors.current.has(tag)) {
              assignedColors.current.set(
                tag,
                PALETTE[assignmentIndex.current % PALETTE.length]
              );
              assignmentIndex.current++;
            }
            color = assignedColors.current.get(tag)!;
          }
          map.set(tag, color);
        }
      }
    }
    return map;
  }, [logs, colorOverrides]);

  const getTagColor = useCallback(
    (tag: string): string => {
      if (colorOverrides[tag]) return colorOverrides[tag];
      return assignedColors.current.get(tag) ?? PALETTE[0];
    },
    [colorOverrides]
  );

  const setTagColor = useCallback(
    (tag: string, color: string) => {
      setColorOverrides({ ...colorOverrides, [tag]: color });
    },
    [colorOverrides, setColorOverrides]
  );

  return { tagRegistry, getTagColor, setTagColor };
}
