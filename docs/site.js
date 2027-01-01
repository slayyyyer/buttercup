// She acts out what your agent is doing, and wears what you pick, all over the page.
(function site() {
  'use strict';

  const page = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const VERSION = '?v=wardrobe24';

  // What her pill and her bubble say in the app, and what she does meanwhile.
  const MOODS = {
    idle: { pose: 'idle', state: 'idle', pill: 'Idle', alt: 'Buttercup holds up her brush and a heart-shaped palette.' },
    thinking: { pose: 'thinking', state: 'thinking', pill: 'Thinking', says: ['claude', 'thinking about your prompt'], alt: 'Buttercup thinks too, with a finger to her chin.' },
    reading: { pose: 'reading', state: 'working', pill: 'Working · reading', says: ['claude', 'using Read'], alt: 'Buttercup reads in her sketchbook.' },
    writing: { pose: 'typingLeft', state: 'working', pill: 'Working · editing', says: ['claude', 'using Edit'], alt: 'Buttercup paints at her easel.' },
    asking: { pose: 'tapping', state: 'needs-you', pill: 'Needs you · permission', says: ['claude', 'Claude needs permission to use Bash'], alt: 'Buttercup looks straight at you and taps on the glass.' },
    stuck: { pose: 'flustered', state: 'error', pill: 'Error', says: ['claude', 'Bash failed'], alt: 'Buttercup is flustered, with her hands on her cheeks and a rain cloud over her head.' },
    done: { pose: 'happy', state: 'done', pill: 'Finished', says: ['claude', 'turn finished'], alt: 'Buttercup beams and holds up a finished painting.' },
    quiet: { pose: 'tea', state: 'idle', pill: 'Idle', alt: 'Buttercup has a cup of tea.' },
    hello: { pose: 'happy', state: 'idle', pill: 'Happy', says: ['you', 'That tickles!'], alt: 'Buttercup laughs.' },
  };

  const outfit = () => page.dataset.outfit;
  const picture = (pose) => `poses/${outfit()}/${pose}.webp${VERSION}`;
  const ready = (src) => {
    const image = new Image();
    image.src = src;
    return image.decode().catch(() => {});
  };

  // ------------------------------------------------------------ her on the hill
  const stage = $('stage');
  const her = $('her');
  const dab = Object.assign(new Image(880, 1100), { className: 'dab', alt: '' });
  let asked = 0;

  async function show(mood) {
    const { pose, state, pill, says, alt } = MOODS[mood];
    const turn = (asked += 1);
    const wanted = [pose, ...(mood === 'writing' ? ['typingRight'] : [])];
    await Promise.all(wanted.map((one) => ready(picture(one))));
    if (turn !== asked) return;
    her.dataset.pose = pose;
    her.src = picture(pose);
    her.alt = alt;
    dab.remove();
    if (mood === 'writing') {
      dab.dataset.pose = 'typingRight';
      dab.src = picture('typingRight');
      her.after(dab);
    }
    stage.dataset.mood = mood;
    $('pill').dataset.state = state;
    $('pill').querySelector('span').textContent = pill;
    $('bubble').hidden = !says;
    if (says) {
      $('bubble').querySelector('b').textContent = says[0];
      $('bubble').querySelector('span').textContent = says[1];
    }
    for (const chip of all('[data-mood].chip')) chip.setAttribute('aria-pressed', String(chip.dataset.mood === mood));
  }

  // One turn by itself, the first time she is in view, and never again after you
  // choose something.
  const TURN = [['thinking', 2600], ['reading', 2600], ['writing', 4200], ['asking', 3200], ['writing', 3000], ['done', 3400], ['quiet', 0]];
  let played = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let next = null;
  let calm = null;
  function stop() {
    played = true;
    clearTimeout(next);
    clearTimeout(calm);
  }
  function play(step) {
    const [mood, ms] = TURN[step];
    show(mood);
    if (ms) next = setTimeout(play, ms, step + 1);
  }
  new IntersectionObserver(([{ isIntersecting }]) => {
    if (played || !isIntersecting) return;
    played = true;
    next = setTimeout(play, 3000, 0);
  }, { threshold: 0.6 }).observe(stage);

  $('moods').hidden = false;
  $('poke').hidden = false;
  $('still').hidden = false;
  $('moods').addEventListener('click', ({ target }) => {
    const mood = target.closest('[data-mood]')?.dataset.mood;
    if (!mood) return;
    stop();
    show(mood);
    $('told').textContent = MOODS[mood].alt;
  });
  $('poke').addEventListener('click', () => {
    const before = stage.dataset.mood === 'hello' ? 'idle' : stage.dataset.mood;
    stop();
    show('hello');
    $('told').textContent = 'That tickles!';
    calm = setTimeout(show, 1700, before);
  });
  $('still').addEventListener('click', ({ currentTarget }) => {
    const still = page.toggleAttribute('data-still');
    currentTarget.textContent = still ? 'Move again' : 'Hold still';
    if (still) stop();
  });

  // --------------------------------------------------------- what she paints in
  const choose = (kind, chosen) => {
    page.dataset[kind] = chosen.dataset[kind];
    for (const button of all(`button[data-${kind}]`)) button.setAttribute('aria-pressed', String(button === chosen));
  };
  $('wardrobe-intro').textContent = 'Pick something, and she’ll wear it all over this page.';
  for (const button of all('button[data-outfit]')) {
    button.disabled = false;
    button.addEventListener('click', () => {
      choose('outfit', button);
      for (const image of all('img[data-pose]')) image.src = picture(image.dataset.pose);
    });
  }
  for (const button of all('button[data-theme]')) {
    button.disabled = false;
    button.addEventListener('click', () => {
      choose('theme', button);
      $('brush').src = `art/brush-${page.dataset.theme}.webp${VERSION}`;
      $('color-name').textContent = button.getAttribute('aria-label');
    });
  }

  // ------------------------------------------------ the download for your system
  const system = navigator.userAgentData?.platform || navigator.platform || '';
  const download = $('download');
  if (/mac/i.test(system) && !navigator.maxTouchPoints) {
    download.href = '#macos';
    download.textContent = 'Get her for macOS';
    $('other-systems').textContent = 'Also for Windows and Linux';
  } else if (/linux/i.test(system) && !/android/i.test(navigator.userAgent)) {
    download.href = document.querySelector('#linux .button').href;
    download.textContent = 'Download for Linux';
    $('other-systems').textContent = 'Also for Windows and macOS';
  }
}());
