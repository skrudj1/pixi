import type { CanvasKit as DisplayCanvasKit } from 'canvaskit-wasm';
import type { CanvasKit as PdfCanvasKit } from '@rollerbird/canvaskit-wasm-pdf';
import CanvasKitPdfInit from '@rollerbird/canvaskit-wasm-pdf/bin/canvaskit.js';
import CanvasKitInit from 'canvaskit-wasm/bin/canvaskit.js';

let displayKit: DisplayCanvasKit | null = null;
let pdfKit: PdfCanvasKit | null = null;

/** CanvasKit для отображения на втором канвасе. */
export async function loadDisplayCanvasKit(): Promise<DisplayCanvasKit> {
  if (!displayKit) {
    displayKit = await CanvasKitInit({
      locateFile: () => '/wasm/canvaskit.wasm',
    });
  }
  return displayKit;
}

/** CanvasKit с Skia PDF backend (векторный экспорт). */
export async function loadPdfCanvasKit(): Promise<PdfCanvasKit> {
  if (!pdfKit) {
    pdfKit = await CanvasKitPdfInit({
      locateFile: () => '/wasm/canvaskit-pdf.wasm',
    });
  }
  return pdfKit;
}
