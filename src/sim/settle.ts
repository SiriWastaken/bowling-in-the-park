import { physics } from '../config/physics';

/** How long a throw has been going, and how long it has been still. */
export interface Settle {
  quiet: number;
  total: number;
}

export const startSettle = (): Settle => ({ quiet: 0, total: 0 });

/** Any movement starts the quiet time over. */
export const trackSettle = (settle: Settle, moving: boolean, seconds: number): Settle => ({
  quiet: moving ? 0 : settle.quiet + seconds,
  total: settle.total + seconds,
});

export const hasSettled = ({ quiet, total }: Settle): boolean =>
  quiet >= physics.settle.quietTime || total >= physics.settle.timeLimit;
