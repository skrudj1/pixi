import type { Canvas, CanvasKit, Image, Paint, Path } from 'canvaskit-wasm';
import * as PIXI from 'pixi.js-legacy';
import type { ISkiaPixiRenderer, PixiToSkiaOptions } from './types';

const { SHAPES } = PIXI;

/** CanvasKit 0.41+ (PathBuilder) vs PDF-сборка (мутабельный Path). */
type CanvasKitApi = CanvasKit & {
  PathBuilder?: new () => {
    addRect: (r: Float32Array | number[]) => unknown;
    addCircle: (x: number, y: number, r: number) => unknown;
    addOval: (r: Float32Array | number[]) => unknown;
    addRRect: (r: Float32Array | number[]) => unknown;
    addPolygon: (pts: number[], close: boolean) => unknown;
    moveTo: (x: number, y: number) => unknown;
    lineTo: (x: number, y: number) => unknown;
    delete: () => void;
    snapshot: () => Path;
  };
};

/**
 * Конвертирует дерево PIXI.Container в команды отрисовки Skia (CanvasKit).
 * Учитывает translate / rotate / scale через локальные transform по иерархии.
 */
export class PixiToSkiaConverter implements ISkiaPixiRenderer {
  private readonly imageCache = new Map<number, Image>();
  private readonly usePathBuilder: boolean;

  constructor(readonly canvasKit: CanvasKitApi) {
    this.usePathBuilder = typeof canvasKit.PathBuilder === 'function';
  }

  renderContainer(_container: PIXI.Container, _options?: PixiToSkiaOptions): void {
    throw new Error('Используйте renderContainerTo(canvas, container) или SkiaRenderer');
  }

  /** Рисует контейнер и всех потомков в Skia canvas. */
  renderContainerTo(
    canvas: Canvas,
    container: PIXI.Container,
    options: PixiToSkiaOptions = {},
  ): void {
    const offsetX = options.offsetX ?? 0;
    const offsetY = options.offsetY ?? 0;
    if (offsetX !== 0 || offsetY !== 0) {
      canvas.save();
      canvas.translate(offsetX, offsetY);
    }
    for (const child of container.children) {
      this.renderDisplayObject(child, canvas);
    }
    if (offsetX !== 0 || offsetY !== 0) {
      canvas.restore();
    }
  }

  private renderDisplayObject(
    obj: PIXI.DisplayObject,
    canvas: Canvas,
  ): void {
    if (!obj.visible || obj.worldAlpha <= 0) return;

    canvas.save();
    canvas.concat(this.pixiMatrixToSkia(obj.transform.localTransform));

    if (obj instanceof PIXI.Graphics) {
      this.drawGraphics(obj, canvas);
    } else if (obj instanceof PIXI.Sprite) {
      this.drawSprite(obj, canvas);
    } else if (obj instanceof PIXI.Container) {
      for (const child of obj.children) {
        this.renderDisplayObject(child, canvas);
      }
    }

    canvas.restore();
  }

  private pixiMatrixToSkia(matrix: PIXI.Matrix): number[] {
    return [
      matrix.a,
      matrix.c,
      matrix.tx,
      matrix.b,
      matrix.d,
      matrix.ty,
      0,
      0,
      1,
    ];
  }

  private drawGraphics(graphics: PIXI.Graphics, canvas: Canvas): void {
    const alpha = graphics.worldAlpha;
    const dataList = graphics.geometry.graphicsData;

    for (const data of dataList) {
      canvas.save();
      if (data.matrix) {
        canvas.concat(this.pixiMatrixToSkia(data.matrix));
      }

      const hasFill = data.fillStyle?.visible && data.fillStyle.alpha > 0;
      const hasLine =
        data.lineStyle?.visible &&
        data.lineStyle.width > 0 &&
        data.lineStyle.alpha > 0;

      if (hasFill) {
        const fillPaint = this.createFillPaint(
          data.fillStyle.color,
          data.fillStyle.alpha * alpha,
        );
        const path = this.buildPathForShape(data.shape, data);
        if (path) {
          canvas.drawPath(path, fillPaint);
          path.delete();
        }
        fillPaint.delete();
      }

      if (hasLine) {
        const strokePaint = this.createStrokePaint(
          data.lineStyle.color,
          data.lineStyle.alpha * alpha,
          data.lineStyle.width,
        );
        const path = this.buildPathForShape(data.shape, data, true);
        if (path) {
          canvas.drawPath(path, strokePaint);
          path.delete();
        }
        strokePaint.delete();
      }

      canvas.restore();
    }
  }

