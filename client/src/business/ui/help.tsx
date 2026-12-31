/** The rules in short, friendly words. The long version is docs/business.md; the numbers come from the same place as in the game. */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { RULES } from '../../../../shared/business/board.ts';
import { CHANCE, COMMUNITY } from '../../../../shared/business/cards.ts';
import { MINUTES } from '../../../../shared/business/room.ts';
import { GROUPS } from '../../../../shared/business/types.ts';
import { rupees, setSettings, settings } from '../store.ts';
import { Btn, closePanel, cx, Head, snd, useFocus } from './bits.tsx';
import { Built, Die, Icon, type IconName, Token } from './icons.tsx';

const M = rupees, PART = `${Math.round(RULES.interest * 100)}%`, N = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five'][n] ?? String(n), SHORT = MINUTES.filter((m) => m > 0);
const I = ({ n, c }: { n: IconName; c?: string }) => <span class="pic" style={{ color: c }}><Icon n={n} /></span>;
const Card = ({ pic, t, children }: { pic: ComponentChildren; t: string; children: ComponentChildren }) => <li>{pic}<div><h4>{t}</h4><p>{children}</p></div></li>;
const Dice = ({ a, b }: { a: number; b: number }) => <span class="pic dice"><Die n={a} /><Die n={b} /></span>;
const Strip = ({ g, n = 3 }: { g: number; n?: number }) => <span class="pic strip" style={{ '--g': GROUPS[g]!.color }}>{[0, 1, 2].map((i) => <i key={i} class={i < n ? 'on' : ''} />)}</span>;
const TABS: { v: string; t: string; body: () => ComponentChildren }[] = [
  { v: 'aim', t: 'The goal', body: () => <ul class="cards">
    <Card pic={<I n="crown" c="#b8811c" />} t="Be the richest">Buy cities and companies, take rent, trade well. The last one who is not bankrupt wins.</Card>
    <Card pic={<I n="clock" c="#22384f" />} t="Or play against the clock">With {Math.min(...SHORT)} to {Math.max(...SHORT)} minutes everybody starts with two deeds, already paid for. When time is up, the richest wins: cash, deeds and buildings together.</Card>
    <Card pic={<Dice a={6} b={5} />} t="Who begins?">Everybody throws once. The highest throw begins.</Card>
    <Card pic={<I n="bank" c="#22384f" />} t="The bank">The computer is the bank. It counts for you and never makes a mistake.</Card>
  </ul> },
  { v: 'turn', t: 'Your turn', body: () => <ul class="cards">
    <Card pic={<Dice a={3} b={4} />} t="Throw and walk">Throw both dice, walk that far, and do what the space says.</Card>
    <Card pic={<Dice a={4} b={4} />} t="A double">Two equal dice: throw again. But the third double in a row takes you straight to jail.</Card>
    <Card pic={<I n="star" c="#2f8f4e" />} t="GO">Walk past GO or stop on it: the bank gives you {M(RULES.go)}.</Card>
    <Card pic={<I n="bank" c="#8a5a1c" />} t="Taxes">Income Tax: {M(RULES.perSite)} for each deed you own. Wealth Tax: {M(RULES.perBuilding)} for each house and hotel. Never more than {M(RULES.taxMost)}.</Card>
    <Card pic={<I n="crown" c="#b8343a" />} t="Club and Rest House">On the Club you give every player {M(RULES.club)}. On the Rest House every player gives you {M(RULES.rest)}.</Card>
  </ul> },
  { v: 'buy', t: 'Buying and rent', body: () => <ul class="cards">
    <Card pic={<I n="deeds" c="#9c1c3f" />} t="Free? Buy it">Throw the dice, stop on a free city or company, and you may buy it at the printed price.</Card>
    <Card pic={<I n="star" c="#c9641f" />} t="Carried there by a card?">Then a free place is not for sale: you cannot buy it, and there is no auction. Rent to an owner is due as always.</Card>
    <Card pic={<I n="hammer" c="#8a4b2a" />} t="Or it is auctioned">If you do not want it or cannot pay, everybody can bid for it, you too. The first bid is at least {M(RULES.minBid)}.</Card>
    <Card pic={<I n="coins" c="#b8811c" />} t="Rent">Who stops on your deed pays you the rent on the card, by itself.</Card>
    <Card pic={<Strip g={1} />} t="A whole colour">Own all three cities of a colour: double rent on those without buildings.</Card>
    <Card pic={<I n="games" c="#34506e" />} t="Companies are pairs">Railways and City Bus, Airways and Motor Boat, Electric Company and Water Works. Own both and both earn more.</Card>
  </ul> },
  { v: 'build', t: 'Building', body: () => <ul class="cards">
    <Card pic={<span class="pic built3"><Built n={1} /><Built n={2} /><Built n={3} /></span>} t="Houses">First get all three cities of a colour. Then build, in your own turn. Green is one house, red is two, both together are three.</Card>
    <Card pic={<Strip g={4} n={2} />} t="Build evenly">A second house only when every city of that colour you own has one, and so on.</Card>
    <Card pic={<span class="pic"><Built n={4} /></span>} t="Hotel">Three houses on all three cities? Then the next step is the hotel, the highest rent of all.</Card>
    <Card pic={<I n="bank" c="#22384f" />} t="The bank can run out">There are only {RULES.houses} houses and {RULES.hotels} hotels.</Card>
    <Card pic={<I n="minus" c="#9c1c3f" />} t="Giving back">The bank takes buildings back for half of what they cost, evenly again. A hotel turns back into three houses.</Card>
  </ul> },
  { v: 'jail', t: 'Jail', body: () => <ul class="cards">
    <Card pic={<I n="bars" c="#22384f" />} t="How you get there">By stopping on Go to Jail, by a card, or by a third double. You get no money for GO on the way.</Card>
    <Card pic={<I n="coins" c="#b8811c" />} t={`Pay ${M(RULES.fine)}`}>At the start of your turn. Then throw and walk as usual.</Card>
    <Card pic={<Dice a={2} b={2} />} t="Or throw a double">You have {N(RULES.tries)} throws in each turn. A double sets you free and you walk that far.</Card>
    <Card pic={<I n="clock" c="#22384f" />} t="Or wait">After {N(RULES.jailTurns)} turns in jail you walk free without paying.</Card>
    <Card pic={<I n="deeds" c="#9c1c3f" />} t="Business goes on">In jail you can still build, trade and bid, but you get only half the rent.</Card>
  </ul> },
  { v: 'trade', t: 'Trade and debt', body: () => <ul class="cards">
    <Card pic={<I n="trade" c="#1f7f86" />} t="Trade">In your own turn, offer anybody deeds and money for deeds and money. Any price is fine if you both like it. A city goes with its buildings. You have a few offers in each turn.</Card>
    <Card pic={<I n="bank" c="#22384f" />} t="Mortgage">The bank lends you half the price of a deed without buildings. It brings no rent until you pay that back plus {PART}.</Card>
    <Card pic={<I n="deeds" c="#9c1c3f" />} t="A mortgaged deed changes hands">The new owner pays the bank {PART} at once. Until the end of their next turn they can lift it without paying {PART} again.</Card>
    <Card pic={<I n="coins" c="#b8811c" />} t="Not enough money?">Give back buildings, mortgage or trade until you can pay. The game shows you what brings how much.</Card>
    <Card pic={<span class="pic"><Token t={0} /></span>} t="Bankrupt">If everything together is not enough you are out. What you own goes to the one you owe. If that is the bank, your deeds are auctioned.</Card>
  </ul> },
  { v: 'cards', t: 'Chance and Community', body: () => <div class="lists"><p class="plain">No lucky draw: the total of the dice that brought you there decides. On <b>Chance</b> odd is good, on <b>Community</b> even is good.</p>
    {([['Chance', CHANCE, 1], ['Community', COMMUNITY, 0]] as const).map(([t, l, good]) => <table key={t} class={t.toLowerCase()}><caption>{t}</caption><tbody>{l.map((c, i) => <tr key={i} class={i % 2 === good ? 'good' : 'bad'}><th scope="row">{i + 2}</th><td>{c.text}</td></tr>)}</tbody></table>)}</div> },
];
export function Help() {
  const ref = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), [tab, set] = useState(0), last = tab === TABS.length - 1; useFocus(ref);
  useEffect(() => { if (!settings.value.seenHelp) setSettings({ seenHelp: true }); }, []);
  useEffect(() => { page.current?.scrollTo(0, 0); ref.current?.querySelector('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [tab]);
  return (
    <div class="card helpp" ref={ref} data-scope role="dialog" aria-label="How to play">
      <header class="phead"><Head text="How to play" /><Btn icon="cross" label="Close" bare back onClick={() => closePanel()} /></header>
      <nav class="tabs" role="tablist">{TABS.map((t, i) => <button key={t.v} type="button" role="tab" aria-selected={tab === i} class={cx(tab === i && 'on')} data-nav onClick={() => { snd('click'); set(i); }}>{t.t}</button>)}</nav>
      <div class="page scroll" ref={page} key={tab}>{TABS[tab]!.body()}</div>
      <footer class="btns two"><Btn icon="left" label="Back" off={!tab} onClick={() => set(tab - 1)} /><Btn skin="gold" icon={last ? 'check' : 'right'} label={last ? 'Got it' : 'Next'} first onClick={() => (last ? closePanel() : set(tab + 1))} /></footer>
    </div>
  );
}
