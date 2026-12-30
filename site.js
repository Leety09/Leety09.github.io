document.querySelector('#year').textContent = new Date().getFullYear();

// The unenhanced navigation remains a list of ordinary anchor links.
const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu');
const nav = document.querySelector('.navigation');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
menu.hidden = false;
nav.classList.add('enhanced');

function setMenu(open) {
  if (nav.classList.contains('open') === open) return;
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
  if (open) links[0].focus({ preventScroll: true });
  else updateNavigation();
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.site-header')) setMenu(false);
});

function updateNavigation() {
  const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const line = Math.min(148, window.innerHeight * .28);
  let active = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= line) active = i;
  });
  if (end) {
    // The final sections can share the same scroll position on tall screens.
    const selected = links.findIndex(link => link.hash === location.hash);
    active = selected >= 0 && sections[selected].getBoundingClientRect().top >= 65
      ? selected : links.length - 1;
  }
  const current = links[active];
  if (!current.hasAttribute('aria-current')) {
    nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
    current.setAttribute('aria-current', 'location');
  }
  nav.style.setProperty('--current-left', current.offsetLeft + 'px');
  nav.style.setProperty('--current-width', current.offsetWidth + 'px');
}
window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
updateNavigation();

window.addEventListener('hashchange', updateNavigation);

// Preview a navigation target while retaining the current section for readers.
for (const link of links) {
  link.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    nav.style.setProperty('--hover-left', link.offsetLeft + 'px');
    nav.style.setProperty('--hover-width', link.offsetWidth + 'px');
  });
}
nav.addEventListener('pointerleave', () => {
  nav.style.removeProperty('--hover-left');
  nav.style.removeProperty('--hover-width');
});

document.querySelectorAll('.more-authors').forEach(names => {
  const toggle = document.createElement('button');
  names.hidden = true;
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  const more = '+' + (names.textContent.split(',').length - 1) + ' authors';
  toggle.textContent = more;
  toggle.addEventListener('click', () => {
    names.hidden = !names.hidden;
    toggle.textContent = names.hidden ? more : 'Show fewer';
    toggle.setAttribute('aria-expanded', !names.hidden);
  });
  names.after(toggle);
});

const viewer = document.querySelector('#viewer');
const title = viewer.querySelector('h2');
const video = viewer.querySelector('video');
const citation = viewer.querySelector('#citation');
const photo = viewer.querySelector('.full-photo');
const bib = citation.querySelector('pre');
const copy = citation.querySelector('button');

viewer.querySelector('.viewer-bar button').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => {
  if (!video.hidden) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
});

document.querySelectorAll('[data-demo], [data-cite], [data-photo]').forEach(link => {
  link.addEventListener('click', async event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.dataset.cite && location.protocol === 'file:') return;
    event.preventDefault();
    photo.hidden = !link.dataset.photo;
    video.hidden = !link.dataset.demo;
    citation.hidden = !link.dataset.cite;
    const actions = viewer.querySelector('.actions');
    if (actions) actions.hidden = video.hidden || !link.closest('#grimodex');
    if (link.dataset.photo) {
      title.textContent = link.dataset.photo;
      viewer.showModal();
    } else if (link.dataset.demo) {
      title.textContent = link.dataset.demo;
      video.setAttribute('aria-label', title.textContent);
      video.src = link.href;
      viewer.showModal();
      video.play().catch(() => { /* Native controls remain available. */ });
    } else {
      title.textContent = link.dataset.cite + ' · BibTeX';
      citation.querySelector('a').href = link.href;
      copy.disabled = true;
      copy.textContent = 'Copy BibTeX';
      bib.textContent = 'Loading citation…';
      viewer.showModal();
      try {
        const response = await fetch(link.href);
        if (!response.ok) throw new Error();
        const text = await response.text();
        if (citation.querySelector('a').href !== link.href) return;
        bib.textContent = text.trim();
        copy.disabled = false;
      } catch {
        bib.textContent = 'The preview could not load. Open the .bib file below.';
      }
    }
  });
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(bib.textContent);
    copy.textContent = 'Copied!';
  } catch {
    window.getSelection().selectAllChildren(bib);
    copy.textContent = 'Text selected';
  }
});

document.fonts.ready.then(updateNavigation);

// Keep a single experiment playing in the reading area. The poster is the
// same camera view, so the switch does not disturb the position of the text.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const previews = document.querySelector('.previews');
const covers = Array.from(document.querySelectorAll('[data-preview], [data-frames]'));
let enabled = !reduced.matches && !navigator.connection?.saveData;
let preferred = null;
let playing = null;
let progressFrame;

