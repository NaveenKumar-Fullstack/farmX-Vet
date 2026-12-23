export type Tone = 'ok' | 'amb' | 'red' | 'blu' | 'gry';
export type Ink = 'ink' | 'ink2' | 'mut' | 'pri' | 'priInk' | 'onDk' | 'line' | 'field' | 'card' | 'dk' | 'canvas' | Tone;

/** The colours of the FarmX Vet designs: [light, dark]. Tones carry [text, background]. */
export const INK: Record<Exclude<Ink, Tone>, [string, string]> = {
  canvas: ['#F1F4F8', '#0F1318'], card: ['#FFFFFF', '#1A1F27'], ink: ['#14181F', '#EEF1F5'], ink2: ['#2A303A', '#D3D8E0'], mut: ['#5B6472', '#9AA3B1'],
  line: ['#E3E8EE', '#2A313B'], field: ['#F4F6F9', '#222832'], pri: ['#C9361A', '#E8573A'], priInk: ['#B8350F', '#FF9A80'], dk: ['#14181F', '#EEF1F5'], onDk: ['#FFFFFF', '#14181F'],
};
export const TONE: Record<Tone, {fg: [string, string]; bg: [string, string]}> = {
  ok: {fg: ['#1B7A4E', '#6FD39C'], bg: ['#E2F3EA', '#16301F']},
  amb: {fg: ['#8A5600', '#F2B65A'], bg: ['#FFF3D6', '#33270F']},
  red: {fg: ['#B42A12', '#FF8A80'], bg: ['#FDECE6', '#3A1715']},
  blu: {fg: ['#2B53C4', '#8FA9FF'], bg: ['#E7EDFC', '#1A2442']},
  gry: {fg: ['#4D5562', '#B8C0CC'], bg: ['#EDF0F4', '#262C36']},
};
