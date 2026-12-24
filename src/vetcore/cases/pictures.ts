/**
 * A drawing for every clinical sign and lesion of the case report, on a 120 x 90 canvas. They are
 * our own drawings, not photos: they show where to look and what to look for. A finding the vet
 * types in has none.
 */
export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  w?: number;
  o?: number;
  dash?: string;
  /** SVG transform. */
  t?: string;
}
type Pic = Shape[];
const f = (d: string, fill: string, o?: number): Shape => ({d, fill, o});
const l = (d: string, stroke: string, w = 2, o?: number): Shape => ({d, stroke, w, o});
const oval = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const at = (t: string, p: Pic): Pic => p.map(s => ({...s, t: s.t ? `${t} ${s.t}` : t}));
const n1 = (v: number) => Math.round(v * 10) / 10;
/** Spots spread evenly over an oval, always the same ones. */
const spots = (n: number, x: number, y: number, rx: number, ry: number, r: number, turn = 0) =>
  Array.from({length: n}, (_, i) => {
    const a = i * 2.4 + turn;
    const q = Math.sqrt((i + 0.5) / n);
    const s = n1(r * (0.7 + ((i * 7) % 5) * 0.15));
    return oval(n1(x + Math.cos(a) * rx * q), n1(y + Math.sin(a) * ry * q), s);
  }).join('');

const FEATHER = '#FFF9EE';
const WING = '#E8DAC0';
const RED = '#D5372B';
const DARK = '#8E1B1B';
const BEAK = '#E8A33A';
const LEG = '#E0A83F';
const SKIN = '#F3C6A5';
const EYE = '#2A2320';
const BLUE = '#3E7CB8';
const GREY = '#7C8894';
const SHELL = '#C98B5B';
const PUS = '#F0D67A';
const MEAT = '#C4574F';
const LIVER = '#8C3B2C';
const GUT = '#E3A08F';
const BONE = '#F2E8D5';

/* ── Birds ── */
interface Hen {
  legs?: 'up' | 'sit' | 'none' | 'lame' | 'split';
  neck?: string;
  /** Drawn in place of the neck and head. */
  bust?: Pic;
  shut?: boolean;
  comb?: string;
  wing?: 'droop';
  open?: boolean;
}
const FOOT = 'l-6 3m6 -3l7 3m-7 -3l1 4';
const hen = ({legs, neck, bust, shut, comb = RED, wing, open}: Hen = {}): Pic => [
  ...(legs === 'none' || legs === 'sit'
    ? []
    : legs === 'up'
      ? [l('M46 62L40 80l-5 -4m5 4l1 6M60 62L64 80l6 -3m-6 3l-2 6', LEG, 2.6)]
      : legs === 'lame'
        ? [l(`M46 62V80${FOOT}`, LEG, 2.6), l('M60 62L68 68L62 74l5 2m-5 -2l1 5', LEG, 2.6)]
        : legs === 'split'
          ? [l('M62 64L88 76l8 -3m-8 3l7 4M44 64L18 78l-8 -3m8 3l-6 5', LEG, 2.8)]
          : [l(`M46 62V80${FOOT}M60 62V80${FOOT}`, LEG, 2.6)]),
  f('M10 22C20 22 27 32 36 35C48 38 56 36 66 32C78 30 86 38 84 50C81 64 68 70 53 70C35 70 23 60 21 45C20 36 16 29 10 22Z', FEATHER),
  ...(bust ?? at(neck ?? '', [
    f('M60 48C60 32 66 13 78 13C87 13 91 20 90 28C89 38 88 44 84 54Z', FEATHER),
    f('M71 15C69 8 74 6 76 10C77 4 82 4 83 10C86 6 90 9 87 16C82 13 76 13 71 15Z', comb),
    ...(open ? [f('M88 22L99 18L90 27ZM89 27L97 33L87 31Z', BEAK)] : [f('M89 21L100 26L89 30Z', BEAK)]),
    f('M85 31C83 37 86 42 89 41C92 39 91 34 89 31Z', comb),
    shut ? l('M79 23q3 2.5 6 0', EYE, 1.6) : f(oval(82, 22, 2), EYE),
  ])),
  wing === 'droop' ? f('M36 42C48 38 62 42 66 50C60 64 46 78 38 82C34 70 32 54 36 42Z', WING) : f('M34 44C46 38 62 42 68 49C62 60 48 62 38 55C35 51 33 48 34 44Z', WING),
];
const NECK = 'M22 92C24 74 30 62 34 50C36 30 50 20 66 21C82 22 91 33 90 46C89 58 80 65 70 67C68 76 70 84 73 92Z';
interface Head {
  comb?: string;
  open?: boolean;
  eye?: 'shut' | 'sunk' | 'none';
  wattle?: number;
}
const head = ({comb = RED, open, eye, wattle = 1}: Head = {}): Pic => [
  f(NECK, FEATHER),
  f('M38 34C28 22 35 13 43 21C43 7 54 5 57 15C62 4 73 6 72 17C80 12 87 20 80 29C66 21 52 23 38 34Z', comb),
  ...(open ? [f('M86 35C97 33 106 34 111 38L88 48Z', BEAK), f('M87 50L107 63C99 67 89 64 82 58Z', BEAK), f('M87 49L98 55L86 56Z', '#B5443C')] : [f('M87 37C98 38 108 45 111 51L87 50Z', BEAK), f('M87 50L109 52C103 59 92 60 84 58Z', '#CF8A28')]),
  ...at(`translate(${n1(78 - 78 * wattle)} ${n1(58 - 58 * wattle)}) scale(${wattle})`, [f('M74 60C69 72 72 83 79 83C86 83 88 71 84 58Z', comb)]),
  f(oval(52, 52, 5, 6), '#F6E3DC'),
  ...(eye === 'none' ? [] : eye === 'shut' ? [f(oval(67, 40, 7, 6), '#F3DDCB'), l('M60 40q7 5 14 0', EYE, 2)] : eye === 'sunk' ? [f(oval(67, 40, 9, 8), '#C9B49C'), f(oval(67, 41, 4, 3), EYE)] : [f(oval(67, 40, 6), '#E8892B'), f(oval(68, 40, 3), EYE)]),
];
/** The bird from behind, for the vent. */
const rear = (extra: Pic): Pic => [
  f('M28 44C10 26 14 8 30 14C34 2 48 0 56 10C62 0 78 0 84 12C100 6 108 24 92 44Z', WING),
  l('M36 38L28 18M48 34L46 10M60 34V8M72 34L76 10M84 38L93 18', '#CDB994', 1.6),
  f(oval(60, 56, 36, 30), FEATHER),
  f(oval(60, 54, 13, 10), SKIN),
  ...extra,
];
const up = (x: number, y: number, c: string): Shape => l(`M${x} ${y + 20}V${y}m-6 7l6 -7l6 7`, c, 3.5);
const down = (x: number, y: number, c: string): Shape => l(`M${x} ${y}V${y + 20}m-6 -7l6 7l6 -7`, c, 3.5);
const drop = (x: number, y: number, s = 1) => `M${x} ${y}c${-3 * s} ${5 * s} ${-5 * s} ${7 * s} ${-5 * s} ${10 * s}a${5 * s} ${5 * s} 0 0 0 ${10 * s} 0c0 ${-3 * s} ${-2 * s} ${-5 * s} ${-5 * s} ${-10 * s}Z`;

