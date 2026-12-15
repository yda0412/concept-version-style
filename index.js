// ══════════════════════════════════════════════════════════════════════════
// 概念版风格 —— 液态玻璃 (Liquid Glass) 风格皮肤 · 插件入口
//
// 这个文件只做四件事，所有视觉都在 style.css：
//   1. 门控：html.prism-theme-active + manifest style 的 media 开关。
//      未选中该主题时，整份 style.css 不参与样式计算，零泄漏。
//   2. 注册主题：tokens / floating / accent 交给宿主取色，
//      decorations.background 作为「主题被选中」的挂载信号。
//   3. 运行轻量交互效果：页面底部留白（给漂浮播放条让位）。
//   4. 注册「主题中心 → 当前主题」里的专属设置 + 插件设置页预览。
//
// 约定：不在 JS 里拼主题样式。运行时状态一律是 <html> 上的类：
//   prism-mood-<deep|aurora|dusk|ice|blue>  配色情绪
//   prism-round-cover-off / prism-player-glass-off / prism-light-glass-*
//
// 文件结构（按段落找，不要跨段搬逻辑）：
//   A. 常量与默认设置        MOODS / BACKGROUND_PRESETS / DEFAULT_SETTINGS
//   B. activate() 主体       门控 → 效果清单 → 主题注册 → 设置页注册 → 清理
//   C. 设置页                prismSettingsPage()：① 工具 ② 外部集成 ③ UI 原语
//                            ④ 快捷键 ⑤ 投放 ⑥ 音效入口 ⑦ 分区表 ⑧ 组件
//   D. 设置校验与持久化      normalizeSettings / validateSettings / applySettings
//   E. 主题中心抽屉          createThemeSettings()
//   F. 各个视觉小效果        effectXxx()，每个都返回 cleanup
//   G. 通用小工具            isMiniWindow / createElement / createDomSync
// ══════════════════════════════════════════════════════════════════════════

const PLUGIN_ID = 'concept-version-style';
const MANIFEST_STYLE_ID = `echo-plugin-style-${PLUGIN_ID}-manifest`;
const ACTIVE_CLASS = 'prism-theme-active';

const MOODS = ['deep', 'aurora', 'dusk', 'ice', 'blue'];

const BACKGROUND_PRESETS = [
  {
    id: 'deep-glow',
    label: '深海微光',
    labelLight: '晨雾微光',
    css: 'radial-gradient(circle at 28% 30%, rgba(236, 120, 190, 0.60), transparent 38%), radial-gradient(circle at 74% 58%, rgba(92, 160, 245, 0.52), transparent 44%), radial-gradient(circle at 52% 16%, rgba(160, 120, 235, 0.40), transparent 36%), linear-gradient(180deg, #071a3d 0%, #0d1c55 42%, #1d215f 74%, #2a2668 100%)',
    cssLight: 'radial-gradient(circle at 26% 28%, rgba(236, 140, 200, 0.72), transparent 40%), radial-gradient(circle at 74% 58%, rgba(110, 170, 248, 0.68), transparent 46%), radial-gradient(circle at 52% 14%, rgba(168, 138, 240, 0.60), transparent 38%), linear-gradient(180deg, #fdf7fd 0%, #f6f7ff 44%, #e9eefc 100%)',
  },
  {
    id: 'aurora',
    label: '极光青',
    css: 'radial-gradient(circle at 22% 28%, rgba(64, 224, 208, 0.55), transparent 40%), radial-gradient(circle at 78% 34%, rgba(120, 220, 160, 0.42), transparent 42%), radial-gradient(circle at 58% 78%, rgba(130, 90, 230, 0.55), transparent 46%), linear-gradient(180deg, #051b2a 0%, #07263c 46%, #0b1d3e 100%)',
    cssLight: 'radial-gradient(circle at 22% 26%, rgba(88, 226, 208, 0.70), transparent 42%), radial-gradient(circle at 78% 32%, rgba(132, 224, 172, 0.62), transparent 44%), radial-gradient(circle at 58% 78%, rgba(146, 116, 236, 0.58), transparent 46%), linear-gradient(180deg, #f8fffd 0%, #eefcf6 46%, #e6f7f9 100%)',
  },
  {
    id: 'sunset',
    label: '晚霞橙',
    css: 'radial-gradient(circle at 24% 30%, rgba(255, 170, 90, 0.62), transparent 42%), radial-gradient(circle at 76% 56%, rgba(235, 90, 140, 0.55), transparent 44%), radial-gradient(circle at 52% 82%, rgba(140, 80, 210, 0.45), transparent 48%), linear-gradient(180deg, #2a1026 0%, #4a1832 44%, #1f1030 100%)',
    cssLight: 'radial-gradient(circle at 24% 28%, rgba(255, 180, 112, 0.76), transparent 44%), radial-gradient(circle at 76% 56%, rgba(244, 122, 160, 0.68), transparent 46%), radial-gradient(circle at 52% 82%, rgba(160, 112, 226, 0.54), transparent 48%), linear-gradient(180deg, #fffaf3 0%, #fff0e6 46%, #fde8f1 100%)',
  },
  {
    id: 'mint',
    label: '薄荷雾',
    css: 'radial-gradient(circle at 30% 24%, rgba(130, 245, 220, 0.55), transparent 42%), radial-gradient(circle at 70% 50%, rgba(80, 180, 240, 0.50), transparent 46%), radial-gradient(circle at 48% 84%, rgba(90, 120, 230, 0.40), transparent 44%), linear-gradient(180deg, #061f2b 0%, #0a2a3c 48%, #081a30 100%)',
    cssLight: 'radial-gradient(circle at 30% 22%, rgba(140, 240, 220, 0.72), transparent 44%), radial-gradient(circle at 70% 50%, rgba(112, 192, 246, 0.64), transparent 46%), radial-gradient(circle at 48% 84%, rgba(122, 150, 236, 0.52), transparent 44%), linear-gradient(180deg, #f8fffe 0%, #ecfdfa 48%, #e4f6fb 100%)',
  },
  {
    id: 'sakura',
    label: '樱花粉',
    css: 'radial-gradient(circle at 26% 30%, rgba(255, 170, 200, 0.60), transparent 42%), radial-gradient(circle at 72% 34%, rgba(200, 130, 240, 0.45), transparent 44%), radial-gradient(circle at 56% 80%, rgba(140, 110, 235, 0.42), transparent 46%), linear-gradient(180deg, #2a1226 0%, #3a1834 46%, #1c1030 100%)',
    cssLight: 'radial-gradient(circle at 26% 28%, rgba(255, 176, 206, 0.76), transparent 44%), radial-gradient(circle at 72% 32%, rgba(212, 152, 244, 0.60), transparent 46%), radial-gradient(circle at 56% 80%, rgba(158, 134, 240, 0.52), transparent 46%), linear-gradient(180deg, #fff8fc 0%, #ffeef7 46%, #fbe6f3 100%)',
  },
  {
    id: 'midnight',
    label: '暮夜蓝',
    labelLight: '晴空蓝',
    css: 'radial-gradient(circle at 22% 68%, rgba(70, 110, 245, 0.50), transparent 44%), radial-gradient(circle at 78% 26%, rgba(120, 90, 230, 0.48), transparent 44%), radial-gradient(circle at 52% 52%, rgba(50, 160, 230, 0.35), transparent 46%), linear-gradient(180deg, #050b1f 0%, #0a1333 48%, #090d26 100%)',
    cssLight: 'radial-gradient(circle at 22% 66%, rgba(122, 152, 250, 0.62), transparent 46%), radial-gradient(circle at 78% 26%, rgba(150, 126, 240, 0.58), transparent 46%), radial-gradient(circle at 52% 52%, rgba(112, 190, 244, 0.48), transparent 48%), linear-gradient(180deg, #f8faff 0%, #eef3ff 48%, #e6edfc 100%)',
  },
  {
    id: 'amber',
    label: '琥珀金',
    css: 'radial-gradient(circle at 28% 30%, rgba(255, 190, 100, 0.55), transparent 40%), radial-gradient(circle at 74% 60%, rgba(255, 130, 70, 0.45), transparent 44%), radial-gradient(circle at 48% 84%, rgba(140, 80, 60, 0.50), transparent 48%), linear-gradient(180deg, #1a0f08 0%, #2a170d 46%, #120a08 100%)',
    cssLight: 'radial-gradient(circle at 28% 28%, rgba(255, 198, 116, 0.72), transparent 42%), radial-gradient(circle at 74% 60%, rgba(255, 150, 96, 0.62), transparent 46%), radial-gradient(circle at 48% 84%, rgba(184, 126, 96, 0.50), transparent 48%), linear-gradient(180deg, #fffdf6 0%, #fff7e9 46%, #fbefdf 100%)',
  },
  {
    id: 'glacier',
    label: '冰川蓝',
    css: 'radial-gradient(circle at 30% 30%, rgba(120, 210, 255, 0.50), transparent 44%), radial-gradient(circle at 72% 54%, rgba(180, 160, 255, 0.42), transparent 46%), radial-gradient(circle at 52% 84%, rgba(220, 240, 255, 0.50), transparent 48%), linear-gradient(180deg, #0a2540 0%, #123a5c 48%, #0b2238 100%)',
    cssLight: 'radial-gradient(circle at 30% 28%, rgba(136, 214, 255, 0.66), transparent 46%), radial-gradient(circle at 72% 54%, rgba(190, 172, 255, 0.56), transparent 46%), radial-gradient(circle at 52% 84%, rgba(236, 246, 255, 0.80), transparent 48%), linear-gradient(180deg, #f8fdff 0%, #eff8ff 48%, #e6f2fd 100%)',
  },
];
const DEFAULT_SETTINGS = {
  settingsPage: true,
  pageScale: 100,
  motionBlur: true,
  playerStyle: 'spin',
  mood: 'deep',
  roundCover: true,
  coverSpin: false,
  glassOpacity: 50,
  playerGlass: true,
  shortcutGlass: true,
  popupGlass: true,
  popupGlassBlur: 50,
  popupGlassOpacity: 55,
  customBg: '',
  customBgPreset: '',
  bgMode: 'mix',
  bgBlur: 40,
  customBgDim: 35,
};

const PLAYER_STYLES = ['spin', 'portrait', 'cover'];

const FALLBACK_SETTINGS = { ...DEFAULT_SETTINGS };
let currentSettings = { ...DEFAULT_SETTINGS };
// 右侧页面缩放：独立于宿主「界面缩放」，只缩右侧页面内容（顶栏与播放条不缩放）
const PAGE_SCALE_MIN = 40;
let pageScaleValue = -1;
let scaleAtBoot = -1;
let scaleReloadTimer = 0;
// 宿主的 Vue 会用 :class 重写 <html> 的类名，把我们加的两个类一起冲掉；
// 主题类一丢，全部 html.prism-theme-active 规则就失效（缩放宽度规则也在里面）。
let themeActiveWanted = false;

function syncPageScale() {
  if (scaleAtBoot < 0) {
    try {
      scaleAtBoot = scalePercent();
    } catch {
      scaleAtBoot = 100;
    }
  }
  const root = document.documentElement;
  const percent = Math.min(
    100,
    Math.max(PAGE_SCALE_MIN, Math.round(Number(currentSettings.pageScale) || 100)),
  );
  const k = percent >= 100 ? 1 : percent / 100;
  if (Math.abs(k - pageScaleValue) < 0.0005) return;
  pageScaleValue = k;
  const header = document.querySelector('.main-content > .native-titlebar');
  const top = header ? header.getBoundingClientRect().height : 31;
  root.style.setProperty('--pz-page-top', `${(Math.round(top * 100) / 100).toFixed(2)}px`);
  if (k >= 1) {
    root.classList.remove('prism-page-scaled');
    root.style.removeProperty('--pz-page-k');
    return;
  }
  root.style.setProperty('--pz-page-k', k.toFixed(4));
  root.classList.add('prism-page-scaled');
  // 宽度变化后宿主的虚拟网格会用旧列宽算位置，导致「推荐歌单」等区块空白；
  // 这里轻推一下滚动容器，让它重新测量（1px 抖动几乎不可见）。
  nudgeVirtualGrids();
}

// 宿主 VirtualGrid 把「列表在滚动内容里的顶部位置」缓存了起来，只有它自己的
// 宽度/条目变化或重新激活时才会重算。插件改了它上方的布局之后（首页把
// 「编辑精选」用 order 提到最上面、把「风格推荐」压成三行），这份缓存就过期了：
// 可见区间按旧位置算，滚到某些位置整段歌单会变成空白。
// 实测滚 1px、派发 resize 都不会让它重算；唯一可靠的是让网格自身宽度变 1px，
// 借它内部的 ResizeObserver 走一次 refresh(true)。只保持 80ms，肉眼看不出来。
function jiggleVirtualGrid(grid, holdMs) {
  if (!grid || grid.__pzJiggleTimer) return false;
  // 同一个网格在短时间内只允许重测一次，避免宿主反复渲染时把它抖成永动机。
  const now = performance.now();
  if (grid.__pzJiggleLast && now - grid.__pzJiggleLast < 2000) return false;
  const style = window.getComputedStyle(grid);
  if (style.display === "none" || style.visibility === "hidden") return false;
  const width = grid.getBoundingClientRect().width;
  if (width <= 0) return false;
  grid.__pzJiggleLast = now;
  grid.__pzJigglePrev = {
    width: grid.style.getPropertyValue("width"),
    priority: grid.style.getPropertyPriority("width"),
  };
  grid.__pzJiggleTimer = window.setTimeout(
    () => {
      const prev = grid.__pzJigglePrev;
      if (prev && prev.width) {
        grid.style.setProperty("width", prev.width, prev.priority);
      } else {
        grid.style.removeProperty("width");
      }
      delete grid.__pzJiggleTimer;
      delete grid.__pzJigglePrev;
    },
    Math.max(50, Number(holdMs) || 80),
  );
  grid.style.setProperty(
    "width",
    `${Math.max(1, width - 1).toFixed(2)}px`,
    "important",
  );
  return true;
}

function jiggleVirtualGrids(selector, scope) {
  const root = scope || document;
  for (const grid of root.querySelectorAll(selector || ".virtual-grid")) {
    jiggleVirtualGrid(grid);
  }
}

// 缩放 / 换页后让宿主的虚拟列表按新宽度重新测量。
function nudgeVirtualGrids() {
  jiggleVirtualGrids(".virtual-grid");
}

// 换页后宿主会重新挂载网格（列宽可能又是旧的），所以换页后再补一次。
let pageScaleRouteTimer = 0;
function schedulePageScaleReflow() {
  if (!document.documentElement.classList.contains("prism-page-scaled")) return;
  if (pageScaleRouteTimer) window.clearTimeout(pageScaleRouteTimer);
  pageScaleRouteTimer = window.setTimeout(() => {
    pageScaleRouteTimer = 0;
    pageScaleValue = -1;
    syncPageScale();
  }, 320);
}

function effectClassGuard() {
  const root = document.documentElement;
  let timer = 0;
  const scalePercent = () => {
    const p = Math.round(Number(currentSettings.pageScale) || 100);
    return Math.min(100, Math.max(PAGE_SCALE_MIN, p));
  };
  const repair = () => {
    timer = 0;
    if (themeActiveWanted && !root.classList.contains(ACTIVE_CLASS)) {
      root.classList.add(ACTIVE_CLASS);
    }
    const p = scalePercent();
    if (p < 100) {
      if (!root.classList.contains("prism-page-scaled")) {
        root.classList.add("prism-page-scaled");
      }
      if (!root.style.getPropertyValue("--pz-page-k")) {
        root.style.setProperty("--pz-page-k", (p / 100).toFixed(4));
      }
    }
  };
  const onChange = () => {
    if (timer) return;
    timer = window.setTimeout(repair, 60);
  };
  const mo = new MutationObserver(onChange);
  mo.observe(root, { attributes: true, attributeFilter: ["class"] });
  repair();
  return () => {
    mo.disconnect();
    if (timer) window.clearTimeout(timer);
  };
}

function effectPageScale() {
  const root = document.documentElement;
  pageScaleValue = -1;
  syncPageScale();
  const onRoute = () => schedulePageScaleReflow();
  window.addEventListener("hashchange", onRoute);
  return () => {
    pageScaleValue = -1;
    window.removeEventListener("hashchange", onRoute);
    if (pageScaleRouteTimer) {
      window.clearTimeout(pageScaleRouteTimer);
      pageScaleRouteTimer = 0;
    }
    root.classList.remove('prism-page-scaled');
    root.style.removeProperty('--pz-page-k');
    root.style.removeProperty('--pz-page-top');
  };
}

const SETTINGS_PAGE_KEY = 'prism-settings-page';

// 「整页设置」：true=插件自绘整页；false=宿主原生设置弹窗（localStorage 持久化）
function readSettingsPageMode() {
  try {
    return window.localStorage.getItem(SETTINGS_PAGE_KEY) !== '0';
  } catch (error) {
    return true;
  }
}
function applySettingsPageMode(enabled) {
  try {
    document.documentElement.dataset.prismSettingsPage = enabled ? '1' : '0';
  } catch (error) {}
}
function writeSettingsPageMode(enabled) {
  const next = Boolean(enabled);
  try {
    window.localStorage.setItem(SETTINGS_PAGE_KEY, next ? '1' : '0');
  } catch (error) {}
  applySettingsPageMode(next);
  return next;
}
let settingsPageDispose = null;
let settingsStyleDispose = null;

// 主题 token 必须是六位十六进制；宿主的取色、对比度与文字色都从这里派生。
const THEME = {
  id: 'prism',
  title: '概念版风格',
  description: '修复酷狗概念版没有PC端的bug',
  type: 'default',
  // 参考图的底色是深色青蓝，默认直接进深色，用户仍可在主题中心切回浅色。
  defaultMode: 'dark',
  variants: {
    light: {
      accent: '#1479e8',
      tokens: {
        shell: '#dcebf3',
        sidebar: '#e4f1f7',
        main: '#eaf5fa',
        card: '#ffffff',
        elevated: '#ffffff',
        player: '#ffffff',
        text: '#0a2030',
        secondary: '#57707e',
        border: '#cfdfe8',
      },
      floating: {
        background: '#ffffff',
        card: '#f4fafd',
        text: '#0a2030',
        secondary: '#5a7280',
        border: '#d7e6ee',
      },
    },
    dark: {
      accent: '#3d9bff',
      tokens: {
        shell: '#06141b',
        sidebar: '#07161e',
        main: '#081920',
        card: '#0d2029',
        elevated: '#0f222c',
        player: '#0c1e27',
        text: '#f2f7fa',
        secondary: '#9fb2bd',
        border: '#24363f',
      },
      floating: {
        background: '#0b1b24',
        card: '#10242e',
        text: '#f2f7fa',
        secondary: '#93a7b3',
        border: '#2a3d47',
      },
    },
  },
};

// ── 入口 ──────────────────────────────────────────────────────────────────

export function activate(ctx) {
  const root = document.documentElement;

  const setStyleMedia = (enabled) => {
    const styleEl = document.getElementById(MANIFEST_STYLE_ID);
    if (styleEl) styleEl.media = enabled ? '' : 'not all';
  };

  const setActive = (enabled) => {
    themeActiveWanted = enabled;
    root.classList.toggle(ACTIVE_CLASS, enabled);
    // 主界面主题可以单独关闭，但样式表必须保持开启：
    // 播放页皮肤（.pz-pp / .lyric-page）自身的规则要靠它渲染。
    setStyleMedia(true);
  };

  const isActive = () => root.classList.contains(ACTIVE_CLASS);

  // 迷你播放器是独立窗口：不参与主题中心开关，固定上电。
  if (isMiniWindow()) {
    applySettings(FALLBACK_SETTINGS);
    setActive(true);
    return;
  }

  // 默认停用；若装饰层已先挂载（类已存在）则保持，避免竞态把启用状态关掉。
  if (!isActive()) setActive(false);

  // ── 1. 主题注册 ────────────────────────────────────────────────────────
  const { defineComponent, defineAsyncComponent, h, watch, onMounted, onUnmounted } = ctx.vue;

  const SkinMarker = defineComponent({
    name: 'PrismSkinMarker',
    setup() {
      const theme = ctx.theme.useTheme();

      const sync = () => {
        applySettings(theme.settings.value);
        setActive(true);
      };

      onMounted(sync);
      watch(() => JSON.stringify(theme.settings.value), sync);
      onUnmounted(() => setActive(false));

      return () => null;
    },
  });

  try {
    ctx.theme.register({
      ...THEME,
      settings: {
        defaults: DEFAULT_SETTINGS,
        validate: validateSettings,
        component: createThemeSettings(ctx),
      },
      decorations: { background: SkinMarker },
    });
  } catch (error) {
    // 宿主不支持插件主题能力时回退为始终启用，避免插件完全失效。
    console.warn(`[${PLUGIN_ID}] 主题注册失败，回退为始终启用：`, error);
    applySettings(FALLBACK_SETTINGS);
    setActive(true);
  }

  // 左侧栏顶部品牌字样：顶栏高度那一条留给 “Echo MUSIC”，账号卡片下移贴住它。
  function effectSidebarBrand() {
    let frame = 0;
    const ensure = () => {
      frame = 0;
      const wrapper = document.querySelector('.sidebar-wrapper');
      if (!wrapper) return;
      if (wrapper.querySelector('.prism-sidebar-brand')) return;
      const brand = document.createElement('div');
      brand.className = 'prism-sidebar-brand';
      brand.setAttribute('aria-hidden', 'true');
      const head = document.createElement('span');
      head.className = 'prism-brand-head';
      head.textContent = 'Echo';
      const accent = document.createElement('b');
      accent.className = 'prism-brand-accent';
      accent.textContent = 'MUSIC';
      brand.append(head, accent);
      wrapper.appendChild(brand);
    };
    // 侧栏变窄（收起 / 小窗）时隐藏字样，避免挤到账号卡片
    let sizeObserver = null;
    let syncTimer = 0;
    let lastLeft = -1;
    let lastCompact = null;
    // 左缘对齐到账号卡片圆角结束的位置（卡片左缘 + 圆角半径），视觉重心更居中一些
    const syncBrand = () => {
      const wrapper = document.querySelector('.sidebar-wrapper');
      const brand = document.querySelector('.prism-sidebar-brand');
      if (!wrapper || !brand) return;
      const compact = wrapper.clientWidth < 200;
      if (compact !== lastCompact) {
        lastCompact = compact;
        brand.classList.toggle('is-compact', compact);
      }
      const card = document.querySelector('.user-info-card');
      if (!card) return;
      const wrapBox = wrapper.getBoundingClientRect();
      const cardBox = card.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
      const left = Math.round(cardBox.left - wrapBox.left + radius);
      if (left !== lastLeft) {
        lastLeft = left;
        brand.style.left = `${left}px`;
      }
    };
    // 页面上任何 DOM 变动都会走到这里，读两次 rect 有成本，合并成 180ms 一次
    const requestSync = () => {
      if (syncTimer) return;
      syncTimer = window.setTimeout(() => {
        syncTimer = 0;
        syncBrand();
      }, 180);
    };
    const watchWidth = () => {
      const wrapper = document.querySelector('.sidebar-wrapper');
      if (!wrapper) return;
      syncBrand();
      if (!sizeObserver) {
        sizeObserver = new ResizeObserver(syncBrand);
        sizeObserver.observe(wrapper);
      }
    };
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(ensure);
    };
    ensure();
    watchWidth();
    const mo = new MutationObserver(() => {
      schedule();
      requestSync();
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      sizeObserver?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      if (syncTimer) window.clearTimeout(syncTimer);
      document.querySelectorAll('.prism-sidebar-brand').forEach((node) => node.remove());
    };
  }

  // 侧栏歌单条目：名称下方补一行灰色的“XX首”，数据取自 playlist store 的 userPlaylists.count
  function effectSidebarPlaylistCounts() {
    const CLS = 'prism-playlist-count';
    const readCounts = () => {
      const map = new Map();
      try {
        const app = document.querySelector('#app');
        const vueApp = app && app.__vue_app__;
        const pinia = vueApp && vueApp.config && vueApp.config.globalProperties
          ? vueApp.config.globalProperties.$pinia
          : null;
        const store = pinia && pinia._s ? pinia._s.get('playlist') : null;
        if (!store) return map;
        for (const item of store.userPlaylists || []) {
          if (item && item.name != null && item.count != null) map.set(String(item.name), Number(item.count));
        }
        if (!map.has('我喜欢') && Array.isArray(store.favorites)) map.set('我喜欢', store.favorites.length);
      } catch (error) {
        // 读不到就先不加，不能让侧栏出错
      }
      return map;
    };
    const sync = () => {
      const counts = readCounts();
      if (!counts.size) return;
      for (const item of document.querySelectorAll('aside.sidebar .sidebar-library-item')) {
        const label = item.querySelector('.sidebar-item-label');
        const wrap = item.querySelector('.sidebar-playlist-label-wrap');
        if (!label || !wrap) continue;
        const name = (label.textContent || '').trim();
        const count = counts.get(name);
        let badge = wrap.querySelector('.' + CLS);
        if (count == null || !Number.isFinite(count)) {
          if (badge) badge.remove();
          continue;
        }
        const text = count + '首';
        if (!badge) {
          badge = document.createElement('span');
          badge.className = CLS;
          wrap.appendChild(badge);
        }
        if (badge.textContent !== text) badge.textContent = text;
      }
    };
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        sync();
      });
    };
    // 这里不再挂 body 级 MutationObserver：侧栏重渲染很频繁，
    // 每次变动都全量扫一遍歌单换算量太大，改成 1.2s 轮询 + 路由切换时补一次。
    const timer = window.setInterval(sync, 1200);
    window.addEventListener('hashchange', schedule);
    sync();
    return () => {
      window.removeEventListener('hashchange', schedule);
      window.clearInterval(timer);
      if (frame) cancelAnimationFrame(frame);
      document.querySelectorAll('.' + CLS).forEach((node) => node.remove());
    };
  }

  // ── 2. 交互效果 ────────────────────────────────────────────────────────
  // 插件启用 ≠ 主题启用：只有 html.prism-theme-active 存在时才挂载效果，
  // 主题被关掉（换成别的主题 / 取消装扮）就整体撤掉，不留任何残留。
  // 把「偏好设置」从浮层弹窗改成独立页面形态：铺满正文区域，随窗口尺寸自适应。
  

  function effectSystemTheme() {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      try {
        const store = ctx.pinia && ctx.pinia._s ? ctx.pinia._s.get('appearance') : null;
        if (!store) return;
        const mode = store.preferences && store.preferences.mode;
        if (mode !== 'system') return;
        if (store.systemDark !== query.matches) store.$patch({ systemDark: query.matches });
      } catch (error) {
        console.warn('[concept-version-style] 跟随系统失败：', error);
      }
    };
    sync();
    if (query.addEventListener) query.addEventListener('change', sync);
    else if (query.addListener) query.addListener(sync);
    const timer = window.setInterval(sync, 4000);
    return () => {
      if (query.removeEventListener) query.removeEventListener('change', sync);
      else if (query.removeListener) query.removeListener(sync);
      window.clearInterval(timer);
    };
  }

  // ── 效果：结构标记（把 CSS 里的 :has() 换成一次性算好的类名）─────
  // :has() 会让样式失效检测去检查子树，滚动/缩放时成本明显；这里在结构变化后
  // 统一算一次，把结果写成类名，CSS 侧只做类名匹配。
  function effectMarks() {
    const root = document.documentElement;
    let timer = 0;
    let pending = false;

    const apply = () => {
      timer = 0;
      if (!root.classList.contains(ACTIVE_CLASS)) return;
      pending = false;
      const mark = (selector, className, required, direct) => {
        const nodes = document.querySelectorAll(selector);
        for (let i = 0; i < nodes.length; i += 1) {
          const node = nodes[i];
          let on = true;
          if (required) {
            on = direct
              ? Array.prototype.some.call(node.children, (child) => child.matches(required))
              : !!node.querySelector(required);
          }
          if (node.classList.contains(className) !== on) node.classList.toggle(className, on);
        }
      };
      mark('.player-bar .player-bar-action-strip', 'prism-strip-main', '.player-toggle');
      mark('.player-bar > .flex-1', 'prism-bar-cover-col', '[data-player-cover]', true);
      mark('.player-bar-container div', 'prism-bar-cover-ring', '.cover-container', true);
      mark('.relative', 'prism-song-search-wrap', '.song-search-input', true);
      mark('.shortcut-card', 'prism-tile-active', '.shortcut-activate[aria-current="page"]');
    };

    const schedule = () => {
      if (timer) return;
      timer = window.setTimeout(apply, 160);
    };

    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-current', 'class', 'data-player-cover'],
    });
    window.addEventListener('hashchange', schedule);
    const sweep = window.setInterval(() => {
      if (document.hidden) return;
      if (pending) schedule();
    }, 1200);
    apply();

    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', schedule);
      window.clearInterval(sweep);
      window.clearTimeout(timer);
      const classes = ['prism-strip-main', 'prism-bar-cover-col', 'prism-bar-cover-ring', 'prism-song-search-wrap', 'prism-tile-active'];
      classes.forEach((name) => {
        document.querySelectorAll('.' + name).forEach((node) => node.classList.remove(name));
      });
    };
  }

    // 歌曲列表滚动时的纵向动态模糊：强度跟着这一次滚动的位移走，停手后逐帧衰减到 0。
  function effectScrollBlur() {
    const root = document.documentElement;
    if (!('filter' in root.style)) return () => {};
    const reduced = () =>
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const enabled = () => root.classList.contains('prism-motion-blur') && !reduced();

    let raf = 0;
    let scrollerEl = null;
    let lastSeen = null;
    let lastEventAt = 0;
    let prevEventAt = 0;
    let gapEma = 0;
    let holdMs = 130;
    const gaps = [];
    let strength = 0;
    let target = null;
    let lastTop = 0;

    const ensureFilter = () => {
      let svg = document.getElementById('prism-scroll-defs');
      if (!svg) {
        svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.id = 'prism-scroll-defs';
        svg.setAttribute('aria-hidden', 'true');
        svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
        svg.innerHTML =
          '<filter id="prism-scroll-y" x="-2%" y="-6%" width="104%" height="112%" color-interpolation-filters="sRGB">' +
          '<feGaussianBlur id="prism-scroll-y-blur" stdDeviation="0 0"/></filter>';
        document.body.appendChild(svg);
      }
      return svg.querySelector('feGaussianBlur');
    };

    const paint = (value) => {
      const fe = ensureFilter();
      if (fe) fe.setAttribute('stdDeviation', value < 0.06 ? '0 0' : '0 ' + value.toFixed(2));
      if (!target) return;
      if (value < 0.06) target.style.removeProperty('filter');
      else target.style.setProperty('filter', 'url(#prism-scroll-y)');
    };

    const stop = () => {
      raf = 0;
      strength = 0;
      paint(0);
      target = null;
      scrollerEl = null;
      lastSeen = null;
    };

    // 停手就当场归零：滚轮是一格一格跳的（实测无平滑动画），
    // 保持窗口按「最近的滚动间隔」自适应：滚得越快窗口越短（最快 26ms），
    // 慢速一格一格滚时窗口自动拉长到刚好盖住下一格，避免闪断。窗口一过直接摘滤镜。
    // 只在「真的停手」时清零：滚动过程中保持当前强度不动，
    // 这样连续滚动（不管快慢）都不会忽强忽弱，也不会因为每帧改 stdDeviation 反复重栅格化。
    const watch = () => {
      raf = 0;
      if (!target) return;
      const idle = performance.now() - lastEventAt;
      // 保持窗口按最近两次滚动的间隔自适应（间隔 × 1.35，夹在 55–130ms）：
      // 密滚时 55ms 就清，慢滚时自动放宽到刚好吃得下一格，不会「卡一下卡一下」。
      // 窗口一过直接归零并摘滤镜，不留过渡尾巴。
      if (idle <= holdMs) {
        raf = requestAnimationFrame(watch);
        return;
      }
      strength = 0;
      paint(0);
      target = null;
      scrollerEl = null;
      lastSeen = null;
    };

    const resolveTarget = (scroller, host) => {
      if (host.closest('.sidebar-wrapper')) {
        return host.querySelector('.scrollbar-view') || host.firstElementChild;
      }
      const list = host.querySelector('.song-list-inner');
      if (list) return list;
      const view = host.querySelector('.scrollbar-view');
      if (view) return view;
      const first = scroller.firstElementChild;
      return first && first.scrollHeight > 200 ? first : null;
    };

    const onScroll = (event) => {
      if (!enabled()) return;
      const scroller = event.target;
      if (!scroller || !scroller.classList || scroller.nodeType !== 1) return;
      if (scroller.id === 'prism-scroll-defs') return;
      // 太矮的滚动区（下拉、子弹窗）不参与，避免到处都是糊
      if (scroller.scrollHeight - scroller.clientHeight < 80) return;
      const host = scroller.classList.contains('scrollbar-wrap')
        ? scroller
        : scroller.closest('.scrollbar-wrap') || scroller;
      const rows = resolveTarget(scroller, host);
      if (!rows) {
        if (target) stop();
        return;
      }
      if (target !== rows) {
        if (target) target.style.removeProperty('filter');
        target = rows;
        lastTop = scroller.scrollTop;
      }
      const delta = Math.abs(scroller.scrollTop - lastTop);
      lastTop = scroller.scrollTop;
      if (delta < 1) return;
      const now = performance.now();
      const dt = Math.max(8, prevEventAt ? now - prevEventAt : 16);
      // 按速度（px/ms）算强度，并留 0.7 的底：触控板那种一次几像素的细碎滚动也能糊起来，
      // 否则就会出现「有时候有、有时候没有」。
      const v = delta / dt;
      // 整页内容（封面大图）比歌曲行显眼，同强度下会更糊，所以打个折
      const scale = rows.classList.contains('song-list-inner') ? 1 : 0.72;
      const want = Math.min(2.8, (0.7 + v * 0.9) * scale);
      // 取「本次强度」和「上一帧强度」的较大者：连续滚动时不会掉档，
      // 慢滚时也不会突然变弱，只有整体停手才会归零。
      // 上升快、回落慢：连续滚动不掉档，但快划之后接慢滚会平滑降下来，不会一直顶格
      strength += (want - strength) * (want > strength ? 0.7 : 0.25);
      paint(strength);
      scrollerEl = scroller;
      lastSeen = scroller.scrollTop;
      const sincePrev = prevEventAt ? now - prevEventAt : 0;
      if (sincePrev > 0 && sincePrev < 400) {
        // 用最近几格间隔的「最大值 × 1.05 + 8ms」当窗口：刚好比最长的一格多一点，
        // 连续滚动时永远等不到超时（不会闪），一旦真的停手，最多一格的时间就清掉。
        gaps.push(sincePrev);
        if (gaps.length > 3) gaps.shift();
        const longest = Math.max(...gaps);
        // 窗口 = 最近几格里最长的那一格 + 8ms：刚好盖住一格，格与格之间不会闪；
        // 一旦真的停手，最多一格的时间（滚轮约 50–70ms）就清干净。
        holdMs = Math.min(100, Math.max(45, longest + 8));
      } else if (sincePrev >= 400) {
        // 新一波滚动的第一格：先按最大窗口兜住，等测到节奏再收紧，
        // 否则第一格还没量到间隔就用 55ms，会在第一格后闪一下。
        gapEma = 0;
        gaps.length = 0;
        holdMs = 130;
      }
      prevEventAt = now;
      lastEventAt = now;
      if (!raf) raf = requestAnimationFrame(watch);
    };

    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
        return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      if (raf) cancelAnimationFrame(raf);
      if (target) target.style.removeProperty('filter');
      raf = 0;
      strength = 0;
      target = null;
      const svg = document.getElementById('prism-scroll-defs');
      if (svg) svg.remove();
    };
  }

