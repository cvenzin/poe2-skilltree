import { Application } from 'pixi.js';
import type { WorldSize, NodeBounds, MountContext } from './types';
import { Clamp, Viewport } from 'pixi-viewport';

const MAX_ZOOM = 6;

/** Keep overviews centered in the clear area beside Build. Convert the panel
 * width to world units as zoom changes so panning still stops at the edges. */
export class SearchClamp extends Clamp {
  private inset = 0;
  private retainedLeft = 0;
  private restoreFit = 0;

  frame(fit: number, inset: number) {
    this.inset = inset;
    this.retainedLeft = this.restoreFit = 0;
    const minimum = Math.min(fit, (this.parent.screenWidth - inset) / this.parent.worldWidth);
    this.parent.plugins.get('clamp-zoom')!.options.minScale = minimum;
    return minimum;
  }

  /** Releasing a narrow overview must not leave the current pose outside the
   * new limits. Retire the extra space as the user pans or zooms back in. */
  release(fit: number, restore?: { x: number; scale: number } | null) {
    if (!this.inset && !restore) return;
    const vp = this.parent;
    this.inset = 0;
    // A new Automatic search can have started from an earlier manual overview.
    // Allow both endpoints of the return animation until it finishes.
    this.retainedLeft = Math.max(0, vp.x, restore ? vp.screenWidth / 2 - restore.x * restore.scale : 0);
    this.restoreFit = fit;
    vp.plugins.get('clamp-zoom')!.options.minScale = Math.min(fit, vp.scale.x, restore?.scale ?? fit);
  }

  override update() {
    const vp = this.parent;
    if ((this.restoreFit || this.retainedLeft) && !vp.plugins.get('animate')) {
      if (this.restoreFit) {
        const minimum = Math.min(vp.scale.x, this.restoreFit);
        vp.plugins.get('clamp-zoom')!.options.minScale = minimum;
        if (minimum === this.restoreFit) this.restoreFit = 0;
      }
      this.retainedLeft = Math.max(0, Math.min(this.retainedLeft, vp.x));
      if (this.retainedLeft <= (vp.screenWidth - vp.screenWorldWidth) / 2) this.retainedLeft = 0;
    }
    if (this.inset || this.retainedLeft) {
      const xPad = Math.max(0, (vp.screenWidth - this.inset - vp.screenWorldWidth) / 2);
      const yPad = Math.max(0, (vp.screenHeight - vp.screenWorldHeight) / 2);
      this.noUnderflow = true;
      this.options.left = -Math.max(this.retainedLeft, this.inset + xPad) / vp.scale.x;
      this.options.right = vp.worldWidth + xPad / vp.scale.x;
      this.options.top = -yPad / vp.scale.y;
      this.options.bottom = vp.worldHeight + yPad / vp.scale.y;
    } else if (this.noUnderflow) {
      this.noUnderflow = false;
      this.options.left = this.options.top = 0;
      this.options.right = vp.worldWidth;
      this.options.bottom = vp.worldHeight;
    }
    super.update();
  }
}

/** Read the user's `prefers-reduced-motion: reduce` setting at mount time.
 *  We don't live-update on change — reloading the page picks up a flip. */
export function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export async function createPixiApp(host: HTMLDivElement): Promise<Application> {
  const app = new Application();
  await app.init({
    autoStart: false,            // scene render loop wakes only when needed
    resizeTo: host,
    antialias: true,
    backgroundAlpha: 0,           // page background bleeds through
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    preference: 'webgl',          // WebGPU is not yet widely available
    // Nodes and pixi-viewport use targeted pointer events. Global movement
    // would walk and notify the entire interactive tree on every mouse move.
    eventFeatures: { globalMove: false },
  });
  return app;
}

export function createViewport(app: Application, world: WorldSize): Viewport {
  const vp = new Viewport({
    screenWidth: app.renderer.width,
    screenHeight: app.renderer.height,
    worldWidth: world.width,
    worldHeight: world.height,
    events: app.renderer.events,
    noTicker: true,             // scene render loop updates the camera on demand
  });
  // Apply camera movement to the group on the GPU instead of updating every
  // node's transform and sprite buffer when the viewport pans or zooms.
  vp.enableRenderGroup();
  app.stage.addChild(vp);
  return vp;
}

