import type { Outcome } from '../rules/match';
import { pinSpots } from '../sim/layout';

const SVG = 'http://www.w3.org/2000/svg';

/** The ten pins seen from the player's side. Standing pins are filled in. */
function drawPins(standing: boolean[]): SVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '-0.6 -0.12 1.2 1.04');
  svg.setAttribute('aria-hidden', 'true');
  const spots = pinSpots();
  const farthest = Math.min(...spots.map(({ z }) => z));
  spots.forEach(({ x, z }, i) => {
    const pin = document.createElementNS(SVG, 'circle');
    pin.setAttribute('cx', String(x));
    pin.setAttribute('cy', String(z - farthest));
    pin.setAttribute('r', '0.1');
    pin.classList.toggle('standing', standing[i]);
    svg.append(pin);
  });
  return svg;
}

function wordsFor({ call, pins }: Outcome): string {
  switch (call) {
    case 'strike':
      return 'Strike!';
    case 'spare':
      return 'Spare!';
    case 'split':
      return 'Split!';
    case 'miss':
      return 'Missed!';
    case 'open':
      return `${pins} down`;
  }
}

/** Announces what a throw did. */
export function createResult(element: HTMLElement) {
  return {
    show: (outcome: Outcome, standing: boolean[]) => {
      const words = document.createElement('div');
      words.textContent = wordsFor(outcome);
      element.replaceChildren(words, drawPins(standing));
      if (outcome.points === 0) return;
      const bonus = document.createElement('div');
      bonus.className = 'extra';
      bonus.textContent = `+${outcome.points}`;
      element.append(bonus);
    },
    clear: () => element.replaceChildren(),
  };
}
