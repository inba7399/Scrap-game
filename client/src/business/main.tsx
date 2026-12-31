/** Indian Business, opened by boot.ts. The title comes first; the table and the sound follow by themselves. */
import { Session } from './session.ts';
import * as store from './store.ts';
import { mount } from './ui/ui.tsx';

const session = new Session(), q = new URLSearchParams(location.search);
mount(document.getElementById('ui')!);
void import('./audio.ts').then((m) => session.hear(m.sound)).catch((e) => console.warn('no sound:', e));
const debug = import.meta.env.DEV || q.has('debug'); if (debug && q.has('auto')) session.auto = true;
void session.start(document.getElementById('view') as HTMLCanvasElement, async () => {
  const table = new (await import('./view/table.ts')).Table(); if (debug) Object.assign(window, { game: session, store, table }); return table;
});
