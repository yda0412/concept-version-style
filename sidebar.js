// ─────────────────────────────────────────────────────────────────────────────
// 右侧栏悬浮窗：主窗口隐藏后，作为一个独立的 230px 贴边窗口存在。
// 平时透明、鼠标穿透，只露出屏幕右边的一小条把手；鼠标移到右边时滑出，
// 离开后自动缩回。界面样式复用 style.css 里的 .pz-rs 规则。
// ─────────────────────────────────────────────────────────────────────────────

const PLUGIN_ID = 'concept-version-style';
const WINDOW_ID = 'sidebar';
const TRIGGER_WINDOW_ID = 'sidebar-trigger';
const CHANNEL_NAME = 'echo-plugin:concept-version-style:sidebar';
const INTENT_KEY = 'sidebar-popup-intent';
const REVEAL_KEY = 'sidebar-reveal-intent';
const STATE_KEY = 'sidebar-state';
const DISPLAY_KEY = 'sidebar-display-command';
const ROW_H = 42;
// 平移入场 / 离场时长；离场结束前只做一次动画，实际隐藏窗口会晚约 250ms。
const SLIDE_OUT_HIDE_DELAY = 250;
const MODE_ORDER = ['list', 'single', 'random'];
const MODE_LABELS = {
  list: '列表循环',
  single: '单曲循环',
  random: '随机播放',
  sequential: '顺序播放',
};

const ICONS = {
  prev: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 5v14L8 12zM4 5v14"></path>',
  next: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5v14l12-7zm16 0v14"></path>',
  playSolid: '<path fill="currentColor" stroke="none" d="M8.7 4.52a1.5 1.5 0 0 0-2.32 1.28v12.4a1.5 1.5 0 0 0 2.32 1.28l10.1-6.2a1.5 1.5 0 0 0 0-2.56z"></path>',
  pauseSolid: '<path fill="currentColor" stroke="none" d="M8.4 4.6a1.4 1.4 0 0 1 1.4 1.4v12a1.4 1.4 0 0 1-2.8 0V6a1.4 1.4 0 0 1 1.4-1.4m7.2 0A1.4 1.4 0 0 1 17 6v12a1.4 1.4 0 0 1-2.8 0V6a1.4 1.4 0 0 1 1.4-1.4"></path>',
  heart: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.5 12.572L12 20l-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"></path>',
  heartFill: '<path fill="currentColor" stroke="none" d="M19.5 12.572L12 20l-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"></path>',
  loop: '<path d="M18.2 12.2 V14.6 C18.2 16.8 16.4 18.6 14.2 18.6 H7.6 C5.4 18.6 3.6 16.8 3.6 14.6 V9.6 C3.6 7.4 5.4 5.6 7.6 5.6 H17.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path><path d="M17.2 5.6 L14.4 2.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>',
  single: '<path d="M18.2 12.2 V14.6 C18.2 16.8 16.4 18.6 14.2 18.6 H7.6 C5.4 18.6 3.6 16.8 3.6 14.6 V9.6 C3.6 7.4 5.4 5.6 7.6 5.6 H17.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path><path d="M17.2 5.6 L14.4 2.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path><path d="M10.1 10.8 L11.6 9.6 V14.6" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"></path>',
  shuffle: '<path d="M4 7.6 H6.4 C8.4 7.6 9.5 8.7 10.6 10.4 L13.4 13.6 C14.5 15.3 15.6 16.4 17.6 16.4 H19.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M19.4 16.4 L16.6 19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M4 16.4 H6.6 C8.3 16.4 9.2 15.3 9.9 14.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M14.1 9.8 C15.1 8.4 15.9 7.6 17.6 7.6 H19.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M19.4 7.6 L16.6 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path>',
  queue: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01"></path>',
  effect: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M5 8v8M9 5v14M13 9v6M17 6v12M21 10v4"></path>',
  restore: '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"></rect><path d="M15 4v16" stroke="currentColor" stroke-width="2"></path><path d="M12 12H7M9 9l-3 3 3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
};

