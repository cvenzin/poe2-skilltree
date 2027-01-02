import { useStore } from '../../state/store';
import { MOBILE_QUERY } from '../useIsMobile';

/** Reserve the space occupied by the sidebar or bottom sheet for the jewel camera. */
export function observeJewelPanel(panel: HTMLElement) {
  // A window resize can precede React's breakpoint change. Read the current
  // layout directly and keep the same observer across rotations.
  const phone = window.matchMedia(MOBILE_QUERY);
  const measure = () => {
    const preview = useStore.getState().jewelPreview;
    if (!preview) return;
    const rect = panel.getBoundingClientRect();
    const left = phone.matches ? 0 : rect.right;
    const bottom = phone.matches ? window.innerHeight - rect.top : 0;
    if (preview.left === left && preview.bottom === bottom) return;
    useStore.setState({ jewelPreview: { ...preview, left, bottom } });
  };

  // Publish initial bounds before observer delivery. Otherwise the first
  // store update can replay Strict Mode effects inside the observer callback.
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(panel, { box: 'border-box' });
  window.addEventListener('resize', measure);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', measure);
  };
}
