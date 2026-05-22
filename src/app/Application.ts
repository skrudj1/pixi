import * as PIXI from 'pixi.js-legacy';
import { DualCanvasPointerBridge } from '../events/DualCanvasPointerBridge';
import { addRandomShape } from '../pixi/randomShape';
import { SCENES, type SceneFactory } from '../pixi/scenes';
import { loadDisplayCanvasKit, loadPdfCanvasKit } from '../skia/CanvasKitLoader';
import { PdfExporter } from '../skia/PdfExporter';
import { SkiaRenderer } from '../skia/SkiaRenderer';

const WIDTH = 800;
const HEIGHT = 500;

export class Application {
  private pixiApp!: PIXI.Application;
  private stageRoot!: PIXI.Container;
  private skiaRenderer!: SkiaRenderer;
  private pdfExporter!: PdfExporter;
  private _pointerBridge!: DualCanvasPointerBridge;
  private sceneIndex = 0;

  private readonly statusEl: HTMLElement;
  private readonly sceneLabelEl: HTMLElement;

  constructor(
    private readonly pixiHost: HTMLElement,
    private readonly skiaCanvas: HTMLCanvasElement,
    statusEl: HTMLElement,
    sceneLabelEl: HTMLElement,
  ) {
    this.statusEl = statusEl;
    this.sceneLabelEl = sceneLabelEl;
  }

  async init(): Promise<void> {
    this.setStatus('Загрузка CanvasKit…');

    const [displayCk, pdfCk] = await Promise.all([
      loadDisplayCanvasKit(),
      loadPdfCanvasKit(),
    ]);

    this.pixiApp = new PIXI.Application({
      width: WIDTH,
      height: HEIGHT,
      backgroundColor: 0x12151c,
      forceCanvas: true,
      hello: true,
      antialias: true,
      resolution: 1,
    });

    this.pixiHost.appendChild(this.pixiApp.view as HTMLCanvasElement);

    this.stageRoot = new PIXI.Container();
    this.pixiApp.stage.addChild(this.stageRoot);

    this.skiaRenderer = new SkiaRenderer(displayCk, this.skiaCanvas);
    this.skiaRenderer.resize(WIDTH, HEIGHT);
    this.pdfExporter = new PdfExporter(pdfCk);

    await this.loadScene(0);

    this._pointerBridge = new DualCanvasPointerBridge(
      this.stageRoot,
      this.pixiApp.view as HTMLCanvasElement,
      this.skiaCanvas,
    );
    void this._pointerBridge;

    this.setStatus('Готово', true);
  }

  getContainer(): PIXI.Container {
    return this.stageRoot;
  }

  async loadScene(index: number): Promise<void> {
    this.sceneIndex = ((index % SCENES.length) + SCENES.length) % SCENES.length;
    const { name, factory } = SCENES[this.sceneIndex];
    this.sceneLabelEl.textContent = `Сцена: ${name}`;
    this.setStatus(`Загрузка: ${name}…`);

    this.stageRoot.removeChildren();
    const scene = await this.resolveScene(factory);
    this.stageRoot.addChild(scene);
    this.redrawSkia();

    this.setStatus(`Сцена «${name}»`, true);
  }

  private async resolveScene(factory: SceneFactory): Promise<PIXI.Container> {
    const result = factory();
    return result instanceof Promise ? result : result;
  }

  nextScene(): void {
    void this.loadScene(this.sceneIndex + 1);
  }

  prevScene(): void {
    void this.loadScene(this.sceneIndex - 1);
  }

  addRandomShape(): void {
    addRandomShape(this.stageRoot);
    this.redrawSkia();
  }

  redrawSkia(): void {
    this.skiaRenderer.render(this.stageRoot);
  }

  exportPdf(): void {
    try {
      this.pdfExporter.download(this.stageRoot, 'pixi-skia-scene.pdf', {
        width: 595,
        height: 842,
        title: 'Pixi + Skia Vector PDF',
        margin: 32,
      });
      this.setStatus('PDF сохранён', true);
    } catch (e) {
      console.error(e);
      this.setStatus('Ошибка экспорта PDF', false);
    }
  }

  private setStatus(text: string, ok?: boolean): void {
    this.statusEl.textContent = text;
    this.statusEl.className = 'status' + (ok === true ? ' ok' : ok === false ? ' err' : '');
  }
}
