/** Makes an element with a class, and text or children. Text is never read as HTML. */
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  made.className = className;
  made.append(...children);
  return made;
}

/** An element that carries a table role, so screen readers get a table whatever the layout does. */
export function part(role: string, className: string, ...children: (Node | string)[]) {
  const made = element('div', className, ...children);
  made.setAttribute('role', role);
  return made;
}
