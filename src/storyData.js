/**
 * ============================================================================
 * MC LUGINN: THEN TO NOW (MINIMAL, HUMBLE, SHOW-DON'T-TELL SCRIPT)
 * ============================================================================
 * Narration stays quiet and human; the story unfolds through what you play.
 * Spatial coordinates map 1:1 to Mc Luginn's expanded 5.20m x 5.20m bedroom.
 * ============================================================================
 */

export const GAME_META = {
  title: 'Mc Luginn',
  subtitle: 'Then to Now',
  kicker: 'A SHORT WALK',
  narratorName: 'Mc Luginn',
  narratorSubrole: '',
  portrait: './assets/portraits/mc_luginn.png',
  birthdayDateLabel: 'BIRTHDAY CAPSULE'
};

export const INTRO_DIALOGUE = [
  'Uy, birthday ko pala. Feel free to look around my room.',
  'Wearing the shades para maangas haha. Short lang to, just a quick walk through how everything started.'
];

export const STORYTELLER_CASUAL_LINES = [
  'Take your time lang, no rush.',
  'Check mo rin yung Scrapbook sa taas.'
];

export const TELESCOPE_LINES = [
  'Look through the telescope. Nilagay ko dito sa terrace so you can check out the moon, sobrang ganda talaga ni Luna.'
];

export const FINALE_THEME = {
  id: 'birthday_terrace',
  title: 'Then to Now',
  badge: 'STILL CURIOUS · STILL GRATEFUL',
  accent: '#d8a657',
  finaleSpeech: [
    'Thanks for walking through this with me.',
    'Before you go, check out my scrapbook too, nandito yung mga totoong pics.'
  ],
  birthdayWish:
    'Sobrang grateful lang sa lahat. Everything is not perfect, that’s why I’m grateful and blessed to be alive.'
};

