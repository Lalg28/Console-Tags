// Avoid colors used for log levels:
//   --level-warn:  #ffb74d (orange)
//   --level-error: #e57373 (red)
//   --level-info:  #4fc3f7 (light blue)
//   --level-debug: #90a4ae (blue grey)
const PALETTE = [
  '#81c784', // green
  '#ba68c8', // purple
  '#4dd0e1', // cyan
  '#f06292', // pink
  '#aed581', // lime
  '#9575cd', // deep purple
  '#64b5f6', // blue
  '#dce775', // yellow-green
  '#4db6ac', // teal
  '#ff80ab', // hot pink
  '#7986cb', // indigo
  '#a1887f', // brown
] as const;

function djb2Hash(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return hash >>> 0;
}

export function getColorForTag(tag: string): string {
  const index = djb2Hash(tag) % PALETTE.length;
  return PALETTE[index];
}

export { PALETTE };
