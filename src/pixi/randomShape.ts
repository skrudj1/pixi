import * as PIXI from 'pixi.js-legacy';

const COLORS = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf39c12, 0x9b59b6, 0x1abc9c];

/** Добавляет случайную фигуру или линию в контейнер. */
export function addRandomShape(container: PIXI.Container): void {
  const g = new PIXI.Graphics();
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const x = 50 + Math.random() * 500;
  const y = 50 + Math.random() * 350;
  g.position.set(x, y);
  g.angle = Math.random() * 60 - 30;
  g.scale.set(0.6 + Math.random() * 0.8);
  g.eventMode = 'static';
  g.cursor = 'pointer';
  g.on('pointerdown', () => console.log('random shape pointerdown', color));

  if (Math.random() > 0.5) {
    const w = 40 + Math.random() * 120;
    const h = 40 + Math.random() * 100;
    if (Math.random() > 0.5) {
      g.beginFill(color, 0.85).drawEllipse(0, 0, w, h).endFill();
    } else {
      g.beginFill(color, 0.85).drawRect(-w / 2, -h / 2, w, h).endFill();
    }
  } else {
    const len = 80 + Math.random() * 140;
    const angle = Math.random() * Math.PI * 2;
    g.lineStyle(4 + Math.random() * 8, color, 1)
      .moveTo(0, 0)
      .lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
  }

  container.addChild(g);
}
