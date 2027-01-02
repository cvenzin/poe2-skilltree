import { useCallback } from 'react';
import { iconFor, paintIcon } from '../../jewels/icons';
import type { Bonus } from '../../jewels/kalguur';

const urls = new WeakMap<Bonus, string>();

export default function BonusIcon({ bonus }: Readonly<{ bonus: Bonus }>) {
  const paint = useCallback((el: HTMLImageElement | null) => {
    if (!el) return;
    let url = urls.get(bonus);
    if (!url) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      paintIcon(canvas, bonus);
      url = canvas.toDataURL();
      urls.set(bonus, url);
    }
    el.src = url;
  }, [bonus]);
  const { url } = iconFor(bonus);
  return url ? <img className="tj-icon" src={url} alt="" />
    : <img className="tj-icon" ref={paint} alt="" />;
}
