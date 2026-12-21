/**
 * The pins right behind each pin, by index. Pin 1 is index 0. Behind it are 2 and 3, and straight
 * behind it is 5.
 *
 *     7 8 9 10
 *      4 5 6
 *       2 3
 *        1
 */
const BEHIND: readonly number[][] = [
  [1, 2, 4],
  [3, 4, 7],
  [4, 5, 8],
  [6, 7],
  [7, 8],
  [8, 9],
];

/**
 * Whether the pins left after a first throw are a split. By USBC rule 3g the head pin is down, and
 * a pin is missing between two that stand (7-9, 3-10) or right in front of two that stand (5-6).
 * That is the same as saying the standing pins are not all linked from front to back.
 */
export function isSplit(standing: readonly boolean[]): boolean {
  const up = standing.flatMap((isUp, pin) => (isUp ? [pin] : []));
  const [first] = up;
  if (first === undefined || first === 0) return false;

  const linked = new Set([first]);
  // Every pass can link one more row, and there are only four.
  for (let pass = 0; pass < 4; pass++) {
    for (const [front, behind] of BEHIND.entries()) {
      for (const back of behind) {
        if (!standing[front] || !standing[back]) continue;
        if (linked.has(front)) linked.add(back);
        else if (linked.has(back)) linked.add(front);
      }
    }
  }
  return linked.size < up.length;
}
