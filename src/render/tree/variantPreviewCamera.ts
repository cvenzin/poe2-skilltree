import type { Viewport } from 'pixi-viewport';
import type { TreeData } from '../../data/types';
import { unlocks } from '../../interaction/passiveVisibility';
import type { MountContext } from './types';
import type { ReframeCamera } from './viewport';

/** Keep the four slots above the read-only details sheet. The modal prevents
 * edits and panning until the original camera and branch are restored. */
export function createVariantPreviewCamera(viewport: Viewport, ctx: MountContext, data: TreeData) {
  let original: { x: number; y: number; scale: number } | null = null;
  return (key: string | null, reframe?: ReframeCamera) => {
    if (original && reframe) original = reframe(original);
    if (!key) {
      if (original) {
        viewport.setZoom(original.scale);
        viewport.moveCenter(original.x, original.y);
        original = null;
      }
      return;
    }
    const points = unlocks(data, key).flatMap((child) => {
      const wrap = ctx.nodeWraps.get(child);
      return wrap ? [viewport.toLocal(wrap.getGlobalPosition())] : [];
    });
    if (!points.length) return;
    viewport.plugins.remove('animate');
    original ??= { x: viewport.center.x, y: viewport.center.y, scale: viewport.scale.x };
    const xs = points.map((p) => p.x);
    const left = Math.min(...xs), right = Math.max(...xs);
    viewport.setZoom(Math.min(viewport.screenWidth / (right - left + 300), viewport.screenHeight / 900, 0.85));
    viewport.moveCenter((left + right) / 2, points[0]!.y + viewport.screenHeight * 0.19 / viewport.scale.x);
  };
}
