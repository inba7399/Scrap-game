/** Sheet-metal plates as nine-slice pictures: cut corners, ink outline, rivets, a little rust. Drawn once, stretched by CSS. */
const INK = '#0d0f17';
interface Look { fill: string; hi: string; lo: string; rivet?: string; rust?: string; lip?: string; cut?: number; ink?: number }
function plate({ fill, hi, lo, rivet, rust, lip, cut = 11, ink = 5 }: Look): string {
  const S = 96, m = ink / 2, b = S - m - (lip ? 9 : 0);
  const shape = (l: number, t: number, r: number, d: number, c: number) => `M${l + c} ${t}L${r - c * 0.8} ${t + 0.6}L${r} ${t + c}L${r - 0.5} ${d - c * 1.1}L${r - c} ${d}L${l + c * 0.9} ${d - 0.5}L${l} ${d - c}L${l + 0.6} ${t + c * 0.9}Z`;
  const rv = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3.7" fill="${INK}"/><circle cx="${x}" cy="${y}" r="2.6" fill="${rivet}"/><circle cx="${x - 0.8}" cy="${y - 0.9}" r="1" fill="#fff" opacity=".55"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">`
    + (lip ? `<path d="${shape(m, m + 9, S - m, S - m, cut)}" fill="${lip}" stroke="${INK}" stroke-width="${ink}" stroke-linejoin="round"/>` : '')
    + `<path d="${shape(m, m, S - m, b, cut)}" fill="${fill}" stroke="${INK}" stroke-width="${ink}" stroke-linejoin="round"/>`
    + (rust ? `<path d="M${ink} ${b - 21}l4 3 2 6 5 1 1 5 5 3-1 3H${ink + cut}L${ink} ${b - cut - 1}Z" fill="${rust}"/>` : '')
    + `<path d="M${ink + 1.4} ${b - cut - 2}V${ink + cut * 0.75}L${ink + cut * 0.75} ${ink + 1.2}H${S - ink - cut}" fill="none" stroke="${hi}" stroke-width="2"/>`
    + `<path d="M${S - ink - 1.4} ${ink + cut + 2}V${b - cut - 1}L${S - ink - cut + 1} ${b - ink * 0.5 - 1.6}H${ink + cut}" fill="none" stroke="${lo}" stroke-width="3"/>`
    + (rivet ? rv(15, 15) + rv(S - 15, 15) + rv(15, b - 13) + rv(S - 15, b - 13) : '') + '</svg>';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const LOOKS: Record<string, string> = {
  steel: plate({ fill: '#2b3444', hi: '#4b5a70', lo: '#1b212d', rivet: '#8f9aa6', rust: '#7a4128' }),
  dark: plate({ fill: '#1c2231', hi: '#38445a', lo: '#12151f', cut: 8, ink: 4 }),
  paper: plate({ fill: '#eadfc6', hi: '#fff8e6', lo: '#bfae8b', rivet: '#8f9aa6', cut: 9 }),
  wood: plate({ fill: '#8a5a34', hi: '#b98350', lo: '#5d3a20', rivet: '#b9c0c6', cut: 7 }),
  go: plate({ fill: '#ffb52e', hi: '#ffe39a', lo: '#dd8f17', lip: '#9a5a12', cut: 9 }),
  btn: plate({ fill: '#4a5a6c', hi: '#8293a3', lo: '#37434f', lip: '#222a35', cut: 9 }),
  teal: plate({ fill: '#3f8780', hi: '#86c9bd', lo: '#2d645f', lip: '#1b3f3d', cut: 9 }),
  bad: plate({ fill: '#b23a26', hi: '#ea7f5f', lo: '#86281a', lip: '#531812', cut: 9 }),
};
export function installPlates() {
  if (document.getElementById('plates')) return;
  const e = document.createElement('style'); e.id = 'plates';
  e.textContent = `:root{${Object.entries(LOOKS).map(([k, v]) => `--p-${k}:${v}`).join(';')}}`;
  document.head.append(e);
}
