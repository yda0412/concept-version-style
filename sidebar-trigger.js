// 右侧栏贴边把手：常驻屏幕右缘的 6×64 透明小窗。
// 鼠标移上来时，用它打开右侧栏悬浮窗，并把面板抬到它之上。

const PLUGIN_ID = 'concept-version-style';
const TARGET_WINDOW_ID = 'sidebar';
const REVEAL_KEY = 'sidebar-reveal-intent';
const DISPLAY_KEY = 'sidebar-display-command';

export function activateWindow(ctx) {
  const docEl = document.documentElement;
  docEl.classList.add('sidebar-trigger-window');

  const root = document.createElement('div');
  root.className = 'pz-trigger-root';
  const handle = document.createElement('div');
  handle.className = 'pz-trigger-handle';
  root.appendChild(handle);

  if (ctx.container) {
    ctx.container.appendChild(root);
  }

  let lastShowAt = 0;
  let showing = false;
  let commandSeq = 0;

  const writeDisplayCommand = async () => {
    if (!ctx.storage || typeof ctx.storage.set !== 'function') return;
    try {
      await ctx.storage.set(DISPLAY_KEY, {
        id: 'trigger-' + Date.now() + '-' + (++commandSeq),
        action: 'show',
        at: Date.now(),
        source: 'trigger',
      });
    } catch (error) {}
  };

  const revealPanel = async () => {
    const now = Date.now();
    if (showing || now - lastShowAt < 280) return;
    lastShowAt = now;
    showing = true;
    try {
      if (ctx.storage && typeof ctx.storage.set === 'function') {
        await ctx.storage.set(REVEAL_KEY, { at: now });
      }
    } catch (error) {}
    try {
      if (window.electron && window.electron.plugins && window.electron.plugins.windows) {
        const result = await window.electron.plugins.windows.showOnTop(
          PLUGIN_ID,
          TARGET_WINDOW_ID,
          { focus: false },
        );
        if (!result || result.ok !== false) {
          await writeDisplayCommand();
        }
      }
    } catch (error) {
      console.warn('[concept-version-style] 贴边把手展开右侧栏失败：', error);
    } finally {
      showing = false;
    }
  };

  const onHover = () => {
    void revealPanel();
  };

  root.addEventListener('pointerenter', onHover);
  root.addEventListener('pointermove', onHover);
  root.addEventListener('click', onHover);

  const cleanup = () => {
    root.removeEventListener('pointerenter', onHover);
    root.removeEventListener('pointermove', onHover);
    root.removeEventListener('click', onHover);
    try { root.remove(); } catch (error) {}
    docEl.classList.remove('sidebar-trigger-window');
  };

  if (ctx && typeof ctx.dispose === 'function') {
    ctx.dispose(cleanup);
  } else {
    window.addEventListener('beforeunload', cleanup, { once: true });
  }
}
