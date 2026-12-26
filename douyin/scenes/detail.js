// 《裂痕档案》/ Case Fracture — 详情页场景（独立分包入口）
// 懒加载共用核心引擎（detail/assets/engine.js），双方向共享同一套真实案件引擎
import { EDITION } from '../edition.js';

let cachedController = null;
let enginePromise = null;

function loadEngine() {
  if (!enginePromise) {
    enginePromise = import('../detail/assets/engine.js');
  }
  return enginePromise;
}

export async function prepareScene() {
  const mod = await loadEngine();
  if (!cachedController) {
    cachedController = mod.createGameController(mod.CASE_001_CONTENT_PACK, EDITION);
  }
}

export function createScene() {
  if (!cachedController) {
    throw new Error('Detail engine not prepared before createScene()');
  }
  const controller = cachedController;
  let hostApp = null;
  return {
    mount(app) {
      hostApp = app;
      controller.mount(app);
    },
    unmount() {
      controller.unmount();
      hostApp = null;
    },
    onLayout() {
      controller.onLayout();
    },
    cancelPress() {
      controller.cancelPress();
    },
    update(dt) {
      return controller.update(dt);
    },
    onPointer(type, point, event) {
      controller.onPointer(type, point, event);
      if (hostApp && typeof hostApp.invalidate === 'function') {
        hostApp.invalidate();
      }
    },
    render(ctx) {
      controller.render(ctx);
    },
  };
}
