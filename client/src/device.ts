/** Phones and tablets get the same game with less work behind it, so they stay cool. A PC never comes through here. */
import { Pace } from './pace.ts';

const ua = navigator.userAgent;
/** A finger is the main pointer. The names catch phones with a Bluetooth mouse, and iPads that call themselves a Mac. */
export const handheld = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const tablet = handheld && Math.min(screen.width, screen.height) >= 600;
/** The "turn your phone" page covers everything. */
const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
export const covered = () => upright.matches;
export const pace = new Pace();