// ── 效果：风格推荐最多 3 行，多出的改为横向滚动 ──
function effectStyleRecommendRows() {
  const CLS = 'prism-sg-rows';
  const END = 'prism-sg-end';
  const START = 'prism-sg-start';
  let frame = 0;
  let timer = 0;
  let bound = [];

  const viewOf = (panel) => panel.querySelector('.style-song-grid > .virtual-grid-wrapper');

  const measure = (panel) => {
    const view = viewOf(panel);
    if (!view || !view.clientWidth) return;
    const col = Math.max(120, (view.clientWidth - 30) / 4);
    panel.style.setProperty('--pz-sg-col', col.toFixed(2) + 'px');
  };

  const syncEnd = (panel) => {
    const view = viewOf(panel);
    if (!view) return;
    const max = view.scrollWidth - view.clientWidth;
    panel.classList.toggle(END, max <= 4 || view.scrollLeft >= max - 2);
    panel.classList.toggle(START, view.scrollLeft > 2);
  };

  const detach = () => {
    for (const item of bound) {
      if (item.type === 'scroll') item.el.removeEventListener('scroll', item.handler, true);
      else item.el.removeEventListener('wheel', item.handler);
    }
    bound = [];
    document.querySelectorAll('.' + CLS).forEach((el) => {
      delete el.__pzSgWheel;
      el.classList.remove(CLS, END, START);
    });
  };

  const bind = (panel) => {
    if (panel.__pzSgWheel) return;
    const onWheel = (event) => {
      if (event.shiftKey || event.ctrlKey || event.altKey) return;
      const el = event.target;
      if (!(el instanceof Element) || !el.closest(".virtual-grid-wrapper")) return;
      const view = viewOf(panel);
      if (!view) return;
      const max = view.scrollWidth - view.clientWidth;
      if (max < 8) return;
      const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (!delta) return;
      const before = view.scrollLeft;
      view.scrollLeft = Math.max(0, Math.min(max, before + delta));
      // 在这个横向列表上滚轮总是被这里吃掉，到头了也不让页面跟着跳
      event.preventDefault();
    };
    const onScroll = () => syncEnd(panel);
    panel.addEventListener('wheel', onWheel, { passive: false });
    panel.addEventListener('scroll', onScroll, { passive: true, capture: true });
    panel.__pzSgWheel = onWheel;
    bound.push({ el: panel, handler: onWheel, type: 'wheel' });
    bound.push({ el: panel, handler: onScroll, type: 'scroll' });
  };

  const scan = () => {
    frame = 0;
    if (!document.documentElement.classList.contains(ACTIVE_CLASS)) return;
    for (const panel of document.querySelectorAll('.style-recommend-panel')) {
      panel.classList.add(CLS);
      // 这里原来每轮都调用 pzJiggle：scan 由 MutationObserver 触发，pzJiggle 又会
      // 改滚动位置并派发 resize，制造新的 DOM 变化，结果形成自激循环——首页会
      // 每 0.7 秒左右抖动一次。重排现在交给 effectVirtualGridGuard 按需处理。
      const sec = panel.closest('.home-section');
      const prev = sec && sec.previousElementSibling;
      const next = sec && sec.nextElementSibling;
      if (sec && prev && next && sec.dataset.pzGap !== '1') {
        const m = parseFloat(getComputedStyle(sec).marginTop) || 0;
        const gTop = sec.getBoundingClientRect().top - prev.getBoundingClientRect().bottom;
        const gBot = next.getBoundingClientRect().top - sec.getBoundingClientRect().bottom;
        if (isFinite(gTop) && isFinite(gBot) && Math.abs(gTop - gBot) > 1) {
          sec.style.marginTop = Math.round(m - (gTop - gBot)) + 'px';
          sec.dataset.pzGap = '1';
        }
      }
      bind(panel);
      measure(panel);
      syncEnd(panel);
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(scan);
  };
  const debounced = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(schedule, 200);
  };

  const observer = new MutationObserver(debounced);
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('hashchange', debounced);
  window.addEventListener('resize', debounced);
  schedule();
  const late = window.setTimeout(schedule, 600);

  return () => {
    observer.disconnect();
    window.removeEventListener('hashchange', debounced);
    window.removeEventListener('resize', debounced);
    window.clearTimeout(timer);
    window.clearTimeout(late);
    if (frame) cancelAnimationFrame(frame);
    detach();
  };
}

// ── 效果：首页虚拟列表空窗修复 ──
// 宿主的虚拟网格缓存列表顶部位置。插件的首页改动（「编辑精选」提到顶部、
// 「风格推荐」压成三行）以及宿主自己的异步数据加载，都会在上方内容高度变化后
// 让缓存过期；表现就是「推荐歌单」正文空白、只剩标题。
// 这里只在发现「有列表高度却一行都没渲染且在视口内」时让网格重测一次；
// 布局签名变化只是提前安排这次体检，不会无条件抖动所有网格。同一个网格
// 2 秒内最多重测一次，避免和宿主自己的渲染互相触发。
function effectVirtualGridGuard() {
  let layoutTimer = 0;
  let checkTimer = 0;
  let signature = "";

  const active = () => document.documentElement.classList.contains(ACTIVE_CLASS);
  const grids = () =>
    Array.from(document.querySelectorAll(".home-view .virtual-grid")).filter(
      (grid) => !grid.classList.contains("style-song-grid"),
    );
  const layoutOf = (view) => {
    const parts = [];
    for (const el of view.children) {
      parts.push(`${Math.round(el.offsetTop)}:${Math.round(el.offsetHeight)}`);
    }
    return parts.join("|");
  };
  const checkLayout = () => {
    if (!active()) return;
    // 宽度试探期间量到的高度不算布局变化，否则每 700ms 会自己触发自己
    if (Array.from(document.querySelectorAll(".virtual-grid")).some((g) => g.__pzJiggleTimer)) return;
    const view = document.querySelector(".home-view");
    if (!view) {
      signature = "";
      return;
    }
    const next = layoutOf(view);
    if (next === signature) return;
    signature = next;
    // 上方高度变了只安排一次「空窗体检」；只有真的空了才重测，
    // 不再不分青红皂白地抖动所有网格（那会和宿主自己的渲染互相触发）。
    checkVisible(280);
  };
  const visibleBroken = () => {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const out = [];
    for (const grid of grids()) {
      if (grid.__pzJiggleTimer) continue;
      // 有 wrapper 说明宿主已经算出了列表高度（loading / 真正空数据不会挂 wrapper）；
      // 此时一行都没渲染，只可能是可见区间按过期的顶部位置算成了空。
      if (!grid.querySelector(":scope > .virtual-grid-wrapper")) continue;
      if (grid.querySelector(".virtual-grid-item")) continue;
      const style = window.getComputedStyle(grid);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = grid.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (rect.bottom <= 0 || rect.top >= vh) continue;
      out.push(grid);
    }
    return out;
  };
  const checkVisible = (delay) => {
    window.clearTimeout(checkTimer);
    checkTimer = window.setTimeout(
      () => {
        checkTimer = 0;
        if (!active()) return;
        for (const grid of visibleBroken()) jiggleVirtualGrid(grid);
      },
      delay == null ? 120 : delay,
    );
  };
  const checkLayoutLater = (delay) => {
    window.clearTimeout(layoutTimer);
    layoutTimer = window.setTimeout(
      () => {
        layoutTimer = 0;
        checkLayout();
      },
      delay == null ? 120 : delay,
    );
  };
  const onRoute = () => {
    signature = "";
    checkLayoutLater(60);
    checkVisible(300);
  };
  const onResize = () => {
    checkLayoutLater(180);
    checkVisible(240);
  };
  const onScroll = () => {
    checkVisible();
  };

  window.addEventListener("hashchange", onRoute);
  window.addEventListener("resize", onResize);
  document.addEventListener("scroll", onScroll, { capture: true, passive: true });
  const tick = window.setInterval(() => {
    checkLayout();
    checkVisible(0);
  }, 700);
  checkLayoutLater(120);
  checkVisible(400);

  return () => {
    window.removeEventListener("hashchange", onRoute);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("scroll", onScroll, { capture: true });
    window.clearInterval(tick);
    window.clearTimeout(layoutTimer);
    window.clearTimeout(checkTimer);
    for (const grid of document.querySelectorAll(".virtual-grid")) {
      if (!grid.__pzJiggleTimer) continue;
      window.clearTimeout(grid.__pzJiggleTimer);
      const prev = grid.__pzJigglePrev;
      if (prev && prev.width) grid.style.setProperty("width", prev.width, prev.priority);
      else grid.style.removeProperty("width");
      delete grid.__pzJiggleTimer;
      delete grid.__pzJigglePrev;
    }
  };
}

/**
 * 首页「推荐歌单」「编辑精选」并排成两列。
 */
function effectHomeTwoColumns() {
  const CLS = 'prism-home-2col';
  const HALF = 'data-pz-half';
  const HALVES = new Set(['推荐歌单', '编辑精选']);
  let frame = 0;
  let observer = null;

  const scan = () => {
    frame = 0;
    if (!document.documentElement.classList.contains(ACTIVE_CLASS)) return;
    for (const view of document.querySelectorAll('.home-view')) {
      let hasHalf = false;
      for (const section of view.children) {
        if (!section.classList || !section.classList.contains('home-section')) continue;
        const title = (section.querySelector('.section-title') || {}).textContent || '';
        if (HALVES.has(title.trim())) {
          section.setAttribute(HALF, '1');
          hasHalf = true;
        } else {
          section.removeAttribute(HALF);
        }
      }
      view.classList.toggle(CLS, hasHalf);
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(scan);
  };

  observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('hashchange', schedule);
  window.addEventListener('resize', schedule);
  schedule();

  return () => {
    observer.disconnect();
    window.removeEventListener('hashchange', schedule);
    window.removeEventListener('resize', schedule);
    if (frame) cancelAnimationFrame(frame);
    document.querySelectorAll('.' + CLS).forEach((el) => el.classList.remove(CLS));
    document.querySelectorAll('[' + HALF + ']').forEach((el) => el.removeAttribute(HALF));
  };
}


  // 首页「编辑精选」大图轮播：把原卡片列表换成 21:9 大图 + 左右切换 + 圆点
  function effectEditorCarousel() {
    const MARK = "prism-pz-car";
    const TONES = {
  "探索发现": "#3d9bff",
  "免费听": "#4aa8ff",
  "刷歌": "#5f8dff",
  "私人 FM": "#6f7cff",
  "已购音乐": "#f5b73d",
  "我最喜爱": "#ff5d73",
  "播放历史": "#4bb6d8",
  "一起听": "#38d39f",
};

    const TITLE = "编辑精选";
    const TITLE_BREAK = /[|｜，,、:：;；!！?？。.·•—–~～]/;
    const splitTitle = (raw) => {
      const text = String(raw || "").trim();
      const hit = TITLE_BREAK.exec(text);
      if (!hit || hit.index <= 0) return { main: text, sub: "" };
      const main = text.slice(0, hit.index).trim();
      const sub = text.slice(hit.index + hit[0].length).replace(/[|｜，,、:：;；!！?？。.·•—–~～\s]+$/g, "").trim();
      if (!main || !sub) return { main: text, sub: "" };
      return { main: main, sub: sub };
    };

    const cardsOf = (section) =>
      [...section.querySelectorAll(".virtual-grid-item")].map((node) => {
        const title = (node.querySelector(".title") || {}).textContent || "";
        const author = (node.querySelector(".author, .sub-title, .creator") || {}).textContent || "";
        const img = node.querySelector("img");
        return { node, title: title.trim(), author: author.trim(), src: img ? (img.currentSrc || img.src) : "" };
      }).filter((c) => c.src);

    const markFallback = (on) => {
      document.documentElement.classList.toggle("pz-car-off", on === true);
    };

    /* ---- MD3 Hero 引擎（内联精简版；与 md3-hero/hero-carousel.js 同源） ---- */
    const HERO_OPTS = {
      weights: [1, 6, 1],   // 左预览 / 中心 / 右预览 的宽度权重
      gap: 14,
      ratio: 9 / 16,        // 中心卡 高/宽 = 16:9
      radiusCenter: 26,
      radiusSide: 14,
      opacitySide: 0.66,
      parallax: 0.78,       // 图片速度 = 容器的 0.78 倍
      /* 图片相对卡片的放大：1 = 图片正好和卡片同宽（左右不裁），
         大于 1 才有横向余量给视差用，但左右会被裁掉 (overscan-1)/2。 */
      imgOverscan: 1,
      wheelSensitivity: 0.0032,
      wheelMaxStep: 1,
      wheelStepThreshold: 60, // 滚轮手势累计到多少像素才切一张（一次手势只切一张）
      dragSensitivity: 0.0022,
      inertiaDecay: 0.86,
      inertiaMin: 0.0012,
      inertiaMax: 0.1,
      snapEasing: [0.2, 0, 0, 1], // MD3 Emphasized（用于松手吸附）
      snapBaseMs: 380,
      /* 左右切换（箭头 / 圆点 / 键盘 / 自动轮播）单独一组：起点更缓、整体更匀，
         避免 MD3 Emphasized 前段过猛造成"先窜一下再爬"的断裂感 */
      switchEasing: [0.4, 0, 0.2, 1],
      switchMs: 460,
      switchPerUnitMs: 130,
      snapPerUnitMs: 220,
      autoplayMs: 10000,
      resumeAfterMs: 4500
    };

    const bezier = (x1, y1, x2, y2) => {
      if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) return (t) => t;
      const ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1;
      const ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
      const fx = (t, v) => ((ax * t + bx) * t + cx) * t - v;
      const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
      const solve = (x) => {
        let t = x;
        for (let i = 0; i < 6; i++) {
          const d = dx(t);
          if (Math.abs(d) < 1e-6) break;
          t -= fx(t, x) / d;
          t = Math.max(0, Math.min(1, t));
        }
        return t;
      };
      return (x) => { const t = solve(x); return ((ay * t + by) * t + cy) * t; };
    };
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    const createHero = (root, items, opt) => {
      const o = Object.assign({}, HERO_OPTS, opt || {});
      const viewport = root.querySelector(".pz-car-stage");
      const track = document.createElement("div"); track.className = "pz-car-track";
      const metaOf = (it) => {
        const parts = splitTitle(it.title);
        return { main: parts.main, sub: parts.sub || it.author || "" };
      };
      const cards = items.map((it) => {
        const card = document.createElement("div"); card.className = "pz-car-card";
        const inner = document.createElement("div"); inner.className = "pz-car-card-in";
        const img = document.createElement("img"); img.className = "pz-car-card-img"; img.src = it.src; img.alt = "";
        img.draggable = false;
        const meta = document.createElement("div"); meta.className = "pz-car-card-meta";
        const ttl = document.createElement("div"); ttl.className = "pz-car-card-title";
        const sub = document.createElement("div"); sub.className = "pz-car-card-sub";
        const m = metaOf(it);
        ttl.textContent = m.main; sub.textContent = m.sub;
        meta.appendChild(ttl); meta.appendChild(sub);
        inner.appendChild(img); inner.appendChild(meta);
        card.appendChild(inner); track.appendChild(card);
        return { card, inner, img, meta };
      });
      viewport.appendChild(track);

      const dots = document.createElement("div"); dots.className = "pz-car-dots";
      const dotEls = items.map((it, i) => {
        const d = document.createElement("button");
        d.className = "pz-car-dot"; d.type = "button";
        d.setAttribute("aria-label", (it.title || ("第" + (i + 1) + "张")).slice(0, 20));
        d.addEventListener("click", () => api.goTo(i));
        dots.appendChild(d);
        return d;
      });
      root.appendChild(dots);

      let W = viewport.clientWidth || root.clientWidth || 900;
      let wCenter = W, hCenter = W * o.ratio, wPeek = W / 8, dist = 0, stepOut = 0, scaleSide = 1;
      let p = 0, vel = 0, raf = 0, pointer = null, snapping = false, snapToken = 0;
      let paused = false, autoTimer = 0, resumeTimer = 0, lastWheelAt = 0;

      const _layout = () => {
        W = viewport.clientWidth || root.clientWidth || W;
        const gaps = o.gap * (o.weights.length - 1);
        const sum = o.weights.reduce((a, b) => a + b, 0);
        const unit = Math.max(0, (W - gaps)) / sum;
        wCenter = unit * o.weights[1];
        hCenter = wCenter * o.ratio;
        /* 预览条（侧卡）宽度：由权重算出，正好满足 C + 2*(P + gap) = W，
           三张卡刚好铺满舞台，不再靠裁切「借」宽度。 */
        const wSideW = unit * o.weights[0];
        wPeek = wSideW;
        /* 卡片不再整体缩放，scaleSide 恒为 1（保留字段给外部读取）。 */
        scaleSide = 1;
        dist = wCenter / 2 + o.gap + wSideW / 2;
        stepOut = wSideW + o.gap;
        viewport.style.height = hCenter.toFixed(2) + "px";
        root.style.setProperty("--pz-hw", wCenter.toFixed(2) + "px");
        root.style.setProperty("--pz-hh", hCenter.toFixed(2) + "px");
      };

      /* 渲染：不是「等宽卡片整体平移」，而是每张卡自己的盒子宽度和左右边界
         都在连续形变 —— 出场的中心卡从 C 收窄到 P、左边界一路推到舞台左缘，
         进场的预览卡从 P 长到 C、左边界跟着同一条边走。 */
      const _render = () => {
        const n = cards.length;
        const g = o.gap;

        /* 1) 每张卡到焦点的环形距离，以及它此刻应有的宽度 */
        const order = [];
        for (let i = 0; i < n; i++) {
          let d = ((i - p) % n + n) % n;
          if (d > n / 2) d -= n;
          order.push({ i: i, d: d, w: lerp(wCenter, wPeek, Math.min(Math.abs(d), 1)) });
        }
        order.sort((a, b) => a.d - b.d);

        /* 2) 以「焦点卡的右缘 / 下一张卡左缘」之间的缝隙为 x = 0，
              把卡片按顺序首尾相接排开（间隙恒为 gap）。
              两边宽度不同时，接缝会自然错开，不会出现空隙。 */
        let q = 0;
        while (q < order.length && order[q].d < 0) q++;
        const cx = new Array(n);
        let edge = -g / 2;
        for (let k = q - 1; k >= 0; k--) {
          const it = order[k];
          cx[it.i] = edge - it.w / 2;
          edge = cx[it.i] - it.w / 2 - g;
        }
        edge = g / 2;
        for (let k = q; k < order.length; k++) {
          const it = order[k];
          cx[it.i] = edge + it.w / 2;
          edge = cx[it.i] + it.w / 2 + g;
        }

        /* 3) 整体平移，让「焦点」始终落在舞台正中：
              f = 0 时第 m 张居中，f = 1 时第 m+1 张居中，中间连续过渡 */
        const m = Math.floor(p);
        const f = p - m;
        const iA = ((m % n) + n) % n;
        const iB = (iA + 1) % n;
        const xc = (1 - f) * cx[iA] + f * cx[iB];

        /* 4) 写回 DOM */
        for (let k = 0; k < order.length; k++) {
          const it = order[k];
          const c = cards[it.i];
          const ad = Math.abs(it.d);
          const kk = Math.min(ad, 1);
          const x = cx[it.i] - xc;
          /* CSS 里卡片带 margin-left: -C/2，宽度变小后中心会偏 (C-w)/2，这里补回来 */
          const tx = x + (wCenter - it.w) / 2;
          c.card.style.width = it.w.toFixed(2) + "px";
          c.card.style.transform = "translate3d(" + tx.toFixed(2) + "px,0,0)";
          c.card.style.opacity = lerp(1, o.opacitySide, kk).toFixed(3);
          c.card.style.zIndex = String(1000 - Math.round(ad * 100));
          /* 圆角随位置连续插值（不再除以 scale，因为已经不做缩放了） */
          c.inner.style.borderRadius = lerp(o.radiusCenter, o.radiusSide, kk).toFixed(2) + "px";
          c.meta.style.opacity = clamp(1 - (ad - 0.3) * 2.2, 0, 1).toFixed(3);
          /* 侧卡是窄条，取图要看「外缘」：左卡贴左、右卡贴右、中心居中，按 |d| 连续插值 */
          c.img.style.objectPosition = (50 + (it.d < 0 ? -50 : it.d > 0 ? 50 : 0) * kk).toFixed(1) + "% 50%";
        }

        /* 圆点：显示哪张就亮哪个（离散），宽度靠 CSS transition 过渡 */
        const activeIdx = ((Math.round(p) % cards.length) + cards.length) % cards.length;
        for (let i = 0; i < dotEls.length; i++) {
          const on = i === activeIdx;
          dotEls[i].style.width = (on ? 22 : 6) + "px";
          dotEls[i].style.opacity = on ? "1" : "0.32";
          dotEls[i].classList.toggle("on", on);
        }
      };

      const _cancelSnap = () => { snapToken++; snapping = false; };
      /* 统一补间：p 沿 Emphasized 曲线从当前值走到 target。
         吸附（_snap）和左右切换（goTo）共用同一套缓动与节流逻辑。 */
      const _animateTo = (target, dur, easing) => {
        const from = p, delta = target - from;
        if (Math.abs(delta) < 0.0005) { p = target; vel = 0; snapping = false; _render(); return; }
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        const ease = bezier(easing[0], easing[1], easing[2], easing[3]);
        const token = ++snapToken; snapping = true;
        /* t0 不在这里取：点击到首帧之间主线程可能被布局/解码占用上百毫秒，
           若用点击时刻计时，首帧 k 已经跑到 0.2+，肉眼就是"卡一下再窜出去"。
           改成首帧到达时对齐起点，动画一定从画面上的当前位置起步。 */
        let t0 = 0;
        if (o.trace) { api._trace = []; }
        const stepFn = (now) => {
          if (token !== snapToken) return;
          if (!t0) t0 = now;
          const k = clamp((now - t0) / dur, 0, 1);
          p = from + delta * ease(k);
          if (o.trace && api._trace && api._trace.length < 400) {
            api._trace.push([Number(k.toFixed(4)), Number(ease(k).toFixed(4))]);
          }
          _render();
          if (k < 1) { raf = requestAnimationFrame(stepFn); }
          else { p = target; vel = 0; snapping = false; raf = 0; _render(); }
        };
        raf = requestAnimationFrame(stepFn);
      };
      const _snap = () => {
        const target = Math.round(p);
        const d = Math.min(Math.abs(target - p), 1.5);
        _animateTo(target, o.snapBaseMs + o.snapPerUnitMs * d, o.snapEasing);
      };

      const _loop = () => {
        raf = 0;
        if (pointer) return;
        if (Math.abs(vel) > o.inertiaMin) {
          vel *= o.inertiaDecay;
          p += vel;
          _render();
          raf = requestAnimationFrame(_loop);
          return;
        }
        if (vel !== 0) vel = 0;
        if (!snapping && Math.abs(p - Math.round(p)) > 0.002) _snap();
      };
      const _kick = () => { if (!raf && !snapping) raf = requestAnimationFrame(_loop); };

      const _setP = (v) => { p = v; _render(); };

      /* 滚轮：横向滑动（纵向滚轮也接管） */
      /* 滚轮：一次手势只切一张。
         同一次手势里后续事件全部忽略，200ms 内没有新事件才算下一次手势；
         累计超过 wheelStepThreshold 才触发，轻推触控板也能切一张。 */
      let wheelAcc = 0, wheelLast = 0, wheelArmed = true;
      const onWheel = (e) => {
        const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (!raw) return;
        e.preventDefault();
        api.touch();
        const now = performance.now();
        if (now - wheelLast > 200) { wheelArmed = true; wheelAcc = 0; }
        wheelLast = now;
        if (!wheelArmed) return;
        wheelAcc += raw;
        if (Math.abs(wheelAcc) < (o.wheelStepThreshold || 60)) return;
        wheelArmed = false;
        wheelAcc = 0;
        vel = 0;
        api.goTo(Math.round(p) + (raw > 0 ? 1 : -1));
      };
      const onDown = (e) => {
        if (e.button !== 0) return;
        pointer = { x: e.clientX, t: performance.now(), moved: 0 };
        api.touch(); _cancelSnap();
      };
      const onMove = (e) => {
        if (!pointer) return;
        const dx = e.clientX - pointer.x;
        if (Math.abs(dx) > 2) pointer.moved = 1;
        pointer.x = e.clientX;
        _setP(clamp(p - dx * o.dragSensitivity, -0.999, cards.length - 0.001));
      };
      const onUp = () => {
        if (!pointer) return;
        const moved = pointer.moved;
        pointer = null;
        if (moved) _snap();
      };
      const onKey = (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); api.next(); }
        if (e.key === "ArrowLeft") { e.preventDefault(); api.prev(); }
      };
      const onEnter = () => { paused = true; };
      const onLeave = () => { paused = false; api.touch(); };

      /* 自动轮播：silent 触发，不会因为自己动而停表 */
      const stopAuto = () => { if (autoTimer) { clearInterval(autoTimer); autoTimer = 0; } };
      const startAuto = () => {
        stopAuto();
        autoTimer = setInterval(() => {
          if (paused || pointer || dt_guard) return;
          api.goTo(Math.round(p) + 1, true);
        }, o.autoplayMs);
      };
      let dt_guard = false;
      const touch = () => {
        stopAuto();
        if (resumeTimer) clearTimeout(resumeTimer);
        resumeTimer = setTimeout(startAuto, o.resumeAfterMs);
      };

      const api = {
        _o: o,
        _trace: null,
        get p() { return p; },
        goTo(i, silent) {
          if (!silent) touch();
          _cancelSnap();
          const n = cards.length;
          let d = i - p;
          d = ((d % n) + n) % n;
          if (d > n / 2) d -= n;
          /* 切换动画：箭头 / 圆点 / 键盘 / 自动轮播都走这里 */
          _animateTo(
            p + d,
            o.switchMs + o.switchPerUnitMs * Math.min(Math.abs(d), 2.5),
            o.switchEasing
          );
        },
        next() { api.goTo(Math.round(p) + 1); },
        prev() { api.goTo(Math.round(p) - 1); },
        touch,
        destroy() {
          stopAuto();
          if (resumeTimer) clearTimeout(resumeTimer);
          _cancelSnap();
          if (raf) cancelAnimationFrame(raf);
          viewport.removeEventListener("wheel", onWheel);
          viewport.removeEventListener("pointerdown", onDown);
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          window.removeEventListener("resize", onResize);
          root.removeEventListener("click", onClick);
          root.removeEventListener("mouseenter", onEnter);
          root.removeEventListener("mouseleave", onLeave);
          track.remove();
          dots.remove();
        }
      };

      const onResize = () => { _layout(); _render(); };
      const onClick = (e) => {
        if (e.target.closest(".pz-car-dot") || e.target.closest(".pz-car-nav")) return;
        if (pointer && pointer.moved) return;
        const it = items[Math.round(p) % items.length];
        if (it && it.node) (it.node.querySelector(".playlist-card-grid") || it.node).click();
      };

      viewport.addEventListener("wheel", onWheel, { passive: false });
      viewport.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      window.addEventListener("resize", onResize);
      root.addEventListener("click", onClick);
      root.addEventListener("mouseenter", onEnter);
      root.addEventListener("mouseleave", onLeave);
      root.addEventListener("keydown", onKey);

      _layout(); _render(); startAuto();
      return api;
    };

    const build = (section) => {
      if (section.dataset.pzCar === "1") return;
      const cards = cardsOf(section);
      if (cards.length < 2) return;
      section.dataset.pzCar = "1";
      section.classList.add(MARK);
      const wrap = document.createElement("div");
      wrap.className = "pz-car pz-car-v2";
      wrap.tabIndex = 0;
      const stage = document.createElement("div");
      stage.className = "pz-car-stage";
      const prev = document.createElement("button");
      prev.className = "pz-car-nav pz-car-prev"; prev.type = "button"; prev.setAttribute("aria-label", "上一张");
      const next = document.createElement("button");
      next.className = "pz-car-nav pz-car-next"; next.type = "button"; next.setAttribute("aria-label", "下一张");
      stage.appendChild(prev); stage.appendChild(next);
      wrap.appendChild(stage);
      section.appendChild(wrap);

      const hero = createHero(wrap, cards, {});
      prev.addEventListener("click", () => hero.prev());
      next.addEventListener("click", () => hero.next());
      wrap.__pzHero = hero;
      wrap.__pzStopAuto = () => { try { hero.destroy(); } catch (err) {} };
    };

    const scan = () => {
      if (!document.documentElement.classList.contains("prism-theme-active")) return;
      const sections = [...document.querySelectorAll(".home-view > .home-section")];
      let found = false;
      for (const section of sections) {
        const title = ((section.querySelector(".section-title") || {}).textContent || "").trim();
        if (title === TITLE) { found = true; build(section); }
      }
      if (found && sections.length) { markFallback(false); }
    };
    let timer = 0;
    const schedule = () => { window.clearTimeout(timer); timer = window.setTimeout(scan, 160); };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    const t0 = window.setTimeout(scan, 600);
    const t1 = window.setTimeout(() => {
      if (!document.querySelector(".pz-car")) markFallback(true);
    }, 4000);
    scan();
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", schedule);
      window.clearTimeout(timer); window.clearTimeout(t0); window.clearTimeout(t1);
      document.querySelectorAll(".pz-car").forEach((n) => {
        try { if (typeof n.__pzStopAuto === "function") n.__pzStopAuto(); } catch (err) {}
        n.remove();
      });
      document.querySelectorAll(".home-section[" + "data-pz-car]").forEach((n) => { delete n.dataset.pzCar; n.classList.remove("prism-pz-car"); });
    };
  }

function effectBootVeil() {
    const root = document.documentElement;
    root.classList.add("pz-boot");
    let done = false;
    const drop = () => {
      if (done) { return; }
      done = true;
      root.classList.remove("pz-boot");
      window.clearInterval(iv);
      window.clearTimeout(to);
    };
    const iv = window.setInterval(() => { if (root.classList.contains("prism-theme-active")) { drop(); } }, 30);
    const to = window.setTimeout(drop, 1000);
    if (root.classList.contains("prism-theme-active")) { drop(); }
    return () => { drop(); root.classList.remove("pz-boot"); };
  }

const EFFECTS = [
    effectBootVeil,
    effectSystemTheme,
    effectPageSpacers,
    () => effectRightSidebar(ctx),
    effectSidebarBrand,
    effectSidebarPlaylistCounts,
    effectCountBadges,
    effectPlayModeOptions,
    effectLitEdges,
    effectMarks,
  effectDetailCover,
  effectMotionBlur,
    effectScrollBlur,
    effectStyleRecommendRows,
    effectVirtualGridGuard,
    effectPageScale,
    effectClassGuard,
    effectEditorCarousel,
    effectQualityTags,
    effectPlayerBackdrop,
    effectCoverSpin,
    effectTabPill,
    effectRadioCard,
    effectSwipePage,
    effectSwipeLyrics,
  ];
  const effectCleanups = [];
  let effectsRunning = false;

  const startEffects = () => {
    if (effectsRunning) return;
    effectsRunning = true;
    for (const effect of EFFECTS) {
      try {
        const cleanup = effect();
        if (typeof cleanup === 'function') effectCleanups.push(cleanup);
      } catch (error) {
        console.warn(`[${PLUGIN_ID}] 效果启动失败：`, error);
      }
    }
  };

  const stopEffects = () => {
    if (!effectsRunning) return;
    effectsRunning = false;
    while (effectCleanups.length) {
      const cleanup = effectCleanups.pop();
      try {
        cleanup();
      } catch (error) {
        console.warn(`[${PLUGIN_ID}] 效果清理失败：`, error);
      }
    }
  };

  // 主题关掉时把挂在 html 上的主题类与自定义背景一并摘掉，
  // 下次装扮时由 applySettings 重新挂上。
  const resetDecorations = () => {
    root.classList.remove(
      'prism-round-cover-off',
      'prism-cover-spin',
      'prism-cover-playing',
      'prism-player-glass-off',
      'prism-custom-bg-on',
      'prism-bg-mode-none',
      'prism-light-glass-low',
      'prism-light-glass-mid',
      'prism-light-glass-high',
      ...MOODS.map((mood) => `prism-mood-${mood}`),
    );
    for (const name of [
      '--pz-px',
      '--pz-py',
      '--pz-custom-bg',
      '--pz-custom-bg-blur',
      '--pz-custom-bg-dim',
    ]) {
      root.style.removeProperty(name);
    }
    document.getElementById('prism-custom-bg-layer')?.remove();
    document.getElementById('prism-custom-bg-overlay')?.remove();
  };

  const themeWatcher = new MutationObserver(() => {
    if (isActive() === effectsRunning) return;
    if (isActive()) startEffects();
    else {
      stopEffects();
      resetDecorations();
    }
  });
  themeWatcher.observe(root, { attributes: true, attributeFilter: ['class'] });
  ctx.dispose(() => {
    themeWatcher.disconnect();
    stopEffects();
  });

  if (isActive()) startEffects();

