/// <reference types="vite/client" />
import manifest from '../../assets/sfx/manifest.json';
import { audio } from '../config/audio';
import type { Settings } from '../settings';
import { type Channel, channelOf, EVENTS, type Loop, LOOPS, type SoundEvent } from './events';
import { readManifest } from './manifest';
import type { Samples } from './synth';

/** Every file in the folder. The build only ships files that are asked for like this. */
const FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../assets/sfx/*.{ogg,mp3,wav,m4a,flac}', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
  ).map(([path, address]) => [path.split('/').at(-1) ?? path, address]),
);

/** How one sound is played. */
interface Play {
  /** 0 to 1. */
  volume?: number;
  /** 1 is as recorded, 2 is an octave higher. */
  pitch?: number;
  /** -1 is left, 1 is right. */
  side?: number;
  /** Seconds to wait first. */
  after?: number;
  /** Not played when this many of the same sound are still going. */
  voices?: number;
}

const isLoop = (event: SoundEvent): event is Loop => (LOOPS as readonly string[]).includes(event);

/** What the player hears. Loudness is not a straight line, so half a slider should be half of this. */
const loudness = (volume: number) => volume ** 2;

/**
 * Plays sounds by name. Browsers only allow sound after the player has pressed something, so nothing
 * is made or played until `wake` is called from there.
 */
export function createSound() {
  let context: AudioContext | null = null;
  let channels: Record<Channel, GainNode> | null = null;
  let ducker: GainNode | null = null;
  let volumes: Record<Channel, number> = { music: 0, effects: 0, ambience: 0 };
  let isDucked = false;
  /** Every take of each sound. */
  const buffers = new Map<SoundEvent, AudioBuffer[]>();
  const playing = new Map<SoundEvent, number>();
  /** How loud each loop should be, also before it is ready. */
  const levels = new Map<Loop, number>();
  const loops = new Map<Loop, { source: AudioBufferSourceNode; gain: GainNode }>();

  const glide = (param: AudioParam, value: number, time: number) => {
    if (context) param.setTargetAtTime(value, context.currentTime, time);
  };

  const applyVolumes = () => {
    if (!channels) return;
    for (const channel of ['music', 'effects', 'ambience'] as const) {
      glide(channels[channel].gain, loudness(volumes[channel]), audio.glide);
    }
  };

  const applyDuck = () => {
    if (ducker) glide(ducker.gain, isDucked ? audio.duck.level : 1, audio.duck.time);
  };

  /** Starts a sound and returns the parts that can still be changed. */
  function start(context: AudioContext, event: SoundEvent, buffer: AudioBuffer, side: number) {
    const source = new AudioBufferSourceNode(context, { buffer, loop: isLoop(event) });
    const gain = new GainNode(context, { gain: 0 });
    const output = channels?.[channelOf(event)];
    if (output)
      source
        .connect(gain)
        .connect(new StereoPannerNode(context, { pan: side }))
        .connect(output);
    return { source, gain };
  }

  const applyLevel = (event: Loop) => {
    const buffer = buffers.get(event)?.[0];
    if (!context || !buffer) return;
    let loop = loops.get(event);
    if (!loop) {
      if (!levels.get(event)) return;
      loop = start(context, event, buffer, 0);
      loop.source.start();
      loops.set(event, loop);
    }
    glide(loop.gain.gain, levels.get(event) ?? 0, audio.glide);
  };

  const ready = (event: SoundEvent, takes: AudioBuffer[]) => {
    buffers.set(event, takes);
    if (isLoop(event)) applyLevel(event);
  };

  /** Loads the recordings, and makes the rest. */
  async function load(context: AudioContext) {
    const { addresses, problems } = readManifest(manifest, FILES);
    for (const problem of problems) console.warn(`assets/sfx/manifest.json: ${problem}`);
    const missing: SoundEvent[] = [];
    await Promise.all(
      EVENTS.map(async (event) => {
        const loading = (addresses[event] ?? []).map(async (address) => {
          const file = await fetch(address);
          return context.decodeAudioData(await file.arrayBuffer());
        });
        const takes = (await Promise.allSettled(loading)).flatMap((take) => {
          if (take.status === 'fulfilled') return [take.value];
          console.warn(`A recording for "${event}" cannot be played.`, take.reason);
          return [];
        });
        if (takes.length > 0) ready(event, takes);
        else missing.push(event);
      }),
    );
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<{ event: SoundEvent; samples: Samples }>) => {
      const { samples } = data;
      const buffer = context.createBuffer(1, samples.data.length, samples.rate);
      buffer.copyToChannel(samples.data, 0);
      ready(data.event, [buffer]);
      missing.splice(missing.indexOf(data.event), 1);
      if (missing.length === 0) worker.terminate();
    };
    worker.postMessage(missing);
  }

  return {
    /** Call from a click, a tap or a key. Can be called again at any time. */
    wake: () => {
      if (!context) {
        context = new AudioContext();
        // Ten pins at once would be far too loud. This presses the loudest moments down.
        const limiter = new DynamicsCompressorNode(context, { threshold: -14, ratio: 8 });
        // Browsers make it louder again afterwards, so this bends whatever is left over under 1.
        const half = new GainNode(context, { gain: 0.5 });
        const curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(i / 256 - 2));
        const ceiling = new WaveShaperNode(context, { curve });
        limiter.connect(half).connect(ceiling).connect(context.destination);
        const channel = () => new GainNode(context as AudioContext, { gain: 0 });
        channels = { music: channel(), effects: channel(), ambience: channel() };
        ducker = new GainNode(context);
        channels.music.connect(ducker).connect(limiter);
        channels.effects.connect(limiter);
        channels.ambience.connect(limiter);
        applyVolumes();
        applyDuck();
        void load(context);
      }
      if (context.state !== 'running') void context.resume();
    },

    /** Goes quiet while nobody is looking at the page, and comes back afterwards. */
    rest: (isHidden: boolean) => {
      if (context) void (isHidden ? context.suspend() : context.resume());
    },

    /** False until the player has pressed something that the browser accepts. */
    get isPlaying(): boolean {
      return context?.state === 'running';
    },

    setVolumes: ({ music, effects, ambience }: Pick<Settings, Channel>) => {
      volumes = { music, effects, ambience };
      applyVolumes();
    },

    /** Turns the music down while something exciting happens. */
    duck: (wanted: boolean) => {
      if (wanted === isDucked) return;
      isDucked = wanted;
      applyDuck();
    },

    play: (event: Exclude<SoundEvent, Loop>, options: Play = {}) => {
      const { volume = 1, pitch = 1, side = 0, after = 0, voices = 4 } = options;
      const takes = buffers.get(event) ?? [];
      const buffer = takes[Math.floor(Math.random() * takes.length)];
      const count = playing.get(event) ?? 0;
      if (!context || !buffer || context.state !== 'running' || count >= voices) return;
      const { source, gain } = start(context, event, buffer, side);
      gain.gain.value = volume;
      source.playbackRate.value = pitch;
      playing.set(event, count + 1);
      source.onended = () => playing.set(event, (playing.get(event) ?? 1) - 1);
      source.start(context.currentTime + after);
    },

    /** Sets how loud a loop is and how fast it runs. It can be called every frame. */
    loop: (event: Loop, volume: number, pitch = 1) => {
      if (levels.get(event) !== volume) {
        levels.set(event, volume);
        applyLevel(event);
      }
      const rate = loops.get(event)?.source.playbackRate;
      if (rate && Math.abs(rate.value - pitch) > 0.01) glide(rate, pitch, audio.glide);
    },
  };
}

export type Sound = ReturnType<typeof createSound>;