export const CHAPTERS = [
  {
    id: 'past',
    stepNum: 1,
    shortLabel: 'Act I · First Love',
    actKicker: 'ACT I',
    actTitle: 'First Love',
    title: 'Act I: First Love',
    bannerKicker: 'ACT I · FIRST LOVE',
    bannerPrompt: 'Turn toward the basketball rim on the back wall.',
    interactLabel: 'Step Up',
    accent: '#d8a657',
    pos: { x: -0.35, z: 2.48 },
    jumpPos: { x: -0.25, y: 1.58, z: 1.05 },
    jumpYaw: Math.PI,
    jumpPitch: -0.08,
    storytellerPos: { x: -1.05, z: 1.45 },
    storytellerYaw: -0.65,
    camFramePos: { x: 0.15, y: 1.56, z: 0.55 },
    camFrameTarget: { x: -1.05, y: 1.38, z: 1.45 },
    introLines: [
      'Basketball talaga yung first love ko. Growing up, pangarap ko maging player. But priorities change, I still love it pa rin, sobra, though bihira na lang talaga kasi kulang sa time.',
      'Local idol ko si James Yap, every game inaabangan namin sa malabo naming TV, sa NBA si Giannis naman, still nasusubaybayan ko pa naman ngayon. Pag wala sa court, nasa arcade ako waiting for my friends to play co-op or versus sa fighting games and story games pero sa totoo lang nakikilaro lang ako madalas kasi walang pera.'
    ],
    midBridgeLines: [
      'Used to play street games too like jolen, teks, tagutaguan, tumbang preso. Nakakatuwa kasi may season bawat isa, nakakasawa rin pag paulit-ulit. Isa yun sa masasabi kong pinakamasayang part ng buhay ko.',
      'Mahilig din ako sa gadgets back then. Anything na makita ko sa tito, tita, or friends nila, hinihiram ko just to explore the features.',
      'I was good at math, so when I thought of a realistic dream job, engineering agad yung naisip ko. Then sobrang passion ko rin yung teaching, that’s why I’m so blessed na work ko rin siya ngayon.'
    ],
    afterLines: [
      'We really didn’t have much back then, pero honestly, never ko naman nafeel na may kulang.'
    ]
  },
  {
    id: 'turning',
    stepNum: 2,
    shortLabel: 'Act II · Quiet Hours',
    actKicker: 'ACT II',
    actTitle: 'The Quiet Hours',
    title: 'Act II: The Quiet Hours',
    bannerKicker: 'ACT II · THE QUIET HOURS',
    bannerPrompt: 'Sit by the study desk under the loft bed.',
    interactLabel: 'Sit Down',
    accent: '#7aa7c7',
    pos: { x: -2.02, z: -0.45 },
    jumpPos: { x: -0.55, y: 1.58, z: -0.45 },
    jumpYaw: Math.PI * 0.5,
    jumpPitch: -0.08,
    storytellerPos: { x: -0.85, z: -1.35 },
    storytellerYaw: 0.58,
    camFramePos: { x: 0.45, y: 1.56, z: -0.75 },
    camFrameTarget: { x: -0.85, y: 1.38, z: -1.35 },
    introLines: [
      'I was still studying when I took CPM (thanks to my friends na nagbigay ng materials sakin), then nung RMP and RME working na ko while reviewing.'
    ],
    afterLines: [
      'Worked din ako sa industry for almost 1 and a half years, tapos got to teach and advise college students.'
    ]
  },
  {
    id: 'present',
    stepNum: 3,
    shortLabel: 'Act III · Now',
    actKicker: 'ACT III',
    actTitle: 'Borrowed to Built',
    title: 'Act III: Borrowed to Built',
    bannerKicker: 'ACT III · BORROWED TO BUILT',
    bannerPrompt: 'Step up to your PC and take a shot of the room.',
    interactLabel: 'Inspect Rig',
    accent: '#78b896',
    pos: { x: 0.58, z: -1.96 },
    jumpPos: { x: 0.45, y: 1.58, z: -0.82 },
    jumpYaw: -0.18,
    jumpPitch: -0.10,
    storytellerPos: { x: 1.62, z: -0.95 },
    storytellerYaw: -0.95,
    camFramePos: { x: 0.25, y: 1.56, z: -0.40 },
    camFrameTarget: { x: 1.62, y: 1.38, z: -0.95 },
    introLines: [
      'Check out my PC setup over here.',
      'When people see all the phones, PC, cameras, laptops, drone, and other gadgets here, mukhang puro luho lang, but the young self inside me is so happy.'
    ],
    afterLines: [
      'Pero honestly, if my younger self who used to borrow gadgets could see all this now, for sure sobrang proud nya.'
    ]
  },
  {
    id: 'finale',
    stepNum: 4,
    shortLabel: 'Epilogue',
    actKicker: 'EPILOGUE',
    actTitle: 'Outside',
    title: 'Epilogue: Outside',
    bannerKicker: 'EPILOGUE · OUTSIDE',
    bannerPrompt: 'Step out your bedroom door onto the terrace.',
    interactLabel: 'Make a Wish',
    accent: '#d8a657',
    pos: { x: 1.40, z: 5.35 },
    jumpPos: { x: 1.40, y: 1.58, z: 3.75 },
    jumpYaw: Math.PI,
    jumpPitch: -0.14,
    storytellerPos: { x: 2.38, z: 5.15 },
    storytellerYaw: -2.35,
    camFramePos: { x: 1.25, y: 1.56, z: 4.15 },
    camFrameTarget: { x: 2.38, y: 1.38, z: 5.15 },
    introLines: [
      'The terrace door is open. Labas tayo saglit, blow the candles.'
    ]
  }
];

export const PAPER_CUTSCENES = {
  past: {
    id: 'act1a_paper',
    videoSrc: './assets/cutscenes/act1a_paper.mp4?v=4',
    fallbackTheme: 'court_arcade',
    badge: 'ACT I · PART 1A',
    title: 'The Court & The Arcade',
    introCaption: 'The court and the arcade.',
    photos: []
  },
  past_b: {
    id: 'act1b_paper',
    videoSrc: './assets/cutscenes/act1b_paper.mp4?v=4',
    fallbackTheme: 'court_arcade',
    badge: 'ACT I · PART 1B',
    title: 'Borrowed Phones & Big Dreams',
    introCaption: 'Borrowed gadgets and early math.',
    photos: []
  },
  turning: {
    id: 'act2_paper',
    videoSrc: './assets/cutscenes/act2_paper.mp4?v=4',
    fallbackTheme: 'rain_lamp',
    badge: 'ACT II · MEMORY REEL',
    title: 'Day Shift, Night Lamp',
    introCaption: 'Work by day, review at night.',
    photos: []
  },
  present: {
    id: 'act3_paper',
    videoSrc: './assets/cutscenes/act3_paper.mp4?v=4',
    fallbackTheme: 'benguet_road',
    badge: 'ACT III · CUTSCENE',
    title: 'Built From Scratch',
    introCaption: 'The desk setup today.',
    photos: []
  }
};