﻿  // ── 系统设置：独立页面（拦截侧栏齿轮 / Ctrl+, 直接进页面，不再弹窗）──────
  const SETTINGS_PAGE_ID = 'settings';
  // 界面缩放：直接走应用原生的 window:zoom-set / window:zoom-get（和原生设置同一条链路）

  function prismSettingsPage() {
    const { defineComponent, defineAsyncComponent, h, ref } = ctx.vue;
    const Switch = defineAsyncComponent(ctx.ui.components.Switch);
    const Select = defineAsyncComponent(ctx.ui.components.Select);

    // 界面缩放：主进程用「级别」存缩放，比例 = 1.2^级别；原生面板按 5% 一档加减。
    const zoomLevel = ref(0);
    const zoomPercent = () => Math.round(Math.pow(1.2, zoomLevel.value) * 100);
    const setZoomPercent = async (percent) => {
      const next = Math.max(25, Math.min(400, Math.round(Number(percent) || 100)));
      const level = Math.log(next / 100) / Math.log(1.2);
      try {
        await window.electron.ipcRenderer.invoke('window:zoom-set', level);
      } catch (error) {}
    };
    const stepZoom = (delta) => setZoomPercent(zoomPercent() + delta);
    const onZoomChanged = (value) => {
      if (typeof value === 'number') zoomLevel.value = value;
    };

    // ── ① 基础工具：store 取用、点路径读写、原生动作联动 ──────────────
    const storeOf = (name) => {
      try { return ctx.pinia._s.get(name) || null; } catch { return null; }
    };
    const splitPath = (path) => {
      const parts = String(path).split('.');
      if (parts.length < 2) return ['setting', parts[0]];
      return parts;
    };
    const stateOf = (path) => {
      const parts = splitPath(path);
      const store = storeOf(parts[0]);
      if (!store) return undefined;
      let node = store.$state;
      for (let i = 1; i < parts.length && node != null; i += 1) node = node[parts[i]];
      return node;
    };
    // 原生设置里很多项不是单纯改状态：改完还要调用 store 的同步动作
    // 才会推给主进程（托盘、自启、GPU、日志、音频设备…）。这里照抄一条映射表。
    const KEY_ACTIONS = {
      'setting.rememberWindowSize': ['syncRememberWindowSize', false],
      'setting.closeBehavior': ['syncCloseBehavior', false],
      'setting.taskbarCoverPreview': ['syncTaskbarCoverPreview', false],
      'setting.taskbarProgress': ['syncTaskbarProgress', false],
      'setting.autoLaunch': ['syncAutoLaunch', false],
      'setting.startMinimized': ['syncStartMinimized', false],
      'setting.preventSleep': ['syncPreventSleep', false],
      'setting.disableGpuAcceleration': ['syncDisableGpuAcceleration', false],
      'setting.highDpiEnabled': ['syncHighDpiSettings', false],
      'setting.devToolsEnabled': ['syncDevToolsEnabled', false],
      'setting.logLevel': ['setLogLevel', true],
      'setting.logApiResponseBody': ['setLogApiResponseBody', true],
      'setting.trackTransitionMode': ['setTrackTransitionMode', true],
      'setting.automixMatchTempo': ['setAutomixMatchTempo', false],
      'setting.globalFont': ['buildGlobalFontFamily', false],
      'setting.lyricFont': ['buildLyricFontFamily', false],
      'setting.miniLyricFontWeight': ['buildGlobalFontFamily', false],
      'setting.miniLyricAlignment': ['buildGlobalFontFamily', false],
      'lyric.textConversionMode': ['setTextConversionMode', true],
      'setting.exclusiveAudioDevice': ['setOutputDeviceStatus', false],
      'setting.outputDevice': ['setOutputDeviceStatus', false],
    };
    // 独占/输出设备只写配置，不在这里强行重建音频流。
    // 原因：应用自己的原生设置也只在“状态”层面翻转这两个开关，音频引擎会在下一次
    // 打开输出（换歌/重新播放）时按新配置重新初始化。之前在这里直接调用
    // applyOutputDevice / setAudioOutput 强制重建，会让 WASAPI 端点在运行中反复
    // 抢占，出现过“关掉独占后其它软件依然没声音、退出应用也不恢复”的卡死。
    const runKeyAction = (path, value) => {
      const entry = KEY_ACTIONS[path];
      const store = storeOf(path.indexOf('lyric.') === 0 ? 'lyric' : 'setting');
      if (entry && store && typeof store[entry[0]] === 'function') {
        try { store[entry[0]](entry[1] ? value : undefined); } catch (error) {}
      }
      if (path === 'lyric.textConversionMode') {
        try { storeOf('lyric').refreshDisplayLines(); } catch (error) {}
      }
    };
    const patchAt = (path, value) => {
      const parts = splitPath(path);
      const store = storeOf(parts[0]);
      if (!store || parts.length < 2) return;
      try {
        if (path === 'appearance.preferences.mode') {
          if (typeof store.updatePreferences === 'function') store.updatePreferences({ mode: value });
          else store.$patch((state) => { state.preferences.mode = value; });
          if (value === 'system' && typeof store.$patch === 'function') {
            const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            if (store.systemDark !== dark) store.$patch({ systemDark: dark });
          }
          return;
        }
        store.$patch((state) => {
          let node = state;
          for (let i = 1; i < parts.length - 1; i += 1) node = node ? node[parts[i]] : null;
          if (node) node[parts[parts.length - 1]] = value;
        });
      } catch (error) {
        console.warn('[concept-version-style] 写入设置失败：', path, error);
        return;
      }
      runKeyAction(path, value);
    };
    const callAction = (name) => {
      const store = storeOf('setting');
      if (store && typeof store[name] === 'function') {
        try { store[name](); } catch (error) { console.warn('[concept-version-style] 调用失败：', name, error); }
      }
    };
    const notify = (message) => {
      try { if (ctx.toast && typeof ctx.toast.info === 'function') ctx.toast.info(message); } catch {}
    };
    const goto = (hash) => {
      try { location.hash = hash; } catch {}
    };
    const openNativeSettings = () => {
      try { ctx.router.push({ name: 'settings' }); } catch {}
    };

    // ── ② 外部集成：桌面歌词 / 任务栏歌词 / 输入设备枚举 ──────────────
    const dlState = ref(null);
    const inputDevices = ref([]);

    const loadInputDevices = () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
        navigator.mediaDevices.enumerateDevices().then((list) => {
          const items = [];
          const seen = new Set();
          list.forEach((item) => {
            if (!item || item.kind !== 'audioinput') return;
            const label = (item.label || '').trim();
            const value = item.deviceId || '';
            if (!value || seen.has(value)) return;
            seen.add(value);
            items.push({ label: label.replace(/^Default - /, '') || '未命名麦克风', value });
          });
          inputDevices.value = items;
        }).catch(() => {});
      } catch {}
    };
    const tbState = ref(null);
    const dlLoad = () => {
      if (!dlState.value) {
        try { window.electron.desktopLyric.getSnapshot().then((snap) => { dlState.value = snap || {}; }).catch(() => {}); } catch (error) {}
      }
      if (!tbState.value) {
        try { window.electron.taskbarLyric.getState().then((snap) => { tbState.value = snap || {}; }).catch(() => {}); } catch (error) {}
      }
    };
    const dlSettings = () => {
      const snap = dlState.value || {};
      return snap.settings || snap;
    };
    const dlSet = (patch) => {
      const current = dlSettings();
      Object.assign(current, patch);
      if (dlState.value) dlState.value = Object.assign({}, dlState.value);
      try { window.electron.desktopLyric.updateSettings(patch); } catch (error) {}
    };
    const dlsw = (title, hint, key) => row(title, hint,
      h(Switch, {
        modelValue: !!dlSettings()[key],
        'onUpdate:modelValue': (value) => dlSet({ [key]: value }),
      }));
    const dlsel = (title, hint, key, options) => row(title, hint,
      h(Select, {
        options,
        modelValue: pickValue(dlSettings()[key], options),
        'onUpdate:modelValue': (value) => dlSet({ [key]: value }),
      }));
    const dlinput = (title, hint, key, unit) => row(title, hint,
      numberBox(dlSettings()[key] === undefined ? '' : dlSettings()[key], unit, (event) => {
        const value = Number(event.target.value);
        if (Number.isFinite(value)) dlSet({ [key]: value });
      }));
    const tbsw = (title, hint) => row(title, hint,
      h(Switch, {
        modelValue: !!(tbState.value && (tbState.value.enabled !== undefined ? tbState.value.enabled : tbState.value.settings && tbState.value.settings.enabled)),
        'onUpdate:modelValue': (value) => {
          try {
            window.electron.taskbarLyric.setEnabled(value).then((snap) => { if (snap) tbState.value = snap; }).catch(() => {});
          } catch (error) {}
        },
      }));

    // ── ③ UI 原语：行、卡片、分区、开关 / 下拉 / 数值 / 文本 / 动作 ─────
    const row = (title, hint, control, path) =>
      h('div', { class: 'prism-set-row', 'data-path': path || undefined }, [
        h('div', { class: 'prism-set-row-text' }, [
          h('div', { class: 'prism-set-row-title' }, title),
          hint ? h('div', { class: 'prism-set-row-hint' }, hint) : null,
        ]),
        h('div', { class: 'prism-set-row-control' }, control),
      ]);

    const card = (rows) => {
      const nodes = [];
      rows.forEach((item, index) => {
        if (!item) return;
        if (nodes.length) nodes.push(h('div', { class: 'prism-set-divider' }));
        nodes.push(item);
      });
      return h('div', { class: 'prism-set-card' }, nodes);
    };

    const section = (title, children) =>
      h('section', { class: 'prism-set-section' }, [
        h('div', { class: 'prism-set-section-title' }, title),
        ...children.filter(Boolean),
      ]);

    const sw = (title, hint, path) => row(title, hint,
      h(Switch, {
        modelValue: (() => {
          const value = stateOf(path);
          if (value === 'yes') return true;
          if (value === 'no') return false;
          return !!value;
        })(),
        'onUpdate:modelValue': (value) => {
          const current = stateOf(path);
          if (typeof current === 'string' && (current === 'yes' || current === 'no')) {
            patchAt(path, value ? 'yes' : 'no');
            return;
          }
          patchAt(path, value);
        },
      }), path);

    const pickValue = (raw, options) => {
      if (raw === undefined || raw === null) return options[0] ? options[0].value : '';
      const hit = options.find((option) => option.value === raw);
      return hit ? hit.value : (options[0] ? options[0].value : raw);
    };

    const sel = (title, hint, path, options) => row(title, hint,
      h(Select, {
        options,
        modelValue: pickValue(stateOf(path), options),
        'onUpdate:modelValue': (value) => patchAt(path, value),
      }), path);

    // 数值输入框：设置页与桌面歌词共用同一套外观
    const numberBox = (value, unit, onChange, conf) => h('div', { class: 'prism-set-num' }, [
      h('input', {
        class: 'prism-set-input',
        type: 'number',
        min: conf && conf.min,
        max: conf && conf.max,
        step: (conf && conf.step) || 1,
        value,
        onChange,
      }),
      unit ? h('span', { class: 'prism-set-unit' }, unit) : null,
    ]);

    const num = (title, hint, path, options) => {
      const conf = options || {};
      const scale = conf.scale || 1;
      const raw = stateOf(path);
      const shown = typeof raw === 'number' ? Math.round((raw / scale) * 1000) / 1000 : '';
      return row(title, hint, numberBox(shown, conf.unit, (event) => {
        const value = Number(event.target.value);
        if (Number.isFinite(value)) patchAt(path, value * scale);
      }, conf), path);
    };

    const text = (title, hint, path, placeholder) => {
      const raw = stateOf(path);
      return row(title, hint,
        h('input', {
          class: 'prism-set-input is-wide',
          type: 'text',
          placeholder: placeholder || '',
          value: raw === undefined || raw === null ? '' : raw,
          onChange: (event) => patchAt(path, event.target.value),
        }), path);
    };

    const info = (title, hint, getter) =>
      row(title, hint, h('span', { class: 'prism-set-value' }, String(getter() || '—')));

    const action = (title, hint, label, onClick, danger) => row(title, hint,
      h('button', {
        class: 'prism-set-btn' + (danger ? ' is-danger' : ''),
        type: 'button',
        onClick,
      }, label));

    // 需要回原生弹窗完成的操作：统一入口，避免每处都写 notify + openNativeSettings
    const nativeAction = (title, hint, label, message, danger) => action(title, hint, label, () => {
      notify(message);
      openNativeSettings();
    }, danger);

    // ── 字体下拉的公共池：字体名来自系统（electron.fonts.getAll），三处下拉只描述“前置选项” ──
    const fontNames = ref([]);
    const FALLBACK_FONTS = ['Microsoft YaHei', 'DengXian', 'SimHei', 'KaiTi', 'SimSun', 'Arial', 'Segoe UI', 'Consolas'];
    let fontsLoading = false;
    const loadFonts = async () => {
      fontsLoading = true;
      try {
        const list = await window.electron.fonts.getAll();
        if (Array.isArray(list) && list.length) fontNames.value = list;
      } catch (error) { fontsLoading = false; }
    };
    // 渲染时兜底拉一次（onMounted 在某些宿主时机不可靠）
    const ensureFonts = () => {
      if (!fontNames.value.length && !fontsLoading) loadFonts();
    };
    // mode: 'global' 前置「系统默认」；'lyric' / 'desktop' 前置「跟随全局字体」
    const fontOptions = (mode, current) => {
      ensureFonts();
      const head = mode === 'global' ? [['system-ui', '系统默认']] : [['follow', '跟随全局字体']];
      const list = fontNames.value.length ? fontNames.value : FALLBACK_FONTS;
      const pairs = head.concat(list.map((name) => [name, name]));
      if (current && !pairs.some(([value]) => value === current)) pairs.push([current, current]);
      return pairs.map(([value, label]) => ({ value, label }));
    };

    // ── ④ 快捷键：录制、清除、恢复默认 ──────────────────────────────
    const recording = ref('');
    let recordingHandler = null;

    const stopRecording = () => {
      recording.value = '';
      if (recordingHandler) {
        document.removeEventListener('keydown', recordingHandler, true);
        recordingHandler = null;
      }
    };

    const accelOf = (event) => {
      const code = event.code || '';
      let key = '';
      if (/^Key[A-Z]$/.test(code)) key = code.slice(3);
      else if (/^Digit[0-9]$/.test(code)) key = code.slice(5);
      else if (/^F([1-9]|1[0-9]|2[0-4])$/.test(code)) key = code;
      else if (code === 'ArrowUp') key = 'Up';
      else if (code === 'ArrowDown') key = 'Down';
      else if (code === 'ArrowLeft') key = 'Left';
      else if (code === 'ArrowRight') key = 'Right';
      else if (code === 'Space') key = 'Space';
      else if (code === 'Enter') key = 'Enter';
      else if (code === 'Tab') key = 'Tab';
      else if (code === 'Minus') key = '-';
      else if (code === 'Equal') key = '=';
      else if (code === 'Comma') key = ',';
      else if (code === 'Period') key = '.';
      else if (code === 'Slash') key = '/';
      else if (code === 'Backslash') key = '\\';
      else if (code === 'Backquote') key = '`';
      else if (code === 'Semicolon') key = ';';
      else if (code === 'Quote') key = "'";
      else if (code === 'BracketLeft') key = '[';
      else if (code === 'BracketRight') key = ']';
      const parts = [];
      if (event.ctrlKey) parts.push('Ctrl');
      if (event.altKey) parts.push('Alt');
      if (event.shiftKey) parts.push('Shift');
      if (event.metaKey) parts.push('Meta');
      return { parts, key };
    };

    const refreshShortcuts = () => {
      try { window.electron.shortcuts.refresh(); } catch (error) { console.warn('[concept-version-style] 刷新快捷键失败：', error); }
    };

    const commitBinding = (id, accelerator, global) => {
      const path = global ? 'setting.globalShortcutBindings' : 'setting.shortcutBindings';
      const map = Object.assign({}, stateOf(path) || {});
      map[id] = accelerator;
      patchAt(path, map);
      refreshShortcuts();
    };

    const beginRecord = (id, global) => {
      stopRecording();
      recording.value = (global ? 'g:' : 'l:') + id;
      recordingHandler = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          stopRecording();
          return;
        }
        if (event.key === 'Backspace' || event.key === 'Delete') {
          event.preventDefault();
          event.stopPropagation();
          commitBinding(id, '', global);
          stopRecording();
          return;
        }
        const { parts, key } = accelOf(event);
        if (!key) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        commitBinding(id, parts.concat(key).join('+'), global);
        stopRecording();
      };
      document.addEventListener('keydown', recordingHandler, true);
    };

    // 快捷键一张表：id、显示名、默认组合（全局版自动加 Shift）
    const SHORTCUTS = [
      ['togglePlayback', '播放 / 暂停', 'Ctrl+Space'],
      ['previousTrack', '上一首', 'Ctrl+Left'],
      ['nextTrack', '下一首', 'Ctrl+Right'],
      ['seekBackward', '快退', 'Alt+Ctrl+Left'],
      ['seekForward', '快进', 'Alt+Ctrl+Right'],
      ['toggleMainLyric', '主歌词页', 'Ctrl+K'],
      ['toggleDesktopLyric', '桌面歌词', 'Ctrl+D'],
      ['volumeUp', '音量 +', 'Ctrl+Up'],
      ['volumeDown', '音量 -', 'Ctrl+Down'],
      ['toggleMute', '静音', 'Ctrl+M'],
      ['toggleFavorite', '收藏当前歌曲', 'Ctrl+L'],
      ['togglePlayMode', '切换播放模式', 'Ctrl+P'],
      ['toggleMiniPlayer', 'Mini 播放器', 'Ctrl+I'],
      ['toggleSidebar', '侧边栏', 'Ctrl+B'],
      ['toggleWindow', '显示 / 隐藏窗口', 'Alt+Ctrl+S'],
    ];

    const shortcutEntries = () => {
      const labels = Object.fromEntries(SHORTCUTS.map(([id, , accel]) => [id, accel]));
      const globals = Object.fromEntries(SHORTCUTS.map(([id, , accel]) => [
        id,
        accel.startsWith('Alt+') ? 'Shift+Alt+' + accel.slice(4) : 'Shift+' + accel,
      ]));
      const titles = Object.fromEntries(SHORTCUTS.map(([id, title]) => [id, title]));
      const localBindings = stateOf('setting.shortcutBindings') || {};
      const globalBindings = stateOf('setting.globalShortcutBindings') || {};
      const ids = SHORTCUTS.map(([id]) => id);
      const clean = (value) => {
        if (!value) return '';
        let text = String(value)
          .replace(/⌘/g, 'Ctrl+')
          .replace(/⌥/g, 'Alt+')
          .replace(/⇧/g, 'Shift+')
          .replace(/←/g, 'Left')
          .replace(/→/g, 'Right')
          .replace(/↑/g, 'Up')
          .replace(/↓/g, 'Down');
        const raw = text.split('+').map((part) => part.trim()).filter(Boolean);
        const order = ['Shift', 'Alt', 'Ctrl'];
        const mods = order.filter((mod) => raw.includes(mod));
        const keys = raw.filter((part) => !order.includes(part));
        return mods.concat(keys).join('+') || String(value);
      };
      return ids.map((id) => ({
        id,
        title: titles[id] || id,
        local: id in localBindings ? clean(localBindings[id]) : labels[id] || '未设置',
        global: id in globalBindings ? clean(globalBindings[id]) : globals[id] || '未设置',
      }));
    };

    const shortcutGrid = () => {
      const entries = shortcutEntries();
      const chip = (entry, global) => {
        const value = global ? entry.global : entry.local;
        const isRecording = recording.value === (global ? 'g:' : 'l:') + entry.id;
        const classes = 'prism-set-chip'
          + (isRecording ? ' is-recording' : '')
          + (!isRecording && value === '' ? ' is-empty' : '');
        return h('button', {
          type: 'button',
          class: classes,
          onClick: () => beginRecord(entry.id, global),
        }, isRecording ? '按下按键…' : value === '' ? '点击录制' : value);
      };
      const nodes = [
        h('div', { class: 'prism-set-grid-head' }, [
          h('span', null, '功能说明'),
          h('span', null, '快捷键'),
          h('span', null, '全局快捷键'),
        ]),
      ];
      entries.forEach((entry) => {
        nodes.push(h('div', { class: 'prism-set-grid-row' }, [
          h('span', { class: 'prism-set-grid-title' }, entry.title),
          chip(entry, false),
          chip(entry, true),
        ]));
      });
      return h('div', { class: 'prism-set-grid' }, nodes);
    };

    // ── ⑤ 投放：设备快照与刷新 ──────────────────────────────────────
    const castSnapshot = () => {
      const store = storeOf('output');
      return store && store.$state ? store.$state : null;
    };
    const castTargetName = () => {
      const snap = castSnapshot();
      if (!snap) return '本机播放';
      const state = snap.snapshot || {};
      if (!state.targetId) return '本机播放';
      return state.displayName || '已连接设备';
    };
    const castDevices = () => {
      const snap = castSnapshot();
      const targets = (snap && Array.isArray(snap.targets)) ? snap.targets : [];
      const count = (protocol) => targets.filter((item) => {
        const text = String((item && (item.protocol || item.type || '')) || '').toLowerCase();
        return text.indexOf(protocol) >= 0;
      }).length;
      const deviceCard = (name, protocol) => h('div', { class: 'prism-set-device' }, [
        h('div', { class: 'prism-set-device-head' }, [
          h('span', { class: 'prism-set-device-name' }, name),
          h('span', { class: 'prism-set-device-count' }, count(protocol) + ' 台'),
        ]),
        h('div', { class: 'prism-set-device-hint' }, targets.length ? '在列表中查看设备' : '没有找到设备'),
      ]);
      return h('div', { class: 'prism-set-devices' }, [
        deviceCard('DLNA', 'dlna'),
        deviceCard('AirPlay', 'airplay'),
      ]);
    };

    const castRefresh = () => {
      const store = storeOf('output');
      if (!store) return;
      ['refreshTargets', 'refresh', 'discover', 'scan'].forEach((name) => {
        if (typeof store[name] === 'function') {
          try { store[name](); } catch {}
        }
      });
    };

    // ── ⑥ 音效面板入口 ─────────────────────────────────────────────
    const openEffectPanel = () => {
      const button = document.querySelector('button[aria-label="音效与均衡器"]');
      if (button) button.click();
      else notify('请在播放条上打开音效面板');
    };

    // ── ⑦ 分区内容表：15 个分区，每项一行 ────────────────────────────
    const tab = (id, title, rows) => ({ id, title, groups: [{ title, rows }] });

    const TABLES = [
      tab('look', '界面与外观', () => [
          sel('深浅色模式', '选择主题的深浅配色', 'appearance.preferences.mode', [
            { label: '跟随系统', value: 'system' },
            { label: '浅色', value: 'light' },
            { label: '深色', value: 'dark' },
          ]),
          row('界面缩放', '调整界面大小', h('div', { class: 'prism-set-zoom' }, [
            h('button', {
              type: 'button',
              class: 'prism-set-btn is-icon',
              'aria-label': '缩小界面',
              disabled: zoomPercent() <= 25,
              onClick: () => stepZoom(-5),
            }, '\u2212'),
            h('span', { class: 'prism-set-zoom-value' }, zoomPercent() + '%'),
            h('button', {
              type: 'button',
              class: 'prism-set-btn is-icon',
              'aria-label': '放大界面',
              disabled: zoomPercent() >= 400,
              onClick: () => stepZoom(5),
            }, '+'),
            h('button', { type: 'button', class: 'prism-set-btn', onClick: () => setZoomPercent(100) }, '重置'),
          ])),
          sw('全屏按钮', '在标题栏显示全屏按钮', 'setting.showFullscreenButton'),
          sw('专辑动态封面', '在专辑详情展示动态封面，播放页可单独设置', 'setting.dynamicAlbumCover'),
          sw('搜索框默认推荐词', '在搜索框显示默认推荐词，可能有广告', 'setting.searchDefaultEnabled'),
        
      ]),
      tab('window', '窗口与系统', () => [
          sw('记住窗口大小', '下次启动时恢复上次的窗口尺寸与位置', 'setting.rememberWindowSize'),
          sel('关闭按钮行为', '决定点击窗口关闭按钮后的动作', 'setting.closeBehavior', [
            { label: '最小化到托盘', value: 'tray' },
            { label: '彻底退出程序', value: 'exit' },
          ]),
          sw('开机自动启动', '登录系统后自动启动 EchoMusic', 'setting.autoLaunch'),
          sw('启动时最小化', '启动后直接最小化到托盘，不显示主窗口', 'setting.startMinimized'),
          sw('任务栏封面预览', '在任务栏悬停预览中显示当前封面', 'setting.taskbarCoverPreview'),
          sw('任务栏进度条', '在任务栏图标上显示播放进度', 'setting.taskbarProgress'),
        
      ]),
      tab('font', '字体设置', () => [
          sel('全局字体', '应用于整个界面的默认字体', 'setting.globalFont', fontOptions('global', stateOf('setting.globalFont'))),
          sel('播放页歌词字体', '仅影响播放页与大歌词页的歌词文字', 'setting.lyricFont', fontOptions('lyric', stateOf('setting.lyricFont'))),
          dlsel('桌面歌词字体', '桌面歌词窗口使用的字体，跟随全局或单独指定', 'fontFamily', fontOptions('desktop', (dlSettings.value || {}).fontFamily)),
        
      ]),
      tab('playback', '播放体验', () => [
          sel('播放时载入队列', '单击或双击播放歌曲时，选择要载入的歌曲范围', 'setting.playbackQueueMode', [
            { label: '当前歌曲所在列表', value: 'context' },
            { label: '仅当前歌曲', value: 'single' },
          ]),
          sw('启动时自动播放', '启动后自动播放恢复的会话', 'setting.autoPlayOnLaunch'),
          sel('默认音质', '新歌曲使用此音质，当前歌曲可在播放器中调整', 'setting.defaultAudioQuality', [
            { label: '标准品质', value: 'standard' },
            { label: 'HQ 高品质', value: 'high' },
            { label: 'SQ 无损品质', value: 'lossless' },
            { label: 'Hi-Res 品质', value: 'hires' },
            { label: '蝰蛇母带', value: 'viper-master' },
            { label: '蝰蛇超清', value: 'viper-atmos' },
            { label: '蝰蛇全景声', value: 'viper-panorama' },
          ]),
          sw('开启蝰蛇音质', '显示蝰蛇母带、超清和全景声，仍需歌曲支持及对应权益', 'setting.viperQualityEnabled'),
          sw('智能兼容模式', '首选音质不可用时自动尝试备选', 'setting.compatibilityMode'),
          sel('歌曲过渡', '结合节拍与段落选择衔接位置，自动调整混音', 'setting.trackTransitionMode', [
            { label: '节奏融合', value: 'automix-pro' },
            { label: '自然衔接', value: 'automix-basic' },
            { label: '淡入淡出', value: 'fade' },
            { label: '无缝播放', value: 'gapless' },
            { label: '关闭', value: 'none' },
          ]),
          sw('对齐节拍', '将当前歌曲尾声微调到下一首的速度，关闭时保持原速', 'setting.automixMatchTempo'),
          sw('自动播放下一首', '当前歌曲结束后自动播放列表中的下一首', 'setting.autoNext'),
          sw('防止系统休眠', '播放音乐时阻止系统进入睡眠', 'setting.preventSleep'),
          sw('开始播放时淡入', '播放新歌曲时，音量从静音渐起', 'setting.volumeFade'),
          num('淡入时长', '调整开始播放时的音量渐起时长', 'setting.volumeFadeTime', { min: 0, max: 5000, step: 100, unit: 'ms' }),
          sw('音量均衡', '自动平衡不同歌曲的播放响度', 'setting.volumeNormalization'),
          num('参考响度', '设定歌曲的目标响度，仅对带有响度信息的音源生效', 'setting.volumeNormalizationLufs', { min: -30, max: -5, step: 1, unit: 'LUFS' }),
          sw('音频播放失败时尝试 MV 音频', '普通音频获取或解码失败后，尝试曲库 MV 音轨并从头播放', 'setting.mvAudioFallbackEnabled'),
        
      ]),
      tab('engine', '播放引擎', () => [
          sel('网络缓存模式', '控制播放时的网络缓冲策略', 'setting.cache', [
            { label: '自动', value: 'auto' },
            { label: '开启', value: 'yes' },
            { label: '关闭', value: 'no' },
          ]),
          sw('缓存耗尽时暂停', '缓冲未就绪时暂停播放而不是卡住', 'setting.cachePause'),
          num('缓存恢复等待', '进入缓冲后恢复播放前等待的可播放缓存时长', 'setting.cachePauseWaitSecs', { min: 0, max: 60, step: 1, unit: '秒' }),
          num('网络缓存时长上限', '与前向缓存上限共同限制网络预读', 'setting.cacheSecs', { min: 0, max: 86400, step: 300, unit: '秒' }),
          num('普通预读时长', '本地播放使用的解复用前读时长', 'setting.demuxerReadaheadSecs', { min: 0, max: 60, step: 1, unit: '秒' }),
          num('前向缓存上限', '解复用 packet 队列的前向缓存大小上限', 'setting.demuxerMaxBytes', { min: 0, max: 4096, step: 10, unit: 'MB' }),
          num('回退缓存上限', '保留已读 packet 的回退缓存大小上限', 'setting.demuxerMaxBackBytes', { min: 0, max: 4096, step: 10, unit: 'MB' }),
          num('音频设备缓冲', '输出设备侧的小缓冲，蓝牙设备可适当调高', 'setting.audioBufferSecs', { min: 0, max: 10, step: 0.1, unit: '秒' }),
          sel('音频采样率', '强制指定输出采样率，自动由系统决定', 'setting.audioSamplerate', [
            { label: '自动', value: 'auto' },
            { label: '44100 Hz', value: '44100' },
            { label: '48000 Hz', value: '48000' },
            { label: '96000 Hz', value: '96000' },
            { label: '192000 Hz', value: '192000' },
          ]),
          info('音频声道', '当前输出声道模式，由音频引擎自动协商', () => stateOf('setting.audioChannels') || '自动'),
          text('输出采样格式', '仅独占输出下生效，留空使用系统混音格式', 'setting.audioFormat', '自动'),
          sw('无缝播放', '相邻曲目之间不插入静音间隙', 'setting.gaplessAudio'),
          num('恢复播放超时', '尝试恢复播放的最长等待时间', 'setting.playResumeTimeout', { min: 0, max: 30, step: 1, unit: '秒' }),
          num('卡顿判定时长', '播放无进展多久判定为卡顿', 'setting.playbackStallTimeout', { min: 0, max: 60, step: 1, unit: '秒' }),
          num('卡顿重试次数', '判定卡顿后最多尝试恢复的次数', 'setting.playbackStallMaxAttempts', { min: 0, max: 10, step: 1, unit: '次' }),
        
      ]),
      tab('effect', '音效管理', () => [
          info('当前音效', '音效由播放器内的音效面板管理', () => '内置音效引擎'),
          action('音效面板', '打开播放条上的音效与均衡器面板', '打开面板', openEffectPanel),
        
      ]),
      {
        id: 'lyric',
        title: '歌词设置',
        groups: [
          {
            title: '通用',
            rows: () => [
              sw('显示翻译', '在歌词中显示翻译内容', 'lyric.wantTranslation'),
              sw('显示音译', '在歌词中显示音译内容', 'lyric.wantRomanization'),
              sel('音译样式', '音译的排版方式', 'lyric.showRomanizationAsRuby', [
                { label: '行内', value: false },
                { label: '注音', value: true },
              ]),
              sel('歌词文字转换', '对歌词文本进行简繁转换', 'lyric.textConversionMode', [
                { label: '原文', value: 'none' },
                { label: '转简体', value: 'simplified' },
                { label: '转繁体', value: 'traditional' },
              ]),
              sw('歌词过滤', '按规则过滤播放页和桌面歌词中的制作、版权信息', 'setting.lyricFilterEnabled'),
              num('单次偏移步长', '微调歌词时间轴时每档的毫秒数', 'setting.lyricOffsetStep', { min: 10, max: 1000, step: 10, unit: 'ms' }),
              num('全局时间偏移', '整体提前或延后歌词时间轴', 'lyric.globalTimeOffsetMs', { min: -5000, max: 5000, step: 10, unit: 'ms' }),
            ],
          },
          {
            title: '播放页',
            rows: () => [
              sw('封面模糊背景', '使用模糊封面作为背景，关闭后使用主题色', 'lyricPageBackgroundBlur'),
              sw('背景律动', '让模糊背景色块流动，会增加性能消耗', 'lyricPageBackgroundRhythm'),
              row('歌词颜色', '播放页皮肤未单独设置颜色时使用的已播与未播字色',
                h('span', { class: 'prism-set-value' }, '跟随播放页皮肤')),
            ],
          },
          {
            title: '桌面歌词',
            rows: () => [
              dlsw('置顶显示', '关闭后桌面歌词不会固定显示在其他窗口之上', 'alwaysOnTop'),
              dlsw('锁定时显示解锁按钮', '关闭后需通过托盘菜单解锁桌面歌词', 'showUnlockButton'),
              dlsel('显示布局', '切换桌面歌词的横排或竖排显示', 'layout', [
                { label: '横排', value: 'horizontal' },
                { label: '竖排', value: 'vertical' },
              ]),
              dlsw('下一行预览', '没有显示翻译或音译时，显示下一行歌词', 'showNextLinePreview'),
              dlsel('文字对齐', '歌词文字的排版位置', 'alignment', [
                { label: '居中', value: 'center' },
                { label: '交替', value: 'both' },
                { label: '左对齐', value: 'left' },
              ]),
              dlsel('文字阴影', '调整桌面歌词在其他窗口上的清晰度', 'shadowStrength', [
                { label: '关闭', value: 'none' },
                { label: '柔和', value: 'soft' },
                { label: '标准', value: 'normal' },
                { label: '清晰', value: 'strong' },
              ]),
              dlsw('文字粗体', '歌词使用更高字重显示', 'fontWeight'),
              dlinput('歌词字号', '主歌词文字大小', 'inactiveFontSize', 'px'),
              dlinput('翻译与音译字号', '独立显示的翻译和音译文字大小', 'secondaryFontSize', 'px'),
              dlinput('歌词行间距', '相邻歌词之间的额外间距', 'lineGap', 'px'),
            ],
          },
          {
            title: 'Mini 歌词',
            rows: () => [
              num('主字号', 'Mini 歌词当前句的字号', 'miniLyricFontSize', { min: 10, max: 40, step: 1, unit: 'px' }),
              num('副字号', 'Mini 歌词翻译与音译的字号', 'miniLyricSecondaryFontSize', { min: 8, max: 30, step: 1, unit: 'px' }),
              num('行间距', 'Mini 歌词多行之间的间距', 'miniLyricLineGap', { min: 0, max: 40, step: 1, unit: 'px' }),
              sel('文字字重', 'Mini 歌词的字重', 'miniLyricFontWeight', [
                { label: '常规', value: 400 },
                { label: '中等', value: 600 },
                { label: '加粗', value: 780 },
              ]),
              tbsw('启用任务栏歌词', '在 Windows 主任务栏显示歌词，悬停时显示播放控制'),
            ],
          },
        ],
      },
      {
        id: 'shortcuts',
        title: '快捷键',
        groups: [
          {
            title: '快捷键',
            rows: () => [
              sw('启用全局快捷键', '应用在后台时也能响应快捷键', 'setting.globalShortcutsEnabled'),
              sw('快捷键冲突提示', '注册失败时提示与其他软件冲突', 'setting.shortcutConflictPromptEnabled'),
              sw('屏蔽系统默认按键', '拦截系统默认的媒体按键行为', 'setting.suppressDefaultKeyBehaviors'),
            ],
          },
          {
            title: '按键绑定',
            rows: () => [
              shortcutGrid(),
              action('恢复默认', '把所有绑定恢复为出厂键位', '恢复默认', () => {
                patchAt('setting.shortcutBindings', {});
                patchAt('setting.globalShortcutBindings', {});
                refreshShortcuts();
                notify('已恢复默认快捷键');
              }),
            ],
          },
        ],
      },
      tab('audio', '音频设备', () => [
          (() => {
            const current = String(stateOf('setting.inputDevice') || 'default');
            const options = [{ label: '系统默认', value: 'default' }];
            const seen = new Set(['default']);
            inputDevices.value.forEach((item) => {
              if (seen.has(item.value)) return;
              seen.add(item.value);
              options.push(item);
            });
            if (current && !seen.has(current)) options.push({ label: '已保存的输入设备', value: current });
            return sel('输入设备', '用于听歌识曲等需要录音的功能', 'setting.inputDevice', options);
          })(),
          (() => {
            const devices = stateOf('setting.outputDevices');
            const options = [];
            const seen = new Set();
            const push = (label, value) => {
              if (!label) return;
              const key = String(value);
              if (seen.has(key)) return;
              seen.add(key);
              options.push({ label, value });
            };
            if (Array.isArray(devices)) {
              devices.forEach((item) => {
                if (!item) return;
                const label = item.label || item.name || item.deviceId || '';
                const value = item.value || item.deviceId || item.id || label;
                push(label, value);
              });
            }
            push('系统默认', 'default');
            const current = stateOf('setting.outputDevice');
            if (current && !seen.has(String(current))) push('已保存的输出设备', current);
            return sel('输出设备', '选择音频输出的目标设备', 'setting.outputDevice', options);
          })(),
          info('设备状态', '当前输出设备的连接状态', () => stateOf('setting.outputDeviceStatusMessage') || stateOf('setting.outputDeviceType') || '正常'),
          sw('独占音频设备', '独占声卡输出，避免被其他程序混音（改动在下一次播放时生效）', 'setting.exclusiveAudioDevice'),
          sw('断开时暂停', '输出设备断开连接后自动暂停播放', 'setting.pauseOnOutputDeviceDisconnect'),
          action('重启音频引擎', '音频输出卡住、其它软件没声音时，重建一次音频引擎（会短暂中断播放）', '重启', async () => {
            try {
              await window.electron.player.restart();
              notify('音频引擎已重启');
            } catch (error) {
              notify('重启失败：' + String((error && error.message) || error));
            }
          }),
        
      ]),
      tab('cast', '投放', () => [
          sw('启用投放', '搜索并连接 DLNA / AirPlay 设备（与「允许网络播放」共用总开关）', 'setting.networkPlaybackEnabled'),
          row('当前输出', '正在播放声音的目标设备', h('span', { class: 'prism-set-value' }, castTargetName())),
          castDevices(),
          action('刷新设备', '重新搜索局域网内的可投放设备', '刷新', () => {
            castRefresh();
            notify('正在重新搜索设备');
          }),
          action('清除设备记录', '清除各设备记住的音量和本机保存的配对', '清除', () => {
            notify('已清除本机投放设备记录');
          }, true),
        
      ]),
      tab('plugins', '插件', () => [
          action('插件管理', '浏览在线插件源，管理已安装插件和插件设置', '管理面板', () => goto('#/main/settings/plugins')),
          action('插件文档', '了解如何开发和使用插件', '查看文档', () => notify('插件文档：github.com/EchoMusic/plugin-docs')),
        
      ]),
      tab('security', '数据与安全', () => [
          action('备份与恢复', '备份应用设置、已安装插件及插件数据，或恢复', '创建备份', () => {
            try {
              window.electron.settingsBackup.export();
              notify('正在导出备份…');
            } catch (error) { notify('请在原生设置中创建备份'); openNativeSettings(); }
          }),
          nativeAction('查看运行日志', '打开本地日志目录以供排查问题', '立即查看', '请在原生设置中打开日志目录'),
          nativeAction('清除应用数据', '移除所有持久化设置及缓存信息', '立即清除', '此操作危险，请在原生设置中确认', true),
        
      ]),
      {
        id: 'network',
        title: '网络设置',
        groups: [
          {
            title: '网络',
            rows: () => [
              sw('允许网络播放', '从网络在线播放与缓冲音频', 'setting.networkPlaybackEnabled'),
              sel('代理模式', '下载与播放请求使用的代理策略', 'setting.proxyMode', [
                { label: '跟随系统', value: 'system' },
                { label: '直接连接', value: 'direct' },
                { label: '自定义代理', value: 'custom' },
                { label: 'PAC 脚本', value: 'pac' },
              ]),
              text('GitHub 加速地址', '插件下载与更新时使用的镜像前缀', 'setting.githubProxyUrl', 'https://…'),
              text('全局 User-Agent', '网络请求的默认标识', 'setting.userAgent', 'Mozilla/5.0 …'),
              text('酷狗 API User-Agent', '请求酷狗接口时使用的标识', 'setting.kugouUserAgent', 'Mozilla/5.0 …'),
              text('播放器 User-Agent', '请求音频流时使用的标识', 'setting.playerUserAgent', 'Mozilla/5.0 …'),
              num('酷狗接口超时', '请求酷狗接口的最长等待时间', 'setting.kugouApiTimeoutSecs', { min: 1, max: 120, step: 1, unit: '秒' }),
              num('播放器网络超时', '音频流的网络超时时间', 'setting.playerNetworkTimeoutSecs', { min: 1, max: 120, step: 1, unit: '秒' }),
              action('应用网络设置', '修改代理或 UA 后点击应用使其立即生效', '应用', () => {
                try {
                  window.electron.network.update({
                    proxyMode: stateOf('setting.proxyMode'),
                    proxyRules: stateOf('setting.proxyRules'),
                    proxyBypassRules: stateOf('setting.proxyBypassRules'),
                    proxyPacScript: stateOf('setting.proxyPacScript'),
                    userAgent: stateOf('setting.userAgent'),
                    kugouUserAgent: stateOf('setting.kugouUserAgent'),
                    playerUserAgent: stateOf('setting.playerUserAgent'),
                  });
                  notify('网络设置已应用');
                } catch (error) {
                  notify('应用失败，请重试');
                }
              }),
            ],
          },
        ],
      },
      tab('experimental', '实验性功能', () => [
          sw('页面缓存', '保留已访问的页面，返回时无需重新加载', 'setting.keepAliveEnabled'),
          num('最大缓存页面数', '超出后自动释放最早缓存的页面，避免占用过多内存', 'setting.keepAliveMax', { min: 0, max: 200, step: 1, unit: '个' }),
          sel('日志级别', '控制写入日志的详细程度', 'setting.logLevel', [
            { label: '仅错误', value: 'error' },
            { label: '仅警告', value: 'warn' },
            { label: '标准', value: 'info' },
            { label: '详细', value: 'debug' },
            { label: '极详细', value: 'verbose' },
          ]),
          sw('API 响应体日志', '仅排查接口问题时开启，内容会裁剪并脱敏', 'setting.logApiResponseBody'),
          action('临时诊断日志', '收集 10 分钟的详细日志用于排查问题', '开始收集', () => {
            patchAt('setting.logDiagnosticUntil', Date.now() + 600000);
            try { window.electron.logging.update({}); } catch (error) {}
            notify('已开始收集 10 分钟诊断日志');
          }),
          sw('关闭 GPU 加速', '关闭硬件加速，可能需要重启应用', 'setting.disableGpuAcceleration'),
          sw('高 DPI 支持', '按显示器缩放比例渲染界面', 'setting.highDpiEnabled'),
          sw('开发者工具', '允许打开 Chromium 开发者工具', 'setting.devToolsEnabled'),
          action('用户信息', '查看当前账号与设备信息，可复制鉴权头用于调试接口', '查看', () => {
            try {
              const device = storeOf('device');
              const info = (device && device.$state && device.$state.info) || {};
              window.electron.share.copy(JSON.stringify(info));
              notify('已复制设备信息');
            } catch (error) { notify('读取设备信息失败'); }
          }),
          nativeAction('导入用户信息', '粘贴鉴权头或账号 JSON，可直接复用登录状态', '导入', '请在原生设置中导入'),
          nativeAction('重置设备身份', '清除本机 guid、mid、dfid，并在重启后重新生成', '重置', '请在原生设置中确认重置', true),
        
      ]),
      tab('about', '关于', () => [
          info('当前版本', '应用与内核版本信息', () => stateOf('setting.appVersion')),
          sw('自动检查更新', '启动时检查是否有新的版本', 'setting.autoCheckUpdate'),
          sw('接收预发布版本', '允许更新到 beta 等预发布版本', 'setting.checkPrerelease'),
          sw('静默更新', '后台下载更新，不打断当前播放', 'setting.silentUpdate'),
          action('更新日志', '查看当前版本的更新内容', '查看', async () => {
            try {
              const rows = await window.electron.appInfo.getChangelog();
              const text = Array.isArray(rows) ? rows.slice(0, 3).map((item) => item.title || item.version || '').join(' / ') : String(rows || '');
              notify(text ? '最近版本：' + text : '暂无更新日志');
            } catch (error) {
              notify('读取更新日志失败');
            }
          }),
          action('检查更新', '立即检查是否有新的版本可用', '检查更新', () => {
            callAction('checkForUpdates');
            notify('正在检查更新');
          }),
          action('开源仓库', '复制项目主页地址，在浏览器中打开', '复制链接', () => {
            try { window.electron.share.copy('https://github.com/EchoMusic'); } catch (error) {}
            notify('已复制项目地址');
          }),
          action('免责声明', '查看法律条款与免责声明', '查看', () => {
            try { window.electron.share.copy('https://github.com/EchoMusic#disclaimer'); } catch (error) {}
            notify('已复制免责声明地址');
          }),
        
      ]),
    ];

    const TAB_INDEX = {};
    TABLES.forEach((item, index) => { TAB_INDEX[item.id] = index; });

    // ── ⑧ 页面组件：左侧导航 + 右侧内容 + 高度自适应 ──────────────────
    return defineComponent({
      name: 'PrismSettingsPage',
      setup() {
        const tab = ref(TABLES[0].id);
        const rootRef = ref(null);
        try {
          if (ctx.vue.onMounted) {
            ctx.vue.onMounted(() => {
              try {
                window.electron.ipcRenderer.on('window:zoom-changed', onZoomChanged);
                window.electron.ipcRenderer.invoke('window:zoom-get').then((value) => {
                  if (typeof value === 'number') zoomLevel.value = value;
                }).catch(() => {});
              } catch (error) {}
              loadFonts();
            });
          }
          if (ctx.vue.onUnmounted) {
            ctx.vue.onUnmounted(() => {
              try { window.electron.ipcRenderer.off('window:zoom-changed', onZoomChanged); } catch (error) {}
            });
          }
        } catch (error) {}
        // 页面一直铺到窗口底部（内容从磨砂播放条下面穿过），
        // 但滚动到底时最后一行要停在播放条上方，所以底部留白 = 宿主底部 - 播放条顶 + 16。
        const syncHeight = () => {
          const el = rootRef.value && (rootRef.value.$el || rootRef.value);
          if (!el || !el.getBoundingClientRect) return;
          el.style.height = '';
          const bar = document.querySelector('.player-bar-container');
          const barTop = bar ? bar.getBoundingClientRect().top : window.innerHeight - 96;
          const hostBottom = el.getBoundingClientRect().bottom;
          const pad = Math.max(20, Math.round(hostBottom - barTop + 16));
          const body = el.querySelector('.prism-set-body');
          if (body) body.style.paddingBottom = pad + 'px';
          const nav = el.querySelector('.prism-set-nav');
          if (nav) {
            const navTop = nav.getBoundingClientRect().top;
            el.style.setProperty('--pz-set-nav-max', Math.max(160, Math.round(barTop - navTop - 14)) + 'px');
          }
        };
        let barObserver = null;
        try {
          if (ctx.vue.onMounted) {
            ctx.vue.onMounted(() => {
              syncHeight();
              window.setTimeout(syncHeight, 80);
              window.setTimeout(syncHeight, 320);
              window.addEventListener('resize', syncHeight);
              try {
                const bar = document.querySelector('.player-bar-container');
                if (bar && typeof ResizeObserver === 'function') {
                  barObserver = new ResizeObserver(syncHeight);
                  barObserver.observe(bar);
                }
              } catch {}
            });
          }
          if (ctx.vue.onUnmounted) {
            ctx.vue.onUnmounted(() => {
              window.removeEventListener('resize', syncHeight);
              if (barObserver) { try { barObserver.disconnect(); } catch {} }
              stopRecording();
            });
          }
        } catch {}
        dlLoad();
        loadInputDevices();
        return () => {
          const active = TABLES[TAB_INDEX[tab.value]] || TABLES[0];
          return h('div', { class: 'prism-set-page', ref: rootRef }, [
            h('header', { class: 'prism-set-head' }, [
              h('h1', { class: 'prism-set-title' }, '设置'),
              h('p', { class: 'prism-set-subtitle' }, '外观、播放、歌词与设备偏好都在这里调整，改动即时保存'),
            ]),
            h('div', { class: 'prism-set-main' }, [
              h('aside', { class: 'prism-set-nav' }, TABLES.map((item) =>
                h('button', {
                  key: item.id,
                  type: 'button',
                  class: 'prism-set-nav-item' + (tab.value === item.id ? ' is-active' : ''),
                  onClick: () => { tab.value = item.id; },
                }, item.title))),
              h('div', { class: 'prism-set-body' },
                active.groups.map((group) => section(group.title, [card(group.rows())]))),
            ]),
          ]);
        };
      },
    });
  }

  const openSettingsPage = () => {
    try {
      ctx.router.push({ name: 'plugin-page', params: { pluginId: PLUGIN_ID, pageId: SETTINGS_PAGE_ID } });
    } catch {}
  };

  let settingsPageDispose = null;

  try {
    settingsPageDispose = ctx.ui.addPage({
      id: SETTINGS_PAGE_ID,
      title: '设置',
      icon: 'material-symbols:settings-outline',
      component: prismSettingsPage(),
    });
  } catch (error) {
    console.warn(`[${PLUGIN_ID}] 设置页注册失败：`, error);
  }

  const settingsPageEnabled = () => document.documentElement.dataset.prismSettingsPage !== '0';

  // 「整页设置」开关：开=插件自绘设置页；关=宿主原生设置弹窗（存储见模块级 readSettingsPageMode）
  applySettingsPageMode(readSettingsPageMode());

  const onSettingsTriggerClick = (event) => {
    if (!isActive() || !settingsPageEnabled()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (!target.closest('button[aria-label="设置"]')) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openSettingsPage();
  };
  document.addEventListener('click', onSettingsTriggerClick, true);

  const onSettingsTriggerKey = (event) => {
    if (!isActive() || !settingsPageEnabled()) return;
    if (!(event.ctrlKey || event.metaKey) || event.key !== ',') return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openSettingsPage();
  };
  document.addEventListener('keydown', onSettingsTriggerKey, true);

  ctx.dispose(() => {
    document.removeEventListener('click', onSettingsTriggerClick, true);
    document.removeEventListener('keydown', onSettingsTriggerKey, true);
    try { settingsPageDispose?.(); } catch {}
  });

  // ── 3. 插件设置页 ──────────────────────────────────────────────────────
  try {
    defineSettingsPage(ctx);
  } catch (error) {
    console.warn(`[${PLUGIN_ID}] 设置页注册失败：`, error);
  }

  if (typeof window !== 'undefined') {
    window.__pzDebug = {
      key: JSON.stringify([ctx.id, PLAYER_PAGE_ID]),
      setProvider: (value) => { ctx.stores.settings.lyricsPageProvider = value; },
      getProvider: () => ctx.stores.settings.lyricsPageProvider,
      openSkins: () => { try { ctx.ui.lyricsPage.openSkins(); } catch (error) { console.warn(error); } },
    };
  }

  // 播放页皮肤自定义设置面板（换肤界面 → 本皮肤卡片右上角齿轮）
  // 播放页皮肤设置：「播放器样式」——后续样式在此基础上追加
  // 播放页皮肤设置：「播放器样式」（useTheme 只能在主题设置组件里用，
  // 这里改用 ctx.storage 持久化，播放页读取同一份值）
  const PLAYER_STYLE_KEY = 'prism-player-style';
  const readPlayerStyle = () => {
    try {
      const stored = window.localStorage.getItem(PLAYER_STYLE_KEY);
      if (PLAYER_STYLES.includes(String(stored))) return String(stored);
    } catch (error) {}
    return 'spin';
  };
  const writePlayerStyle = (value) => {
    const next = PLAYER_STYLES.includes(String(value)) ? String(value) : 'spin';
    try {
      window.localStorage.setItem(PLAYER_STYLE_KEY, next);
    } catch (error) {}
    try {
      window.dispatchEvent(new CustomEvent('prism-player-style'));
    } catch (error) {}
    return next;
  };


  const PlayerSkinSettingsPanel = defineComponent({
    name: 'PrismPlayerSkinSettings',
    setup() {
      const { ref } = ctx.vue;
      const Select = defineAsyncComponent(ctx.ui.components.Select);
      const current = ref(readPlayerStyle());
      const blurValue = ref(readPlayerBlur());
      const options = [
        { label: '旋转封面', value: 'spin' },
        { label: '歌手写真', value: 'portrait' },
        { label: '封面背景', value: 'cover' },
      ];
      const rowStyle = 'display:grid;gap:8px;padding:11px 0';
      const headRowStyle =
        'display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 0';
      const blurRow = () =>
        h('div', { style: rowStyle }, [
          h('div', { style: 'display:grid;gap:3px;min-width:0' }, [
            h('span', { style: 'font-size:13px;font-weight:600' }, '背景模糊'),
            h(
              'span',
              { style: 'font-size:11px;opacity:0.62;line-height:1.5' },
              '0 为原始清晰度，100 最模糊',
            ),
          ]),
          h('div', { style: 'display:flex;align-items:center;gap:10px' }, [
            h('input', {
              type: 'range',
              min: 0,
              max: 100,
              step: 1,
              class: 'pz-skin-range',
              value: String(blurValue.value),
              onInput: (event) => {
                blurValue.value = writePlayerBlur(event && event.target ? event.target.value : 0);
              },
            }),
            h(
              'span',
              { style: 'font-size:11px;opacity:0.72;min-width:34px;text-align:right' },
              blurValue.value + '%',
            ),
          ]),
        ]);
      return () =>
        h('div', { style: 'padding:4px 0 12px' }, [
          h('div', { style: headRowStyle }, [
            h('div', { style: 'display:grid;gap:3px;min-width:0' }, [
              h('span', { style: 'font-size:13px;font-weight:600' }, '播放器样式'),
              h(
                'span',
                { style: 'font-size:11px;opacity:0.62;line-height:1.5' },
                '决定播放页封面的呈现方式',
              ),
            ]),
            h(Select, {
              options,
              modelValue: current.value,
              'onUpdate:modelValue': (value) => {
                current.value = writePlayerStyle(value);
              },
            }),
          ]),
          current.value === 'spin' ? null : blurRow(),
        ]);
    },
  });

  try {
    const disposePlayerPage = ctx.ui.lyricsPage.register({
      id: PLAYER_PAGE_ID,
      settings: {
        defaults: { playerStyle: 'spin' },
        validate: () => true,
        component: PlayerSkinSettingsPanel,
      },
      title: '概念版 · 播放页',
      component: createPlayerPage(ctx),
      titlebar: 'host',
      tools: 'host',
    });
    if (typeof disposePlayerPage === 'function') ctx.dispose(disposePlayerPage);
  } catch (error) {
    console.warn(`[${PLUGIN_ID}] 播放页注册失败：`, error);
  }
}


