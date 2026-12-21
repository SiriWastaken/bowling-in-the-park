import type { Course } from './course';
import { makeCourse } from './generate';
import { checkCourse } from './solve';

const FRAMES = 10;
/** About half of the hardest courses pass, so this many failing in a row all but never happens. */
const TRIES = 20;

/** The courses for one game. They are made ahead of time, a little in every drawn frame. */
export function createPlan(seed: number) {
  const courses: Course[] = [];
  let attempt = 0;
  let trial: { course: Course; check: ReturnType<typeof checkCourse> } | null = null;

  /** Does about a thousandth of a second of work, if there is any left. */
  const work = () => {
    const frame = courses.length;
    if (frame >= FRAMES) return;
    if (!trial) {
      const course = makeCourse(seed, frame, attempt);
      // What is left after giving up is the bonus, which never blocks the lane.
      if (attempt === TRIES) {
        courses.push(course.slice(0, 1));
        attempt = 0;
        return;
      }
      trial = { course, check: checkCourse(course) };
    }
    const { done, value } = trial.check.next();
    if (!done) return;
    if (value) courses.push(trial.course);
    attempt = value ? 0 : attempt + 1;
    trial = null;
  };

  return {
    work,
    /** The course for a frame, counting from 0. Finishes the work right away if it has to. */
    courseFor: (frame: number): Course => {
      while (!courses[frame]) work();
      return courses[frame];
    },
    /** Gives the memory of an unfinished check back. */
    dispose: () => {
      trial?.check.return(false);
      trial = null;
    },
  };
}
