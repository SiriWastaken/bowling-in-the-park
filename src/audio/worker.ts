import type { SoundEvent } from './events';
import { makePlaceholder } from './placeholders';

/** Makes the stand-ins away from the page, since the music alone takes longer than many frames. */
onmessage = ({ data: events }: MessageEvent<SoundEvent[]>) => {
  for (const event of events) {
    const samples = makePlaceholder(event);
    postMessage({ event, samples }, { transfer: [samples.data.buffer] });
  }
};
