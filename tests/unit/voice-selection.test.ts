import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VOICES } from '../../src/config.js';
import { pickVoice } from '../../src/voice-selection.js';

function voice(name: string, lang: string, localService = true): SpeechSynthesisVoice {
  return { name, lang, localService, default: false, voiceURI: name };
}

test('each language selects its preferred voice and the best available variant', () => {
  const polish = voice('Zosia (rozszerzony)', 'pl_PL');
  const english = voice('Daniel (Premium)', 'en-GB');
  const voices = [voice('Ewa', 'pl-PL'), voice('Zosia', 'pl-PL'), voice('Daniel', 'en-GB'), english, polish];

  assert.equal(pickVoice(voices, VOICES.pl), polish);
  assert.equal(pickVoice(voices, VOICES.en), english);
});

test('other Polish voices work as fallbacks, with local voices preferred', () => {
  const remote = voice('Polish network voice', 'pl-PL', false);
  const local = voice('System voice', 'pl');
  const voices = [voice('Daniel', 'en-GB'), remote];

  assert.equal(pickVoice([...voices, local], VOICES.pl), local);
  assert.equal(pickVoice(voices, VOICES.pl), remote);
});

test('an unavailable language never falls back to a voice in the other language', () => {
  assert.equal(pickVoice([voice('Daniel', 'en-GB')], VOICES.pl), null);
  assert.equal(pickVoice([voice('Zosia', 'pl-PL')], VOICES.en), null);
});
