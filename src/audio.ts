// Odtwarzanie plików dźwiękowych (efekty i polskie nagrania) przez Web Audio API.
// Jeden AudioContext odblokowany dotknięciem Start pozwala potem grać każdy dźwięk,
// także na iPhonie, gdzie zwykłe elementy <audio> trzeba by odblokowywać pojedynczo.

// iPhone i iPad: każda przeglądarka działa tam na silniku WebKit i ma te same ograniczenia.
export const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const Context = window.AudioContext || window.webkitAudioContext;
let ctx: AudioContext | null = null;
const raw = new Map<string, Promise<ArrayBuffer | null>>(); // url → Promise<ArrayBuffer | null>: pobrane, jeszcze niezdekodowane
const decoded = new Map<string, Promise<AudioBuffer | null>>(); // url → Promise<AudioBuffer | null>

function context() {
  if (!ctx && Context) ctx = new Context();
  return ctx;
}

// iPhone (Safari 16.4+): rodzaj sesji audio. 'playback' gra także w trybie cichym, ale nie pozwala
// używać mikrofonu, więc na czas nasłuchu recognition.js przełącza sesję na 'auto'.
// W innych przeglądarkach nic nie robi.
export function setAudioSession(type: 'auto' | 'playback') {
  try {
    if (navigator.audioSession) navigator.audioSession.type = type;
  } catch {
    // przeglądarka nie zna tego rodzaju sesji: zostaje domyślna
  }
}

// Wywołać w obsłudze dotknięcia/kliknięcia Start (gest użytkownika).
export function unlockAudio() {
  setAudioSession('playback');
  const c = context();
  if (!c) return;
  c.resume?.();
  // Krótki cichy bufor uruchomiony w geście odblokowuje odtwarzanie w WebKicie.
  const source = c.createBufferSource();
  source.buffer = c.createBuffer(1, 1, 22050);
  source.connect(c.destination);
  source.start(0);
}

// Pobiera plik z wyprzedzeniem (bez dekodowania, więc nie potrzeba jeszcze AudioContext).
export function preloadAudio(urls: string[]) {
  for (const url of urls) {
    if (!raw.has(url)) {
      raw.set(
        url,
        fetch(url)
          .then((response) => {
            if (!response.ok) throw new Error(`błąd ${response.status}`);
            return response.arrayBuffer();
          })
          .catch((err) => {
            console.warn(`Nie udało się wczytać dźwięku ${url}:`, err.message || err);
            return null;
          })
      );
    }
  }
}

function buffer(url: string) {
  if (!decoded.has(url)) {
    preloadAudio([url]);
    decoded.set(
      url,
      raw.get(url)!.then((data) => {
        const c = context();
        if (!data || !c) return null;
        // Forma z funkcjami zwrotnymi działa także w starszym Safari.
        return new Promise<AudioBuffer | null>((resolve) => {
          c.decodeAudioData(data, resolve, () => {
            console.warn(`Nie udało się odczytać dźwięku ${url}.`);
            resolve(null);
          });
        });
      })
    );
  }
  return decoded.get(url)!;
}

// Odtwarza plik. Zwraca { done, stop }: done to Promise<boolean>, true po zakończeniu
// (także gdy pliku nie da się odtworzyć, bo gra ma iść dalej), false po stop().
export function playAudio(url: string) {
  let stopped = false;
  let source: AudioBufferSourceNode | null = null;
  let finish!: (ok: boolean) => void;
  const done = new Promise<boolean>((resolve) => {
    finish = resolve;
  });
  buffer(url).then((audioBuffer) => {
    const c = context();
    if (stopped) return;
    if (!audioBuffer || !c) {
      finish(true);
      return;
    }
    if (c.state === 'suspended') c.resume?.();
    source = c.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(c.destination);
    source.onended = () => finish(!stopped);
    source.start(0);
    // Zegar awaryjny, gdyby zdarzenie końca nie przyszło (np. wstrzymany kontekst).
    setTimeout(() => finish(!stopped), audioBuffer.duration * 1000 + 1500);
  });
  return {
    done,
    stop() {
      if (stopped) return;
      stopped = true;
      try {
        source?.stop();
      } catch {
        // już zatrzymany
      }
      finish(false);
    },
  };
}