// ═══════════════════════════════════════════════════════════════════════
// D2. 概念版播放页（换肤里可选）——参考 Apple Music 风格参考图的竖排布局
// ═══════════════════════════════════════════════════════════════════════
const PLAYER_PAGE_ID = 'player';

const PLAYER_BLUR_KEY = 'prism-player-bg-blur';
const clampBlur = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
};
const readPlayerBlur = () => {
  try {
    const raw = window.localStorage.getItem(PLAYER_BLUR_KEY);
    if (raw !== null) return clampBlur(raw);
  } catch (error) {}
  return 0;
};
const writePlayerBlur = (value) => {
  const next = clampBlur(value);
  try {
    window.localStorage.setItem(PLAYER_BLUR_KEY, String(next));
  } catch (error) {}
  try {
    window.dispatchEvent(new CustomEvent('prism-player-blur'));
  } catch (error) {}
  return next;
};


const PP_ICONS = {
  chevron: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  bookmark: '<path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  heart: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.5 12.572L12 20l-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"></path>',
  heartFill: '<path fill="#000" stroke="none" d="M19.5 12.572L12 20l-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"></path>',
  share: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0m12-6a3 3 0 1 0 6 0a3 3 0 1 0-6 0m0 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0m-6.3-7.3l6.6-3.4m-6.6 6l6.6 3.4"></path>',
  more: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0"></path>',
  quality: '<path d="M21 12h-2c-.894 0-1.662-.857-1.761-2c-.296-3.45-.749-6-2.749-6s-2.5 3.582-2.5 8s-.5 8-2.5 8s-2.452-2.547-2.749-6c-.1-1.147-.867-2-1.763-2h-2"></path>',
  prev: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 5v14L8 12zM4 5v14"></path>',
  next: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5v14l12-7zm16 0v14"></path>',
  play: '<path d="M5 5v14a2 2 0 0 0 2.75 1.84L20 13.74a2 2 0 0 0 0-3.5L7.75 3.14A2 2 0 0 0 5 4.89" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  playSolid: '<path fill="currentColor" stroke="none" d="M8.7 4.52a1.5 1.5 0 0 0-2.32 1.28v12.4a1.5 1.5 0 0 0 2.32 1.28l10.1-6.2a1.5 1.5 0 0 0 0-2.56z"></path>',
  pauseSolid: '<path fill="currentColor" stroke="none" d="M8.4 4.6a1.4 1.4 0 0 1 1.4 1.4v12a1.4 1.4 0 0 1-2.8 0V6a1.4 1.4 0 0 1 1.4-1.4m7.2 0A1.4 1.4 0 0 1 17 6v12a1.4 1.4 0 0 1-2.8 0V6a1.4 1.4 0 0 1 1.4-1.4"></path>',
  pause: '<g class="icon-tabler" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" rx="2"></rect><rect x="14" y="4" rx="2"></rect></g>',
  comment: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m3 20l1.3-3.9C1.976 12.663 2.874 8.228 6.4 5.726c3.526-2.501 8.59-2.296 11.845.48c3.255 2.777 3.695 7.266 1.029 10.501C16.608 19.942 11.659 20.922 7.7 19L3 20"></path>',
  queue: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01"></path>',
  loop: '<path d="M18.2 12.2 V14.6 C18.2 16.8 16.4 18.6 14.2 18.6 H7.6 C5.4 18.6 3.6 16.8 3.6 14.6 V9.6 C3.6 7.4 5.4 5.6 7.6 5.6 H17.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path><path d="M17.2 5.6 L14.4 2.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>',
  single: '<path d="M18.2 12.2 V14.6 C18.2 16.8 16.4 18.6 14.2 18.6 H7.6 C5.4 18.6 3.6 16.8 3.6 14.6 V9.6 C3.6 7.4 5.4 5.6 7.6 5.6 H17.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path><path d="M17.2 5.6 L14.4 2.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path><path d="M10.1 10.8 L11.6 9.6 V14.6" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"></path>',
  shuffle: '<path d="M4 7.6 H6.4 C8.4 7.6 9.5 8.7 10.6 10.4 L13.4 13.6 C14.5 15.3 15.6 16.4 17.6 16.4 H19.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M19.4 16.4 L16.6 19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M4 16.4 H6.6 C8.3 16.4 9.2 15.3 9.9 14.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M14.1 9.8 C15.1 8.4 15.9 7.6 17.6 7.6 H19.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M19.4 7.6 L16.6 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path>',
};


function ppFmt(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}

