import type { Canvas, CanvasKit, Paint, Path } from 'canvaskit-wasm';
import type * as PIXI from 'pixi.js-legacy';

/** Контекст отрисовки Pixi → Skia (общий для экрана и PDF). */
export interface SkiaDrawContext {
  canvasKit: CanvasKit;
  canvas: Canvas;
}

/** Опции рендера контейнера в Skia. */
export interface PixiToSkiaOptions {
  /** Смещение сцены (например, для PDF margins). */
  offsetX?: number;
  offsetY?: number;
}

/** Интерфейс обёртки Skia: Pixi Container → Skia canvas. */
export interface ISkiaPixiRenderer {
  readonly canvasKit: CanvasKit;
  renderContainer(container: PIXI.Container, options?: PixiToSkiaOptions): void;
  createFillPaint(color: number, alpha: number): Paint;
  createStrokePaint(color: number, alpha: number, width: number): Paint;
  createPath(): Path;
}
