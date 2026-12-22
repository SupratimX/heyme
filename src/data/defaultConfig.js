export const DEFAULT_CONFIG = {
  appName: 'heyme',
  partnerNickname: 'my favorite person',
  lastMetTimestamp: '2025-07-11T15:30:00+05:30',
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || '',
  secretLetter: `My dearest,

If you tapped that counter five times, it means you found the quiet little corner I tucked inside this app just for you.

Every song in this deck reminds me of a version of us—late-night calls that turned into sunrise, the ridiculous jokes nobody else would ever get, and the way everything feels a little softer the second I hear your voice.

Keep this open whenever the distance feels loud. Put your headphones on, press play on the disc that feels right, and remember: the numbers on that clock only count the time since I last held you, never how close you are.

Always yours.`,
  moodCards: [
    { id: 'miss', label: 'missing you', promptHint: 'warm, reassuring, counting days until we meet' },
    { id: 'sleep', label: "can't sleep", promptHint: 'soft, calming, late-night lullaby tone' },
    { id: 'stress', label: 'overwhelmed', promptHint: 'grounding, gentle reminder to breathe' },
    { id: 'smile', label: 'need a smile', promptHint: 'playful, affectionate, lighthearted' },
    { id: 'proud', label: 'need a boost', promptHint: 'hyping her up, reminding her how capable she is' }
  ]
};

export const DEMO_TRACKS = [
  {
    id: 'demo-01',
    title: 'Afterglow Avenue',
    artist: 'Nocturne Letters',
    duration: '03:42',
    vibe: 'WARM INTRO',
    accent: '#D40D1E',
    accent2: '#3B070E',
    mood: 'miss',
    youtubeId: null
  },
  {
    id: 'demo-02',
    title: 'Velvet Static',
    artist: 'The Quiet Hours',
    duration: '04:08',
    vibe: 'SOFT DRIFT',
    accent: '#E36414',
    accent2: '#2B1105',
    mood: 'smile',
    youtubeId: null
  },
  {
    id: 'demo-03',
    title: 'Paper Planes at 2AM',
    artist: 'Milo & Juni',
    duration: '03:19',
    vibe: 'LATE NIGHT DRIVE',
    accent: '#3A86FF',
    accent2: '#0B1633',
    mood: 'sleep',
    youtubeId: null
  },
  {
    id: 'demo-04',
    title: 'Kid B',
    artist: 'Glass Horizon',
    duration: '03:54',
    vibe: 'FOCUS CUT',
    accent: '#F8F1E1',
    accent2: '#242220',
    mood: 'proud',
    youtubeId: null
  },
  {
    id: 'demo-05',
    title: 'Honey On Vinyl',
    artist: 'Sora Lane',
    duration: '02:58',
    vibe: 'GOLDEN HOUR',
    accent: '#FFB703',
    accent2: '#2E1E04',
    mood: 'smile',
    youtubeId: null
  },
  {
    id: 'demo-06',
    title: 'Hold The Rain',
    artist: 'Clairemont',
    duration: '04:21',
    vibe: 'DEEP BREATH',
    accent: '#2EC4B6',
    accent2: '#082421',
    mood: 'stress',
    youtubeId: null
  },
  {
    id: 'demo-07',
    title: 'Polaroid Heart',
    artist: 'Eastbound Tape',
    duration: '03:36',
    vibe: 'KEEPSAKE',
    accent: '#FF4D6D',
    accent2: '#2F0A14',
    mood: 'miss',
    youtubeId: null
  },
  {
    id: 'demo-08',
    title: 'Slow Signal',
    artist: 'Harbor Glow',
    duration: '04:12',
    vibe: 'MIDNIGHT CALM',
    accent: '#8338EC',
    accent2: '#1B0A33',
    mood: 'sleep',
    youtubeId: null
  },
  {
    id: 'demo-09',
    title: 'Chasing Streetlights',
    artist: 'Theo & Rue',
    duration: '03:27',
    vibe: 'HIGH ENERGY',
    accent: '#06D6A0',
    accent2: '#04261D',
    mood: 'proud',
    youtubeId: null
  },
  {
    id: 'demo-10',
    title: 'Unfinished Postcard',
    artist: 'Linen Skies',
    duration: '03:49',
    vibe: 'QUIET COMFORT',
    accent: '#C9ADA7',
    accent2: '#221C1B',
    mood: 'stress',
    youtubeId: null
  },
  {
    id: 'demo-11',
    title: 'Crimson Rooftop',
    artist: 'Marlow',
    duration: '03:58',
    vibe: 'CLOSING TIME',
    accent: '#E63946',
    accent2: '#26080B',
    mood: 'miss',
    youtubeId: null
  },
  {
    id: 'demo-12',
    title: 'Till Next Time',
    artist: 'heyme sessions',
    duration: '03:15',
    vibe: 'ENCORE',
    accent: '#A8DADC',
    accent2: '#102124',
    mood: 'sleep',
    youtubeId: null
  }
];

export const FALLBACK_NOTES = {
  miss: [
    'Distance is just bad logistics. You are still the very first person my brain reaches for when something good, weird, or quiet happens. Press play and let the gap shrink for a few minutes.',
    'If I could teleport one thing right now, it would be a terribly timed hug and the exact song playing in the next disc. Until then, keep my spot warm.'
  ],
  sleep: [
    'Nothing needs to be solved after midnight. Drop your shoulders, unclench your jaw, and let this track do the heavy lifting while your mind powers down.',
    'Count beats instead of worries. Tomorrow can wait patiently outside the door while you get some real rest tonight.'
  ],
  stress: [
    'You do not have to carry the whole week in one afternoon. Take one slow breath in, let it out longer than you think you need to, and tackle only the next tiny piece.',
    'Reminder: even your chaotic days are still way better than you give yourself credit for. Pause here for three minutes with headphones on.'
  ],
  smile: [
    'Official bulletin: you are unreasonably funny, deeply loved, and probably overdue for a dramatic main-character walk while listening to this song.',
    'Consider this your tiny pocket confetti cannon—no grand occasion required, just wanted to interrupt your scroll with a reminder that you are my favorite plot twist.'
  ],
  proud: [
    'Zoom out for a second and look at how much you have already handled that used to feel impossible. You keep showing up, and I am endlessly proud of the person you are becoming.',
    'You are not lucky—you are sharp, persistent, and genuinely magnetic. Turn this track up and act like you know it.'
  ]
};