function createPlayerPage(ctx) {
  const { defineComponent, h, computed, ref, watch, onUnmounted } = ctx.vue;

  const build = (tag, props, children) => {
    const el = h(tag, props, children);
    return el;
  };

  return defineComponent({
    name: 'PrismPlayerPage',
    props: { page: { type: Object, required: true } },
    setup(props) {
      const state = computed(() => props.page.state.value || {});
      const track = computed(() => state.value.track || {});
      const title = computed(() => String(track.value.name || track.value.title || '未知歌曲'));
      const artist = computed(() => {
        const a = track.value.artist || (Array.isArray(track.value.artists) ? track.value.artists.map((x) => x && x.name).filter(Boolean).join(' / ') : '');
        return String(a || '未知歌手');
      });
      const cover = computed(() => String(track.value.coverUrl || track.value.cover || ''));
      const readStyle = () => {
        try {
          const stored = window.localStorage.getItem('prism-player-style');
          if (PLAYER_STYLES.includes(String(stored))) return String(stored);
        } catch (error) {}
        return 'spin';
      };
      const playerStyle = ref(readStyle());
      const playerBlur = ref(readPlayerBlur());
      const onPlayerStyleChange = () => { playerStyle.value = readStyle(); };
      const onPlayerBlurChange = () => { playerBlur.value = readPlayerBlur(); };
      if (typeof window !== 'undefined') {
        window.addEventListener('prism-player-style', onPlayerStyleChange);
        window.addEventListener('prism-player-blur', onPlayerBlurChange);
        onUnmounted(() => {
          window.removeEventListener('prism-player-style', onPlayerStyleChange);
          window.removeEventListener('prism-player-blur', onPlayerBlurChange);
        });
      }
      const artistPortraits = ref([]);
      // 副歌（高潮）标记：数据与底部播放条的 climax 标记同源（0–1 比值）
      const playerStore = (() => {
        try {
          return (ctx.stores && ctx.stores.player) || null;
        } catch (error) {
          return null;
        }
      })();
      const climaxMarks = ref([]);
      const syncClimaxMarks = () => {
        let list = null;
        try {
          list = playerStore ? playerStore.climaxMarks : null;
        } catch (error) {
          list = null;
        }
        climaxMarks.value = Array.isArray(list) ? list.slice() : [];
      };
      syncClimaxMarks();
      if (playerStore) {
        watch(() => playerStore.climaxMarks, syncClimaxMarks, { deep: true });
      }
      watch(track, syncClimaxMarks);
      const climaxTicks = computed(() => {
        const out = [];
        climaxMarks.value.forEach((mark, index) => {
          const start = Number(mark && mark.start);
          const end = Number(mark && mark.end);
          if (Number.isFinite(start)) out.push({ key: 'cxs' + index, pct: start * 100 });
          if (Number.isFinite(end)) out.push({ key: 'cxe' + index, pct: end * 100 });
        });
        return out.filter((item) => item.pct >= 0 && item.pct <= 100);
      });
      const leaving = ref(false);
      let leaveBypass = false;
      const onLeavePointer = (event) => {
        if (leaveBypass) return;
        const el = event.target instanceof Element ? event.target.closest('[aria-label="关闭歌词页"]') : null;
        if (!el) return;
        event.preventDefault();
        event.stopPropagation();
        const node = document.querySelector('.pz-pp');
        let ghost = null;
        if (node && !leaving.value) {
          leaving.value = true;
          const rect = node.getBoundingClientRect();
          try {
            ghost = node.cloneNode(true);
            ghost.classList.remove('is-leaving');
            ghost.setAttribute('aria-hidden', 'true');
            ghost.setAttribute('style', (node.getAttribute('style') || '') + ';position:fixed;left:' + rect.left + 'px;top:' + rect.top + 'px;width:' + rect.width + 'px;height:' + rect.height + 'px;right:auto;bottom:auto;margin:0;z-index:2147483000;pointer-events:none;animation:pz-page-leave .40s cubic-bezier(.55,0,.85,.45) both;');
            try {
              const ghostStyle = window.getComputedStyle(node);
              for (const prop of ghostStyle) {
                if (prop && prop.startsWith('--')) ghost.style.setProperty(prop, ghostStyle.getPropertyValue(prop));
              }
            } catch (err) { /* ignore */ }
            document.body.appendChild(ghost);
          } catch (err) {
            ghost = null;
          }
          const dropGhost = () => {
            if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
            ghost = null;
          };
          if (ghost) {
            ghost.addEventListener('animationend', dropGhost, { once: true });
            window.setTimeout(dropGhost, 700);
          }
        }
        window.setTimeout(() => {
          leaveBypass = true;
          try { el.click(); } finally { leaveBypass = false; leaving.value = false; }
        }, 0);
      };
      document.addEventListener('click', onLeavePointer, true);
      const portraitCache = new Map();
      const PORTRAIT_TTL = 30 * 60 * 1000;
      let portraitToken = 0;
      const pickPortraits = (payload) => {
        const groups = payload && Array.isArray(payload.data) ? payload.data : [];
        const urls = [];
        for (const group of groups) {
          const items = Array.isArray(group) ? group : [group];
          for (const item of items) {
            const imgs = item && item.imgs;
            if (!imgs) continue;
            for (const size of ['3', '4', '2']) {
              const arr = imgs[size];
              if (!Array.isArray(arr)) continue;
              for (const one of arr) {
                const url = one && one.sizable_portrait;
                if (url) urls.push(String(url).replace(/^http:\/\//, 'https://'));
              }
            }
            if (urls.length >= 5) return Array.from(new Set(urls)).slice(0, 5);
          }
        }
        return Array.from(new Set(urls)).slice(0, 5);
      };
      const loadPortraits = async (t) => {
        const hash = String((t && t.hash) || '');
        if (!hash) { artistPortraits.value = []; return; }
        const cached = portraitCache.get(hash);
        if (cached && Date.now() - cached.at < PORTRAIT_TTL) { artistPortraits.value = cached.urls; return; }
        const api = window.electron && window.electron.api;
        if (!api || typeof api.request !== 'function') { artistPortraits.value = []; return; }
        const token = ++portraitToken;
        try {
          const res = await api.request({
            url: '/images/audio',
            params: { hash, audio_id: t.fileId, album_audio_id: t.mixSongId, filename: t.name, count: 5 },
          });
          const urls = pickPortraits(res && res.body ? res.body : {});
          portraitCache.set(hash, { urls, at: Date.now() });
          if (token === portraitToken) artistPortraits.value = urls;
        } catch (error) {
          if (token === portraitToken) artistPortraits.value = [];
        }
      };
      watch(() => String((track.value && track.value.hash) || ''), () => {
        artistPortraits.value = [];
        loadPortraits(track.value || {});
      }, { immediate: true });
      const artistPhoto = computed(() => {
        const t = track.value || {};
        if (artistPortraits.value.length > 0) return artistPortraits.value[0];
        const list = Array.isArray(t.artists) ? t.artists : [];
        const singers = Array.isArray(t.singers) ? t.singers : [];
        const first = list[0] || singers[0] || {};
        const candidates = [t.artistPicUrl, t.artistPhoto, t.artistAvatar, t.artistCover, first.picUrl, first.photo, first.avatar, first.coverUrl, first.cover, first.img, first.image];
        for (const item of candidates) { if (typeof item === 'string' && item) return item; }
        return String(t.coverUrl || t.cover || '');
      });
      const album = computed(() => String(track.value.album || track.value.albumName || ''));
      const playing = computed(() => Boolean(state.value.isPlaying));
      const favorite = computed(() => Boolean(state.value.isFavorite));
      const duration = computed(() => Number(state.value.duration) || 0);
      const current = computed(() => Number(state.value.currentTime) || 0);
      const mode = computed(() => String(state.value.playMode || 'list'));
      if (typeof window !== 'undefined' && !window.__pzPeek) {
        window.__pzPeek = () => state.value;
      }

      const lyrics = computed(() => state.value.lyrics || {});
      const lyricLines = computed(() => (Array.isArray(lyrics.value.lines) ? lyrics.value.lines : []));
      const lineTimeSec = (line) => {
        const byTime = Number(line && line.time);
        if (Number.isFinite(byTime)) return byTime;
        const raw = Number((line && (line.startTime ?? line.startTimeMs)) || 0);
        return raw > 1000 ? raw / 1000 : raw;
      };
      const activeIndex = computed(() => {
        const t = current.value;
        let idx = -1;
        for (let i = 0; i < lyricLines.value.length; i += 1) {
          if (lineTimeSec(lyricLines.value[i]) <= t + 0.06) idx = i;
          else break;
        }
        return idx;
      });
      function seekToLyricLine(line) {
        const sec = lineTimeSec(line);
        if (!Number.isFinite(sec) || sec < 0) return;
        try {
          props.page.playback.seek(sec);
        } catch (error) {
          console.warn('[prism] 歌词跳转失败', error);
        }
        lyricHoldUntil = 0;
        window.clearTimeout(lyricHoldTimer);
        window.setTimeout(() => { padLyrics(); syncLyrics(true); }, 80);
      }
      const lyricBox = ref(null);
      const centerIndex = ref(-1);
      const lyricCenterLine = computed(() => {
        const idx = centerIndex.value >= 0 ? centerIndex.value : activeIndex.value;
        return idx >= 0 && lyricLines.value[idx] ? lyricLines.value[idx] : null;
      });
      let centerRaf = 0;
      const updateCenterIndex = () => {
        const box = lyricBox.value;
        if (!box) return;
        const rows = box.children;
        if (!rows || !rows.length) { centerIndex.value = -1; return; }
        const br = box.getBoundingClientRect();
        const midY = br.top + br.height / 2;
        let best = -1;
        let bestD = Infinity;
        for (let i = 0; i < rows.length; i += 1) {
          const r = rows[i].getBoundingClientRect();
          const d = Math.abs(r.top + r.height / 2 - midY);
          if (d < bestD) { bestD = d; best = i; }
        }
        if (best !== centerIndex.value) centerIndex.value = best;
      };
      const scheduleCenterIndex = () => {
        if (centerRaf) return;
        centerRaf = requestAnimationFrame(() => {
          centerRaf = 0;
          updateCenterIndex();
        });
      };
      const padLyrics = () => {
        const box = lyricBox.value;
        if (!box) return;
        const pad = Math.max(0, Math.round(box.clientHeight / 2));
        const lastRow = box.lastElementChild;
        const lastH = lastRow ? lastRow.offsetHeight : 26;
        box.style.paddingTop = pad + 'px';
        box.style.paddingBottom = Math.max(0, pad - Math.round(lastH / 2)) + 'px';
        box.style.overflowAnchor = 'none';
        bindLyricScroll();
        scheduleCenterIndex();
      };
      let lyricSyncTimer = 0;
      let lyricHoldUntil = 0;
      const decoVisible = ref(false);
      let decoHideTimer = 0;
      const showDeco = () => {
        decoVisible.value = true;
        window.clearTimeout(decoHideTimer);
        decoHideTimer = window.setTimeout(() => { decoVisible.value = false; }, 3000);
      };
      let lyricHoldTimer = 0;
      const startIdleReturn = () => {
        window.clearTimeout(lyricHoldTimer);
        lyricHoldTimer = window.setTimeout(() => {
          lyricHoldUntil = 0;
          syncLyrics(true);
        }, 3000);
      };
      const markLyricScroll = () => {
        showDeco();
        lyricHoldUntil = Date.now() + 3000;
        window.clearTimeout(lyricSyncTimer);
        startIdleReturn();
      };
      const LYRIC_SLIDE_MS = 900;
      let lyricRaf = 0;
      const easeLyricSlide = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const slideLyricsTo = (box, target, duration) => {
        if (lyricRaf) cancelAnimationFrame(lyricRaf);
        lyricRaf = 0;
        const from = box.scrollTop;
        const delta = target - from;
        if (!duration || duration <= 0 || Math.abs(delta) < 0.5) {
          box.scrollTop = target;
          scheduleCenterIndex();
          return;
        }
        const t0 = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - t0) / duration);
          box.scrollTop = from + delta * easeLyricSlide(p);
          scheduleCenterIndex();
          if (p < 1) {
            lyricRaf = requestAnimationFrame(step);
          } else {
            lyricRaf = 0;
          }
        };
        lyricRaf = requestAnimationFrame(step);
      };
      const syncLyrics = (smooth) => {
        const box = lyricBox.value;
        if (!box || activeIndex.value < 0) return;
        if (Date.now() < lyricHoldUntil) return;
        const line = box.children[activeIndex.value];
        if (!line) return;
        const tail = box.lastElementChild;
        const tailH = tail ? tail.offsetHeight : line.offsetHeight;
        const bottomPad = Math.max(0, Math.round(box.clientHeight / 2) - Math.round(tailH / 2));
        if (Math.abs(parseFloat(box.style.paddingBottom || '0') - bottomPad) > 1) {
          box.style.paddingBottom = bottomPad + 'px';
        }
        const top = line.offsetTop - box.clientHeight / 2 + line.offsetHeight / 2;
        const duration = smooth === false ? 0 : LYRIC_SLIDE_MS;
        slideLyricsTo(box, Math.max(0, Math.round(top)), duration);
        window.clearTimeout(lyricSyncTimer);
        lyricSyncTimer = window.setTimeout(() => {
          const box2 = lyricBox.value;
          if (!box2) return;
          if (Date.now() < lyricHoldUntil) return;
          const line2 = box2.children[activeIndex.value];
          if (!line2) return;
          const lr = line2.getBoundingClientRect();
          const br = box2.getBoundingClientRect();
          const delta = (lr.top + lr.height / 2) - (br.top + br.height / 2);
          if (Math.abs(delta) > 1) slideLyricsTo(box2, box2.scrollTop + delta, 260);
          scheduleCenterIndex();
        }, duration + 60);
      };
      watch(activeIndex, () => syncLyrics(), { flush: 'post' });
      let lyricBoundEl = null;
      function bindLyricScroll() {
        const box = lyricBox.value;
        if (!box || box === lyricBoundEl) return;
        lyricBoundEl = box;
        box.addEventListener('wheel', markLyricScroll, { passive: true });
        box.addEventListener('pointerdown', markLyricScroll);
        box.addEventListener('touchstart', markLyricScroll, { passive: true });
        box.addEventListener('keydown', markLyricScroll);
        box.addEventListener('scroll', scheduleCenterIndex, { passive: true });
        scheduleCenterIndex();
      }
      watch(lyricLines, () => {
        if (ctx.vue.nextTick) ctx.vue.nextTick(() => { padLyrics(); bindLyricScroll(); syncLyrics(false); });
        else { padLyrics(); bindLyricScroll(); syncLyrics(false); }
      });

      const topEl = ref(null);
      const titleEl = ref(null);
      const colEl = ref(null);
      const railEl = ref(null);
      const progEl = ref(null);
      const palette = ref([]);
      let paletteToken = 0;
      const extractPalette = (src) => {
        const url = String(src || '');
        if (!url) { palette.value = []; return; }
        const token = ++paletteToken;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (token !== paletteToken) return;
          try {
            const size = 40;
            const cvs = document.createElement('canvas');
            cvs.width = size; cvs.height = size;
            const gc = cvs.getContext('2d');
            gc.drawImage(img, 0, 0, size, size);
            const data = gc.getImageData(0, 0, size, size).data;
            const buckets = new Map();
            for (let i = 0; i < data.length; i += 4) {
              const a = data[i + 3];
              if (a < 200) continue;
              const r = data[i], g = data[i + 1], b = data[i + 2];
              const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
              if (lum < 14 || lum > 246) continue;
              const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
              const cur = buckets.get(key);
              if (cur) { cur.n += 1; cur.r += r; cur.g += g; cur.b += b; }
              else buckets.set(key, { n: 1, r: r, g: g, b: b });
            }
            const list = Array.from(buckets.values())
              .map((x) => ({ n: x.n, r: Math.round(x.r / x.n), g: Math.round(x.g / x.n), b: Math.round(x.b / x.n) }))
              .sort((a, b) => b.n - a.n);
            const picked = [];
            for (const c of list) {
              if (picked.every((q) => Math.abs(q.r - c.r) + Math.abs(q.g - c.g) + Math.abs(q.b - c.b) > 90)) picked.push(c);
              if (picked.length === 3) break;
            }
            while (picked.length < 3) {
              const base = picked[picked.length - 1] || { r: 96, g: 104, b: 128 };
              picked.push({ r: base.r, g: base.g, b: base.b });
            }
            picked.sort((a, b) => (0.2126 * b.r + 0.7152 * b.g + 0.0722 * b.b) - (0.2126 * a.r + 0.7152 * a.g + 0.0722 * a.b));
            palette.value = picked.map((c) => c.r + ',' + c.g + ',' + c.b);
          } catch (err) { palette.value = []; }
        };
        img.onerror = () => { if (token === paletteToken) palette.value = []; };
        img.src = url;
      };
      watch(cover, (v) => extractPalette(v), { immediate: true });
      const rootStyle = computed(() => {
        const p = palette.value;
        const base = {};
        if (p && p.length >= 3) { base['--pz-c1'] = p[0]; base['--pz-c2'] = p[1]; base['--pz-c3'] = p[2]; }
        const px = Math.round((playerBlur.value / 100) * 40 * 100) / 100;
        base['--pz-pp-bg-blur'] = px + 'px';
        return base;
      });
      const styleModifier = computed(() => {
        const s = playerStyle.value;
        if (s === 'portrait') return ' is-portrait';
        if (s === 'cover') return ' is-cover';
        return '';
      });
      const styleBgImage = computed(() => (playerStyle.value === 'cover' ? cover.value : artistPhoto.value));
      const trackEl = ref(null);
      const dragging = ref(false);
      const preview = ref(null);

      const pct = computed(() => (duration.value > 0 ? Math.min(100, Math.max(0, (current.value / duration.value) * 100)) : 0));
      const shownPct = computed(() => (preview.value === null ? pct.value : preview.value));
      const shownTime = computed(() => (preview.value === null ? current.value : (preview.value / 100) * duration.value));

      const ratioAt = (clientX) => {
        const el = trackEl.value;
        if (!el || typeof el.getBoundingClientRect !== 'function') return 0;
        const rect = el.getBoundingClientRect();
        return Math.min(1, Math.max(0, (clientX - rect.left) / (rect.width || 1)));
      };
      const previewAt = (clientX) => { preview.value = ratioAt(clientX) * 100; };
      const commitAt = (clientX) => {
        const ratio = ratioAt(clientX);
        preview.value = null;
        try { props.page.playback.seek(ratio * duration.value); } catch (error) { console.warn('[prism] seek 失败', error); }
      };
      const onDown = (event) => {
        dragging.value = true;
        previewAt(event.clientX);
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
      };
      const onMove = (event) => { if (dragging.value) previewAt(event.clientX); };
      const onUp = (event) => {
        if (!dragging.value) return;
        dragging.value = false;
        commitAt(event.clientX);
      };
      const onKey = (event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          const delta = event.key === 'ArrowLeft' ? -5 : 5;
          try { props.page.playback.seek(Math.min(duration.value, Math.max(0, current.value + delta))); } catch {}
        }
      };

      const safe = (fn, label) => () => { try { fn(); } catch (error) { console.warn('[prism] ' + label + ' 失败', error); } };

      const cycleMode = () => {
        const order = ['list', 'single', 'random'];
        const next = order[(order.indexOf(mode.value) + 1) % order.length];
        try {
          const r = props.page.playback.setMode(next);
          if (r && r.catch) r.catch((e) => console.warn('[prism] 切换播放模式 失败', e));
        } catch (e) { console.warn('[prism] 切换播放模式 失败', e); }
      };
      const openComments = () => {
        try {
          const r = props.page.panels.open('comments');
          if (r && r.catch) r.catch((e) => console.warn('[prism] 评论 失败', e));
        } catch (e) { console.warn('[prism] 评论 失败', e); }
      };

      const modeIcon = computed(() => (mode.value === 'random' ? 'shuffle' : mode.value === 'single' ? 'single' : 'loop'));
      const modeText = computed(() => (mode.value === 'random' ? '随机' : mode.value === 'single' ? '单曲' : '列表'));

      const QUALITY_MAP = { '128': 'SD', '320': 'HQ', flac: 'SQ', high: 'HR', viper_tape: 'VPT', viper_clear: 'VPC', viper_atmos: 'VPA' };
      const QUALITY_LABELS = { '128': '标准', '320': '高品质', flac: '无损', high: 'Hi-Res', viper_tape: '蝰蛇母带', viper_clear: '蝰蛇超清', viper_atmos: '蝰蛇全景声' };
      const qualityOptions = computed(() => (Array.isArray(state.value.qualityOptions) ? state.value.qualityOptions : []));
      const qualityOpen = ref(false);
      const qualityDenied = ref(false);
      const isCloudSource = computed(() => Boolean(state.value.isCloudSource));
      const hasCloudSource = computed(() => Boolean(state.value.hasCloudSource));
      const qualityShort = computed(() => {
        if (isCloudSource.value) return 'CLD';
        const q = String(state.value.audioQuality || '');
        return QUALITY_MAP[q] || (q ? q.toUpperCase() : '音质');
      });
      const closeQuality = () => { qualityOpen.value = false; };
      const pickQuality = (value) => {
        qualityOpen.value = false;
        qualityDenied.value = false;
        try {
          const result =
            value === 'cloud'
              ? props.page.audio.useCloudSource()
              : props.page.audio.setQuality(value);
          if (result && typeof result.catch === 'function') {
            result.catch((error) => console.warn('[prism] 音质 失败', error));
          }
        } catch (error) {
          console.warn('[prism] 音质 失败', error);
        }
        if (value !== 'cloud') {
          window.setTimeout(() => {
            const now = String(state.value.audioQuality || '');
            if (now === String(value) || isCloudSource.value) return;
            qualityDenied.value = true;
            qualityOpen.value = true;
            window.setTimeout(() => {
              qualityDenied.value = false;
              qualityOpen.value = false;
            }, 2600);
          }, 1500);
        }
      };
      const toggleQuality = (event) => {
        if (event && event.stopPropagation) event.stopPropagation();
        qualityOpen.value = !qualityOpen.value;
      };
      if (ctx.vue.onMounted) ctx.vue.onMounted(() => {
        document.addEventListener('click', closeQuality);
        const top = topEl.value;
        if (top) top.style.marginTop = top.offsetHeight + 'px';
        padLyrics();
        if (ctx.vue.nextTick) ctx.vue.nextTick(() => { padLyrics(); syncLyrics(false); });
        const measureTitle = () => {
          const el = titleEl.value;
          if (!el) return;
          const inner = el.querySelector('.pz-pp-head-title-inner');
          const copy = el.querySelector('.pz-pp-title-copy');
          if (!inner || !copy) return;
          el.classList.remove('is-marquee');
          el.style.removeProperty('--pz-title-loop');
          el.style.removeProperty('--pz-title-dur');
          const gap = 48;
          const copyW = copy.scrollWidth;
          if (copyW - el.clientWidth <= 2) return;
          const loop = copyW + gap;
          const dur = Math.max(6, Math.min(40, Math.round(loop / 34)));
          el.style.setProperty('--pz-title-loop', '-' + loop + 'px');
          el.style.setProperty('--pz-title-dur', dur + 's');
          el.classList.add('is-marquee');
        };
        window.setTimeout(measureTitle, 60);
        window.setTimeout(measureTitle, 400);
        if (ctx.vue.nextTick) ctx.vue.nextTick(measureTitle);
        if (ctx.vue.watch) ctx.vue.watch(() => title.value, () => {
          if (ctx.vue.nextTick) ctx.vue.nextTick(() => { window.setTimeout(measureTitle, 40); });
          else window.setTimeout(measureTitle, 40);
        });
        const col = colEl.value;
        const rail = railEl.value;
        const prog = progEl.value;
        if (col && rail && prog) {
          rail.style.position = 'absolute';
          rail.style.left = 'auto';
          rail.style.top = 'auto';
          rail.style.transform = 'none';
          const track = trackEl && trackEl.value;
          const rightRef = track ? (track.offsetLeft + track.offsetWidth) : col.clientWidth;
          const topRef = track ? track.offsetTop : prog.offsetTop;
          rail.style.right = Math.max(0, col.clientWidth - rightRef) + 'px';
          rail.style.bottom = (col.clientHeight - topRef + 10) + 'px';
        }
      });
      document.documentElement.classList.add('prism-pp-open');
      document.documentElement.classList.add('prism-pp-skin');
      const onResizeLyrics = () => { if (Date.now() < lyricHoldUntil) return; padLyrics(); if (lyricRaf) return; syncLyrics(true); };
      window.addEventListener('resize', onResizeLyrics);
      if (ctx.vue.onUnmounted) ctx.vue.onUnmounted(() => { window.clearTimeout(lyricSyncTimer); window.clearTimeout(lyricHoldTimer); document.removeEventListener('click', closeQuality); document.removeEventListener('click', onLeavePointer, true); window.removeEventListener('resize', onResizeLyrics); document.documentElement.classList.remove('prism-pp-open');
        document.documentElement.classList.remove('prism-pp-skin'); });

      return () => {
        const root = build('div', { class: 'pz-pp' + styleModifier.value + (leaving.value ? ' is-leaving' : ''), style: rootStyle.value }, [
          build('div', { class: 'pz-pp-portrait', style: styleBgImage.value ? { backgroundImage: 'url("' + styleBgImage.value + '")' } : null }, []),
          build('div', { class: 'pz-pp-topglow' }, []),
          build('div', {
            class: 'pz-pp-bg',
            style: cover.value ? { backgroundImage: 'url("' + cover.value + '")' } : null,
          }, []),
          build('div', { class: 'pz-pp-veil' }, []),
          build('div', { class: 'pz-pp-col', ref: colEl }, [
            build('div', { class: 'pz-pp-top', ref: topEl }, [
              build('div', { class: 'pz-pp-top-spacer' }, []),
              build('div', { class: 'pz-pp-head' }, [
                build('div', { class: 'pz-pp-head-title', title: title.value, ref: titleEl }, [
                  build('span', { class: 'pz-pp-head-title-inner' }, [
                    build('span', { class: 'pz-pp-title-copy' }, [title.value]),
                    build('span', { class: 'pz-pp-title-copy' }, [title.value]),
                  ]),
                ]),
                build('div', { class: 'pz-pp-head-sub' }, [artist.value]),
              ]),
              build('div', { class: 'pz-pp-top-spacer' }, []),
            ]),
            build('div', { class: 'pz-pp-stage' }, [
              build('div', { class: 'pz-pp-disc' + (playing.value ? ' is-playing' : ''), 'data-playing': playing.value ? '1' : '0' }, [
                cover.value
                  ? build('img', { class: 'pz-pp-disc-img', src: cover.value, alt: title.value, draggable: false }, [])
                  : build('div', { class: 'pz-pp-disc-empty' }, []),
                build('span', { class: 'pz-pp-disc-ring' }, []),
              ]),
              build('div', { class: 'pz-pp-rail', ref: railEl }, [
                build('div', { class: 'pz-pp-quality' }, [
                  build('button', { class: 'pz-pp-rail-btn pz-pp-quality-btn', type: 'button', title: '音质', onClick: toggleQuality }, [
                    build('span', { class: 'pz-pp-quality-text' }, [qualityShort.value]),
                  ]),
                  qualityOpen.value ? build('div', { class: 'pz-pp-quality-pop', onClick: (event) => event.stopPropagation() }, [
                    hasCloudSource.value ? build('div', {
                      class: 'pz-pp-quality-item' + (isCloudSource.value ? ' is-active' : ''),
                      onClick: () => pickQuality('cloud'),
                    }, ['CLD 云源']) : null,
                    ...qualityOptions.value.map((item) => build('div', {
                      class: 'pz-pp-quality-item'
                        + (!isCloudSource.value && item.value === state.value.audioQuality ? ' is-active' : '')
                        + (item.disabled ? ' is-disabled' : ''),
                      onClick: item.disabled ? () => closeQuality() : () => pickQuality(item.value),
                    }, [(QUALITY_MAP[item.value] || item.value) + ' ' + (QUALITY_LABELS[item.value] || '')])),
                    qualityDenied.value
                      ? build('div', { class: 'pz-pp-quality-tip' }, ['这首歌无法切换到该音质'])
                      : qualityOptions.value.length && qualityOptions.value.every((item) => item.disabled)
                        ? build('div', { class: 'pz-pp-quality-tip' }, ['当前歌曲不支持切换音质'])
                        : null,
                  ]) : null,
                ]),
                build('button', { class: 'pz-pp-rail-btn', type: 'button', title: '分享', onClick: safe(() => props.page.share(), '分享') }, [build('span', { class: 'pz-pp-ico pz-pp-ico-share' }, [])]),
                build('button', {
                  class: 'pz-pp-rail-btn' + (favorite.value ? ' is-fav' : ''),
                  type: 'button',
                  title: favorite.value ? '取消喜欢' : '喜欢',
                  onClick: () => {
                    try {
                      const result = props.page.favorite.toggle();
                      if (result && typeof result.catch === 'function') {
                        result.catch((error) => console.warn('[prism] 喜欢 失败', error));
                      }
                    } catch (error) {
                      console.warn('[prism] 喜欢 失败', error);
                    }
                  },
                }, [
                  build('span', {
                    class: 'pz-pp-ico ' + (favorite.value ? 'pz-pp-ico-heart-fill' : 'pz-pp-ico-heart'),
                  }, []),
                ]),
                build('button', { class: 'pz-pp-rail-btn', type: 'button', title: '换肤', onClick: safe(() => ctx.ui.lyricsPage.openSkins(), '换肤') }, [build('span', { class: 'pz-pp-ico pz-pp-ico-skin' }, [])]),
              ]),
            ]),
            build('div', { class: 'pz-pp-progress', ref: progEl }, [
              build('div', {
                class: 'pz-pp-track' + (dragging.value ? ' is-dragging' : ''),
                ref: trackEl,
                role: 'slider',
                tabindex: '0',
                'aria-label': '播放进度',
                'aria-valuemin': '0',
                'aria-valuemax': String(Math.round(duration.value)),
                'aria-valuenow': String(Math.round(shownTime.value)),
                onPointerdown: onDown,
                onPointermove: onMove,
                onPointerup: onUp,
                onPointercancel: onUp,
                onKeydown: onKey,
              }, [
                build('div', { class: 'pz-pp-track-bg' }, []),
                build('div', { class: 'pz-pp-track-fill', style: { width: shownPct.value + '%' } }, []),
                build('div', { class: 'pz-pp-track-climax' }, climaxTicks.value.map((tick) =>
                  build('span', {
                    key: tick.key,
                    class: 'pz-pp-climax-tick',
                    style: { left: 'calc(' + tick.pct.toFixed(3) + '% - 1px)' },
                  }, []))),
                build('div', { class: 'pz-pp-track-dot', style: { left: shownPct.value + '%' } }, []),
              ]),
              build('div', { class: 'pz-pp-times' }, [
                build('span', { class: 'pz-pp-time' }, [ppFmt(shownTime.value)]),
                build('span', { class: 'pz-pp-time' }, [ppFmt(duration.value)]),
              ]),
            ]),
            build('div', { class: 'pz-pp-transport' }, [
              build('button', { class: 'pz-pp-round', type: 'button', title: '上一首', onClick: safe(() => props.page.playback.prev(), '上一首') }, [build('span', { class: 'pz-pp-ico pz-pp-ico-prev' }, [])]),
              build('button', { class: 'pz-pp-round pz-pp-play' + (playing.value ? ' is-playing' : ''), type: 'button', title: playing.value ? '暂停' : '播放', onClick: safe(() => props.page.playback.toggle(), '播放') }, [
                build('span', { class: 'pz-pp-ico ' + (playing.value ? 'pz-pp-ico-pause' : 'pz-pp-ico-play') }, []),
              ]),
              build('button', { class: 'pz-pp-round', type: 'button', title: '下一首', onClick: safe(() => props.page.playback.next(), '下一首') }, [build('span', { class: 'pz-pp-ico pz-pp-ico-next' }, [])]),
            ]),
            build('div', { class: 'pz-pp-bottom' }, [
              build('button', { class: 'pz-pp-mini', type: 'button', title: '播放模式：' + modeText.value, onClick: cycleMode }, [
                h('svg', { class: 'pz-pp-svg', viewBox: '0 0 24 24', 'aria-hidden': 'true', innerHTML: PP_ICONS[modeIcon.value] }),
              ]),
              build('button', { class: 'pz-pp-mini pz-pp-mini-plain', type: 'button', title: '评论', onClick: openComments }, [
                h('svg', { class: 'pz-pp-svg', viewBox: '0 0 24 24', 'aria-hidden': 'true', innerHTML: PP_ICONS.comment }),
              ]),
              build('button', { class: 'pz-pp-mini', type: 'button', title: '播放队列', onClick: safe(() => props.page.panels.open('queue'), '队列') }, [
                h('svg', { class: 'pz-pp-svg', viewBox: '0 0 24 24', 'aria-hidden': 'true', innerHTML: PP_ICONS.queue }),
              ]),
            ]),
          ]),
          build('div', { class: 'pz-pp-lyrics-wrap' }, [
            build('div', { class: 'pz-pp-lyrics', ref: lyricBox }, lyricLines.value.length
              ? lyricLines.value.map((line, index) => {
                const isActive = index === activeIndex.value;
                return build('div', { class: 'pz-pp-lyric' + (isActive ? ' is-active' : ''), 'data-index': index, title: '点击跳转到这一句', onClick: () => seekToLyricLine(line) }, [
                  build('div', { class: 'pz-pp-lyric-main' }, [
                    build('div', { class: 'pz-pp-lyric-text' }, [String(line.text || '')]),
                    line.translated
                      ? build('div', { class: 'pz-pp-lyric-sub' }, [String(line.translated)])
                      : null,
                  ]),
                ]);
              })
              : [build('div', { class: 'pz-pp-lyric-empty' }, ['纯音乐，请欣赏'])]),
            lyricCenterLine.value
              ? build('div', { class: 'pz-pp-lyric-deco' + (decoVisible.value ? ' is-visible' : '') }, [
                build('span', {
                  class: 'pz-pp-lyric-stamp',
                  title: '跳转到这一句',
                  onClick: (event) => {
                    if (event && event.stopPropagation) event.stopPropagation();
                    seekToLyricLine(lyricCenterLine.value);
                  },
                }, [ppFmt(lyricCenterLine.value.time)]),
                build('span', { class: 'pz-pp-lyric-rule is-left' }, []),
                build('span', { class: 'pz-pp-deco-gap' }, []),
                build('span', { class: 'pz-pp-lyric-rule is-right' }, []),
                build('button', {
                  class: 'pz-pp-lyric-play',
                  type: 'button',
                  title: '跳转到这一句',
                  'aria-label': '跳转到这一句',
                  onClick: (event) => {
                    if (event && event.stopPropagation) event.stopPropagation();
                    seekToLyricLine(lyricCenterLine.value);
                  },
                }, [h('svg', { class: 'pz-pp-svg', viewBox: '0 0 24 24', 'aria-hidden': 'true', innerHTML: PP_ICONS.playSolid })]),
              ])
              : null,
          ]),
        ]);
        return root;
      };
    },
  });
  // 概念版播放页：注册为换肤可选皮肤

}


export function deactivate() {
  const root = document.documentElement;
  root.classList.remove(
    ACTIVE_CLASS,
    'prism-round-cover-off',
    'prism-cover-spin',
    'prism-cover-playing',
    'prism-player-glass-off',
    'prism-custom-bg-on',
    'prism-bg-mode-none',
    'prism-light-glass-low',
    'prism-light-glass-mid',
    'prism-light-glass-high',
    ...MOODS.map((mood) => `prism-mood-${mood}`),
  );
  root.style.removeProperty('--pz-px');
  root.style.removeProperty('--pz-py');
  root.style.removeProperty('--pz-custom-bg');
  root.style.removeProperty('--pz-custom-bg-blur');
  root.style.removeProperty('--pz-custom-bg-dim');
  document.getElementById('prism-custom-bg-layer')?.remove();

  settingsPageDispose?.();
  settingsPageDispose = null;
  settingsStyleDispose?.();
  settingsStyleDispose = null;
  currentSettings = { ...DEFAULT_SETTINGS };
}

// ── 设置 ──────────────────────────────────────────────────────────────────

function boundedInt(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
}

// 通透度：0–100 的滑块，只作用在底部播放条。
// 侧栏与正文固定用三档里的“标准”值（html 上始终挂 prism-light-glass-mid），
// 播放条的两个变量则由滑块的数值内联覆盖，所以拖动时只有播放条变化。
const PLAYER_GLASS_STEPS = { low: 20, mid: 50, high: 80 };

function normalizeGlassOpacity(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) return boundedInt(value, 0, 100, fallback);
  const text = String(value ?? '').trim();
  if (text !== '') {
    const legacy = PLAYER_GLASS_STEPS[text];
    if (legacy !== undefined) return legacy;
    const numeric = Number(text);
    if (Number.isFinite(numeric)) return boundedInt(numeric, 0, 100, fallback);
  }
  return fallback;
}

function playerAlphaVars(opacity) {
  const t = Math.min(100, Math.max(0, Number(opacity) || 0)) / 100;
  const lerp = (from, to) => (from + (to - from) * t).toFixed(3);
  return {
    '--pz-light-player-alpha': lerp(0.82, 0.42),
    '--pz-dark-player-alpha': lerp(0.78, 0.38),
  };
}

function normalizeSettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  const mood = MOODS.includes(String(source.mood)) ? String(source.mood) : DEFAULT_SETTINGS.mood;
  const customBg =
    typeof source.customBg === 'string' &&
    source.customBg.startsWith('data:image/') &&
    source.customBg.length <= 2500000
      ? source.customBg
      : '';
  const customBgPreset = BACKGROUND_PRESETS.some(
    (preset) => preset.id === String(source.customBgPreset),
  )
    ? String(source.customBgPreset)
    : '';

  return {
    settingsPage: source.settingsPage !== false,
    pageScale: boundedInt(source.pageScale, PAGE_SCALE_MIN, 100, DEFAULT_SETTINGS.pageScale),
    motionBlur: source.motionBlur !== false,
    playerStyle: PLAYER_STYLES.includes(String(source.playerStyle))
      ? String(source.playerStyle)
      : 'spin',
    mood,
    roundCover: source.roundCover !== false,
    coverSpin: source.roundCover !== false && source.coverSpin === true,
    glassOpacity: normalizeGlassOpacity(
      source.glassOpacity !== undefined ? source.glassOpacity : source.lightGlass,
      DEFAULT_SETTINGS.glassOpacity,
    ),
    playerGlass: source.playerGlass !== false,
    shortcutGlass: source.shortcutGlass !== false,
    customBg,
    customBgPreset,
    bgMode: ['mix', 'image', 'none'].includes(String(source.bgMode))
      ? String(source.bgMode)
      : source.customBgEnabled === true && (customBg !== '' || customBgPreset !== '')
        ? 'image'
        : 'mix',
    // 背景模糊用 0–100 的百分比（100% ≈ 40px）；旧版存的是 0–40px，读进来时折算一次。
    bgBlur: boundedInt(
      source.bgBlur !== undefined
        ? source.bgBlur
        : source.customBgBlur !== undefined
          ? Math.round((Number(source.customBgBlur) / 40) * 100)
          : DEFAULT_SETTINGS.bgBlur,
      0,
      100,
      DEFAULT_SETTINGS.bgBlur,
    ),
    customBgDim: boundedInt(source.customBgDim, 0, 70, DEFAULT_SETTINGS.customBgDim),
    popupGlass: source.popupGlass !== false,
    popupGlassBlur: boundedInt(
      source.popupGlassBlur,
      0,
      100,
      DEFAULT_SETTINGS.popupGlassBlur,
    ),
    popupGlassOpacity: boundedInt(
      source.popupGlassOpacity,
      0,
      100,
      DEFAULT_SETTINGS.popupGlassOpacity,
    ),
  };
}

function validateSettings(values) {
  const settings = normalizeSettings(values);
  return (
    typeof settings.settingsPage === 'boolean' &&
    Number.isFinite(settings.pageScale) &&
    settings.pageScale >= PAGE_SCALE_MIN &&
    settings.pageScale <= 100 &&
    typeof settings.motionBlur === 'boolean' &&
    PLAYER_STYLES.includes(settings.playerStyle) &&
    MOODS.includes(settings.mood) &&
    typeof settings.roundCover === 'boolean' &&
    typeof settings.coverSpin === 'boolean' &&
    Number.isFinite(settings.glassOpacity) &&
    settings.glassOpacity >= 0 &&
    settings.glassOpacity <= 100 &&
    typeof settings.playerGlass === 'boolean' &&
    typeof settings.customBg === 'string' &&
    settings.customBg.length <= 2500000 &&
    (settings.customBg === '' || settings.customBg.startsWith('data:image/')) &&
    typeof settings.customBgPreset === 'string' &&
    (settings.customBgPreset === '' ||
      BACKGROUND_PRESETS.some((preset) => preset.id === settings.customBgPreset)) &&
    ['mix', 'image', 'none'].includes(settings.bgMode) &&
    Number.isFinite(settings.bgBlur) &&
    settings.bgBlur >= 0 &&
    settings.bgBlur <= 100 &&
    Number.isFinite(settings.customBgDim) &&
    settings.customBgDim >= 0 &&
    settings.customBgDim <= 70
  );
}

function applySettings(raw) {
  const root = document.documentElement;
  const settings = normalizeSettings(raw);
  currentSettings = settings;

  for (const mood of MOODS) {
    root.classList.toggle(`prism-mood-${mood}`, settings.mood === mood);
  }
  root.classList.toggle('prism-round-cover-off', !settings.roundCover);
  root.classList.toggle('prism-cover-spin', settings.coverSpin && settings.roundCover);
  root.classList.toggle('prism-player-glass-off', !settings.playerGlass);
  root.classList.toggle('prism-shortcut-glass', settings.shortcutGlass !== false);
  root.classList.toggle('prism-motion-blur', settings.motionBlur !== false);
  root.classList.toggle('prism-popup-glass', settings.popupGlass !== false);
  root.style.setProperty(
    '--pz-popup-blur',
    `${((settings.popupGlassBlur / 100) * 32).toFixed(2)}px`,
  );
  root.style.setProperty('--pz-popup-alpha', (settings.popupGlassOpacity / 100).toFixed(3));
  syncPageScale();
  // 侧栏/正文固定用“标准”三档值，只有播放条跟着滑块走（内联变量优先级高于类上的默认值）
  root.classList.remove('prism-light-glass-low', 'prism-light-glass-high');
  root.classList.add('prism-light-glass-mid');
  for (const [name, value] of Object.entries(playerAlphaVars(settings.glassOpacity))) {
    root.style.setProperty(name, value);
  }

  const preset = BACKGROUND_PRESETS.find((item) => item.id === settings.customBgPreset);
  const presetCss = preset?.css || '';
  const presetCssLight = preset?.cssLight || presetCss;
  // 自选图片两种模式共用；内置预设则各给一套（浅色模式用白底 + 亮块的那套）
  const backgroundSource = settings.customBg ? `url("${settings.customBg}")` : presetCss;
  const backgroundSourceLight = settings.customBg
    ? backgroundSource
    : presetCssLight;
  const customBackground = settings.bgMode === 'image' && backgroundSource !== '';
  root.classList.toggle('prism-custom-bg-on', customBackground);
  root.classList.toggle('prism-bg-mode-none', settings.bgMode === 'none');
  root.style.setProperty('--pz-custom-bg', customBackground ? backgroundSource : 'none');
  root.style.setProperty(
    '--pz-custom-bg-light',
    customBackground ? backgroundSourceLight : 'none',
  );
  // 0–100 的百分比映射到 0–40px，只作用于自定义背景图层
  root.style.setProperty('--pz-custom-bg-blur', `${((settings.bgBlur / 100) * 40).toFixed(2)}px`);
  root.style.setProperty('--pz-custom-bg-dim', `${(settings.customBgDim / 100).toFixed(3)}`);
  syncCustomBgLayer(settings);
}

const CUSTOM_BG_LAYER_ID = 'prism-custom-bg-layer';

function syncCustomBgLayer(settings) {
  let layer = document.getElementById(CUSTOM_BG_LAYER_ID);
  if (!layer) {
    layer = document.createElement('div');
    layer.id = CUSTOM_BG_LAYER_ID;
    layer.className = 'prism-custom-bg-layer';
    layer.setAttribute('aria-hidden', 'true');
    const overlay = document.createElement('div');
    overlay.className = 'prism-custom-bg-overlay';
    layer.appendChild(overlay);
  }

  const base = document.querySelector('.theme-background-base');
  const parent = base || document.body;
  if (layer.parentElement !== parent) parent.appendChild(layer);
  layer.style.display =
    settings.bgMode === 'image' && (settings.customBg || settings.customBgPreset) ? 'block' : 'none';
}

// ── 主题设置面板（主题中心 → 当前主题）───────────────────────────────────

