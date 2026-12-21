/**
 * Tab to rest on after a sideways swipe. `moved` and `velocity` are in screen widths, positive
 * towards the next tab. A quick flick counts unless it goes back against the drag.
 */
export const swipeTarget = (index: number, moved: number, velocity: number, count: number): number => {
  'worklet';
  const side = moved > 0 ? 1 : -1;
  const speed = velocity * side;
  const go = speed > 1.1 || (Math.abs(moved) > 0.35 && speed > -0.4);
  const next = index + side;
  return go && moved !== 0 && next >= 0 && next < count ? next : index;
};
