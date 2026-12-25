// 《裂痕档案》/ Case Fracture — 详情页场景（独立分包入口）
// 懒加载共用核心引擎（detail/assets/engine.js），与网页版 100% 共用剧情、证据、推理引擎与结局判定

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
    cachedController = mod.createDetailController(mod.CASE_001_CONTENT_PACK);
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
      if (type !== 'pointermove') hostApp?.invalidate?.();
    },
    render(ctx) {
      controller.render(ctx);
    },
  };
}