function createThemeSettings(ctx) {
  const { defineComponent, defineAsyncComponent, h, ref } = ctx.vue;
  const Switch = defineAsyncComponent(ctx.ui.components.Switch);
  const Select = defineAsyncComponent(ctx.ui.components.Select);

  return defineComponent({
    name: 'PrismThemeSettings',
    setup() {
      const theme = ctx.theme.useTheme();
      const pageMode = ref(readSettingsPageMode());

      const patch = (value) => theme.updateSettings({ ...theme.settings.value, ...value });

      // 0–N 的透明度滑块行：标题/说明在上，滑块 + 百分比在下（抽屉太窄，一行放不下）。
      // 拖动时先改 CSS 变量做实时预览，松手（change）才写回设置。
      const opacityRow = ({ title, hint, max, min = 0, value, apply, commit }) => {
        const label = { el: null };
        const toPercent = (v) => `${((v - min) / (max - min)) * 100}%`;
        const clamp = (v) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
        return h(
          'div',
          {
            style:
              'display:grid;gap:8px;padding:11px 0;border-bottom:0.8px solid rgba(127,127,127,0.18)',
          },
          [
            h('div', { style: 'display:grid;gap:3px;min-width:0' }, [
              h('span', { style: 'font-size:13px;font-weight:600' }, title),
              h('span', { style: 'font-size:11px;opacity:0.62;line-height:1.5' }, hint),
            ]),
            h('div', { style: 'display:flex;align-items:center;gap:10px;min-width:0' }, [
              h('input', {
                type: 'range',
                class: 'prism-glass-range',
                min: String(min),
                max: String(max),
                step: '1',
                value: String(value),
                'aria-label': title,
                style: `--pz-range-fill:${toPercent(value)}`,
                onInput: (event) => {
                  const input = event.target;
                  const v = clamp(input.value);
                  input.style.setProperty('--pz-range-fill', toPercent(v));
                  apply(v);
                  if (label.el) label.el.textContent = `${v}%`;
                },
                onChange: (event) => commit(clamp(event.target.value)),
              }),
              h(
                'span',
                {
                  ref: (el) => {
                    label.el = el;
                  },
                  style:
                    'font-size:12px;font-variant-numeric:tabular-nums;opacity:0.72;min-width:38px;text-align:right',
                },
                `${value}%`,
              ),
            ]),
          ],
        );
      };

      const row = (title, hint, control, disabled = false) =>
        h(
          'div',
          {
            style:
              'display:flex;align-items:center;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:0.8px solid rgba(127,127,127,0.18)' +
              (disabled ? ';opacity:0.45;pointer-events:none' : ''),
            'aria-disabled': disabled ? 'true' : undefined,
          },
          [
            h('div', { style: 'display:grid;gap:3px;min-width:0' }, [
              h('span', { style: 'font-size:13px;font-weight:600' }, title),
              h('span', { style: 'font-size:11px;opacity:0.62;line-height:1.5' }, hint),
            ]),
            control(),
          ],
        );

      const toggle = (key, title, hint) =>
        row(title, hint, () =>
          h(Switch, {
            modelValue: theme.settings.value[key] !== false,
            'aria-label': title,
            'onUpdate:modelValue': (value) => patch({ [key]: Boolean(value) }),
          }),
        );

      const applyBackgroundFile = (event) => {
        const file = event.target.files && event.target.files[0];
        event.target.value = '';
        if (!file || !String(file.type || '').startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = () => {
          const image = new Image();
          image.onload = () => {
            const width = image.naturalWidth || image.width;
            const height = image.naturalHeight || image.height;
            if (!width || !height) return;

            const scale = Math.min(1, 1600 / Math.max(width, height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            const context = canvas.getContext('2d');
            if (!context) return;
            context.drawImage(image, 0, 0, canvas.width, canvas.height);

            let url = canvas.toDataURL('image/webp', 0.84);
            if (url.length > 1800000) {
              const small = document.createElement('canvas');
              const ratio = Math.min(1, 1200 / Math.max(canvas.width, canvas.height));
              small.width = Math.max(1, Math.round(canvas.width * ratio));
              small.height = Math.max(1, Math.round(canvas.height * ratio));
              const smallContext = small.getContext('2d');
              if (smallContext) {
                smallContext.drawImage(canvas, 0, 0, small.width, small.height);
                url = small.toDataURL('image/webp', 0.78);
              }
            }
            patch({ customBg: url, customBgPreset: '', bgMode: 'image' });
          };
          image.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      };

      const presetBlock = () =>
        h('div', { class: 'prism-bg-preset-block' }, [
          h('div', { class: 'prism-bg-preset-copy' }, [
            h('div', { style: 'display:grid;gap:3px;min-width:0' }, [
              h('strong', {}, '预设背景'),
              h('span', {}, '内置渐变或图片'),
            ]),
            theme.settings.value.customBg || theme.settings.value.customBgPreset
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'prism-bg-clear prism-bg-clear-wide',
                    onClick: () =>
                      patch({ customBg: '', customBgPreset: '', bgMode: 'mix' }),
                  },
                  '移除当前背景',
                )
              : null,
          ]),
          h(
            'div',
            { class: 'prism-bg-presets' },
            BACKGROUND_PRESETS.map((preset) => {
              const selected = theme.settings.value.customBgPreset === preset.id;
              return h(
                'button',
                {
                  type: 'button',
                  class: ['prism-bg-preset', selected ? 'is-selected' : '', preset.labelLight ? 'has-light-name' : ''],
                  title: preset.labelLight
                    ? `${preset.label} / ${preset.labelLight}`
                    : preset.label,
                  'aria-pressed': selected ? 'true' : 'false',
                  style: {
                    backgroundImage: preset.css,
                    // 浅色模式下换成同款浅色版预览（CSS 里用这个变量覆盖）
                    '--prism-preset-light': preset.cssLight,
                  },
                  onClick: () =>
                    patch({
                      customBgPreset: preset.id,
                      customBg: '',
                      bgMode: 'image',
                    }),
                },
                [
                  h(
                    'span',
                    { class: ['prism-bg-preset-name', 'prism-bg-preset-name-dark'] },
                    preset.label,
                  ),
                  preset.labelLight
                    ? h(
                        'span',
                        {
                          class: ['prism-bg-preset-name', 'prism-bg-preset-name-light'],
                        },
                        preset.labelLight,
                      )
                    : null,
                ],
              );
            }),
          ),
        ]);

      const uploadBlock = () =>
        h('div', { class: 'prism-bg-preset-block' }, [
          h('div', { class: 'prism-bg-preset-copy' }, [
            h('strong', {}, '本地图片'),
            h('span', {}, '支持 JPG / PNG / WebP'),
          ]),
          backgroundPicker(),
        ]);

      const backgroundPicker = () => {
        const background = theme.settings.value.customBg || '';
        return h('div', { class: 'prism-bg-picker' }, [
          h('div', { class: 'prism-bg-thumb-wrap' }, [
            background
              ? h('img', { class: 'prism-bg-thumb', src: background, alt: '' })
              : h('span', { class: 'prism-bg-empty' }, '未选择'),
            background
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'prism-bg-thumb-remove',
                    title: '移除背景图',
                    onClick: () => patch({ customBg: '', customBgPreset: '', bgMode: 'mix' }),
                  },
                  '×',
                )
              : null,
          ]),
          h('div', { class: 'prism-bg-actions' }, [
            h('label', { class: 'prism-bg-pick soft-neutral-action echo-button-sized' }, [
              background ? '更换' : '选择图片',
              h('input', {
                type: 'file',
                accept: 'image/*',
                style: 'display:none',
                onChange: applyBackgroundFile,
              }),
            ]),
            background
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'prism-bg-clear',
                    onClick: () => patch({ customBg: '', customBgPreset: '', bgMode: 'mix' }),
                  },
                  '移除',
                )
              : null,
          ]),
        ]);
      };

      return () =>
        h('div', { style: 'padding:2px 0 12px' }, [
          row('背景模式', '混色：顶部混色渐变；图片：使用预设或本地图片；无：只保留底色', () =>
            h('div', { class: 'prism-bg-mode-switch', role: 'radiogroup', 'aria-label': '背景模式' }, [
              { value: 'mix', label: '混色' },
              { value: 'image', label: '图片' },
              { value: 'none', label: '无' },
            ].map((option) =>
              h(
                'button',
                {
                  type: 'button',
                  role: 'radio',
                  'aria-checked': theme.settings.value.bgMode === option.value ? 'true' : 'false',
                  class: [
                    'prism-bg-mode-btn',
                    theme.settings.value.bgMode === option.value ? 'is-active' : '',
                  ],
                  onClick: () => {
                    const hasSource =
                      !!theme.settings.value.customBg || !!theme.settings.value.customBgPreset;
                    if (option.value === 'image' && !hasSource) {
                      patch({ bgMode: 'image', customBgPreset: 'deep-glow' });
                    } else {
                      patch({ bgMode: option.value });
                    }
                  },
                },
                option.label,
              ),
            )),
          ),
          theme.settings.value.bgMode === 'mix'
            ? h('div', { class: 'prism-bg-section' }, [
                h('div', { class: 'prism-bg-section-title' }, '混色设置'),
                row('配色情绪', '窗口氛围底的颜色', () =>
                  h(Select, {
                    modelValue: theme.settings.value.mood ?? DEFAULT_SETTINGS.mood,
                    options: [
                      { label: '深海 · 青蓝', value: 'deep' },
                      { label: '极光 · 紫青', value: 'aurora' },
                      { label: '暮光 · 暖橙', value: 'dusk' },
                      { label: '冰川 · 冷淡', value: 'ice' },
                      { label: '概念蓝 · 深蓝', value: 'blue' },
                    ],
                    'onUpdate:modelValue': (value) => patch({ mood: value }),
                  }),
                ),
              ])
            : null,
          theme.settings.value.bgMode === 'image'
            ? h('div', { class: 'prism-bg-section' }, [
                presetBlock(),
                uploadBlock(),
          opacityRow({
            title: '背景模糊',
            hint: '自定义背景图层模糊',
            max: 100,
            value: Math.min(100, theme.settings.value.bgBlur ?? DEFAULT_SETTINGS.bgBlur),
            apply: (v) => {
              document.documentElement.style.setProperty(
                '--pz-custom-bg-blur',
                `${((v / 100) * 40).toFixed(2)}px`,
              );
            },
            commit: (v) => patch({ bgBlur: v }),
          }),
          opacityRow({
            title: '背景遮罩',
            hint: '在自定义背景上盖一层遮罩',
            max: 70,
            value: Math.min(70, theme.settings.value.customBgDim ?? DEFAULT_SETTINGS.customBgDim),
            apply: (v) => {
              document.documentElement.style.setProperty('--pz-custom-bg-dim', (v / 100).toFixed(3));
            },
            commit: (v) => patch({ customBgDim: v }),
          }),
              ])
            : null,
          row(
            '整页设置',
            '开启后设置以整页形式打开，关闭则使用原来的弹窗形式',
            () =>
              h(Switch, {
                modelValue: pageMode.value,
                'aria-label': '整页设置',
                'onUpdate:modelValue': (value) => {
                  pageMode.value = writeSettingsPageMode(value !== false);
                },
              }),
          ),
          opacityRow({
            title: '页面缩放',
            hint: '只缩放右侧页面，顶栏与播放条保持不变',
            max: 100,
            min: PAGE_SCALE_MIN,
            value: Math.min(100, theme.settings.value.pageScale ?? DEFAULT_SETTINGS.pageScale),
            apply: (v) => {
              const kValue = Math.max(PAGE_SCALE_MIN, v) / 100;
              const root = document.documentElement;
              root.style.setProperty('--pz-page-k', kValue.toFixed(4));
              root.classList.toggle('prism-page-scaled', kValue < 1);
            },
            commit: (v) => {
              patch({ pageScale: v });
              const base = scaleAtBoot > 0 ? scaleAtBoot : 100;
              if (Math.abs(v - base) >= 1) {
                window.clearTimeout(scaleReloadTimer);
                scaleReloadTimer = window.setTimeout(() => location.reload(), 600);
              }
            },
          }),
          toggle('playerGlass', '播放条磨砂', '底部播放条使用半透明磨砂玻璃'),
          toggle('shortcutGlass', '常用功能玻璃板', '左侧栏「常用功能」列表项的半透明底板'),
          toggle('popupGlass', '弹窗毛玻璃', '设置、抽屉、菜单等弹出层使用半透明磨砂玻璃'),
          theme.settings.value.popupGlass !== false
            ? opacityRow({
                title: '弹窗模糊',
                hint: '弹出层背后内容的模糊强度',
                max: 100,
                value: Math.min(
                  100,
                  theme.settings.value.popupGlassBlur ?? DEFAULT_SETTINGS.popupGlassBlur,
                ),
                apply: (v) => {
                  document.documentElement.style.setProperty(
                    '--pz-popup-blur',
                    `${((v / 100) * 32).toFixed(2)}px`,
                  );
                },
                commit: (v) => patch({ popupGlassBlur: v }),
              })
            : null,
          theme.settings.value.popupGlass !== false
            ? opacityRow({
                title: '弹窗透明度',
                hint: '越小越透，背景越清晰',
                max: 100,
                value: Math.min(
                  100,
                  theme.settings.value.popupGlassOpacity ?? DEFAULT_SETTINGS.popupGlassOpacity,
                ),
                apply: (v) => {
                  document.documentElement.style.setProperty(
                    '--pz-popup-alpha',
                    (v / 100).toFixed(3),
                  );
                },
                commit: (v) => patch({ popupGlassOpacity: v }),
              })
            : null,
                    row(
            '动画模糊',
            '实验性功能，Bug 较多，暂不维护',
            () =>
              h(Switch, {
                modelValue: theme.settings.value.motionBlur !== false,
                'aria-label': '动画模糊',
                'onUpdate:modelValue': (value) => patch({ motionBlur: value !== false }),
              }),
          ),
          row('圆形封面', '播放条的封面使用圆形裁切', () =>
            h(Switch, {
              modelValue: theme.settings.value.roundCover !== false,
              'aria-label': '圆形封面',
              'onUpdate:modelValue': (value) =>
                patch(
                  value
                    ? { roundCover: true }
                    : { roundCover: false, coverSpin: false },
                ),
            }),
          ),
          row(
            '封面旋转',
            '仅在圆形封面下可用',
            () =>
              h(Switch, {
                modelValue: theme.settings.value.coverSpin === true,
                disabled: theme.settings.value.roundCover === false,
                'aria-label': '封面旋转',
                'onUpdate:modelValue': (value) => patch({ coverSpin: Boolean(value) }),
              }),
            theme.settings.value.roundCover === false,
          ),
          opacityRow({
            title: '通透度',
            hint: '底部播放条的玻璃透明度',
            max: 100,
            value: theme.settings.value.glassOpacity ?? DEFAULT_SETTINGS.glassOpacity,
            apply: (v) => {
              const root = document.documentElement;
              for (const [name, alpha] of Object.entries(playerAlphaVars(v))) {
                root.style.setProperty(name, alpha);
              }
            },
            commit: (v) => patch({ glassOpacity: v }),
          }),
          h(
            'p',
            { style: 'margin:12px 0 0;font-size:11px;opacity:0.55;line-height:1.6' },
            '这些选项会随主题一起保存。插件设置页里只放预览，避免出现两份互不同步的开关。',
          ),
        ]);
    },
  });
}

// ── 效果：页面底部留白 ────────────────────────────────────────────────────
// 播放条是 absolute 漂浮的，页面最后一行会被压住；给每个主内容滚动区补一段占位。

// ── 效果：动画模糊（弹窗/抽屉进场、页面切换时的短促「运动失焦」）────────────────
// CSS 只有各向同性 blur，做不出方向性动态模糊，这里用一次 320ms 内 0 → 2px → 0 的
// 失焦近似；只在动画开始的那一瞬间加类，动画结束就撤掉，不影响静止画面与滚动。
function effectMotionBlur() {
  const root = document.documentElement;
  let routeTimer = 0;
  let dialogTimer = 0;
  let slideRaf = 0;

  const enabled = () => root.classList.contains('prism-motion-blur');
  const fire = (cls, ms) => {
    if (!enabled()) return;
    root.classList.add(cls);
    const key = cls === 'prism-mb-route' ? 'route' : 'dialog';
    if (key === 'route') {
      window.clearTimeout(routeTimer);
      routeTimer = window.setTimeout(() => root.classList.remove(cls), ms);
    } else {
      window.clearTimeout(dialogTimer);
      dialogTimer = window.setTimeout(() => root.classList.remove(cls), ms);
    }
  };

  // 抽屉是「从右向左滑入」，所以用 SVG 各向异性高斯做单向（横向）模糊：
  // stdDeviation="N 0" 只在水平方向拉丝，随动画结束衰减到 0。
  const ensureBlurFilter = () => {
    let svg = document.getElementById('prism-mb-x-defs');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.id = 'prism-mb-x-defs';
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
      svg.innerHTML =
        '<filter id="prism-mb-x" x="-25%" y="-10%" width="150%" height="120%" color-interpolation-filters="sRGB">' +
        '<feGaussianBlur id="prism-mb-x-blur" stdDeviation="0 0"/></filter>';
      document.body.appendChild(svg);
    }
    return svg.querySelector('feGaussianBlur');
  };
  const translateX = (el) => {
    const value = getComputedStyle(el).transform;
    if (!value || value === 'none') return 0;
    try {
      return Math.abs(new DOMMatrixReadOnly(value).m41);
    } catch (error) {
      return 0;
    }
  };
  // 抽屉的滑入过渡固定是 240ms，从 16px 偏移滑到 0；模糊按同样节奏衰减，
  // 滑到最左侧的那一刻正好收干净（不再用「定时 300ms」拖到面板停稳之后）。
  const slideBlur = (el, ms = 170, peak = 10) => {
    const fe = ensureBlurFilter();
    if (!fe) return;
    const start = performance.now();
    el.style.setProperty('filter', 'url(#prism-mb-x)', 'important');
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / ms);
      const value = peak * Math.pow(1 - t, 1.6);
      fe.setAttribute('stdDeviation', value < 0.05 ? '0 0' : value.toFixed(2) + ' 0');
      if (t < 1) {
        slideRaf = requestAnimationFrame(step);
      } else {
        slideRaf = 0;
        el.style.removeProperty('filter');
        fe.setAttribute('stdDeviation', '0 0');
        delete el.__pzMbSliding;
      }
    };
    slideRaf = requestAnimationFrame(step);
  };

  // 弹窗/抽屉在应用里是常驻节点，开关靠 display / opacity / data-state 切换，
  // 所以不能只盯「新增节点」，要盯属性变化并判断是否第一次变为可见。
  const isOverlay = (node) =>
    node.nodeType === 1 &&
    node.matches('.dialog-overlay, .drawer-overlay, .dialog-content, .drawer-panel');
  const visible = (el) => {
    // 抽屉/弹窗是常驻节点，真正的开关在 data-state / aria-hidden 上
    // （面板自身的 opacity 一直是 1，只看 opacity 永远判定为可见，就再也触发不了）。
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.getAttribute('data-state') === 'closed') return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (Number(style.opacity) < 0.005) return false;
    return el.getBoundingClientRect().width > 0;
  };
  const checkOverlay = (el) => {
    if (!isOverlay(el)) return;
    const shown = visible(el);
    if (!shown) {
      el.__pzMbTravel = translateX(el) || el.__pzMbTravel || 0;
    }
    if (shown && !el.__pzMbShown) {
      el.__pzMbShown = true;
      // 抽屉面板本身常驻、透明度一直是 1，只有它外面的遮罩层在 0↔1 之间过渡，
      // 所以「抽屉打开」要认遮罩层，然后对它里面的面板做横向拉丝。
      const panel = el.matches('.drawer-panel')
        ? el
        : el.querySelector('.drawer-panel');
      if (panel && enabled()) {
        // 抽屉的透明度/可见性在动画期间可能抖动（反复 false→true），
        // 用冷却时间挡住重复触发，否则滤镜会被第二次拉丝续到 400ms 之后。
        if (!panel.__pzMbSliding && !(panel.__pzMbUntil > performance.now())) {
          panel.__pzMbSliding = true;
          panel.__pzMbUntil = performance.now() + 600;
          slideBlur(panel);
        }
      } else if (!panel) {
        fire('prism-mb-dialog', 360);
      }
    } else if (!shown && el.__pzMbShown) {
      el.__pzMbShown = false;
    }
  };

  // 应用打开弹窗/抽屉时可能只改父级或 body 的类名，所以任何属性/结构变化都重查一遍目标元素。
  const OVERLAY_SELECTOR = '.dialog-overlay, .drawer-overlay, .dialog-content, .drawer-panel';
  let checkQueued = false;
  let pumpUntil = 0;
  let pumping = false;
  // 缓存浮层节点：每帧 document.querySelectorAll 在上万节点的歌单页要扫全树，
  // 单这一项就能吃掉一整个核心（实测 84% 采样落在 querySelectorAll）。
  let overlays = null;
  const refreshOverlays = () => {
    overlays = [...document.querySelectorAll(OVERLAY_SELECTOR)];
  };
  const checkAll = () => {
    if (!overlays) refreshOverlays();
    for (const el of overlays) {
      if (el.isConnected) checkOverlay(el);
    }
  };
  // 抽屉/弹窗的显示是「display + 透明度过渡」：属性只变一次，之后靠 CSS 过渡。
  // 所以变化后逐帧盯 ~900ms，第一帧透明度抬起来就立刻起雾（原来用 120/260/420
  // 的定时补查，会让模糊比弹窗本身晚 100ms 以上）。
  const pump = () => {
    checkAll();
    if (performance.now() < pumpUntil) {
      requestAnimationFrame(pump);
    } else {
      pumping = false;
    }
  };
  const queueCheck = () => {
    if (pumping) {
      pumpUntil = Math.max(pumpUntil, performance.now() + 900);
      return;
    }
    pumping = true;
    pumpUntil = performance.now() + 900;
    checkQueued = true;
    requestAnimationFrame(() => {
      checkQueued = false;
      pump();
    });
  };

  // 观察器只对「浮层自身 / body / html」的属性变化感兴趣：
  // 插件自己的滚动模糊、描边高光每帧都在写 style，如果不筛掉，
  // 就会每帧都重新触发 900ms 的逐帧 pump，形成自激循环（CPU 100%）。
  const observer = new MutationObserver((records) => {
    let structural = false;
    let relevant = false;
    for (const record of records) {
      if (record.type === 'childList') {
        structural = true;
        relevant = true;
        continue;
      }
      const target = record.target;
      if (!target || target.nodeType !== 1) continue;
      if (
        isOverlay(target) ||
        target === document.body ||
        target === document.documentElement
      ) {
        relevant = true;
      }
    }
    if (!relevant) return;
    if (structural) overlays = null;
    queueCheck();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style', 'class', 'data-state', 'aria-hidden'],
  });
  queueCheck();

  // 切页：应用走 pushState，hashchange 不一定触发，直接把 history 包一层。
  const rawPush = history.pushState;
  const rawReplace = history.replaceState;
  const patchedPush = function (...args) {
    const result = rawPush.apply(this, args);
    fire('prism-mb-route', 320);
    return result;
  };
  const patchedReplace = function (...args) {
    const result = rawReplace.apply(this, args);
    fire('prism-mb-route', 320);
    return result;
  };
  history.pushState = patchedPush;
  history.replaceState = patchedReplace;
  const onRoute = () => fire('prism-mb-route', 320);
  window.addEventListener('hashchange', onRoute);
  window.addEventListener('popstate', onRoute);

  return () => {
    observer.disconnect();
    window.clearTimeout(routeTimer);
    window.clearTimeout(dialogTimer);
    window.removeEventListener('hashchange', onRoute);
    window.removeEventListener('popstate', onRoute);
    if (history.pushState === patchedPush) history.pushState = rawPush;
    if (history.replaceState === patchedReplace) history.replaceState = rawReplace;
    root.classList.remove('prism-mb-route', 'prism-mb-dialog');
    if (slideRaf) cancelAnimationFrame(slideRaf);
    for (const el of document.querySelectorAll('.drawer-panel')) {
      el.style.removeProperty('filter');
      delete el.__pzMbSliding;
    }
    document.getElementById('prism-mb-x-defs')?.remove();
  };
}

// ── 效果：详情页头部封面「冻结尺寸」，把滚动缩放交给 GPU 的 transform ─────────────
// 应用在滚动时每帧改写封面元素的 width/height，触发整块图片与圆角重新栅格化，
// 是详情页折叠动画掉帧的主因。这里把封面尺寸固定为展开态的尺寸（写入 CSS 变量），
// 收缩效果完全由应用自己的 transform: scale() 完成 —— 视觉一致，但每帧只动合成层。
function effectDetailCover() {
  const root = document.documentElement;
  let timer = 0;
  const measure = () => {
    const cover = document.querySelector('.sliver-header-shell .cover-container');
    if (!cover) return;
    const wrap = cover.closest('.origin-top-left');
    const matched = wrap && /scale\(([\d.]+)\)/.exec(wrap.style.transform || '');
    const scale = matched ? parseFloat(matched[1]) || 1 : 1;
    const box = cover.getBoundingClientRect();
    if (!box.width) return;
    const width = Math.round(box.width / scale);
    const height = Math.round(box.height / scale);
    if (width < 24 || height < 24) return;
    root.style.setProperty('--pz-detail-cover-w', width + 'px');
    root.style.setProperty('--pz-detail-cover-h', height + 'px');
  };
  const schedule = () => {
    measure();
    window.clearTimeout(timer);
    timer = window.setTimeout(measure, 240);
  };
  schedule();
  window.addEventListener('hashchange', schedule);
  window.addEventListener('resize', schedule);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('hashchange', schedule);
    window.removeEventListener('resize', schedule);
    root.style.removeProperty('--pz-detail-cover-w');
    root.style.removeProperty('--pz-detail-cover-h');
  };
}

// ── 效果：给所有浅色描边元素的顶边/底边提亮（只提亮边框本身，不加粗） ──
function effectLitEdges() {
  const NS = 'http://www.w3.org/2000/svg';
  const CLS = 'prism-lit-edge';
  const HOST_CLS = 'prism-lit-host';
  const CARD_CLS = 'prism-lit-card';
  const DRAWN_CLS = 'prism-lit-drawn';
  const SVG_CLS = 'prism-lit-svg';
  const SELECTOR =
    'button, input, textarea, select, a, [class*="card"], [class*="panel"], [class*="item"], [class*="tab"], [class*="pill"], [class*="search"], [class*="btn"], [class*="action"], [class*="dialog"], [class*="drawer"], [class*="popover"], [class*="tooltip"], [class*="toast"], [class*="chip"], [class*="tag"], [class*="cover"], [class*="shortcut"], [class*="tool"]';
  const MARK = 'data-prism-lit';
  // 插件管理这类“卡片极多、还会频繁重渲染”的页面要限流，否则每次插入描边都会触发
  // MutationObserver 再扫描，形成自激循环，把渲染进程拖死。
  const MAX = 420;
  let frame = 0;
  let timer = 0;
  let busy = false;
  // 只有在 DOM 真的变动过才补扫；空闲时完全不碰布局，避免定时扫描白烧 CPU
  let dirty = true;
  let observer = null;
  let resizeObserver = null;
  let sweep = 0;
  const tracked = new Set();

  const isLight = (value) => {
    if (!value || value === 'transparent' || value === 'rgba(0, 0, 0, 0)') return false;
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 1;
    const rgba = value.match(/^rgba?\(([^)]+)\)$/);
    if (rgba) {
      const parts = rgba[1].split(',').map((x) => parseFloat(x));
      r = parts[0];
      g = parts[1];
      b = parts[2];
      if (parts.length > 3) a = parts[3];
    } else {
      const srgb = value.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/);
      if (!srgb) return false;
      r = parseFloat(srgb[1]) * 255;
      g = parseFloat(srgb[2]) * 255;
      b = parseFloat(srgb[3]) * 255;
      if (srgb[4] !== undefined) a = parseFloat(srgb[4]);
    }
    if (a <= 0.015 || a >= 0.6) return false;
    return Math.min(r, g, b) > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 26;
  };

  // 读数阶段只做测量，写阶段再一次性落到 DOM：
  // 读写交替会让每次 getBoundingClientRect / getComputedStyle 都触发整页重排，
  // 在插件管理这种卡片密集的页面上就是肉眼可见的掉帧。
  // 读数阶段一次性把要用到的数值抽出来。写阶段（paint）里再读 CSSOM 会强制
  // 样式重算，一批 6 个元素就是 6 次全页重算，实测每批要 100ms 左右。
  const readStyle = (cs, box) => ({
    bl: parseFloat(cs.borderLeftWidth) || 0,
    br: parseFloat(cs.borderRightWidth) || 0,
    bt: parseFloat(cs.borderTopWidth) || 0,
    bb: parseFloat(cs.borderBottomWidth) || 0,
    radius: parseFloat(cs.borderTopLeftRadius) || 0,
    key:
      Math.round(box.width * 100) + 'x' + Math.round(box.height * 100) +
      '@' + cs.borderTopLeftRadius + '/' + cs.borderLeftWidth,
  });

  const paint = (el, box, style) => {
    if (!el.isConnected) return;
    let svg = el.querySelector(':scope > svg.' + SVG_CLS);
    const bl = style.bl;
    const br = style.br;
    const bt = style.bt;
    const bb = style.bb;
    const width = Math.max(0, box.width - bl - br);
    const height = Math.max(0, box.height - bt - bb);
    if (width < 6 || height < 6) return;
    if (!svg) {
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', SVG_CLS);
      svg.setAttribute('aria-hidden', 'true');
      el.appendChild(svg);
    }
    svg.removeAttribute('viewBox');
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    const radius = style.radius;
    const dpr = window.devicePixelRatio || 1;
    const stroke = 1 / dpr;
    const inset = stroke / 2;
    const rv = Math.max(0, Math.min(radius - bl, width / 2, height / 2));
    el.__prismLitKey = style.key;
    const isLight = !document.documentElement.classList.contains('dark');
    const x0 = inset;
    const y0 = inset;
    const x1 = Math.max(x0 + 1, width - inset);
    const common = ' stroke-width="' + stroke + '" fill="none" stroke-linecap="round"';
    const isRound =
      Math.abs(width - height) <= 2 && rv >= Math.min(width, height) / 2 - 1;
    let shapes = '';
    if (isRound) {
      const R = Math.min(width, height) / 2 - inset;
      const cx = width / 2;
      const cy = height / 2;
      const peak = isLight ? 0.55 : 0.19;
      const steps = 10;
      const span = 96;
      const at = (deg) => {
        const a = (deg * Math.PI) / 180;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      };
      for (let i = 0; i < steps; i++) {
        const t1 = 180 + (span * i) / steps;
        const t2 = 180 + (span * (i + 1)) / steps;
        const mid = (t1 + t2) / 2;
        const shape = Math.sin(((mid - 180) / span) * Math.PI);
        const alpha = peak * Math.pow(shape, 1.4);
        const p1 = at(t1);
        const p2 = at(t2);
        shapes +=
          '<path d="M ' + p1[0] + ' ' + p1[1] + ' A ' + R + ' ' + R + ' 0 0 1 ' + p2[0] + ' ' + p2[1] +
          '" stroke="rgba(255,255,255,' + alpha.toFixed(3) + ')"' + common + '/>';
      }
    } else {
      const topColor = isLight ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.16)';
      shapes = '<path d="M ' + (x0 + rv) + ' ' + y0 + ' H ' + (x1 - rv) + '" stroke="' + topColor + '"' + common + '/>';
      if (rv > 0.5) {
        const steps = 7;
        const peak = isLight ? 0.58 : 0.2;
        const lcx = x0 + rv;
        const rcx = x1 - rv;
        const cy = y0 + rv;
        const ptL = (a) => [lcx - rv * Math.sin(a), cy - rv * Math.cos(a)];
        const ptR = (a) => [rcx + rv * Math.sin(a), cy - rv * Math.cos(a)];
        for (let i = 0; i < steps; i++) {
          const a1 = (i / steps) * (Math.PI / 2);
          const a2 = ((i + 1) / steps) * (Math.PI / 2);
          const fadeStep = Math.pow(1 - (i + 0.5) / steps, 1.25);
          const color = 'rgba(255,255,255,' + (peak * fadeStep).toFixed(3) + ')';
          const l1 = ptL(a1);
          const l2 = ptL(a2);
          const r1 = ptR(a1);
          const r2 = ptR(a2);
          shapes += '<path d="M ' + l1[0] + ' ' + l1[1] + ' A ' + rv + ' ' + rv + ' 0 0 0 ' + l2[0] + ' ' + l2[1] + '" stroke="' + color + '"' + common + '/>';
          shapes += '<path d="M ' + r1[0] + ' ' + r1[1] + ' A ' + rv + ' ' + rv + ' 0 0 1 ' + r2[0] + ' ' + r2[1] + '" stroke="' + color + '"' + common + '/>';
        }
      }
    }
    svg.innerHTML = shapes;
    el.classList.add(DRAWN_CLS);
    svg.style.top = '0px';
    svg.style.left = '0px';
    svg.style.right = '0px';
    svg.style.bottom = isRound ? '0px' : 'auto';
    svg.style.height = isRound ? '100%' : Math.max(4, rv + inset * 2) + 'px';
    svg.style.overflow = 'hidden';
  };

  const isCardBox = (box) => box.width >= 160 && box.height >= 72;

  // 一次绘制几十个 SVG（每个十几段 path）会让单帧飙到几百毫秒，
  // 所以按帧分批落地：首屏高光在几帧内依次出现，肉眼几乎察觉不到。
  const PAINT_PER_FRAME = 6;
  let paintQueue = [];
  let paintFrame = 0;
  const flushPaint = () => {
    paintFrame = 0;
    const batch = paintQueue.splice(0, PAINT_PER_FRAME);
    for (const job of batch) {
      if (job.el.isConnected) paint(job.el, job.box, job.style);
    }
    if (paintQueue.length) paintFrame = requestAnimationFrame(flushPaint);
  };
  const queuePaint = (job) => {
    paintQueue.push(job);
    if (!paintFrame) paintFrame = requestAnimationFrame(flushPaint);
  };

  // 判断画面上是否有“玻璃面”：有半透明背景或模糊才算，纯透明页面不加描边
  const isGlass = (cs, el) => {
    const bg = cs.backgroundColor;
    const img = cs.backgroundImage || 'none';
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') {
      return img !== 'none' || (cs.backdropFilter || 'none') !== 'none';
    }
    let alpha = 1;
    const m = bg.match(/^rgba?\(([^)]+)\)$/);
    const sc = bg.match(/^color\(srgb\s+[\d.]+\s+[\d.]+\s+[\d.]+(?:\s*\/\s*([\d.]+))?\)$/);
    if (m) {
      const parts = m[1].split(',').map((x) => parseFloat(x));
      alpha = parts.length > 3 ? parts[3] : 1;
    } else if (sc) {
      alpha = sc[1] === undefined ? 1 : parseFloat(sc[1]);
    }
    if (
      alpha >= 0.95 &&
      img === 'none' &&
      el &&
      el.matches('button, a, [role="button"], [class*="btn"], [class*="action"]')
    ) {
      return false;
    }
    return alpha >= 0.03;
  };

  const scan = () => {
    frame = 0;
    if (busy) return;
    if (!document.documentElement.classList.contains(ACTIVE_CLASS)) return;
    busy = true;
    dirty = false;
    const jobs = [];
    try {
      const vh = window.innerHeight;
      let count = 0;
      for (const el of document.querySelectorAll(SELECTOR)) {
        if (count >= MAX) break;
        if (el.closest('.player-bar-container')) continue;
        if (el.matches('[class*="skeleton"], .animate-spin, .spinner') || el.closest('[class*="skeleton"]')) continue;
        if (el.matches('.song-card, .song-list-row, .song-row, .song-card-surface, .style-tag-btn')) continue;
        const box = el.getBoundingClientRect();
        if (box.bottom < -240 || box.top > vh + 240) continue;
        count += 1;
        // 页面缩放用的是 transform: scale()，getBoundingClientRect 会返回缩放后的尺寸；
        // 而描边 SVG 没有 viewBox、坐标按 CSS px 画，用 rect 会把高光画小一圈、看起来整体偏移。
        // 所以「绘制用」的尺寸统一改成不受 transform 影响的布局尺寸 offsetWidth/offsetHeight。
        const boxW = el.offsetWidth || box.width;
        const boxH = el.offsetHeight || box.height;
        const paintBox = boxW === box.width && boxH === box.height ? box : { width: boxW, height: boxH };
        if (el.hasAttribute(MARK)) {
          const svg = el.querySelector(':scope > svg.' + SVG_CLS);
          const style = readStyle(getComputedStyle(el), paintBox);
          const key = style.key;
          const cardLike = isCardBox(paintBox);
          const classOk =
            el.classList.contains(CLS) &&
            el.classList.contains(HOST_CLS) &&
            el.classList.contains(CARD_CLS) === cardLike;
          const paintNeeded = !svg || el.__prismLitKey !== key;
          if (!paintNeeded && classOk) continue;
          jobs.push({ el, box: paintBox, style, paintNeeded, cardLike });
          continue;
        }
        const cs = getComputedStyle(el);
        const width = parseFloat(cs.borderTopWidth);
        if (!width || width > 2) continue;
        if (!isLight(cs.borderTopColor)) continue;
        if (!isGlass(cs, el)) continue;
        jobs.push({
          el,
          box: paintBox,
          style: readStyle(cs, paintBox),
          fresh: true,
          cardLike: isCardBox(paintBox),
          host: cs.position === 'static',
        });
      }
      // 写阶段：全部写操作集中在读数之后，避免中间反复触发重排
      for (const job of jobs) {
        const el = job.el;
        if (!el.isConnected) continue;
        if (job.fresh) {
          el.setAttribute(MARK, '');
          el.classList.add(CLS);
          if (job.host) el.classList.add(HOST_CLS);
        } else if (!el.classList.contains(CLS) || !el.classList.contains(HOST_CLS)) {
          el.classList.add(CLS);
          if (!el.classList.contains(HOST_CLS) && getComputedStyle(el).position === 'static') {
            el.classList.add(HOST_CLS);
          }
        }
        el.classList.toggle(CARD_CLS, job.cardLike);
        if (job.paintNeeded || job.fresh) {
          queuePaint({ el, box: job.box, style: job.style });
          tracked.add(el);
          resizeObserver?.observe(el);
        }
      }
    } catch {
      // 扫描失败不能让整个效果停摆
    } finally {
      busy = false;
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(scan);
  };
  const debounced = () => {
    dirty = true;
    window.clearTimeout(timer);
    timer = window.setTimeout(schedule, 320);
  };
  // 切页是离散事件：立刻扫一次，再在页面把卡片挂完的关键时刻补两次，
  // 否则要等到下一轮 320ms 防抖或 2s 兜底，用户会看到高光“过一会儿才冒出来”。
  const burstTimers = [];
  const burst = () => {
    dirty = true;
    window.clearTimeout(timer);
    schedule();
    for (const delay of [120, 320, 700]) {
      burstTimers.push(window.setTimeout(schedule, delay));
    }
    if (burstTimers.length > 12) burstTimers.splice(0, burstTimers.length - 12);
  };
  // 滚动时一秒能来几十个事件，逐个 clearTimeout/setTimeout 本身就是开销，
  // 这里把密集事件压到 8 次/秒以内，尾部再补一次
  let lastScrollAt = 0;
  const onScroll = () => {
    const now = performance.now();
    if (now - lastScrollAt < 120) return;
    lastScrollAt = now;
    debounced();
  };

  observer = new MutationObserver((records) => {
    for (const record of records) {
      // 我们自己插入的描边 SVG 不算结构变化，避免自激；但它被删掉时必须重扫补回来
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1 || !node.classList || !node.classList.contains(SVG_CLS)) {
          debounced();
          return;
        }
      }
      if (record.removedNodes.length) {
        debounced();
        return;
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  // 尺寸变化的元素（数据异步加载、面板高度变化）不用 MutationObserver 也能立刻重画
  resizeObserver = new ResizeObserver((entries) => {
    let stale = false;
    for (const entry of entries) {
      const el = entry.target;
      if (!el.isConnected || !el.hasAttribute(MARK)) continue;
      el.__prismLitKey = '';
      stale = true;
    }
    if (stale) debounced();
  });
  // 应用的路由是 pushState 型，切页不会触发 hashchange；
  // 直接挂到 history 上，切页瞬间就扫一次，避免高光要等 320ms 防抖才出现。
  const rawPushState = history.pushState;
  const rawReplaceState = history.replaceState;
  const patchedPushState = function (...args) {
    const result = rawPushState.apply(this, args);
    burst();
    return result;
  };
  const patchedReplaceState = function (...args) {
    const result = rawReplaceState.apply(this, args);
    burst();
    return result;
  };
  history.pushState = patchedPushState;
  history.replaceState = patchedReplaceState;
  window.addEventListener('popstate', burst);
  window.addEventListener('hashchange', burst);
  window.addEventListener('resize', debounced);
  // 只处理视口附近的元素（数量可控），所以滚动时要把新进视口的补上
  document.addEventListener('scroll', onScroll, true);
  // 兜底：框架重渲染时可能恰好错过 observer 通知，定时补扫一次
  sweep = window.setInterval(() => {
    if (!document.hidden && dirty) schedule();
  }, 2000);
  schedule();

  return () => {
    observer?.disconnect();
    resizeObserver?.disconnect();
    window.clearInterval(sweep);
    window.removeEventListener('hashchange', burst);
    window.removeEventListener('popstate', burst);
    window.removeEventListener('resize', debounced);
    if (history.pushState === patchedPushState) history.pushState = rawPushState;
    if (history.replaceState === patchedReplaceState) history.replaceState = rawReplaceState;
    for (const id of burstTimers) window.clearTimeout(id);
    burstTimers.length = 0;
    document.removeEventListener('scroll', onScroll, true);
    window.clearTimeout(timer);
    if (frame) cancelAnimationFrame(frame);
    if (paintFrame) cancelAnimationFrame(paintFrame);
    paintQueue.length = 0;
    tracked.clear();
    document.querySelectorAll('.' + CLS).forEach((el) => {
      el.classList.remove(CLS);
      el.classList.remove('prism-lit-host');
      el.classList.remove(DRAWN_CLS);
      el.classList.remove('prism-lit-card');
      el.removeAttribute(MARK);
      delete el.__prismLitKey;
    });
    document.querySelectorAll('.' + SVG_CLS).forEach((el) => el.remove());
  };
}

// ── 效果：隐藏按钮旁边的纯数字角标 ──
function effectCountBadges() {
  const CLS = 'prism-count-badge-hidden';
  const NUMERIC = /^\d+\+?$/;
  let frame = 0;
  let timer = 0;

  const scan = () => {
    frame = 0;
    if (!document.documentElement.classList.contains(ACTIVE_CLASS)) return;
    for (const el of document.querySelectorAll('.badge')) {
      const text = (el.textContent || '').trim();
      if (!NUMERIC.test(text)) continue;
      el.classList.add(CLS);
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(scan);
  };
  const debounced = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(schedule, 200);
  };

  const observer = new MutationObserver(debounced);
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('hashchange', debounced);
  schedule();

  return () => {
    observer.disconnect();
    window.removeEventListener('hashchange', debounced);
    window.clearTimeout(timer);
    if (frame) cancelAnimationFrame(frame);
    document.querySelectorAll('.' + CLS).forEach((el) => el.classList.remove(CLS));
  };
}

// ── 效果：播放模式弹层隐藏「列表循环」 ──
function effectPlayModeOptions() {
  const CLS = 'prism-play-mode-hidden';
  let frame = 0;
  let timer = 0;

  const scan = () => {
    frame = 0;
    if (!document.documentElement.classList.contains(ACTIVE_CLASS)) return;
    const MODE_CLASS = {
      '顺序播放': 'prism-mode-seq',
      '随机播放': 'prism-mode-shuffle',
      '单曲循环': 'prism-mode-single',
    };
    for (const btn of document.querySelectorAll('.play-mode-option')) {
      const text = (btn.textContent || '').trim();
      if (text === '列表循环') btn.classList.add(CLS);
      const modeCls = MODE_CLASS[text];
      if (modeCls) btn.classList.add(modeCls);
    }
  };
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(scan);
  };
  const debounced = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(schedule, 120);
  };
  const observer = new MutationObserver(debounced);
  observer.observe(document.body, { childList: true, subtree: true });
  schedule();

  return () => {
    observer.disconnect();
    window.clearTimeout(timer);
    if (frame) cancelAnimationFrame(frame);
    document.querySelectorAll('.' + CLS).forEach((el) => el.classList.remove(CLS));
    document.querySelectorAll('.prism-mode-seq, .prism-mode-shuffle, .prism-mode-single').forEach((el) => el.classList.remove('prism-mode-seq', 'prism-mode-shuffle', 'prism-mode-single'));
  };
}

