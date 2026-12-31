/** Where the server is, and which game a room code belongs to. Small on purpose: the game-selection window loads this without the race. */
export const wsBase = () => (import.meta.env?.VITE_SERVER_URL as string | undefined) ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
/** null: no such room. Throws when the server cannot be reached. */
export async function findRoom(code: string): Promise<'kart' | 'stampede' | 'business' | null> {
  const r = await fetch(wsBase().replace(/^ws/, 'http').replace(/\/ws$/, '') + '/find/' + encodeURIComponent(code.trim().toUpperCase()), { cache: 'no-store' });
  if (r.status === 404) return null; if (!r.ok) throw new Error('server ' + r.status); return ((await r.json()) as { game: 'kart' | 'stampede' | 'business' }).game;
}
