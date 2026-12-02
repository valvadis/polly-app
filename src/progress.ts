// Show progress and the number of words remaining in the current lesson stage.

const box = document.getElementById('progress')!;
const fill = box.querySelector<HTMLElement>('.progress-fill')!;
const count = box.querySelector('.progress-count')!;

// done counts completed words and total counts all words in this stage.
export function setProgress(done: number, total: number) {
  box.hidden = false;
  fill.style.width = `${total ? (100 * done) / total : 0}%`;
  count.textContent = String(total - done);
}

export function hideProgress() {
  box.hidden = true;
}