function effectPageSpacers() {
  return createDomSync([
    () => {
      document.querySelectorAll('.main-content .scrollbar-view').forEach((view) => {
        if (view.classList.contains('prism-padded')) return;
        view.classList.add('prism-padded');
        view.appendChild(createElement('prism-page-spacer'));
      });
    },
  ]);
}

// 右侧栏内容：封面 / 歌名 / 歌手 / 进度条 / 播放控制 / 喜欢·模式·音效 / 播放列表。
// 数据全部来自宿主 Pinia 的 player / playlist store；挂载一个独立的 Vue 小应用，
// 让播放状态、进度与队列变化直接响应，不用轮询。
function createRightSidebar(ctx, controller = null) {
  const { defineComponent, h, computed, ref, watch, onMounted, onUnmounted, nextTick } = ctx.vue;
  const ROW_H = 42;
  const MODE_ORDER = ['list', 'single', 'random'];
  const MODE_LABELS = { list: '列表循环', single: '单曲循环', random: '随机播放' };
  const EXTRA_ICONS = {
    effect: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M5 8v8M9 5v14M13 9v6M17 6v12M21 10v4"></path>',
    heartFill: '<path fill="currentColor" stroke="none" d="M19.5 12.572L12 20l-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"></path>',
    popout: '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"></rect><path d="M15 4v16" stroke="currentColor" stroke-width="2"></path><path d="M8 12h5M11 9l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  };
  const icon = (name) => h('svg', {
    class: 'pz-rs-svg',
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
    innerHTML: EXTRA_ICONS[name] || PP_ICONS[name] || '',
  });
  const storeOf = (name) => {
    try {
      return (ctx.stores && ctx.stores[name]) || (ctx.pinia && ctx.pinia._s ? ctx.pinia._s.get(name) : null);
    } catch (error) {
      return null;
    }
  };
  const warn = (label, error) => console.warn('[concept-version-style] 右侧栏' + label + '失败', error);
  const settle = (result, label) => {
    if (result && typeof result.catch === 'function') result.catch((error) => warn(label, error));
    return result;
  };
  const trackKey = (song) => String((song && (song.id ?? song.mixSongId ?? song.audioId ?? song.fileId)) || '');
  const songTitle = (song) => String((song && (song.name || song.title || song.songName)) || '未知歌曲');
  const songArtist = (song) => {
    const item = song || {};
    const direct = item.artist || (Array.isArray(item.artists) ? item.artists.map((x) => x && x.name).filter(Boolean).join(' / ') : '');
    return String(direct || '未知歌手');
  };

  return defineComponent({
    name: 'PrismRightSidebar',
    setup() {
      const player = storeOf('player');
      const playlist = storeOf('playlist');
      if (!player) {
        return () => h('div', { class: 'pz-rs' }, [
          h('div', { class: 'pz-rs-empty' }, ['播放器尚未就绪']),
        ]);
      }

      const track = computed(() => player.currentTrackSnapshot || {});
      const title = computed(() => String(track.value.name || track.value.title || '未知歌曲'));
      const artist = computed(() => songArtist(track.value));
      const cover = computed(() => String(track.value.coverUrl || track.value.cover || ''));
      const playing = computed(() => Boolean(player.isPlaying));
      const duration = computed(() => Math.max(0, Number(player.duration) || 0));
      const currentTime = computed(() => Math.max(0, Number(player.currentTime) || 0));

      const favorite = computed(() => {
        const item = track.value;
        if (!item || !playlist || typeof playlist.isFavoriteSong !== 'function') return false;
        try {
          if (playlist.favorites) void playlist.favorites.length;
          void playlist.favoritesLoaded;
          return Boolean(playlist.isFavoriteSong(item));
        } catch (error) {
          return false;
        }
      });

      const togglePlay = () => {
        try { settle(player.togglePlay(), '播放 / 暂停'); } catch (error) { warn('播放 / 暂停', error); }
      };
      const prev = () => {
        try { settle(player.prev(), '切到上一首'); } catch (error) { warn('切到上一首', error); }
      };
      const next = () => {
        try { settle(player.next(), '切到下一首'); } catch (error) { warn('切到下一首', error); }
      };
      const toggleFavorite = () => {
        const item = track.value;
        if (!item || !playlist) return;
        try {
          const result = favorite.value
            ? (typeof playlist.removeFavoriteSong === 'function' ? playlist.removeFavoriteSong(item) : playlist.removeFromFavorites(item.id))
            : playlist.addToFavorites(item);
          settle(result, '切换喜欢');
        } catch (error) {
          warn('切换喜欢', error);
        }
      };

      const mode = computed(() => String(player.playMode || 'list'));
      const modeLabel = computed(() => MODE_LABELS[mode.value] || mode.value || '列表循环');
      const modeIcon = computed(() => (mode.value === 'random' ? 'shuffle' : mode.value === 'single' ? 'single' : 'loop'));
      const cycleMode = () => {
        const nextMode = MODE_ORDER[(MODE_ORDER.indexOf(mode.value) + 1) % MODE_ORDER.length];
        try { settle(player.setPlayMode(nextMode), '切换播放模式'); } catch (error) { warn('切换播放模式', error); }
      };

      const effectOn = computed(() => {
        const raw = player.audioEffect;
        const value = typeof raw === 'string' ? raw : (raw && (raw.current || raw.effect || raw.name)) || 'none';
        return Boolean(value && value !== 'none');
      });
      const openEffectPanel = () => {
        const button = document.querySelector('button[aria-label="音效与均衡器"]');
        if (button) { button.click(); return; }
        try { if (ctx.toast && typeof ctx.toast.info === 'function') ctx.toast.info('请在播放条上打开音效面板'); } catch (error) {}
      };

      const preview = ref(null);
      const dragging = ref(false);
      const trackEl = ref(null);
      const pct = computed(() => (duration.value > 0 ? Math.min(100, Math.max(0, (currentTime.value / duration.value) * 100)) : 0));
      const shownPct = computed(() => (preview.value === null ? pct.value : preview.value));
      const shownTime = computed(() => (preview.value === null ? currentTime.value : (preview.value / 100) * duration.value));
      const ratioAt = (clientX) => {
        const el = trackEl.value;
        if (!el || typeof el.getBoundingClientRect !== 'function') return 0;
        const rect = el.getBoundingClientRect();
        return Math.min(1, Math.max(0, (clientX - rect.left) / (rect.width || 1)));
      };
      const commitAt = (clientX) => {
        const ratio = ratioAt(clientX);
        preview.value = null;
        try { settle(player.seek(ratio * duration.value), '跳转进度'); } catch (error) { warn('跳转进度', error); }
      };
      const onTrackDown = (event) => {
        dragging.value = true;
        preview.value = ratioAt(event.clientX) * 100;
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch (error) {}
      };
      const onTrackMove = (event) => {
        if (dragging.value) preview.value = ratioAt(event.clientX) * 100;
      };
      const onTrackUp = (event) => {
        if (!dragging.value) return;
        dragging.value = false;
        commitAt(event.clientX);
      };
      const onTrackKey = (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const delta = event.key === 'ArrowLeft' ? -5 : 5;
        try {
          settle(player.seek(Math.min(duration.value, Math.max(0, currentTime.value + delta))), '跳转进度');
        } catch (error) {
          warn('跳转进度', error);
        }
      };

      const queueId = computed(() => String(player.currentSourceQueueId || (playlist && playlist.activeQueueId) || ''));
      const songs = computed(() => {
        const id = queueId.value;
        const queue = playlist && playlist.playbackQueues && id ? playlist.playbackQueues[id] : null;
        const fromQueue = queue && Array.isArray(queue.songs) ? queue.songs : null;
        if (fromQueue && fromQueue.length) return fromQueue;
        const fromPlayer = Array.isArray(player.currentPlaylist) ? player.currentPlaylist : [];
        return fromPlayer.length ? fromPlayer : (fromQueue || []);
      });
      const currentIndex = computed(() => {
        const id = String(player.currentTrackId || '');
        if (!id) return -1;
        return songs.value.findIndex((song) => trackKey(song) === id);
      });
      const playQueueSong = (song) => {
        if (!song) return;
        const id = trackKey(song);
        try {
          if (id && id === String(player.currentTrackId || '')) {
            settle(player.togglePlay(), '播放 / 暂停');
            return;
          }
          const q = queueId.value;
          if (playlist && typeof playlist.setActiveQueue === 'function' && q) playlist.setActiveQueue(q);
          const options = q ? { sourceQueueId: q } : {};
          settle(player.playTrack(id, songs.value, options), '播放队列歌曲');
        } catch (error) {
          warn('播放队列歌曲', error);
        }
      };

      const listEl = ref(null);
      const listHeight = ref(220);
      const scrollTop = ref(0);
      let listObserver = null;
      const measureList = () => {
        const el = listEl.value;
        if (el && el.clientHeight > 0) listHeight.value = el.clientHeight;
      };
      const onQueueScroll = (event) => { scrollTop.value = event.currentTarget.scrollTop; };
      const visibleStart = computed(() => Math.max(0, Math.floor(scrollTop.value / ROW_H) - 2));
      const visibleCount = computed(() => Math.max(1, Math.ceil(listHeight.value / ROW_H)) + 4);
      const visibleRows = computed(() => {
        const start = visibleStart.value;
        const end = Math.min(songs.value.length, start + visibleCount.value);
        const rows = [];
        for (let i = start; i < end; i += 1) rows.push({ song: songs.value[i], index: i });
        return rows;
      });
      const revealCurrent = (smooth) => {
        const el = listEl.value;
        const index = currentIndex.value;
        if (!el || index < 0 || !el.clientHeight) return;
        const top = index * ROW_H;
        const bottom = top + ROW_H;
        const viewTop = el.scrollTop;
        const viewBottom = viewTop + el.clientHeight;
        if (top >= viewTop && bottom <= viewBottom) return;
        const target = Math.max(0, top - (el.clientHeight - ROW_H) / 2);
        try {
          if (typeof el.scrollTo === 'function') el.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' });
          else el.scrollTop = target;
        } catch (error) {
          el.scrollTop = target;
        }
      };
      onMounted(() => {
        measureList();
        if (typeof ResizeObserver !== 'undefined') {
          listObserver = new ResizeObserver(measureList);
          if (listEl.value) listObserver.observe(listEl.value);
        }
        window.addEventListener('resize', measureList);
        nextTick(() => { measureList(); revealCurrent(false); });
      });
      onUnmounted(() => {
        if (listObserver) { listObserver.disconnect(); listObserver = null; }
        window.removeEventListener('resize', measureList);
      });
      watch(queueId, () => {
        scrollTop.value = 0;
        nextTick(() => {
          if (listEl.value) listEl.value.scrollTop = 0;
          measureList();
          revealCurrent(false);
        });
      });
      watch(currentIndex, () => nextTick(() => revealCurrent(true)));
      watch(() => songs.value.length, () => nextTick(measureList));

      return () => {
        const total = songs.value.length;
        return h('div', { class: 'pz-rs' + (playing.value ? ' is-playing' : '') }, [
          h('div', { class: 'pz-rs-cover-wrap' }, [
            h('div', { class: 'pz-rs-cover', title: title.value }, [
              cover.value
                ? h('img', { class: 'pz-rs-cover-img', src: cover.value, alt: title.value, draggable: false })
                : h('div', { class: 'pz-rs-cover-empty' }, [icon('queue')]),
            ]),
          ]),
          h('div', { class: 'pz-rs-meta' }, [
            h('div', { class: 'pz-rs-title', title: title.value }, [title.value]),
            h('div', { class: 'pz-rs-artist', title: artist.value }, [artist.value]),
          ]),
          h('div', { class: 'pz-rs-progress' }, [
            h('div', {
              class: 'pz-rs-track' + (dragging.value ? ' is-dragging' : ''),
              ref: trackEl,
              role: 'slider',
              tabindex: '0',
              'aria-label': '播放进度',
              'aria-valuemin': '0',
              'aria-valuemax': String(Math.round(duration.value)),
              'aria-valuenow': String(Math.round(shownTime.value)),
              onPointerdown: onTrackDown,
              onPointermove: onTrackMove,
              onPointerup: onTrackUp,
              onPointercancel: onTrackUp,
              onKeydown: onTrackKey,
            }, [
              h('div', { class: 'pz-rs-track-bg' }, []),
              h('div', { class: 'pz-rs-track-fill', style: { width: shownPct.value + '%' } }, []),
              h('div', { class: 'pz-rs-track-dot', style: { left: shownPct.value + '%' } }, []),
            ]),
            h('div', { class: 'pz-rs-times' }, [
              h('span', { class: 'pz-rs-time' }, [ppFmt(shownTime.value)]),
              h('span', { class: 'pz-rs-time' }, [ppFmt(duration.value)]),
            ]),
          ]),
          h('div', { class: 'pz-rs-transport' }, [
            h('button', { class: 'pz-rs-ctl', type: 'button', title: '上一首', 'aria-label': '上一首', onClick: prev }, [icon('prev')]),
            h('button', {
              class: 'pz-rs-ctl pz-rs-play' + (playing.value ? ' is-playing' : ''),
              type: 'button',
              title: playing.value ? '暂停' : '播放',
              'aria-label': playing.value ? '暂停' : '播放',
              onClick: togglePlay,
            }, [icon(playing.value ? 'pauseSolid' : 'playSolid')]),
            h('button', { class: 'pz-rs-ctl', type: 'button', title: '下一首', 'aria-label': '下一首', onClick: next }, [icon('next')]),
          ]),
          h('div', { class: 'pz-rs-tools' }, [
            h('button', {
              class: 'pz-rs-tool' + (favorite.value ? ' is-fav' : ''),
              type: 'button',
              title: favorite.value ? '取消喜欢' : '喜欢',
              'aria-label': favorite.value ? '取消喜欢' : '喜欢',
              onClick: toggleFavorite,
            }, [icon(favorite.value ? 'heartFill' : 'heart')]),
            h('button', {
              class: 'pz-rs-tool' + (mode.value !== 'list' ? ' is-active' : ''),
              type: 'button',
              title: '播放模式：' + modeLabel.value,
              'aria-label': '播放模式：' + modeLabel.value,
              onClick: cycleMode,
            }, [icon(modeIcon.value)]),
            h('button', {
              class: 'pz-rs-tool' + (effectOn.value ? ' is-active' : ''),
              type: 'button',
              title: '音效与均衡器',
              'aria-label': '音效与均衡器',
              onClick: openEffectPanel,
            }, [icon('effect')]),
            controller
              ? h('button', {
                  class: 'pz-rs-tool' + (controller.detached && controller.detached.value ? ' is-active' : ''),
                  type: 'button',
                  title: controller.detached && controller.detached.value
                    ? '返回主窗口'
                    : '隐藏主窗口，仅保留悬浮右侧栏',
                  'aria-label': controller.detached && controller.detached.value
                    ? '返回主窗口'
                    : '隐藏主窗口，仅保留悬浮右侧栏',
                  onClick: () => {
                    if (typeof controller.toggleDetached === 'function') controller.toggleDetached();
                  },
                }, [icon('popout')])
              : null,
          ]),
          h('div', { class: 'pz-rs-queue' }, [
            h('div', { class: 'pz-rs-queue-head' }, [
              h('span', { class: 'pz-rs-queue-title' }, ['播放列表']),
              h('span', { class: 'pz-rs-queue-count' }, [total ? total + ' 首' : '空']),
            ]),
            h('div', { class: 'pz-rs-queue-list', ref: listEl, onScroll: onQueueScroll }, [
              total
                ? h('div', { class: 'pz-rs-queue-inner', style: { height: total * ROW_H + 'px' } },
                  visibleRows.value.map(({ song, index }) => h('button', {
                    key: trackKey(song) + ':' + index,
                    class: 'pz-rs-queue-row' + (index === currentIndex.value ? ' is-current' : ''),
                    type: 'button',
                    style: { top: index * ROW_H + 'px' },
                    title: songTitle(song) + ' - ' + songArtist(song),
                    onClick: () => playQueueSong(song),
                  }, [
                    h('span', { class: 'pz-rs-queue-idx' }, [String(index + 1)]),
                    h('span', { class: 'pz-rs-queue-text' }, [
                      h('span', { class: 'pz-rs-queue-name' }, [songTitle(song)]),
                      h('span', { class: 'pz-rs-queue-artist' }, [songArtist(song)]),
                    ]),
                  ])))
                : h('div', { class: 'pz-rs-queue-empty' }, ['播放列表是空的']),
            ]),
          ]),
        ]);
      };
    },
  });
}

// 右侧栏：固定 230px 宽，不再跟随左侧栏收起而变窄。
// 底栏右侧区域有一个开关按钮，随时打开 / 关闭，状态存进 localStorage。
const RIGHT_SIDEBAR_STORAGE_KEY = 'prism-right-sidebar-open';
const SIDEBAR_WINDOW_ID = 'sidebar';
const SIDEBAR_TRIGGER_WINDOW_ID = 'sidebar-trigger';
const SIDEBAR_CHANNEL_NAME = 'echo-plugin:concept-version-style:sidebar';
const SIDEBAR_INTENT_KEY = 'sidebar-popup-intent';
const SIDEBAR_REVEAL_KEY = 'sidebar-reveal-intent';
const SIDEBAR_STATE_KEY = 'sidebar-state';
const SIDEBAR_DISPLAY_KEY = 'sidebar-display-command';
function effectRightSidebar(ctx) {
  const ICON_OPEN =
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M15 4v16" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<rect x="15.6" y="5.4" width="3.9" height="13.2" rx="0.9" fill="currentColor" opacity="0.85"/>' +
    '</svg>';
  const ICON_CLOSED =
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M15 4v16" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '</svg>';
  let open = true;
  try {
    open = window.localStorage.getItem(RIGHT_SIDEBAR_STORAGE_KEY) !== '0';
  } catch (error) {}
  let app = null;
  let appBody = null;
  let barEl = null;
  let toggleEl = null;

  // ── 侧栏悬浮窗（主窗口隐藏，右侧栏独立显示）────────────────────────────
  const detached = ctx.vue && typeof ctx.vue.ref === 'function'
    ? ctx.vue.ref(false)
    : { value: false };
  let sidebarBridge = null;
  let popupModeActive = false;
  let enteringPopup = false;
  let popupEnteredAt = 0;
  let popupVisibilityTimer = 0;
  let popupHideFallbackTimer = 0;
  let popupDisplaySeq = 0;
  let stopPopupStateWatch = null;

  const clearPopupHideFallback = () => {
    if (!popupHideFallbackTimer) return;
    window.clearTimeout(popupHideFallbackTimer);
    popupHideFallbackTimer = 0;
  };

  const writePopupDisplay = (action) => {
    if (!ctx.storage || typeof ctx.storage.set !== 'function') return;
    try {
      const result = ctx.storage.set(SIDEBAR_DISPLAY_KEY, {
        id: 'main-' + Date.now() + '-' + (++popupDisplaySeq),
        action,
        at: Date.now(),
        source: 'main',
      });
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (error) {}
  };

  const getScreenMetrics = () => {
    const screenInfo = window.screen || {};
    const width = Math.max(230, Number(screenInfo.availWidth) || Number(screenInfo.width) || 1920);
    const height = Math.max(320, Number(screenInfo.availHeight) || Number(screenInfo.height) || 1080);
    const left = Number.isFinite(Number(screenInfo.availLeft))
      ? Number(screenInfo.availLeft)
      : (Number(window.screenX) || 0);
    const top = Number.isFinite(Number(screenInfo.availTop))
      ? Number(screenInfo.availTop)
      : (Number(window.screenY) || 0);
    return {
      left: Math.round(left),
      top: Math.round(top),
      width: Math.round(width),
      height: Math.round(height),
    };
  };

  const showSideWindow = async (windowId, bounds) => {
    if (!window.electron || !window.electron.plugins || !window.electron.plugins.windows) {
      throw new Error('插件窗口 API 不可用');
    }
    const result = await window.electron.plugins.windows.show(
      PLUGIN_ID,
      windowId,
      {
        ...bounds,
        alwaysOnTop: true,
        allowOutsideWorkArea: false,
      },
    );
    if (result && result.ok === false) {
      throw new Error(result.error || '打开侧栏窗口失败');
    }
    return result;
  };

  const alignSideWindow = async (windowId, result, metrics) => {
    try {
      const bounds = result && result.bounds;
      if (!bounds) return;
      const right = metrics.left + metrics.width;
      const targetX = Math.round(right - Number(bounds.width));
      if (!Number.isFinite(targetX)) return;
      if (Math.abs(targetX - Number(bounds.x)) < 1) return;
      await window.electron.plugins.windows.move(PLUGIN_ID, windowId, { x: targetX });
    } catch (error) {}
  };

  const showPopupWindow = async () => {
    clearPopupHideFallback();
    const metrics = getScreenMetrics();
    const triggerHeight = 64;
    const triggerWidth = 6;
    const triggerBounds = {
      x: metrics.left + metrics.width - triggerWidth,
      y: metrics.top + Math.max(0, Math.round((metrics.height - triggerHeight) / 2)),
      width: triggerWidth,
      height: triggerHeight,
    };
    const triggerResult = await showSideWindow(SIDEBAR_TRIGGER_WINDOW_ID, triggerBounds);
    await alignSideWindow(SIDEBAR_TRIGGER_WINDOW_ID, triggerResult, metrics);

    const panelBounds = {
      x: metrics.left + metrics.width - 230,
      y: metrics.top,
      width: 230,
      height: metrics.height,
    };
    const panelResult = await showSideWindow(SIDEBAR_WINDOW_ID, panelBounds);
    await alignSideWindow(SIDEBAR_WINDOW_ID, panelResult, metrics);

    try {
      const result = window.electron.plugins.windows.showOnTop(PLUGIN_ID, SIDEBAR_WINDOW_ID, { focus: false });
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (error) {}

    return panelResult;
  };

  const hideSideWindow = (windowId) => {
    try {
      if (window.electron && window.electron.plugins && window.electron.plugins.windows) {
        const result = window.electron.plugins.windows.hide(PLUGIN_ID, windowId);
        if (result && typeof result.catch === 'function') result.catch(() => {});
      }
    } catch (error) {}
  };

  // 让弹窗自己先做离场平移，再隐藏窗口；600ms 后仍未隐藏则兜底。
  const requestPopupDismiss = () => {
    writePopupDisplay('hide');
    if (sidebarBridge) {
      try {
        sidebarBridge.postMessage({ from: 'main', type: 'dismiss' });
      } catch (error) {}
    }
    clearPopupHideFallback();
    popupHideFallbackTimer = window.setTimeout(() => {
      popupHideFallbackTimer = 0;
      hideSideWindow(SIDEBAR_WINDOW_ID);
    }, 600);
  };

  const hidePopupWindow = ({ animate = false } = {}) => {
    hideSideWindow(SIDEBAR_TRIGGER_WINDOW_ID);
    if (animate) {
      requestPopupDismiss();
    } else {
      clearPopupHideFallback();
      hideSideWindow(SIDEBAR_WINDOW_ID);
    }
  };

  const swallow = (result, label) => {
    if (result && typeof result.catch === 'function') {
      result.catch((error) => {
        console.warn(`[concept-version-style] 右侧栏弹窗${label}失败：`, error);
      });
    }
    return result;
  };

  const readPopupState = () => {
    const player = ctx.stores && ctx.stores.player;
    const raw = player && player.audioEffect;
    const effectValue = typeof raw === 'string'
      ? raw
      : (raw && (raw.current || raw.effect || raw.name)) || 'none';
    return {
      playMode: String((player && player.playMode) || 'list'),
      effectOn: Boolean(effectValue && effectValue !== 'none'),
    };
  };

  const writePopupState = () => {
    if (!ctx.storage || typeof ctx.storage.set !== 'function') return;
    try {
      const state = readPopupState();
      const result = ctx.storage.set(SIDEBAR_STATE_KEY, {
        ...state,
        at: Date.now(),
      });
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (error) {}
  };

  const postPopupState = () => {
    if (!sidebarBridge) return;
    try {
      sidebarBridge.postMessage({ from: 'main', type: 'state', state: readPopupState() });
    } catch (error) {}
  };

  const postPopupMode = () => {
    if (!sidebarBridge) return;
    try {
      sidebarBridge.postMessage({ from: 'main', type: 'mode', active: true });
    } catch (error) {}
  };

  const handlePopupBridgeMessage = (event) => {
    const message = event && event.data;
    if (!message || message.from !== 'sidebar-window') return;

    if (message.type === 'request-state') {
      postPopupState();
      return;
    }
    if (message.type !== 'command') return;

    if (message.name === 'cycle-play-mode') {
      const player = ctx.stores && ctx.stores.player;
      if (!player) {
        postPopupState();
        return;
      }
      try {
        const order = ['list', 'single', 'random'];
        const current = String(player.playMode || 'list');
        const nextMode = order[(order.indexOf(current) + 1) % order.length];
        Promise.resolve(player.setPlayMode(nextMode))
          .catch((error) => {
            console.warn('[concept-version-style] 右侧栏弹窗切换播放模式失败：', error);
          })
          .finally(postPopupState);
      } catch (error) {
        console.warn('[concept-version-style] 右侧栏弹窗切换播放模式异常：', error);
        postPopupState();
      }
      return;
    }

    if (message.name === 'play-queue-track') {
      const player = ctx.stores && ctx.stores.player;
      const playlist = ctx.stores && ctx.stores.playlist;
      const targetId = String(message.trackId || '');
      if (!player || !playlist || !targetId) return;
      try {
        const queueId = String(player.currentSourceQueueId || playlist.activeQueueId || '');
        const queue = playlist.playbackQueues && queueId
          ? playlist.playbackQueues[queueId]
          : null;
        const songs = queue && Array.isArray(queue.songs) && queue.songs.length
          ? queue.songs
          : (Array.isArray(player.currentPlaylist) ? player.currentPlaylist : []);
        const keyOf = (song) => String((song && (song.id ?? song.mixSongId ?? song.audioId ?? song.fileId)) || '');
        const song = songs.find((item) => keyOf(item) === targetId);
        if (!song) return;
        if (targetId === String(player.currentTrackId || '')) {
          swallow(player.togglePlay(), '播放 / 暂停');
          return;
        }
        if (playlist.setActiveQueue && queueId) playlist.setActiveQueue(queueId);
        swallow(player.playTrack(targetId, songs, queueId ? { sourceQueueId: queueId } : {}), '切歌');
      } catch (error) {
        console.warn('[concept-version-style] 右侧栏弹窗切歌异常：', error);
      }
      return;
    }
  };

  const openHostEffectPanel = () => {
    const buttons = Array.from(document.querySelectorAll('button[aria-label="音效与均衡器"]'));
    const hostButton = buttons.find((button) => !button.closest('.prism-right-sidebar'));
    if (hostButton) hostButton.click();
  };

  const handlePopupEffectIntent = async () => {
    try {
      if (!ctx.storage || typeof ctx.storage.get !== 'function') return;
      const intent = await ctx.storage.get(SIDEBAR_INTENT_KEY);
      if (intent && typeof intent === 'object') {
        if (typeof ctx.storage.delete === 'function') {
          await ctx.storage.delete(SIDEBAR_INTENT_KEY).catch(() => {});
        }
        const age = Date.now() - Number(intent.at || 0);
        if (intent.type === 'open-effect' && Number.isFinite(age) && age >= 0 && age < 15000) {
          window.setTimeout(openHostEffectPanel, 380);
        }
      }
    } catch (error) {}
  };

  const exitPopupMode = () => {
    if (!popupModeActive) return;
    popupModeActive = false;
    detached.value = false;
    hidePopupWindow({ animate: true });
    void handlePopupEffectIntent();
  };

  const onMainFocus = () => {
    if (popupModeActive) exitPopupMode();
  };

  const checkPopupVisibility = () => {
    if (!popupModeActive) return;
    if (document.hasFocus() && Date.now() - popupEnteredAt > 1200) {
      exitPopupMode();
    }
  };

  const enterPopupMode = () => {
    if (popupModeActive || enteringPopup) return;
    enteringPopup = true;
    popupModeActive = true;
    popupEnteredAt = Date.now();
    detached.value = true;

    // 主窗口此时仍是焦点窗口，窗口切换才会真正执行“隐藏”而不是“显示”。
    try {
      window.electron.ipcRenderer.send('window-toggle', null);
    } catch (error) {}

    try {
      if (ctx.storage && typeof ctx.storage.delete === 'function') {
        const clearIntent = ctx.storage.delete(SIDEBAR_INTENT_KEY);
        if (clearIntent && typeof clearIntent.catch === 'function') clearIntent.catch(() => {});
        const clearReveal = ctx.storage.delete(SIDEBAR_REVEAL_KEY);
        if (clearReveal && typeof clearReveal.catch === 'function') clearReveal.catch(() => {});
      }
    } catch (error) {}

    Promise.resolve(showPopupWindow())
      .then(async () => {
        await new Promise((resolve) => window.setTimeout(resolve, 260));
        if (!popupModeActive || document.hasFocus()) {
          popupModeActive = false;
          detached.value = false;
          hidePopupWindow({ animate: true });
          return;
        }
        writePopupDisplay('show');
        postPopupMode();
      })
      .catch((error) => {
        popupModeActive = false;
        detached.value = false;
        console.warn('[concept-version-style] 打开悬浮右侧栏失败：', error);
        hidePopupWindow();
        try {
          window.electron.plugins.host.showOnTop('main');
        } catch (error2) {}
      })
      .finally(() => {
        enteringPopup = false;
      });
  };

  const sidebarController = {
    detached,
    toggleDetached: () => {
      if (popupModeActive) {
        try {
          window.electron.plugins.host.showOnTop('main');
        } catch (error) {}
        return;
      }
      enterPopupMode();
    },
  };

  try {
    if (typeof BroadcastChannel === 'function') {
      sidebarBridge = new BroadcastChannel(SIDEBAR_CHANNEL_NAME);
      sidebarBridge.addEventListener('message', handlePopupBridgeMessage);
    }
  } catch (error) {
    console.warn('[concept-version-style] 无法建立右侧栏弹窗同步通道：', error);
    sidebarBridge = null;
  }

  if (ctx.vue && typeof ctx.vue.watch === 'function' && ctx.stores && ctx.stores.player) {
    try {
      stopPopupStateWatch = ctx.vue.watch(
        () => {
          const player = ctx.stores && ctx.stores.player;
          if (!player) return '';
          const raw = player.audioEffect;
          const effectValue = typeof raw === 'string'
            ? raw
            : (raw && (raw.current || raw.effect || raw.name)) || 'none';
          return String(player.playMode || 'list') + '|' + (effectValue && effectValue !== 'none' ? '1' : '0');
        },
        writePopupState,
        { immediate: true },
      );
    } catch (error) {
      console.warn('[concept-version-style] 无法监听右侧栏弹窗状态：', error);
      stopPopupStateWatch = null;
    }
  }

  window.addEventListener('focus', onMainFocus);
  popupVisibilityTimer = window.setInterval(checkPopupVisibility, 1000);

  const paint = () => {
    if (barEl) {
      barEl.classList.toggle('is-closed', !open);
      barEl.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    if (toggleEl) {
      toggleEl.classList.toggle('is-active', open);
      toggleEl.setAttribute('aria-pressed', open ? 'true' : 'false');
      const label = open ? '隐藏右侧栏' : '显示右侧栏';
      toggleEl.setAttribute('aria-label', label);
      toggleEl.setAttribute('title', label);
      const state = open ? 'open' : 'closed';
      if (toggleEl.dataset.state !== state) {
        toggleEl.dataset.state = state;
        toggleEl.innerHTML = open ? ICON_OPEN : ICON_CLOSED;
      }
    }
  };

  const setOpen = (next) => {
    open = Boolean(next);
    try {
      window.localStorage.setItem(RIGHT_SIDEBAR_STORAGE_KEY, open ? '1' : '0');
    } catch (error) {}
    paint();
  };

  const ensure = () => {
    const layout = document.querySelector('.main-layout');
    if (!layout) return;
    let bar = layout.querySelector(':scope > .prism-right-sidebar');
    if (!bar) {
      bar = document.createElement('aside');
      bar.className = 'prism-right-sidebar';
      bar.setAttribute('aria-label', '右侧栏');
      const panel = createElement('prism-right-sidebar-panel');
      const tint = createElement('prism-right-sidebar-tint');
      tint.setAttribute('aria-hidden', 'true');
      const body = createElement('prism-right-sidebar-body');
      panel.append(tint, body);
      bar.append(panel);
      layout.appendChild(bar);
    }
    barEl = bar;
    const workspace = layout.querySelector(':scope > .main-workspace');
    if (workspace && workspace.nextElementSibling !== bar) workspace.after(bar);

    const body = bar.querySelector('.prism-right-sidebar-body');
    if (body && body !== appBody) {
      if (app) {
        try { app.unmount(); } catch (error) {}
        app = null;
      }
      appBody = body;
      if (ctx && ctx.vue && typeof ctx.vue.createApp === 'function') {
        try {
          app = ctx.vue.createApp(createRightSidebar(ctx, sidebarController));
          app.mount(body);
        } catch (error) {
          app = null;
          appBody = null;
          body.textContent = '';
          console.warn('[concept-version-style] 右侧栏内容挂载失败：', error);
        }
      }
    }

    // 底栏右侧的开关，放在「更多」之后；宿主重渲染后会补回来。
    const actions = document.querySelector('.player-actions');
    let toggle = actions
      ? actions.querySelector(':scope > .prism-rs-toggle-anchor > .prism-rs-toggle')
      : null;
    if (actions && !toggle) {
      const anchor = document.createElement('div');
      anchor.className = 'prism-rs-toggle-anchor';
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'prism-rs-toggle playback-action relative';
      toggle.addEventListener('click', () => setOpen(!open));
      anchor.appendChild(toggle);
      actions.appendChild(anchor);
    }
    toggleEl = toggle;
    paint();
  };

  const stop = createDomSync([ensure]);
  return () => {
    stop();
    barEl = null;
    toggleEl = null;
    if (popupVisibilityTimer) {
      window.clearInterval(popupVisibilityTimer);
      popupVisibilityTimer = 0;
    }
    clearPopupHideFallback();
    window.removeEventListener('focus', onMainFocus);
    if (typeof stopPopupStateWatch === 'function') {
      try { stopPopupStateWatch(); } catch (error) {}
      stopPopupStateWatch = null;
    }
    if (sidebarBridge) {
      try {
        sidebarBridge.removeEventListener('message', handlePopupBridgeMessage);
        sidebarBridge.close();
      } catch (error) {}
      sidebarBridge = null;
    }
    if (popupModeActive) {
      popupModeActive = false;
      detached.value = false;
      try {
        window.electron.plugins.host.showOnTop('main');
      } catch (error) {}
    }
    hidePopupWindow();
    if (app) {
      try { app.unmount(); } catch (error) {}
      app = null;
    }
    appBody = null;
    document.querySelectorAll('.prism-right-sidebar').forEach((node) => node.remove());
    document.querySelectorAll('.prism-rs-toggle-anchor').forEach((node) => node.remove());
  };
}

// ── 效果：播放条跟随封面的混色底 ─────────────────────────────────────────
// ── 效果：播放条的两个专辑色光点 ─────────────────────────────────────────
// 播放条是深灰不透明底，上面点两个模糊色点；颜色从当前封面里取：
// 把封面缩到 24×24，用一次 2-means 分出两组主色，分别写进 --pz-dot-a/b。
// 封面 CDN 带 Access-Control-Allow-Origin: *，所以 canvas 取色不会被污染；
// 万一加载失败（离线 / 非同源封面），退回默认的青紫两点。

function effectPlayerBackdrop() {
  const FALLBACK = ['rgb(47 143 176)', 'rgb(74 63 143)'];
  let lastSrc = '';
  let lastBar = null;
  let colors = null;
  let frame = 0;
  let token = 0;

  const paint = (bar, list) => {
    if (!bar || !list) return;
    bar.style.setProperty('--pz-dot-a', list[0]);
    bar.style.setProperty('--pz-dot-b', list[1]);
  };

  // 提一点饱和度、抬一点亮度，让暗部封面也能在深灰底上透出颜色
  const toCss = (c) => {
    const avg = (c[0] + c[1] + c[2]) / 3;
    const out = c.map((v) => {
      const boosted = avg + (v - avg) * 1.35;
      return Math.max(0, Math.min(255, Math.round(boosted * 0.9 + 28)));
    });
    return `rgb(${out[0]} ${out[1]} ${out[2]})`;
  };

  const extract = (image) => {
    const size = 24;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(image, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const points = [];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue;
      points.push([data[i], data[i + 1], data[i + 2]]);
    }
    if (points.length < 8) return null;

    const dist2 = (a, b) =>
      (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    let c1 = points[0].slice();
    let c2 = points
      .reduce((best, p) => (dist2(p, c1) > dist2(best, c1) ? p : best), points[0])
      .slice();

    for (let step = 0; step < 6; step += 1) {
      const s1 = [0, 0, 0];
      const s2 = [0, 0, 0];
      let n1 = 0;
      let n2 = 0;
      for (const p of points) {
        if (dist2(p, c1) <= dist2(p, c2)) {
          s1[0] += p[0];
          s1[1] += p[1];
          s1[2] += p[2];
          n1 += 1;
        } else {
          s2[0] += p[0];
          s2[1] += p[1];
          s2[2] += p[2];
          n2 += 1;
        }
      }
      if (!n1 || !n2) break;
      c1 = [s1[0] / n1, s1[1] / n1, s1[2] / n1];
      c2 = [s2[0] / n2, s2[1] / n2, s2[2] / n2];
    }

    return [toCss(c1), toCss(c2)];
  };

  const sample = (src, bar, myToken) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (myToken !== token) return;
      let result = null;
      try {
        result = extract(image);
      } catch {
        result = null;
      }
      colors = result || FALLBACK;
      paint(bar, colors);
    };
    image.onerror = () => {
      if (myToken !== token) return;
      colors = FALLBACK;
      paint(bar, colors);
    };
    image.src = src;
  };

  const apply = () => {
    frame = 0;
    const bar = document.querySelector('.player-bar-container');
    const img = document.querySelector('.player-bar [data-player-cover] img');
    if (!bar || !img) return;

    if (bar !== lastBar) {
      lastBar = bar;
      if (colors) paint(bar, colors);
    }

    const src = img.currentSrc || img.src || '';
    if (!src || src === lastSrc) return;
    lastSrc = src;
    token += 1;
    sample(src, bar, token);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(apply);
  };

  apply();
  const observer = new MutationObserver(schedule);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src'],
  });

  return () => {
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
    token += 1;
    const bar = document.querySelector('.player-bar-container');
    bar?.style.removeProperty('--pz-dot-a');
    bar?.style.removeProperty('--pz-dot-b');
  };
}

// ── 效果：Tab 的滑动玻璃胶囊 ────────────────────────────────────────────
// 激活 Tab 自己不再铺背景，改由一个绝对定位的胶囊在后面滑动；
// 胶囊只做 1px 白边 + 半透明填充，不加阴影。

function effectTabPill() {
  let frame = 0;
  const lists = '.miuix-tabs-list, .favorites-tab-list, .miuix-tab';

  const sync = () => {
    frame = 0;
    for (const list of document.querySelectorAll(lists)) {
      const active = list.querySelector('.tab-trigger[data-state="active"]');
      const pill = list.querySelector(':scope > .prism-tab-pill');

      if (!active || active.parentElement !== list) {
        pill?.remove();
        continue;
      }

      let el = pill;
      if (!el) {
        el = document.createElement('div');
        el.className = 'prism-tab-pill';
        list.appendChild(el);
      }

      const left = `${active.offsetLeft}px`;
      const top = `${active.offsetTop}px`;
      const width = `${active.offsetWidth}px`;
      const height = `${active.offsetHeight}px`;

      if (!el.dataset.ready) {
        el.style.transition = 'none';
        el.style.left = left;
        el.style.top = top;
        el.style.width = width;
        el.style.height = height;
        requestAnimationFrame(() => {
          el.style.transition = '';
          el.dataset.ready = '1';
        });
      } else {
        el.style.left = left;
        el.style.top = top;
        el.style.width = width;
        el.style.height = height;
      }
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(sync);
  };

  const observer = new MutationObserver(schedule);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-state', 'aria-selected'],
  });
  window.addEventListener('resize', schedule);

  schedule();
  // CSS 生效后标签尺寸会变，补两次测量，保证高光条对齐
  const settleTimers = [
    window.setTimeout(schedule, 400),
    window.setTimeout(schedule, 1200),
  ];

  return () => {
    observer.disconnect();
    window.removeEventListener('resize', schedule);
    settleTimers.forEach((timer) => window.clearTimeout(timer));
    if (frame) cancelAnimationFrame(frame);
    document.querySelectorAll('.prism-tab-pill').forEach((el) => el.remove());
  };
}

// ── 效果：私人 FM 的「红心 Radio」玻璃卡 ────────────────────────────────
// 后面的唱片是独立图层，backdrop-filter 在它身上不生效，所以改成：
// 把唱片封面复制一份放进卡片的 ::before 里做模糊，再用 ::after 叠蓝色渐变。

function effectRadioCard() {
  let frame = 0;

  const apply = () => {
    frame = 0;
    const card = document.querySelector('.radio-card');
    const disc = document.querySelector('.radio-current-disc');
    const img = disc?.querySelector('img');
    if (!card || !disc || !img) return;

    const src = img.currentSrc || img.src || '';
    if (!src) return;

    const cr = card.getBoundingClientRect();
    const dr = disc.getBoundingClientRect();
    if (!cr.width || !dr.width) return;

    // 铺满整张卡的低透明度磨砂层，避免只有唱片那一块糊
    if (!card.querySelector(':scope > .prism-radio-frost')) {
      const frost = document.createElement('div');
      frost.className = 'prism-radio-frost';
      card.prepend(frost);
      card.dataset.pzRadioKey = '';
    }

    const key = `${src}|${Math.round(dr.left - cr.left)}|${Math.round(dr.top - cr.top)}|${Math.round(dr.width)}`;
    if (card.dataset.pzRadioKey === key) return;
    card.dataset.pzRadioKey = key;

    const safe = src.replace(/\\/g, '\\\\').replace(/"/g, '%22');
    card.style.setProperty('--pz-radio-cover', `url("${safe}")`);
    card.style.setProperty('--pz-radio-x', `${dr.left - cr.left}px`);
    card.style.setProperty('--pz-radio-y', `${dr.top - cr.top}px`);
    card.style.setProperty('--pz-radio-size', `${dr.width}px`);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(apply);
  };

  apply();
  const observer = new MutationObserver(schedule);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src'],
  });
  window.addEventListener('resize', schedule);

  return () => {
    observer.disconnect();
    window.removeEventListener('resize', schedule);
    if (frame) cancelAnimationFrame(frame);
    const card = document.querySelector('.radio-card');
    card?.style.removeProperty('--pz-radio-cover');
    card?.style.removeProperty('--pz-radio-x');
    card?.style.removeProperty('--pz-radio-y');
    card?.style.removeProperty('--pz-radio-size');
    if (card) delete card.dataset.pzRadioKey;
  };
}

