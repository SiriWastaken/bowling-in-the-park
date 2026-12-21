import { physics } from '../config/physics';

export interface Spot {
  x: number;
  z: number;
}

const ROWS = 4;

/** Distance from one row of pins to the next in an equilateral triangle. */
const rowDepth = () => physics.pins.spacing * Math.sin(Math.PI / 3);

/** Where the ten pins stand, in the usual order: 1 is the head pin, 7 to 10 are the back row. */
export function pinSpots(): Spot[] {
  const spots: Spot[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let i = 0; i <= row; i++) {
      spots.push({
        x: (i - row / 2) * physics.pins.spacing,
        z: -physics.lane.length - row * rowDepth(),
      });
    }
  }
  return spots;
}

/** The z where the lane stops and the pit begins. */
export const laneEnd = () => -(physics.lane.length + (ROWS - 1) * rowDepth() + physics.lane.tail);
