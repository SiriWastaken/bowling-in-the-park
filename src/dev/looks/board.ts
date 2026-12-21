import { clay } from './clay';
import { comic } from './comic';
import type { Look } from './look';
import { paper } from './paper';

/** What the pictures do not say by themselves. */
const LOOKS: { key: string; name: string; look: Look; mood: string; notes: [string, string][] }[] =
  [
    {
      key: 'comic',
      name: '1. Sunday Comic',
      look: comic,
      mood: 'Loud, quick and funny, like the back page of an old newspaper. Everything reads at a glance, also on a small phone.',
      notes: [
        ['Lines', 'Thick ink around everything'],
        ['Shading', 'One hard step that breaks up into printed dots'],
        ['Shapes', 'Puffy, with pen strokes for shine and folds'],
        ['Light', 'High noon with a sunburst behind the machine'],
      ],
    },
    {
      key: 'clay',
      name: '2. Modelling Clay',
      look: clay,
      mood: 'Soft, cozy and handmade, like a film shot one frame at a time on a kitchen table.',
      notes: [
        ['Lines', 'None. Things stand apart by light and shadow'],
        ['Shading', 'Smooth, with a warm glow at the edge of the shadow'],
        ['Shapes', 'Rolled, stacked and pressed, never quite even'],
        ['Light', 'A low morning sun and long shadows'],
      ],
    },
    {
      key: 'paper',
      name: '3. Cut Paper',
      look: paper,
      mood: 'Calm and a bit magical, like a pop-up book. The sky does a lot of the work.',
      notes: [
        ['Lines', 'Pale, where the scissors went through'],
        ['Shading', 'Two flat steps, with the grain of paper'],
        ['Shapes', 'Flat sheets in layers, each with its own shadow'],
        ['Light', 'Sunset, in rings of colored paper'],
      ],
    },
  ];

function make(tag: string, className = '', ...children: (Node | string)[]) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  return element;
}

function picture(look: string, view: string, title: string) {
  const frame = document.createElement('iframe');
  frame.src = `look.html?look=${look}&view=${view}`;
  frame.title = title;
  frame.className = view;
  return frame;
}

const strip = (className: string, colors: string[]) =>
  make(
    'div',
    className,
    ...colors.map((color) => {
      const patch = make('span');
      patch.style.background = color;
      patch.title = color;
      return patch;
    }),
  );

function paletteOf({ settings }: Look): string[] {
  const { machine, lane, ball, pin, ink } = settings;
  return [
    machine?.shell,
    machine?.ribbon,
    lane?.boards[0],
    lane?.body,
    lane?.gutter,
    ball?.body,
    pin?.body,
    ink,
  ].filter((color) => color !== undefined);
}

document
  .querySelector('main')
  ?.append(
    ...LOOKS.map(({ key, name, look, mood, notes }) =>
      make(
        'section',
        'look',
        picture(key, 'lane', `${name}, down the lane`),
        make(
          'div',
          'close',
          picture(key, 'machine', `${name}, the machine`),
          picture(key, 'pieces', `${name}, the ball and the pins`),
        ),
        strip('palette', paletteOf(look)),
        make(
          'div',
          'words',
          make(
            'div',
            '',
            make('h2', '', name),
            make('p', '', mood),
            make('p', '', 'From shadow to light:'),
            strip('ramp', look.settings.ramp?.steps ?? []),
          ),
          make(
            'dl',
            '',
            ...notes.flatMap(([word, meaning]) => [make('dt', '', word), make('dd', '', meaning)]),
          ),
        ),
      ),
    ),
  );
