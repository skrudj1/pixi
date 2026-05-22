import * as PIXI from 'pixi.js-legacy';

/** Демо-сцена из условия задания. */
export function createDemoScene(): PIXI.Container {
  const mainContainer = new PIXI.Container();
  const subContainer = new PIXI.Container();

  const g1 = new PIXI.Graphics();
  const g2 = new PIXI.Graphics();
  const g3 = new PIXI.Graphics();
  const g4 = new PIXI.Graphics();

  g1.beginFill(0xff0000).drawEllipse(0, 0, 200, 100).endFill();
  g1.position.set(200, 100);
  g1.angle = 30;
  g1.eventMode = 'static';
  g1.cursor = 'pointer';
  g1.on('pointerdown', () => {
    console.log('g1 pointerdown!');
  });

  g2.beginFill(0x0000ff).drawRect(-50, -75, 100, 150).endFill();
  g2.position.set(120, 60);
  g2.angle = 15;
  g2.scale.set(1.5, 1.7);
  g2.eventMode = 'static';
  g2.on('pointerup', () => {
    console.log('g2 pointerup!');
  });

  g3.lineStyle(10, 0xffffff, 1).moveTo(0, 0).lineTo(150, 100);
  g3.angle = -20;

  g4.lineStyle(10, 0xffff00, 1).moveTo(0, 70).lineTo(150, -30);
  g4.angle = 20;

  subContainer.position.set(75, 50);
  subContainer.addChild(g3, g4);
  mainContainer.addChild(subContainer, g1, g2);

  return mainContainer;
}

/** Сцена со спрайтом (текстура из PNG-подобного растра). */
export function createSpriteScene(): PIXI.Container {
  const root = new PIXI.Container();
  const bg = new PIXI.Graphics();
  bg.beginFill(0x2d4a3e, 0.9).drawRect(0, 0, 400, 300).endFill();
  root.addChild(bg);

  const icon = new PIXI.Graphics();
  icon.beginFill(0xff6b9d).drawCircle(32, 32, 28).endFill();
  icon.beginFill(0xffffff, 0.9).drawCircle(22, 26, 8).endFill();
  const texture = PIXI.RenderTexture.create({ width: 64, height: 64 });
  const temp = new PIXI.Application({
    width: 64,
    height: 64,
    forceCanvas: true,
    backgroundAlpha: 0,
  });
  temp.renderer.render(icon, { renderTexture: texture });
  temp.destroy(true, { children: true });

  const sprite = new PIXI.Sprite(texture);
  sprite.position.set(80, 60);
  sprite.angle = -8;
  sprite.scale.set(0.85);
  sprite.eventMode = 'static';
  sprite.on('pointerdown', () => console.log('sprite pointerdown!'));
  root.addChild(sprite);

  const label = new PIXI.Graphics();
  label.beginFill(0xe8b84a).drawRoundedRect(20, 20, 180, 48, 8).endFill();
  root.addChild(label);

  return root;
}

/** Сцена с несколькими вложенными контейнерами. */
export function createNestedScene(): PIXI.Container {
  const root = new PIXI.Container();
  const a = new PIXI.Container();
  const b = new PIXI.Container();
  a.position.set(50, 40);
  b.position.set(100, 80);
  b.angle = 25;

  const rect = new PIXI.Graphics();
  rect.beginFill(0x9b59b6).drawRect(-40, -30, 80, 60).endFill();
  b.addChild(rect);

  const line = new PIXI.Graphics();
  line.lineStyle(6, 0x1abc9c).moveTo(0, 0).lineTo(120, 40);
  a.addChild(line, b);
  root.addChild(a);
  return root;
}

export type SceneFactory =
  | (() => PIXI.Container)
  | (() => Promise<PIXI.Container>);

export const SCENES: { name: string; factory: SceneFactory }[] = [
  { name: 'Демо (задание)', factory: createDemoScene },
  { name: 'Спрайт PNG', factory: createSpriteScene },
  { name: 'Вложенные контейнеры', factory: createNestedScene },
];
