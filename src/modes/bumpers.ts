import { Classic } from './classic';

/** Ordinary bowling without gutter balls. */
export class Bumpers extends Classic {
  override readonly hasBumpers = true;

  override again(): Bumpers {
    return new Bumpers(this.newPlayers());
  }
}
