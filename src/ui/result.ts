function wordsFor(fallen: number): string {
  if (fallen === 10) return 'Strike!';
  return fallen === 0 ? 'Missed!' : `${fallen} down`;
}

/** Announces how many pins fell. */
export function createResult(element: HTMLElement) {
  return {
    show: (standing: boolean[]) => {
      element.textContent = wordsFor(standing.filter((up) => !up).length);
    },
    clear: () => element.replaceChildren(),
  };
}