  private buildPathForShape(
    shape: PIXI.IShape,
    _data: PIXI.GraphicsData,
    strokeOnly = false,
  ): Path | null {
    return this.usePathBuilder
      ? this.buildPathWithBuilder(shape, strokeOnly)
      : this.buildPathLegacy(shape, strokeOnly);
  }

  /** CanvasKit 0.41+ — immutable Path через PathBuilder. */
  private buildPathWithBuilder(
    shape: PIXI.IShape,
    strokeOnly: boolean,
  ): Path | null {
    const ck = this.canvasKit;
    const Builder = ck.PathBuilder;
    if (!Builder) return this.buildPathLegacy(shape, strokeOnly);

    const builder = new Builder();

    switch (shape.type) {
      case SHAPES.RECT: {
        const r = shape as PIXI.Rectangle;
        builder.addRect(ck.LTRBRect(r.x, r.y, r.x + r.width, r.y + r.height));
        break;
      }
      case SHAPES.CIRC: {
        const c = shape as PIXI.Circle;
        builder.addCircle(c.x, c.y, c.radius);
        break;
      }
      case SHAPES.ELIP: {
        const e = shape as PIXI.Ellipse;
        builder.addOval(
          ck.LTRBRect(
            e.x - e.width / 2,
            e.y - e.height / 2,
            e.x + e.width / 2,
            e.y + e.height / 2,
          ),
        );
        break;
      }
      case SHAPES.RREC: {
        const rr = shape as PIXI.RoundedRectangle;
        builder.addRRect(
          ck.RRectXY(
            ck.LTRBRect(rr.x, rr.y, rr.x + rr.width, rr.y + rr.height),
            rr.radius,
            rr.radius,
          ),
        );
        break;
      }
      case SHAPES.POLY: {
        const poly = shape as PIXI.Polygon;
        const pts = poly.points;
        if (pts.length < 4) {
          builder.delete();
          return null;
        }
        if (poly.closeStroke && !strokeOnly) {
          builder.addPolygon(pts, true);
        } else {
          builder.moveTo(pts[0], pts[1]);
          for (let i = 2; i < pts.length; i += 2) {
            builder.lineTo(pts[i], pts[i + 1]);
          }
        }
        return builder.snapshot();
      }
      default:
        builder.delete();
        return null;
    }

    return builder.snapshot();
  }

  /** PDF CanvasKit — мутабельный Path (addRect / moveTo / lineTo). */
  private buildPathLegacy(
    shape: PIXI.IShape,
    strokeOnly: boolean,
  ): Path | null {
    const ck = this.canvasKit;
    // PDF-сборка использует старый мутабельный SkPath API (см. @rollerbird/canvaskit-wasm-pdf).
    const path = new ck.Path() as Path & {
      addRect: (rect: Float32Array | number[], isCCW?: boolean) => Path;
      addCircle: (x: number, y: number, r: number, isCCW?: boolean) => Path;
      addOval: (oval: Float32Array | number[], isCCW?: boolean) => Path;
      addRRect: (rrect: Float32Array | number[], isCCW?: boolean) => Path;
      addPoly: (points: number[], close: boolean) => Path;
      moveTo: (x: number, y: number) => Path;
      lineTo: (x: number, y: number) => Path;
    };

    switch (shape.type) {
      case SHAPES.RECT: {
        const r = shape as PIXI.Rectangle;
        path.addRect(ck.LTRBRect(r.x, r.y, r.x + r.width, r.y + r.height));
        break;
      }
      case SHAPES.CIRC: {
        const c = shape as PIXI.Circle;
        path.addCircle(c.x, c.y, c.radius);
        break;
      }
      case SHAPES.ELIP: {
        const e = shape as PIXI.Ellipse;
        path.addOval(
          ck.LTRBRect(
            e.x - e.width / 2,
            e.y - e.height / 2,
            e.x + e.width / 2,
            e.y + e.height / 2,
          ),
        );
        break;
      }
      case SHAPES.RREC: {
        const rr = shape as PIXI.RoundedRectangle;
        path.addRRect(
          ck.RRectXY(
            ck.LTRBRect(rr.x, rr.y, rr.x + rr.width, rr.y + rr.height),
            rr.radius,
            rr.radius,
          ),
        );
        break;
      }
      case SHAPES.POLY: {
        const poly = shape as PIXI.Polygon;
        const pts = poly.points;
        if (pts.length < 4) {
          path.delete();
          return null;
        }
        if (poly.closeStroke && !strokeOnly) {
          path.addPoly(pts, true);
        } else {
          path.moveTo(pts[0], pts[1]);
          for (let i = 2; i < pts.length; i += 2) {
            path.lineTo(pts[i], pts[i + 1]);
          }
        }
        break;
      }
      default:
        path.delete();
        return null;
    }

    return path;
  }

