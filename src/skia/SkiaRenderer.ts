import type { CanvasKit, Surface } from 'canvaskit-wasm';
import * as PIXI from 'pixi.js-legacy';
import { PixiToSkiaConverter } from './PixiToSkiaConverter';
import type { PixiToSkiaOptions } from './types';

/** Рендер Pixi-контейнера на HTML canvas через Skia (CanvasKit). */
export class SkiaRenderer {
  private surface: Surface | null = null;
  private readonly converter: PixiToSkiaConverter;

  constructor(
    readonly canvasKit: CanvasKit,
    private readonly canvasEl: HTMLCanvasElement,
  ) {
    this.converter = new PixiToSkiaConverter(canvasKit);
  }

  resize(width: number, height: number): void {
    this.canvasEl.width = width;
    this.canvasEl.height = height;
    this.surface?.delete();
    this.surface = this.canvasKit.MakeCanvasSurface(this.canvasEl);
  }

  render(container: PIXI.Container, options?: PixiToSkiaOptions): void {
    if (!this.surface) {
      this.resize(this.canvasEl.clientWidth || 800, this.canvasEl.clientHeight || 500);
    }
    const surface = this.surface;
    if (!surface) return;

    const canvas = surface.getCanvas();
    canvas.clear(this.canvasKit.WHITE);
    this.converter.renderContainerTo(canvas, container, options);
    surface.flush();
  }

  dispose(): void {
    this.surface?.delete();
    this.surface = null;
  }
}
