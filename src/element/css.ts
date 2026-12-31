/** The element's own styles. A page sets the size on the element, and the ground with `background` or `--ikimono-ground`. */
export const CSS = [
  ":host { display: block; position: relative; aspect-ratio: 4 / 3; cursor: grab; touch-action: pan-y; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }",
  ":host(:active) { cursor: grabbing; }",
  ":host([hidden]) { display: none; }",
  ".stage { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; background: var(--ikimono-ground, linear-gradient(#3f93ae, #0d4359)); }",
  '.stage[data-ground="sky"] { background: var(--ikimono-ground, linear-gradient(#6ea8d8, #dcebf5)); }',
  '.stage[data-ground="room"] { background: var(--ikimono-ground, linear-gradient(#d9cfc0, #a99a86)); }',
  '.stage[data-ground="none"] { background: none; }',
  "img { position: absolute; inset: 12%; width: 76%; height: 76%; object-fit: contain; transition: opacity 0.3s; }",
  "canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }",
  ':host([data-view="3d"]) img { opacity: 0; }',
  "@media (prefers-reduced-motion: reduce) { img { transition: none; } }",
].join("\n");
