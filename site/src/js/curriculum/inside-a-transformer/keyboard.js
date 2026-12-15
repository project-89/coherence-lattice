// Give each drag gesture a keyboard equivalent. Only consume unmodified arrows.
function arrows(canvas, update) {
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight');
  canvas.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const turn = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
    const rise = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown');
    if (!turn && !rise) return;
    event.preventDefault();
    update(turn, rise);
  });
}

export function steerArrow(canvas, read, write, minRadius, maxRadius) {
  arrows(canvas, (turn, rise) => {
    const [x, y] = read();
    const theta = Math.atan2(y, x) - turn * Math.PI / 36;
    const length = Math.min(maxRadius, Math.max(minRadius, Math.hypot(x, y) + rise * 0.05));
    write(length * Math.cos(theta), length * Math.sin(theta));
  });
}

export function steerWords(canvas, words, start, move) {
  let index = start;
  const message = document.createElement('span');
  message.setAttribute('role', 'status');
  canvas.closest('figure').querySelector('figcaption').append(message);
  function announce() {
    message.textContent = ' Selected word ' + (index + 1) + ', “' + words[index].label + '”.';
  }
  canvas.addEventListener('focus', announce);
  canvas.addEventListener('blur', () => { message.textContent = ''; });
  arrows(canvas, (turn, rise) => {
    if (rise) {
      index = (index + words.length - rise) % words.length;
      announce();
    } else {
      move(words[index], turn);
    }
  });
}
