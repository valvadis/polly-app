// Developer diagnostics always go to the console. With ?debug in the URL, also show them at the bottom
// of the screen so voice selection, skipped stages, and recognition results can be inspected on a phone.

const onScreen = new URLSearchParams(location.search).has('debug');
const lines: string[] = [];
let box: HTMLPreElement | null = null;

export function debugLog(...parts: unknown[]) {
  console.info(...parts);
  if (!onScreen) return;
  if (!box) {
    box = document.createElement('pre');
    box.className = 'debug-log';
    document.body.append(box);
  }
  lines.push(parts.map((part) => (typeof part === 'string' ? part : JSON.stringify(part))).join(' '));
  box.textContent = lines.slice(-6).join('\n');
}
