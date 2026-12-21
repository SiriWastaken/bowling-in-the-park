import { feel } from '../config/feel';

const smooth = (share: number) => {
  const x = Math.min(1, Math.max(0, share));
  return x * x * (3 - 2 * x);
};

/** How fast time runs in slow motion, this many seconds after the pins are hit. 1 is normal. */
export function paceAt(sinceHit: number): number {
  const { speed, lead, hold, recover } = feel.slow;
  const slowing = smooth((sinceHit + lead) / lead);
  const recovering = smooth((sinceHit - hold) / recover);
  return 1 - (1 - speed) * (slowing - recovering);
}
