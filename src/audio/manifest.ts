import { EVENTS, type SoundEvent } from './events';

/**
 * Matches the list of recordings with the files that are really there. The list is written by hand,
 * so mistakes in it are collected instead of thrown, and those sounds fall back to the built-in ones.
 *
 * @param files Web addresses by file name.
 */
export function readManifest(manifest: unknown, files: Record<string, string>) {
  const addresses: Partial<Record<SoundEvent, string>> = {};
  const problems: string[] = [];
  const isList = typeof manifest === 'object' && manifest !== null && !Array.isArray(manifest);
  if (!isList) problems.push('It has to be a list of events in curly braces.');

  for (const [event, file] of Object.entries(isList ? manifest : {})) {
    const address = typeof file === 'string' && Object.hasOwn(files, file) ? files[file] : null;
    if (!(EVENTS as readonly string[]).includes(event)) {
      problems.push(`There is no event called "${event}".`);
    } else if (!address) {
      problems.push(`"${event}" asks for ${JSON.stringify(file)}, which is not in assets/sfx.`);
    } else addresses[event as SoundEvent] = address;
  }
  return { addresses, problems };
}