export function configureViewport(vp: Viewport, app: Application, world: WorldSize, reduceMotion: boolean): void {
  const fitScale = computeFitScale(app, world);
  vp.drag({ mouseButtons: 'left' })
    // Reduced motion: kill the wheel smoothing so each tick zooms instantly.
    .wheel({ smooth: reduceMotion ? 0 : 10, percent: 0.1, interrupt: true })
    .pinch({ percent: 1 });
  // Reduced motion: skip drag inertia entirely. Pan stops where the cursor
  // releases instead of gliding.
  if (!reduceMotion) vp.decelerate({ friction: 0.94, bounce: 0.6, minSpeed: 0.01 });
  vp.clampZoom({ minScale: fitScale, maxScale: MAX_ZOOM });
  vp.plugins.add('clamp', new SearchClamp(vp, { left: 0, right: world.width, top: 0, bottom: world.height }));
}

/** Breathing room around the main tree on initial fit (fraction of its bbox). */
const INITIAL_FIT_PADDING = 0.06;

/**
 * Initial camera state on (re)load. If a `saved` camera is supplied (the user
 * just switched class/ascendancy without unmounting the canvas) restore that
 * — clamps already configured on the viewport keep it in range. Otherwise
 * frame the *visible main tree* (not the full padded world, which includes
 * room for ascendancy backdrops). Falls back to `vp.fit(true)` if no main-tree
 * bbox is available.
 */
export function setInitialCamera(
  vp: Viewport,
  app: Application,
  world: WorldSize,
  mainTree: NodeBounds | null,
  saved: { x: number; y: number; scale: number } | null,
): void {
  if (saved) {
    vp.scale.set(saved.scale);
    vp.moveCenter(saved.x, saved.y);
    return;
  }
  if (!mainTree) {
    vp.fit(true);
    return;
  }
  const w = mainTree.maxX - mainTree.minX;
  const h = mainTree.maxY - mainTree.minY;
  const fitW = w * (1 + 2 * INITIAL_FIT_PADDING);
  const fitH = h * (1 + 2 * INITIAL_FIT_PADDING);
  const scale = Math.min(app.renderer.width / fitW, app.renderer.height / fitH);
  vp.scale.set(scale);
  // worldContainer is offset by (-world.minX, -world.minY), so a world-space
  // centre (mx, my) lives at viewport coord (mx - world.minX, my - world.minY).
  const cx = (mainTree.minX + mainTree.maxX) / 2 - world.minX;
  const cy = (mainTree.minY + mainTree.maxY) / 2 - world.minY;
  vp.moveCenter(cx, cy);
}

export function computeFitScale(app: Application, world: WorldSize): number {
  return Math.min(app.renderer.width / world.width, app.renderer.height / world.height);
}

export function attachResizeObserver(
  host: HTMLDivElement,
  app: Application,
  vp: Viewport,
  world: WorldSize,
  ctx: MountContext,
  onResize: () => void,
): ResizeObserver {
  const ro = new ResizeObserver(() => {
    const changed = vp.screenWidth !== app.renderer.width || vp.screenHeight !== app.renderer.height;
    vp.resize(app.renderer.width, app.renderer.height, world.width, world.height);
    const fitScale = computeFitScale(app, world);
    ctx.fitScale = fitScale;
    vp.clampZoom({ minScale: fitScale, maxScale: MAX_ZOOM });
    // If the window shrank past the current camera state, the tree no longer
    // fits — animate back to fit-to-screen so it stays in view.
    if (vp.scale.x < fitScale) {
      vp.animate({
        scale: fitScale,
        time: ctx.reduceMotion ? 0 : 200,
        ease: 'easeInOutCubic',
      });
    }
    if (changed) onResize();
    ctx.requestRender?.();
  });
  ro.observe(host);
  return ro;
}