function trackPreview(cover, clip) {
  const sequence = cover.dataset.frames && clip.getAnimations()[0];
  const loopLength = sequence && sequence.effect.getTiming().duration;
  // One encoded frame contains the overview and two 128px close-ups below it.
  // Use that same frame for all three views, even after a loop or a pause.
  const views = [...cover.querySelectorAll('.hand-cams canvas')].map(c => c.getContext('2d'));
  let lastFrame = -1;
  function update() {
    const progress = sequence ? (sequence.currentTime % loopLength) / loopLength : clip.currentTime / clip.duration;
    if (Number.isFinite(progress)) cover.style.setProperty('--progress', progress);
    if (views.length && cover.matches(':hover, :focus-visible') && clip.readyState >= 2) {
      const frame = Math.floor(clip.currentTime * 20);
      if (frame !== lastFrame) {
        views.forEach((ctx, i) => ctx?.drawImage(clip, i * 128, 288, 128, 128, 0, 0, 128, 128));
        lastFrame = frame;
      }
    }
    progressFrame = requestAnimationFrame(update);
  }
  update();
}

function playClip(cover) {
  if (playing === cover) return;
  if (playing) {
    cancelAnimationFrame(progressFrame);
    const oldClip = playing.querySelector('.sequence, video');
    oldClip.pause?.();
    oldClip.classList.remove('playing');
    playing.style.removeProperty('--progress');
  }
  playing = cover;
  if (!cover) return;
  if (cover.dataset.frames) {
    let sequence = cover.querySelector('.sequence');
    if (!sequence) {
      sequence = new Image();
      sequence.className = 'sequence';
      sequence.alt = '';
      sequence.src = cover.dataset.frames;
      cover.querySelector('.expand').before(sequence);
    }
    sequence.classList.add('playing');
    trackPreview(cover, sequence);
    return;
  }
  let clip = cover.querySelector('video');
  if (!clip) {
    clip = document.createElement('video');
    clip.className = 'preview';
    clip.setAttribute('aria-hidden', 'true');
    clip.muted = clip.loop = clip.playsInline = true;
    clip.src = cover.dataset.preview;
    cover.querySelector('.expand').before(clip);
  }
  clip.play().then(() => {
    if (playing === cover && !clip.classList.contains('playing')) {
      clip.classList.add('playing');
      trackPreview(cover, clip);
    }
  }).catch(error => {
    if (error.name === 'AbortError') return;
    // Autoplay restrictions should never hide the still image or demo link.
    if (playing === cover) {
      enabled = false;
      updatePreviews();
    }
  });
}

function updatePreviews() {
  const label = enabled ? 'Pause previews' : 'Play previews';
  previews.setAttribute('aria-pressed', enabled);
  previews.setAttribute('aria-label', label);
  previews.title = label + ' and the book handover';
  previews.querySelector('span').textContent = label;
  chooseClip();
}
function chooseClip() {
  if (!enabled || document.hidden || viewer.open) return playClip(null);
  let best = null;
  let distance = Infinity;
  for (const cover of covers) {
    const {top, height, bottom} = cover.getBoundingClientRect();
    if (Math.min(innerHeight, bottom) - Math.max(top, header.offsetHeight) < height * .55) continue;
    const score = cover === preferred ? -1 : Math.abs(top + height * .5 - innerHeight * .46);
    if (score < distance) {
      distance = score;
      best = cover;
    }
  }
  playClip(best);
}

for (const cover of covers) {
  const work = cover.closest('article');
  function select() { preferred = cover; chooseClip(); }
  function release() { if (preferred === cover) preferred = null; chooseClip(); }
  work.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') select(); });
  work.addEventListener('pointerleave', release);
  work.addEventListener('focusin', select);
  work.addEventListener('focusout', release);
}
previews.hidden = false;
previews.addEventListener('click', () => { enabled = !enabled; updatePreviews(); });
reduced.addEventListener('change', () => { enabled = !reduced.matches; updatePreviews(); });
window.addEventListener('scroll', chooseClip, { passive: true });
window.addEventListener('resize', chooseClip);
document.addEventListener('visibilitychange', chooseClip);
new MutationObserver(chooseClip).observe(viewer, {attributes: true, attributeFilter: ['open']});
updatePreviews();
