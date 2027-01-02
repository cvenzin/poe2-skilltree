import type { Bonus } from './kalguur';
import { isOverride } from './desecration';
import { abyssal, kalguuran, keystoneArt, tones } from './emblems';

const emblems = new Map(Object.entries({ ...kalguuran, ...abyssal }));
const star = ['star', 'sun', 'M12 1L15 9 23 12 15 15 12 23 9 15 1 12 9 9Z'] as const;

export function iconFor(bonus: Bonus) {
  if (isOverride(bonus)) return { shape: 'desecrated', color: tones.wild,
    path: 'M12 1L16 8 23 5 20 16 12 23 4 16 1 5 8 8ZM5 11Q12 6 19 11Q12 22 5 11ZM12 9L10 12 12 15 14 12Z' };
  const file = keystoneArt.get(bonus.name);
  if (file) return { shape: file, url: import.meta.env.BASE_URL + 'jewels/effects/' + file + '.webp' };
  const [shape, tone, path] = emblems.get(bonus.name)
    ?? (/mana/i.test(bonus.stats.join(' ')) ? abyssal['Creature of Magic'] : star);
  return { shape, color: tones[tone], path };
}

// The panel and Pixi use the same artwork. Concentrate colour in the rim
// and keep the field behind the bright silhouette dark even at small sizes.
export function paintIcon(canvas: HTMLCanvasElement, bonus: Bonus) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { path, color } = iconFor(bonus);
  if (!path) return;
  const r = canvas.width / 2;
  ctx.save();
  ctx.clearRect(0, 0, r * 2, r * 2);
  ctx.translate(r, r);
  const metal = ctx.createLinearGradient(0, -r, 0, r);
  for (const [i, c] of ['#fff2af','#bb8953','#39261a','#d69952','#ffdaa1'].entries()) metal.addColorStop(i / 4, c);
  const glass = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  glass.addColorStop(0, '#080b1b');
  glass.addColorStop(.55, '#111125');
  glass.addColorStop(.8, color);
  glass.addColorStop(.94, '#0a0810');
  for (const [radius, fill] of [[1, metal], [.93, glass]] as const) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * r, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  const enamel = ctx.createLinearGradient(-r * .3, -r, r * .3, r);
  enamel.addColorStop(0, '#ffffff');
  enamel.addColorStop(.46, '#fff6db');
  enamel.addColorStop(1, color);
  ctx.scale(r / 15.5, r / 15.5);
  ctx.translate(-12, -12);
  const motif = new Path2D(path);
  ctx.strokeStyle = '#0b0816';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke(motif);
  ctx.fillStyle = enamel;
  ctx.fill(motif, 'evenodd');
  ctx.restore();
}