const POPUP_CSS = `
html.prism-theme-active.sidebar-popup-window {
  --text-main: #f2f7fa;
  --text-secondary: rgba(242, 247, 250, 0.62);
}
html.prism-theme-active.sidebar-popup-window:not(.dark) {
  --text-main: #102331;
  --text-secondary: rgba(16, 54, 74, 0.62);
}
html.plugin-window.sidebar-popup-window,
html.plugin-window.sidebar-popup-window body,
html.plugin-window.sidebar-popup-window #app {
  background: transparent !important;
  overflow: hidden;
}
html.plugin-window.sidebar-popup-window body {
  margin: 0;
}
html.plugin-window.sidebar-popup-window *,
html.plugin-window.sidebar-popup-window *::before,
html.plugin-window.sidebar-popup-window *::after {
  box-sizing: border-box;
}
.pz-popup-root {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: transparent !important;
}
.pz-popup-shell {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  transform: translateX(0);
  border-left: 1px solid rgba(255, 255, 255, 0.16);
  background:
    radial-gradient(120% 70% at 100% 0%, rgba(61, 155, 255, 0.16), transparent 55%),
    linear-gradient(180deg, #111318 0%, #0a0b0e 58%, #08090b 100%);
  transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}
.pz-popup-shell.is-offscreen {
  transform: translateX(100%);
  transition-duration: 220ms;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
html.prism-theme-active:not(.dark) .pz-popup-shell {
  border-left-color: rgba(16, 54, 74, 0.12);
  background:
    radial-gradient(120% 70% at 100% 0%, rgba(61, 155, 255, 0.12), transparent 55%),
    linear-gradient(180deg, #f8fbff 0%, #eef5fc 58%, #e8f1fa 100%);
}
.pz-popup-panel {
  position: absolute;
  inset: 8px;
  z-index: 1;
  overflow: hidden;
}
.pz-popup-panel > .pz-rs {
  width: 100%;
  height: 100%;
}
`;

function ppFmt(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}

function injectStyle(ctx, css) {
  try {
    if (ctx && ctx.css && typeof ctx.css.inject === 'function') {
      return ctx.css.inject(css, { id: 'concept-sidebar-window-style' });
    }
  } catch (error) {
    console.warn('[concept-version-style] 侧栏弹窗样式注入失败：', error);
  }
  try {
    const style = document.createElement('style');
    style.id = 'concept-sidebar-window-style';
    style.textContent = css;
    document.head.appendChild(style);
    return () => style.remove();
  } catch (error) {
    return null;
  }
}

