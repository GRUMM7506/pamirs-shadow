/** Диагностика по явному ?perf=1. Не меняет качество, игровой цикл или кэши. */
import { createPerformanceReport, type PerformanceSnapshot } from '../performance';
import type { RenderStage } from '../gfx/render-profile';
import type { FrameStats } from '../engine/loop';
import { BUILD } from './update';

const MAX_SAMPLES = 600;
const SAMPLE_MS = 1000;
const PANEL_ID = 'performance-panel';
const STAGE_LABELS: Record<RenderStage, string> = {
  prepare: 'подготовка',
  background: 'фон',
  'world-back': 'задний план мира',
  actors: 'персонажи',
  liquids: 'жидкости',
  'world-front': 'передний план мира',
  lighting: 'освещение',
  emissive: 'свечение',
  'foreground-weather': 'погода и передний план',
  'combat-effects': 'эффекты боя',
  post: 'постэффекты',
  ui: 'интерфейс',
};
const QUALITY_NAMES = ['авто', 'низкое', 'среднее', 'высокое', 'эконом', 'пользовательское'];

const mib = (bytes: number): string => (bytes / 1024 / 1024).toFixed(1);
const ms = (value: number, frames: number): string => (frames > 0 && Number.isFinite(value) ? value.toFixed(1) : '—');

