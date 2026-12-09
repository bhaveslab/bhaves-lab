import { courses, languageFields, rooms } from './catalog-data.js';

const main = document.querySelector('main');
const courseId = main.dataset.course;
const roomId = courseId ? courses[courseId]?.room : new URLSearchParams(location.search).get('room');
const room = Object.hasOwn(rooms, roomId) ? rooms[roomId] : null;
const course = courseId ? courses[courseId] : null;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(href, label, className) {
  const anchor = element('a', label, className);
  anchor.href = href;
  return anchor;
}

function section(title, children) {
  const panel = element('section', null, 'catalog-panel');
  panel.append(element('h2', title), ...children);
  return panel;
}

function cover(title, meta, description, artwork) {
  const header = element('div', null, 'catalog-cover');
  const copy = element('div');
  copy.append(element('p', meta, 'catalog-label'), element('h1', title));
  if (description) copy.append(element('p', description));
  if (artwork) {
    const image = element('img');
    image.src = artwork;
    image.alt = '';
    image.addEventListener('error', () => image.remove(), { once: true });
    header.append(image);
  }
  header.append(copy);
  return header;
}

function introduction(asset) {
  const pending = element('p', 'Introduction video coming soon.', 'catalog-muted');
  const panel = section('Introduction', [pending]);
  if (!asset?.id) return panel;
  const video = element('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.setAttribute('controlsList', 'nodownload');
  if (asset.captions) {
    const track = element('track');
    Object.assign(track, { kind: 'captions', src: asset.captions, srclang: 'en', label: 'English' });
    video.append(track);
  }
  video.addEventListener('error', () => {
    video.remove();
    pending.hidden = false;
  }, { once: true });
  pending.hidden = true;
  panel.append(video);
  video.src = '/api/academy-access?action=orientation-media&video=' + encodeURIComponent(asset.id);
  return panel;
}

const status = course => course.status === 'preview' ? 'Free sample · Authorized preview classroom' : 'Content coming soon';

function grid(entries) {
  const list = element('ul', null, 'catalog-grid');
  for (const item of entries) {
    const li = element('li');
    const anchor = link(item.href, null, 'catalog-card');
    anchor.append(element('span', item.kind, 'catalog-label'), element('h3', item.title));
    if (item.description) anchor.append(element('p', item.description));
    li.append(anchor);
    list.append(li);
  }
  return list;
}

if (!room || (courseId && !course)) {
  main.replaceChildren(element('h1', 'Study room unavailable'), link('/academy#courses', '← All study rooms'));
} else if (course) {
  document.title = course.title + ' · Bhavé SI Academy';
  main.append(
    link('/academy/study-room?room=' + roomId, '← ' + room.title, 'catalog-back'),
    cover(course.title, status(course), course.description, course.artwork || room.artwork),
    introduction(course.introMedia),
    section('Scope and outcomes', [element('p', course.outcomes || 'Content coming soon.')]),
  );
  const lesson = course.sampleLesson;
  const outline = lesson ? element('ol') : element('p', 'Content coming soon.');
  if (lesson) {
    const item = element('li', lesson.title);
    item.id = lesson.id;
    outline.append(item);
  }
  main.append(
    section('Lesson outline', [outline]),
    section('Language availability', [element('p', course.languages?.map(code => languageFields[code]).join(', ') || 'To be announced.')]),
  );
  if (course.status === 'preview' && lesson && course.classroom) {
    main.append(section('Course access', [
      element('p', 'Public enrollment is closed. Authorized preview students can sign in at the student desk.'),
      link(lesson.href, 'Try the free first lesson →', 'catalog-button'),
      link(course.classroom, 'Open student desk →', 'catalog-button'),
    ]));
  }
} else {
  document.title = room.title + ' · Bhavé SI Academy';
  main.append(
    link('/academy#courses', '← All study rooms', 'catalog-back'),
    cover(room.title, room.kind || 'Study room', room.description, room.artwork),
    introduction(room.introMedia),
  );
  if (room.courses) {
    main.append(section('Course catalog', [grid(room.courses.map(id => ({
      ...courses[id], kind: status(courses[id]), href: '/academy/course-' + id,
    })))]));
  }
  if (room.resources) main.append(section('Explore this room', [grid(room.resources)]));
}
