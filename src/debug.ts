// Narzędzie deweloperskie (nie część gry): komunikaty diagnostyczne.
// Zawsze trafiają do konsoli. Z dopiskiem ?debug w adresie widać je też na dole ekranu,
// bo na telefonie nie ma konsoli (np. powód pominięcia mówienia albo rozpoznane warianty).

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
