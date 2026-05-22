/// <reference types="vite/client" />

declare module 'canvaskit-wasm/bin/canvaskit.js' {
  import type { CanvasKit } from 'canvaskit-wasm';
  type InitFn = (opts?: { locateFile?: (file: string) => string }) => Promise<CanvasKit>;
  const init: InitFn;
  export default init;
}

declare module '@rollerbird/canvaskit-wasm-pdf/bin/canvaskit.js' {
  import type { CanvasKit } from '@rollerbird/canvaskit-wasm-pdf';
  type InitFn = (opts?: { locateFile?: (file: string) => string }) => Promise<CanvasKit>;
  const init: InitFn;
  export default init;
}
