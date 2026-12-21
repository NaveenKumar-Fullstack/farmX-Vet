/** VC-26-0618, RX-26-0007, LT-26-0003: the backend's document numbers. */
export const docNo = (kind: 'VC' | 'RX' | 'LT', year: number, n: number) =>
  `${kind}-${String(year % 100).padStart(2, '0')}-${String(n).padStart(4, '0')}`;
