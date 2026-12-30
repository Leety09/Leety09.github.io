// Chapter boundaries in the 30 fps GrimoDex project film.
(() => {
  const clip = document.querySelector('video[data-actions]');
  const steps = [
    [0, 'Overview & demos', 'overview'],
    [1363 / 30, 'Benchmark results', 'results'],
    [1878 / 30, 'How it works', 'method'],
    [2687 / 30, 'Four insights', 'insights']
  ];
  const controls = document.createElement('div');
  controls.className = 'actions';
  controls.hidden = clip.hidden;
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'GrimoDex video chapters');
  let bufferedSource;
  let selection = 0;
  async function jump(time) {
    const request = ++selection;
    const source = clip.src;
    // A simple static server can return the whole MP4 without byte ranges.
    // In that case the browser needs a local, seekable copy for chapter jumps.
    if (time && /^https?:/.test(source) && (!clip.seekable.length || clip.seekable.end(0) === 0)) {
      try {
        // Check for byte-range support before fetching a full copy. This also
        // covers a chapter click on the detail page before playback starts.
        bufferedSource ??= fetch(source, { method: 'HEAD' }).then(async response => {
          if (!response.ok || response.headers.get('accept-ranges') === 'bytes') return null;
          const file = await fetch(source);
          if (!file.ok) throw new Error();
          return URL.createObjectURL(await file.blob());
        });
        const url = await bufferedSource;
        if (request !== selection || clip.src !== source) return;
        if (url) clip.src = url;
      } catch {
        bufferedSource = null;
        if (request !== selection || clip.src !== source) return;
      }
    }
    clip.currentTime = time;
    clip.play().catch(() => { /* The native player remains available. */ });
  }
  const buttons = steps.map(([time, label, key]) => {
    const button = document.createElement('button');
    const timestamp = document.createElement('span');
    timestamp.textContent = Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0');
    button.type = 'button';
    button.dataset.chapter = key;
    button.append(timestamp, label);
    button.addEventListener('click', () => jump(time));
    controls.append(button);
    return button;
  });
  function markCurrent() {
    const now = clip.currentTime;
    buttons.forEach((button, i) => {
      if (now >= steps[i][0] && (i === steps.length - 1 || now < steps[i + 1][0])) {
        button.setAttribute('aria-current', 'step');
      } else {
        button.removeAttribute('aria-current');
      }
    });
  }
  clip.after(controls);
  clip.addEventListener('timeupdate', markCurrent);
  clip.addEventListener('seeking', markCurrent);
  markCurrent();
})();
