/** The sound is worked out beside the page, not in it: a new noise or the next line of music never costs a picture. */
import { piece } from './noises.ts';

const me = self as unknown as Worker;
me.onmessage = (e: MessageEvent<string>) => { const p = piece(e.data); me.postMessage(p, p.right ? [p.left.buffer, p.right.buffer] : [p.left.buffer]); };
