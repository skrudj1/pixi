import type { CanvasKit } from '@rollerbird/canvaskit-wasm-pdf';
import * as PIXI from 'pixi.js-legacy';
import { PixiToSkiaConverter } from './PixiToSkiaConverter';

export interface PdfExportOptions {
  width?: number;
  height?: number;
  title?: string;
  margin?: number;
}

/**
 * Экспорт сцены Pixi в векторный PDF через Skia PDF backend.
 * Пути и заливки записываются как векторные примитивы, не как растровое изображение.
 */
export class PdfExporter {
  private readonly converter: PixiToSkiaConverter;

  constructor(private readonly canvasKit: CanvasKit) {
    if (!canvasKit.pdf) {
      console.warn(
        'CanvasKit собран без PDF. Используйте @rollerbird/canvaskit-wasm-pdf.',
      );
    }
    this.converter = new PixiToSkiaConverter(
      canvasKit as unknown as import('canvaskit-wasm').CanvasKit,
    );
  }

  exportToBlob(
    container: PIXI.Container,
    options: PdfExportOptions = {},
  ): Blob {
    const width = options.width ?? 595;
    const height = options.height ?? 842;
    const margin = options.margin ?? 24;
    const ck = this.canvasKit;

    // PDF WASM требует rootTag (структура документа для tagged PDF).
    const doc = ck.MakePDFDocument({
      title: options.title ?? 'Pixi Skia Export',
      author: 'pixi-skia-pdf',
      subject: '',
      keywords: 'pixi,skia,vector',
      creator: 'pixi-skia-pdf',
      producer: 'Skia PDF',
      language: 'ru-RU',
      rasterDPI: 72,
      PDFA: false,
      compressionLevel: ck.PDFCompressionLevel.Default,
      rootTag: {
        id: 1,
        type: 'Document',
        children: [],
      },
    });

    const pageCanvas = doc.beginPage(width, height);
    pageCanvas.clear(ck.WHITE);
    this.converter.renderContainerTo(
      pageCanvas as unknown as import('canvaskit-wasm').Canvas,
      container,
      {
      offsetX: margin,
      offsetY: margin,
    });
    doc.endPage();

    const pdfBytes = doc.close();
    if (!pdfBytes?.length) {
      throw new Error('Skia вернул пустой PDF');
    }
    return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  }

  download(
    container: PIXI.Container,
    filename = 'scene.pdf',
    options?: PdfExportOptions,
  ): void {
    const blob = this.exportToBlob(container, options);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
