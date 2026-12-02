import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VOICES } from '../../src/config.js';
import { pickVoice } from '../../src/voice-selection.js';

function voice(name: string, lang: string, localService = true): SpeechSynthesisVoice {
  return { name, lang, localService, default: false, voiceURI: name };
}

test('polski i angielski wybierają własny preferowany głos i jego najlepszy wariant', () => {
  const polish = voice('Zosia (rozszerzony)', 'pl_PL');
  const english = voice('Daniel (Premium)', 'en-GB');
  const voices = [voice('Ewa', 'pl-PL'), voice('Zosia', 'pl-PL'), voice('Daniel', 'en-GB'), english, polish];

  assert.equal(pickVoice(voices, VOICES.pl), polish);
  assert.equal(pickVoice(voices, VOICES.en), english);
});

test('gra wybiera także inne polskie głosy, w pierwszej kolejności systemowy', () => {
  const remote = voice('Polski', 'pl-PL', false);
  const local = voice('Głos systemowy', 'pl');
  const voices = [voice('Daniel', 'en-GB'), remote];

  assert.equal(pickVoice([...voices, local], VOICES.pl), local);
  assert.equal(pickVoice(voices, VOICES.pl), remote);
});

test('głos drugiego języka nie zastępuje brakującego', () => {
  assert.equal(pickVoice([voice('Daniel', 'en-GB')], VOICES.pl), null);
  assert.equal(pickVoice([voice('Zosia', 'pl-PL')], VOICES.en), null);
});
