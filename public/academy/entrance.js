// Append AC-002 here after its approved asset is available through the media route.
const sequence = [
  { id: 'ac-000', title: 'Academy Welcome' },
  { id: 'ac-001', title: 'Academy Tour' },
];

export function setupEntrance() {
  const screen = document.querySelector('.entrance-screen');
  const video = document.querySelector('#entrance-video');
  const start = document.querySelector('.entrance-start');
  const play = document.querySelector('#entrance-play');
  const finish = document.querySelector('.entrance-finish');
  const enter = document.querySelector('#entrance-enter');
  const replay = document.querySelector('#entrance-replay');
  const status = document.querySelector('#entrance-status');
  const entrance = document.querySelector('#academy-view');
  let index = 0;

  function offerPlayback() {
    screen.dataset.state = 'ready';
    play.lastElementChild.textContent = 'Play ' + sequence[index].title;
    start.hidden = false;
    video.hidden = true;
    if (!entrance.hidden) play.focus({ preventScroll: true });
  }

  function playChapter(moveFocus = false) {
    const chapter = sequence[index];
    const source = '/api/academy-access?action=orientation-media&video=' + chapter.id;
    const requestedIndex = index;
    start.hidden = true;
    finish.hidden = true;
    video.hidden = false;
    screen.dataset.state = 'loading';
    video.setAttribute('aria-label', chapter.title);
    status.textContent = 'Loading ' + chapter.title + '…';
    if (video.getAttribute('src') !== source || video.error) video.src = source;
    if (moveFocus) video.focus({ preventScroll: true });
    video.play().catch(() => {
      if (requestedIndex !== index || entrance.hidden || video.error) return;
      status.textContent = chapter.title + ' is ready.';
      offerPlayback();
    });
  }

  play.addEventListener('click', () => playChapter(true));
  video.addEventListener('playing', () => {
    start.hidden = true;
    screen.dataset.state = 'playing';
    status.textContent = sequence[index].title;
  });
  video.addEventListener('error', () => {
    status.textContent = 'The video couldn’t load. Try playing it again.';
    offerPlayback();
  });
  video.addEventListener('ended', () => {
    if (entrance.hidden) return;
    if (index < sequence.length - 1) {
      index += 1;
      playChapter();
      return;
    }
    video.hidden = true;
    screen.dataset.state = 'complete';
    finish.hidden = false;
    status.textContent = 'Introduction complete.';
    enter.focus({ preventScroll: true });
  });
  replay.addEventListener('click', () => {
    index = 0;
    playChapter(true);
  });
  enter.addEventListener('click', () => {
    window.addEventListener('hashchange', () => {
      if (location.hash === '#courses') {
        requestAnimationFrame(() => document.querySelector('#courses-view h1').focus());
      }
    }, { once: true });
  });

  return { pause: () => video.pause() };
}