/* ── Eggs and droppings ── */
const EGG = 'M60 10C76 10 88 36 88 53C88 70 76 81 60 81C44 81 32 70 32 53C32 36 44 10 60 10Z';
const egg = (c = SHELL): Pic => [f(EGG, c), f('M48 24C42 32 39 42 40 50C44 40 48 32 54 24Z', '#FFFFFF', 0.35)];
const small = (x: number, y: number, s: number, c = SHELL) => at(`translate(${x} ${y}) scale(${s})`, egg(c));
const LITTER = f('M0 66C30 60 90 60 120 66V90H0Z', '#D9BE92');
const CHIPS = l('M8 74l7 2M24 83l8 -2M44 77l6 3M66 84l8 -1M86 75l7 2M100 84l8 -3M14 68l6 -1M104 71l6 2', '#B89560', 1.6);
const heap = (c: string, cap = '#F7F3EA'): Pic => [f('M24 68C24 58 36 58 38 50C40 40 52 42 56 34C62 26 74 32 74 42C84 42 86 52 82 56C94 56 100 66 94 72C76 80 36 80 24 68Z', c), f('M56 34C62 26 74 32 74 42C70 48 62 44 56 46C52 42 52 38 56 34Z', cap)];
const puddle = (c: string, o?: number) => f('M14 68C16 56 40 54 58 56C82 52 108 58 108 69C106 80 78 82 58 80C36 83 14 80 14 68Z', c, o);
const ground = (p: Pic): Pic => [LITTER, CHIPS, ...p];
const dung = (p: Pic): Pic => ground(at('translate(0 2)', p));

/* ── Legs ── */
const shank = (knee: string | null, joint = 7, foot: Pic = []): Pic => [
  f('M44 0C42 16 48 26 54 32L66 32C70 22 72 10 70 0Z', FEATHER),
  f('M55 30L53 72H64L66 30Z', LEG),
  l('M56 42h8M56 48h8M56 54h7M56 60h7M55 66h8', '#C08A2B', 1.2),
  f('M52 70L22 78C18 82 24 84 28 83L56 79L60 88L66 79L98 82C104 82 102 77 96 76L66 69Z', LEG),
  f(oval(60, 32, joint, joint), knee ?? LEG),
  ...foot,
];

/* ── Organs ── */
const TRAY = f('M0 0H120V90H0Z', '#C9D6DC');
const cut = (p: Pic): Pic => [TRAY, ...p];
const pipe = (c = '#F1C4B4'): Pic => [f('M6 28H114V62H6Z', '#E9D9C6'), l('M12 28V62M22 28V62M32 28V62M42 28V62M52 28V62M62 28V62M72 28V62M82 28V62M92 28V62M102 28V62', '#D4BEA4', 3), f('M6 34H114V56H6Z', c)];
const lungs = (c: string): Pic => [f('M56 10C38 8 22 24 20 48C19 66 30 80 44 78C54 76 57 62 57 48Z', c), f('M64 10C82 8 98 24 100 48C101 66 90 80 76 78C66 76 63 62 63 48Z', c), l('M24 40l28 -6M22 52l32 -5M24 64l30 -5M96 40l-28 -6M98 52l-32 -5M96 64l-30 -5', '#FFFFFF', 2, 0.35), l('M60 2V52', '#EFE3D2', 6)];
const LIV = 'M58 12C42 4 16 14 14 38C12 60 30 82 46 78C56 74 58 56 60 44C62 60 68 82 82 80C100 78 110 54 106 34C102 12 74 6 58 12Z';
const liver = (c = LIVER, s = 1): Pic => at(`translate(${n1(60 - 60 * s)} ${n1(45 - 45 * s)}) scale(${s})`, [f(LIV, c), l('M59 14C61 26 61 36 60 46', '#5C2118', 1.6, 0.6), f(oval(66, 54, 4, 9), '#4F7A3C')]);
const kidneys = (c: string, s = 1): Pic => [
  l('M60 4V86', '#EFE3D2', 9),
  ...[1, -1].flatMap(m => at(`translate(60 45) scale(${m * s} ${s})`, [f('M10 -36C24 -42 34 -30 28 -18C24 -12 14 -12 10 -16ZM10 -12C22 -14 28 -4 24 6C20 12 12 12 9 8ZM9 12C24 8 38 18 34 32C28 42 12 38 9 28Z', c)])),
];
const URETER = 'M54 14C50 34 52 56 52 84M66 14C70 34 68 56 68 84';
const HEART = 'M60 82C38 68 28 48 32 32C36 18 52 16 60 24C68 16 84 18 88 32C92 48 82 68 60 82Z';
const heart = (): Pic => [l('M52 22V4M68 22V4', '#B9473E', 8), f(HEART, '#B23A34'), f('M34 30C44 22 76 22 86 30C82 38 38 38 34 30Z', '#F0D9A0'), l('M60 38C56 52 58 66 60 76', '#7D211F', 1.8)];
const yolk = (x: number, y: number, r: number, c = '#F2A92E'): Pic => [f(oval(x, y, r), c), l(`M${x - r * 0.6} ${y - r * 0.3}q${r * 0.6} ${-r * 0.5} ${r * 1.2} 0`, '#C2571F', 1, 0.7)];
const ovary = (c?: string): Pic => [...yolk(38, 36, 17, c), ...yolk(72, 30, 14, c), ...yolk(60, 60, 18, c), ...yolk(92, 50, 11, c), ...yolk(30, 64, 9, c), f(spots(14, 80, 70, 14, 8, 2.6), c ?? '#F6C765')];
const TUBE = 'M14 16C40 8 60 14 56 28C52 40 18 32 18 48C18 64 60 48 66 60C70 72 40 70 42 80';
const oviduct = (c: string, w: number, a = TUBE): Pic => [l(a, '#B96A5E', w + 3), l(a, c, w)];
const LOOP = 'M10 20H92C108 20 108 44 92 44H28C12 44 12 68 28 68H112';
const loops = (c: string, w: number): Pic => [l(LOOP, '#A9574B', w + 3), l(LOOP, c, w), l(LOOP, '#FFFFFF', 2, 0.35)];
/** Bowel cut open and laid flat. */
const lining = (c: string): Pic => [f('M6 18C40 12 80 24 114 16V74C80 80 40 68 6 74Z', '#A9574B'), f('M6 23C40 17 80 29 114 21V69C80 75 40 63 6 69Z', c), l('M8 34C42 28 80 40 112 32M8 46C42 40 80 52 112 44M8 58C42 52 80 64 112 56', '#FFFFFF', 1.6, 0.35)];
const caeca = (c: string): Pic => [l('M60 4V34', '#A9574B', 13), l('M60 4V34', GUT, 10), l('M54 32C30 28 22 48 26 80M66 32C90 28 98 48 94 80', '#6E2A22', 19), l('M54 32C30 28 22 48 26 80M66 32C90 28 98 48 94 80', c, 16)];
const stomach = (glands: string, giz: string): Pic => [l('M4 40H26', GUT, 12), f('M22 28C38 18 52 22 58 34V54C50 64 34 62 22 52Z', '#B9695C'), f('M26 32C38 24 50 28 55 38V50C48 58 36 56 26 48Z', glands), f(oval(86, 45, 30, 34), '#7C3A30'), f(oval(86, 45, 23, 27), giz), l('M74 28C80 40 76 54 80 66M88 22C92 38 88 54 92 68M100 30C102 42 100 52 102 60', '#B08A3E', 1.6, 0.7)];
const carcass = (c: string): Pic => [f('M42 8C34 16 24 22 20 38C16 60 32 84 60 86C88 84 104 60 100 38C96 22 86 16 78 8C68 14 52 14 42 8Z', SKIN), f('M57 18C38 20 28 32 30 48C32 62 46 74 57 78Z', c), f('M63 18C82 20 92 32 90 48C88 62 74 74 63 78Z', c), l('M60 14V80', BONE, 4)];
const thigh = (): Pic => [f('M30 6C56 0 88 12 88 36C88 54 70 60 62 72L52 70C52 56 22 46 20 28C20 16 22 10 30 6Z', MEAT), l('M57 66L52 88', BONE, 9), l('M34 18C50 20 66 32 66 52M50 12C66 18 76 30 74 44', '#E08A80', 2, 0.7)];
const bone = (p: Pic): Pic => [f('M8 32C0 20 18 12 24 26L96 28C102 14 118 22 112 34C118 44 104 56 96 46L24 50C18 62 0 52 8 40Z', BONE), ...p];
const brain = (c: string, back: string): Pic => [f(oval(43, 36, 20, 24), c), f(oval(77, 36, 20, 24), c), f('M60 48C78 48 86 60 80 72C74 82 46 82 40 72C34 60 42 48 60 48Z', back), l('M42 60H78M40 67H80M46 74H74', '#A8604F', 1.6, 0.7), l('M60 14V46', '#A8604F', 1.6), l('M60 80V90', '#EFD5C4', 9)];
const flap = (p: Pic): Pic => [f('M0 14C40 6 80 20 120 10V82C80 88 40 74 0 84Z', SKIN), f(spots(26, 60, 46, 54, 30, 1.1), '#D99F7B'), ...p];
const bursa = (s: number, c: string, folds: string): Pic => at(`translate(${n1(60 - 60 * s)} ${n1(46 - 46 * s)}) scale(${s})`, [f('M60 12C84 12 96 34 92 54C88 74 74 82 60 82C46 82 32 74 28 54C24 34 36 12 60 12Z', '#D9A58E'), f('M60 20C78 20 87 36 84 53C81 68 71 74 60 74C49 74 39 68 36 53C33 36 42 20 60 20Z', c), l('M46 28C42 44 44 58 50 68M56 24C54 42 54 58 57 72M66 24C68 42 68 56 64 72M76 30C78 44 76 58 71 67', folds, 3)]);
const plaque = (o = 0.85) => f('M20 30C34 20 44 34 58 26C72 18 90 24 98 36C96 52 80 48 72 58C60 68 40 60 28 62C18 54 16 40 20 30Z', PUS, o);

