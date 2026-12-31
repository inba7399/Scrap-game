/** The four emotes, in the order of the number sent with { t: 'emote', n }. The renderer can turn `svg` into a texture for the bubble over a racer. */
const face = (inside: string, fill = '#ffcf5a') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="64" height="64"><g stroke="#0d0f17" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none"><path fill="${fill}" d="M9 3h14l6 6v14l-6 6H9l-6-6V9z"/>${inside}</g></svg>`;
export const EMOTES: { name: string; svg: string }[] = [
  { name: 'Ha ha', svg: face('<path d="M8 11l4 2-4 2M24 11l-4 2 4 2"/><path fill="#7c1f1a" d="M9 18h14c0 5-3 8-7 8s-7-3-7-8z"/>') },
  { name: 'Grr', svg: face('<path d="M7 10l6 3M25 10l-6 3M10 15v1M22 15v1"/><path fill="#fff4dc" d="M9 20h14v5H9zM13 20v5M16 20v5M19 20v5"/>', '#ff6a4a') },
  { name: 'Nice', svg: face('<path fill="#fff4dc" d="M9 15h3l4-8c3 0 3 1 3 3l-1 3h5c2 0 2 1 2 3l-2 7c-1 1-1 2-3 2h-8l-3-1z"/>', '#6fd0b8') },
  { name: 'Oops', svg: face('<circle cx="11" cy="13" r="2.6" fill="#fff"/><circle cx="21" cy="13" r="2.6" fill="#fff"/><path d="M10 23c2-3 3 1 5-1s3-1 4 0 2 1 3-1"/>', '#e6dcc4') },
];