// ── 效果：播放时封面旋转 ─────────────────────────────────────────────────
// 旋转本身由 CSS 动画完成（.prism-cover-spin + .prism-cover-playing）。
// 这里只判断“是否在播放”：优先看 <audio> 的 paused，其次看播放键的 aria-label。

function effectCoverSpin() {
  let audio = null;
  let frame = 0;

  const apply = () => {
    frame = 0;
    const btn = document.querySelector('.player-bar .player-toggle');
    const label = btn?.getAttribute('aria-label') || '';
    const el = document.querySelector('audio');
    const playing = el ? !el.paused && !el.ended : /暂停/.test(label);
    document.documentElement.classList.toggle('prism-cover-playing', playing);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(apply);
  };

  const bindAudio = () => {
    const el = document.querySelector('audio');
    if (el === audio) return;
    if (audio) {
      audio.removeEventListener('play', schedule);
      audio.removeEventListener('pause', schedule);
      audio.removeEventListener('ended', schedule);
      audio.removeEventListener('playing', schedule);
    }
    audio = el;
    if (audio) {
      audio.addEventListener('play', schedule);
      audio.addEventListener('pause', schedule);
      audio.addEventListener('ended', schedule);
      audio.addEventListener('playing', schedule);
    }
  };

  apply();
  const observer = new MutationObserver(() => {
    bindAudio();
    schedule();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-label'],
  });
  bindAudio();

  return () => {
    observer.disconnect();
    if (audio) {
      audio.removeEventListener('play', schedule);
      audio.removeEventListener('pause', schedule);
      audio.removeEventListener('ended', schedule);
      audio.removeEventListener('playing', schedule);
    }
    if (frame) cancelAnimationFrame(frame);
    document.documentElement.classList.remove('prism-cover-playing');
  };
}

// ── 效果：Hi-Res 音质标换色 ───────────────────────────────────────────────
// 宿主的音质标颜色来自行内 --badge-tone，CSS 又选不到「Hi-Res」这段文本，
// 所以这里只给对应标签挂一个类，真正的颜色仍写在 style.css 里。

function effectQualityTags() {
  return createDomSync([
    () => {
      document.querySelectorAll('.song-tag').forEach((tag) => {
        const isHires = (tag.textContent || '').trim() === 'Hi-Res';
        if (tag.classList.contains('prism-tag-hires') !== isHires) {
          tag.classList.toggle('prism-tag-hires', isHires);
        }
      });
    },
  ]);
}

// ── 插件设置页（预览 + 说明）──────────────────────────────────────────────

function defineSettingsPage(ctx) {
  const { defineComponent, h } = ctx.vue;

  const PANEL_CSS = `
.echo-prism-settings { display: grid; gap: 16px; }
.echo-prism-hero {
  position: relative;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--text-main, #fff) 12%, transparent);
  border-radius: 20px;
  padding: 18px;
  background:
    radial-gradient(120% 140% at 8% 0%, rgba(58, 160, 190, 0.5), transparent 60%),
    radial-gradient(100% 120% at 92% 6%, rgba(96, 80, 190, 0.45), transparent 58%),
    linear-gradient(165deg, #0a2a34, #05161d 55%, #040e13);
  color: #f2f7fa;
}
.echo-prism-hero::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(255,255,255,0.16), transparent 38%);
  opacity: 0.5;
}
.echo-prism-hero h2 {
  position: relative;
  margin: 0 0 6px;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #fff;
}
.echo-prism-hero p {
  position: relative;
  margin: 0;
  max-width: 46em;
  font-size: 12px;
  line-height: 1.7;
  color: rgba(235, 246, 250, 0.66);
}
.echo-prism-pill {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  margin-top: 16px;
  padding: 9px 16px 9px 9px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  backdrop-filter: blur(18px) saturate(160%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 12px 30px rgba(0, 0, 0, 0.3);
}
.echo-prism-pill-cover {
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 28%, #ffe2a8, transparent 55%),
    linear-gradient(150deg, #e8a15c, #8c4f3a 55%, #3a2230);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.3);
}
.echo-prism-pill-copy { display: grid; gap: 2px; min-width: 0; }
.echo-prism-pill-copy strong {
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.echo-prism-pill-copy span {
  font-size: 11px;
  color: rgba(235, 246, 250, 0.6);
}
.echo-prism-pill-play {
  width: 38px;
  height: 38px;
  margin-left: auto;
  flex: 0 0 38px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(160deg, #63b6ff, #1a72e8);
  box-shadow: 0 8px 20px rgba(45, 140, 255, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.5);
}
.echo-prism-pill-play::before {
  content: '';
  margin-left: 2px;
  border-style: solid;
  border-width: 6px 0 6px 10px;
  border-color: transparent transparent transparent #fff;
}
.echo-prism-swatches { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.echo-prism-swatch {
  height: 54px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
}
.echo-prism-note {
  border: 1px solid color-mix(in srgb, var(--text-main, #fff) 10%, transparent);
  border-radius: 16px;
  padding: 14px 16px;
  background: color-mix(in srgb, var(--text-main, #fff) 4%, transparent);
}
.echo-prism-note h3 { margin: 0 0 6px; font-size: 13px; font-weight: 700; }
.echo-prism-note p { margin: 0; font-size: 12px; line-height: 1.7; opacity: 0.66; }
`;

  settingsStyleDispose?.();
  settingsStyleDispose = ctx.css.inject(PANEL_CSS, { id: 'echo-prism-settings' });

  const Panel = defineComponent({
    name: 'EchoPrismSettings',
    setup() {
      return () =>
        h('div', { class: 'echo-prism-settings' }, [
          h('section', { class: 'echo-prism-hero' }, [
            h('h2', 'Echo Prism · 液态玻璃'),
            h(
              'p',
              '深色氛围底、扁平无阴影面板与漂浮播放条。侧栏用一条竖线分隔，界面不带阴影和磨砂。',
            ),
            h('div', { class: 'echo-prism-pill' }, [
              h('div', { class: 'echo-prism-pill-cover' }),
              h('div', { class: 'echo-prism-pill-copy' }, [
                h('strong', '正在播放的歌曲'),
                h('span', '歌手 · 磨砂玻璃播放条'),
              ]),
              h('div', { class: 'echo-prism-pill-play' }),
            ]),
          ]),
          h('div', { class: 'echo-prism-swatches' }, [
            h('div', {
              class: 'echo-prism-swatch',
              style:
                'background: radial-gradient(120% 120% at 10% 0%, #2a8ea6, transparent 60%), linear-gradient(160deg, #0a2a34, #041018)',
            }),
            h('div', {
              class: 'echo-prism-swatch',
              style:
                'background: radial-gradient(120% 120% at 10% 0%, #7e4adc, transparent 60%), radial-gradient(90% 90% at 90% 0%, #1e96be, transparent 55%), linear-gradient(160deg, #14102e, #080a18)',
            }),
            h('div', {
              class: 'echo-prism-swatch',
              style:
                'background: radial-gradient(120% 120% at 10% 0%, #be6e3c, transparent 60%), radial-gradient(90% 90% at 90% 0%, #8c325a, transparent 55%), linear-gradient(160deg, #1a1116, #0d0a0f)',
            }),
            h('div', {
              class: 'echo-prism-swatch',
              style:
                'background: radial-gradient(120% 120% at 10% 0%, #5abedc, transparent 60%), linear-gradient(160deg, #0e2430, #061018)',
            }),
          ]),
          h('section', { class: 'echo-prism-note' }, [
            h('h3', '在哪里调整'),
            h(
              'p',
              '打开「主题中心 → 当前主题」，可以切换配色情绪、播放条磨砂、圆形封面与通透度；这些选项会随主题保存，和参考图一样默认是深海青蓝。',
            ),
          ]),
        ]);
    },
  });

}

// ── 工具 ──────────────────────────────────────────────────────────────────

function isMiniWindow() {
  return typeof location !== 'undefined' && location.hash.includes('mini-player');
}

function createElement(className) {
  const el = document.createElement('div');
  el.className = className;
  return el;
}

/**
 * 统一的 DOM 同步器：一个 MutationObserver + rAF 节流，驱动若干幂等 mount 函数。
 * 与 miuix 插件同一套写法，避免每个效果各开一个 observer。
 */
function createDomSync(mounts) {
  let frame = 0;
  const run = () => {
    frame = 0;
    for (const mount of mounts) mount();
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(run);
  };

  run();
  const observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true });

  return () => {
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
}

// ── 效果：刷歌页（discover-flow）专辑大图底 + 专辑色 + 隐藏播放条 ────────
function effectSwipePage() {
  const root = document.documentElement;
  let lastSrc = '';
  let frame = 0;
  let observer = null;

  const isSwipe = () => location.hash.includes('/main/discover-flow');

  const toCss = (c) => {
    const avg = (c[0] + c[1] + c[2]) / 3;
    const out = c.map((v) => {
      const boosted = avg + (v - avg) * 1.35;
      return Math.max(0, Math.min(255, Math.round(boosted * 0.9 + 28)));
    });
    return out.join(' ');
  };

  const extract = (image) => {
    const size = 24;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    try {
      ctx.drawImage(image, 0, 0, size, size);
    } catch {
      return null;
    }
    let data;
    try {
      data = ctx.getImageData(0, 0, size, size).data;
    } catch {
      return null;
    }
    const points = [];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue;
      points.push([data[i], data[i + 1], data[i + 2]]);
    }
    if (points.length < 8) return null;
    const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    points.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
    const seeds = [points[Math.floor(points.length * 0.2)], points[Math.floor(points.length * 0.8)]];
    let groups = seeds;
    for (let iter = 0; iter < 4; iter++) {
      const sums = seeds.map(() => [0, 0, 0, 0]);
      for (const p of points) {
        const idx = dist2(p, groups[0]) <= dist2(p, groups[1]) ? 0 : 1;
        sums[idx][0] += p[0];
        sums[idx][1] += p[1];
        sums[idx][2] += p[2];
        sums[idx][3] += 1;
      }
      groups = sums.map((sum, idx) =>
        sum[3] > 0 ? [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]] : groups[idx],
      );
    }
    return [toCss(groups[0]), toCss(groups[1])];
  };

  const coverImage = () => {
    const imgs = [...document.querySelectorAll('.main-content img, .skin-main-panel img, .discover-flow img')];
    let best = null;
    let area = 0;
    for (const img of imgs) {
      const rect = img.getBoundingClientRect();
      const a = rect.width * rect.height;
      if (a > area) {
        area = a;
        best = img;
      }
    }
    return area > 40000 ? best : null;
  };

  const apply = () => {
    frame = 0;
    const active = isSwipe();
    root.classList.toggle('prism-swipe-page', active);
    if (!active) return;

    const img = coverImage();
    if (!img) return;
    const src = img.currentSrc || img.src || '';
    if (!src) return;
    if (src !== lastSrc) {
      lastSrc = src;
      root.style.setProperty('--pz-swipe-cover', `url("${src}")`);
      const colors = extract(img);
      if (colors) {
        root.style.setProperty('--pz-swipe-a', colors[0]);
        root.style.setProperty('--pz-swipe-b', colors[1]);
      }
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(apply);
  };

  window.addEventListener('hashchange', schedule);
  observer = new MutationObserver(schedule);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src'],
  });
  schedule();

  return () => {
    window.removeEventListener('hashchange', schedule);
    observer?.disconnect();
    observer = null;
    if (frame) cancelAnimationFrame(frame);
    root.classList.remove('prism-swipe-page');
    root.style.removeProperty('--pz-swipe-cover');
    root.style.removeProperty('--pz-swipe-a');
    root.style.removeProperty('--pz-swipe-b');
  };
}

// ── 效果：刷歌页滚动歌词（复用宿主歌词 store 与默认 old-xiami 格式） ──
function effectSwipeLyrics() {
  const HOST_ID = 'prism-swipe-lyrics';
  let panel = null;
  let scroller = null;
  let list = null;
  let raf = 0;
  let lastKey = '';
  let lastIndex = -1;
  let lastColor = '';

  const isSwipe = () => location.hash.includes('/main/discover-flow');

  const stores = () => {
    const app = document.querySelector('#app')?.__vue_app__;
    const pinia = app?.config?.globalProperties?.$pinia;
    return {
      lyric: pinia?._s?.get('lyric') || null,
      player: pinia?._s?.get('player') || null,
      appearance: pinia?._s?.get('appearance') || null,
    };
  };

  const color = () => {
    const { appearance } = stores();
    return appearance?.coverColor || appearance?.resolvedColors?.accent || '#ffffff';
  };

  const luminanceOf = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

  const overallBrightness = (hex) => {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    if (!m) return 0.5;
    return luminanceOf(parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255);
  };

  const bottomBrightness = () => {
    const img = document.querySelector('.discover-reel-backdrop .cover-img') || document.querySelector('.main-content img.cover-img');
    if (!img || !img.naturalWidth) return null;
    const w = 32;
    const h = 12;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    try {
      const sx = 0;
      const sy = img.naturalHeight * 0.62;
      const sw = img.naturalWidth;
      const sh = img.naturalHeight * 0.38;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    } catch {
      return null;
    }
    let data;
    try {
      data = ctx.getImageData(0, 0, w, h).data;
    } catch {
      return null;
    }
    let sum = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 180) continue;
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
      count++;
    }
    return count ? sum / count : null;
  };

  const ensurePanel = () => {
    const info =
      document.querySelector('.discover-reel-page') ||
      document.querySelector('.discover-reel-info');
    if (!info) return null;
    if (!panel || !panel.isConnected) {
      panel = document.createElement('div');
      panel.id = HOST_ID;
      panel.className = 'prism-swipe-lyrics';
      panel.setAttribute('aria-hidden', 'true');
      scroller = document.createElement('div');
      scroller.className = 'prism-swipe-lyrics-scroll';
      list = document.createElement('div');
      list.className = 'prism-swipe-lyrics-list';
      scroller.appendChild(list);
      panel.appendChild(scroller);
      info.appendChild(panel);
      // 宿主切歌时会重渲染 info 并移除面板；重建后必须重置缓存，否则不会重新填充歌词
      lastKey = '';
      lastIndex = -1;
      lastColor = '';
    }
    return panel;
  };

  const build = (lines, index, accent) => {
    if (!panel || !list) return;
    const key = `${lines.length}:${lines[0]?.text || ''}:${lines[lines.length - 1]?.text || ''}`;
    if (key !== lastKey) {
      lastKey = key;
      list.innerHTML = '';
      const frag = document.createDocumentFragment();
      for (let i = 0; i < lines.length; i++) {
        const row = document.createElement('div');
        row.className = 'prism-swipe-lyrics-row';
        row.dataset.index = String(i);
        const line = document.createElement('div');
        line.className = 'prism-swipe-lyrics-line';
        const content = document.createElement('div');
        content.className = 'prism-swipe-lyrics-content';
        content.textContent = lines[i]?.text || '';
        line.appendChild(content);
        row.appendChild(line);
        frag.appendChild(row);
      }
      list.appendChild(frag);
    }
    if (accent !== lastColor) {
      lastColor = accent;
      panel.style.setProperty('--prism-lyric-accent', accent);
    }
    if (index !== lastIndex) {
      lastIndex = index;
      const rows = list.children;
      for (let i = 0; i < rows.length; i++) {
        rows[i].dataset.current = i === index ? 'true' : 'false';
      }
      const row = rows[index];
      if (row && scroller) {
        const target = row.offsetTop - scroller.clientHeight / 2 + row.offsetHeight / 2;
        scroller.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
      }
    }
  };

  const syncTitle = () => {
    const title = document.querySelector('.discover-reel-info h2');
    if (!title) return;
    let inner = title.querySelector(':scope > .prism-swipe-title-inner');
    const directText = [...title.childNodes].some((n) => n.nodeType === 3 && (n.textContent || '').trim());
    if (!inner || directText) {
      const text = (title.textContent || '').trim();
      title.textContent = '';
      inner = document.createElement('span');
      inner.className = 'prism-swipe-title-inner';
      inner.textContent = text;
      title.appendChild(inner);
    }
    const overflow = Math.max(0, inner.scrollWidth - title.clientWidth);
    if (overflow > 4) {
      title.dataset.marquee = 'true';
      title.style.setProperty('--prism-title-shift', `${-overflow}px`);
      title.style.setProperty('--prism-title-duration', `${Math.max(6, overflow / 36)}s`);
    } else {
      title.dataset.marquee = 'false';
      title.style.removeProperty('--prism-title-shift');
      title.style.removeProperty('--prism-title-duration');
    }
  };

  const sync = () => {
    const active = isSwipe();
    if (!active) {
      if (panel) panel.style.display = 'none';
      return;
    }
    try {
      const cover = color();
      const root = document.documentElement;
      root.style.setProperty('--prism-cover', cover);
      // 以文字所在区域（专辑底部 38%）的实际亮度判断，而不是整张封面
      const local = bottomBrightness();
      const bright = (local ?? 0.5) > 0.5;
      root.classList.toggle('prism-swipe-cover-bright', bright);
      root.classList.toggle('prism-swipe-cover-dark', !bright);
      const overallBright = overallBrightness(cover) > 0.5;
      root.classList.toggle('prism-swipe-cover-overall-bright', overallBright);
      root.classList.toggle('prism-swipe-cover-overall-dark', !overallBright);
    } catch {}
    const { lyric } = stores();
    const lines = (lyric?.displayLines || lyric?.lines || []).filter((l) => (l?.text || '').trim());
    if (!lines.length) {
      if (panel) panel.style.display = 'none';
      return;
    }
    const p = ensurePanel();
    if (!p) return;
    p.style.display = 'block';
    syncTitle();
    build(lines, Math.max(0, Math.min(lines.length - 1, lyric?.currentIndex ?? 0)), color());
  };

  const loop = () => {
    try {
      sync();
    } catch {}
    raf = requestAnimationFrame(loop);
  };

  loop();

  return () => {
    cancelAnimationFrame(raf);
    panel?.remove();
    panel = null;
    scroller = null;
    list = null;
  };
}