const SIGN: Record<string, Pic> = {
  // Reproductive and egg
  'Drop in production': [f('M8 56H112L104 78H16Z', '#B7C2CB'), ...small(-4, 24, 0.44), ...small(21, 24, 0.44), l(oval(73, 46, 11, 14) + oval(98, 46, 11, 14), GREY, 1.6), down(86, 4, RED)],
  'Soft-shelled eggs': [f('M20 62C16 42 38 26 58 34C70 24 100 34 102 54C104 74 84 76 60 74C40 78 22 76 20 62Z', '#F3DFC6'), l('M40 40C48 50 44 60 52 68M66 38C62 48 72 54 68 66M84 42C80 50 86 56 82 64', '#CFAE86', 2), f(oval(62, 56, 15, 11), '#EDBB5F', 0.6)],
  'Misshapen eggs': [f('M60 8C72 8 70 22 80 28C94 36 84 48 90 58C94 74 76 84 60 80C46 86 28 74 34 58C38 48 26 40 40 30C50 24 48 8 60 8Z', SHELL), l('M40 38C54 44 68 36 82 40M37 54C52 60 70 50 87 56M42 70C54 74 68 68 80 72', '#A66B3F', 2.2)],
  'Depigmented shell': [...small(-12, 6, 0.86), ...small(38, 6, 0.86, '#F4EBDF'), f(spots(9, 90, 54, 16, 20, 2), SHELL, 0.45)],
  'Watery albumen': [f('M6 48C6 24 34 26 50 16C72 8 88 26 104 30C120 38 116 62 100 66C84 82 60 74 44 80C22 82 4 70 6 48Z', '#FFFFFF', 0.75), l('M20 44C24 34 38 34 46 30M80 66C92 64 102 56 102 48', '#BFD3DD', 1.8), f(oval(62, 47, 17, 14), '#F3A82B'), f(oval(57, 42, 5, 3), '#FFFFFF', 0.5)],
  'Blood-stained eggs': [...egg('#EFD9C0'), f('M42 30C52 26 58 34 54 40C62 42 60 52 50 50C42 52 36 40 42 30Z', RED), l('M66 24C70 34 68 42 74 50M58 60C66 64 70 62 76 66', RED, 3.4), f(spots(7, 70, 58, 12, 14, 1.8), DARK)],
  Prolapse: rear([f(oval(60, 60, 15, 16), DARK), f(oval(60, 62, 12, 13), '#E0483C'), l('M52 58q4 6 0 12M60 56q4 8 0 16M68 58q-4 6 0 12', '#F48A7C', 2)]),
  'Reduced fertility': [f('M0 0H120V90H0Z', '#2C3440'), ...egg('#F7C873'), f(oval(60, 50, 20, 22), '#FDE6B4', 0.8), l('M50 40L70 60M70 40L50 60', GREY, 3.4)],
  'Reduced hatchability': [f('M0 0H120V90H0Z', '#2C3440'), ...egg('#E9B061'), f('M46 54C44 40 60 34 70 42C80 50 76 68 62 70C52 70 47 64 46 54Z', '#5B3322'), f(oval(66, 48, 2.4), '#F7D9A0'), l('M60 38C52 28 48 26 42 30M72 44C78 36 80 32 78 28', '#B4412F', 1.6)],
  // Respiratory
  Gasping: [...at('rotate(-34 40 80) translate(6 6)', head({open: true, eye: 'shut'})), l('M88 6l6 -4M96 16l8 -2M96 26l8 2', BLUE, 2.4)],
  Snicking: [...at('translate(-8 0)', head({eye: 'shut'})), f(`${oval(108, 44, 2.4)}${oval(114, 52, 2)}${oval(107, 58, 2.4)}${oval(115, 38, 1.6)}${oval(114, 62, 1.6)}`, BLUE)],
  Rales: [...head(), l('M34 88C36 74 42 64 46 56M52 88C52 76 56 68 58 62', '#D9A58E', 2), l('M80 74q4 -6 8 0t8 0t8 0M80 83q4 -6 8 0t8 0t8 0', BLUE, 2.4)],
  Coughing: [...at('translate(-8 0)', head({open: true})), l('M108 42q6 8 0 16M114 36q9 14 0 28', BLUE, 2.4), f(`${oval(102, 52, 1.8)}${oval(104, 60, 1.8)}`, BLUE)],
  'Nasal discharge': [...head(), f(oval(97, 43, 2.4, 1.6), EYE), f('M94 44C100 42 102 48 101 54C102 62 100 70 97 70C93 70 94 62 95 56Z', '#BFD9A0'), f(drop(97, 74, 0.7), '#BFD9A0')],
  'Swollen sinus': [...head(), f(oval(76, 53, 14, 11), '#EFA793'), l('M64 50C68 44 82 42 89 48', '#C96A58', 2), f(oval(72, 49, 4, 2), '#FFFFFF', 0.5)],
  Conjunctivitis: [...head({eye: 'none'}), f(oval(67, 40, 12, 10), '#E2574A'), f('M58 40C62 35 72 35 76 40C72 45 62 45 58 40Z', '#F6E9D8'), f(oval(68, 40, 3), EYE), f(spots(9, 59, 45, 5, 4, 1.8), '#FFFFFF')],
  'Head shaking': [...at('translate(22 22) scale(.7)', head()), l('M22 24C14 34 14 48 22 58M12 28C6 38 6 46 12 54M98 24C106 34 106 48 98 58M108 28C114 38 114 46 108 54', BLUE, 2.6)],
  'Open-mouth breathing': [...head({open: true}), l('M104 46h10m-3 -3l3 3l-3 3', BLUE, 2.2)],
  'Cyanosis of comb': head({comb: '#5B4A86'}),
  // General
  Depression: ground([...at('translate(4 12)', hen({legs: 'sit', shut: true, wing: 'droop', comb: '#C9675C', neck: 'translate(-10 16) rotate(14 72 44)'}))]),
  'Reduced feed intake': ground([...at('translate(52 8) scale(.62)', hen({shut: true})), f('M6 56H50L44 74H12Z', GREY), f('M8 56C14 44 40 42 48 56Z', '#E2B04C'), f(spots(12, 28, 52, 15, 4, 1.4), '#B9812B'), down(28, 12, RED)]),
  'Reduced water intake': ground([...at('translate(52 8) scale(.62)', hen({shut: true})), f('M14 22H42V58H14Z', '#A9D3EE'), f('M8 58H48V68H8Z', GREY), f('M18 14H38V22H18Z', GREY), down(28, 28, RED)]),
  'Increased water intake': ground([...at('translate(38 10) scale(.62)', hen({neck: 'rotate(96 66 44)'})), f('M88 66H118V76H88Z', GREY), f('M90 60H116V67H90Z', '#6FB2DE'), f(drop(104, 40, 0.9), BLUE), up(20, 14, BLUE)]),
  'Ruffled feathers': [f('M10 20L20 22L22 14L32 26L38 18L44 28L52 20L58 26L66 20L72 26L84 28L82 36L92 40L86 48L92 56L82 58L82 68L72 66L66 76L58 68L48 76L44 68L32 72L32 62L20 62L24 52L12 48L20 40L10 34Z', WING), ...hen({shut: true, neck: 'translate(-4 8)'}), l('M40 48l5 6M50 46l5 6M60 50l4 5M34 38l5 4M48 64l6 -3', '#BFA57A', 2)],
  Huddling: ground([...at('translate(-2 6) scale(.55)', hen({legs: 'sit', shut: true})), ...at('translate(50 4) scale(.55)', hen({legs: 'sit', shut: true})), ...at('translate(20 20) scale(.6)', hen({legs: 'sit', shut: true})), ...at('translate(62 26) scale(.55)', hen({legs: 'sit', shut: true}))]),
  'Weight loss': [f('M22 72H98L104 86H16Z', GREY), f(oval(60, 79, 11, 4), '#FFFFFF'), l('M60 79l6 -3', RED, 1.8), ...at('translate(20 -2) scale(.72 .84)', hen({legs: 'lame', shut: true})), l('M46 40l4 8M52 41l3 8', '#BFA57A', 1.8), down(106, 16, RED)],
  'Uneven growth': ground([...at('translate(-6 8) scale(.68)', hen()), ...at('translate(46 28) scale(.46)', hen()), ...at('translate(86 46) scale(.29)', hen())]),
  'Sudden death': ground([...at('translate(4 92) scale(1 -1)', hen({legs: 'up', shut: true, comb: '#7D4A68'}))]),
  'Pale comb': head({comb: '#F2CFC4'}),
  Panting: [...at('translate(-8 4)', head({open: true})), f('M82 54C92 54 100 60 100 66C94 68 84 64 80 60Z', '#E46A62'), f(oval(105, 16, 7), '#F5A623'), l('M105 3v3M105 26v3M92 16h3M96 7l2 2M96 25l2 -2M114 7l-2 2M115 16h3', '#F5A623', 2.4), l('M100 40q5 -4 0 -8M108 46q5 -4 0 -8', RED, 2)],
  Dehydration: [...head({comb: '#A9433B', eye: 'sunk'}), l('M34 66q8 4 16 0M32 74q10 4 20 0M30 82q12 4 22 0', '#CBB896', 2), f(drop(103, 8), '#9CC7E6'), l('M94 26L112 8', RED, 3)],
  // Droppings and enteric
  'Watery droppings': dung([puddle('#C6D7CF', 0.9), f(oval(50, 68, 16, 6), '#8A7A4B'), f(oval(72, 65, 8, 3.5), '#8A7A4B'), l('M22 66C30 60 44 59 54 60', '#FFFFFF', 2, 0.8)]),
  'Bloody droppings': dung([puddle('#C2302A', 0.85), ...heap('#7E3A28', '#E7C9BE').slice(0, 1), l('M36 66C44 58 52 62 56 52M62 70C70 62 78 66 84 62M58 42C64 40 66 46 70 44', '#E23A30', 4)]),
  'Greenish diarrhoea': dung([puddle('#7DA048'), f(oval(56, 67, 24, 8), '#4F7D2E'), f(oval(62, 65, 9, 3.5), '#F4F1E4')]),
  'White chalky droppings': dung([puddle('#FBFAF5'), f('M32 68C34 58 46 60 52 54C62 50 78 56 82 66C70 74 44 76 32 68Z', '#E4E2D8'), f(spots(12, 60, 68, 38, 8, 1.6), '#C9C6B8')]),
  'Orange mucus in droppings': dung([...heap('#8A6A40'), l('M30 66C40 54 48 66 58 56C66 50 76 62 88 62', '#F08A24', 6), l('M44 50C52 46 60 54 70 50', '#F08A24', 5), l('M34 64C42 56 48 64 56 57', '#FFC27A', 1.8)]),
  'Undigested feed': dung([...heap('#9A8353'), f(spots(17, 58, 60, 28, 12, 3), '#F2C23E'), f(spots(10, 60, 62, 26, 10, 2, 1), '#C98B2B')]),
  'Foamy caecal droppings': dung([puddle('#7A5A2E'), f('M34 66C34 54 52 50 62 50C78 48 90 58 88 68C74 76 46 76 34 66Z', '#A98448'), l([[44, 62, 5], [55, 58, 6], [67, 57, 5], [77, 62, 5], [60, 68, 5], [49, 70, 4], [71, 69, 4]].map(([x, y, r]) => oval(x, y, r)).join(''), '#F6E7C2', 2)]),
  'Pasted vent': rear([f('M48 50C52 42 68 42 73 50C78 62 72 78 66 82C58 80 50 86 48 74C44 66 46 56 48 50Z', '#8B7442'), f('M53 52C60 48 68 52 68 60C66 68 56 68 53 62Z', '#F1ECDD')]),
  'Wet litter': [f('M0 34C30 28 90 28 120 34V90H0Z', '#8D7148'), l('M10 44l8 2M30 40l8 -2M54 46l8 2M80 40l8 1M100 46l8 -2M16 80l8 2M94 80l8 -3', '#6E5533', 2.2), f('M18 64C24 52 46 52 62 56C80 50 104 56 102 67C94 80 34 82 18 64Z', '#5F6E70'), l('M30 63C40 57 52 60 60 60M70 70C80 72 90 68 94 65', '#C9DCE2', 2.2), f(`${drop(38, 6)}${drop(62, 12)}${drop(84, 4)}`, BLUE)],
  // Nervous
  Tremors: [...hen(), l('M102 14l6 4l-4 5l6 4M8 34l-5 4l5 4l-5 4l5 4M94 46l5 4l-4 5l5 4M26 74l-4 4l4 4M76 74l4 4l-4 4', RED, 2.4)],
  'Twisted neck': [...hen({bust: [l('M74 46C74 22 100 16 101 40', FEATHER, 17), f('M93 58C92 66 97 68 99 63C101 69 106 68 106 63C109 65 112 62 109 56Z', RED), f(oval(101, 50, 11, 11), FEATHER), f('M91 47L79 51L91 55Z', BEAK), f(oval(97, 51, 2), EYE), f('M90 44C85 42 84 36 87 35C91 35 93 40 93 44Z', RED)]}), l('M108 12C118 20 119 34 115 44m-5 -5l5 5l4 -6', RED, 2.6)],
  'Paralysis of legs': ground([...at('translate(2 6)', [l('M62 66L98 70l8 -4m-8 4l8 3M40 66L10 76l-7 -3m7 3l-6 5', LEG, 3.2), ...hen({legs: 'none'})])]),
  'Paralysis of wings': [...hen({wing: 'droop'}), l('M40 58L38 82M48 56L42 78M56 54L48 72', '#BFA57A', 1.8), down(24, 62, RED)],
  Incoordination: [...at('rotate(-20 60 60) translate(2 4)', hen({legs: 'lame'})), l('M10 86q8 -6 16 0t16 0t16 0t16 0t16 0', RED, 2.4)],
  Circling: [...at('translate(18 -2) scale(.7)', hen()), l('M22 66C22 52 98 52 98 68C98 84 22 86 20 72m-6 7l6 -8l8 6', RED, 3)],
  Convulsions: ground([...at('translate(12 8) rotate(68 56 46)', hen({legs: 'up', shut: true, open: true})), l('M8 20l8 5l-5 6l9 5M104 40l8 5l-5 6l9 5', RED, 2.6)]),
  'Star gazing': [...hen({bust: [l('M74 46C84 30 72 20 58 27', FEATHER, 17), f('M46 36C38 38 38 32 43 31C36 29 38 24 44 25C42 20 47 19 50 22Z', RED), f(oval(55, 27, 11, 11), FEATHER), f('M52 17L57 4L61 17Z', BEAK), f(oval(56, 22, 2), EYE), f('M62 18C67 14 71 17 69 21C67 24 63 22 62 18Z', RED)]}), f('M26 2l2 5l5.5 .400l-4.2 3.500l1.3 5.300l-4.6 -2.900l-4.6 2.900l1.3 -5.300l-4.2 -3.500l5.5 -.400Z', '#F5A623')],
  // Locomotion
  Lameness: [...hen({legs: 'lame'}), l(oval(65, 70, 11), RED, 2.4)],
  'Swollen hocks': [...shank('#E4604E', 15), l('M42 22q-6 10 0 20M78 22q6 10 0 20', RED, 2.4)],
  'Swollen foot pads': shank(null, 7, [f(oval(60, 77, 15, 11), '#E4604E'), f(oval(60, 80, 6, 5), '#4A2A22')]),
  'Splayed legs': [l('M46 58L16 76l-9 -2m9 2l-7 6M74 58L104 76l9 -2m-9 2l7 6', LEG, 4), f(oval(60, 46, 26, 24), '#F7DC7A'), f(oval(60, 20, 15, 14), '#F7DC7A'), f(`${oval(54, 18, 2)}${oval(66, 18, 2)}`, EYE), f('M55 23H65L60 30Z', BEAK), f('M36 40C28 48 30 58 38 60ZM84 40C92 48 90 58 82 60Z', '#E9C552')],
  'Curled toes': [...shank(null).slice(0, 3), f(oval(60, 32, 7), LEG), l('M58 72C42 70 32 74 34 82C36 88 46 86 44 80M60 72C58 80 58 88 64 87C69 85 66 79 62 80M62 72C80 68 92 74 90 82C88 88 78 86 80 80', LEG, 6.5)],
  'Reluctance to move': ground([...at('translate(-8 8)', hen({legs: 'sit'})), l('M92 62h20m-6 -6l6 6l-6 6', GREY, 3), l('M94 52L110 72', RED, 3.2)]),
  'Slipped tendon': [f('M44 0C42 16 48 26 54 32L66 32C70 22 72 10 70 0Z', FEATHER), ...at('rotate(-38 60 34)', [f('M55 32L53 70H64L66 32Z', LEG), f('M52 68L30 78L34 82L56 78L60 86L65 78L88 80V75L66 67Z', LEG)]), f(oval(60, 34, 10), LEG), l('M58 2C52 16 40 26 44 38C50 48 62 50 70 60', '#FFFFFF', 4), l('M58 2C52 16 40 26 44 38C50 48 62 50 70 60', RED, 1.4)],
  // Skin
  'Swollen head': [...head({eye: 'none'}), f('M40 40C36 22 88 18 92 42C96 66 62 74 46 62C40 56 40 48 40 40Z', '#EDAA96'), l('M59 42q7 4 14 0', EYE, 2.6), l('M48 30C58 24 74 24 82 32', '#FFFFFF', 2, 0.6)],
  'Swollen wattles': [...at('translate(0 -4)', head({wattle: 1.55}))],
  'Pox scabs on comb': [...head(), f(`${oval(44, 25, 4.5)}${oval(57, 17, 5)}${oval(70, 19, 4)}${oval(78, 26, 4)}${oval(80, 66, 4.5)}${oval(78, 76, 3.5)}${oval(88, 38, 3)}${oval(58, 34, 3.5)}`, '#4B2B1E'), f(`${oval(43, 24, 1.5)}${oval(56, 16, 1.7)}${oval(69, 18, 1.3)}${oval(79, 65, 1.5)}`, '#9C7350')],
  'Feather loss': [...hen(), f('M28 48C34 38 52 38 56 46C58 58 42 64 33 58C28 56 26 52 28 48Z', '#F0A894'), f('M68 38C74 34 82 40 80 48C76 52 68 48 68 38Z', '#F0A894'), f(spots(10, 43, 50, 11, 7, 1), '#C9705C'), l('M96 66q8 4 12 14M100 72l-4 2M104 77l-4 2', WING, 2.6)],
  'Skin wounds': flap([f('M26 34C46 26 60 38 82 30C86 40 66 46 52 44C40 46 28 44 26 34Z', DARK), f('M32 35C48 30 60 40 76 33C70 41 44 43 32 35Z', '#E5483B'), l('M34 62L58 58M40 70L66 65M70 74L84 71', DARK, 3)]),
  'Dark patches on skin': flap([f('M22 36C32 22 54 26 60 36C74 32 90 42 88 56C76 72 54 60 44 66C28 64 16 50 22 36Z', '#5A3A5C'), f('M34 40C42 32 54 36 58 44C68 42 78 48 74 56C62 60 40 56 34 40Z', '#2A2230'), f(spots(6, 98, 34, 10, 12, 2.5), '#6B4464')]),
  'External parasites': [f('M10 82C24 30 66 4 108 8C106 48 70 80 22 78Z', FEATHER), l('M8 86C34 56 66 28 104 12', '#BFA57A', 2.6), l('M40 62L34 40M56 48L50 24M72 36L70 14M48 56L72 60M62 44L88 44M78 32L102 30', WING, 2), ...[[46, 46, 1.2], [74, 50, 1], [66, 26, 0.9], [30, 66, 0.9]].flatMap(([x, y, s]) => at(`translate(${x} ${y}) scale(${s})`, [l('M-7 -4L7 4M-8 0H8M-7 4L7 -4', '#4B2B1E', 1.3), f(oval(0, 0, 4.5, 3.5), '#8E2B1E')]))],
  'Vent pecking': [...at('translate(-14 0)', rear([f('M50 52C54 42 68 44 72 54C74 66 60 72 52 66Z', '#D9352A'), f(spots(8, 58, 74, 10, 7, 1.9), DARK)])), ...at('translate(120 34) scale(-.55 .55)', head()), l('M62 50l-6 -4M62 56h-7M62 62l-6 4', RED, 1.8)],
};