export function activateWindow(ctx) {
  const {
    computed,
    createApp,
    h,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref,
    watch,
  } = ctx.vue || {};

  if (!createApp || !h) {
    throw new Error('Vue runtime unavailable in sidebar window');
  }

  const docEl = document.documentElement;
  const systemDark = (() => {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (error) {
      return true;
    }
  })();

  docEl.classList.add('prism-theme-active', 'sidebar-popup-window');
  docEl.classList.toggle('dark', systemDark);

  const disposeStyle = injectStyle(ctx, POPUP_CSS);

  let channel = null;
  try {
    if (typeof BroadcastChannel === 'function') {
      channel = new BroadcastChannel(CHANNEL_NAME);
    }
  } catch (error) {
    console.warn('[concept-version-style] 侧栏弹窗无法建立同步通道：', error);
  }

  const nowApi = ctx.nowPlaying || (window.electron && window.electron.nowPlaying) || null;
  const miniApi = (window.electron && window.electron.miniPlayer) || null;

  const App = {
    name: 'PrismSidebarPopup',
    setup() {
      const snapshot = ref(null);
      const queueInfo = ref(null);
      const hovered = ref(false);
      const dragging = ref(false);
      const preview = ref(null);
      const nowTick = ref(Date.now());
      const mode = ref(null);
      const effectOn = ref(false);
      const hasBridge = ref(false);
      const shellOffscreen = ref(true);

      const listEl = ref(null);
      const trackEl = ref(null);
      const listHeight = ref(220);
      const scrollTop = ref(0);

      let hideTimer = 0;
      let autoHideTimer = 0;
      let hideAnimTimer = 0;
      let hideAnimCancelable = false;
      let closingPopup = false;
      let panelShown = false;
      let displayTimer = 0;
      let displayCommandBusy = false;
      let lastDisplayCommandId = '';
      let tickTimer = 0;
      let stateTimer = 0;
      let queueTimer = 0;
      let listObserver = null;
      let nowUnsubscribe = null;
      let channelHandler = null;
      let lastQueueId = '';
      let showToken = 0;

      const playback = computed(() => (snapshot.value && snapshot.value.playback) || {});
      const duration = computed(() => Math.max(0, Number(playback.value.duration) || 0));
      const playing = computed(() => Boolean(playback.value.isPlaying));
      const favorite = computed(() => Boolean(playback.value.isFavorite));
      const coverUrl = computed(() => String(playback.value.coverUrl || ''));

      const queueTracks = computed(() => {
        const tracks = queueInfo.value && Array.isArray(queueInfo.value.tracks)
          ? queueInfo.value.tracks
          : [];
        return tracks.map((track) => ({
          trackId: String((track && track.trackId) || ''),
          title: String((track && track.title) || '未知歌曲'),
          artist: String((track && track.artist) || '未知歌手'),
          coverUrl: String((track && track.coverUrl) || ''),
        }));
      });

      const total = computed(() => queueTracks.value.length);
      const trackId = computed(() => String(playback.value.trackId || ''));
      const currentIndex = computed(() => {
        if (!trackId.value) return -1;
        return queueTracks.value.findIndex((track) => track.trackId === trackId.value);
      });

      const title = computed(() => {
        const current = queueTracks.value[currentIndex.value];
        return String(playback.value.title || (current && current.title) || '未知歌曲');
      });
      const artist = computed(() => {
        const current = queueTracks.value[currentIndex.value];
        return String(playback.value.artist || (current && current.artist) || '未知歌手');
      });

      const rawTime = computed(() => {
        const item = playback.value || {};
        const clock = item.clock;
        if (clock && Number.isFinite(Number(clock.positionMs))) {
          let ms = Number(clock.positionMs) || 0;
          if (clock.isAdvancing && clock.isPlaying !== false) {
            const elapsed = Math.max(0, nowTick.value - Number(clock.sampledAt || nowTick.value));
            ms += elapsed * (Number(clock.playbackRate) || 1);
          }
          return Math.max(0, ms / 1000);
        }
        const base = Math.max(0, Number(item.currentTime) || 0);
        if (!item.isPlaying) return base;
        const elapsed = Math.max(0, nowTick.value - Number(item.updatedAt || nowTick.value));
        return base + (elapsed / 1000) * (Number(item.playbackRate) || 1);
      });

      const currentTime = computed(() => {
        const t = rawTime.value;
        const d = duration.value;
        if (d > 0) return Math.min(d, t);
        return Math.max(0, t);
      });
      const pct = computed(() => (duration.value > 0
        ? Math.min(100, Math.max(0, (currentTime.value / duration.value) * 100))
        : 0));
      const shownPct = computed(() => (preview.value === null ? pct.value : preview.value));
      const shownTime = computed(() => (
        preview.value === null
          ? currentTime.value
          : (preview.value / 100) * duration.value
      ));

      const modeLabel = computed(() => {
        if (!mode.value) return '切换播放模式';
        return MODE_LABELS[mode.value] || mode.value;
      });
      const modeIcon = computed(() => {
        if (mode.value === 'random') return 'shuffle';
        if (mode.value === 'single') return 'single';
        return 'loop';
      });

      const visibleStart = computed(() => Math.max(0, Math.floor(scrollTop.value / ROW_H) - 2));
      const visibleCount = computed(() => Math.max(1, Math.ceil(listHeight.value / ROW_H)) + 4);
      const visibleRows = computed(() => {
        const start = visibleStart.value;
        const end = Math.min(total.value, start + visibleCount.value);
        const rows = [];
        for (let i = start; i < end; i += 1) {
          rows.push({ track: queueTracks.value[i], index: i });
        }
        return rows;
      });

      const setDark = (isDark) => {
        if (typeof isDark === 'boolean') {
          docEl.classList.toggle('dark', isDark);
        }
      };

      const applySnapshot = (raw) => {
        if (!raw || typeof raw !== 'object') return;
        const current = snapshot.value || {};
        const next = { ...current, ...raw };
        if (raw.playback === undefined) next.playback = current.playback;
        if (raw.appearance === undefined) next.appearance = current.appearance;
        snapshot.value = next;
        if (raw.appearance && typeof raw.appearance.isDark === 'boolean') {
          setDark(raw.appearance.isDark);
        }
      };

      const refreshQueue = async () => {
        if (!miniApi || typeof miniApi.getSnapshot !== 'function') return;
        try {
          const snap = await miniApi.getSnapshot();
          if (snap && snap.queue !== undefined) {
            const nextQueue = snap.queue || null;
            queueInfo.value = nextQueue;
            const nextQueueId = String((nextQueue && nextQueue.queueId) || '');
            if (nextQueueId !== lastQueueId) {
              lastQueueId = nextQueueId;
              scrollTop.value = 0;
              nextTick(() => {
                measureList();
                revealCurrent(false);
              });
            }
          }
          if (snap && snap.appearance && typeof snap.appearance.isDark === 'boolean') {
            setDark(snap.appearance.isDark);
          }
        } catch (error) {
          console.warn('[concept-version-style] 读取侧栏播放队列失败：', error);
        }
      };

      const invokeNow = (command) => {
        try {
          if (nowApi && typeof nowApi.invokeCommand === 'function') {
            const result = nowApi.invokeCommand(command);
            if (result && typeof result.catch === 'function') {
              result.catch((error) => {
                console.warn('[concept-version-style] 侧栏弹窗播放命令失败：', error);
              });
            }
            return result;
          }
        } catch (error) {
          console.warn('[concept-version-style] 侧栏弹窗播放命令异常：', error);
        }
        return null;
      };

      const setIgnoreMouseEvents = (ignore) => {
        try {
          if (ctx.window && typeof ctx.window.setIgnoreMouseEvents === 'function') {
            const result = ctx.window.setIgnoreMouseEvents(ignore);
            if (result && typeof result.catch === 'function') {
              result.catch(() => {});
            }
            return;
          }
        } catch (error) {
          // ignore
        }
      };

      const clearHideTimer = () => {
        if (hideTimer) {
          window.clearTimeout(hideTimer);
          hideTimer = 0;
        }
      };
      const clearAutoHide = () => {
        if (autoHideTimer) {
          window.clearTimeout(autoHideTimer);
          autoHideTimer = 0;
        }
      };

      const consumeRevealIntent = async () => {
        try {
          if (!ctx.storage || typeof ctx.storage.get !== 'function') return false;
          const intent = await ctx.storage.get(REVEAL_KEY);
          if (!intent || typeof intent !== 'object') return false;
          if (typeof ctx.storage.delete === 'function') {
            await ctx.storage.delete(REVEAL_KEY).catch(() => {});
          }
          const age = Date.now() - Number(intent.at || 0);
          return Number.isFinite(age) && age >= 0 && age < 5000;
        } catch (error) {
          return false;
        }
      };

      const scheduleInitialHide = (token) => {
        clearAutoHide();
        autoHideTimer = window.setTimeout(() => {
          autoHideTimer = 0;
          if (token !== showToken) return;
          if (!hovered.value && !dragging.value) hidePanel();
        }, 4200);
      };

      const cancelPendingHideForHover = () => {
        if (!hideAnimTimer || !hideAnimCancelable) return;
        window.clearTimeout(hideAnimTimer);
        hideAnimTimer = 0;
        hideAnimCancelable = false;
        closingPopup = false;
        panelShown = true;
        if (document.visibilityState === 'visible') shellOffscreen.value = false;
      };

      const slideIn = (token) => {
        if (document.visibilityState !== 'visible') return;
        if (!shellOffscreen.value) return;
        const makeVisible = () => {
          if (token !== showToken || document.visibilityState !== 'visible' || closingPopup) return;
          shellOffscreen.value = false;
        };
        if (typeof window.requestAnimationFrame !== 'function') {
          window.setTimeout(makeVisible, 16);
          return;
        }
        // 两帧：先让隐藏后的窗口真正画出离屏状态，再触发平移入场。
        window.requestAnimationFrame(() => {
          if (token !== showToken || document.visibilityState !== 'visible' || closingPopup) return;
          window.requestAnimationFrame(makeVisible);
        });
      };

      const hideNativeWindow = () => {
        try {
          if (ctx.window && typeof ctx.window.hide === 'function') {
            const result = ctx.window.hide();
            if (result && typeof result.catch === 'function') result.catch(() => {});
          }
        } catch (error) {}
      };

      const showPanel = ({ initial = false } = {}) => {
        clearHideTimer();
        clearAutoHide();
        if (hideAnimTimer) {
          window.clearTimeout(hideAnimTimer);
          hideAnimTimer = 0;
        }
        hideAnimCancelable = false;
        closingPopup = false;
        showToken += 1;
        const token = showToken;
        hovered.value = false;
        panelShown = true;
        setIgnoreMouseEvents(false);
        slideIn(token);
        if (initial) {
          void consumeRevealIntent().then((fromTrigger) => {
            if (fromTrigger || token !== showToken) return;
            if (document.visibilityState !== 'visible') return;
            scheduleInitialHide(token);
          });
        }
      };

      const hidePanel = ({ animate = true, cancelable = true } = {}) => {
        clearHideTimer();
        clearAutoHide();
        if (!animate) {
          if (hideAnimTimer) {
            window.clearTimeout(hideAnimTimer);
            hideAnimTimer = 0;
          }
          hideAnimCancelable = false;
          closingPopup = false;
          panelShown = false;
          showToken += 1;
          hovered.value = false;
          shellOffscreen.value = true;
          hideNativeWindow();
          return;
        }
        if (closingPopup) {
          if (!cancelable) hideAnimCancelable = false;
          return;
        }
        if (document.visibilityState !== 'visible') {
          closingPopup = false;
          hideAnimCancelable = false;
          panelShown = false;
          showToken += 1;
          hovered.value = false;
          shellOffscreen.value = true;
          hideNativeWindow();
          return;
        }
        showToken += 1;
        closingPopup = true;
        panelShown = false;
        hideAnimCancelable = cancelable;
        hovered.value = false;
        shellOffscreen.value = true;
        hideAnimTimer = window.setTimeout(() => {
          hideAnimTimer = 0;
          if (cancelable && hideAnimCancelable && (hovered.value || dragging.value)) {
            hideAnimCancelable = false;
            closingPopup = false;
            panelShown = true;
            shellOffscreen.value = false;
            return;
          }
          hideAnimCancelable = false;
          closingPopup = false;
          hideNativeWindow();
        }, SLIDE_OUT_HIDE_DELAY);
      };

      const scheduleHide = (delay = 320) => {
        if (dragging.value) return;
        clearHideTimer();
        hideTimer = window.setTimeout(() => {
          hideTimer = 0;
          if (!hovered.value && !dragging.value) hidePanel();
        }, delay);
      };

      const checkDisplayCommand = () => {
        if (displayCommandBusy) return;
        if (!ctx.storage || typeof ctx.storage.get !== 'function') return;
        displayCommandBusy = true;
        Promise.resolve(ctx.storage.get(DISPLAY_KEY))
          .then((command) => {
            if (!command || typeof command !== 'object') return;
            const id = String(command.id || '');
            if (!id || id === lastDisplayCommandId) return;
            lastDisplayCommandId = id;
            const age = Date.now() - Number(command.at || 0);
            if (!Number.isFinite(age) || age < 0 || age > 10000) return;
            if (command.action === 'show') {
              showPanel({ initial: true });
              void refreshQueue();
            } else if (command.action === 'hide') {
              hidePanel({ animate: true, cancelable: false });
            }
          })
          .catch(() => {})
          .finally(() => {
            displayCommandBusy = false;
          });
      };

      const requestState = () => {
        if (!channel || document.visibilityState !== 'visible') return;
        try {
          channel.postMessage({ from: 'sidebar-window', type: 'request-state' });
        } catch (error) {
          // ignore
        }
      };

      const refreshStoredState = async () => {
        try {
          if (!ctx.storage || typeof ctx.storage.get !== 'function') return;
          const state = await ctx.storage.get(STATE_KEY);
          if (!state || typeof state !== 'object') return;
          if (typeof state.playMode === 'string') mode.value = state.playMode;
          effectOn.value = Boolean(state.effectOn);
        } catch (error) {}
      };

      const measureList = () => {
        const el = listEl.value;
        if (el && el.clientHeight > 0) listHeight.value = el.clientHeight;
      };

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
          if (typeof el.scrollTo === 'function') {
            el.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' });
          } else {
            el.scrollTop = target;
          }
        } catch (error) {
          el.scrollTop = target;
        }
      };

      const onWindowMouseMove = (event) => {
        if (document.visibilityState !== 'visible') return;
        const x = Number(event.clientX);
        if (!Number.isFinite(x)) return;
        cancelPendingHideForHover();
        hovered.value = true;
        clearHideTimer();
        clearAutoHide();
      };

      const onPointerEnter = () => {
        cancelPendingHideForHover();
        hovered.value = true;
        clearHideTimer();
        clearAutoHide();
      };

      const onPointerLeave = () => {
        hovered.value = false;
        scheduleHide();
      };

      const onVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          void refreshQueue();
          if (nowApi && typeof nowApi.getSnapshot === 'function') {
            Promise.resolve(nowApi.getSnapshot()).then(applySnapshot).catch(() => {});
          }
          requestState();
          void refreshStoredState();
          nextTick(measureList);
        } else {
          clearHideTimer();
          clearAutoHide();
          if (hideAnimTimer) {
            window.clearTimeout(hideAnimTimer);
            hideAnimTimer = 0;
          }
          hideAnimCancelable = false;
          closingPopup = false;
          panelShown = false;
          hovered.value = false;
          shellOffscreen.value = true;
        }
      };

      const onBridgeMessage = (event) => {
        const payload = event && event.data;
        if (!payload) return;
        if (payload.from !== 'main') return;
        if (payload.type === 'state') {
          hasBridge.value = true;
          const state = payload.state || {};
          if (typeof state.playMode === 'string') mode.value = state.playMode;
          effectOn.value = Boolean(state.effectOn);
          return;
        }
        if (payload.type === 'dismiss') {
          hidePanel({ animate: true, cancelable: false });
          return;
        }
        if (payload.type === 'mode' && payload.active === true) {
          showPanel({ initial: true });
          void refreshQueue();
        }
      };

      const togglePlay = () => {
        invokeNow('togglePlayback');
      };
      const prevTrack = () => {
        invokeNow('previousTrack');
      };
      const nextTrack = () => {
        invokeNow('nextTrack');
      };
      const toggleFavorite = () => {
        if (!title.value) return;
        const nextValue = !favorite.value;
        snapshot.value = {
          ...(snapshot.value || {}),
          playback: { ...(playback.value || {}), isFavorite: nextValue },
        };
        invokeNow('toggleFavorite');
      };
      const cycleMode = () => {
        if (hasBridge.value && channel) {
          try {
            channel.postMessage({ from: 'sidebar-window', type: 'command', name: 'cycle-play-mode' });
            window.setTimeout(() => { void refreshStoredState(); }, 420);
            return;
          } catch (error) {
            // fall through
          }
        }
        invokeNow('togglePlayMode');
        window.setTimeout(() => { void refreshStoredState(); }, 420);
      };

      const playQueueTrack = (nextTrackId) => {
        const id = String(nextTrackId || '');
        if (!id) return;
        if (hasBridge.value && channel) {
          try {
            channel.postMessage({
              from: 'sidebar-window',
              type: 'command',
              name: 'play-queue-track',
              trackId: id,
            });
            return;
          } catch (error) {
            // fall through
          }
        }
        try {
          if (miniApi && typeof miniApi.command === 'function') {
            miniApi.command({ type: 'playQueueTrack', trackId: id });
          }
        } catch (error) {
          console.warn('[concept-version-style] 侧栏弹窗切歌失败：', error);
        }
      };

      const showMainWindow = async (intent) => {
        try {
          if (ctx.storage && typeof ctx.storage.set === 'function') {
            if (intent === 'open-effect') {
              await ctx.storage.set(INTENT_KEY, { type: 'open-effect', at: Date.now() });
            } else if (typeof ctx.storage.delete === 'function') {
              await ctx.storage.delete(INTENT_KEY);
            }
          }
        } catch (error) {
          // ignore
        }
        try {
          await window.electron.plugins.host.showOnTop('main');
          try {
            await window.electron.plugins.windows.hide(PLUGIN_ID, TRIGGER_WINDOW_ID);
          } catch (error) {}
          hidePanel({ animate: true, cancelable: false });
        } catch (error) {
          console.warn('[concept-version-style] 侧栏弹窗返回主窗口失败：', error);
        }
      };

      const openEffect = () => {
        void showMainWindow('open-effect');
      };
      const restoreMain = () => {
        void showMainWindow(null);
      };

      const onTrackDown = (event) => {
        if (duration.value <= 0) return;
        dragging.value = true;
        preview.value = ratioAt(event.clientX) * 100;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch (error) {}
      };
      const onTrackMove = (event) => {
        if (dragging.value) preview.value = ratioAt(event.clientX) * 100;
      };
      const onTrackUp = (event) => {
        if (!dragging.value) return;
        dragging.value = false;
        commitAt(event.clientX);
        const inside = event.clientX >= 0
          && event.clientX <= window.innerWidth
          && event.clientY >= 0
          && event.clientY <= window.innerHeight;
        hovered.value = inside;
        if (!inside) scheduleHide(420);
      };
      const ratioAt = (clientX) => {
        const el = trackEl.value;
        if (!el || typeof el.getBoundingClientRect !== 'function') return 0;
        const rect = el.getBoundingClientRect();
        return Math.min(1, Math.max(0, (clientX - rect.left) / (rect.width || 1)));
      };
      const commitAt = (clientX) => {
        const ratio = ratioAt(clientX);
        preview.value = null;
        invokeNow({ type: 'seek', value: Math.max(0, ratio * duration.value) });
      };
      const onTrackKey = (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const delta = event.key === 'ArrowLeft' ? -5 : 5;
        const value = Math.min(duration.value, Math.max(0, currentTime.value + delta));
        invokeNow({ type: 'seek', value });
      };

      const icon = (name) => h('svg', {
        class: 'pz-rs-svg',
        viewBox: '0 0 24 24',
        'aria-hidden': 'true',
        innerHTML: ICONS[name] || '',
      });

      watch(currentIndex, () => {
        nextTick(() => revealCurrent(true));
      });

      onMounted(() => {
        if (nowApi && typeof nowApi.onSnapshot === 'function') {
          nowUnsubscribe = nowApi.onSnapshot(applySnapshot);
        }
        if (nowApi && typeof nowApi.getSnapshot === 'function') {
          Promise.resolve(nowApi.getSnapshot()).then(applySnapshot).catch((error) => {
            console.warn('[concept-version-style] 读取侧栏弹窗播放状态失败：', error);
          });
        }

        if (channel) {
          channelHandler = onBridgeMessage;
          channel.addEventListener('message', channelHandler);
        }

        window.addEventListener('mousemove', onWindowMouseMove, true);
        document.addEventListener('visibilitychange', onVisibilityChange);

        if (typeof ResizeObserver !== 'undefined') {
          listObserver = new ResizeObserver(measureList);
          if (listEl.value) listObserver.observe(listEl.value);
        }
        window.addEventListener('resize', measureList);

        tickTimer = window.setInterval(() => {
          nowTick.value = Date.now();
        }, 250);
        displayTimer = window.setInterval(checkDisplayCommand, 50);
        checkDisplayCommand();
        stateTimer = window.setInterval(() => {
          if (document.visibilityState !== 'visible') return;
          requestState();
          void refreshStoredState();
        }, 1000);
        queueTimer = window.setInterval(() => {
          if (document.visibilityState === 'visible') void refreshQueue();
        }, 60000);

        void refreshQueue();
        requestState();
        void refreshStoredState();
        nextTick(() => {
          measureList();
          revealCurrent(false);
        });
      });

      onBeforeUnmount(() => {
        clearHideTimer();
        clearAutoHide();
        if (hideAnimTimer) window.clearTimeout(hideAnimTimer);
        hideAnimTimer = 0;
        if (displayTimer) window.clearInterval(displayTimer);
        displayTimer = 0;
        if (tickTimer) window.clearInterval(tickTimer);
        if (stateTimer) window.clearInterval(stateTimer);
        if (queueTimer) window.clearInterval(queueTimer);
        if (listObserver) listObserver.disconnect();
        listObserver = null;
        if (nowUnsubscribe && typeof nowUnsubscribe === 'function') {
          try { nowUnsubscribe(); } catch (error) {}
          nowUnsubscribe = null;
        }
        window.removeEventListener('mousemove', onWindowMouseMove, true);
        window.removeEventListener('resize', measureList);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (channel && channelHandler) {
          try { channel.removeEventListener('message', channelHandler); } catch (error) {}
          channelHandler = null;
        }
      });

      return () => {
        const hasTrack = Boolean(playback.value && (playback.value.trackId || playback.value.title));
        const isPlaying = playing.value;

        const tools = h('div', { class: 'pz-rs-tools' }, [
          h('button', {
            class: 'pz-rs-tool' + (favorite.value ? ' is-fav' : ''),
            type: 'button',
            title: favorite.value ? '取消喜欢' : '喜欢',
            'aria-label': favorite.value ? '取消喜欢' : '喜欢',
            disabled: !hasTrack,
            onClick: toggleFavorite,
          }, [icon(favorite.value ? 'heartFill' : 'heart')]),
          h('button', {
            class: 'pz-rs-tool' + (mode.value && mode.value !== 'list' ? ' is-active' : ''),
            type: 'button',
            title: mode.value ? '播放模式：' + modeLabel.value : '切换播放模式',
            'aria-label': mode.value ? '播放模式：' + modeLabel.value : '切换播放模式',
            onClick: cycleMode,
          }, [icon(modeIcon.value)]),
          h('button', {
            class: 'pz-rs-tool' + (effectOn.value ? ' is-active' : ''),
            type: 'button',
            title: '音效与均衡器（需返回主窗口）',
            'aria-label': '音效与均衡器',
            onClick: openEffect,
          }, [icon('effect')]),
          h('button', {
            class: 'pz-rs-tool is-active',
            type: 'button',
            title: '返回主窗口',
            'aria-label': '返回主窗口',
            onClick: restoreMain,
          }, [icon('restore')]),
        ]);

        const queue = h('div', { class: 'pz-rs-queue' }, [
          h('div', { class: 'pz-rs-queue-head' }, [
            h('span', { class: 'pz-rs-queue-title', title: String((queueInfo.value && queueInfo.value.title) || '') }, ['播放列表']),
            h('span', { class: 'pz-rs-queue-count' }, [total.value ? total.value + ' 首' : '空']),
          ]),
          h('div', {
            class: 'pz-rs-queue-list',
            ref: listEl,
            onScroll: (event) => { scrollTop.value = event.currentTarget.scrollTop; },
          }, [
            total.value
              ? h('div', {
                  class: 'pz-rs-queue-inner',
                  style: { height: total.value * ROW_H + 'px' },
                }, visibleRows.value.map(({ track, index }) => h('button', {
                  key: track.trackId + ':' + index,
                  class: 'pz-rs-queue-row' + (index === currentIndex.value ? ' is-current' : ''),
                  type: 'button',
                  style: { top: index * ROW_H + 'px' },
                  title: track.title + ' - ' + track.artist,
                  onClick: () => playQueueTrack(track.trackId),
                }, [
                  h('span', { class: 'pz-rs-queue-idx' }, [String(index + 1)]),
                  h('span', { class: 'pz-rs-queue-text' }, [
                    h('span', { class: 'pz-rs-queue-name' }, [track.title]),
                    h('span', { class: 'pz-rs-queue-artist' }, [track.artist]),
                  ]),
                ])))
              : h('div', { class: 'pz-rs-queue-empty' }, ['播放列表是空的']),
          ]),
        ]);

        return h('div', {
          class: 'pz-popup-root',
          onPointerenter: onPointerEnter,
          onPointerleave: onPointerLeave,
        }, [
          h('div', {
            class: 'pz-popup-shell' + (shellOffscreen.value ? ' is-offscreen' : ''),
          }, [
            h('div', { class: 'pz-popup-panel' }, [
              h('div', { class: 'pz-rs' + (isPlaying ? ' is-playing' : '') }, [
                h('div', { class: 'pz-rs-cover-wrap' }, [
                  h('div', { class: 'pz-rs-cover', title: title.value }, [
                    coverUrl.value
                      ? h('img', {
                          class: 'pz-rs-cover-img',
                          src: coverUrl.value,
                          alt: title.value,
                          draggable: false,
                        })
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
                  h('button', {
                    class: 'pz-rs-ctl',
                    type: 'button',
                    title: '上一首',
                    'aria-label': '上一首',
                    disabled: !hasTrack,
                    onClick: prevTrack,
                  }, [icon('prev')]),
                  h('button', {
                    class: 'pz-rs-ctl pz-rs-play' + (isPlaying ? ' is-playing' : ''),
                    type: 'button',
                    title: isPlaying ? '暂停' : '播放',
                    'aria-label': isPlaying ? '暂停' : '播放',
                    disabled: !hasTrack,
                    onClick: togglePlay,
                  }, [icon(isPlaying ? 'pauseSolid' : 'playSolid')]),
                  h('button', {
                    class: 'pz-rs-ctl',
                    type: 'button',
                    title: '下一首',
                    'aria-label': '下一首',
                    disabled: !hasTrack,
                    onClick: nextTrack,
                  }, [icon('next')]),
                ]),
                tools,
                queue,
              ]),
            ]),
          ]),
        ]);
      };
    },
  };

  const app = createApp(App);
  app.mount(ctx.container);

  const cleanup = () => {
    try { app.unmount(); } catch (error) {}
    try { if (channel) channel.close(); } catch (error) {}
    try { if (typeof disposeStyle === 'function') disposeStyle(); } catch (error) {}
    docEl.classList.remove('prism-theme-active', 'sidebar-popup-window', 'dark');
  };

  if (ctx && typeof ctx.dispose === 'function') {
    ctx.dispose(cleanup);
  } else {
    window.addEventListener('beforeunload', cleanup, { once: true });
  }
}
