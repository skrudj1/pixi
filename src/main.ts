import { Application } from './app/Application';

async function main(): Promise<void> {
  const pixiHost = document.getElementById('pixi-host');
  const skiaCanvas = document.getElementById('skia-canvas') as HTMLCanvasElement | null;
  const status = document.getElementById('status');
  const sceneLabel = document.getElementById('scene-label');

  if (!pixiHost || !skiaCanvas || !status || !sceneLabel) {
    throw new Error('Не найдены элементы разметки');
  }

  const app = new Application(pixiHost, skiaCanvas, status, sceneLabel);
  await app.init();

  document.getElementById('btn-random')?.addEventListener('click', () => {
    app.addRandomShape();
  });
  document.getElementById('btn-export-pdf')?.addEventListener('click', () => {
    app.exportPdf();
  });
  document.getElementById('btn-redraw-skia')?.addEventListener('click', () => {
    app.redrawSkia();
  });
  document.getElementById('btn-scene-next')?.addEventListener('click', () => {
    app.nextScene();
  });
  document.getElementById('btn-scene-prev')?.addEventListener('click', () => {
    app.prevScene();
  });
}

main().catch((err) => {
  console.error(err);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `Ошибка: ${err instanceof Error ? err.message : String(err)}`;
    status.className = 'status err';
  }
});
