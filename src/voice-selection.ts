export function pickVoice(
  list: readonly SpeechSynthesisVoice[],
  { lang, preferred }: { lang: string; preferred: readonly string[] },
): SpeechSynthesisVoice | null {
  const locale = lang.toLowerCase();
  const language = locale.split('-')[0];
  const normalize = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace('_', '-');
  const candidates = list.filter((voice) => normalize(voice).split('-')[0] === language);
  const quality = (voice: SpeechSynthesisVoice) =>
    /premium/i.test(voice.name) ? 2 : /enhanced|rozszerzon/i.test(voice.name) ? 1 : 0;

  for (const name of preferred) {
    const matches = candidates.filter((voice) => voice.name.startsWith(name));
    if (matches.length) return matches.sort((a, b) => quality(b) - quality(a))[0];
  }
  const exact = (voice: SpeechSynthesisVoice) => normalize(voice) === locale;
  return candidates.find((voice) => exact(voice) && voice.localService)
    ?? candidates.find((voice) => voice.localService)
    ?? candidates.find(exact)
    ?? candidates[0]
    ?? null;
}
