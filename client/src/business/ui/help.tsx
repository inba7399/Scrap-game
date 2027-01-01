/** The rules in short, friendly pages. The long version is docs/business.md; the numbers come from the same place as in the game. */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DEEDS, RULES } from '../../../../shared/business/board.ts';
import { CHANCE, COMMUNITY } from '../../../../shared/business/cards.ts';
import { MINUTES } from '../../../../shared/business/room.ts';
import { GROUPS } from '../../../../shared/business/types.ts';
import { rupees as m, setSettings, settings } from '../store.ts';
import { Btn, closePanel, cx, snd, useFocus, Win } from './bits.tsx';
import { Built, Die, Icon } from './icons.tsx';
import { type Key, place, t, type Values } from './text.ts';

const SHORT = MINUTES.filter((n) => n > 0), dice = (a: number, b: number) => <span class="pair"><Die n={a} /><Die n={b} /></span>, strip = (g: number) => <span class="strips">{[0, 1, 2].map((i) => <i key={i} style={{ background: GROUPS[g]!.color }} />)}</span>;
const pairs = () => DEEDS.flatMap((d) => (d && d.group < 0 && d.i < d.partner ? [`${place(d.i)} + ${place(d.partner)}`] : [])).join(', ');
type Row = [pic: ComponentChildren | string, key: string, values?: () => Values];
/** Every page: its name, and cards with a picture, a headline (key) and a text (key + T). */
const PAGES: [Key, Row[]][] = [
  ['hAim', [['crown', 'hRich'], ['clock', 'hClock', () => ({ a: Math.min(...SHORT), b: Math.max(...SHORT) })], [dice(6, 5), 'hFirst'], ['coins', 'hBank']]],
  ['hTurn', [[dice(3, 4), 'hRoll'], [dice(4, 4), 'hDouble'], ['salary', 'hSalary', () => ({ m: m(RULES.go) })], ['bag', 'hTax', () => ({ a: m(RULES.perSite), b: m(RULES.perBuilding), m: m(RULES.taxMost) })], ['club', 'hCorners', () => ({ m: m(RULES.club) })]]],
  ['hBuy', [['deed', 'hFree'], ['hammer', 'hAuction', () => ({ m: m(RULES.minBid) })], ['coins', 'hRent'], [strip(1), 'hThree'], ['deed', 'hPairs', () => ({ a: pairs() })], ['question', 'hCarried']]],
  ['hBuild', [[<Built n={3} />, 'hHouses'], [strip(3), 'hEven'], ['hotel', 'hHotel'], ['house', 'hShort', () => ({ a: RULES.houses, b: RULES.hotels })], ['sell', 'hSell']]],
  ['hJail', [['jail', 'hInto'], ['coins', 'hPay', () => ({ m: m(RULES.fine) })], [dice(2, 2), 'hTry', () => ({ n: RULES.tries })], ['clock', 'hSit', () => ({ n: RULES.jailTurns })], ['deed', 'hInside']]],
  ['hTrade', [['trade', 'hDeal'], ['mortgage', 'hPawn', () => ({ p: RULES.interest * 100 })], ['coins', 'hBroke'], ['cross', 'hOut']]],
  ['hTables', []],
];
function Tables() {
  const hi = settings.value.lang === 'hi';
  return <div class="tables"><p class="plain">{t('hNoLuck')}</p>{([['forFortune', CHANCE, 1, 'fortune'], ['forFund', COMMUNITY, 0, 'fund']] as const).map(([k, l, good, c]) => <table key={k} class={c}><caption>{t(k)}</caption><tbody>{l.map((q, i) => <tr key={i} class={i % 2 === good ? 'good' : 'bad'}><th scope="row">{i + 2}</th><td>{hi ? q.text.hi : q.text.en}</td></tr>)}</tbody></table>)}</div>;
}
export function Help() {
  const ref = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), [n, set] = useState(0), [name, rows] = PAGES[n]!, last = n === PAGES.length - 1; useFocus(ref);
  useEffect(() => { if (!settings.value.seenHelp) setSettings({ seenHelp: true }); }, []); useEffect(() => { page.current?.scrollTo(0, 0); const on = ref.current?.querySelector<HTMLElement>('.tabs .on'), bar = on?.parentElement; if (on && bar) bar.scrollLeft += on.getBoundingClientRect().left - bar.getBoundingClientRect().left - (bar.clientWidth - on.offsetWidth) / 2; }, [n]);
  return (
    <Win tone="purple" title={t('howTo')} box={ref} scope cls="helpp" onClose={() => closePanel()} foot={<div class="btns two"><Btn label={t('back')} off={!n} onClick={() => set(n - 1)} /><Btn skin="green" label={t(last ? 'gotIt' : 'next')} first onClick={() => (last ? closePanel() : set(n + 1))} /></div>}>
      <nav class="tabs" role="tablist">{PAGES.map(([k], i) => <button key={k} type="button" role="tab" aria-selected={i === n} class={cx(i === n && 'on')} data-nav onClick={() => { snd('click'); set(i); }}>{t(k)}</button>)}</nav>
      <div class="page scroll" ref={page} key={name}>{rows.length ? <ul class="facts2">{rows.map(([pic, k, v]) => <li key={k}><span class="pic">{typeof pic === 'string' ? <Icon n={pic} /> : pic}</span><div><h4>{t(k as Key, v?.())}</h4><p>{t(`${k}T` as Key, v?.())}</p></div></li>)}</ul> : <Tables />}</div>
    </Win>
  );
}
