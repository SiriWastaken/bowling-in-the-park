import { obstacles } from '../config/obstacles';
import { physics } from '../config/physics';
import { type Course, FAMILIES, halfWidth, type Kind, type Obstacle } from './course';
import { between, createRandom, mixSeeds, pick, type Random, shuffle } from './random';

/** How difficult a frame is, counting frames from 0. It only ever goes up, a little at a time. */
export const budgetFor = (frame: number): number =>
  Math.floor(obstacles.budget.first + obstacles.budget.perFrame * frame);

/** What a course adds up to. */
export const costOf = (course: Course): number =>
  course.reduce((sum, { kind }) => sum + obstacles[kind].cost, 0);

/** How far from the middle of the lane something can be without sticking out. */
function reachOf(kind: Kind): number {
  // The wind blows across the whole lane, and a duck uses all of it.
  if (kind === 'fan' || kind === 'duck') return 0;
  return physics.lane.width / 2 - halfWidth(kind);
}

function place(random: Random, kind: Kind, z: number): Obstacle {
  const reach = reachOf(kind);
  return {
    kind,
    x: between(random, -reach, reach),
    z: z + between(random, -0.3, 0.3),
    side: random() < 0.5 ? -1 : 1,
    phase: random(),
  };
}

/** The kinds that can turn up in a frame and cost something, one list for each family. */
const rivalsFor = (frame: number): Kind[][] =>
  Object.values(FAMILIES)
    .map((kinds) =>
      kinds.filter((kind) => obstacles[kind].cost > 0 && obstacles[kind].from <= frame + 1),
    )
    .filter((kinds) => kinds.length > 0);

/**
 * Makes up the course for a frame, counting from 0. The same numbers always give the same course, so
 * every player gets the same one. `attempt` is for making another when the first cannot be played.
 */
export function makeCourse(seed: number, frame: number, attempt = 0): Course {
  const random = createRandom(mixSeeds(seed, frame, attempt));
  const { first, last, count } = obstacles.rows;
  const rows = shuffle(
    random,
    Array.from({ length: count }, (_, i) => -(first + ((last - first) * i) / (count - 1))),
  );
  const course = [place(random, pick(random, FAMILIES.bonus) ?? 'star', rows.pop() ?? -first)];

  const families = rivalsFor(frame);
  const dearest = Math.max(...families.flat().map((kind) => obstacles[kind].cost));
  let left = budgetFor(frame);
  while (left > 0) {
    const z = rows.pop();
    if (z === undefined) break;
    // Whatever is taken now has to leave a rest that still fits in the other rows.
    const fitting = families
      .map((kinds) =>
        kinds.filter((kind) => {
          const rest = left - obstacles[kind].cost;
          const isRepeated = course.filter((other) => other.kind === kind).length >= 2;
          return rest >= 0 && rest <= rows.length * dearest && !isRepeated;
        }),
      )
      .filter((kinds) => kinds.length > 0);
    // Picking the family first keeps every one of them equally likely.
    const kind = pick(random, pick(random, fitting) ?? []);
    if (!kind) break;
    course.push(place(random, kind, z));
    left -= obstacles[kind].cost;
  }
  return course;
}
