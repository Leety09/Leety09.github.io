// Hand-labelled chapter marks for the full Bench2Dex recording.
(() => {
  const clip = document.querySelector('video[data-actions]');
  const steps = [
    [0, 'Grasp the first packet', 'packet'],
    [12, 'Lift the spatula', 'spatula'],
    [17.55, 'Grasp the second packet', 'second'],
    [23.15, 'Reach for the brush', 'brush']
  ];
  const controls = document.createElement('div');
  controls.className = 'actions';
  controls.hidden = clip.hidden;
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Jump to an action in the GrimoDex recording');
  let bufferedSource;
  let selection = 0;
  async function jump(time) {
    const request = ++selection;
    const source = clip.src;
    // A simple static server can return the whole MP4 without byte ranges.
    // In that case the browser needs a local, seekable copy for chapter jumps.
    if (time && /^https?:/.test(source) && (!clip.seekable.length || clip.seekable.end(0) === 0)) {
      try {
        bufferedSource ??= fetch(source).then(response => {
          if (!response.ok) throw new Error();
          return response.blob();
        }).then(blob => URL.createObjectURL(blob));
        const url = await bufferedSource;
        if (request !== selection || clip.src !== source) return;
        clip.src = url;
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
    timestamp.textContent = '0:' + String(Math.floor(time)).padStart(2, '0');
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
