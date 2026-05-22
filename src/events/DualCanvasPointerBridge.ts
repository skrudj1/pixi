import * as PIXI from 'pixi.js-legacy';

type PointerPhase = 'pointerdown' | 'pointerup';

interface HitTarget {
  object: PIXI.DisplayObject;
  depth: number;
}

/**
 * Пробрасывает pointerdown / pointerup на оба канваса (Pixi и Skia overlay).
 * Hit-test строится по bounds объектов с подпиской на события.
 */
export class DualCanvasPointerBridge {
  private readonly pressed = new Set<PIXI.DisplayObject>();

  constructor(
    private readonly root: PIXI.Container,
    private readonly pixiView: HTMLElement,
    private readonly skiaCanvas: HTMLCanvasElement,
  ) {
    this.bind(this.pixiView, 'pixi');
    this.bind(this.skiaCanvas, 'skia');
  }

  private bind(element: HTMLElement, source: string): void {
    const opts: AddEventListenerOptions = { passive: false };
    element.addEventListener(
      'pointerdown',
      (e) => this.onPointer(e, 'pointerdown', source),
      opts,
    );
    element.addEventListener(
      'pointerup',
      (e) => this.onPointer(e, 'pointerup', source),
      opts,
    );
  }

  private onPointer(
    event: PointerEvent,
    phase: PointerPhase,
    source: string,
  ): void {
    const point = this.eventToRootLocal(event, source);
    const hits = this.hitTest(this.root, point.x, point.y);
    const interactive = hits.filter((h) => this.isInteractive(h.object));

    if (phase === 'pointerdown') {
      for (const { object } of interactive) {
        if (!this.pressed.has(object)) {
          this.pressed.add(object);
          object.emit(
            'pointerdown',
            { source, global: point } as unknown as PIXI.FederatedPointerEvent,
          );
        }
      }
    } else {
      const toRelease = [...this.pressed];
      for (const object of toRelease) {
        object.emit(
          'pointerup',
          { source, global: point } as unknown as PIXI.FederatedPointerEvent,
        );
        this.pressed.delete(object);
      }
    }
  }

  private eventToRootLocal(
    event: PointerEvent,
    source: string,
  ): PIXI.Point {
    const rect =
      source === 'skia'
        ? this.skiaCanvas.getBoundingClientRect()
        : this.pixiView.getBoundingClientRect();

    const scaleX =
      (source === 'skia' ? this.skiaCanvas.width : this.pixiView.clientWidth) /
      rect.width;
    const scaleY =
      (source === 'skia'
        ? this.skiaCanvas.height
        : this.pixiView.clientHeight) / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    // root в координатах stage: если root — child stage, преобразуем
    const global = new PIXI.Point(x, y);
    return this.root.toLocal(global);
  }

  private hitTest(
    container: PIXI.Container,
    x: number,
    y: number,
    depth = 0,
    out: HitTarget[] = [],
  ): HitTarget[] {
    for (let i = container.children.length - 1; i >= 0; i--) {
      const child = container.children[i];
      if (!child.visible || !child.worldVisible) continue;

      if (child instanceof PIXI.Container) {
        this.hitTest(child, x, y, depth + 1, out);
      }

      if (this.pointInObject(child, x, y)) {
        out.push({ object: child, depth: depth + 1 });
      }
    }
    return out.sort((a, b) => b.depth - a.depth);
  }

  private pointInObject(
    obj: PIXI.DisplayObject,
    x: number,
    y: number,
  ): boolean {
    const local = obj.toLocal(new PIXI.Point(x, y));

    if (obj instanceof PIXI.Graphics) {
      return obj.containsPoint(local);
    }
    if (obj instanceof PIXI.Sprite) {
      const b = obj.getLocalBounds();
      return (
        local.x >= b.x &&
        local.x <= b.x + b.width &&
        local.y >= b.y &&
        local.y <= b.y + b.height
      );
    }
    if (obj instanceof PIXI.Container && obj.children.length === 0) {
      const b = obj.getBounds();
      return b.contains(x, y);
    }
    return false;
  }

  private isInteractive(obj: PIXI.DisplayObject): boolean {
    const t = obj as PIXI.DisplayObject & {
      eventMode?: string;
      listenerCount?: (type: string) => number;
    };
    if (t.eventMode === 'static' || t.eventMode === 'dynamic') return true;
    if (typeof obj.listenerCount === 'function') {
      return (
        obj.listenerCount('pointerdown') > 0 ||
        obj.listenerCount('pointerup') > 0
      );
    }
    return false;
  }
}
