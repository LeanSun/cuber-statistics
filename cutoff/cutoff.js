(function () {
  'use strict';
  const RAW = window.__DATA__;
  if (!RAW) { document.body.innerHTML = '<div style="padding:40px">数据未加载</div>'; return; }
  const $ = (s, root) => (root || document).querySelector(s);
  const $$ = (s, root) => Array.from((root || document).querySelectorAll(s));

  /* ================= payload ================= */
  const EV = {}, EV_LIST = [];
  RAW.events.forEach((e, i) => { const o = { idx: i, id: e[0], zh: e[1], en: e[2], cat: e[3], order: e[4], cutUnit: e[5] }; EV[e[0]] = o; EV_LIST.push(o); });
  const EV_IDS = EV_LIST.slice().sort((a, b) => a.order - b.order).map(e => e.id);
  const CAT_LABEL = { official: '现行官方', retired: '历史官方', unofficial: '非官方' };
  const ROUND_LABEL = { first: '初赛', second: '复赛', semi: '半决赛', final: '决赛', all: '全部轮次' };

  const CONT = RAW.continents.map((c, i) => ({ idx: i, key: c[0], zh: c[1], en: c[2] }));
  const CONT_COLORS = { '_Africa': '#f08c1a', '_Asia': '#e54b52', '_Europe': '#2f6feb', '_North America': '#a167f1', '_Oceania': '#20b561', '_South America': '#00a7a7', '_Multiple Continents': '#8b98ab' };
  const CT = RAW.countries.map((c, i) => ({ idx: i, id: c[0], zh: c[1], en: c[2], iso: c[3], cont: c[4] }));
  const FMT = {}, FMT_IDS = [];
  RAW.formats.forEach(f => { FMT[f[0]] = { id: f[0], zh: f[1], short: f[2] }; FMT_IDS.push(f[0]); });
  const DATES = RAW.dates;
  const META = RAW.meta;
  const COMPS = RAW.comps.map((c, i) => {
    const co = CT[c[2]];
    const alias = c[11] || null, zhName = c[10] || null;
    return {
      idx: i, id: c[0], name: zhName || c[1], nameEn: c[1], alias: alias,
      ci: c[2], country: co, cont: co.cont, start: c[3], end: c[4],
      city: c[5], parts: c[6] || 0, clim: c[7], hasres: c[8], rounds: c[9],
      src: alias ? 'cubing' : 'WCA',
      url: alias ? ('https://cubing.com/competition/' + encodeURIComponent(alias)) : ('https://www.worldcubeassociation.org/competitions/' + c[0])
    };
  });
  const compOf = r => COMPS[r.comp];

  // rows: di,ci,ei,rcode,cut,tl,flags,fmt,ep  (base36, '~' = null)
  const ROWS = RAW.rows.split(';').map((s, i) => {
    const a = s.split(',');
    const g = k => a[k] === '~' ? null : parseInt(a[k], 36);
    const di = g(0), ci = g(1), ei = g(2), rc = parseInt(a[3], 36);
    const fl = parseInt(a[6], 36);
    const e = EV_LIST[ei], date = DATES[di], c = COMPS[ci];
    return {
      i: i, di: di, date: date, yr: date.slice(0, 4), comp: ci, ctry: c.ci,
      ev: e.id, ei: ei, rno: Math.floor(rc / 10), tot: rc % 10,
      cut: g(4), tl: g(5), cum: !!(fl & 1), sched: !!((fl >> 1) & 1), catt: (fl >> 2) & 3,
      fmt: FMT_IDS[parseInt(a[7], 36)], ep: parseInt(a[8], 36) || 0,
      cat: e.cat, isTimeCut: e.cutUnit === 'time', cutUnit: e.cutUnit
    };
  });

  function roundLabel(r) {
    if (r.tot === 1) return '决赛（唯一轮）';
    if (r.rno === 1) return '初赛';
    if (r.rno === r.tot) return '决赛';
    if (r.tot === 3) return '复赛';
    return r.rno === 2 ? '复赛' : '半决赛';
  }
  function cutText(r) {
    if (r.cut === null) return '—';
    if (r.cutUnit === 'moves') return r.cut + ' 步';
    if (r.cutUnit === 'multi') return '多盲编码 ' + r.cut;
    return fmtTime(r.cut);
  }

  /* ================= people ================= */
  const P = RAW.people;
  const GY_BY_YEAR = {};
  P.globalYear.forEach(a => { GY_BY_YEAR[a[0]] = { active: a[1], nw: a[2] }; });
  const CY_MAP = {}, CTOT = {};
  Object.keys(P.countryYear).forEach(id => {
    const ci = parseInt(id, 10); if (!(ci >= 0 && ci < CT.length)) return;
    const m = new Map();
    P.countryYear[id].forEach(a => m.set(a[0], { active: a[1], nw: a[2] }));
    CY_MAP[ci] = m;
  });
  Object.keys(P.countryTotal).forEach(id => {
    const ci = parseInt(id, 10); if (!(ci >= 0 && ci < CT.length)) return;
    CTOT[ci] = P.countryTotal[id];
  });
  const NBD = P.newByDate.slice().sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const CUM_G = {};
  (function () {
    let tot = 0, j = 0;
    for (let y = 1982; y <= 2027; y++) {
      const end = y + '-12-31';
      while (j < NBD.length && NBD[j][0] <= end) { tot += NBD[j][1]; j++; }
      CUM_G[y] = tot;
    }
  })();
  function yearActive(ci, y) { const m = CY_MAP[ci]; const v = m && m.get(y); return v ? v.active : null; }
  const COMPS_BY_YEAR = {};

  /* ================= utils ================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtInt(n) { return (n === null || n === undefined || isNaN(n)) ? '—' : Math.round(n).toLocaleString('en-US'); }
  function compactInt(n) { if (n == null || isNaN(n)) return '—'; if (n >= 10000) return (n / 10000).toFixed(n >= 100000 ? 1 : 2).replace(/\.?0+$/, '') + '万'; return fmtInt(n); }
  function trimNum(v) { return (Math.round(v * 10) / 10).toString().replace(/\.0$/, ''); }
  function fmtTime(cs) {
    if (cs === null || cs === undefined || cs === 0 || isNaN(cs)) return '—';
    const neg = cs < 0; cs = Math.round(Math.abs(cs));
    const whole = Math.floor(cs / 100), frac = cs % 100;
    const h = Math.floor(whole / 3600), m = Math.floor((whole % 3600) / 60), s = whole % 60;
    const secStr = frac ? s + '.' + pad2(frac) : String(s);
    let out;
    if (h) { out = h + '小时'; if (m) out += m + '分'; if (s || frac) out += secStr + '秒'; }
    else if (m) { out = (!s && !frac) ? m + '分钟' : m + '分' + secStr + '秒'; }
    else { out = secStr + '秒'; }
    return (neg ? '−' : '') + out;
  }
  function fmtSec(sec) { if (sec === null || sec === undefined || isNaN(sec)) return '—'; return fmtTime(Math.round(sec * 100)); }
  function shortTime(sec) {
    if (sec === null || sec === undefined || isNaN(sec)) return '';
    if (sec === 0) return '0';
    if (sec < 60) return trimNum(sec) + '秒';
    if (sec < 3600) return trimNum(sec / 60) + '分';
    return trimNum(sec / 3600) + '小时';
  }
  function axisTime(sec) {
    if (sec === null || sec === undefined || isNaN(sec)) return '';
    sec = Number(sec);
    if (sec === 0) return '0';
    if (sec < 60) return Math.round(sec) + '秒';
    if (sec < 3600) {
      const m = Math.floor(sec / 60 + 1e-9), s = Math.round(sec - m * 60);
      if (s === 0 || s === 60) return (s === 60 ? m + 1 : m) + '分';
      return (m ? m + '分' : '') + s + '秒';
    }
    const h = Math.floor(sec / 3600 + 1e-9), mm = Math.round((sec - h * 3600) / 60);
    return h + '小时' + (mm ? mm + '分' : '');
  }
  function median(arr) {
    const a = arr.filter(v => v !== null && v !== undefined && !isNaN(v)).sort((x, y) => x - y);
    if (!a.length) return null;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function quantileSorted(a, q) {
    if (!a.length) return null;
    const pos = (a.length - 1) * q, base = Math.floor(pos), rest = pos - base;
    return a[base + 1] !== undefined ? a[base] + rest * (a[base + 1] - a[base]) : a[base];
  }
  // 取「有代表性」的起止年份：起点不早于 2013（时限/及格线系统录入起点），终点优先取完整年份 2026 及以前
  function pickRangeYears(years) {
    const ok = years.filter(y => y !== null && y !== undefined).slice().sort((a, b) => a - b);
    if (!ok.length) return null;
    const ge = ok.filter(y => y >= 2013);
    const first = ge.length ? ge[0] : ok[0];
    const le = ok.filter(y => y <= 2026 && y >= first);
    const last = le.length ? le[le.length - 1] : ok[ok.length - 1];
    return { first: first, last: Math.max(first, last) };
  }
  function pct(a, digits) { return a === null || a === undefined || !isFinite(a) ? '—' : (a * 100).toFixed(digits === undefined ? 1 : digits) + '%'; }
  function chg(a, b) { if (a === null || b === null || a === undefined || b === undefined || a === 0) return null; return (b - a) / a * 100; }
  function signedPct(x, digits) { if (x === null || x === undefined || !isFinite(x)) return '—'; const d = digits === undefined ? 1 : digits; return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(d) + '%'; }
  function debounce(fn, ms) { let t; return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(null, a), ms); }; }
  function sample(arr, max) { if (arr.length <= max) return arr; const step = arr.length / max, out = []; for (let i = 0; i < max; i++) out.push(arr[Math.floor(i * step)]); return out; }
  function pearson(xs, ys) {
    const n = xs.length; if (n < 3) return null;
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) { const x = xs[i], y = ys[i]; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; }
    const vx = sxx - sx * sx / n, vy = syy - sy * sy / n;
    if (vx <= 1e-12 || vy <= 1e-12) return null;
    return (sxy - sx * sy / n) / Math.sqrt(vx * vy);
  }
  function ranks(arr) {
    const idx = arr.map((v, i) => i).sort((a, b) => arr[a] - arr[b]);
    const r = new Array(arr.length);
    let i = 0;
    while (i < idx.length) {
      let j = i;
      while (j + 1 < idx.length && arr[idx[j + 1]] === arr[idx[i]]) j++;
      const avg = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) r[idx[k]] = avg;
      i = j + 1;
    }
    return r;
  }
  function spearman(xs, ys) { if (xs.length < 3) return null; return pearson(ranks(xs), ranks(ys)); }
  function logLogSlope(xs, ys) {
    const n = xs.length; if (n < 3) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) { const lx = Math.log(xs[i]), ly = Math.log(ys[i]); sx += lx; sy += ly; sxx += lx * lx; sxy += lx * ly; }
    const vx = sxx - sx * sx / n; if (vx <= 1e-12) return null;
    const slope = (sxy - sx * sy / n) / vx;
    return { slope: slope, intercept: (sy - slope * sx) / n };
  }
  function fmtR(r) { if (r === null || r === undefined || isNaN(r)) return '—'; return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(3); }
  function plainCorr(r) {
    if (r === null || r === undefined || isNaN(r)) return '样本不足';
    const a = Math.abs(r);
    if (a < 0.08) return '基本看不出关系（人多人少都差不多）';
    const lvl = a < 0.15 ? '关系很弱' : a < 0.3 ? '有点弱相关' : a < 0.45 ? '中等相关' : '较强相关';
    return (r < 0 ? '方向是负的：人越多门槛越紧' : '方向是正的：人越多门槛越松') + '，但' + lvl;
  }
  function toTs(s) { const p = s.split('-'); return new Date(+p[0], (+p[1] || 1) - 1, (+p[2] || 1)).getTime(); }
  function dateFromTs(v, monthOnly) { const d = new Date(v); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + (monthOnly ? '' : '-' + pad2(d.getDate())); }

  /* ================= reference medians ================= */
  const REF = { tl: new Map(), cut: new Map(), ratio: new Map() };
  (function () {
    const t = new Map(), c = new Map(), ra = new Map();
    const push = (m, k, v) => { let a = m.get(k); if (!a) { a = []; m.set(k, a); } a.push(v); };
    ROWS.forEach(r => {
      if (r.rno !== 1) return;
      const k = r.ev + '|' + r.yr;
      if (r.tl !== null) push(t, k, r.tl);
      if (r.isTimeCut && r.cut !== null) {
        push(c, k, r.cut);
        if (r.tl !== null) push(ra, k, r.cut / r.tl);
      }
    });
    t.forEach((a, k) => REF.tl.set(k, median(a)));
    c.forEach((a, k) => REF.cut.set(k, median(a)));
    ra.forEach((a, k) => REF.ratio.set(k, median(a)));
  })();

  /* ================= filtering ================= */
  const DEFAULT_STATE = {
    from: '2003-01-01', to: '2027-12-31', cont: '', ctry: -1, comp: null, event: '333', round: 'first', format: '',
    cum: 'any', cutCond: 'any', cutA: '', cutB: '', cutUnit: 's', tlCond: 'any', tlA: '', tlB: '', tlUnit: 's'
  };
  const DEFAULT_CMP = { year: '2026', round: 'first', ctries: null };
  const DEFAULT_EVO = { metric: 'both' };
  let state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  let cmp = JSON.parse(JSON.stringify(DEFAULT_CMP));
  let evo = JSON.parse(JSON.stringify(DEFAULT_EVO));
  let evoMetric = 'tl';
  let evTrendEv = '333';
  let corr = { y: 'tl' };
  let CUR = { tab: 'overview', baseAll: [], base: [], rows: [] };
  let EVO = { tr: [], arr: [] };
  let CTRY_ROW_COUNT = null;
  let EV_CUT_ALL = null; // 各项目全部年份「首轮写了及格线」的占比（供提示用）

  function limitPass(cs, cond, aRaw, bRaw, unit) {
    if (cond === 'any') return true;
    if (cond === 'yes') return cs !== null;
    if (cond === 'no') return cs === null;
    const factor = unit === 'm' ? 6000 : 100;
    let a = parseFloat(aRaw), b = parseFloat(bRaw);
    a = isFinite(a) && a >= 0 ? a * factor : null;
    b = isFinite(b) && b >= 0 ? b * factor : null;
    if (cond === 'le') return cs !== null && (a === null || cs <= a);
    if (cond === 'ge') return cs !== null && (a === null || cs >= a);
    if (cond === 'between') {
      if (a !== null && b !== null && a > b) { const t = a; a = b; b = t; }
      return cs !== null && (a === null || cs >= a) && (b === null || cs <= b);
    }
    return true;
  }
  function roundPass(r, mode) {
    if (mode === 'first') return r.rno === 1;
    if (mode === 'second') return r.rno === 2 && r.tot >= 3;
    if (mode === 'semi') return r.rno === 3 && r.tot >= 4;
    if (mode === 'final') return r.rno === r.tot;
    return true;
  }
  function baseMatcher() {
    return function (r) {
      if (r.date < state.from || r.date > state.to) return false;
      if (state.cont && CONT[COMPS[r.comp].cont].key !== state.cont) return false;
      if (state.ctry >= 0 && r.ctry !== state.ctry) return false;
      if (state.comp !== null && r.comp !== state.comp) return false;
      return true;
    };
  }
  function computeFiltered() {
    const bm = baseMatcher();
    const baseAll = [], base = [], rows = [];
    const cumOk = state.cum === 'any' ? null : (state.cum === 'cum');
    for (let i = 0; i < ROWS.length; i++) {
      const r = ROWS[i];
      if (!bm(r)) continue;
      baseAll.push(r);
      if (r.ev !== state.event) continue;
      base.push(r);
      if (!roundPass(r, state.round)) continue;
      if (state.format && r.fmt !== state.format) continue;
      if (cumOk !== null && r.cum !== cumOk) continue;
      if (!limitPass(r.cut, state.cutCond, state.cutA, state.cutB, state.cutUnit)) continue;
      if (!limitPass(r.tl, state.tlCond, state.tlA, state.tlB, state.tlUnit)) continue;
      rows.push(r);
    }
    return { baseAll: baseAll, base: base, rows: rows };
  }

  /* ================= chart base ================= */
  const FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",Roboto,Helvetica,Arial,sans-serif';
  /* 2026-12-31：明暗双主题色板。C 是运行期可变对象 —— applyTheme() 原地 Object.assign，
     所有已引用 C.xxx 的渲染函数会自动跟着变；图表选项里硬编码的浅色字面量在 setOpt()
     里经 darkify() 统一映射（tooltip 子树除外：白底 tooltip 在两个主题下都保持浅色）。 */
  const C_LIGHT = {
    ink: '#141a22', ink2: '#57647a', muted: '#5c6875', grid: '#e8edf4', axis: '#c8d2de',
    blue: '#2f6feb', blueSoft: '#8fb3f7', blueL: '#e8f0fe', orange: '#f08c1a', orangeSoft: '#f7b077', orangeL: '#fdf1e5',
    green: '#1f9e5c', greenL: '#e3f6ec', red: '#e54b52', redL: '#fdeaea', yellow: '#e0a20b', purple: '#a167f1',
    slate: '#8fa3c4', gray: '#94a3b8', navy: '#141a22', tipBg: '#141a22', tipFg: '#ffffff'
  };
  const C_DARK = {
    ink: '#e8edf5', ink2: '#9aa8bc', muted: '#8d9bb0', grid: '#252f3d', axis: '#34404f',
    blue: '#5b95ff', blueSoft: '#274a87', blueL: '#182740', orange: '#e0913f', orangeSoft: '#7a4d1c', orangeL: '#2c2113',
    green: '#4cc38a', greenL: '#122a20', red: '#fe676a', redL: '#3a1f22', yellow: '#f0c04a', purple: '#b585ff',
    slate: '#6c7f9c', gray: '#64748b', navy: '#e8edf5', tipBg: '#e8edf5', tipFg: '#0d1117'
  };
  const C = Object.assign({}, C_LIGHT);
  let THEME = 'light';
  /* 浅色字面量 → 深色对应色（仅图表选项内使用；键统一小写） */
  const DARK_COLOR_MAP = {
    '#141a22': '#e8edf5', '#57647a': '#9aa8bc', '#5c6875': '#8d9bb0',
    '#e8edf4': '#252f3d', '#c8d2de': '#34404f', '#e2e8f0': '#2a3544', '#d6e1f0': '#34465e',
    '#2f6feb': '#5b95ff', '#1e4fb0': '#8db4ff', '#8fb3f7': '#274a87', '#5b8ef0': '#2b4a80',
    '#e8f0fe': '#182740', '#9dbcf5': '#2a4a86', '#a9c4f9': '#2b4a80', '#9aa8bc': '#8d9bb0',
    '#f08c1a': '#e0913f', '#f7b077': '#7a4d1c', '#f7b267': '#7a4d1c', '#f5a04b': '#9a5f22',
    '#d97a17': '#c9761f', '#f7a25d': '#7a4d1c', '#c96a0a': '#e6a050', '#b4531a': '#f0b070',
    '#fdf1e5': '#2c2113',
    '#1f9e5c': '#4cc38a', '#0f7a52': '#4cc38a', '#e3f6ec': '#122a20',
    '#e54b52': '#fe676a', '#d93a3f': '#fe676a', '#f28b90': '#7a3438', '#c2333a': '#ff8a8e',
    '#b3261e': '#ff9a9a', '#fdeaea': '#3a1f22',
    '#e0a20b': '#f0c04a', '#a167f1': '#b585ff', '#8fa3c4': '#6c7f9c', '#94a3b8': '#64748b',
    '#cfd8e5': '#3a4557', '#b8c4d6': '#3a4557', '#8fa1b9': '#5a6a80'
  };
  function mapDarkStr(str) {
    return str.replace(/#[0-9a-fA-F]{6}\b/g, function (m) {
      const k = m.toLowerCase();
      return DARK_COLOR_MAP[k] || m;
    });
  }
  function darkify(v) {
    if (typeof v === 'string') return mapDarkStr(v);
    if (Array.isArray(v)) return v.map(darkify);
    if (v && typeof v === 'object') {
      if (typeof v.then === 'function' || v instanceof Date) return v;
      const o = {};
      for (const k in v) {
        if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
        /* tooltip 保留浅色面板（白底深字，明暗主题都可读），不做颜色映射 */
        o[k] = (k === 'tooltip') ? v[k] : darkify(v[k]);
      }
      return o;
    }
    return v;
  }
  const charts = {};
  /* ===== 宿主集成（2026-12-31）：嵌入模式 + 主题同步 =====
     · 嵌入（?embed=1 或位于 iframe 中）：隐藏本页自己的 topbar，把右侧工具（筛选摘要 / 导出 / 重置）
       挪进 subbar 右侧，给主站顶栏让位；--topbar-h 归零，粘性层级自动重排。
     · 主题：初始读取父页面 data-theme（同源）/ localStorage goat-theme / 系统偏好；
       之后监听父页面 postMessage({type:'goat-theme', theme}) 实时切换。 */
  function isEmbedded() {
    try {
      if (window.self !== window.top) return true;
      return /[?&]embed=1(?:&|$)/.test(location.search || '');
    } catch (e) { return true; }
  }
  function initHost() {
    if (isEmbedded()) {
      document.documentElement.classList.add('embed');
      const inner = document.querySelector('#subbar .subbar-inner');
      const tools = document.querySelector('#topbar .top-tools');
      if (inner && tools) inner.appendChild(tools);
    }
    let th = null;
    try {
      if (window.parent && window.parent !== window) {
        th = window.parent.document.documentElement.getAttribute('data-theme');
      }
    } catch (e) { }
    if (th !== 'dark' && th !== 'light') {
      try { const saved = localStorage.getItem('goat-theme'); if (saved === 'dark' || saved === 'light') th = saved; } catch (e) { }
    }
    if (th !== 'dark' && th !== 'light') {
      th = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }
    applyTheme(th, true);
  }
  function applyTheme(mode, silent) {
    mode = (mode === 'dark') ? 'dark' : 'light';
    const changed = (mode !== THEME);
    THEME = mode;
    document.documentElement.setAttribute('data-theme', mode);
    Object.assign(C, mode === 'dark' ? C_DARK : C_LIGHT);
    if (changed && !silent && typeof refresh === 'function' && CUR) {
      try { refresh(true); } catch (e) { }
    }
  }
  window.addEventListener('message', function (ev) {
    const d = ev && ev.data;
    if (d && d.type === 'goat-theme') applyTheme(d.theme);
  });
  function baseTooltip(extra) {
    return Object.assign({
      backgroundColor: 'rgba(255,255,255,.98)', borderColor: '#e2e8f0', borderWidth: 1, padding: [9, 12], confine: true, enterable: true,
      textStyle: { color: '#141a22', fontSize: 12, lineHeight: 18.5, fontFamily: FONT },
      extraCssText: 'border-radius:11px;box-shadow:0 10px 34px rgba(16,24,40,.14);max-width:380px;white-space:normal;'
    }, extra || {});
  }
  function baseAxis(extra) {
    return Object.assign({
      axisLine: { lineStyle: { color: C.axis } }, axisTick: { show: false },
      axisLabel: { color: C.muted, fontSize: 11, fontFamily: FONT },
      splitLine: { lineStyle: { color: C.grid, type: 'dashed' } },
      nameTextStyle: { color: C.muted, fontSize: 11, fontFamily: FONT },
      axisPointer: { label: { backgroundColor: C.tipBg, color: C.tipFg } }
    }, extra || {});
  }
  function legendBase(extra) {
    return Object.assign({ top: 0, right: 4, itemWidth: 14, itemHeight: 8, itemGap: 14, textStyle: { color: C.ink2, fontSize: 11.5, fontFamily: FONT } }, extra || {});
  }
  function getChart(id) {
    if (!charts[id]) { const el = document.getElementById(id); if (!el) return null; charts[id] = echarts.init(el, null, { renderer: 'canvas' }); }
    return charts[id];
  }
  function setOpt(id, option) {
    const c = getChart(id); if (!c) return;
    if (option && option.series && option.series.length) {
      if (option.animationDuration === undefined) option.animationDuration = 720;
      if (option.animationEasing === undefined) option.animationEasing = 'cubicOut';
      if (option.animationDelay === undefined) option.animationDelay = function (idx) { return Math.min(idx * 9, 160); };
    }
    /* 深色主题：把选项里残留的浅色字面量统一换成深色对应色（tooltip 除外） */
    if (THEME === 'dark') option = darkify(option);
    c.setOption(option, true);
  }
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function countUp(el, text) {
    if (!el) return;
    const str = String(text);
    const m = str.match(/^([^\d−\-]*)([−\-]?[\d,]+(?:\.\d+)?)(.*)$/);
    if (!m || REDUCED) { el.textContent = str; return; }
    const prefix = m[1], suffix = m[3];
    const raw = m[2].replace(/,/g, '').replace('−', '-');
    const to = parseFloat(raw);
    if (!isFinite(to)) { el.textContent = str; return; }
    const dec = (raw.split('.')[1] || '').length;
    const token = (el._cu = (el._cu || 0) + 1);
    const dur = 620, t0 = performance.now();
    const out = v => prefix + (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suffix;
    function step(t) {
      if (el._cu !== token) return;
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = out(to * e);
      if (k < 1) requestAnimationFrame(step);
    }
    el.textContent = out(0);
    requestAnimationFrame(step);
  }
  // 每张图配一句人话结论，放在卡片标题下方
  function setTake(chartId, html) {
    const el = document.getElementById(chartId); if (!el) return;
    const card = el.closest('.card'); if (!card) return;
    let t = card.querySelector(':scope > .take');
    if (!t) {
      t = document.createElement('div'); t.className = 'take';
      const head = card.querySelector(':scope > .card-head');
      if (head) head.insertAdjacentElement('afterend', t); else card.insertBefore(t, el);
    }
    if (html) { t.innerHTML = html; t.style.display = ''; } else { t.style.display = 'none'; }
  }
  // 每页「怎么看」折叠说明
  const HOWTO = {
    overview: [
      '「一轮」= 某场比赛、某个项目、某一轮（初赛 / 复赛 / 决赛）。「中位」= 把所有数值排好队，正中间那个，比平均更不怕极端值。',
      '「及格线」是选手必须至少做到的成绩才能继续比；「还原时限」是单次超过就算没成绩的上限。及格线通常比时限更严（更短）。',
      '每张图上面那条浅蓝底的句子就是这张图的结论，直接读它就行；图下面这张卡片解释每张图的读法。所有图都是柱状图或折线图：柱子越高 / 点越靠上，数值越大。',
      '页头写的是全库（19,083 场 / 265,130 轮）；页面里每个数字只统计「当前筛选」命中的那部分轮次。默认筛选是「三阶 · 初赛」，所以只统计三阶初赛；把「轮次」切到「全部」、或换「项目」都能覆盖更多样本。项目下拉里每个项目的括号写着它的首轮场数和「写及格线的比例」——三阶只有 6%，四阶 85%、五阶 86%，想看清及格线统计就切到这些项目。'
    ],
    evolution: [
      '两张图都按年算：每一年把所有比赛的门槛从小到大排，取正中间那个（中位），就是那年的「典型门槛」。',
      '第一张折线：蓝线 = 还原时限中位，橙线 = 及格线中位，同一把时间尺，越低 = 门槛越严。还原时限 2013 年起才系统录入，所以蓝线从 2013 年开始；某年样本太少就不画点。',
      '第二张柱子：那一年有多少比例的轮次写了门槛（0–100%）。三阶几乎不设及格线，橙柱很低是正常的；换成四阶、五阶等项目，橙柱会高很多。'
    ],
    country: [
      '这一页只看卡片上方选的年份和轮次；项目跟随顶部「项目」，上面的大洲 / 国家筛选也生效。',
      '横条 = 那个国家当年首轮比赛的还原时限中位，越短 = 门槛越严；虚线 = 全球中位（所有国家合在一起算的中位）。默认只画最严的 10 个，点横条可以把它加进下面的逐年对比（最多 6 个）。',
      '下面两张折线只画你选中的国家：左图看时限中位（越往下越严），右图看设了及格线的轮次比例（越高越常用及格线）。'
    ],
    events: [
      '「早期」= 每个项目最早的 30% 首轮比赛，「近期」= 最近的 30%，各取中位再比。',
      '第一张图：柱子向下（红）= 近期比早期时间短、门槛更严；向上（绿）= 更长、更松；单位是变化的百分比。',
      '第二张图：各项目自己的中位门槛，条尾写着具体时间。各项目用时天然不同（魔表 2 分钟、五阶 10 分钟），别拿不同项目的高度直接比。',
      '第三张图只看同一场比赛里同时有初赛和决赛时限的；最后一张可以挑单个项目看它逐年的变化。本页不受顶部「项目」选择影响。'
    ],
    corr: [
      '把当前筛选的每一轮按参赛人数从少到多排好队，平均切成 5 组：最左边是人数最少的 20%，最右边是人数最多的 20%。',
      '每根柱子 = 那一组门槛的中位。五根柱子差不多高，就说明人数多少和门槛没什么关系；从左到右明显变矮，才说明人越多门槛越严。',
      '「r」是相关系数：0 表示没关系；越接近 −1 表示人越多门槛越严（时间越短），越接近 +1 表示越松。绝对值小于 0.1 基本可以当作没关系。',
      '右边那张图换了个问法：写了及格线的比赛和没写及格线的比赛，参赛人数中位差多少。'
    ],
    quality: [
      '这一页解释数据从哪来、有没有漏记，不参与上面的筛选，方便核对统计口径。',
      '还原时限从 2013 年起才系统录入，所以做时间比较都从 2013 年以后看更可靠。'
    ]
  };
  function injectHowto() {
    Object.keys(HOWTO).forEach(tab => {
      const panel = document.getElementById('tab-' + tab); if (!panel) return;
      const lead = panel.querySelector(':scope > .tab-lead');
      const box = document.createElement('details'); box.className = 'howto';
      box.innerHTML = '<summary>怎么看这张页</summary><ul>' + HOWTO[tab].map(s => '<li>' + s + '</li>').join('') + '</ul>';
      if (lead) lead.insertAdjacentElement('afterend', box); else panel.insertBefore(box, panel.firstChild);
    });
  }
  function emptyChart(id, text) {
    setOpt(id, {
      graphic: [{ type: 'text', left: 'center', top: 'middle', silent: true, style: { text: text || '当前筛选下没有数据', fill: '#5c6875', fontSize: 13, fontFamily: FONT, textAlign: 'center' } }],
      series: []
    });
  }
  function setChartHeight(id, h) { const el = document.getElementById(id); if (!el) return; el.style.height = h + 'px'; if (charts[id]) charts[id].resize(); }
  const resizeAll = debounce(function () { Object.keys(charts).forEach(k => { try { charts[k].resize(); } catch (e) { } }); }, 140);
  window.addEventListener('resize', resizeAll);

  function compLinkHtml(c, small) {
    if (!c) return '';
    const label = c.src === 'cubing' ? 'cubing 比赛页' : 'WCA 比赛页';
    return '<a href="' + c.url + '" target="_blank" rel="noopener" style="color:#2f6feb;font-weight:600;text-decoration:none">' +
      (small ? '' : label) + ' ↗</a>';
  }
  function tooltipRow(r) {
    const c = compOf(r), ev = EV[r.ev];
    return '<div style="font-weight:800;font-size:13px;margin-bottom:2px">' + esc(c.name) + '</div>' +
      '<div style="color:#57647a;margin-bottom:5px">' + r.date + ' · ' + esc(c.country.zh) + ' · ' + esc(ev.zh) + ' · ' + esc(roundLabel(r)) + '</div>' +
      '<div><span style="color:#c96a0a">●</span> 及格线：<b>' + cutText(r) + '</b></div>' +
      '<div><span style="color:#2f6feb">●</span> 还原时限：<b>' + fmtTime(r.tl) + '</b></div>' +
      '<div style="margin-top:4px;color:#57647a">赛事 ' + fmtInt(c.parts) + ' 人 · 该项目 ' + fmtInt(r.ep) + ' 人</div>' +
      '<div style="margin-top:5px;padding-top:5px;border-top:1px dashed #e2e8f0">' + compLinkHtml(c, false) + '</div>';
  }

  /* ================= filter controls ================= */
  /* 粘在顶部的筛选栏里，原生 <select> 一打开会让浏览器把页面滚回它在文档里的原始位置（被点一次就跳回顶部）。
     这里统一换成自绘下拉：<select> 仍留在 DOM 里负责 value / change，外层只多一个按钮 + 弹出列表。 */
  const SELX = [];
  let SELX_OPEN = null, SELX_POP = null, SELX_IDX = -1;
  function selxText(sel) { const o = sel.options[sel.selectedIndex]; return o ? o.textContent : ''; }
  function selxSyncOne(rec) { const t = selxText(rec.sel); rec.txt.textContent = t; rec.btn.title = t; }
  function syncSelx() {
    for (let i = 0; i < SELX.length; i++) {
      const r = SELX[i], hid = r.sel.classList.contains('hide');
      selxSyncOne(r);
      if (r.wrap.classList.contains('hide') !== hid) r.wrap.classList.toggle('hide', hid);
    }
  }
  function selxClose(refocus) {
    const rec = SELX_OPEN;
    if (rec) { rec.wrap.classList.remove('open'); rec.btn.setAttribute('aria-expanded', 'false'); }
    SELX_OPEN = null; SELX_IDX = -1;
    if (SELX_POP) { SELX_POP.classList.remove('show'); SELX_POP.innerHTML = ''; }
    if (rec && refocus) { try { rec.btn.focus({ preventScroll: true }); } catch (e) { } }
  }
  function selxEnsurePop() {
    if (SELX_POP) return SELX_POP;
    const pop = document.createElement('div'); pop.className = 'selx-pop'; pop.id = 'selxPop'; pop.setAttribute('role', 'listbox');
    document.body.appendChild(pop);
    pop.addEventListener('mousedown', e => { e.preventDefault(); });
    pop.addEventListener('click', e => {
      const b = e.target.closest('.selx-opt'); if (!b || !SELX_OPEN) return;
      const rec = SELX_OPEN, v = b.dataset.v;
      if (rec.sel.value !== v) { rec.sel.value = v; rec.sel.dispatchEvent(new Event('change', { bubbles: true })); }
      selxClose(true);
    });
    SELX_POP = pop; return pop;
  }
  function selxMark() {
    const pop = SELX_POP; if (!pop) return;
    Array.from(pop.querySelectorAll('.selx-opt')).forEach((b, i) => b.classList.toggle('on', i === SELX_IDX));
    const cur = pop.querySelectorAll('.selx-opt')[SELX_IDX];
    if (cur) pop.scrollTop = Math.max(0, cur.offsetTop - pop.clientHeight / 2 + cur.offsetHeight / 2);
  }
  function selxOpen(rec) {
    const pop = selxEnsurePop();
    if (SELX_OPEN && SELX_OPEN !== rec) selxClose(false);
    SELX_OPEN = rec; SELX_IDX = -1;
    rec.wrap.classList.add('open'); rec.btn.setAttribute('aria-expanded', 'true');
    pop.innerHTML = '';
    const add = o => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'selx-opt'; b.dataset.v = o.value;
      b.innerHTML = '<span class="selx-opt-t">' + esc(o.textContent) + '</span>';
      if (o.value === rec.sel.value) { b.classList.add('on'); SELX_IDX = pop.querySelectorAll('.selx-opt').length; }
      pop.appendChild(b);
    };
    Array.from(rec.sel.children).forEach(node => {
      if (node.tagName === 'OPTGROUP') {
        const g = document.createElement('div'); g.className = 'selx-grp'; g.textContent = node.label; pop.appendChild(g);
        Array.from(node.children).forEach(add);
      } else if (node.tagName === 'OPTION') add(node);
    });
    const r = rec.btn.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const pw = Math.max(140, Math.min(Math.max(r.width, 264), Math.min(340, vw - 16)));
    pop.style.width = pw + 'px';
    pop.classList.add('show');
    pop.style.maxHeight = '340px';
    const need = Math.min(pop.scrollHeight + 12, 340);
    const below = vh - r.bottom - 10, above = r.top - 10;
    let top, maxH;
    if (below >= need || below >= above) { top = r.bottom + 4; maxH = Math.max(120, Math.min(340, below)); }
    else { maxH = Math.max(120, Math.min(340, above)); top = Math.max(8, r.top - 4 - Math.min(need, maxH)); }
    let left = r.left; if (left + pw > vw - 8) left = vw - 8 - pw;
    pop.style.left = Math.max(8, left) + 'px'; pop.style.top = top + 'px'; pop.style.maxHeight = maxH + 'px';
    const cur = pop.querySelector('.selx-opt.on');
    if (cur) pop.scrollTop = Math.max(0, cur.offsetTop - pop.clientHeight / 2 + cur.offsetHeight / 2);
  }
  function selxBind(sel) {
    if (sel.closest('.selx')) return;
    const wrap = document.createElement('span');
    wrap.className = 'selx'; wrap.dataset.for = sel.id;
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'selx-btn'; btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    const lb = sel.getAttribute('aria-label'); if (lb) btn.setAttribute('aria-label', lb);
    btn.innerHTML = '<span class="selx-txt"></span><i class="selx-caret" aria-hidden="true"></i>';
    wrap.appendChild(btn);
    const rec = { sel: sel, wrap: wrap, btn: btn, txt: btn.querySelector('.selx-txt') };
    SELX.push(rec);
    selxSyncOne(rec);
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (SELX_OPEN === rec) selxClose(); else selxOpen(rec); });
    btn.addEventListener('keydown', e => {
      if (SELX_OPEN !== rec) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selxOpen(rec); }
        return;
      }
      const opts = SELX_POP ? SELX_POP.querySelectorAll('.selx-opt') : [];
      if (!opts.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        SELX_IDX = e.key === 'ArrowDown' ? Math.min(opts.length - 1, SELX_IDX + 1) : Math.max(0, SELX_IDX - 1);
        selxMark();
      } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opts[SELX_IDX].click(); }
      else if (e.key === 'Escape') { e.preventDefault(); selxClose(true); }
      else if (e.key === 'Tab') selxClose(false);
    });
    sel.addEventListener('change', () => selxSyncOne(rec));
  }
  function enhanceFilterSelects() {
    $$('#filterbar select').forEach(selxBind);
    document.addEventListener('mousedown', e => {
      if (!SELX_OPEN) return;
      if (e.target.closest('#selxPop') || e.target.closest('.selx.open')) return;
      selxClose();
    }, true);
    window.addEventListener('scroll', e => {
      if (!SELX_OPEN) return;
      const t = e.target;
      if (t && t.nodeType === 1 && t.id === 'selxPop') return; // 列表内部滚动不算
      selxClose();
    }, { capture: true, passive: true });
    window.addEventListener('resize', () => { if (SELX_OPEN) selxClose(); });
    syncSelx();
  }

  function updateRangeUI(prefix) {
    const cond = $('#' + prefix + 'Cond').value;
    const ctl = $('#' + prefix + 'Ctl');
    const a = $('#' + prefix + 'A'), b = $('#' + prefix + 'B'), to = $('#' + prefix + 'To');
    const unit = $('#' + prefix + 'Unit');
    const showA = cond === 'le' || cond === 'ge' || cond === 'between';
    const showB = cond === 'between';
    a.classList.toggle('hide', !showA); b.classList.toggle('hide', !showB); to.classList.toggle('hide', !showB);
    if (unit) { unit.classList.toggle('hide', !showA); const uw = unit.closest('.selx'); if (uw) uw.classList.toggle('hide', !showA); }
    ctl.classList.toggle('range-2', showB);
  }
  function setRangeState(prefix) {
    state[prefix + 'Cond'] = $('#' + prefix + 'Cond').value;
    state[prefix + 'A'] = $('#' + prefix + 'A').value;
    state[prefix + 'B'] = $('#' + prefix + 'B').value;
    state[prefix + 'Unit'] = $('#' + prefix + 'Unit').value;
    updateRangeUI(prefix);
  }
  function updateCompHint() {
    const el = $('#compHint'), op = $('#compOpen');
    if (state.comp !== null) {
      const c = COMPS[state.comp];
      el.textContent = '已选：' + c.start + ' · ' + c.country.zh; el.classList.add('show');
      if (op) { op.href = c.url; op.textContent = (c.src === 'cubing' ? 'cubing' : 'WCA') + ' ↗'; op.style.display = 'inline-flex'; op.title = c.name; }
    } else {
      el.textContent = ''; el.classList.remove('show');
      if (op) { op.style.display = 'none'; op.removeAttribute('href'); }
    }
  }
  function syncControls() {
    $('#fFrom').value = state.from; $('#fTo').value = state.to;
    $('#fContinent').value = state.cont;
    rebuildCountrySelect();
    $('#fCountry').value = String(state.ctry);
    const ci = $('#fComp');
    ci.value = state.comp !== null ? COMPS[state.comp].name : '';
    $('#compWrap').classList.toggle('has-value', !!ci.value);
    updateCompHint(); $('#fEvent').value = state.event;
    $$('#roundSeg button').forEach(b => b.classList.toggle('active', b.dataset.round === state.round));
    $('#fFormat').value = state.format; $('#fCum').value = state.cum;
    ['cut', 'tl'].forEach(p => {
      $('#' + p + 'Cond').value = state[p + 'Cond']; $('#' + p + 'A').value = state[p + 'A']; $('#' + p + 'B').value = state[p + 'B'];
      $('#' + p + 'Unit').value = state[p + 'Unit'];
      updateRangeUI(p);
    });
  }
  function syncLocalUI() {
    $('#cmpYear').value = cmp.year;
    $$('#cmpRound button').forEach(b => b.classList.toggle('active', b.dataset.round === cmp.round));
    $$('#corrYSeg button').forEach(b => b.classList.toggle('active', b.dataset.y === corr.y));
    $$('#evoMetricSeg button').forEach(b => b.classList.toggle('active', b.dataset.metric === evoMetric));
    $$('#evoMetricSeg2 button').forEach(b => b.classList.toggle('active', b.dataset.m === evo.metric));
    if ($('#evTrendSel')) $('#evTrendSel').value = evTrendEv;
  }

  /* ================= KPI ================= */
  function renderKpis(rows) {
    const evObj = EV[state.event];
    $('#phEvent').textContent = evObj.zh;
    $('#phScope').textContent = state.ctry >= 0 ? CT[state.ctry].zh : (state.cont ? CONT.find(c => c.key === state.cont).zh : '全球');
    const compSet = new Set(), ctrySet = new Set();
    let tlN = 0, cutN = 0; const tlArr = [], tcutArr = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]; compSet.add(r.comp); ctrySet.add(r.ctry);
      if (r.tl !== null) { tlN++; tlArr.push(r.tl); }
      if (r.cut !== null) { cutN++; if (r.isTimeCut) tcutArr.push(r.cut); }
    }
    const mTl = median(tlArr), mCut = median(tcutArr);
    countUp($('#kpiComps'), fmtInt(compSet.size));
    $('#kpiCompsSub').innerHTML = rows.length ? ('覆盖 <b>' + ctrySet.size + '</b> 个国家 / 地区') : '当前筛选无比赛';
    countUp($('#kpiRows'), fmtInt(rows.length));
    $('#kpiRowsSub').innerHTML = '口径：<b>' + esc(evObj.zh) + '</b> · ' + ROUND_LABEL[state.round] + (state.format ? ' · ' + esc(FMT[state.format] ? FMT[state.format].zh : state.format) : '') +
      ' <span class="kpi-of">· 占全库 ' + fmtInt(META.totalRounds) + ' 轮的 ' + (META.totalRounds ? (rows.length / META.totalRounds * 100).toFixed(rows.length / META.totalRounds < 0.01 ? 1 : 0) + '%' : '0%') + '</span>';
    countUp($('#kpiTl'), rows.length ? pct(tlN / rows.length, 1) : '—');
    $('#kpiTlSub').innerHTML = rows.length ? ('<b>' + fmtInt(tlN) + '</b> 条有时限' + (mTl !== null ? ' · 中位 <b>' + fmtTime(mTl) + '</b>' : '')) : '—';
    countUp($('#kpiCut'), rows.length ? pct(cutN / rows.length, 1) : '—');
    $('#kpiCutSub').innerHTML = rows.length ? ('<b>' + fmtInt(cutN) + '</b> 条有及格线' + (mCut !== null ? ' · 时间类中位 <b>' + fmtTime(mCut) + '</b>' : '')) : '—';
    countUp($('#kpiCtry'), fmtInt(ctrySet.size));
    $('#kpiCtrySub').innerHTML = '全球共 <b>' + META.nCountriesWithComps + '</b> 个有赛事国家 / 地区';
    $('#filterSummary').innerHTML = esc(evObj.zh) + ' · 命中 <b>' + fmtInt(rows.length) + '</b> 轮 · <b>' + fmtInt(compSet.size) + '</b> 场';
  }

  /* ================= overview ================= */
  function insightHtml(dot, label, value, sub, vcolor) {
    return '<div class="insight"><div class="i-label"><span class="i-dot" style="background:' + dot + '"></span>' + label + '</div>' +
      '<div class="i-value"' + (vcolor ? ' style="color:' + vcolor + '"' : '') + '>' + value + '</div>' +
      '<div class="i-sub">' + sub + '</div></div>';
  }
  function renderInsights(rows, base) {
    // per-year first-round medians & coverage from base (ignores threshold conditions)
    const ym = new Map();
    for (const r of base) {
      if (r.rno !== 1) continue;
      const y = +r.yr; let o = ym.get(y);
      if (!o) { o = { n: 0, tl: [], cut: 0, cutArr: [] }; ym.set(y, o); }
      o.n++;
      if (r.tl !== null) o.tl.push(r.tl);
      if (r.cut !== null) { o.cut++; if (r.isTimeCut) o.cutArr.push(r.cut); }
    }
    const tlYears = Array.from(ym.keys()).filter(y => ym.get(y).tl.length >= 12).sort((a, b) => a - b);
    let h1 = insightHtml(C.blue, '首轮的还原时限中位', '—', '当前范围样本不足');
    if (tlYears.length) {
      const y0 = tlYears[0], y1 = tlYears[tlYears.length - 1];
      const v0 = median(ym.get(y0).tl), v1 = median(ym.get(y1).tl);
      const d = chg(v0, v1);
      const w = d === null ? '' : (Math.abs(d) < 0.5 ? '基本没变' : (d < 0 ? '缩短 ' : '放宽 ') + Math.abs(d).toFixed(0) + '%');
      h1 = insightHtml(C.blue, '首轮的还原时限中位', fmtTime(v1), y0 + ' 年 ' + fmtTime(v0) + ' → ' + y1 + ' 年 ' + fmtTime(v1) + (w ? ' · <b>' + w + '</b>' : ''), C.blue);
    }
    let h2 = insightHtml(C.orange, '首轮写及格线的比例', '—', '样本不足');
    const covYears = Array.from(ym.keys()).filter(y => ym.get(y).n >= 20).sort((a, b) => a - b);
    if (covYears.length) {
      const y0 = covYears[0], y1 = covYears[covYears.length - 1];
      const s0 = ym.get(y0).cut / ym.get(y0).n, s1 = ym.get(y1).cut / ym.get(y1).n;
      h2 = insightHtml(C.orange, '首轮写及格线的比例', pct(s1), y0 + ' 年 ' + pct(s0) + ' → ' + y1 + ' 年 ' + pct(s1), C.orange);
    }
    // correlation on current rows (normalized tl vs competition participants)
    const xs = [], ys = [];
    for (const r of rows) {
      if (r.tl === null) continue;
      const p = COMPS[r.comp].parts; if (!p) continue;
      const ref = REF.tl.get(r.ev + '|' + r.yr); if (!ref) continue;
      xs.push(Math.log(p)); ys.push(Math.log(r.tl / ref * 100));
    }
    const rr = xs.length >= 30 ? pearson(xs, ys) : null;
    let h3;
    if (rr === null) h3 = insightHtml(C.green, '人多，门槛就更严吗？', '—', '样本不足 30 条');
    else {
      const ar = Math.abs(rr);
      const word = ar < 0.08 ? '看不出关系' : ar < 0.15 ? '关系很弱' : ar < 0.3 ? '有点关系' : ar < 0.45 ? '中等关系' : '关系明显';
      const dir = rr < 0 ? '人越多，时限越短（更严）' : '人越多，时限越长（更松）';
      h3 = insightHtml(C.green, '人多，门槛就更严吗？', word, (ar < 0.08 ? '方向偏' + (rr < 0 ? '严' : '松') + '，但幅度可忽略' : dir) + ' · r = ' + fmtR(rr) + ' · ' + fmtInt(xs.length) + ' 条', ar < 0.15 ? C.ink : (rr < 0 ? C.red : C.green));
    }
    // first vs final time limit pairs
    let same = 0, strict = 0, loose = 0;
    const pm = new Map();
    for (const r of base) {
      if (r.tl === null || r.tot < 2) continue;
      const k = r.comp * 32 + r.ei; let o = pm.get(k);
      if (!o) { o = { f: null, l: null }; pm.set(k, o); }
      if (r.rno === 1) o.f = r.tl; else if (r.rno === r.tot) o.l = r.tl;
    }
    pm.forEach(o => { if (o.f === null || o.l === null) return; if (o.l === o.f) same++; else if (o.l < o.f) strict++; else loose++; });
    const totP = same + strict + loose;
    const h4 = totP ? insightHtml(C.purple, '初赛和决赛的时限一样吗？', pct(same / totP), '一样 ' + pct(same / totP) + ' · 决赛更严 ' + pct(strict / totP) + ' · 更松 ' + pct(loose / totP) + ' · ' + fmtInt(totP) + ' 对', C.purple)
      : insightHtml(C.purple, '初赛和决赛的时限一样吗？', '—', '没有可对比的场次');
    $('#ovInsights').innerHTML = h1 + h2 + h3 + h4;
  }

  // 各项目首轮中位：每次只画一种门槛（跟上方「还原时限 / 及格线」开关），横条末端写实际数值
  function renderEventMedians(rows) {
    const isCut = evoMetric === 'cut';
    const groups = new Map();
    rows.forEach(r => {
      if (r.cat !== 'official') return; // 只排现行官方项目，已退役的魔板等不混进来
      const v = isCut ? (r.isTimeCut ? r.cut : null) : r.tl;
      let o = groups.get(r.ev); if (!o) { o = { ev: r.ev, n: 0, vals: [] }; groups.set(r.ev, o); }
      o.n++; if (v !== null) o.vals.push(v);
    });
    let arr = Array.from(groups.values()).map(o => ({ ev: o.ev, n: o.n, nv: o.vals.length, med: o.vals.length ? median(o.vals) : null }))
      .filter(o => o.med !== null);
    if (!arr.length) {
      emptyChart('chartEventMedians', isCut ? '当前筛选下没有项目具备时间类及格线记录' : '当前筛选下没有项目具备还原时限记录');
      setTake('chartEventMedians', '');
      return;
    }
    arr.sort((a, b) => b.med - a.med || b.nv - a.nv);
    if (arr.length >= 2) {
      const hi = arr[0], lo = arr[arr.length - 1];
      setTake('chartEventMedians', '首轮中位' + (isCut ? '及格线' : '时限') + '最长的是 <b>' + esc(EV[hi.ev].zh) + '</b>（' + fmtTime(hi.med) + '），最短的是 <b>' + esc(EV[lo.ev].zh) + '</b>（' + fmtTime(lo.med) + '）。' +
        (isCut ? '及格线只算时间类（最少步、多盲按步数 / 分数计）；' : '') + '各项目用时差别很大，更值得比较的是同一个项目在不同年份的变化（看下面那张折线）。');
    } else setTake('chartEventMedians', '');
    setChartHeight('chartEventMedians', Math.max(300, arr.length * 26 + 76));
    const color = isCut ? C.orange : C.blue;
    setOpt('chartEventMedians', {
      animationDuration: 520, animationEasing: 'cubicOut',
      grid: { left: 96, right: 82, top: 14, bottom: 40 },
      tooltip: baseTooltip({
        trigger: 'item',
        formatter: p => {
          const o = p.data.info;
          return '<b>' + esc(EV[o.ev].zh) + '</b>　<span style="color:#57647a">' + fmtInt(o.n) + ' 条首轮</span><br>' +
            '中位' + (isCut ? '及格线' : '还原时限') + '：<b style="color:' + (isCut ? '#c96a0a' : '#2f6feb') + '">' + fmtTime(o.med) + '</b> <span style="color:#57647a">（' + fmtInt(o.nv) + ' 条有数值）</span>';
        }
      }),
      xAxis: baseAxis({ type: 'log', logBase: 10, axisLabel: { color: C.muted, fontSize: 10, formatter: v => axisTime(v), fontFamily: FONT } }),
      yAxis: baseAxis({ type: 'category', data: arr.map(o => EV[o.ev].zh), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 700, fontFamily: FONT }, splitLine: { show: false } }),
      series: [{
        type: 'bar', barWidth: 13,
        data: arr.map(o => ({ value: +(o.med / 100).toFixed(1), info: o, itemStyle: { color: isCut ? gradH('#f7b267', C.orange) : gradH('#8fb3f7', C.blue), borderRadius: [0, 5, 5, 0] } })),
        emphasis: { itemStyle: { color: isCut ? '#b4531a' : '#1e4fb0' } },
        label: { show: true, position: 'right', fontSize: 11, fontWeight: 700, color: isCut ? '#b4531a' : '#1e4fb0', fontFamily: FONT, formatter: p => fmtSec(p.value) }
      }]
    });
  }

  function renderCover(base) {
    const ym = new Map();
    for (const r of base) {
      if (r.rno !== 1) continue;
      const y = +r.yr; let o = ym.get(y);
      if (!o) { o = { n: 0, tl: 0, cut: 0 }; ym.set(y, o); }
      o.n++; if (r.tl !== null) o.tl++; if (r.cut !== null) o.cut++;
    }
    const years = Array.from(ym.keys()).filter(y => ym.get(y).n >= 20).sort((a, b) => a - b);
    if (years.length < 2) { emptyChart('chartCover', '样本不足，无法计算覆盖率'); setTake('chartCover', ''); return; }
    const tlP = years.map(y => +(ym.get(y).tl / ym.get(y).n * 100).toFixed(1));
    const cutP = years.map(y => +(ym.get(y).cut / ym.get(y).n * 100).toFixed(1));
    const yr = pickRangeYears(years), fi = years.indexOf(yr.first), li = years.indexOf(yr.last);
    setTake('chartCover', '<b>' + yr.last + '</b> 年首轮里，<b>' + tlP[li].toFixed(0) + '%</b> 写了还原时限、<b>' + cutP[li].toFixed(0) + '%</b> 写了及格线；' + yr.first + ' 年分别是 ' + tlP[fi].toFixed(0) + '% 和 ' + cutP[fi].toFixed(0) + '%。');
    const area = (c1, c2) => new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: c1 }, { offset: 1, color: c2 }]);
    setOpt('chartCover', {
      animationDuration: 650,
      legend: legendBase({ left: 'center', right: 'auto', data: ['写了还原时限', '写了及格线'], itemGap: 18 }),
      grid: { left: 46, right: 26, top: 40, bottom: 38 },
      tooltip: baseTooltip({
        trigger: 'axis',
        formatter: ps => {
          const i = ps[0].dataIndex, y = years[i], o = ym.get(y);
          return '<b>' + y + ' 年 · 首轮 ' + fmtInt(o.n) + ' 条</b><br>写了还原时限：<b style="color:#2f6feb">' + pct(o.tl / o.n) + '</b>（' + fmtInt(o.tl) + ' 条）<br>写了及格线：<b style="color:#c96a0a">' + pct(o.cut / o.n) + '</b>（' + fmtInt(o.cut) + ' 条）';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: years.map(String), boundaryGap: false, axisLabel: { color: C.muted, fontSize: 10, interval: 'auto', rotate: 40, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: 0, max: 100, name: '写了门槛的轮次占比', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      series: [
        { name: '写了还原时限', type: 'line', data: tlP, smooth: true, symbol: 'circle', symbolSize: 6, lineStyle: { color: C.blue, width: 2.6 }, itemStyle: { color: C.blue, borderColor: '#fff', borderWidth: 1.2 }, areaStyle: { color: area('rgba(47,111,235,.22)', 'rgba(47,111,235,.02)') } },
        { name: '写了及格线', type: 'line', data: cutP, smooth: true, symbol: 'circle', symbolSize: 6, lineStyle: { color: C.orange, width: 2.6 }, itemStyle: { color: C.orange, borderColor: '#fff', borderWidth: 1.2 }, areaStyle: { color: area('rgba(240,140,26,.2)', 'rgba(240,140,26,.02)') } }
      ]
    });
  }

  // 及格线是时限的几成：把「及格线 ÷ 时限」分档数一数，普通柱状图
  function renderRatioHist(rows) {
    const pts = rows.filter(r => r.isTimeCut && r.cut !== null && r.tl !== null && r.tl > 0);
    $('#scatterCount').textContent = fmtInt(pts.length) + ' 轮';
    if (!pts.length) { emptyChart('chartRatioHist', '当前筛选下没有同时录有及格线和还原时限的轮次'); setTake('chartRatioHist', ''); return; }
    const BK = [
      { label: '不到 20%', hi: 0.2, color: '#f7b267' },
      { label: '20%–40%', hi: 0.4, color: '#f5a04b' },
      { label: '40%–60%', hi: 0.6, color: C.orange },
      { label: '60%–80%', hi: 0.8, color: '#d97a17' },
      { label: '80%–100%', hi: 1.0, color: '#b4531a' },
      { label: '超过 100%', hi: Infinity, color: '#9aa8bc' }
    ];
    const cnt = BK.map(() => 0), ratios = [];
    for (const r of pts) {
      const q = r.cut / r.tl; ratios.push(q);
      let k = 0; while (k < BK.length - 1 && q >= BK[k].hi) k++;
      cnt[k]++;
    }
    const total = pts.length;
    ratios.sort((a, b) => a - b);
    const med = quantileSorted(ratios, .5);
    const half = ratios.filter(v => v < 0.5).length;
    let topI = 0; for (let i = 1; i < cnt.length; i++) if (cnt[i] > cnt[topI]) topI = i;
    setTake('chartRatioHist', '同时写了及格线和还原时限的 <b>' + fmtInt(total) + '</b> 轮里，及格线中位是时限的 <b>' + (med * 100).toFixed(0) + '%</b>；' +
      pct(half / total, 0) + ' 的比赛及格线不到时限的一半；最常见的一档是 <b>' + BK[topI].label + '</b>（占 ' + pct(cnt[topI] / total, 0) + '）。');
    const shares = cnt.map(c => +(c / total * 100).toFixed(1));
    const yMax = Math.max(10, Math.ceil(Math.max.apply(null, shares) / 10) * 10);
    setOpt('chartRatioHist', {
      animationDuration: 550, animationEasing: 'cubicOut',
      grid: { left: 50, right: 18, top: 30, bottom: 40 },
      tooltip: baseTooltip({
        trigger: 'item',
        formatter: p => {
          const i = p.dataIndex, c = cnt[i];
          return '<b>及格线 = 时限的 ' + BK[i].label + '</b><br>' + fmtInt(c) + ' 轮 · 占 <b>' + pct(c / total, 1) + '</b>';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: BK.map(b => b.label), axisLabel: { color: C.ink2, fontSize: 11, interval: 0, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: 0, max: yMax, name: '占多少比赛', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      series: [{
        type: 'bar', barWidth: '46%', data: shares.map((v, i) => ({ value: v, itemStyle: { color: BK[i].color, borderRadius: [6, 6, 0, 0] } })),
        emphasis: { itemStyle: { color: '#b4531a' } },
        label: { show: true, position: 'top', fontSize: 11, fontWeight: 700, color: C.ink2, fontFamily: FONT, formatter: p => (p.value >= 10 ? Math.round(p.value) : p.value.toFixed(1)) + '%' }
      }]
    });
  }

  // 当前范围里及格线占比不高时，提示哪些项目更常设及格线（三阶几乎不设，用户容易以为「没统计出来」）
  function cutShareHint(rows) {
    if (!EV_CUT_ALL) return '';
    const n = rows.length; if (!n) return '';
    let cutN = 0; for (const r of rows) if (r.cut !== null) cutN++;
    if (cutN / n >= 0.15) return '';
    const tops = Object.keys(EV_CUT_ALL).filter(id => EV[id].cat === 'official' && EV_CUT_ALL[id].n >= 300)
      .sort((a, b) => EV_CUT_ALL[b].share - EV_CUT_ALL[a].share).slice(0, 3);
    if (!tops.length) return '';
    return ' <span class="take-src">' + (state.event === '333' ? '三阶几乎不设及格线（WCA 惯例），能统计的轮次本来就少；' : '写及格线的轮次本来就少；') + '全库首轮里更常见的是 ' +
      tops.map(id => esc(EV[id].zh) + ' ' + (EV_CUT_ALL[id].share * 100).toFixed(0) + '%').join('、') + '（可在上方「项目」切换查看）。</span>';
  }

  // 四类门槛写法：一条 100% 堆叠横条，比环形图更直观
  function renderCutMix(rows) {
    let both = 0, tlOnly = 0, cutOnly = 0, none = 0, cutAny = 0;
    for (const r of rows) {
      const hT = r.tl !== null, hC = r.cut !== null;
      if (hT && hC) both++; else if (hT) tlOnly++; else if (hC) cutOnly++; else none++;
      if (hC) cutAny++;
    }
    const total = rows.length;
    if (!total) { emptyChart('chartCutMix', '当前筛选下没有轮次'); setTake('chartCutMix', ''); return; }
    setTake('chartCutMix', fmtInt(total) + ' 轮里，<b>' + pct((both + tlOnly) / total, 1) + '</b> 写了还原时限，<b>' + pct((both + cutOnly) / total, 1) + '</b> 写了及格线；两项都写的只有 <b>' + pct(both / total, 1) + '</b>。' + cutShareHint(rows));
    const data = [
      { name: '两项都写了', value: both, pct: both / total, color: C.blue },
      { name: '只写了时限', value: tlOnly, pct: tlOnly / total, color: '#9dbcf5' },
      { name: '只写了及格线', value: cutOnly, pct: cutOnly / total, color: C.orange },
      { name: '两项都没写', value: none, pct: none / total, color: '#cfd8e5' }
    ];
    setOpt('chartCutMix', {
      animationDuration: 600, animationEasing: 'cubicOut',
      legend: { bottom: 4, left: 'center', itemWidth: 12, itemHeight: 12, itemGap: 14, icon: 'roundRect', textStyle: { color: C.ink2, fontSize: 12, fontFamily: FONT }, formatter: n => { const d = data.find(x => x.name === n); return n + '　' + (d ? fmtInt(d.value) + ' 轮（' + pct(d.pct, 0) + '）' : ''); } },
      grid: { left: 14, right: 14, top: '44%', bottom: 58, containLabel: false },
      graphic: [
        { type: 'text', left: 'center', top: '9%', style: { text: pct(cutAny / total, 1), fill: C.orange, fontSize: 36, fontWeight: 700, fontFamily: FONT, textAlign: 'center' } },
        { type: 'text', left: 'center', top: '25%', style: { text: '的轮次写了及格线（共 ' + fmtInt(cutAny) + ' 轮）', fill: C.muted, fontSize: 12.5, fontFamily: FONT, textAlign: 'center' } }
      ],
      tooltip: baseTooltip({ trigger: 'item', formatter: p => '<b>' + p.seriesName + '</b><br>' + fmtInt(p.value) + ' 轮 · 占 <b>' + pct(p.value / total, 1) + '</b>' }),
      xAxis: { type: 'value', max: total, show: false },
      yAxis: { type: 'category', data: ['当前筛选'], show: false },
      series: data.map((d, i) => ({
        name: d.name, type: 'bar', stack: 'mix', barWidth: 44, data: [d.value],
        itemStyle: { color: d.color, borderRadius: i === 0 ? [7, 0, 0, 7] : i === 3 ? [0, 7, 7, 0] : 0 },
        emphasis: { focus: 'series' },
        label: { show: true, color: d.name === '只写了时限' || d.name === '两项都没写' ? C.ink : '#fff', fontSize: 11.5, fontWeight: 700, fontFamily: FONT, formatter: p => p.value / total >= 0.06 ? d.name + ' ' + pct(p.value / total, 0) : '' }
      }))
    });
  }

  function renderRatioTrend(base) {
    const ym = new Map();
    for (const r of base) {
      if (r.rno !== 1 || !r.isTimeCut || r.cut === null || r.tl === null || r.tl <= 0) continue;
      const y = +r.yr; let a = ym.get(y); if (!a) { a = []; ym.set(y, a); } a.push(r.cut / r.tl);
    }
    const years = Array.from(ym.keys()).filter(y => ym.get(y).length >= 5).sort((a, b) => a - b);
    if (years.length < 2) { emptyChart('chartRatio', '样本不足：至少需要两个年份各有 5 场以上同时录有及格线与时限'); setTake('chartRatio', ''); return; }
    const med = [], lo = [], band = [], ns = [], all = [];
    years.forEach(y => {
      const a = ym.get(y).sort((x, z) => x - z); for (const v of a) all.push(v);
      const q1 = quantileSorted(a, .25) * 100, q2 = quantileSorted(a, .5) * 100, q3 = quantileSorted(a, .75) * 100;
      lo.push(+q1.toFixed(1)); band.push(+(q3 - q1).toFixed(1)); med.push(+q2.toFixed(1)); ns.push(a.length);
    });
    all.sort((x, z) => x - z);
    const allMed = quantileSorted(all, .5) * 100;
    const usable = years.map((y, i) => ({ y: y, i: i, n: ns[i] })).filter(o => o.n >= 10 && o.y <= 2026);
    const pool = usable.length >= 2 ? usable : years.map((y, i) => ({ y: y, i: i, n: ns[i] }));
    const rA = pool[0], rB = pool[pool.length - 1];
    let ratioTake = '<b>' + rB.y + '</b> 年及格线中位是时限的 <b>' + med[rB.i].toFixed(0) + '%</b>（中间一半比赛在 ' + lo[rB.i].toFixed(0) + '%–' + (lo[rB.i] + band[rB.i]).toFixed(0) + '% 之间）';
    if (rA.i !== rB.i) {
      const d = med[rB.i] - med[rA.i];
      ratioTake += '；' + rA.y + ' 年是 ' + med[rA.i].toFixed(0) + '%，' + (Math.abs(d) < 1 ? '之后基本没变' : (d < 0 ? '后来收紧了 ' + Math.abs(d).toFixed(0) + ' 个百分点' : '后来放宽了 ' + d.toFixed(0) + ' 个百分点'));
    }
    setTake('chartRatio', ratioTake + '。');
    setOpt('chartRatio', {
      animationDuration: 550, animationEasing: 'cubicOut',
      grid: { left: 50, right: 22, top: 30, bottom: 34 },
      tooltip: baseTooltip({
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: ps => {
          const i = ps[0].dataIndex, y = years[i];
          return '<b>' + y + ' 年</b> <span style="color:#57647a">· ' + fmtInt(ns[i]) + ' 场首轮</span><br>' +
            '及格线 ÷ 时限 中位：<b style="color:#c96a0a">' + med[i].toFixed(1) + '%</b><br>' +
            '中间一半比赛：' + lo[i].toFixed(1) + '% ~ ' + (lo[i] + band[i]).toFixed(1) + '%';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: years.map(String), axisLabel: { color: C.muted, fontSize: 10.5, interval: 'auto', rotate: years.length > 14 ? 40 : 0, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: 0, name: '及格线 ÷ 时限', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      series: [{
        name: '中位', type: 'bar', barWidth: '52%', data: med,
        itemStyle: { color: gradV('#f7b267', C.orange), borderRadius: [5, 5, 0, 0] },
        emphasis: { itemStyle: { color: '#c96a0a' } },
        label: { show: years.length <= 16, position: 'top', fontSize: 10.5, fontWeight: 700, color: '#b4531a', fontFamily: FONT, formatter: p => Math.round(p.value) + '%' },
        markLine: { symbol: 'none', silent: true, data: [{ yAxis: +allMed.toFixed(1) }], lineStyle: { color: '#5c6875', type: 'dashed', width: 1.2 }, label: { formatter: '全期 ' + allMed.toFixed(0) + '%', position: 'insideEndTop', color: C.muted, fontSize: 10, fontFamily: FONT } }
      }]
    });
  }

  function renderCutFav(rows) {
    const m = new Map(); let total = 0;
    for (const r of rows) {
      if (!r.isTimeCut || r.cut === null) continue;
      total++;
      let o = m.get(r.cut); if (!o) { o = { cut: r.cut, n: 0, tl: [] }; m.set(r.cut, o); }
      o.n++; if (r.tl !== null) o.tl.push(r.tl);
    }
    const meta = $('#cutFavMeta');
    if (!total) {
      if (meta) meta.textContent = '';
      emptyChart('chartCutFav', '当前筛选下没有时间类及格线');
      setTake('chartCutFav', '');
      return;
    }
    const arr = Array.from(m.values()).sort((a, b) => b.n - a.n || a.cut - b.cut).slice(0, 10).map(o => ({ cut: o.cut, n: o.n, share: o.n / total, tlMed: median(o.tl) }));
    const topShare = arr.reduce((acc, o) => acc + o.n, 0) / total;
    if (meta) meta.textContent = ' · 前 10 个数值合计占 ' + pct(topShare, 0);
    setTake('chartCutFav', '最常填的是 <b>' + fmtTime(arr[0].cut) + '</b>，出现 <b>' + fmtInt(arr[0].n) + '</b> 次（占有及格线轮次的 ' + pct(arr[0].share, 1) + '）；前 10 个数值合计占 <b>' + pct(topShare, 0) + '</b>。');
    setOpt('chartCutFav', {
      animationDuration: 550, animationEasing: 'cubicOut',
      grid: { left: 72, right: 88, top: 10, bottom: 26 },
      tooltip: baseTooltip({
        trigger: 'item',
        formatter: p => {
          const o = p.data.info;
          return '<b>及格线 ' + fmtTime(o.cut) + '</b><br>出现 <b>' + fmtInt(o.n) + '</b> 次 · 占有及格线的 <b>' + pct(o.share, 1) + '</b><br>' +
            (o.tlMed === null ? '' : '这些轮次的中位时限：<b style="color:#2f6feb">' + fmtTime(o.tlMed) + '</b>');
        }
      }),
      xAxis: baseAxis({ type: 'value', axisLabel: { color: C.muted, fontSize: 10, formatter: v => fmtInt(v), fontFamily: FONT } }),
      yAxis: baseAxis({ type: 'category', data: arr.map(o => fmtTime(o.cut)), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
      series: [{
        type: 'bar', barWidth: 11, data: arr.map(o => ({ value: o.n, info: o })),
        itemStyle: { color: gradH(C.orange, '#f7b267'), borderRadius: [0, 4, 4, 0] },
        emphasis: { itemStyle: { color: '#c96a0a' } },
        label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: '#b4531a', fontFamily: FONT, formatter: p => fmtInt(p.value) + ' 次' }
      }]
    });
  }

  function renderOverview() {
    renderInsights(CUR.rows, CUR.base);
    renderRatioHist(CUR.rows);
    renderCutMix(CUR.rows);
    renderRatioTrend(CUR.base);
    renderCutFav(CUR.rows);
    renderCover(CUR.base);
  }

  /* ================= evolution ================= */
  const NICE_STEPS = [1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 300, 600, 900, 1200, 1800, 3600, 7200, 14400, 28800, 86400];
  function niceTimeAxis(range, splits) {
    if (!range) return null;
    const raw = Math.max(range.max - range.min, range.max * 0.04) / (splits || 6);
    let step = NICE_STEPS[NICE_STEPS.length - 1];
    for (let i = 0; i < NICE_STEPS.length; i++) { if (NICE_STEPS[i] >= raw) { step = NICE_STEPS[i]; break; } }
    const min = Math.max(0, Math.floor(range.min / step) * step);
    const max = Math.max(Math.ceil(range.max / step) * step, min + step);
    return { min: min, max: max, interval: step };
  }
  function scopeText() {
    const parts = [];
    parts.push(EV[state.event].zh);
    parts.push(state.ctry >= 0 ? CT[state.ctry].zh : (state.cont ? CONT.find(c => c.key === state.cont).zh : '全球'));
    parts.push(ROUND_LABEL[state.round]);
    parts.push(state.from + ' 至 ' + state.to);
    return parts.join(' · ');
  }
  // 每年一个点：当年这些轮次的门槛中位（某年样本少于 3 条就留空，避免个别比赛带偏）
  function evoYearly(tr) {
    const g = new Map();
    for (const r of tr) {
      const y = +r.yr; let o = g.get(y);
      if (!o) { o = { y: y, n: 0, comps: new Set(), tl: [], cut: [] }; g.set(y, o); }
      o.n++; o.comps.add(r.comp);
      if (r.tl !== null) o.tl.push(r.tl);
      if (r.isTimeCut && r.cut !== null) o.cut.push(r.cut);
    }
    return Array.from(g.values()).sort((a, b) => a.y - b.y).map(o => ({
      y: o.y, n: o.n, comps: o.comps.size,
      tl: o.tl.length >= 3 ? median(o.tl) / 100 : null, tlN: o.tl.length,
      cut: o.cut.length >= 3 ? median(o.cut) / 100 : null, cutN: o.cut.length
    }));
  }

  function renderEvolutionTab() {
    const tr = CUR.rows;
    const arr = tr.length ? evoYearly(tr) : [];
    EVO = { tr: tr, arr: arr };
    renderEvoBox();
    renderEvoFacts();
    if (!tr.length) {
      emptyChart('chartEvoLine', '当前筛选下没有轮次，先放宽日期或地区');
      setTake('chartEvoLine', '');
      $('#evoHint').textContent = '当前筛选下没有数据。';
      return;
    }
    const wantTl = evo.metric !== 'cut';
    const wantCut = evo.metric !== 'tl';
    const tlN = arr.filter(o => o.tl !== null).length, cutN = arr.filter(o => o.cut !== null).length;
    const showTl = wantTl && tlN > 0, showCut = wantCut && cutN > 0;
    if (!showTl && !showCut) {
      const evObj = EV[state.event];
      emptyChart('chartEvoLine', evo.metric === 'cut' ? '当前项目没有时间类及格线记录' : '当前筛选下没有带数值的门槛记录');
      setTake('chartEvoLine', '');
      $('#evoHint').textContent = evObj && evObj.cutUnit !== 'time' && evo.metric === 'cut'
        ? evObj.zh + ' 的及格线按' + (evObj.cutUnit === 'moves' ? '步数' : '多盲编码') + '记录，不画时间折线。'
        : '当前筛选下没有可画的数值。';
      return;
    }
    const years = arr.map(o => String(o.y));
    const series = [], legend = [];
    const maxVals = [];
    function addLine(name, key, color) {
      const data = arr.map(o => o[key]);
      data.forEach(v => { if (v !== null) maxVals.push(v); });
      series.push({
        name: name, type: 'line', data: data, connectNulls: false,
        symbol: 'circle', symbolSize: 7, showSymbol: true,
        lineStyle: { color: color, width: 3, cap: 'round' },
        itemStyle: { color: color, borderColor: '#fff', borderWidth: 2 },
        emphasis: { focus: 'series', scale: 1.4 },
        endLabel: { show: true, color: color, fontSize: 11.5, fontWeight: 700, fontFamily: FONT, formatter: p => (p.value === null || p.value === undefined) ? '' : shortTime(p.value) },
        labelLayout: { moveOverlap: 'shiftY' }
      });
      legend.push(name);
    }
    if (showTl) addLine('还原时限', 'tl', C.blue);
    if (showCut) addLine('及格线', 'cut', C.orange);
    // 结论句：起点年 → 最近完整年（2026 及以前）
    (function () {
      function seg(key, fromYear) {
        const pts = arr.filter(o => o[key] !== null && o.y >= fromYear);
        if (pts.length < 2) return null;
        const ok = pts.filter(o => o.y <= 2026);
        const e = pts[0], l = (ok.length ? ok[ok.length - 1] : pts[pts.length - 1]);
        if (e.y === l.y) return null;
        const d = chg(e[key], l[key]);
        const word = d === null ? '' : (Math.abs(d) < 0.5 ? '基本持平' : (d < 0 ? '缩短 ' : '延长 ') + Math.abs(d).toFixed(0) + '%');
        return { e: e, l: l, word: word };
      }
      const parts = [];
      if (showTl) { const t = seg('tl', 2013); if (t) parts.push('还原时限：<b>' + t.e.y + '</b> 年约 <b>' + fmtSec(t.e.tl) + '</b> → <b>' + t.l.y + '</b> 年约 <b>' + fmtSec(t.l.tl) + '</b>（<b>' + t.word + '</b>）'); }
      if (showCut) { const t = seg('cut', 2005); if (t) parts.push('及格线：<b>' + t.e.y + '</b> 年约 <b>' + fmtSec(t.e.cut) + '</b> → <b>' + t.l.y + '</b> 年约 <b>' + fmtSec(t.l.cut) + '</b>（<b>' + t.word + '</b>）'); }
      if (parts.length) setTake('chartEvoLine', parts.join('；') + '。<span class="take-src">每年取当年中位；某年少于 3 条记录就留空</span>');
      else setTake('chartEvoLine', '');
    })();
    // y 轴：0 起步，按数据最大值取整（时间刻度）
    let yAxis = baseAxis({ type: 'value', min: 0, name: '时间', nameTextStyle: { color: C.muted, fontSize: 11, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => axisTime(v), fontFamily: FONT } });
    if (maxVals.length) {
      const na = niceTimeAxis({ min: 0, max: Math.max.apply(null, maxVals) * 1.08 }, 5);
      if (na) { yAxis.max = na.max; yAxis.interval = na.interval; }
    }
    setOpt('chartEvoLine', {
      animationDuration: 520, animationEasing: 'cubicOut',
      legend: legendBase({ top: 0, left: 'center', right: 'auto', data: legend, itemGap: 18 }),
      grid: { left: 60, right: 66, top: 44, bottom: 40 },
      tooltip: baseTooltip({
        trigger: 'axis',
        formatter: ps => {
          if (!ps || !ps.length) return '';
          const i = ps[0].dataIndex, o = arr[i];
          return '<b>' + o.y + ' 年</b> <span style="color:#57647a">· ' + fmtInt(o.comps) + ' 场 / ' + fmtInt(o.n) + ' 轮</span>' +
            '<div><span style="color:#2f6feb">●</span> 还原时限中位：<b>' + (o.tl === null ? '—（' + o.tlN + ' 条）' : fmtSec(o.tl)) + '</b></div>' +
            '<div><span style="color:#c96a0a">●</span> 及格线中位：<b>' + (o.cut === null ? '—（' + o.cutN + ' 条）' : fmtSec(o.cut)) + '</b></div>';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: years, boundaryGap: false, axisLabel: { color: C.muted, fontSize: 10.5, interval: 'auto', fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: yAxis,
      series: series
    });
    // 图下说明
    let hint = scopeText() + '。图上 ' + arr.length + ' 个年度点（每年一个中位）';
    if (showTl && state.from <= '2013-12-31') hint += '；还原时限 2013 年起才系统记录，蓝线从 2013 年开始';
    if (wantCut && !showCut) hint += '；当前筛选下没有时间类及格线记录（及格线只设在初赛，很多比赛不设）';
    if (showCut && cutN < arr.length * 0.5) hint += '；只有 ' + cutN + ' 个年份有及格线记录，橙线在这些年份才有点';
    if (evo.metric === 'cut') hint += '；及格线只画时间类，最少步与多盲不计';
    $('#evoHint').textContent = hint + '。';
  }

  // 每年有多少比例的轮次写了门槛：两根柱子（%），替代原来的箱线图
  function renderEvoBox() {
    const tr = EVO.tr;
    const byYear = new Map();
    for (const r of tr) {
      const y = +r.yr; let o = byYear.get(y);
      if (!o) { o = { n: 0, tl: 0, cut: 0 }; byYear.set(y, o); }
      o.n++; if (r.tl !== null) o.tl++; if (r.cut !== null) o.cut++;
    }
    const years = Array.from(byYear.keys()).filter(y => byYear.get(y).n >= 5).sort((a, b) => a - b);
    if (!years.length) { emptyChart('chartEvoBox', '当前筛选下没有足够的年度样本'); setTake('chartEvoBox', ''); return; }
    const tlP = years.map(y => +(byYear.get(y).tl / byYear.get(y).n * 100).toFixed(1));
    const cutP = years.map(y => +(byYear.get(y).cut / byYear.get(y).n * 100).toFixed(1));
    const yr = pickRangeYears(years);
    const fi = yr ? years.indexOf(yr.first) : 0, li = yr ? years.indexOf(yr.last) : years.length - 1;
    setTake('chartEvoBox', '<b>' + years[li] + '</b> 年的轮次里，<b>' + tlP[li].toFixed(0) + '%</b> 写了还原时限、<b>' + cutP[li].toFixed(0) + '%</b> 写了及格线；' + (fi !== li ? (years[fi] + ' 年分别是 ' + tlP[fi].toFixed(0) + '% 和 ' + cutP[fi].toFixed(0) + '%。') : ''));
    setOpt('chartEvoBox', {
      animationDuration: 520, animationEasing: 'cubicOut',
      legend: legendBase({ top: 0, left: 'center', right: 'auto', data: ['写了还原时限', '写了及格线'], itemGap: 16 }),
      grid: { left: 46, right: 18, top: 36, bottom: 42 },
      tooltip: baseTooltip({
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: ps => {
          const i = ps[0].dataIndex, y = years[i], o = byYear.get(y);
          return '<b>' + y + ' 年 · 共 ' + fmtInt(o.n) + ' 轮</b><br>写了还原时限：<b style="color:#2f6feb">' + pct(o.tl / o.n, 1) + '</b>（' + fmtInt(o.tl) + ' 轮）<br>写了及格线：<b style="color:#c96a0a">' + pct(o.cut / o.n, 1) + '</b>（' + fmtInt(o.cut) + ' 轮）';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: years.map(String), axisLabel: { color: C.muted, fontSize: 10, interval: 'auto', rotate: years.length > 14 ? 40 : 0, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: 0, max: 100, interval: 25, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      series: [
        { name: '写了还原时限', type: 'bar', data: tlP, barWidth: years.length > 14 ? 8 : 12, itemStyle: { color: C.blue, borderRadius: [3, 3, 0, 0] }, emphasis: { itemStyle: { color: '#1e4fb0' } }, label: { show: years.length <= 12, position: 'top', fontSize: 10, color: C.blue, fontFamily: FONT, formatter: p => p.value.toFixed(0) + '%' } },
        { name: '写了及格线', type: 'bar', data: cutP, barWidth: years.length > 14 ? 8 : 12, itemStyle: { color: C.orange, borderRadius: [3, 3, 0, 0] }, emphasis: { itemStyle: { color: '#b4531a' } }, label: { show: years.length <= 12, position: 'top', fontSize: 10, color: '#b4531a', fontFamily: FONT, formatter: p => p.value.toFixed(0) + '%' } }
      ]
    });
  }

  function renderEvoFacts() {
    const tr = EVO.tr;
    const el = $('#evoFacts');
    if (!tr.length) { el.innerHTML = '<div class="qr-item"><div class="q-label">当前筛选</div><div class="q-value">—</div><div class="q-sub">没有轮次记录</div></div>'; return; }
    const comps = new Set(), tls = [], cuts = [];
    let cutRows = 0, tcutRows = 0;
    for (const r of tr) {
      comps.add(r.comp);
      if (r.tl !== null) tls.push(r.tl);
      if (r.cut !== null) { cutRows++; if (r.isTimeCut) { tcutRows++; cuts.push(r.cut); } }
    }
    const sorted = tr.slice().sort((a, b) => a.di - b.di || a.comp - b.comp || a.rno - b.rno);
    const k = Math.max(3, Math.floor(sorted.length * 0.3));
    function earlyLate(vals) {
      const a = vals.filter(v => v !== null);
      if (a.length < 9) return null;
      const kk = Math.max(3, Math.floor(a.length * 0.3));
      const e = median(a.slice(0, kk)), l = median(a.slice(a.length - kk));
      const d = chg(e, l);
      return { e: e, l: l, d: d };
    }
    const tlSorted = sorted.map(r => r.tl);
    const cutSorted = sorted.map(r => (r.isTimeCut ? r.cut : null));
    const chTl = earlyLate(tlSorted), chCut = earlyLate(cutSorted);
    function deltaChip(d, isCut) {
      if (d === null) return '<span class="chip gray">样本不足</span>';
      if (Math.abs(d) < 0.5) return '<span class="chip gray">基本持平</span>';
      const txt = (d < 0 ? (isCut ? '收紧 ' : '缩短 ') : (isCut ? '放宽 ' : '延长 ')) + Math.abs(d).toFixed(0) + '%';
      return '<span class="chip ' + (d < 0 ? 'red' : 'green') + '">' + txt + '</span>';
    }
    const mTl = median(tls), mCut = median(cuts);
    el.innerHTML =
      '<div class="qr-item"><div class="q-label">覆盖比赛</div><div class="q-value">' + fmtInt(comps.size) + ' 场</div><div class="q-sub"><b>' + fmtInt(tr.length) + '</b> 条轮次</div></div>' +
      '<div class="qr-item"><div class="q-label">还原时限中位</div><div class="q-value" style="color:' + C.blue + '">' + fmtTime(mTl) + '</div><div class="q-sub">' + (chTl ? '早期 ' + fmtTime(chTl.e) + ' → 近期 ' + fmtTime(chTl.l) + ' ' + deltaChip(chTl.d, false) : '样本不足 9 条') + '</div></div>' +
      '<div class="qr-item"><div class="q-label">及格线中位（时间类）</div><div class="q-value" style="color:' + C.orange + '">' + fmtTime(mCut) + '</div><div class="q-sub">' + (chCut ? '早期 ' + fmtTime(chCut.e) + ' → 近期 ' + fmtTime(chCut.l) + ' ' + deltaChip(chCut.d, true) : '样本不足 9 条') + '</div></div>' +
      '<div class="qr-item"><div class="q-label">设了及格线的轮次</div><div class="q-value" style="color:' + C.green + '">' + pct(cutRows / tr.length, 1) + '</div><div class="q-sub">时间类 <b>' + fmtInt(tcutRows) + '</b> 条 · 含步数 / 多盲编码 <b>' + fmtInt(cutRows - tcutRows) + '</b> 条</div></div>';
  }

  /* ================= 03 COUNTRY ================= */
  const CMP_ROUND_LABEL = { first: '初赛', final: '决赛', all: '全部轮次' };
  const CMP_COLORS = ['#2f6feb', '#f08c1a', '#20b561', '#a167f1', '#e54b52', '#00a7a7'];
  function gradH(c1, c2) { return new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: c1 }, { offset: 1, color: c2 }]); }
  function gradV(c1, c2) { return new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: c1 }, { offset: 1, color: c2 }]); }

  function initCompareControls() {
    const years = []; for (let y = 2027; y >= 2003; y--) years.push(String(y));
    $('#cmpYear').innerHTML = years.map(y => '<option value="' + y + '">' + y + ' 年</option>').join('');
    $('#cmpYear').value = cmp.year;
    if (!cmp.ctries || !cmp.ctries.length) {
      cmp.ctries = CT.filter(c => CTOT[c.idx]).sort((a, b) => CTOT[b.idx][0] - CTOT[a.idx][0]).slice(0, 5).map(c => c.idx);
    }
    const rowsCtry = CT.filter(c => CTRY_ROW_COUNT[c.idx]).sort((a, b) => {
      const ta = CTOT[a.idx] ? CTOT[a.idx][0] : 0, tb = CTOT[b.idx] ? CTOT[b.idx][0] : 0;
      return tb - ta || a.zh.localeCompare(b.zh, 'zh-Hans-CN');
    });
    $('#cmpCtryList').innerHTML = rowsCtry.map(c => '<label class="dd-opt"><input type="checkbox" value="' + c.idx + '"' + (cmp.ctries.indexOf(c.idx) !== -1 ? ' checked' : '') + '><span>' + esc(c.zh) + '</span><span class="n">' + fmtInt(CTRY_ROW_COUNT[c.idx]) + ' 轮</span></label>').join('');
    updateCmpCtryText();
  }
  function updateCmpCtryText() {
    const n = cmp.ctries.length;
    $('#cmpCtryText').textContent = n ? '已选 ' + n + ' 个国家/地区' : '选择国家/地区';
  }
  function cmpRowsFor(year, ev, round) {
    const out = [];
    for (let i = 0; i < ROWS.length; i++) {
      const r = ROWS[i];
      if (r.yr !== year || r.ev !== ev) continue;
      if (!roundPass(r, round)) continue;
      out.push(r);
    }
    return out;
  }
  function computeCompare() {
    const rowsAll = cmpRowsFor(cmp.year, state.event, cmp.round);
    const globalTl = [], globalCut = [];
    const g = new Map();
    let cutTotal = 0;
    for (let i = 0; i < rowsAll.length; i++) {
      const r = rowsAll[i];
      if (r.tl !== null) globalTl.push(r.tl);
      if (r.cut !== null) cutTotal++;
      if (r.isTimeCut && r.cut !== null) globalCut.push(r.cut);
      let o = g.get(r.ctry);
      if (!o) { o = { ci: r.ctry, ctry: CT[r.ctry], n: 0, tl: [], cut: [], cutN: 0, comps: new Set() }; g.set(r.ctry, o); }
      o.n++; o.comps.add(r.comp);
      if (r.tl !== null) o.tl.push(r.tl);
      if (r.cut !== null) { o.cutN++; if (r.isTimeCut) o.cut.push(r.cut); }
    }
    const gTlMed = median(globalTl), gCutMed = median(globalCut);
    const all = Array.from(g.values()).map(o => {
      const tlMed = median(o.tl), cutMed = median(o.cut);
      const cy = CY_MAP[o.ci] ? CY_MAP[o.ci].get(+cmp.year) : null;
      const ct = CTOT[o.ci];
      return {
        ci: o.ci, ctry: o.ctry, cont: o.ctry.cont, n: o.n, comps: o.comps.size, tlN: o.tl.length, tlMed: tlMed,
        cutN: o.cutN, cutMed: cutMed, cutShare: o.n ? o.cutN / o.n : null,
        tlIdx: (tlMed !== null && gTlMed) ? tlMed / gTlMed * 100 : null,
        cutIdx: (cutMed !== null && gCutMed) ? cutMed / gCutMed * 100 : null,
        active: cy ? cy.active : null, nw: cy ? cy.nw : null, total: ct ? ct[0] : null
      };
    });
    let arr = all;
    if (state.cont) arr = arr.filter(o => CONT[o.cont].key === state.cont);
    if (state.ctry >= 0) arr = arr.filter(o => o.ci === state.ctry);
    return {
      rows: rowsAll, all: all, arr: arr, gTlMed: gTlMed, gCutMed: gCutMed,
      gTlN: globalTl.length, gCutN: globalCut.length, cutShare: rowsAll.length ? cutTotal / rowsAll.length : null,
      gActive: GY_BY_YEAR[+cmp.year] ? GY_BY_YEAR[+cmp.year].active : null,
      gNew: GY_BY_YEAR[+cmp.year] ? GY_BY_YEAR[+cmp.year].nw : null
    };
  }
  function addCmpCtry(ci) {
    if (cmp.ctries.indexOf(ci) !== -1) return;
    if (cmp.ctries.length >= 6) {
      const el = $('#cmpCtryText');
      el.textContent = '最多 6 个，先取消一个'; setTimeout(() => { if (el.textContent === '最多 6 个，先取消一个') updateCmpCtryText(); }, 1800);
      return;
    }
    cmp.ctries.push(ci);
    const cb = $('#cmpCtryList input[value="' + ci + '"]'); if (cb) cb.checked = true;
    updateCmpCtryText();
    renderCompareTrends();
  }
  function renderCompareTrends() {
    const ids = ['chartCmpTrendTL', 'chartCmpTrendCut'];
    const sel = cmp.ctries.slice().sort((a, b) => (CTOT[b] ? CTOT[b][0] : 0) - (CTOT[a] ? CTOT[a][0] : 0));
    if (!sel.length) {
      ids.forEach(id => emptyChart(id, '在右上角选择国家 / 地区'));
      return;
    }
    const years = []; for (let y = 2003; y <= 2027; y++) years.push(y);
    const acc = new Map();
    const selSet = new Set(sel);
    for (let i = 0; i < ROWS.length; i++) {
      const r = ROWS[i];
      if (r.ev !== state.event || !selSet.has(r.ctry)) continue;
      if (!roundPass(r, cmp.round)) continue;
      const y = +r.yr; if (y < 2003 || y > 2027) continue;
      const key = r.ctry + '|' + y;
      let o = acc.get(key); if (!o) { o = { tl: [], n: 0, cutN: 0 }; acc.set(key, o); }
      o.n++; if (r.cut !== null) o.cutN++; if (r.tl !== null) o.tl.push(r.tl);
    }
    const tlSeries = [], cutSeries = [];
    let hasTl = false, hasCut = false;
    sel.forEach((ci, idx) => {
      const c = CT[ci], col = CMP_COLORS[idx % CMP_COLORS.length];
      const tlData = years.map(y => { const o = acc.get(ci + '|' + y); return (o && o.tl.length) ? median(o.tl) / 100 : null; });
      const cutData = years.map(y => { const o = acc.get(ci + '|' + y); return (o && o.n) ? +(o.cutN / o.n * 100).toFixed(1) : null; });
      if (tlData.some(v => v !== null)) hasTl = true;
      if (cutData.some(v => v !== null)) hasCut = true;
      const mk = data => ({ name: c.zh, type: 'line', data: data, connectNulls: false, symbol: 'circle', symbolSize: 4.5, lineStyle: { color: col, width: 2.2 }, itemStyle: { color: col, borderColor: '#fff', borderWidth: 1 }, emphasis: { focus: 'series' } });
      tlSeries.push(mk(tlData)); cutSeries.push(mk(cutData));
    });
    const baseOpt = (series, yFmt, rawFmt, name) => ({
      animationDuration: 450,
      legend: legendBase({ top: 0, left: 0, itemWidth: 12, itemHeight: 8, itemGap: 8, type: 'scroll', right: 4 }),
      grid: { left: 48, right: 14, top: 38, bottom: 34 },
      tooltip: baseTooltip({
        trigger: 'axis',
        formatter: ps => {
          if (!ps.length) return '';
          let s = '<b>' + ps[0].axisValue + ' 年 · ' + name + '</b>';
          ps.forEach(p => {
            if (p.value === null || p.value === undefined || p.value === '-') return;
            s += '<br>' + p.marker + esc(p.seriesName) + '：' + (yFmt ? yFmt(p.value) : rawFmt(p.value));
          });
          return s;
        }
      }),
      xAxis: baseAxis({ type: 'category', data: years, axisLabel: { color: C.muted, fontSize: 10, interval: 3, rotate: 38, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', axisLabel: { color: C.muted, fontSize: 10, formatter: v => rawFmt(v), fontFamily: FONT } }),
      series: series
    });
    if (hasTl) setOpt('chartCmpTrendTL', baseOpt(tlSeries, v => fmtTime(Math.round(v * 100)), v => axisTime(v), '还原时限中位'));
    else emptyChart('chartCmpTrendTL', '所选国家在该项目 / 轮次没有时限记录');
    if (hasCut) setOpt('chartCmpTrendCut', baseOpt(cutSeries, v => v.toFixed(1) + '%', v => v + '%', '有及格线占比'));
    else emptyChart('chartCmpTrendCut', '所选国家在该项目 / 轮次没有轮次记录');
  }
  function renderCountry() {
    const res = computeCompare(), arr = res.arr, evObj = EV[state.event];
    const evName = $('#cmpEvName'); if (evName) evName.textContent = evObj.zh;
    $('#cmpCountries').textContent = fmtInt(arr.length);
    $('#cmpCountriesSub').textContent = cmp.year + ' 年 · ' + evObj.zh + ' · ' + CMP_ROUND_LABEL[cmp.round];
    $('#cmpGlobalTL').textContent = fmtTime(res.gTlMed);
    $('#cmpGlobalTLSub').innerHTML = '<b>' + fmtInt(res.gTlN) + '</b> 条有时限';
    $('#cmpGlobalCut').textContent = fmtTime(res.gCutMed);
    $('#cmpGlobalCutSub').innerHTML = '<b>' + fmtInt(res.gCutN) + '</b> 条时间类及格线 · 普及率 <b>' + pct(res.cutShare, 1) + '</b>';
    const cutCtry = arr.filter(o => o.cutN > 0).length;
    $('#cmpCutCtry').textContent = fmtInt(cutCtry);
    $('#cmpCutCtrySub').innerHTML = arr.length ? ('占 <b>' + pct(cutCtry / arr.length, 0) + '</b> · 有及格线的轮次 <b>' + pct(res.cutShare, 1) + '</b>') : '这一格没有数据';

    // 最严的 10 个国家 / 地区：横条 = 当年首轮时限中位（越短越严），虚线 = 全球中位
    const pts = arr.filter(o => o.tlMed !== null);
    if (!pts.length) {
      emptyChart('chartCmpRank', '这一年、这个项目 / 轮次没有任何国家 / 地区的时限记录');
      setTake('chartCmpRank', '');
      $('#cmpScatterNote').textContent = '换一年、一个项目或轮次，或者放宽上方的大洲 / 国家筛选。';
    } else {
      const sorted = pts.slice().sort((a, b) => a.tlMed - b.tlMed || a.ctry.zh.localeCompare(b.ctry.zh, 'zh-Hans-CN'));
      const top = sorted.slice(0, 10);
      const gSec = res.gTlMed !== null ? res.gTlMed / 100 : null;
      const strictN = pts.filter(p => p.tlMed < res.gTlMed * 0.995).length;
      const eqN = pts.filter(p => p.tlMed >= res.gTlMed * 0.995 && p.tlMed <= res.gTlMed * 1.005).length;
      const overN = pts.length - strictN - eqN;
      const strictest = sorted[0], widest = sorted[sorted.length - 1];
      let cTake = cmp.year + ' 年' + evObj.zh + CMP_ROUND_LABEL[cmp.round] + '：<b>' + fmtInt(pts.length) + '</b> 个国家 / 地区里，<b>' + fmtInt(strictN) + '</b> 个的时限比全球中位更严，最严的是 <b>' + esc(strictest.ctry.zh) + '</b>（' + fmtTime(strictest.tlMed) + '，全球中位 ' + fmtTime(res.gTlMed) + '）；';
      if (eqN) cTake += '<b>' + fmtInt(eqN) + '</b> 个和全球中位一样';
      cTake += (overN ? ('，<b>' + fmtInt(overN) + '</b> 个比中位更宽') : '，没有比中位更宽的') + '。';
      setTake('chartCmpRank', cTake);
      const vals = top.map(p => +(p.tlMed / 100).toFixed(1));
      const xMaxVal = Math.max(gSec || 0, Math.max.apply(null, vals)) * 1.12;
      const na = niceTimeAxis({ min: 0, max: xMaxVal }, 5);
      const xAxis = baseAxis({ type: 'value', min: 0, axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => axisTime(v), fontFamily: FONT } });
      if (na) { xAxis.max = na.max; xAxis.interval = na.interval; }
      setOpt('chartCmpRank', {
        animationDuration: 520, animationEasing: 'cubicOut',
        grid: { left: 110, right: 76, top: 18, bottom: 40 },
        tooltip: baseTooltip({
          trigger: 'item',
          formatter: p => {
            const o = p.data.info;
            return '<b>' + esc(o.ctry.zh) + '</b> <span style="color:#57647a">' + esc(CONT[o.cont].zh) + ' · ' + cmp.year + ' 年</span><br>' +
              '首轮时限中位：<b style="color:#2f6feb">' + fmtTime(o.tlMed) + '</b>（全球中位 ' + fmtTime(res.gTlMed) + '）<br>' +
              '首轮轮次：<b>' + fmtInt(o.n) + '</b> 轮 · 其中写了及格线 <b>' + pct(o.cutShare, 1) + '</b><br>' +
              '<span style="color:#57647a">点击把 ' + esc(o.ctry.zh) + ' 加入下方逐年对比</span>';
          }
        }),
        xAxis: xAxis,
        yAxis: baseAxis({ type: 'category', data: top.map(p => p.ctry.zh), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 12, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
        series: [{
          type: 'bar', barWidth: top.length > 6 ? 16 : 22,
          data: top.map((p, i) => ({ value: vals[i], info: p, itemStyle: { color: i === 0 ? '#e54b52' : gradH('#8fb3f7', C.blue), borderRadius: [0, 5, 5, 0] } })),
          emphasis: { itemStyle: { color: '#1e4fb0' } },
          label: { show: true, position: 'right', fontSize: 11, fontWeight: 700, color: C.ink, fontFamily: FONT, formatter: p => fmtSec(p.value) },
          markLine: gSec === null ? undefined : {
            silent: true, symbol: 'none', data: [{ xAxis: gSec }],
            lineStyle: { color: '#5c6875', type: 'dashed', width: 1.3 },
            label: { formatter: '全球中位 ' + fmtSec(gSec), position: 'end', distance: 4, rotate: 0, color: C.ink2, fontSize: 10.5, fontWeight: 600, fontFamily: FONT }
          }
        }]
      });
      const ch = getChart('chartCmpRank');
      ch.off('click');
      ch.on('click', p => { if (p.data && p.data.info) addCmpCtry(p.data.info.ci); });
      $('#cmpScatterNote').innerHTML = (pts.length > 10 ? '图上画的是时限最严的 10 个；' : '图上画了全部 ') + '共 <b>' + fmtInt(pts.length) + '</b> 个有记录的国家 / 地区' +
        (pts.length > 10 ? '，最宽的是 <b>' + esc(widest.ctry.zh) + '</b>（' + fmtTime(widest.tlMed) + '）' : '') +
        '。点任意横条，把它加入下方逐年对比。';
    }

    renderCompareTrends();
  }

  /* ================= 04 EVENTS ================= */
  function levelFirstRows(base) {
    return base.filter(r => r.rno === 1 && (r.cat === 'official' || r.cat === 'retired'));
  }
  function computeEvolution(rowsEF) {
    const groups = new Map();
    rowsEF.forEach(r => { let a = groups.get(r.ev); if (!a) { a = []; groups.set(r.ev, a); } a.push(r); });
    const out = [];
    EV_IDS.forEach(ev => {
      const arr = groups.get(ev);
      if (!arr || arr.length < 6) return;
      const sorted = arr.slice().sort((a, b) => a.di - b.di || a.comp - b.comp || a.rno - b.rno);
      const n = sorted.length, k = Math.max(3, Math.floor(n * 0.3));
      const e = sorted.slice(0, k), l = sorted.slice(n - k);
      const eCuts = e.map(r => r.isTimeCut ? r.cut : null).filter(v => v !== null), lCuts = l.map(r => r.isTimeCut ? r.cut : null).filter(v => v !== null);
      const eTls = e.map(r => r.tl).filter(v => v !== null), lTls = l.map(r => r.tl).filter(v => v !== null);
      const span = a => a.length ? (a[0].slice(0, 4) === a[a.length - 1].slice(0, 4) ? a[0].slice(0, 4) : a[0].slice(0, 4) + '–' + a[a.length - 1].slice(0, 4)) : '—';
      out.push({
        ev: ev, n: n, k: k, eCuts: median(eCuts), lCuts: median(lCuts), eTls: median(eTls), lTls: median(lTls),
        eSpan: span(e.map(r => r.date)), lSpan: span(l.map(r => r.date)), eN: { cut: eCuts.length, tl: eTls.length }, lN: { cut: lCuts.length, tl: lTls.length }
      });
    });
    return out;
  }
  function evoWord(delta, isCut) {
    if (delta === null || delta === undefined) return null;
    if (Math.abs(delta) < 0.5) return { txt: '基本持平', cls: 'gray' };
    if (delta < 0) return { txt: (isCut ? '收紧 ' : '缩短 ') + Math.abs(delta).toFixed(1) + '%', cls: 'red' };
    return { txt: (isCut ? '放宽 ' : '延长 ') + Math.abs(delta).toFixed(1) + '%', cls: 'green' };
  }
  // 各项目门槛变化：一根柱子 = 一个项目「近期比早期」的变化百分比（红=变严，绿=变松）
  function renderEvolution(evo) {
    const metric = evoMetric, isCut = metric === 'cut';
    const color = isCut ? C.orange : C.blue;
    const fieldE = isCut ? 'eCuts' : 'eTls', fieldL = isCut ? 'lCuts' : 'lTls';
    const chgOf = d => (d[fieldL] - d[fieldE]) / d[fieldE] * 100;
    const valid = evo.filter(d => d[fieldE] !== null && d[fieldL] !== null && d[fieldE] > 0).sort((a, b) => chgOf(a) - chgOf(b));
    if (!valid.length) {
      emptyChart('chartEvolution', isCut ? '当前范围内没有项目同时具备早期与近期的及格线样本' : '当前范围内没有项目同时具备早期与近期的时限样本');
      setTake('chartEvolution', '');
      $('#evoFoot').textContent = '至少需要 6 条首轮，且早期 / 近期各 3 条以上。';
      return;
    }
    const pcs = valid.map(chgOf);
    const maxAbs = Math.max.apply(null, pcs.map(Math.abs).concat([10]));
    const bound = Math.ceil(maxAbs * 1.15 / 10) * 10;
    const names = valid.map(d => EV[d.ev].zh);
    setOpt('chartEvolution', {
      animationDuration: 560, animationEasing: 'cubicOut',
      grid: { left: 58, right: 24, top: 34, bottom: 62 },
      tooltip: baseTooltip({
        trigger: 'item',
        formatter: p => {
          const d = p.data.info, e = d[fieldE], l = d[fieldL], pc = chgOf(d), w = evoWord(pc, isCut);
          return '<b>' + esc(EV[d.ev].zh) + ' · 首轮' + (isCut ? '及格线' : '还原时限') + '</b><br>' +
            '<span style="color:#57647a">早期 ' + d.eSpan + '（' + (isCut ? d.eN.cut : d.eN.tl) + ' 条）</span>：' + fmtTime(e) + '<br>' +
            '<span style="color:#57647a">近期 ' + d.lSpan + '（' + (isCut ? d.lN.cut : d.lN.tl) + ' 条）</span>：' + fmtTime(l) + '<br>' +
            '变化：<b style="color:' + (pc < -0.5 ? '#d93a3f' : pc > 0.5 ? '#0f7a52' : C.ink2) + '">' + (w ? w.txt : '—') + '</b>（' + (pc > 0 ? '+' : '') + pc.toFixed(1) + '%）';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: names, axisLabel: { color: C.ink2, fontSize: 11, interval: 0, rotate: names.length > 8 ? 32 : 0, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false }, axisLine: { lineStyle: { color: C.axis } } }),
      yAxis: baseAxis({ type: 'value', min: -bound, max: bound, name: '比早期变化', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => (v > 0 ? '+' : '') + v + '%', fontFamily: FONT } }),
      series: [{
        type: 'bar', barWidth: names.length > 12 ? 18 : 26,
        data: valid.map((d, i) => {
          const pc = pcs[i];
          const col = pc < -0.5 ? C.red : pc > 0.5 ? C.green : '#9aa8bc';
          return {
            value: +pc.toFixed(1), info: d, itemStyle: { color: col, borderRadius: pc < 0 ? [0, 0, 5, 5] : [5, 5, 0, 0] },
            label: { show: true, position: pc < 0 ? 'bottom' : 'top', fontSize: 10.5, fontWeight: 700, color: col === '#9aa8bc' ? C.ink2 : col, fontFamily: FONT, formatter: (pc > 0 ? '+' : pc < 0 ? '−' : '') + Math.abs(pc).toFixed(0) + '%' }
          };
        }),
        emphasis: { itemStyle: { color: '#1e4fb0' } }
      }]
    });
    const shorter = [], longer = [], flat = [];
    valid.forEach(d => {
      const pc = chgOf(d);
      if (Math.abs(pc) < 1) flat.push(d); else if (pc < 0) shorter.push({ d: d, pch: pc }); else longer.push({ d: d, pch: pc });
    });
    let takeEv = '图上有数据的 <b>' + valid.length + '</b> 个项目里，<b>' + shorter.length + '</b> 个的' + (isCut ? '及格线' : '时间') + '比早期变严（更短），<b>' + longer.length + '</b> 个变松（更长），<b>' + flat.length + '</b> 个基本没变';
    if (shorter.length) {
      const b = shorter.slice().sort((a, b2) => a.pch - b2.pch)[0];
      takeEv += '；变严最多的是 <b>' + esc(EV[b.d.ev].zh) + '</b>（−' + Math.abs(b.pch).toFixed(0) + '%）';
    }
    if (longer.length) {
      const b = longer.slice().sort((a, b2) => b2.pch - a.pch)[0];
      takeEv += '，变松最多的是 <b>' + esc(EV[b.d.ev].zh) + '</b>（+' + b.pch.toFixed(0) + '%）';
    }
    setTake('chartEvolution', takeEv + '。');
    $('#evoFoot').textContent = (isCut ? '及格线只算时间类（最少步、多盲不计）。' : '') + '官方项目首轮，含已退役项目；每个项目按日期取前 30% 与后 30% 样本的中位。';
  }

  // 同一场初赛 vs 决赛：横条 = 该项目「决赛时限比初赛短」的场次占比
  function renderFinalGap(base) {
    const pm = new Map();
    for (const r of base) {
      if (r.cat === 'unofficial' || r.tl === null || r.tot < 2) continue;
      const key = r.comp + '|' + r.ev;
      let o = pm.get(key); if (!o) { o = { ev: r.ev, first: null, last: null, lastNo: 0 }; pm.set(key, o); }
      if (r.rno === 1) o.first = r.tl;
      if (r.rno > o.lastNo) { o.lastNo = r.rno; o.last = r.tl; }
    }
    const groups = new Map();
    pm.forEach(o => {
      if (o.first === null || o.last === null || o.lastNo <= 1) return;
      const d = (o.last - o.first) / o.first * 100;
      let g = groups.get(o.ev); if (!g) { g = { ev: o.ev, vals: [], same: 0, strict: 0, loose: 0 }; groups.set(o.ev, g); }
      g.vals.push(d);
      if (d === 0) g.same++; else if (d < 0) g.strict++; else g.loose++;
    });
    let arr = Array.from(groups.values()).filter(g => g.vals.length >= 8).map(g => ({
      ev: g.ev, n: g.vals.length, med: median(g.vals),
      strict: g.strict / g.vals.length * 100, same: g.same / g.vals.length * 100, loose: g.loose / g.vals.length * 100
    })).sort((a, b) => b.strict - a.strict || a.ev.localeCompare(b.ev));
    if (!arr.length) { emptyChart('chartFinalGap', '当前范围内没有可配对的初赛 + 决赛时限'); setTake('chartFinalGap', ''); return; }
    (function () {
      let n = 0, st = 0, sa = 0, lo = 0;
      arr.forEach(o => { n += o.n; st += o.strict * o.n / 100; sa += o.same * o.n / 100; lo += o.loose * o.n / 100; });
      if (!n) { setTake('chartFinalGap', ''); return; }
      const top = arr[0];
      setTake('chartFinalGap', '共 <b>' + fmtInt(n) + '</b> 对初赛 / 决赛：<b>' + pct(sa / n, 0) + '</b> 完全一样，<b>' + pct(st / n, 0) + '</b> 决赛更严（更短），<b>' + pct(lo / n, 0) + '</b> 决赛更松；「决赛更严」占比最高的是 <b>' + esc(EV[top.ev].zh) + '</b>（' + top.strict.toFixed(0) + '%）。');
    })();
    arr = arr.slice(0, 12);
    const names = arr.map(o => EV[o.ev].zh);
    setOpt('chartFinalGap', {
      animationDuration: 550, animationEasing: 'cubicOut',
      grid: { left: 92, right: 58, top: 18, bottom: 36 },
      tooltip: baseTooltip({
        trigger: 'item',
        formatter: p => {
          const o = arr[p.dataIndex];
          return '<b>' + esc(EV[o.ev].zh) + '</b>　<span style="color:#57647a">' + fmtInt(o.n) + ' 对初赛 / 决赛</span><br>' +
            '决赛更严（更短）：<b style="color:#d93a3f">' + pct(o.strict / 100, 1) + '</b><br>' +
            '完全相同：<b>' + pct(o.same / 100, 1) + '</b><br>' +
            '决赛更松：<b style="color:#0f7a52">' + pct(o.loose / 100, 1) + '</b><br>' +
            '<span style="color:#57647a">决赛比初赛的时限变化中位：' + (o.med > 0 ? '+' : '') + o.med.toFixed(1) + '%</span>';
        }
      }),
      xAxis: baseAxis({ type: 'value', min: 0, max: 100, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      yAxis: baseAxis({ type: 'category', data: names, inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
      series: [{
        type: 'bar', barWidth: 14,
        data: arr.map(o => +o.strict.toFixed(1)),
        itemStyle: { color: gradH('#f28b90', C.red), borderRadius: [0, 5, 5, 0] },
        emphasis: { itemStyle: { color: '#c2333a' } },
        label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: '#b3261e', fontFamily: FONT, formatter: p => p.value.toFixed(0) + '%' }
      }]
    });
  }

  // 挑一个项目：该项目首轮中位门槛的逐年折线（替代原来 16 个项目挤在一起的热力图）
  function renderEventTrend(rowsEF) {
    const isCut = evoMetric === 'cut';
    const ev = EV[evTrendEv] || EV['333'];
    if (!ev) return;
    const byYear = new Map();
    for (const r of rowsEF) {
      if (r.ev !== ev.id) continue;
      const v = isCut ? (r.isTimeCut ? r.cut : null) : r.tl;
      if (v === null) continue;
      const y = +r.yr; let a = byYear.get(y); if (!a) { a = []; byYear.set(y, a); } a.push(v);
    }
    const years = Array.from(byYear.keys()).filter(y => byYear.get(y).length >= 3).sort((a, b) => a - b);
    if (!years.length) {
      emptyChart('chartEventTrend', isCut
        ? (ev.cutUnit !== 'time' ? ev.zh + ' 的及格线按' + (ev.cutUnit === 'moves' ? '步数' : '多盲编码') + '记录，不画时间曲线' : '当前范围里 ' + ev.zh + ' 没有足够的及格线记录')
        : '当前范围里 ' + ev.zh + ' 没有足够的时限记录');
      setTake('chartEventTrend', '');
      return;
    }
    const vals = years.map(y => +(median(byYear.get(y)) / 100).toFixed(1));
    const ns = years.map(y => byYear.get(y).length);
    const ok = years.filter(y => y <= 2026);
    const y0 = years[0], y1 = ok.length ? ok[ok.length - 1] : years[years.length - 1];
    const v0 = vals[years.indexOf(y0)], v1 = vals[years.indexOf(y1)];
    let takeT = '<b>' + esc(ev.zh) + '</b> 首轮中位' + (isCut ? '及格线' : '还原时限') + '：' + y0 + ' 年 <b>' + fmtSec(v0) + '</b> → ' + y1 + ' 年 <b>' + fmtSec(v1) + '</b>';
    if (y0 !== y1) { const d = chg(v0, v1); takeT += '（' + (d === null ? '—' : Math.abs(d) < 0.5 ? '基本持平' : (d < 0 ? '缩短 ' : '延长 ') + Math.abs(d).toFixed(0) + '%') + '）'; }
    let hiI = 0, loI = 0; vals.forEach((v, i) => { if (v > vals[hiI]) hiI = i; if (v < vals[loI]) loI = i; });
    if (vals[hiI] - vals[loI] < 0.5) takeT += '；各年中位基本一样。';
    else takeT += '；最高 ' + fmtSec(vals[hiI]) + '（' + years[hiI] + ' 年），最低 ' + fmtSec(vals[loI]) + '（' + years[loI] + ' 年）。';
    setTake('chartEventTrend', takeT);
    const color = isCut ? C.orange : C.blue;
    let yAxis = baseAxis({ type: 'value', min: 0, axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => axisTime(v), fontFamily: FONT } });
    const na = niceTimeAxis({ min: 0, max: Math.max.apply(null, vals) * 1.18 }, 5);
    if (na) { yAxis.max = na.max; yAxis.interval = na.interval; }
    setOpt('chartEventTrend', {
      animationDuration: 520, animationEasing: 'cubicOut',
      grid: { left: 58, right: 28, top: 30, bottom: 40 },
      tooltip: baseTooltip({
        trigger: 'axis',
        formatter: ps => {
          const i = ps[0].dataIndex;
          return '<b>' + esc(ev.zh) + ' · ' + years[i] + ' 年</b><br>' + (isCut ? '中位及格线' : '中位还原时限') + '：<b style="color:' + (isCut ? '#c96a0a' : '#2f6feb') + '">' + fmtSec(vals[i]) + '</b><br><span style="color:#57647a">' + fmtInt(ns[i]) + ' 条首轮</span>';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: years.map(String), axisLabel: { color: C.muted, fontSize: 10.5, interval: 'auto', fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: yAxis,
      series: [{
        name: isCut ? '中位及格线' : '中位还原时限', type: 'line', data: vals, symbol: 'circle', symbolSize: 7,
        lineStyle: { color: color, width: 3, cap: 'round' }, itemStyle: { color: color, borderColor: '#fff', borderWidth: 2 },
        emphasis: { focus: 'series', scale: 1.4 },
        label: { show: years.length <= 12, position: 'top', fontSize: 10.5, fontWeight: 700, color: isCut ? '#b4531a' : '#1e4fb0', fontFamily: FONT, formatter: p => shortTime(p.value) }
      }]
    });
  }

  function renderEvents(baseAll) {
    const rowsEF = levelFirstRows(baseAll);
    if (!rowsEF.length) {
      ['chartEvolution', 'chartEventMedians', 'chartFinalGap', 'chartEventTrend'].forEach(id => { emptyChart(id, '当前筛选下没有官方项目首轮记录'); setTake(id, ''); });
      $('#evoFoot').textContent = '当前筛选下没有官方项目首轮记录。';
      return;
    }
    renderEvolution(computeEvolution(rowsEF));
    renderEventMedians(rowsEF);
    renderFinalGap(baseAll);
    renderEventTrend(rowsEF);
  }

  /* ================= 05 CORRELATION ================= */
  function corrMetricLabel() { return corr.y === 'tl' ? '还原时限' : corr.y === 'cut' ? '及格线' : '及格线占时限'; }
  function corrYVal(r) {
    if (corr.y === 'tl') return r.tl;
    if (corr.y === 'cut') return (r.isTimeCut && r.cut !== null) ? r.cut : null;
    return (r.isTimeCut && r.cut !== null && r.tl !== null && r.tl > 0) ? r.cut / r.tl : null;
  }
  function corrValText(v) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    if (corr.y === 'ratio') return (v * 100).toFixed(0) + '%';
    return fmtTime(v);
  }
  const CORR_GROUPS = ['最少\n20%', '偏少\n20%', '中间\n20%', '偏多\n20%', '最多\n20%'];
  function computeCorr() {
    const rows = CUR.rows;
    const out = { pts: [], nCand: 0, groups: [] };
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const v = corrYVal(r); if (v === null) continue;
      const x = COMPS[r.comp].parts; if (!x || x < 1) continue;
      out.nCand++;
      out.pts.push({ r: r, x: x, v: v });
    }
    const pts = out.pts;
    // 相关系数只用来给结论卡做「关系强弱」的支撑，不再画散点 / 回归线
    out.r = pts.length >= 3 ? pearson(pts.map(p => Math.log(p.x)), pts.map(p => Math.log(Math.max(1e-6, p.v)))) : null;
    if (pts.length >= 3) {
      const sPts = pts.length > 20000 ? sample(pts, 20000) : pts;
      out.rho = spearman(sPts.map(p => p.x), sPts.map(p => p.v));
    } else out.rho = null;
    // 按参赛人数从少到多排队，平均切成 5 组
    if (pts.length >= 10) {
      const sorted = pts.slice().sort((a, b) => a.x - b.x || a.v - b.v);
      const n = sorted.length;
      for (let g = 0; g < 5; g++) {
        const a = Math.floor(g * n / 5), b = Math.floor((g + 1) * n / 5);
        const sl = sorted.slice(a, b);
        if (!sl.length) continue;
        out.groups.push({ med: median(sl.map(p => p.v)), n: sl.length, xLo: sl[0].x, xHi: sl[sl.length - 1].x });
      }
    }
    const px = [], py = [], rx = [], ry = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], p = COMPS[r.comp].parts; if (!p) continue;
      px.push(Math.log(p)); py.push(r.cut !== null ? 1 : 0);
      if (r.isTimeCut && r.cut !== null && r.tl !== null) { rx.push(Math.log(p)); ry.push(r.cut / r.tl); }
    }
    out.presR = pearson(px, py); out.presN = px.length;
    out.ratioR = pearson(rx, ry); out.ratioN = rx.length;
    return out;
  }
  function statTile(label, value, sub, color) {
    return '<div class="stat-tile"><div class="s-label">' + label + '</div><div class="s-value"' + (color ? ' style="color:' + color + '"' : '') + '>' + value + '</div><div class="s-sub">' + sub + '</div></div>';
  }
  function renderCorr() {
    const res = computeCorr();
    const pts = res.pts, gs = res.groups, metric = corrMetricLabel(), isRatio = corr.y === 'ratio';
    const ar = Math.abs(res.r || 0);
    const rCol = res.r === null ? C.ink : (ar < 0.15 ? C.ink : (res.r < 0 ? C.red : C.green));
    const plainShort = res.r === null ? '样本不足' : ar < 0.08 ? '看不出关系' : ar < 0.15 ? '关系很弱' : ar < 0.3 ? '有点关系' : ar < 0.45 ? '中等关系' : '关系明显';
    const dirTxt = res.r === null ? '样本不足' : (ar < 0.08 ? 'r 太接近 0，方向也说不准' : (res.r < 0 ? '人越多，' + esc(metric) + '越短 / 越紧' : '人越多，' + esc(metric) + '越长 / 越松'));
    const g0 = gs.length ? gs[0] : null, g4 = gs.length ? gs[gs.length - 1] : null;
    const diff = g0 && g4 ? chg(g0.med, g4.med) : null;
    const dirLabel = res.r === null || res.rho === null ? '—' : (ar < 0.08 ? '都看不出关系' : ((res.r < 0) === (res.rho < 0) ? '方向一致' : '方向不一致'));
    $('#corrTiles').innerHTML =
      statTile('人多的比赛，门槛更严吗？', plainShort, dirTxt + ' · 相关系数 r = ' + fmtR(res.r) + '（0 就是没关系）', rCol) +
      statTile('「人最多 20%」比「人最少 20%」', diff === null ? '—' : signedPct(diff, 0), g0 && g4 ? ('中位' + esc(metric) + '：' + corrValText(g0.med) + ' → ' + corrValText(g4.med)) : '样本不足', diff === null ? C.ink : (Math.abs(diff) < 1 ? C.ink : (diff < 0 ? C.red : C.green))) +
      statTile('换个算法还一致吗？', dirLabel, '等级相关 ρ = ' + fmtR(res.rho) + '：只看排名，不看具体差多少', C.ink) +
      statTile('用了多少条数据', fmtInt(pts.length) + ' 条', '每条 = 一轮比赛；筛选后候选 ' + fmtInt(res.nCand) + ' 条', C.ink);

    if (pts.length < 10 || !gs.length) {
      ['chartCorrBin', 'chartCorrPresence'].forEach(id => emptyChart(id, '有效样本不足（少于 10 条）'));
      setTake('chartCorrBin', '');
      $('#corrNote').innerHTML = '当前筛选下只有 <b>' + fmtInt(pts.length) + '</b> 条有效轮次，样本太少，先放宽日期、项目或轮次筛选。';
      return;
    }

    // 人数分 5 组：每组门槛中位（柱状图）
    const plotVals = gs.map(g => isRatio ? +(g.med * 100).toFixed(1) : +(g.med / 100).toFixed(1));
    const yMaxRaw = Math.max.apply(null, plotVals) * 1.22;
    const yAxis = baseAxis({ type: 'value', min: 0, axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => isRatio ? Math.round(v) + '%' : axisTime(v), fontFamily: FONT } });
    if (isRatio) { yAxis.max = Math.max(5, Math.ceil(yMaxRaw / 5) * 5); }
    else { const na = niceTimeAxis({ min: 0, max: yMaxRaw }, 5); if (na) { yAxis.max = na.max; yAxis.interval = na.interval; } }
    setOpt('chartCorrBin', {
      animationDuration: 560, animationEasing: 'cubicOut',
      grid: { left: 58, right: 22, top: 30, bottom: 48 },
      tooltip: baseTooltip({
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: ps => {
          const i = ps[0].dataIndex, g = gs[i];
          return '<b>人数' + CORR_GROUPS[i].replace('\n', ' ') + '的比赛</b><br>' +
            '参赛人数：' + fmtInt(g.xLo) + ' ~ ' + fmtInt(g.xHi) + ' 人 · ' + fmtInt(g.n) + ' 轮<br>' +
            '中位' + esc(metric) + '：<b style="color:#2f6feb">' + corrValText(g.med) + '</b>';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: CORR_GROUPS, axisLabel: { color: C.ink2, fontSize: 11, interval: 0, lineHeight: 15, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: yAxis,
      series: [{
        type: 'bar', barWidth: '46%', data: plotVals,
        itemStyle: { color: gradV('#a9c4f9', C.blue), borderRadius: [6, 6, 0, 0] },
        emphasis: { itemStyle: { color: '#1e4fb0' } },
        label: { show: true, position: 'top', fontSize: 11.5, fontWeight: 700, color: C.ink, fontFamily: FONT, formatter: p => isRatio ? Math.round(p.value) + '%' : shortTime(p.value) },
        markLine: {
          silent: true, symbol: 'none',
          data: [{ yAxis: isRatio ? +(median(pts.map(p => p.v)) * 100).toFixed(1) : +(median(pts.map(p => p.v)) / 100).toFixed(1) }],
          lineStyle: { color: '#5c6875', type: 'dashed', width: 1.2 },
          label: { formatter: '全部轮次中位 ' + corrValText(median(pts.map(p => p.v))), position: 'insideEndTop', color: C.ink2, fontSize: 10, fontFamily: FONT }
        }
      }]
    });

    let takeC = '在 <b>' + fmtInt(pts.length) + '</b> 条轮次里，按参赛人数从少到多分成 5 组：人最少那组的' + esc(metric) + '中位是 <b>' + corrValText(g0.med) + '</b>，人最多那组是 <b>' + corrValText(g4.med) + '</b>' +
      (diff === null ? '' : '（' + signedPct(diff, 0) + '）') + '；整体 r = <b>' + fmtR(res.r) + '</b>，' + plainCorr(res.r) + '。';
    setTake('chartCorrBin', takeC);

    let note = '';
    if (ar < 0.08) note = '五根柱子差不多高，说明人数多少和门槛关系不大——「人越多门槛越严」在这份数据里<strong>看不出来</strong>；差异更多来自项目、年份和各国习惯。';
    else if (res.r < 0) note = '整体趋势是：人越多的比赛，门槛偏严（更短），但幅度有限。';
    else note = '整体趋势是：人越多的比赛，门槛反而偏松（更长），但幅度有限。';

    // 右图：有及格线 vs 没有及格线，两类比赛的中位参赛人数
    const w = [], wo = [];
    for (const r of CUR.rows) {
      const p = COMPS[r.comp].parts; if (!p) continue;
      if (r.cut !== null) w.push(p); else wo.push(p);
    }
    const wMed = median(w), woMed = median(wo);
    if (wMed !== null && woMed !== null) {
      note += ' 另外，写及格线的轮次所在比赛，参赛人数中位 <b>' + fmtInt(wMed) + '</b> 人；没写及格线的 <b>' + fmtInt(woMed) + '</b> 人（差异见右图，但两者谁因谁果不能只看图判断）。';
    }
    $('#corrNote').innerHTML = note;
    if (wMed === null && woMed === null) {
      emptyChart('chartCorrPresence', '两类都没有人数记录');
    } else {
      setOpt('chartCorrPresence', {
        animationDuration: 500,
        grid: { left: 54, right: 24, top: 28, bottom: 34 },
        tooltip: baseTooltip({
          trigger: 'axis', axisPointer: { type: 'shadow' },
          formatter: ps => {
            const i = ps[0].dataIndex, isW = i === 0;
            return '<b>' + (isW ? '有及格线' : '没有及格线') + '</b><br>中位参赛人数：<b>' + (isW ? (wMed === null ? '—' : fmtInt(wMed)) : (woMed === null ? '—' : fmtInt(woMed))) + '</b> 人<br>轮次：<b>' + fmtInt(isW ? w.length : wo.length) + '</b> 条';
          }
        }),
        xAxis: baseAxis({ type: 'category', data: ['有及格线', '没有及格线'], axisLabel: { color: C.ink2, fontSize: 12, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
        yAxis: baseAxis({ type: 'value', name: '赛事人数', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10, formatter: v => compactInt(v), fontFamily: FONT } }),
        series: [{
          type: 'bar', barWidth: '42%',
          data: [
            { value: wMed === null ? '-' : Math.round(wMed), itemStyle: { color: gradV('#f7a25d', C.orange), borderRadius: [6, 6, 0, 0] } },
            { value: woMed === null ? '-' : Math.round(woMed), itemStyle: { color: gradV('#b8c4d6', '#8fa1b9'), borderRadius: [6, 6, 0, 0] } }
          ],
          label: { show: true, position: 'top', fontSize: 11, fontWeight: 700, color: C.ink, fontFamily: FONT, formatter: p => p.value === '-' ? '' : fmtInt(p.value) + ' 人' }
        }]
      });
    }
  }

  /* ================= 06 QUALITY ================= */
  let FIRST_OFFICIAL_N = 0, FIRST_RETIRED_N = 0;
  function renderQuality() {
    const Q = RAW.quality;
    const M = Q.missingFirstTimeLimitByEvent || {};
    const stats = [
      { v: fmtInt(Q.includedComps), l: '<b>实际举办赛事</b><br>转储 ' + fmtInt(Q.allCompsInDump) + ' − 取消 ' + fmtInt(Q.cancelledComps) },
      { v: fmtInt(Q.includedRounds), l: '<b>有效轮次</b><br>原始 ' + fmtInt(Q.rawRounds) + ' 条筛选后' },
      { v: fmtInt(Q.firstRoundRows), l: '<b>首轮条目</b><br>官方 ' + fmtInt(FIRST_OFFICIAL_N) + ' · 退役 ' + fmtInt(FIRST_RETIRED_N) },
      { v: pct(Q.firstRoundsWithTimeLimit / Q.firstRoundRows), l: '<b>首轮有时限</b><br>' + fmtInt(Q.firstRoundsWithTimeLimit) + ' 条' },
      { v: pct(Q.firstRoundsWithCutoff / Q.firstRoundRows), l: '<b>首轮有及格线</b><br>' + fmtInt(Q.firstRoundsWithCutoff) + ' 条（含步数 / 多盲）' },
      { v: pct(Q.scheduledDateRounds / Q.includedRounds), l: '<b>按赛程日期落点</b><br>' + fmtInt(Q.fallbackDateRounds) + ' 条回退到比赛首日' },
      { v: fmtInt(Q.cumulativeRows), l: '<b>累计时限轮次</b><br>其中首轮 ' + fmtInt(Q.cumulativeFirstRows) + ' 条' },
      { v: fmtInt(Q.cutoffGeTimeLimit), l: '<b>及格线 ≥ 时限</b><br>原始记录，不修正' }
    ];
    $('#auditStats').innerHTML = stats.map(s => '<div class="audit-stat"><div class="a-v">' + s.v + '</div><div class="a-l">' + s.l + '</div></div>').join('');

    const years = []; for (let y = 2003; y <= 2027; y++) years.push(y);
    const nMap = new Map();
    ROWS.forEach(r => {
      if (r.rno !== 1) return;
      const y = +r.yr;
      let o = nMap.get(y); if (!o) { o = { n: 0, tl: 0, cut: 0 }; nMap.set(y, o); }
      o.n++; if (r.tl !== null) o.tl++; if (r.cut !== null) o.cut++;
    });
    const tlPct = years.map(y => { const o = nMap.get(y); return o && o.n ? +(o.tl / o.n * 100).toFixed(1) : null; });
    const cutPct = years.map(y => { const o = nMap.get(y); return o && o.n ? +(o.cut / o.n * 100).toFixed(1) : null; });
    setOpt('chartQuality', {
      animationDuration: 500,
      legend: legendBase({ data: ['写了还原时限', '写了及格线'], itemGap: 16 }),
      grid: { left: 46, right: 22, top: 40, bottom: 42 },
      tooltip: baseTooltip({
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: ps => {
          const i = ps[0].dataIndex, y = years[i], o = nMap.get(y);
          if (!o) return '<b>' + y + ' 年</b><br><span style="color:#57647a">无首轮记录</span>';
          return '<b>' + y + ' 年 · 首轮 ' + fmtInt(o.n) + ' 条</b><br>写了还原时限：<b style="color:#2f6feb">' + pct(o.tl / o.n) + '</b>（' + fmtInt(o.tl) + ' 条）<br>写了及格线：<b style="color:#c96a0a">' + pct(o.cut / o.n) + '</b>（' + fmtInt(o.cut) + ' 条）';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: years, axisLabel: { color: C.muted, fontSize: 10, interval: 1, rotate: 40, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: 0, max: 100, interval: 20, name: '占首轮比例', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      series: [
        { name: '写了还原时限', type: 'bar', data: tlPct, barWidth: 8, barGap: '12%', itemStyle: { color: C.blue, borderRadius: [3, 3, 0, 0] }, emphasis: { itemStyle: { color: '#1e4fb0' } } },
        { name: '写了及格线', type: 'bar', data: cutPct, barWidth: 8, itemStyle: { color: C.orange, borderRadius: [3, 3, 0, 0] }, emphasis: { itemStyle: { color: '#b4531a' } } }
      ]
    });

    const qLast = (function () { for (let y = Math.min(2026, years[years.length - 1]); y >= 2003; y--) { if (nMap.get(y)) return y; } return null; })();
    if (qLast) {
      const qo = nMap.get(qLast);
      setTake('chartQuality', '<b>' + qLast + '</b> 年一共有 <b>' + fmtInt(qo.n) + '</b> 条首轮记录：<b>' + pct(qo.tl / qo.n, 1) + '</b> 写了还原时限，<b>' + pct(qo.cut / qo.n, 1) + '</b> 写了及格线。两根柱子越高，说明那年记录越完整。');
    } else setTake('chartQuality', '');

    const missArr = Object.keys(M).map(id => ({ ev: id, n: M[id] })).filter(o => EV[o.ev] && o.n > 0).sort((a, b) => b.n - a.n).slice(0, 10);
    const missTotal = Math.max(0, (Q.firstRoundRows || 0) - (Q.firstRoundsWithTimeLimit || 0));
    if (!missArr.length) {
      setChartHeight('chartMissing', 260);
      emptyChart('chartMissing', '没有缺失记录');
      setTake('chartMissing', '');
    } else {
      const topNames = missArr.slice(0, 2).map(o => EV[o.ev].zh);
      const special = topNames.some(n => /最少步|多盲/.test(n));
      const rest = missArr.slice(special ? 2 : 0, (special ? 2 : 0) + 3).map(o => '<b>' + esc(EV[o.ev].zh) + '</b>（' + fmtInt(o.n) + ' 条）').join('、');
      setTake('chartMissing', '首轮里没写还原时限的一共 <b>' + fmtInt(missTotal) + '</b> 条，排最前的是 <b>' + esc(topNames[0]) + '</b>' + (topNames[1] ? '、<b>' + esc(topNames[1]) + '</b>' : '') + (special ? ' —— 最少步和多盲按步数 / 分数记成绩，本来就不用时间' : '') + '；其余项目里缺口较大的是 ' + (rest || '—') + '。');
      setChartHeight('chartMissing', Math.max(280, missArr.length * 28 + 70));
      setOpt('chartMissing', {
        animationDuration: 500,
        grid: { left: 96, right: 54, top: 12, bottom: 28 },
        tooltip: baseTooltip({
          trigger: 'axis', axisPointer: { type: 'shadow' },
          formatter: ps => {
            const o = missArr[ps[0].dataIndex];
            return '<b>' + esc(EV[o.ev].zh) + '</b><br>缺失首轮时限：<b>' + fmtInt(o.n) + '</b> 条';
          }
        }),
        xAxis: baseAxis({ type: 'value', axisLabel: { color: C.muted, fontSize: 10, formatter: v => compactInt(v), fontFamily: FONT } }),
        yAxis: baseAxis({ type: 'category', data: missArr.map(o => EV[o.ev].zh), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
        series: [{
          type: 'bar', data: missArr.map(o => o.n), barWidth: 13,
          itemStyle: { color: gradH('#8fb3f7', '#5b8ef0'), borderRadius: [0, 4, 4, 0] },
          emphasis: { itemStyle: { color: C.blue } },
          label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: C.blue, fontFamily: FONT, formatter: p => fmtInt(p.value) }
        }]
      });
    }
  }

  /* ================= CSV ================= */
  function csvCell(v) { const s = v === null || v === undefined ? '' : String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function downloadCSV(filename, lines) {
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function exportRows() {
    const rows = CUR.rows.slice().sort((a, b) => b.di - a.di || b.comp - a.comp || a.rno - b.rno);
    const head = ['日期', '比赛', 'WCA ID', '国家/地区', '大洲', '城市', '项目', '项目类别', '轮次', '该场总轮数', '赛制', '及格线', '还原时限', '累计时限', '前N次需达标', '赛事人数', '项目人数', '日期来源', '比赛页面链接'];
    const lines = [head.map(csvCell).join(',')];
    rows.forEach(r => {
      const c = compOf(r), fm = FMT[r.fmt];
      lines.push([r.date, c.name, c.id, c.country.zh, CONT[c.cont].zh, c.city, EV[r.ev].zh, CAT_LABEL[r.cat], roundLabel(r), r.tot, fm ? fm.zh : r.fmt,
        r.cut === null ? '' : cutText(r), r.tl === null ? '' : fmtTime(r.tl), r.cum ? '是' : '否', r.catt || '', c.parts || '', r.ep || '', r.sched ? '赛程日期' : '比赛首日回退', c.url].map(csvCell).join(','));
    });
    downloadCSV('全球WCA赛事门槛_筛选结果_' + state.from + '_' + state.to + '.csv', lines);
  }

  /* ================= init UI ================= */
  function initContinentSelect() {
    const cnt = {};
    COMPS.forEach(c => { const k = CONT[c.cont].key; cnt[k] = (cnt[k] || 0) + 1; });
    const opts = ['<option value="">全部大洲</option>'];
    CONT.forEach(c => { if (cnt[c.key]) opts.push('<option value="' + c.key + '">' + esc(c.zh) + '（' + cnt[c.key] + ' 场）</option>'); });
    $('#fContinent').innerHTML = opts.join('');
  }
  function rebuildCountrySelect() {
    const cnt = {};
    COMPS.forEach(c => { if (!state.cont || CONT[c.cont].key === state.cont) cnt[c.ci] = (cnt[c.ci] || 0) + 1; });
    const ids = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || CT[a].zh.localeCompare(CT[b].zh, 'zh-Hans-CN'));
    if (state.ctry >= 0 && ids.indexOf(state.ctry) === -1) state.ctry = -1;
    const opts = ['<option value="-1">全部国家 / 地区</option>'];
    ids.forEach(ci => opts.push('<option value="' + ci + '">' + esc(CT[ci].zh) + '（' + cnt[ci] + ' 场）</option>'));
    $('#fCountry').innerHTML = opts.join('');
    $('#fCountry').value = String(state.ctry);
  }
  function initFormats() {
    const present = new Set(ROWS.map(r => r.fmt));
    $('#fFormat').innerHTML = '<option value="">全部赛制</option>' + FMT_IDS.filter(f => present.has(f)).map(f => '<option value="' + f + '">' + esc(FMT[f].zh) + '（' + esc(FMT[f].short) + '）</option>').join('');
  }
  function initEventSelect() {
    const cnt = new Map(), cutCnt = new Map();
    ROWS.forEach(r => {
      if (r.rno !== 1) return;
      cnt.set(r.ev, (cnt.get(r.ev) || 0) + 1);
      if (r.cut !== null) cutCnt.set(r.ev, (cutCnt.get(r.ev) || 0) + 1);
    });
    EV_CUT_ALL = {};
    cnt.forEach((n, id) => { EV_CUT_ALL[id] = { n: n, cut: cutCnt.get(id) || 0, share: n ? (cutCnt.get(id) || 0) / n : 0 }; });
    const mk = ids => ids.map(id => {
      const n = cnt.get(id) || 0, c = cutCnt.get(id) || 0, p = n ? Math.round(c / n * 100) : 0;
      return '<option value="' + id + '">' + esc(EV[id].zh) + '（' + fmtInt(n) + ' 场 · 及格线 ' + p + '%）</option>';
    }).join('');
    const off = EV_IDS.filter(id => EV[id].cat === 'official' && cnt.has(id));
    const ret = EV_IDS.filter(id => EV[id].cat !== 'official' && cnt.has(id));
    $('#fEvent').innerHTML = '<optgroup label="现行官方项目">' + mk(off) + '</optgroup>' + (ret.length ? '<optgroup label="历史 / 非官方项目">' + mk(ret) + '</optgroup>' : '');
    $('#fEvent').value = state.event;
  }
  function initEvTrendSelect() {
    const sel = $('#evTrendSel'); if (!sel) return;
    const ids = EV_IDS.filter(id => EV[id].cat === 'official');
    sel.innerHTML = ids.map(id => '<option value="' + id + '">' + esc(EV[id].zh) + '</option>').join('');
    if (!EV[evTrendEv] || ids.indexOf(evTrendEv) === -1) evTrendEv = ids[0];
    sel.value = evTrendEv;
  }

  let SUG = [], SUG_IDX = -1;
  function hideSug() { $('#compSug').classList.remove('show'); SUG = []; SUG_IDX = -1; }
  function renderSug(list) {
    SUG = list; SUG_IDX = -1;
    const el = $('#compSug');
    if (!list.length) { el.innerHTML = ''; el.classList.remove('show'); return; }
    el.innerHTML = list.map((c, i) => '<div class="sug" data-i="' + i + '"><div class="sug-name">' + esc(c.name) +
      '<a class="sug-open" href="' + c.url + '" target="_blank" rel="noopener" title="打开' + (c.src === 'cubing' ? ' cubing ' : ' WCA ') + '比赛页">' + c.src + ' ↗</a></div>' +
      '<div class="s-sub">' + esc(c.nameEn) + ' · ' + c.start + ' · ' + esc(c.country.zh) + (c.city ? ' · ' + esc(c.city) : '') + ' · ' + fmtInt(c.parts) + ' 人</div></div>').join('');
    el.classList.add('show');
  }
  function searchComps(q) {
    const ql = q.toLowerCase();
    const out = [];
    for (let i = 0; i < COMPS.length; i++) { const c = COMPS[i]; if (c._s.indexOf(ql) !== -1) out.push(c); }
    out.sort((a, b) => b.start.localeCompare(a.start) || a.name.localeCompare(b.name));
    return out.slice(0, 12);
  }
  function selectComp(idx) {
    const c = COMPS[idx];
    state.comp = idx;
    const inp = $('#fComp'); inp.value = c.name;
    $('#compWrap').classList.add('has-value');
    hideSug(); updateCompHint(); refresh(true);
  }

  function bindEvents() {
    // collapse toggle on narrow screens
    $('#fbToggle').addEventListener('click', () => {
      const open = $('#filterbar').classList.toggle('open');
      $('#fbToggle').textContent = open ? '收起筛选 ▴' : '更多筛选 ▾';
    });
    // date range: 只保留起止日期输入（默认 2003-01-01 至 2027-12-31）
    const onDate = () => {
      let f = $('#fFrom').value || '2003-01-01', t = $('#fTo').value || '2027-12-31';
      if (f > t) { const tmp = f; f = t; t = tmp; }
      state.from = f; state.to = t; $('#fFrom').value = f; $('#fTo').value = t; refresh(true);
    };
    $('#fFrom').addEventListener('change', onDate); $('#fTo').addEventListener('change', onDate);
    $('#fContinent').addEventListener('change', e => { state.cont = e.target.value; rebuildCountrySelect(); refresh(true); });
    $('#fCountry').addEventListener('change', e => {
      state.ctry = parseInt(e.target.value, 10); if (isNaN(state.ctry)) state.ctry = -1;
      // 选到具体国家 / 地区时，大洲自动跟着切过去
      if (state.ctry >= 0) {
        const key = CONT[CT[state.ctry].cont].key;
        if ($('#fContinent').querySelector('option[value="' + key + '"]')) state.cont = key;
        $('#fContinent').value = state.cont;
        rebuildCountrySelect();
        $('#fCountry').value = String(state.ctry);
      }
      refresh(true);
    });

    // competition search
    const compInput = $('#fComp');
    const hint = () => $('#compHint');
    compInput.addEventListener('input', () => {
      const v = compInput.value.trim();
      $('#compWrap').classList.toggle('has-value', !!v);
      if (!v) {
        hideSug();
        if (state.comp !== null) { state.comp = null; updateCompHint(); refresh(true); } else updateCompHint();
        return;
      }
      if (state.comp !== null && COMPS[state.comp].name !== v) { state.comp = null; refresh(true); }
      const cands = searchComps(v);
      if (cands.length === 1 && cands[0].name.toLowerCase() === v.toLowerCase()) { selectComp(cands[0].idx); return; }
      renderSug(cands);
      const h = hint();
      h.classList.add('show');
      h.textContent = cands.length ? ('匹配 ' + cands.length + ' 场，从列表选一场') : '没找到，换个关键词';
    });
    compInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') { hideSug(); return; }
      if (!SUG.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        SUG_IDX = e.key === 'ArrowDown' ? Math.min(SUG.length - 1, SUG_IDX + 1) : Math.max(0, SUG_IDX - 1);
        $$('#compSug .sug').forEach((el, i) => el.classList.toggle('sel', i === SUG_IDX));
        const cur = $('#compSug .sug.sel'); if (cur) cur.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const pick = SUG_IDX >= 0 ? SUG[SUG_IDX] : SUG[0];
        if (pick) selectComp(pick.idx);
      }
    });
    $('#compSug').addEventListener('mousedown', e => {
      if (e.target.closest('.sug-open')) return; // 外链直接打开，不选中
      const el = e.target.closest('.sug'); if (!el) return;
      e.preventDefault();
      const c = SUG[parseInt(el.dataset.i, 10)];
      if (c) selectComp(c.idx);
    });
    compInput.addEventListener('blur', () => { setTimeout(hideSug, 180); });
    compInput.addEventListener('change', () => {
      const v = compInput.value.trim();
      if (!v) { compInput.value = ''; $('#compWrap').classList.remove('has-value'); state.comp = null; updateCompHint(); refresh(true); }
      else if (state.comp === null) { const h = hint(); h.classList.add('show'); h.textContent = '请从下拉列表点选一场'; }
    });
    $('#compClear').addEventListener('click', () => {
      compInput.value = ''; $('#compWrap').classList.remove('has-value');
      state.comp = null; hideSug(); updateCompHint(); refresh(true);
    });

    // event (single select)
    $('#fEvent').addEventListener('change', e => { state.event = e.target.value; refresh(true); });
    document.addEventListener('click', e => {
      const dd2 = $('#cmpCtryDD'); if (dd2.open && !dd2.contains(e.target)) dd2.open = false;
    });
    $('#roundSeg').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      state.round = b.dataset.round;
      $$('#roundSeg button').forEach(x => x.classList.toggle('active', x === b));
      refresh(true);
    });
    $('#fFormat').addEventListener('change', e => { state.format = e.target.value; refresh(true); });
    $('#fCum').addEventListener('change', e => { state.cum = e.target.value; refresh(true); });
    ['cut', 'tl'].forEach(prefix => {
      const cond = $('#' + prefix + 'Cond'), a = $('#' + prefix + 'A'), b = $('#' + prefix + 'B');
      const unit = $('#' + prefix + 'Unit');
      const handler = () => { setRangeState(prefix); refresh(true); };
      cond.addEventListener('change', handler);
      unit.addEventListener('change', handler);
      a.addEventListener('input', debounce(handler, 240)); b.addEventListener('input', debounce(handler, 240));
    });

    $('#brandHome').addEventListener('click', e => {
      e.preventDefault(); switchTab('evolution');
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { window.scrollTo(0, 0); }
    });

    // reset
    $('#resetBtn').addEventListener('click', () => {
      state = JSON.parse(JSON.stringify(DEFAULT_STATE));
      cmp = JSON.parse(JSON.stringify(DEFAULT_CMP));
      evo = JSON.parse(JSON.stringify(DEFAULT_EVO));
      evoMetric = 'tl';
      evTrendEv = '333';
      corr = { y: 'tl' };
      $('#filterbar').classList.remove('open');
      $('#fbToggle').textContent = '更多筛选 ▾';
      initCompareControls();
      syncControls(); syncLocalUI();
      refresh(true);
    });

    // tabs
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) switchTab(b.dataset.tab); });

    // evolution tab
    $('#evoMetricSeg2').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      evo.metric = b.dataset.m; syncLocalUI(); renderEvolutionTab();
    });

    // events tab
    $('#evoMetricSeg').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      evoMetric = b.dataset.metric; syncLocalUI(); renderEvents(CUR.baseAll);
    });
    $('#evTrendSel').addEventListener('change', e => {
      evTrendEv = e.target.value; renderEventTrend(levelFirstRows(CUR.baseAll));
    });

    // country tab
    $('#cmpYear').addEventListener('change', e => { cmp.year = e.target.value; renderCountry(); });
    $('#cmpRound').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      cmp.round = b.dataset.round; syncLocalUI(); renderCountry();
    });
    $('#cmpCtryList').addEventListener('change', e => {
      if (e.target.type !== 'checkbox') return;
      const ci = parseInt(e.target.value, 10);
      const el = $('#cmpCtryText');
      if (e.target.checked) {
        if (cmp.ctries.length >= 6) {
          e.target.checked = false;
          el.textContent = '最多 6 个，先取消一个';
          setTimeout(() => { if (el.textContent === '最多 6 个，先取消一个') updateCmpCtryText(); }, 1800);
          return;
        }
        if (cmp.ctries.indexOf(ci) === -1) cmp.ctries.push(ci);
      } else {
        cmp.ctries = cmp.ctries.filter(x => x !== ci);
      }
      updateCmpCtryText();
      renderCompareTrends();
    });

    // correlation tab
    $('#corrYSeg').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      corr.y = b.dataset.y; syncLocalUI(); renderCorr();
    });

    // export
    $('#exportBtn').addEventListener('click', exportRows);
    $('#exportBtn2').addEventListener('click', exportRows);

    // 顶栏 / 二级菜单滚动加深阴影
    const onScroll = () => document.body.classList.toggle('is-scrolled', window.scrollY > 6);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { $('#cmpCtryDD').open = false; hideSug(); }
    });
  }

  /* ================= master render & tabs ================= */
  function refresh(resetPage) {
    const res = computeFiltered();
    CUR.baseAll = res.baseAll; CUR.base = res.base; CUR.rows = res.rows;
    if (SELX.length) syncSelx();
    renderKpis(res.rows);
    const tab = CUR.tab;
    if (tab === 'overview') renderOverview();
    else if (tab === 'evolution') renderEvolutionTab();
    else if (tab === 'country') renderCountry();
    else if (tab === 'events') renderEvents(res.baseAll);
    else if (tab === 'corr') renderCorr();
    else if (tab === 'quality') renderQuality();
  }
  function switchTab(name) {
    if (!name) return;
    CUR.tab = name;
    $$('#tabs .tab').forEach(b => {
      const on = b.dataset.tab === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
    refresh(true);
    // 切换视图后回到页面顶部，否则停在上一页的滚动位置会误以为没切换
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
    revealPanel();
    requestAnimationFrame(() => { setTimeout(() => { Object.keys(charts).forEach(k => { try { charts[k].resize(); } catch (e) { } }); }, 30); });
  }
  // 重新触发子元素的入场动画
  function revealPanel() {
    const p = document.querySelector('.tab-panel.active'); if (!p) return;
    p.classList.remove('reveal');
    if (REDUCED) return;
    void p.offsetWidth;
    p.classList.add('reveal');
  }

  function init() {
    COMPS.forEach(c => { c._s = (c.name + ' ' + c.nameEn + ' ' + c.id + ' ' + c.country.zh).toLowerCase(); });
    CTRY_ROW_COUNT = new Array(CT.length).fill(0);
    ROWS.forEach(r => {
      CTRY_ROW_COUNT[r.ctry]++;
      if (r.rno === 1 && r.cat === 'official') FIRST_OFFICIAL_N++;
      else if (r.rno === 1 && r.cat === 'retired') FIRST_RETIRED_N++;
    });
    initContinentSelect();
    initFormats();
    initEventSelect();
    initEvTrendSelect();
    initCompareControls();
    injectHowto();
    bindEvents();
    enhanceFilterSelects();
    syncControls();
    syncLocalUI();
    initHost();
    CUR.tab = 'evolution';
    refresh(true);
    revealPanel();
  }
  init();
})();
