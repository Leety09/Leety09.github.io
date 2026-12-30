// Two little librarians. Coordinates are integer pixels on a 120 × 44 stage.
// Each character faces +x in its own frame, including its articulated arms.
(() => {
  const button = document.querySelector('#handoff');
  const canvas = button.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const control = document.querySelector('.previews');
  const dialog = document.querySelector('#viewer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const common = {
    K: '#1b2943', N: '#384d6a', S: '#8099bb', M: '#b4c9e2', L: '#dceafa',
    W: '#ffffff', V: '#122039', P: '#ff8f9d', Y: '#ffcb54', F: '#fff6c6'
  };
  const blue = { ...common, D: '#224caa', A: '#397bf1', B: '#77b7ff', E: '#66edff' };
  const mango = { ...common, D: '#bf5030', A: '#f58442', B: '#ffbe68', E: '#ffdc74' };

  // Sprite rows use the same keys for both colourways.
  const body = [
    '....KKKKKKKK....',
    '..KKNNSSSSNNKK..',
    '.KLLKKKKKKKKWLK.',
    'KMLWWWWWWWWWWWMK',
    'KSLWWWKAAAKWWWLK',
    'KSMWWWKBBBKWWWLK',
    '.KMLLWWWWWWWLLK.',
    '.KSMMLLLLLLMMSK.',
    '..KKDDDAAAADKK..',
    '...KNNNNNNNNK...',
    '....KKKKKKKK....'
  ];
  const helmet = [
    '......KKKKKKKKKKKKKKK....',
    '....KKWWWWWWWWWWWWWWWKK..',
    '...KLWWWWWWWWWWWWWWWWWWK.',
    '..KLWWWWWWWWWWWWWWWWWWWLK',
    '..KMWLLLKKKKKKKKKKKKKKKLK',
    '..KMLLKKNNNNNNNNNNNNNNNKK',
    '..KSLLKNNVVVVVVVVVVVVVVVK',
    '..KSLLKNVVVVVVVVVVVVVVVVK',
    '..KSLLKVVVVVVVVVVVVVVVVVK',
    '..KSLLKVVVVVVVVVVVVVVVVVK',
    '..KSMLKVVVVVVVVVVVVVVVVVK',
    '..KSMLKVVVVVVVVVVVVVVVVVK',
    '..KSMMLKVVVVVVVVVVVVVVVK.',
    '...KSMLLKKKKKKKKKKKKKKKLK',
    '...KSSMLLLLLLLLLLLLLLLMK.',
    '....KKSSMMMMMMMMMMMMMKK..',
    '......KKKKKKKKKKKKKKK....'
  ];
  const ear = ['.KKKK.','KBBBAK','KBWAAK','KBAADK','KAAADK','KDDDDK','.KKKK.'];
  const boot = ['..KKKK..','.KLLWWK.','KLWWWWLK','KMMAAAAK','KNNNNNNK','.KKKKKK.'];
  const fist = ['.KKKK.','KMLWWK','KSKWLK','KSKWLK','.KMLK.','..KK..'];
  const palm = [
    '.....K.....','...KKWKK...','..KWKWKWK..','.KKWKWKWK..','KWKWKWKWK..',
    'KWKWKWKWKK.','KMLWWWWWKWK','.KWWWWWWKLK','.KMLWWWLLK.','..KMLLLKK..','...KKKK....'
  ];
  const grip = ['..KKKK.','.KWWLLK','KLLKKK.','KWMWWWK','KMLKKK.','.KMLLLK','..KKKK.'];
  const reach = ['...KKK..','..KWWWK.','.KLKKKKK','KMWWWWWK','KMLKKKK.','.KLLWWK.','..KKKK..'];
  const ready = ['....KK..','...KWWK.','..KLLK..','.KLWWKKK','KMLWWLLK','.KMMLKK.','..KKK...'];
  const book = [
    '..KKKKKKKKKKKKK','.KBBBAAAAAAAABK','KDAKABBBBBBBAAK','KAAKAAAAAAAAAAK',
    'KAAKAAAAWAAAAAK','KDAKAAAAFAAAWAK','KDAKAAAWFWAAAAK','KDAKAWFFYFFWAAK',
    'KDAKAAAWFWAAAAK','KDAKAAAAFAAAADK','KDAKAWAAWAAAADK','KDAKAAAAAAAADDK',
    'KDDDDDDDDDDDDDK','KDKKKKKKKKKKKKK','KMLWWWWWWWWWWLK','.KMMMMYYYMMMMMK',
    '..KKKKYYYKKKKKK','......Y.Y......'
  ];
  const heart = ['.PP.PP.','PPPPPPP','PWPPPPP','PPPPPPP','.PPPPP.','..PPP..','...P...'];
  const round = Math.round;
  const mix = (a, b, t) => round(a + (b - a) * t);
  function ease(t, start, end) {
    const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return x * x * (3 - 2 * x);
  }
  function box(x, y, w, h, colour) {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  }
  function sprite(rows, x, y, palette) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const colour = palette[row[i]];
        if (colour) box(x + i, y + j, 1, 1, colour);
      }
    });
  }
  function glint(x, y, size) {
    box(x, y - size, 1, 2 * size + 1, '#f4a52c');
    box(x - size, y, 2 * size + 1, 1, '#f4a52c');
    box(x, y, 1, 1, '#ffe397');
  }

  // Pixel-stepped links share an elbow. Draw both outlines before the shells.
  function arm(palette, shoulder, elbow, wrist) {
    const link = ([x, y], [endX, endY], radius, colour) => {
      const count = Math.max(1, Math.abs(endX - x), Math.abs(endY - y));
      for (let n = 0; n <= count; n++) {
        box(mix(x, endX, n / count) - radius, mix(y, endY, n / count) - radius,
          radius * 2 + 1, radius * 2 + 1, colour);
      }
    };
    link(shoulder, elbow, 2, palette.K);
    link(elbow, wrist, 2, palette.K);
    link(shoulder, elbow, 1, palette.S);
    link(elbow, wrist, 1, palette.L);
    box(elbow[0] - 1, elbow[1] - 1, 3, 3, palette.N);
    box(elbow[0], elbow[1], 1, 1, palette.B);
  }

  function head(p, y, lookX, lookY, happy, blink) {
    if (p === blue) {
      box(-5, y - 4, 2, 5, p.K);
      sprite(['.KKK.','KBWAK','KBAAK','KADDK','.KKK.'], -7, y - 7, p);
    } else {
      const fin = ['.KK...','.KAK..','KWBK..','KWBADK','KABAAK','KKKKKK'];
      sprite(fin, -10, y - 4, p);
      sprite(fin, 5, y - 4, p);
    }
    sprite(helmet, -13, y, p);
    sprite(ear, -14, y + 6, p);
    box(-5, y + 2, 3, 1, p.B);
    box(-5, y + 11, 2, 1, p.P);
    box(8, y + 11, 2, 1, p.P);
    for (const x of [-3, 5]) {
      if (happy) {
        sprite(['.EE.','E..E'], x - 1, y + 8, p);
      } else if (blink) {
        box(x, y + 10, 3, 1, p.E);
      } else {
        box(x + lookX, y + 7 + lookY, 2, 4, p.E);
        box(x + lookX, y + 7 + lookY, 1, 1, p.W);
      }
    }
    if (happy) sprite(['E.E','.E.'], 1, y + 10, p);
  }

  let pointer = null;
  let hoverSide = 0;
  let greetedAt = 0;
  let tapTimer = 0;
  let time = 0;
  let owner = 1;
  let progress = 0;
  let wait = 500;
  let manual = false;
  let queued = false;
  let visible = false;
  let timer = 0;
  let previous = 0;
  const autoplay = () => control.getAttribute('aria-pressed') === 'true' && !reduced.matches;

  function robot(side, approach, close, bookX, bookY) {
    const p = side === 1 ? blue : mango;
    const x = 60 - side * mix(35, 25, approach);
    const step = Math.floor(approach * 6);
    const lift = step % 2;
    const waving = hoverSide === side && !reduced.matches;
    const wave = waving ? ease(time - greetedAt, 0, 220) : 0;
    const bob = lift || waving || (time / 530 + side * .28) % 2 > 1 ? 1 : 0;
    const eyeX = pointer ? Math.sign(round((pointer.x - x) / 9)) * side : 1;
    const eyeY = pointer ? Math.sign(round((pointer.y - 17) / 11)) : (close > .8 ? 1 : 0);
    const happy = waving && (time - greetedAt) % 2500 < 900;
    const blink = (time + (side === 1 ? 1300 : 370)) % 3230 < 125;
    const handX = mix(13, (bookX - x) * side - 7, close);
    const handY = mix(33 - bob, bookY + 11, close);
    const outerX = mix(-10, -18 + round(Math.sin((time - greetedAt) * .016) * 2), wave);
    const outerY = mix(34 - bob, 21, wave);

    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(side, 1);
    box(-12, 41, 24, 2, '#819acc32');
    box(-8, 42, 16, 1, '#6584b23d');
    for (const foot of [-1, 1]) {
      const stride = lift && (step === 1 || step === 5 ? foot === 1 : foot === -1);
      box(foot * 4 - 2, 33 - bob, 5, 6, p.K);
      box(foot * 4 - 1, 34 - bob, 3, 3, p.S);
      sprite(boot, foot * 5 - 4 + (stride ? 1 : 0), 36 - (stride ? 2 : 0), p);
    }
    arm(p, [6, 27 - bob], [10, handY + 1], [handX - 2, handY]);
    arm(p, [-6, 27 - bob], [mix(-10, -14, wave), mix(31, 29, wave) - bob], [outerX, outerY]);
    sprite(body, -8, 25 - bob, p);
    box(-4, 23 - bob, 9, 3, p.N);
    box(-3, 24 - bob, 7, 1, p.A);
    head(p, 8 - bob, eyeX, eyeY, happy, blink);
    if (wave > .38) {
      sprite(palm, outerX - 5, outerY - 10, p);
      sprite(heart, -23, 4 - round(Math.sin((time - greetedAt) / 260) * 2), p);
    } else {
      sprite(fist, outerX - 3, outerY - 2, p);
    }
    ctx.restore();
    return () => {
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(side, 1);
      const fingers = close > .86 ? grip : close > .4 ? reach : ready;
      sprite(fingers, handX - 4, handY - 3, p);
      ctx.restore();
    };
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const approach = ease(progress, 0, .4) - ease(progress, .62, 1);
    const x = 60 + owner * 16 * (ease(progress, .06, .4) + ease(progress, .62, .94) - 1);
    const y = 19 - round(6 * approach);
    const give = robot(owner, approach, 1 - ease(progress, .56, .71), x, y);
    const receive = robot(-owner, approach, ease(progress, .29, .47), x, y);
    // The fingers overlap the cover. The giver lets go only after the catch.
    sprite(book, x - 7, y, blue);
    give();
    receive();
    if ((progress > .43 && progress < .64) || pointer && !hoverSide) {
      glint(x - 4, y - 6, 2);
      glint(x + 4, y - 3, 1);
    }
  }

  // Only step the pixel animation while visible. Pause includes idle blinks.
  function tick() {
    const now = performance.now();
    const dt = previous ? Math.min(100, now - previous) : 0;
    previous = now;
    time += dt;
    if (manual || autoplay()) {
      if (wait > 0) wait -= dt;
      else progress = Math.min(1, progress + dt / 2120);
      if (progress === 1) {
        owner *= -1;
        progress = 0;
        manual = queued;
        queued = false;
        wait = manual ? 130 : 4800;
      }
    }
    draw();
    if (manual || autoplay() || hoverSide) timer = setTimeout(tick, 60);
  }
  function refresh() {
    clearTimeout(timer);
    previous = 0;
    if (visible && !document.hidden && !dialog.open) tick();
  }
  function greet(event) {
    if (reduced.matches) return;
    clearTimeout(tapTimer);
    const bounds = canvas.getBoundingClientRect();
    pointer = {
      x: (event.clientX - bounds.left) / bounds.width * canvas.width,
      y: (event.clientY - bounds.top) / bounds.height * canvas.height
    };
    const side = pointer.x < 49 ? 1 : pointer.x > 71 ? -1 : 0;
    if (side !== hoverSide) {
      hoverSide = side;
      greetedAt = time;
      refresh();
    } else if (!autoplay() && !manual) draw();
  }
  function leave() {
    hoverSide = 0;
    pointer = null;
    refresh();
  }
  button.addEventListener('pointerenter', greet);
  button.addEventListener('pointermove', greet);
  button.addEventListener('pointerleave', event => {
    if (event.pointerType === 'touch') tapTimer = setTimeout(leave, 1200);
    else leave();
  });
  button.addEventListener('click', () => {
    if (reduced.matches) {
      owner *= -1;
      progress = 0;
    } else if (manual || (autoplay() && progress > 0)) {
      queued = true;
    } else {
      manual = true;
      wait = 0;
    }
    refresh();
  });
  function preferenceChanged() {
    manual = queued = false;
    clearTimeout(tapTimer);
    leave();
  }
  new MutationObserver(preferenceChanged).observe(control, {attributes: true, attributeFilter: ['aria-pressed']});
  new MutationObserver(refresh).observe(dialog, {attributes: true, attributeFilter: ['open']});
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', preferenceChanged);
  draw();
  button.hidden = false;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(button);
})();