/** read вызывается один раз при открытии и затем не чаще одного раза в секунду. */
export function installPerfPanel(read: () => PerformanceSnapshot): void {
  if (new URLSearchParams(location.search).get('perf') !== '1' || document.getElementById(PANEL_ID)) return;

  const samples: PerformanceSnapshot[] = [];
  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.setAttribute('aria-label', 'Диагностика производительности');
  Object.assign(panel.style, {
    position: 'fixed',
    zIndex: '10000',
    top: 'max(8px, env(safe-area-inset-top))',
    right: 'max(8px, env(safe-area-inset-right))',
    width: '360px',
    maxWidth: 'calc(100vw - max(8px, env(safe-area-inset-left)) - max(8px, env(safe-area-inset-right)))',
    maxHeight: 'min(400px, calc(100dvh - max(8px, env(safe-area-inset-top)) - max(8px, env(safe-area-inset-bottom))))',
    overflow: 'auto',
    boxSizing: 'border-box',
    border: '1px solid #637383',
    borderRadius: '8px',
    padding: '8px',
    background: '#111a25f2',
    color: '#eef4fb',
    font: '12px/1.5 ui-monospace, monospace',
    textAlign: 'left',
    touchAction: 'manipulation',
    userSelect: 'text',
    pointerEvents: 'auto',
  });

  // Нажатия на панель не становятся ударом, выбором меню или жестом полного экрана.
  // Отпускание клавиши, зажатой ещё в игре, пропускаем: иначе движение могло бы залипнуть.
  const panelKeys = new Set<string>();
  panel.addEventListener('keydown', (e) => {
    if (!e.repeat) panelKeys.add(e.code);
    e.stopPropagation();
  });
  panel.addEventListener('keyup', (e) => {
    if (panelKeys.delete(e.code)) e.stopPropagation();
  });
  panel.addEventListener('focusout', () => panelKeys.clear());
  for (const kind of ['pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'wheel']) {
    panel.addEventListener(kind, (e) => e.stopPropagation());
  }
  panel.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
  });

  const header = document.createElement('div');
  Object.assign(header.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' });
  const headingGroup = document.createElement('div');
  Object.assign(headingGroup.style, { minWidth: '0', overflowWrap: 'anywhere' });
  const heading = document.createElement('strong');
  heading.textContent = 'Производительность';
  const build = document.createElement('div');
  build.setAttribute('data-testid', 'performance-build');
  build.textContent = BUILD;
  Object.assign(build.style, { marginTop: '2px', color: '#c0d2e7', fontSize: '11px', lineHeight: '1.3' });
  headingGroup.append(heading, build);
  header.append(headingGroup);
  panel.append(header);

  const button = (label: string): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    Object.assign(b.style, {
      minHeight: '40px',
      padding: '6px 10px',
      border: '1px solid #71859a',
      borderRadius: '5px',
      background: '#203247',
      color: '#fff',
      font: 'inherit',
      cursor: 'pointer',
      touchAction: 'manipulation',
    });
    return b;
  };
  const toggle = button('Свернуть');
  toggle.setAttribute('aria-expanded', 'true');
  toggle.style.flexShrink = '0';
  header.append(toggle);

  const body = document.createElement('div');
  body.id = PANEL_ID + '-body';
  toggle.setAttribute('aria-controls', body.id);
  panel.append(body);
  const lines = Array.from({ length: 7 }, () => {
    const line = document.createElement('div');
    Object.assign(line.style, { marginTop: '5px', overflowWrap: 'anywhere' });
    body.append(line);
    return line;
  });
  lines[6]!.setAttribute('data-testid', 'performance-samples');
  const controls = document.createElement('div');
  Object.assign(controls.style, { display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' });
  const download = button('Скачать отчёт');
  const reset = button('Сбросить');
  reset.title = 'Очистить только историю измерений. Кэши и игра остаются как есть.';
  controls.append(download, reset);
  body.append(controls);

  toggle.addEventListener('click', () => {
    body.hidden = !body.hidden;
    toggle.textContent = body.hidden ? 'Развернуть' : 'Свернуть';
    toggle.setAttribute('aria-expanded', String(!body.hidden));
  });

  const showCount = (): void => {
    lines[6]!.textContent = `Снимки: ${samples.length}/${MAX_SAMPLES} · раз в секунду`;
  };
  reset.addEventListener('click', () => {
    samples.length = 0;
    showCount();
  });
  download.addEventListener('click', () => {
    const report = createPerformanceReport(samples.slice());
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const version = report.build.version.replace(/[^a-zA-Z0-9._+-]/g, '-');
    const commit = (report.build.commit || 'unknown').replace(/[^a-zA-Z0-9._+-]/g, '-');
    a.download = `pamirs-shadow-performance-v${version}-${commit}-${report.capturedAt.replace(/[:.]/g, '-')}.json`;
    a.hidden = true;
    panel.append(a);
    try {
      a.click();
    } finally {
      a.remove();
      // Дать браузеру начать скачивание, затем отпустить буфер отчёта.
      window.setTimeout(() => URL.revokeObjectURL(url), SAMPLE_MS);
    }
  });

  const sample = (): void => {
    const s = read();
    samples.push(s);
    if (samples.length > MAX_SAMPLES) samples.shift();
    const { work, interval } = s.timing;
    const averageFps = interval.frames > 0 && Number.isFinite(interval.avg) && interval.avg > 0 ? Math.round(1000 / interval.avg) : '—';
    const quality = s.quality;
    const qualityLabel = quality.mode === 'forced' ? 'задано URL' : quality.mode === 'auto' ? 'авто' : `${QUALITY_NAMES[quality.setting] ?? 'качество'} вручную`;
    const blocked = quality.blockedReason === 'forced-url' ? 'масштаб задан в URL' : quality.blockedReason === 'manual-setting' ? 'выбрано ручное качество' : quality.blockedReason === 'webdriver' ? 'качество фиксировано для автотеста' : quality.blockedReason === 'hidden' ? 'вкладка скрыта' : 'адаптация разрешена';
    const decision = quality.lastDecision;
    lines[0]!.textContent = `${s.room ?? s.scene} · HD ${s.hd.scale}×${s.hd.lite ? ' · эконом' : ''} · ${qualityLabel}`;
    lines[0]!.title = `${blocked}. ${decision ? `Последнее решение авто: ${decision.from.scale}×${decision.from.lite ? ', эконом' : ''} → ${decision.to.cap}×${decision.to.lite ? ', эконом' : ''}.` : 'Решений авто ещё не было.'} Подробности — в JSON.`;
    lines[1]!.textContent = `Работа кадра: ${ms(work.avg, work.frames)} / ${ms(work.p95, work.frames)} мс (среднее / p95)`;
    lines[1]!.title = 'Время работы JS/Canvas на главном потоке. Это не интервал между кадрами и не отдельный замер GPU.';
    lines[2]!.textContent = `Интервал кадров: ${ms(interval.avg, interval.frames)} / ${ms(interval.p95, interval.frames)} мс · ≈${averageFps} FPS`;
    lines[2]!.title = 'Фактические интервалы между кадрами: среднее / p95. FPS = 1000 / средний интервал за то же окно. Ожидание следующего кадра входит сюда.';
    lines[3]!.textContent = s.canvases.enabled
      ? `Пиксели canvas ≈ ${mib(s.canvases.bytes)} МиБ · ${s.canvases.count} шт. (не вся RAM)`
      : 'Память canvas: оценка выключена (не вся RAM)';
    lines[3]!.title = 'Приблизительная сумма ширина × высота × 4. Не включает все копии GPU, JS heap и остальную память браузера. Подробности — в JSON.';
    const stages = s.renderStages;
    const currentStages = stages.enabled && s.room !== null && stages.room === s.room && stages.scale === s.hd.scale && stages.frames > 0;
    const hottest = currentStages
      ? (Object.entries(stages.stages) as [RenderStage, FrameStats][]).reduce<[RenderStage, FrameStats] | null>((best, stage) => stage[1].frames > 0 && Number.isFinite(stage[1].avg) && (!best || stage[1].avg > best[1].avg) ? stage : best, null)
      : null;
    lines[4]!.textContent = hottest ? `Этап CPU: ${STAGE_LABELS[hottest[0]]} · ${hottest[1].avg.toFixed(1)} мс ср.` : 'Этап CPU: нет кадров этой сцены';
    lines[4]!.title = 'Этап с наибольшим средним временем вызовов на главном потоке за последние 120 кадров текущей комнаты/масштаба. Это не GPU-таймер: ожидание браузера или GPU может попасть в любой Canvas-вызов.';
    const water = s.waterGpu;
    const waterState = { idle: 'ожидание', warming: 'прогрев', ready: 'готово', lost: 'контекст потерян', fallback: 'резервный режим', disabled: 'отключён' } as const;
    lines[5]!.textContent = water ? `Вода: ${water.active && water.backend === 'webgl2' ? 'WebGL 2' : 'Canvas 2D'} · ${waterState[water.state]}` : 'Вода: состояние ещё не получено';
    lines[5]!.title = `Статус пути отрисовки воды; не замер времени GPU. WebGL может выполняться программно.${water?.reason ? ' Причина: ' + water.reason : ''}`;
    showCount();
  };

  document.body.append(panel);
  sample();
  const timer = window.setInterval(() => {
    if (!panel.isConnected) {
      window.clearInterval(timer);
      return;
    }
    sample();
  }, SAMPLE_MS);
}