const LESION: Record<string, Pic> = {
  // Reproductive
  'Regressed ovary': cut([f('M34 30C52 18 80 24 86 42C88 60 66 70 48 64C32 60 26 42 34 30Z', '#D9A58E'), f(spots(22, 58, 44, 24, 17, 3), '#E9CF94'), f('M44 40C50 36 54 44 48 50ZM68 34C76 34 74 44 66 44ZM60 54C66 52 70 58 62 60Z', '#A9794E')]),
  'Ovarian follicle haemorrhage': cut([...ovary(), f(`${oval(40, 40, 8, 5)}${oval(64, 64, 9, 6)}${oval(75, 26, 6, 4)}`, DARK), l('M28 28C36 24 44 28 50 34M50 52C58 48 68 52 74 58M64 34C70 40 78 38 82 32M86 46C92 48 96 52 100 52', '#C2241C', 2.6)]),
  'Egg peritonitis': cut([f('M8 40C16 14 48 12 66 18C92 10 114 32 110 52C104 80 74 78 56 78C28 82 6 66 8 40Z', '#D68B7C'), f('M20 40C30 24 44 40 58 30C76 20 98 30 98 46C96 64 74 56 62 66C46 74 24 64 20 40Z', '#F2C23E'), f(spots(16, 58, 48, 34, 16, 3.5), '#FBE59A'), l('M26 54C38 60 50 52 60 56M66 40C76 36 84 42 90 42', '#C98B2B', 2)]),
  Salpingitis: cut([...oviduct('#D65648', 14), l(TUBE, PUS, 5), f(`${oval(38, 38, 5, 4)}${oval(56, 55, 6, 4)}${oval(44, 74, 5, 4)}`, '#FBF0B8')]),
  'Cystic oviduct': cut([...oviduct(GUT, 8), f(oval(74, 40, 32, 28), '#BFE0EC', 0.85), l(oval(74, 40, 32, 28), '#7FA9BC', 2), l('M56 28C62 20 74 18 82 22', '#FFFFFF', 3), l('M50 52C62 60 86 62 98 52M88 16C96 24 100 34 100 42', '#C9685C', 1.2)]),
  'Immature oviduct for age': cut([l('M60 4V86', '#EFE3D2', 9), l('M46 12C40 34 44 58 50 82', '#A9574B', 6), l('M46 12C40 34 44 58 50 82', '#F3C9BC', 3.5), f(spots(16, 42, 20, 10, 9, 1.7), '#F0D67A'), l('M80 12C98 24 72 34 90 44C104 54 76 60 88 82', GREY, 10, 0.28)]),
  // Respiratory
  'Tracheal mucus or exudate': cut([...pipe(), f('M10 50C24 40 34 54 48 46C62 38 74 54 90 44C100 40 108 46 112 48V56H10Z', '#EAF0B8', 0.95), f(spots(7, 58, 47, 44, 4, 2), '#FFFFFF')]),
  'Tracheal haemorrhage': cut([...pipe('#E07A6A'), l('M12 40H48M20 46H70M54 38H104M74 50H110M30 52H60', '#B0201A', 3), f(spots(14, 60, 45, 50, 8, 2), DARK)]),
  'Caseous plug in trachea': cut([...pipe(), f('M38 35C52 32 70 36 84 34C90 42 88 52 82 56C68 54 52 58 40 55C34 48 34 40 38 35Z', '#E3C25A'), l('M46 40C56 44 66 38 78 42M46 49C58 52 68 46 78 50', '#B4913A', 2)]),
  Airsacculitis: cut([l('M10 74C16 30 44 10 60 10C76 10 104 30 110 74', '#EFE3D2', 6), l('M22 50L40 60M34 28L48 44M98 50L80 60M86 28L72 44', '#EFE3D2', 4), f('M26 70C24 36 44 22 60 22C76 22 96 36 94 70C76 80 44 80 26 70Z', '#E8E9D2', 0.92), l('M34 62C36 46 44 34 56 30M84 60C82 48 76 38 68 34', '#C9685C', 1.4), f(spots(10, 60, 54, 26, 16, 4.5), PUS)]),
  Pneumonia: cut([...lungs('#E8968A'), f('M24 48C28 36 44 38 50 46C54 60 46 74 36 72C26 70 22 60 24 48Z', '#7D1F22'), f('M72 24C82 18 92 30 90 42C82 50 70 44 72 24Z', '#7D1F22'), f(spots(6, 38, 56, 9, 11, 2), PUS)]),
  'Lung congestion': cut([...lungs('#A3262B'), l('M36 24C32 36 34 52 40 66M46 20C44 38 46 54 48 68M84 24C88 36 86 52 80 66M74 20C76 38 74 54 72 68', '#5E1216', 2.4)]),
  Sinusitis: cut([f('M14 84C16 52 26 24 56 18C82 16 94 34 96 46L112 56L92 64C84 78 60 84 14 84Z', SKIN), f(oval(58, 40, 8), '#F6E9D8'), f(oval(58, 40, 4), EYE), f('M60 54C72 46 90 52 92 60C84 72 66 70 60 54Z', '#A8433A'), f('M65 56C74 51 85 55 87 60C80 67 70 65 65 56Z', PUS), l('M58 70L70 60', GREY, 2.4)]),
  'Lung nodules': cut([...lungs('#E8968A'), f(`${oval(34, 40, 5)}${oval(44, 58, 6)}${oval(32, 62, 4)}${oval(46, 28, 4)}${oval(82, 32, 5)}${oval(88, 52, 6)}${oval(74, 60, 5)}${oval(76, 44, 3.5)}`, '#F5E2A0'), f(`${oval(44, 58, 2.2)}${oval(88, 52, 2.2)}${oval(34, 40, 1.8)}`, '#5F7A4A')]),
  // Liver, kidney and heart
  'Swollen pale kidneys': cut([...kidneys('#E9C3AC', 1.12), l('M38 14q6 3 10 0M34 66q8 5 14 0M72 14q6 3 10 0M74 66q8 5 14 0', '#D29E84', 2)]),
  'Urate deposits in kidneys': cut([...kidneys('#A5493D'), l(URETER, '#FFFFFF', 5), l('M36 14l8 4M34 20l10 2M34 64l12 4M36 72l10 0M84 14l-8 4M86 20l-10 2M86 64l-12 4M84 72l-10 0M38 42l8 2M82 42l-8 2', '#FFFFFF', 2.4)]),
  'Visceral gout': cut([...liver(), ...at('translate(28 -6) scale(.55)', heart()), f('M20 26C32 18 44 26 56 18C60 30 82 16 98 28C104 44 92 60 84 70C74 66 70 54 62 48C52 58 46 72 34 66C20 58 14 40 20 26Z', '#FFFFFF', 0.72), f(spots(20, 60, 42, 44, 30, 1.9), '#FFFFFF')]),
  Perihepatitis: cut([...liver('#9A4636'), plaque(0.9), l('M28 36C40 30 52 38 64 32M34 52C48 48 58 56 68 48M78 34C84 38 90 36 94 38', '#FFF6CC', 2)]),
  'Enlarged liver': cut([l('M4 40C6 14 30 4 60 4C90 4 114 14 116 40', '#EFE3D2', 4), ...liver('#7E2F24', 1.1)]),
  'Liver necrotic spots': cut([...liver(), f(spots(24, 36, 42, 17, 26, 1.8), '#F3E3B5'), f(spots(22, 84, 42, 17, 26, 1.8, 1), '#F3E3B5')]),
  'Bronze liver': cut([...liver('#8A7A35'), f('M22 34C28 18 44 14 54 18C46 28 32 34 24 48Z', '#C9B75E', 0.7), f('M72 18C86 14 98 24 98 36C90 30 80 28 72 18Z', '#4E7A4E', 0.55)]),
  'Fatty liver': cut([...liver('#E5B75E'), f(spots(9, 34, 44, 14, 22, 4), '#F6DC98', 0.8), f(spots(8, 84, 44, 14, 22, 4), '#F6DC98', 0.8), f(`${oval(108, 78, 9, 6)}${oval(14, 80, 9, 6)}`, '#F6DC98')]),
  'Liver haemorrhage': cut([...liver('#C99252'), f('M24 40C30 26 48 30 50 42C54 58 40 70 32 62C24 58 22 48 24 40Z', '#6B1014'), f('M76 26C86 20 98 30 94 42C88 52 74 44 76 26Z', '#6B1014'), f(spots(7, 86, 60, 9, 8, 2.2), '#6B1014'), f('M36 72C44 68 60 76 56 84C46 90 34 84 36 72Z', '#8E1B1B')]),
  Pericarditis: cut([...heart(), f('M28 34C32 16 50 12 60 20C72 12 90 18 92 34C96 54 82 74 60 88C38 74 24 54 28 34Z', '#EFE2A8', 0.86), l('M38 34C46 28 52 38 62 32C70 28 78 36 86 32M40 50C50 46 58 56 66 48C72 44 78 52 84 48M50 66C56 62 64 70 70 64', '#C9AF5C', 2.2)]),
  Hydropericardium: cut([f('M60 90C28 78 12 52 20 28C28 8 48 8 60 14C72 8 92 8 100 28C108 52 92 78 60 90Z', '#E9CF6A', 0.75), ...at('translate(18 12) scale(.7)', heart()), l('M60 90C28 78 12 52 20 28C28 8 48 8 60 14C72 8 92 8 100 28C108 52 92 78 60 90Z', '#C79E33', 2), l('M24 42C24 32 28 24 34 20', '#FFFFFF', 3)]),
  Ascites: cut([f('M42 4C34 10 14 22 12 48C12 74 34 88 60 88C86 88 108 74 108 48C106 22 86 10 78 4C68 8 52 8 42 4Z', SKIN), f('M22 48C24 30 40 26 60 26C80 26 96 30 98 48C96 72 80 80 60 80C40 80 24 72 22 48Z', '#E2B84A', 0.9), ...at('translate(32 12) scale(.46)', liver('#7E2F24')), l('M26 54q8 -4 16 0t16 0t16 0t20 0', '#FFF3C2', 2.4)]),
  // Digestive
  'Proventricular haemorrhage': cut([...stomach('#F0C3B2', '#D9B65C'), f(spots(20, 41, 41, 12, 11, 2), '#B0101A')]),
  'Gizzard erosion': cut([...stomach('#F0C3B2', '#D9B65C'), f('M74 34C82 28 88 36 84 42C80 50 70 44 74 34ZM92 46C100 44 102 56 96 60C88 62 86 52 92 46ZM78 58C84 56 86 64 80 66Z', '#3E2218')]),
  'Duodenal white streaks': cut([...lining('#E59C8C'), l('M18 28V40M30 44V58M42 26V38M50 48V62M62 30V42M72 52V64M84 32V44M94 50V62M104 30V40M22 56V64', '#FFFFFF', 3.6)]),
  'Ballooned jejunum': cut([l('M4 22H26', GUT, 9), f('M22 22C26 4 60 2 66 16C74 4 108 6 110 26C112 44 86 48 74 42C96 50 100 76 78 82C56 88 38 74 44 56C22 52 14 36 22 22Z', '#A9574B'), f('M26 23C30 8 58 6 65 21C74 8 104 10 106 26C107 40 84 44 66 38C94 50 94 74 76 78C58 82 42 72 49 53C26 48 20 36 26 23Z', '#EDB9A8'), l('M36 20C42 14 50 14 54 18M80 18C88 14 96 18 98 24M58 60C58 70 66 74 74 72', '#FFFFFF', 3), l('M34 40C44 36 56 40 62 34M82 34C90 34 96 32 100 28', '#C9574B', 1.4)]),
  'Jejunal petechiae': cut([...loops('#EBB3A2', 15), f(`${spots(16, 52, 20, 40, 5, 1.5)}${spots(16, 58, 44, 36, 5, 1.5, 1)}${spots(16, 68, 68, 40, 5, 1.5, 2)}`, '#B0101A')]),
  'Necrotic enteritis': cut([...lining('#A98A52'), f('M10 30C30 24 44 38 60 32C78 28 96 40 112 28V44C96 50 80 40 64 46C44 52 26 40 10 46Z', '#6E5A2E'), f('M12 56C30 52 50 62 70 58C88 54 100 62 110 58V66C80 70 40 62 12 66Z', '#7D6A3A'), l('M14 36l6 4M30 32l5 5M50 36l6 4M74 34l6 4M92 38l6 3M24 58l5 4M60 60l6 3M88 58l6 4', '#D9C48A', 2)]),
  'Ulcers in intestine': cut([...lining('#E59C8C'), ...[[26, 38, 7], [52, 54, 8], [76, 38, 6.5], [98, 54, 7]].flatMap(([x, y, r]) => [f(oval(x, y, r + 2.5), '#A3262B'), f(oval(x, y, r), '#F0DDA0'), f(oval(x, y, r * 0.45), '#8B7442')])]),
  'Caecal cores': cut([...caeca('#C98A78'), l('M52 34C36 34 30 48 33 74M68 34C84 34 90 48 87 74', '#EAD9A0', 8), l('M46 38l-6 6M38 50l-6 4M36 62l-6 2M74 38l6 6M82 50l6 4M84 62l6 2', '#B99A55', 1.8)]),
  'Caecal haemorrhage': cut([...caeca('#8E1218'), f(`${spots(9, 28, 60, 6, 18, 2)}${spots(9, 92, 60, 6, 18, 2)}`, '#3E0609')]),
  'Haemorrhagic caecal tonsils': cut([...caeca('#D9A08E'), f(`${oval(48, 34, 9, 7)}${oval(72, 34, 9, 7)}`, '#A3121A'), f(`${spots(6, 48, 34, 6, 4, 1.3)}${spots(6, 72, 34, 6, 4, 1.3)}`, '#4E060A')]),
  Roundworms: cut([...lining('#E59C8C'), l('M12 40C24 28 32 52 46 40S68 32 78 46S100 52 110 38M18 58C32 46 40 66 56 56S84 62 100 56', '#FFFBEA', 4), l('M30 32C40 40 52 26 64 34', '#FFFBEA', 3.4)]),
  Tapeworms: cut([...lining('#E59C8C'), l('M14 36C34 24 40 54 60 42S90 32 106 50C100 64 76 54 60 62S26 60 18 54', '#FFFDF2', 8), {...l('M14 36C34 24 40 54 60 42S90 32 106 50C100 64 76 54 60 62S26 60 18 54', '#B9A778', 8), dash: '1.2 4.5'}]),
  'Crop mycosis': cut([l('M10 6C24 10 32 18 38 26M82 66C92 74 100 80 112 84', GUT, 11), f('M30 28C44 10 82 12 94 34C100 58 80 78 58 76C32 74 18 48 30 28Z', '#C98A78'), f('M36 32C48 18 78 20 87 37C91 56 76 70 58 69C38 67 26 48 36 32Z', '#EDC3B2'), f(spots(22, 60, 44, 25, 20, 4), '#FFFFFF'), l('M42 40q6 -6 12 0t12 0t12 0M44 54q6 -6 12 0t12 0t10 0', '#D9D2C2', 1.8)]),
  'Watery gut contents': cut([...loops('#EBC9B2', 15), f('M112 60C120 66 116 78 104 82C92 86 70 84 62 88H120V60Z', '#C9BE7A', 0.9), f(`${oval(40, 20, 3)}${oval(56, 21, 2)}${oval(74, 19, 3)}${oval(52, 44, 3)}${oval(70, 45, 2)}${oval(36, 67, 3)}${oval(58, 69, 2.5)}${oval(82, 68, 3)}`, '#FFFFFF', 0.85)]),
  // Carcass and muscle
  'Poor body condition': cut([f('M46 8C40 18 32 24 30 40C28 62 40 84 60 86C80 84 92 62 90 40C88 24 80 18 74 8C66 13 54 13 46 8Z', SKIN), f('M58 22C46 26 42 38 44 50C46 62 52 70 58 74ZM62 22C74 26 78 38 76 50C74 62 68 70 62 74Z', '#B8695F'), l('M60 12V82', BONE, 7), l('M34 44l8 3M34 54l9 3M86 44l-8 3M86 54l-9 3', '#D9A58E', 2.4)]),
  'Dehydrated carcass': cut([...carcass('#8F3A3A'), l('M36 36q8 5 18 2M35 48q9 5 19 2M40 60q8 4 14 2M84 36q-8 5 -18 2M85 48q-9 5 -19 2M80 60q-8 4 -14 2', '#6B2527', 2), f(drop(108, 6, 0.9), '#9CC7E6'), l('M100 22L116 6', RED, 2.6)]),
  'Breast muscle haemorrhage': cut([...carcass('#D9786C'), l('M36 34l8 5M40 46l10 4M42 60l8 3M82 32l-9 6M84 48l-10 3M78 62l-8 2M46 28l6 5M72 26l-4 6', '#8E0F14', 4), f(spots(10, 46, 48, 10, 20, 1.6), '#8E0F14')]),
  'Thigh muscle haemorrhage': cut([...thigh(), l('M36 16L48 26M50 14L62 26M42 34L54 44M64 34L74 46M34 26L42 32', '#6B0A10', 4.5), f(spots(8, 58, 32, 20, 16, 1.9), '#6B0A10')]),
  'Pale carcass': cut([...carcass('#F0CFC4')]),
  Cellulitis: flap([f('M20 30C40 18 78 22 98 34C104 50 88 66 62 66C36 68 14 52 20 30Z', '#D98A5C'), f('M32 36C46 28 72 30 86 40C88 50 74 58 58 57C42 58 28 48 32 36Z', '#F0D67A'), l('M38 44C48 38 58 48 68 42M48 52C58 48 66 54 76 48', '#C9A544', 2.2)]),
  'Breast blister': cut([...carcass('#E0A28F'), f(oval(60, 42, 14, 20), '#C9574B'), f(oval(60, 42, 11, 17), '#F0C48A'), l('M54 30C52 36 52 42 53 48', '#FFFFFF', 3)]),
  // Lymphoid and immune
  'Swollen bursa': cut([...bursa(1.08, '#F3D68E', '#D9AE57'), l('M8 46h14m-9 -4l-5 4l5 4M112 46H98m9 -4l5 4l-5 4', RED, 2.6)]),
  'Bursal haemorrhage': cut([...bursa(1, '#B0262C', '#6B0A10'), f(spots(14, 60, 48, 20, 22, 2.2), '#4E060A')]),
  'Atrophied bursa': cut([l(oval(60, 46, 34, 36), GREY, 1.6, 0.6), ...bursa(0.42, '#E9D2BC', '#C9A58E')]),
  'Enlarged spleen': cut([f(oval(76, 46, 34, 30), '#7E2540'), f(spots(18, 76, 46, 28, 24, 1.6), '#D9A0A8'), l('M54 34C60 24 74 20 84 22', '#FFFFFF', 2.6, 0.5), f(oval(20, 46, 11, 9), '#8E3A52'), l('M34 46h6m-4 -3l4 3l-4 3', GREY, 2)]),
  'Atrophied thymus': cut([f('M36 0H84V90H36Z', SKIN), l('M60 0V90', '#F0DCC6', 13), l('M46 0V90M74 0V90', '#8E3A52', 2.2), f([12, 27, 42, 57, 72].map(y => oval(40, y, 3, 4) + oval(80, y, 3, 4)).join(''), '#D9857A'), l([12, 27, 42, 57, 72].map(y => oval(28, y, 9, 6.5) + oval(92, y, 9, 6.5)).join(''), GREY, 1.2, 0.6)]),
  'Pale bone marrow': cut([...bone([]), f('M26 32L94 34V42L26 44Z', '#F6E3B0'), l('M32 38H88', '#E9C97E', 2.4), l('M16 66H104', '#9E2A24', 8), l('M16 60H104M16 72H104', BONE, 3)]),
  // Nervous and skeletal
  'Swollen sciatic nerve': cut([f('M10 6C36 0 52 10 54 40L48 88H20L12 44ZM110 6C84 0 68 10 66 40L72 88H100L108 44Z', MEAT), l('M34 8C36 34 34 60 34 84', '#FBF3DC', 3.5), l('M86 8C84 34 86 60 86 84', '#F6DE9A', 11), l('M82 20h8M82 32h8M82 44h8M82 56h8M82 68h8', '#D9B65C', 1.3)]),
  'Brain congestion': cut([...brain('#E58F86', '#D9776E'), l('M30 22C36 30 32 40 40 50M48 18C44 28 52 36 48 48M90 22C84 30 88 40 80 50M72 18C76 28 68 36 72 48M36 34h10M84 34h-10', '#A3121A', 2)]),
  'Cerebellar softening': cut([...brain('#F3CDBF', '#E9B9A6'), f('M44 60C52 52 70 52 77 61C76 74 64 78 56 76C48 76 42 70 44 60Z', '#B9A25C'), f(spots(9, 60, 65, 13, 8, 1.9), '#8E1B1B')]),
  'Soft bones': cut([l('M14 22C40 22 58 40 62 58S88 84 106 74', BONE, 14), f(`${oval(13, 17, 8)}${oval(12, 29, 8)}${oval(106, 68, 8)}${oval(108, 80, 8)}`, BONE), l('M44 60C54 66 66 58 72 48', RED, 2.4), l('M50 70l-6 -10l11 -1', RED, 2.4)]),
  'Femoral head necrosis': cut([f('M44 90L48 44C34 42 28 28 36 16C46 4 66 8 68 22L84 18C94 22 92 36 84 42L74 46L76 90Z', BONE), f('M34 24C36 10 58 6 64 18C64 30 48 38 38 34Z', '#4E2E22'), l('M36 30L48 22L46 34L58 24', '#C9A58E', 2), l('M42 42L62 32', '#8E1B1B', 2)]),
  'Tibial dyschondroplasia': cut([f('M30 6C44 -2 76 -2 90 6C98 18 90 28 80 34L74 90H46L40 34C30 28 22 18 30 6Z', BONE), f('M54 40L56 90H64L66 40Z', '#B9574B'), f('M34 14C46 8 74 8 86 14C86 22 76 26 72 30C70 46 64 56 60 58C56 56 50 46 48 30C44 26 34 22 34 14Z', '#FFFFFF'), l('M34 14C46 8 74 8 86 14C86 22 76 26 72 30C70 46 64 56 60 58C56 56 50 46 48 30C44 26 34 22 34 14Z', '#9DB7C4', 1.8)]),
  Synovitis: cut([l('M60 0L56 34M56 52L64 90', BONE, 15), f(oval(57, 43, 24, 20), '#D9574B'), f(oval(57, 43, 17, 13), '#F0D67A'), l('M46 42C52 36 58 48 66 40', '#FFF9DC', 3)]),
  // Tumours
  'Liver tumours': cut([...liver(), ...[[32, 32, 9], [40, 60, 8], [80, 28, 8], [90, 50, 10], [76, 66, 6]].flatMap(([x, y, r]) => [f(oval(x, y, r), '#F0DCC0'), f(oval(x - r * 0.25, y - r * 0.25, r * 0.5), '#FFFFFF', 0.55)])]),
  'Ovary tumours': cut([f('M22 40C18 20 40 8 54 18C66 4 94 12 94 30C110 38 104 62 88 64C80 82 54 82 46 70C28 74 14 58 22 40Z', '#E9C9AC'), l('M38 24C46 30 42 42 50 48M70 18C68 30 78 34 76 46M30 54C40 52 46 60 56 58M66 72C68 62 80 60 86 52', '#C99C7C', 2.4), ...yolk(100, 74, 6), ...yolk(18, 74, 5)]),
  'Skin tumours': flap([...[[30, 38, 10], [54, 54, 12], [82, 36, 11], [98, 60, 7], [24, 64, 6]].flatMap(([x, y, r]) => [f(oval(x, y + 2, r), '#C9806A'), f(oval(x, y, r), '#E9A68E'), f(oval(x, y, r * 0.3), '#A34B3E')])]),
};

const ALL: Record<string, Pic> = {...SIGN, ...LESION};
export const picture = (name: string): Shape[] | null => ALL[name] ?? null;
export const pictureNames = Object.keys(ALL);
