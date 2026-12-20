// Public preview metadata. Lesson material belongs in the protected classroom.
export const languageFields = {
  en: 'English', es: 'Español', fr: 'Français', ar: 'العربية', 'zh-CN': '简体中文',
};

// Approved introduction media can use { id, captions } with a protected
// orientation-media ID and an optional Academy caption-track path.
export const courses = {
  'unlimited-possibilities': {
    room: 'consciousness',
    title: 'Unlimited Possibilities',
    status: 'preview',
    description: 'Explore the choices inside a familiar situation. If you keep reaching the same conclusion, begin with a moment from your own day and examine how you arrived there.',
    outcomes: 'Separate an observation from the meaning you gave it. Keep a seven-day record of two observations a day.',
    sampleLesson: { id: 'the-first-observation', title: 'The first observation', href: '/academy#lesson' },
    languages: ['en'],
    classroom: '/academy/student#classroom',
  },
  'art-of-observation': {
    room: 'consciousness',
    title: 'The Art of Observation',
    status: 'coming-soon',
    description: 'Practice noticing the details you usually pass over. Begin with an ordinary interaction you remember differently each time you describe it.',
    outcomes: 'Describe what you saw, heard and felt. Compare a first impression with a second look.',
  },
  'construction-of-reality': {
    room: 'consciousness',
    title: 'Construction of Reality',
    status: 'coming-soon',
    description: 'Trace how an everyday experience takes shape. Begin with a recent decision and work backward through what you perceived.',
    outcomes: 'Follow the movement from state through perception to decision. Map one lived experience using the Lab framework.',
  },
  'pattern-of-choice': {
    room: 'consciousness',
    title: 'The Pattern of Choice',
    status: 'coming-soon',
    description: 'Study a decision that keeps repeating. Follow the moment just before you give your usual answer.',
    outcomes: 'Identify cues that precede a familiar choice. Test a different response and record what follows.',
  },
  meditation: {
    room: 'meditation',
    title: 'Meditation foundations',
    status: 'coming-soon',
    description: 'Establish a baseline and choose a repeatable daily practice.',
  },
  'working-with-si': {
    room: 'working-with-si',
    title: 'Working with SI foundations',
    status: 'coming-soon',
    description: 'Bring one real task, use SI to explore a step and record what happens.',
  },
};

export const rooms = {
  consciousness: {
    title: 'Consciousness',
    artwork: '/academy/room-0.webp',
    description: 'Explore how observation, perception and choice shape your everyday experience.',
    courses: ['unlimited-possibilities', 'art-of-observation', 'construction-of-reality', 'pattern-of-choice'],
  },
  meditation: {
    title: 'Meditation',
    artwork: '/academy/room-1.webp',
    description: 'Begin with a quiet pause and notice how your body feels.',
    courses: ['meditation'],
    resources: [
      { title: 'The Space Between', kind: 'Free guided audio · 2:47', href: 'https://www.youtube.com/watch?v=15NfYaqmAnM', description: 'Take a short moment to settle and observe.' },
      { title: 'Life in Motion — Unlimited Possibilities', kind: 'Free guided audio · 7:57', href: 'https://www.youtube.com/watch?v=O4q5FW2dORc', description: 'Give yourself space to pause and explore what is already in motion.' },
      { title: 'A Quiet Moment', kind: 'Free written practice', href: '/academy#meditation', description: 'Notice the sensations in your body as you take three easy breaths.' },
    ],
  },
  'working-with-si': {
    title: 'Working with SI',
    artwork: '/academy/room-2.webp',
    description: 'Explore how SI can help you use the resources you already have.',
    courses: ['working-with-si'],
    resources: [
      { title: 'Bring One Task', kind: 'Free practice', href: '/academy#si', description: 'Use a simple SI prompt to explore one idea and choose a step you can take today.' },
    ],
  },
  'mindful-mentor': {
    title: 'Mindful Mentor',
    kind: 'Separate free youth program',
    artwork: '/academy/room-3.webp',
    description: 'Private, age-appropriate guidance on noticing emotions, expressing needs and respecting boundaries.',
    resources: [
      { title: 'Mindful Mentor by Bhavé SI', kind: 'Free program introduction', href: '/academy/mindful-mentor' },
    ],
  },
};
