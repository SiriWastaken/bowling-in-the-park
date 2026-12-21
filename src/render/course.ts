import { Group } from 'three';
import { graphics } from '../config/graphics';
import type { Course } from '../obstacles/course';
import { isPresent, type Moment, type Poses } from '../sim/recording';
import { createBursts } from './burst';
import { discard, drawObstacle } from './obstacles';
import { shade } from './stage';

/** Bodies that come before the obstacles in a list of places: the ball and ten pins. */
const BEFORE = 11;

/** The color of the pieces, for each thing that can break or be picked up. */
const PIECES: Partial<Record<Course[number]['kind'], string>> = {
  crate: graphics.obstacles.crate.wood,
  fence: graphics.obstacles.fence.wood,
  star: graphics.obstacles.star.body,
  hoop: graphics.obstacles.hoop.wire,
};

/** Draws whatever is in the way, and changes it when the lane or a replay moves to another course. */
export function createCourseView(follow: (drawing: Group, moment: Moment, body: number) => void) {
  const group = new Group();
  const bursts = createBursts();
  let course: Course | null = null;
  let drawings: ReturnType<typeof drawObstacle>[] = [];
  let last: Poses | null = null;
  let time = 0;

  const change = (next: Course) => {
    for (const { group: old } of drawings) {
      group.remove(old);
      discard(old);
    }
    drawings = next.map(drawObstacle);
    drawings.forEach(({ group: made, live }, i) => {
      // The wind has to be somewhere, also when nothing moves.
      live?.(i);
      shade(made);
      group.add(made);
    });
    course = next;
    last = null;
  };

  return {
    group: new Group().add(group, bursts.group),
    /** @param still Leaves out everything that only moves to look nice. */
    update: (moment: Moment, seconds: number, still: boolean) => {
      if (moment.course !== course) change(moment.course);
      time += seconds;
      drawings.forEach(({ group: drawing, live }, i) => {
        const body = BEFORE + i;
        const isThere = isPresent(moment.to, body);
        const color = PIECES[moment.course[i]?.kind ?? 'pot'];
        if (color && !still && last && isPresent(last, body) && !isThere) {
          bursts.start(drawing.position.clone().setY(Math.max(0, drawing.position.y)), color);
        }
        drawing.visible = isThere;
        if (!isThere) return;
        follow(drawing, moment, body);
        if (!still) live?.(time + i);
      });
      last = moment.to;
      bursts.update(seconds);
    },
  };
}