  private drawSprite(sprite: PIXI.Sprite, canvas: Canvas): void {
    const texture = sprite.texture;
    if (!texture?.valid) return;

    const frame = texture.frame;
    const uid = texture.baseTexture.uid;
    let image = this.imageCache.get(uid);

    if (!image) {
      const source = (texture.baseTexture.resource as { source?: CanvasImageSource })
        ?.source;
      if (!source) return;

      const tmp = document.createElement('canvas');
      tmp.width = texture.baseTexture.width;
      tmp.height = texture.baseTexture.height;
      const ctx = tmp.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(
        source,
        frame.x,
        frame.y,
        frame.width,
        frame.height,
        0,
        0,
        frame.width,
        frame.height,
      );
      image =
        this.canvasKit.MakeImageFromCanvasImageSource(tmp) ?? undefined;
      if (image) this.imageCache.set(uid, image);
    }

    if (!image) return;

    const paint = this.createFillPaint(0xffffff, sprite.worldAlpha);
    const w = frame.width;
    const h = frame.height;
    const anchor = sprite.anchor;

    canvas.save();
    canvas.translate(-anchor.x * w, -anchor.y * h);
    canvas.drawImageRect(
      image,
      this.canvasKit.XYWHRect(0, 0, w, h),
      this.canvasKit.XYWHRect(0, 0, w, h),
      paint,
    );
    canvas.restore();
    paint.delete();
  }

  createFillPaint(color: number, alpha: number): Paint {
    const paint = new this.canvasKit.Paint();
    paint.setStyle(this.canvasKit.PaintStyle.Fill);
    paint.setAntiAlias(true);
    paint.setColor(this.colorToSkia(color, alpha));
    return paint;
  }

  createStrokePaint(color: number, alpha: number, width: number): Paint {
    const paint = new this.canvasKit.Paint();
    paint.setStyle(this.canvasKit.PaintStyle.Stroke);
    paint.setAntiAlias(true);
    paint.setStrokeWidth(width);
    paint.setColor(this.colorToSkia(color, alpha));
    return paint;
  }

  createPath(): Path {
    if (this.usePathBuilder && this.canvasKit.PathBuilder) {
      return new this.canvasKit.PathBuilder().snapshot();
    }
    return new this.canvasKit.Path();
  }

  private colorToSkia(color: number, alpha: number) {
    const r = ((color >> 16) & 0xff) / 255;
    const g = ((color >> 8) & 0xff) / 255;
    const b = (color & 0xff) / 255;
    return this.canvasKit.Color4f(r, g, b, alpha);
  }
}

/** Фабричная функция из задания. */
export function convertPixiContainerToSkia(
  container: PIXI.Container,
  canvas: Canvas,
  canvasKit: CanvasKit,
  options?: PixiToSkiaOptions,
): void {
  const converter = new PixiToSkiaConverter(canvasKit);
  converter.renderContainerTo(canvas, container, options);
}
