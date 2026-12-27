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
    // The host observer resizes the renderer and the camera together.
    width: host.clientWidth,
    height: host.clientHeight,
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

export function configureViewport(vp: Viewport, world: WorldSize, fitScale: number, reduceMotion: boolean): void {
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

interface TreeFrame { x: number; y: number; width: number; height: number }
interface Camera { x: number; y: number; scale: number }
export type ReframeCamera = (camera: Camera) => Camera;

/** Centre and padded size of the visible tree in viewport coordinates. */
export function treeFrame(world: WorldSize, bounds: NodeBounds | null): TreeFrame {
  if (!bounds) return { x: world.width / 2, y: world.height / 2, width: world.width, height: world.height };
  const padding = 1 + 2 * INITIAL_FIT_PADDING;
  return {
    x: (bounds.minX + bounds.maxX) / 2 - world.minX,
    y: (bounds.minY + bounds.maxY) / 2 - world.minY,
    width: (bounds.maxX - bounds.minX) * padding,
    height: (bounds.maxY - bounds.minY) * padding,
  };
}

// The world clamp can push an untouched overview away from the main tree's
// centre. Undo that offset on resize, while keeping any deliberate pan.
function overviewCenter(current: number, target: number, visible: number, world: number): number {
  const half = Math.min(visible, world) / 2;
  const clamped = Math.max(half, Math.min(target, world - half));
  return Math.abs(current - clamped) < 1e-6 ? target : current;
}

export function resizeCamera(
  vp: Viewport,
  width: number,
  height: number,
  frame: TreeFrame,
  ctx: Pick<MountContext, 'fitScale' | 'treeFitScale'>,
): ReframeCamera {
  // resize() keeps the old top-left transform and runs the zoom clamp.
  // Capture the focal point and fit dimensions before changing either.
  const { x, y } = vp.center;
  const scale = vp.scale.x;
  const { screenWidth, screenHeight, worldWidth, worldHeight } = vp;
  const { fitScale, treeFitScale } = ctx;
  const minimum = Math.min(width / worldWidth, height / worldHeight);
  vp.plugins.get('clamp-zoom')!.options.minScale = minimum;
  vp.resize(width, height);
  const overview = vp.findFit(frame.width, frame.height);
  ctx.fitScale = minimum;
  ctx.treeFitScale = overview;

  // Search and variant previews can hide a fitted camera during rotation.
  // Apply the same rules to their return positions as to the visible view.
  const reframe: ReframeCamera = camera => {
    if (camera.scale === fitScale) return { ...camera, scale: minimum };
    if (camera.scale !== treeFitScale) return camera;
    return {
      x: overviewCenter(camera.x, frame.x, screenWidth / treeFitScale, worldWidth),
      y: overviewCenter(camera.y, frame.y, screenHeight / treeFitScale, worldHeight),
      scale: overview,
    };
  };
  const next = reframe({ x, y, scale });
  vp.setZoom(next.scale);
  vp.moveCenter(next);
  return reframe;
}

export function attachResizeObserver(
  host: HTMLDivElement,
  app: Application,
  vp: Viewport,
  frame: TreeFrame,
  ctx: MountContext,
  onResize: (reframe: ReframeCamera) => void,
): ResizeObserver {
  const ro = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height || (vp.screenWidth === width && vp.screenHeight === height)) return;

    app.renderer.resize(width, height);
    const reframe = resizeCamera(vp, width, height, frame, ctx);
    onResize(reframe);
    ctx.requestRender?.();
  });
  ro.observe(host);
  return ro;
}
