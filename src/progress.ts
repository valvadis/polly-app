// Pasek postępu bieżącego etapu lekcji z liczbą słów, które zostały do jego końca.

const box = document.getElementById('progress')!;
const fill = box.querySelector<HTMLElement>('.progress-fill')!;
const count = box.querySelector('.progress-count')!;

// done: słowa już zaliczone w etapie, total: wszystkie słowa etapu.
export function setProgress(done: number, total: number) {
  box.hidden = false;
  fill.style.width = `${total ? (100 * done) / total : 0}%`;
  count.textContent = String(total - done);
}

export function hideProgress() {
  box.hidden = true;
}
