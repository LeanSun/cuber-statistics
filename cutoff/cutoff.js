/* ============================================================================
   及格线统计（按比赛场次进度）· 整页原生渲染
   数据源：cubing.com、WCA 官网、内部 WCA 数据模型（cutoff/data.js 的 window.__DATA__）
   统计口径：19,083 场按开赛日期升序编号第 1…19083 场，以「比赛场次进度」为横轴，
            等场次数量分箱，每场取代表值，追踪还原时限与及格线随场次推进的演进。
   对外暴露 window.CutoffPage = { init(root), destroy(), applyTheme() }。
   ============================================================================ */
(function () {
  'use strict';

  /* ================= 工具 ================= */
  const $ = (s, root) => (root || document).querySelector(s);
  const $$ = (s, root) => Array.from((root || document).querySelectorAll(s));
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtInt(n) { return (n === null || n === undefined || isNaN(n)) ? '—' : Math.round(n).toLocaleString('en-US'); }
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
    if (sec === 0) return '0';
    if (sec < 60) return trimNum(sec) + '秒';
    if (sec < 3600) return trimNum(sec / 60) + '分';
    return trimNum(sec / 3600) + '时';
  }
  /* 统计只用算术平均与计数；进度类图表直接画单场原始值，不再做统计聚合 */
  function mean(arr) {
    if (!arr.length) return null;
    let s = 0; for (let i = 0; i < arr.length; i++) s += arr[i];
    return s / arr.length;
  }
  function pct(a, digits) { return a === null || a === undefined || !isFinite(a) ? '—' : (a * 100).toFixed(digits === undefined ? 1 : digits) + '%'; }
  function chg(a, b) { if (a === null || b === null || a === undefined || b === undefined || a === 0) return null; return (b - a) / a * 100; }
  function fmtR(r) { if (r === null || r === undefined || isNaN(r)) return '—'; return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(3); }
  function debounce(fn, ms) { let t; return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(null, a), ms); }; }
  function pearson(xs, ys) {
    const n = xs.length; if (n < 3 || n !== ys.length) return null;
    let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; } mx /= n; my /= n;
    let sx = 0, sy = 0, sxy = 0;
    for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sx += dx * dx; sy += dy * dy; sxy += dx * dy; }
    return sx > 0 && sy > 0 ? sxy / Math.sqrt(sx * sy) : null;
  }
  function ranks(arr) {
    const o = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
    const r = new Array(arr.length);
    for (let i = 0; i < o.length; i++) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[o[k][1]] = avg; i = j; }
    return r;
  }
  function spearman(xs, ys) { if (xs.length < 3) return null; return pearson(ranks(xs), ranks(ys)); }
  const NICE_STEPS = [1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 300, 600, 900, 1200, 1800, 3600, 7200, 14400, 28800, 86400];
  function niceTimeAxis(range, splits) {
    if (!range) return null;
    const raw = Math.max(range.max - range.min, range.max * 0.04) / (splits || 6);
    let step = NICE_STEPS[NICE_STEPS.length - 1];
    for (let i = 0; i < NICE_STEPS.length; i++) if (NICE_STEPS[i] >= raw) { step = NICE_STEPS[i]; break; }
    const min = Math.max(0, Math.floor(range.min / step) * step);
    const max = Math.max(Math.ceil(range.max / step) * step, min + step);
    return { min, max, interval: step };
  }

  /* ================= 页面模板 ================= */
  function template() {
    return '' +
'<div class="cp-subbar" id="cpSubbar"><div class="cp-wrap cp-subbar-inner">' +
  '<span class="cp-label">视图</span>' +
  '<nav class="cp-tabs" id="cpTabs" role="tablist" aria-label="视图">' +
    '<button class="cp-tab active" data-ctab="evolution" role="tab" aria-selected="true" type="button">演进</button>' +
    '<button class="cp-tab" data-ctab="overview" role="tab" aria-selected="false" type="button">总览</button>' +
    '<button class="cp-tab" data-ctab="country" role="tab" aria-selected="false" type="button">国家 / 地区</button>' +
    '<button class="cp-tab" data-ctab="events" role="tab" aria-selected="false" type="button">项目对比</button>' +
    '<button class="cp-tab" data-ctab="corr" role="tab" aria-selected="false" type="button">人数 × 门槛</button>' +
    '<button class="cp-tab" data-ctab="quality" role="tab" aria-selected="false" type="button">口径</button>' +
  '</nav>' +
  '<div class="cp-tools">' +
    '<span class="cp-summary" id="cpSummary">正在计算…</span>' +
    '<button class="btn sm" id="cpExport" type="button">导出 CSV</button>' +
    '<button class="btn sm ghost" id="cpReset" type="button">重置</button>' +
  '</div>' +
'</div></div>' +

'<div class="cp-filterbar" id="cpFilterbar"><div class="cp-wrap">' +
  '<div class="cp-fb-row">' +
    '<div class="cp-fb-item cp-date cp-fb-collapse"><span class="cp-lbl">日期</span>' +
      '<input class="ctl" type="date" id="fFrom" min="2003-01-01" max="2027-12-31" value="2003-01-01" aria-label="起始日期">' +
      '<span class="cp-dash">–</span>' +
      '<input class="ctl" type="date" id="fTo" min="2003-01-01" max="2027-12-31" value="2027-12-31" aria-label="结束日期">' +
    '</div>' +
    '<span class="cp-sep cp-fb-collapse"></span>' +
    '<div class="cp-fb-item"><span class="cp-lbl">项目</span><select class="ctl" id="fEvent" aria-label="项目"></select></div>' +
    '<div class="cp-fb-item"><select class="ctl" id="fContinent" aria-label="大洲"></select></div>' +
    '<div class="cp-fb-item"><select class="ctl" id="fCountry" aria-label="国家或地区"></select></div>' +
    '<div class="cp-fb-item"><select class="ctl" id="fFormat" aria-label="赛制"></select>' +
      '<select class="ctl" id="fCum" aria-label="时限类型"><option value="any">时限：全部</option><option value="normal">仅非累计</option><option value="cum">仅累计</option></select>' +
    '</div>' +
    '<div class="cp-fb-item cp-fb-collapse"><div class="cp-seg sm" id="roundSeg" role="group" aria-label="轮次">' +
      '<button type="button" data-round="first" class="active" title="第 1 轮，含只有一轮的比赛">初赛</button>' +
      '<button type="button" data-round="second" title="总轮数 ≥ 3 时的第 2 轮">复赛</button>' +
      '<button type="button" data-round="semi" title="总轮数为 4 时的第 3 轮">半决赛</button>' +
      '<button type="button" data-round="final" title="该场该项目的最后一轮，含唯一轮">决赛</button>' +
      '<button type="button" data-round="all">全部</button>' +
    '</div></div>' +
    '<button class="btn sm cp-fb-toggle" id="cpFbToggle" type="button">更多筛选 ▾</button>' +
  '</div>' +
  '<div class="cp-fb-row" style="margin-top:6px">' +
    '<div class="cp-fb-item"><div class="cp-input-wrap" id="compWrap" style="width:200px">' +
      '<input class="ctl" id="fComp" placeholder="搜索比赛（名称 / ID）" autocomplete="off" aria-label="比赛">' +
      '<button class="cp-clear" id="compClear" type="button" aria-label="清除比赛筛选">×</button>' +
      '<div class="cp-sug" id="compSug"></div>' +
    '</div><span class="cp-comp-hint" id="compHint"></span>' +
    '<a class="cp-comp-open" id="compOpen" target="_blank" rel="noopener" style="display:none">cubing ↗</a></div>' +
    '<div class="cp-fb-item"><span class="cp-lbl">进度分档</span>' +
      '<div class="cp-seg sm" id="binSeg" role="group" aria-label="场次进度分档">' +
        '<button type="button" data-bin="24">粗</button><button type="button" data-bin="48" class="active">中</button><button type="button" data-bin="80">细</button>' +
      '</div>' +
    '</div>' +
  '</div>' +
'</div></div>' +

'<main class="cp-wrap cp-main" id="cpMain">' +
  '<div class="cp-page-head">' +
    '<div><h1>全世界魔方比赛，<span class="cp-grad">门槛</span>怎么变？</h1>' +
      '<p class="cp-sub">按<b>比赛场次进度</b>统计 · 当前看 <b id="phEvent">三阶</b> · <span id="phScope">全球</span> · 还原时限与及格线</p></div>' +
    '<div class="cp-head-meta">' +
      '<span class="cp-meta-chip"><b>19,083</b> 场赛事</span>' +
      '<span class="cp-meta-chip"><b>142</b> 个国家 / 地区</span>' +
      '<span class="cp-meta-chip"><b>265,130</b> 条轮次</span>' +
      '<span class="cp-meta-chip">数据截至 <b>2026-12-29</b></span>' +
    '</div>' +
  '</div>' +

  /* 01 演进 */
  '<section class="cp-panel active" id="panel-evolution">' +
    '<div class="cp-tab-lead"><b>演进</b><span>随着比赛一场场办下去（第 1 场 → 第 19,083 场），还原时限与及格线怎么变？横轴为比赛场次序号，每场一个点</span></div>' +
    '<div class="cp-card">' +
      '<div class="cp-card-head"><div><h3>还原时限和及格线（单场实测值）随场次进度的演进</h3>' +
        '<p class="cp-desc">把当前筛选命中的比赛按开赛先后排成一列，每场比赛直接画一个点（采用该场首轮原始门槛，不做聚合）。蓝点 = 还原时限，橙点 = 及格线，越低 = 门槛越严</p></div>' +
        '<div class="cp-card-tools"><div class="cp-seg" id="evoMetricSeg"><button type="button" data-m="both" class="active">两项</button><button type="button" data-m="tl">时限</button><button type="button" data-m="cut">及格线</button></div></div>' +
      '</div>' +
      '<div id="chartEvoLine" class="cp-chart" style="height:460px"></div>' +
      '<div class="cp-note" id="evoNote"></div>' +
    '</div>' +
    '<div class="cp-grid cp-grid-7-5">' +
      '<div class="cp-card">' +
        '<div class="cp-card-head"><div><h3>每个进度档里，多少比赛写了门槛？</h3>' +
          '<p class="cp-desc">每档两根柱：蓝 = 写了还原时限的比例，橙 = 写了及格线的比例（0–100%）。三阶几乎不设及格线，橙柱很低是正常的</p></div></div>' +
        '<div id="chartEvoBox" class="cp-chart" style="height:360px"></div>' +
      '</div>' +
      '<div class="cp-card">' +
        '<div class="cp-card-head"><div><h3>当前筛选读数</h3><p class="cp-desc">上面的筛选变了，这里跟着变</p></div></div>' +
        '<div class="cp-quick" id="evoFacts"></div>' +
      '</div>' +
    '</div>' +
  '</section>' +

  /* 02 总览 */
  '<section class="cp-panel" id="panel-overview">' +
    '<div class="cp-tab-lead"><b>总览</b><span>命中多少场、门槛长什么样、及格线卡在时限的什么位置</span></div>' +
    '<div class="cp-kpis">' +
      '<div class="cp-kpi"><div class="cp-kl">赛事场次</div><div class="cp-kv" id="kpiComps">—</div><div class="cp-ks" id="kpiCompsSub">—</div></div>' +
      '<div class="cp-kpi"><div class="cp-kl">轮次条目</div><div class="cp-kv" id="kpiRows">—</div><div class="cp-ks" id="kpiRowsSub">—</div></div>' +
      '<div class="cp-kpi"><div class="cp-kl">有还原时限</div><div class="cp-kv" id="kpiTl">—</div><div class="cp-ks" id="kpiTlSub">—</div></div>' +
      '<div class="cp-kpi"><div class="cp-kl">有及格线</div><div class="cp-kv" id="kpiCut">—</div><div class="cp-ks" id="kpiCutSub">—</div></div>' +
      '<div class="cp-kpi"><div class="cp-kl">覆盖国家 / 地区</div><div class="cp-kv" id="kpiCtry">—</div><div class="cp-ks" id="kpiCtrySub">—</div></div>' +
    '</div>' +
    '<div class="cp-insights" id="ovInsights"></div>' +
    '<div class="cp-grid cp-grid-7-5">' +
      '<div class="cp-card"><div class="cp-card-head"><div><h3>及格线通常卡在时限的什么位置？</h3>' +
        '<p class="cp-desc">同时写了及格线和还原时限的每一轮，算「及格线 ÷ 时限」。柱子越高 = 落在这一档的比赛越多</p></div>' +
        '<div class="cp-card-tools"><span class="cp-chip gray" id="scatterCount">0 轮</span></div></div>' +
        '<div id="chartRatioHist" class="cp-chart" style="height:400px"></div></div>' +
      '<div class="cp-card"><div class="cp-card-head"><div><h3>有多少轮真的写了门槛？</h3>' +
        '<p class="cp-desc">整条 = 100%：深蓝 = 两项都写了，浅蓝 = 只写了时限，橙 = 只写了及格线，灰 = 两项都没写</p></div></div>' +
        '<div id="chartCutMix" class="cp-chart" style="height:400px"></div></div>' +
    '</div>' +
    '<div class="cp-grid cp-grid-7-5">' +
      '<div class="cp-card"><div class="cp-card-head"><div><h3>及格线相对时限变紧还是变松？（按场次进度）</h3>' +
        '<p class="cp-desc">每根柱子 = 该进度档「及格线 ÷ 时限」的平均（只算同时写了及格线与时限的首轮）。越低 = 卡得越紧；50% = 恰好一半</p></div></div>' +
        '<div id="chartRatio" class="cp-chart" style="height:340px"></div></div>' +
      '<div class="cp-card"><div class="cp-card-head"><div><h3>大家最爱填的及格线数值</h3>' +
        '<p class="cp-desc">有及格线的轮次里，哪些数值出现最多（前 10 种）<span id="cutFavMeta"></span></p></div></div>' +
        '<div id="chartCutFav" class="cp-chart" style="height:340px"></div></div>' +
    '</div>' +
  '</section>' +

  /* 03 国家 / 地区 */
  '<section class="cp-panel" id="panel-country">' +
    '<div class="cp-tab-lead"><b>国家 / 地区</b><span>同一个场次进度段里，谁的门槛更严？项目跟随上方（<span id="cmpEvName">三阶</span>）</span></div>' +
    '<div class="cp-card">' +
      '<div class="cp-card-head"><div><h3>选一个场次进度段</h3><p class="cp-desc">本页只看这一段进度里的比赛、这个轮次；大洲跟随上方筛选</p></div>' +
        '<div class="cp-card-tools"><select class="ctl" id="cmpBin" style="width:auto" aria-label="场次进度段"></select>' +
        '<div class="cp-seg" id="cmpRound"><button type="button" data-round="first" class="active">初赛</button><button type="button" data-round="final">决赛</button><button type="button" data-round="all">全部</button></div></div>' +
      '</div>' +
      '<div class="cp-mini-kpis">' +
        '<div class="cp-mini-kpi"><div class="cp-ml">有记录的国家 / 地区</div><div class="cp-mv" id="cmpCountries">—</div><div class="cp-ms" id="cmpCountriesSub">—</div></div>' +
        '<div class="cp-mini-kpi"><div class="cp-ml">全球时限平均</div><div class="cp-mv" id="cmpGlobalTL">—</div><div class="cp-ms" id="cmpGlobalTLSub">—</div></div>' +
        '<div class="cp-mini-kpi"><div class="cp-ml">全球及格线平均</div><div class="cp-mv" id="cmpGlobalCut">—</div><div class="cp-ms" id="cmpGlobalCutSub">—</div></div>' +
        '<div class="cp-mini-kpi"><div class="cp-ml">设有及格线的国家 / 地区</div><div class="cp-mv" id="cmpCutCtry">—</div><div class="cp-ms" id="cmpCutCtrySub">—</div></div>' +
      '</div>' +
    '</div>' +
    '<div class="cp-card"><div class="cp-card-head"><div><h3>哪个国家 / 地区的时限最严？</h3>' +
      '<p class="cp-desc">每根横条 = 该国在这一进度段首轮还原时限的平均，越短越严；虚线 = 全球平均。默认画最严的 10 个，点横条可加进下方逐年（按进度）对比</p></div></div>' +
      '<div id="chartCmpRank" class="cp-chart" style="height:420px"></div>' +
      '<div class="cp-note" id="cmpNote"></div></div>' +
    '<div class="cp-card">' +
      '<div class="cp-card-head"><div><h3>选中地区的历年变化（按场次进度）</h3>' +
        '<p class="cp-desc">同一项目、同一轮次；最多同时 6 个。左图 = 时限平均（越往下越严），右图 = 设了及格线的轮次比例</p></div>' +
        '<div class="cp-card-tools"><details class="cp-dd" id="cmpCtryDD"><summary><span id="cmpCtryText">已选 5 个国家/地区</span></summary><div class="cp-dd-panel"><div class="cp-dd-list" id="cmpCtryList"></div></div></details></div>' +
      '</div>' +
      '<div class="cp-grid cp-grid-2">' +
        '<div><div class="cp-subtitle">时限平均<span>越往下 = 越严</span></div><div id="chartCmpTrendTL" class="cp-chart" style="height:290px"></div></div>' +
        '<div><div class="cp-subtitle">设了及格线的轮次比例<span>越高 = 越常用及格线</span></div><div id="chartCmpTrendCut" class="cp-chart" style="height:290px"></div></div>' +
      '</div>' +
      '<p class="cp-foot">中国香港、中国澳门、中国台湾在 WCA 中为独立代表地区，单列；中国大陆对应 WCA 的 China。</p>' +
    '</div>' +
  '</section>' +

  /* 04 项目对比 */
  '<section class="cp-panel" id="panel-events">' +
    '<div class="cp-tab-lead"><b>项目对比</b><span>每个项目单独统计，不混在一起；不受上方项目选择影响</span></div>' +
    '<div class="cp-card">' +
      '<div class="cp-card-head"><div><h3>各项目的门槛，随场次进度变严了还是变松了？</h3>' +
        '<p class="cp-desc">每个项目拿最早 30% 的场次和最近 30% 的场次比平均，算变化百分比。柱子向下（红）= 时间变短、门槛更严；向上（绿）= 变长、更松</p></div>' +
        '<div class="cp-card-tools"><div class="cp-seg" id="evoMetricSeg2"><button type="button" data-metric="tl" class="active">还原时限</button><button type="button" data-metric="cut">及格线</button></div></div>' +
      '</div>' +
      '<div id="chartEvolution" class="cp-chart" style="height:400px"></div>' +
      '<p class="cp-foot" id="evoFoot"></p>' +
    '</div>' +
    '<div class="cp-grid cp-grid-2">' +
      '<div class="cp-card"><div class="cp-card-head"><div><h3>各项目首轮的平均门槛</h3>' +
        '<p class="cp-desc">当前筛选里，每个项目自己的首轮平均，从长到短排；跟随上面「还原时限 / 及格线」开关</p></div></div>' +
        '<div id="chartEventMedians" class="cp-chart" style="height:420px"></div></div>' +
      '<div class="cp-card"><div class="cp-card-head"><div><h3>同一场比赛，决赛比初赛更严吗？</h3>' +
        '<p class="cp-desc">只看同一场、同项目里初赛和决赛都写了时限的场次。每根横条 = 该项目「决赛时限比初赛短」的场次占比</p></div></div>' +
        '<div id="chartFinalGap" class="cp-chart" style="height:420px"></div></div>' +
    '</div>' +
    '<div class="cp-card">' +
      '<div class="cp-card-head"><div><h3>挑一个项目，看它的门槛随场次进度怎么变</h3>' +
        '<p class="cp-desc">一次只看一个项目的单场实测值（每场一个点），避免十几个项目挤在一张图里</p></div>' +
        '<div class="cp-card-tools"><select class="ctl" id="evTrendSel" style="width:auto" aria-label="选择项目"></select></div>' +
      '</div>' +
      '<div id="chartEventTrend" class="cp-chart" style="height:340px"></div>' +
    '</div>' +
  '</section>' +

  /* 05 人数 × 门槛 */
  '<section class="cp-panel" id="panel-corr">' +
    '<div class="cp-tab-lead"><b>人数 × 门槛</b><span>比赛人越多，门槛会越严吗？按参赛人数从少到多分成 5 组来比</span></div>' +
    '<div class="cp-card">' +
      '<div class="cp-card-head"><div><h3>人多，门槛就更严吗？</h3>' +
        '<p class="cp-desc">把当前筛选里的每一轮按参赛人数从少到多排队，平均切成 5 组，看每组门槛的平均</p></div>' +
        '<div class="cp-card-tools"><span class="cp-lbl-inline">看哪个门槛</span>' +
        '<div class="cp-seg" id="corrYSeg"><button type="button" data-y="tl" class="active">还原时限</button><button type="button" data-y="cut">及格线</button><button type="button" data-y="ratio">及格线占时限</button></div></div>' +
      '</div>' +
      '<div class="cp-tiles" id="corrTiles"></div>' +
      '<div class="cp-grid cp-grid-7-5">' +
        '<div><div id="chartCorrBin" class="cp-chart" style="height:420px"></div><div class="cp-note" id="corrNote"></div></div>' +
        '<div><div class="cp-subtitle">有及格线 vs 没有<span>两类比赛的平均参赛人数</span></div><div id="chartCorrPresence" class="cp-chart" style="height:380px"></div></div>' +
      '</div>' +
    '</div>' +
  '</section>' +

  /* 06 口径 */
  '<section class="cp-panel" id="panel-quality">' +
    '<div class="cp-tab-lead"><b>口径</b><span>数据从哪来、场次进度怎么算、哪些年份不全、怎么导出</span></div>' +
    '<div class="cp-audit" id="auditStats"></div>' +
    '<div class="cp-card"><div class="cp-card-head"><div><h3>数据完整度：每档进度里写了门槛的比例</h3>' +
      '<p class="cp-desc">全部项目（不受筛选影响）：每档两根柱，蓝 = 写了还原时限的比例，橙 = 写了及格线的比例（0–100%）；鼠标移上去能看到该档共多少条首轮记录</p></div></div>' +
      '<div id="chartQuality" class="cp-chart" style="height:370px"></div></div>' +
    '<div class="cp-grid cp-grid-7-5">' +
      '<div class="cp-card"><div class="cp-card-head"><div><h3>哪些项目最常没写还原时限</h3>' +
        '<p class="cp-desc">按缺失条数排前 10；最少步、多盲在官方数据里本来就没有时限这一项</p></div></div>' +
        '<div id="chartMissing" class="cp-chart" style="height:380px"></div></div>' +
      '<div class="cp-card"><div class="cp-card-head"><div><h3>数据来源与统计口径</h3></div></div>' +
        '<ul class="cp-bullets">' +
          '<li><b>数据来源</b>：cubing.com、WCA 官网，以及内部下载的 WCA 数据模型（WCA developer 数据库转储 2026-12-28 + 官方成绩导出 2026-12-30，7,208,070 条成绩）。</li>' +
          '<li><b>场次进度口径</b>：19,083 场赛事按开赛日期升序编号第 1 场…第 19,083 场；横轴以「比赛场次进度」替代年份，每场直接采用首轮原始时限与及格线（单场实测值，不做聚合）按场次序号落点；分档只用于覆盖率等比例统计。</li>' +
          '<li>19,083 场 = 转储 19,465 场 − 已取消 382 场；另有 13 场 2027 年新公布赛事尚未入库；2 场没有轮次记录（Perry Open 2013、Cube at 50 Kenya 2024）。</li>' +
          '<li>还原时限 2013 年起才系统记录（2011 年 7 条孤例），所以时限比较从 2013 年起的那一段进度看起。</li>' +
          '<li>及格线 2005 年起有记录，2013 年前录入不全。排名与比较只用时间类及格线；最少步（步数）、多盲（编码）单列保留。</li>' +
          '<li>日期用轮次当天的场馆当地日期；缺失值不补、不裁异常值；每轮明细可导出 CSV 自行核对。</li>' +
        '</ul>' +
        '<div class="cp-export"><button class="btn primary" id="cpExport2" type="button">导出当前筛选明细 CSV</button>' +
          '<span>18 列：场次序号、日期、比赛、国家、项目、轮次、赛制、及格线、时限、人数等</span></div>' +
      '</div>' +
    '</div>' +
  '</section>' +
'</main>';
  }

  /* ================= 运行时状态 ================= */
  let RAW, EV, EV_LIST, EV_IDS, CONT, CT, FMT, FMT_IDS, DATES, META, COMPS, ROWS, QUAL, PEOPLE, PROG;
  let ROOT = null, charts = {}, listeners = [], booted = false;
  let THEME = 'light';
  const C_LIGHT = {
    ink: '#141a22', ink2: '#57647a', muted: '#5c6875', grid: '#e8edf4', axis: '#c8d2de',
    blue: '#2f6feb', blueSoft: '#8fb3f7', orange: '#f08c1a', orangeSoft: '#f7b077',
    green: '#1f9e5c', red: '#e54b52', yellow: '#e0a20b', purple: '#a167f1', gray: '#94a3b8'
  };
  const C_DARK = {
    ink: '#e8edf5', ink2: '#9aa8bc', muted: '#8d9bb0', grid: '#252f3d', axis: '#34404f',
    blue: '#5b95ff', blueSoft: '#274a87', orange: '#e0913f', orangeSoft: '#7a4d1c',
    green: '#4cc38a', red: '#fe676a', yellow: '#f0c04a', purple: '#b585ff', gray: '#64748b'
  };
  let C = Object.assign({}, C_LIGHT);

  const ROUND_LABEL = { first: '初赛', second: '复赛', semi: '半决赛', final: '决赛', all: '全部轮次' };
  const DEFAULT_STATE = { from: '2003-01-01', to: '2027-12-31', cont: '', ctry: -1, comp: null, event: '333', round: 'first', format: '', cum: 'any', nbins: 48 };
  let state = Object.assign({}, DEFAULT_STATE);
  let cmp = { bin: null, round: 'first', ctries: null };
  let evoMetric = 'both';
  let evoMetric2 = 'tl';
  let evTrendEv = '333';
  let corr = { y: 'tl' };
  let CUR = { tab: 'evolution', baseAll: [], base: [], rows: [], buckets: [] };
  let CMP = null;
  let SUG = [], SUG_IDX = -1;
  const FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",Roboto,Helvetica,Arial,sans-serif';

  /* ================= 数据解码 ================= */
  function decodeData() {
    RAW = window.__DATA__;
    if (!RAW) return false;
    EV = {}; EV_LIST = [];
    RAW.events.forEach((e, i) => { const o = { idx: i, id: e[0], zh: e[1], en: e[2], cat: e[3], order: e[4], cutUnit: e[5] }; EV[e[0]] = o; EV_LIST.push(o); });
    EV_IDS = EV_LIST.slice().sort((a, b) => a.order - b.order).map(e => e.id);
    CONT = RAW.continents.map((c, i) => ({ idx: i, key: c[0], zh: c[1], en: c[2] }));
    CT = RAW.countries.map((c, i) => ({ idx: i, id: c[0], zh: c[1], en: c[2], iso: c[3], cont: c[4] }));
    FMT = {}; FMT_IDS = [];
    RAW.formats.forEach(f => { FMT[f[0]] = { id: f[0], zh: f[1], short: f[2] }; FMT_IDS.push(f[0]); });
    DATES = RAW.dates; META = RAW.meta; QUAL = RAW.quality || {}; PEOPLE = RAW.people || {}; PROG = RAW.prog || null;
    COMPS = RAW.comps.map((c, i) => ({ idx: i, id: c[0], name: c[10] || c[1], nameEn: c[1], ci: c[2], country: CT[c[2]], cont: CT[c[2]].cont, start: c[3], end: c[4], city: c[5], parts: c[6] || 0, alias: c[11] || null }));
    ROWS = RAW.rows.split(';').map((s, i) => {
      const a = s.split(','), g = k => a[k] === '~' ? null : parseInt(a[k], 36);
      const di = g(0), ci = g(1), ei = g(2), rc = parseInt(a[3], 36), fl = parseInt(a[6], 36);
      const e = EV_LIST[ei], date = DATES[di], c = COMPS[ci];
      return {
        i, di, date, yr: date.slice(0, 4), comp: ci, ctry: c.ci,
        ev: e.id, ei, rno: Math.floor(rc / 10), tot: rc % 10,
        cut: g(4), tl: g(5), cum: !!(fl & 1), sched: !!((fl >> 1) & 1),
        fmt: FMT_IDS[parseInt(a[7], 36)], ep: parseInt(a[8], 36) || 0,
        cat: e.cat, isTimeCut: e.cutUnit === 'time', cutUnit: e.cutUnit
      };
    });
    return true;
  }

  /* ================= 场次进度（核心） ================= */
  /* 单场口径：每场比赛就是一条原始记录，直接采用该场门槛值，不做聚合。
     分档只用于「覆盖率」等比例统计：把筛选命中的比赛按 comp（开赛日期升序）等场次数量分成 k 档，
     分档边界与场次归属共用同一套 bounds（旧实现 round/floor 混用会在筛选后错位）。 */
  function progressBuckets(rows, k) {
    const set = new Set();
    for (let i = 0; i < rows.length; i++) set.add(rows[i].comp);
    const compList = Array.from(set).sort((a, b) => a - b);
    const M = compList.length;
    if (!M) return [];
    k = Math.min(k || 48, M);
    const bounds = [];
    for (let b = 0; b <= k; b++) bounds.push(Math.round(b * M / k));
    const binOf = new Map();
    const bs = [];
    for (let b = 0; b < k; b++) {
      const i0 = bounds[b], i1 = Math.max(i0, bounds[b + 1] - 1);
      for (let p = i0; p <= i1; p++) binOf.set(compList[p], b);
      const cFirst = compList[i0], cLast = compList[i1];
      bs.push({
        b, i0, i1, seq0: cFirst + 1, seq1: cLast + 1,
        date0: COMPS[cFirst].start, date1: COMPS[cLast].start,
        pct: (i0 + i1 + 1) / 2 / M * 100,
        nComps: i1 - i0 + 1,
        nRows: 0, tl: [], cut: [], ratio: [], tlN: 0, cutN: 0
      });
    }
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], bi = binOf.get(r.comp);
      if (bi === undefined) continue;
      const o = bs[bi];
      o.nRows++;
      if (r.tl !== null) { o.tl.push(r.tl); o.tlN++; }
      if (r.isTimeCut && r.cut !== null) { o.cut.push(r.cut); o.cutN++; }
      if (r.tl !== null && r.isTimeCut && r.cut !== null && r.tl > 0) o.ratio.push(r.cut / r.tl);
    }
    for (const o of bs) {
      o.tlAvg = o.tl.length ? mean(o.tl) / 100 : null;        // 秒（平均）
      o.cutAvg = o.cut.length ? mean(o.cut) / 100 : null;
      o.ratioAvg = o.ratio.length ? mean(o.ratio) : null;
      o.tlCov = o.nRows ? o.tlN / o.nRows : 0;
      o.cutCov = o.nRows ? o.cutN / o.nRows : 0;
      o.label = o.seq0 === o.seq1 ? ('第 ' + fmtInt(o.seq0) + ' 场') : ('第 ' + fmtInt(o.seq0) + '–' + fmtInt(o.seq1) + ' 场');
    }
    return bs;
  }
  /* 单场数据点：x = 全局场次序号（comp 下标 + 1），y = 该场首轮原始值（厘秒），不聚合 */
  function compPoints(rows) {
    const pts = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      pts.push({ seq: r.comp + 1, comp: r.comp, date: r.date, ctry: r.ctry, ev: r.ev, rno: r.rno, tot: r.tot, tl: r.tl, cut: r.cut, isTimeCut: r.isTimeCut, ep: r.ep });
    }
    pts.sort((a, b) => a.seq - b.seq || a.rno - b.rno);
    return pts;
  }
  function bucketLabel(o) { return o.label; }
  /* x 轴简洁标签：场次进度用「第 N 场」的千分位缩写（如 1.4k），避免 48 个区间串挤成一团；
     完整区间 / 日期 / 累计进度在 tooltip 里给出 */
  function bucketAxis(o) { return o.seq0 >= 1000 ? trimNum(o.seq0 / 1000) + 'k' : String(o.seq0); }
  function bucketTip(o) {
    return '<b>' + o.label + '</b> <span style="color:#57647a">· 进度 ' + o.pct.toFixed(1) + '% · ' + o.date0 + ' ~ ' + o.date1 + '</span>';
  }

  /* ================= 筛选 ================= */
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
    const bm = baseMatcher(), baseAll = [], base = [], rows = [];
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
      rows.push(r);
    }
    return { baseAll, base, rows };
  }

  /* ================= 图表基础 ================= */
  function getChart(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    if (!charts[id]) charts[id] = echarts.init(el, null, { renderer: 'canvas' });
    return charts[id];
  }
  function setOpt(id, option) {
    const ch = getChart(id); if (!ch) return;
    ch.setOption(option, true);
  }
  function emptyChart(id, text) {
    const el = document.getElementById(id); if (!el) return;
    if (charts[id]) { charts[id].dispose(); delete charts[id]; }
    el.innerHTML = '<div class="cp-empty">' + esc(text) + '</div>';
    el.style.height = '150px';
  }
  function clearEmpty(id, h) {
    const el = document.getElementById(id); if (!el) return;
    if (el.querySelector('.cp-empty')) el.innerHTML = '';
    if (h) el.style.height = h + 'px';
  }
  function setChartHeight(id, h) { const el = document.getElementById(id); if (!el) return; el.style.height = h + 'px'; if (charts[id]) charts[id].resize(); }
  function baseTooltip(extra) { return Object.assign({ backgroundColor: C.ink, borderWidth: 0, textStyle: { color: '#fff', fontSize: 12, fontFamily: FONT }, extraCssText: 'border-radius:9px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:8px 12px;' }, extra || {}); }
  function baseAxis(extra) { return Object.assign({ axisLine: { lineStyle: { color: C.axis } }, axisTick: { show: false }, splitLine: { lineStyle: { color: C.grid } } }, extra || {}); }
  function legendBase(extra) { return Object.assign({ textStyle: { color: C.ink2, fontSize: 12, fontFamily: FONT }, itemWidth: 12, itemHeight: 10, icon: 'roundRect' }, extra || {}); }
  function gradH(c1, c2) { return new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: c1 }, { offset: 1, color: c2 }]); }
  function gradV(c1, c2) { return new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: c1 }, { offset: 1, color: c2 }]); }
  function countUp(el, text) { if (el) el.textContent = text; }
  function setTake(id, html) {
    const el = document.getElementById(id); if (!el) return;
    let t = el.querySelector('.cp-take');
    if (!html) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement('div'); t.className = 'cp-take'; el.appendChild(t); }
    t.innerHTML = html;
  }

  function scopeText() {
    return EV[state.event].zh + ' · ' + (state.ctry >= 0 ? CT[state.ctry].zh : (state.cont ? CONT.find(c => c.key === state.cont).zh : '全球')) +
      ' · ' + ROUND_LABEL[state.round] + ' · ' + state.from + ' 至 ' + state.to;
  }

  /* ================= 01 演进（按场次进度·单场实测值） ================= */
  function renderEvolutionTab() {
    const rows = CUR.rows, buckets = CUR.buckets;
    if (!rows.length || !buckets.length) {
      emptyChart('chartEvoLine', '当前筛选下没有轮次，先放宽日期或地区');
      emptyChart('chartEvoBox', '当前筛选下没有足够的场次');
      document.getElementById('evoNote').textContent = '当前筛选下没有数据。';
      document.getElementById('evoFacts').innerHTML = '<div class="cp-qr"><div class="cp-ql">当前筛选</div><div class="cp-qv">—</div><div class="cp-qs">没有轮次记录</div></div>';
      return;
    }
    clearEmpty('chartEvoLine', 460);
    const evObj = EV[state.event];
    const pts = compPoints(rows);
    const wantTl = evoMetric !== 'cut', wantCut = evoMetric !== 'tl';
    const tlPts = pts.filter(p => p.tl !== null);
    const cutPts = evObj.cutUnit === 'time' ? pts.filter(p => p.isTimeCut && p.cut !== null) : [];
    const showTl = wantTl && tlPts.length > 0;
    const showCut = wantCut && cutPts.length > 0;
    const metricSeg = document.getElementById('evoMetricSeg');
    if (metricSeg) $$('button', metricSeg).forEach(b => b.classList.toggle('active', b.dataset.m === evoMetric));
    if (!showTl && !showCut) {
      emptyChart('chartEvoLine', evObj.cutUnit !== 'time' && evoMetric === 'cut'
        ? evObj.zh + ' 的及格线按步数 / 编码记录，不画时间折线' : '当前筛选下没有带数值的门槛记录');
      document.getElementById('evoNote').textContent = '当前筛选下没有可画的数值。';
    } else {
      function scatterSeries(name, arr, color, valKey) {
        const big = arr.length > 2500;
        return {
          name, type: 'scatter', data: arr.map(p => [p.seq, p[valKey] / 100]),
          symbolSize: big ? 3.5 : 6.5,
          itemStyle: { color, opacity: big ? 0.55 : 0.85 },
          emphasis: { scale: 2.2 },
          z: name === '及格线' ? 3 : 2
        };
      }
      const series = [], legend = [], maxVals = [];
      if (showTl) { tlPts.forEach(p => maxVals.push(p.tl / 100)); series.push(scatterSeries('还原时限', tlPts, C.blue, 'tl')); legend.push('还原时限'); }
      if (showCut) { cutPts.forEach(p => maxVals.push(p.cut / 100)); series.push(scatterSeries('及格线', cutPts, C.orange, 'cut')); legend.push('及格线'); }
      let yAxis = baseAxis({ type: 'value', min: 0, name: '时间', nameTextStyle: { color: C.muted, fontSize: 11, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => axisTime(v), fontFamily: FONT } });
      if (maxVals.length) { const na = niceTimeAxis({ min: 0, max: Math.max.apply(null, maxVals) * 1.08 }, 5); if (na) { yAxis.max = na.max; yAxis.interval = na.interval; } }
      const totalComps = META.totalComps || COMPS.length;
      setOpt('chartEvoLine', {
        animationDuration: 500, animationEasing: 'cubicOut',
        legend: legendBase({ top: 0, left: 'center', right: 'auto', data: legend, itemGap: 18 }),
        grid: { left: 60, right: 78, top: 44, bottom: 66 },
        tooltip: baseTooltip({
          trigger: 'item',
          formatter: p => {
            const arr = p.seriesName === '及格线' ? cutPts : tlPts;
            const o = arr[p.dataIndex]; if (!o) return '';
            const c = COMPS[o.comp];
            const col = p.seriesName === '及格线' ? '#f7b077' : '#8fb3f7';
            return '<b>第 ' + fmtInt(o.seq) + ' 场</b> · ' + o.date + '<br>' + esc(c.name) + ' <span style="color:#aab6c8">· ' + esc(CT[o.ctry].zh) + '</span><br>' +
              '<span style="color:' + col + '">●</span> ' + p.seriesName + '：<b>' + fmtSec(p.value[1]) + '</b>' + (o.ep ? ' · 参赛 ' + fmtInt(o.ep) + ' 人' : '');
          }
        }),
        xAxis: baseAxis({
          type: 'value', min: 1, max: totalComps,
          name: '比赛场次序号', nameLocation: 'middle', nameGap: 34, nameTextStyle: { color: C.muted, fontSize: 11, fontFamily: FONT },
          axisLabel: { color: C.muted, fontSize: 10, formatter: v => v >= 1000 ? trimNum(v / 1000) + 'k' : String(v), fontFamily: FONT },
          splitLine: { show: false }
        }),
        yAxis,
        series
      });
      /* 结论：直接取最早 / 最晚的单场实测值（单场数据，不做聚合） */
      const parts = [];
      function endLine(label, arr, key, isCs) {
        if (!arr.length) return;
        const e = arr[0], l = arr[arr.length - 1], d = chg(e[key], l[key]);
        const w = d === null ? '' : (Math.abs(d) < 0.5 ? '基本持平' : ((d < 0 ? (key === 'cut' ? '收紧 ' : '缩短 ') : (key === 'cut' ? '放宽 ' : '延长 ')) + Math.abs(d).toFixed(0) + '%'));
        parts.push(label + '：第 ' + fmtInt(e.seq) + ' 场（' + e.date.slice(0, 7) + '）<b>' + (isCs ? fmtTime(e[key]) : fmtSec(e[key])) + '</b> → 第 ' + fmtInt(l.seq) + ' 场（' + l.date.slice(0, 7) + '）<b>' + (isCs ? fmtTime(l[key]) : fmtSec(l[key])) + '</b>' + (w ? '（' + w + '）' : '') + '，共 ' + fmtInt(arr.length) + ' 场');
      }
      if (showTl) endLine('还原时限', tlPts, 'tl', true);
      if (showCut) endLine('及格线', cutPts, 'cut', true);
      setTake('chartEvoLine', parts.length ? parts.join('；') + '。<span class="cp-src">每个点 = 一场比赛的单场实测值，不做聚合</span>' : '');
      document.getElementById('evoNote').innerHTML = scopeText() + '。命中 <b>' + fmtInt(new Set(CUR.rows.map(r => r.comp)).size) + '</b> 场比赛，横轴是它在全部 ' + fmtInt(totalComps) + ' 场里的场次序号；每个点直接采用该场首轮原始记录（单场数据，不作汇总）。';
    }
    renderEvoBox();
    renderEvoFacts();
  }
  function renderEvoBox() {
    const buckets = CUR.buckets;
    if (!buckets.length) { emptyChart('chartEvoBox', '样本不足'); return; }
    clearEmpty('chartEvoBox', 360);
    const tlP = buckets.map(o => +(o.tlCov * 100).toFixed(1));
    const cutP = buckets.map(o => +(o.cutCov * 100).toFixed(1));
    const f = buckets[0], l = buckets[buckets.length - 1];
    setTake('chartEvoBox', '到 <b>' + l.label + '</b>（进度 ' + l.pct.toFixed(0) + '%），<b>' + tlP[tlP.length - 1].toFixed(0) + '%</b> 写了还原时限、<b>' + cutP[cutP.length - 1].toFixed(0) + '%</b> 写了及格线；' + f.label + '分别是 ' + tlP[0].toFixed(0) + '% 和 ' + cutP[0].toFixed(0) + '%。');
    setOpt('chartEvoBox', {
      animationDuration: 500,
      legend: legendBase({ top: 0, left: 'center', right: 'auto', data: ['写了还原时限', '写了及格线'], itemGap: 16 }),
      grid: { left: 46, right: 16, top: 36, bottom: 70 },
      tooltip: baseTooltip({
        trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: ps => {
          const o = buckets[ps[0].dataIndex];
          return bucketTip(o) + ' · 共 ' + fmtInt(o.nRows) + ' 轮<br>' +
            '写了还原时限：<b style="color:#8fb3f7">' + pct(o.tlCov, 1) + '</b>（' + fmtInt(o.tlN) + ' 轮）<br>' +
            '写了及格线：<b style="color:#f7b077">' + pct(o.cutCov, 1) + '</b>（' + fmtInt(o.cutN) + ' 轮）';
        }
      }),
      xAxis: baseAxis({ type: 'category', data: buckets.map(bucketAxis), axisLabel: { color: C.muted, fontSize: 10, interval: 'auto', rotate: buckets.length > 18 ? 42 : 0, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: 0, max: 100, interval: 25, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      series: [
        { name: '写了还原时限', type: 'bar', data: tlP, barWidth: buckets.length > 30 ? 8 : 12, itemStyle: { color: C.blue, borderRadius: [3, 3, 0, 0] } },
        { name: '写了及格线', type: 'bar', data: cutP, barWidth: buckets.length > 30 ? 8 : 12, itemStyle: { color: C.orange, borderRadius: [3, 3, 0, 0] } }
      ]
    });
  }
  function renderEvoFacts() {
    const tr = CUR.rows, el = document.getElementById('evoFacts');
    if (!tr.length) { el.innerHTML = '<div class="cp-qr"><div class="cp-ql">当前筛选</div><div class="cp-qv">—</div><div class="cp-qs">没有轮次记录</div></div>'; return; }
    const comps = new Set(); let cutRows = 0, tcutRows = 0, tlRows = 0;
    let lastTl = null, lastCut = null;
    for (const r of tr) {
      comps.add(r.comp);
      if (r.tl !== null) {
        tlRows++;
        if (!lastTl || r.comp > lastTl.comp || (r.comp === lastTl.comp && r.rno > lastTl.rno)) lastTl = r;
      }
      if (r.cut !== null) {
        cutRows++;
        if (r.isTimeCut) {
          tcutRows++;
          if (!lastCut || r.comp > lastCut.comp || (r.comp === lastCut.comp && r.rno > lastCut.rno)) lastCut = r;
        }
      }
    }
    function compLine(r) { return '第 ' + fmtInt(r.comp + 1) + ' 场 · ' + r.date; }
    el.innerHTML =
      '<div class="cp-qr"><div class="cp-ql">覆盖比赛</div><div class="cp-qv">' + fmtInt(comps.size) + ' 场</div><div class="cp-qs"><b>' + fmtInt(tr.length) + '</b> 条轮次</div></div>' +
      '<div class="cp-qr"><div class="cp-ql">最近一场的还原时限</div><div class="cp-qv" style="color:' + C.blue + '">' + (lastTl ? fmtTime(lastTl.tl) : '—') + '</div><div class="cp-qs">' + (lastTl ? compLine(lastTl) + ' · 共 ' + fmtInt(tlRows) + ' 条' : '当前筛选下没有时限记录') + '</div></div>' +
      '<div class="cp-qr"><div class="cp-ql">最近一场的及格线（时间类）</div><div class="cp-qv" style="color:' + C.orange + '">' + (lastCut ? fmtTime(lastCut.cut) : '—') + '</div><div class="cp-qs">' + (lastCut ? compLine(lastCut) + ' · 共 ' + fmtInt(tcutRows) + ' 条' : '当前筛选下没有时间类及格线') + '</div></div>' +
      '<div class="cp-qr"><div class="cp-ql">设了及格线的轮次</div><div class="cp-qv" style="color:' + C.green + '">' + pct(cutRows / tr.length, 1) + '</div><div class="cp-qs">时间类 <b>' + fmtInt(tcutRows) + '</b> · 含步数 / 编码 <b>' + fmtInt(cutRows - tcutRows) + '</b></div></div>';
  }

  /* ================= 02 总览 ================= */
  function renderKpis(rows) {
    const evObj = EV[state.event];
    document.getElementById('phEvent').textContent = evObj.zh;
    document.getElementById('phScope').textContent = state.ctry >= 0 ? CT[state.ctry].zh : (state.cont ? CONT.find(c => c.key === state.cont).zh : '全球');
    const compSet = new Set(), ctrySet = new Set(); let tlN = 0, cutN = 0; const tlArr = [], tcutArr = [];
    for (const r of rows) {
      compSet.add(r.comp); ctrySet.add(r.ctry);
      if (r.tl !== null) { tlN++; tlArr.push(r.tl); }
      if (r.cut !== null) { cutN++; if (r.isTimeCut) tcutArr.push(r.cut); }
    }
    const mTl = mean(tlArr), mCut = mean(tcutArr);
    countUp(document.getElementById('kpiComps'), fmtInt(compSet.size));
    document.getElementById('kpiCompsSub').innerHTML = rows.length ? ('覆盖 <b>' + ctrySet.size + '</b> 个国家 / 地区') : '当前筛选无比赛';
    countUp(document.getElementById('kpiRows'), fmtInt(rows.length));
    document.getElementById('kpiRowsSub').innerHTML = '口径：<b>' + esc(evObj.zh) + '</b> · ' + ROUND_LABEL[state.round] + (state.format ? ' · ' + esc(FMT[state.format] ? FMT[state.format].zh : state.format) : '');
    countUp(document.getElementById('kpiTl'), rows.length ? pct(tlN / rows.length, 1) : '—');
    document.getElementById('kpiTlSub').innerHTML = rows.length ? ('<b>' + fmtInt(tlN) + '</b> 条有时限' + (mTl !== null ? ' · 平均 <b>' + fmtTime(mTl) + '</b>' : '')) : '—';
    countUp(document.getElementById('kpiCut'), rows.length ? pct(cutN / rows.length, 1) : '—');
    document.getElementById('kpiCutSub').innerHTML = rows.length ? ('<b>' + fmtInt(cutN) + '</b> 条有及格线' + (mCut !== null ? ' · 时间类平均 <b>' + fmtTime(mCut) + '</b>' : '')) : '—';
    countUp(document.getElementById('kpiCtry'), fmtInt(ctrySet.size));
    document.getElementById('kpiCtrySub').innerHTML = '全球共 <b>' + META.nCountriesWithComps + '</b> 个有赛事国家 / 地区';
    document.getElementById('cpSummary').innerHTML = esc(evObj.zh) + ' · 命中 <b>' + fmtInt(rows.length) + '</b> 轮 · <b>' + fmtInt(compSet.size) + '</b> 场';
  }
  function insightHtml(dot, label, value, sub, vcolor) {
    return '<div class="cp-insight"><div class="cp-il"><span class="cp-idot" style="background:' + dot + '"></span>' + label + '</div>' +
      '<div class="cp-iv"' + (vcolor ? ' style="color:' + vcolor + '"' : '') + '>' + value + '</div>' +
      '<div class="cp-is">' + sub + '</div></div>';
  }
  function renderInsights(rows, base) {
    const b = CUR.buckets;
    let h1 = insightHtml(C.blue, '首轮的还原时限（平均）', '—', '当前范围样本不足');
    const tlB = b.filter(o => o.tlAvg !== null);
    if (tlB.length >= 2) {
      const e = tlB[0], l = tlB[tlB.length - 1], d = chg(e.tlAvg, l.tlAvg);
      const w = d === null ? '' : (Math.abs(d) < 0.5 ? '基本没变' : (d < 0 ? '缩短 ' : '放宽 ') + Math.abs(d).toFixed(0) + '%');
      h1 = insightHtml(C.blue, '首轮的还原时限（平均）', fmtSec(l.tlAvg), e.label + ' ' + fmtSec(e.tlAvg) + ' → ' + l.label + ' ' + fmtSec(l.tlAvg) + (w ? ' · <b>' + w + '</b>' : ''), C.blue);
    }
    let h2 = insightHtml(C.orange, '首轮写及格线的比例', '—', '样本不足');
    if (b.length >= 2) {
      const e = b[0], l = b[b.length - 1];
      h2 = insightHtml(C.orange, '首轮写及格线的比例', pct(l.cutCov), e.label + ' ' + pct(e.cutCov) + ' → ' + l.label + ' ' + pct(l.cutCov), C.orange);
    }
    const xs = [], ys = [];
    /* 用「同项目 + 同进度档」的时限平均值作基线，避免按同一场归一化导致常量 0 方差 */
    const bOf = new Map();
    CUR.buckets.forEach(o => { for (let c = o.seq0 - 1; c <= o.seq1 - 1; c++) bOf.set(c, o.b); });
    const ref = new Map();
    for (const r of rows) { if (r.tl !== null) { const k = r.ev + '|' + bOf.get(r.comp); let a = ref.get(k); if (!a) { a = []; ref.set(k, a); } a.push(r.tl); } }
    ref.forEach((a, k) => ref.set(k, mean(a)));
    for (const r of rows) { if (r.tl === null) continue; const p = COMPS[r.comp].parts; if (!p) continue; const rv = ref.get(r.ev + '|' + bOf.get(r.comp)); if (!rv || rv <= 0) continue; xs.push(Math.log(p)); ys.push(Math.log(r.tl / rv)); }
    const rr = xs.length >= 30 ? pearson(xs, ys) : null;
    let h3;
    if (rr === null) h3 = insightHtml(C.green, '人多，门槛就更严吗？', '—', '样本不足 30 条');
    else {
      const ar = Math.abs(rr), word = ar < 0.08 ? '看不出关系' : ar < 0.15 ? '关系很弱' : ar < 0.3 ? '有点关系' : ar < 0.45 ? '中等关系' : '关系明显';
      const dir = rr < 0 ? '人越多，时限越短（更严）' : '人越多，时限越长（更松）';
      h3 = insightHtml(C.green, '人多，门槛就更严吗？', word, (ar < 0.08 ? '方向偏' + (rr < 0 ? '严' : '松') + '，但幅度可忽略' : dir) + ' · r = ' + fmtR(rr) + ' · ' + fmtInt(xs.length) + ' 条', ar < 0.15 ? C.ink : (rr < 0 ? C.red : C.green));
    }
    let same = 0, strict = 0, loose = 0; const pm = new Map();
    for (const r of base) {
      if (r.tl === null || r.tot < 2) continue;
      const k = r.comp * 32 + r.ei; let o = pm.get(k); if (!o) { o = { f: null, l: null }; pm.set(k, o); }
      if (r.rno === 1) o.f = r.tl; else if (r.rno === r.tot) o.l = r.tl;
    }
    pm.forEach(o => { if (o.f === null || o.l === null) return; if (o.l === o.f) same++; else if (o.l < o.f) strict++; else loose++; });
    const totP = same + strict + loose;
    const h4 = totP ? insightHtml(C.purple, '初赛和决赛的时限一样吗？', pct(same / totP), '一样 ' + pct(same / totP) + ' · 决赛更严 ' + pct(strict / totP) + ' · 更松 ' + pct(loose / totP) + ' · ' + fmtInt(totP) + ' 对', C.purple)
      : insightHtml(C.purple, '初赛和决赛的时限一样吗？', '—', '没有可对比的场次');
    document.getElementById('ovInsights').innerHTML = h1 + h2 + h3 + h4;
  }
  function renderRatioHist(rows) {
    const pts = rows.filter(r => r.isTimeCut && r.cut !== null && r.tl !== null && r.tl > 0);
    document.getElementById('scatterCount').textContent = fmtInt(pts.length) + ' 轮';
    if (!pts.length) { emptyChart('chartRatioHist', '当前筛选下没有同时录有及格线和还原时限的轮次'); return; }
    clearEmpty('chartRatioHist', 400);
    const BK = [
      { label: '不到 20%', hi: 0.2, color: '#f7b267' }, { label: '20%–40%', hi: 0.4, color: '#f5a04b' },
      { label: '40%–60%', hi: 0.6, color: C.orange }, { label: '60%–80%', hi: 0.8, color: '#d97a17' },
      { label: '80%–100%', hi: 1.0, color: '#b4531a' }, { label: '超过 100%', hi: Infinity, color: '#9aa8bc' }
    ];
    const cnt = BK.map(() => 0), ratios = [];
    for (const r of pts) { const q = r.cut / r.tl; ratios.push(q); let k = 0; while (k < BK.length - 1 && q >= BK[k].hi) k++; cnt[k]++; }
    const avg = mean(ratios), half = ratios.filter(v => v < 0.5).length;
    let topI = 0; for (let i = 1; i < cnt.length; i++) if (cnt[i] > cnt[topI]) topI = i;
    setTake('chartRatioHist', '同时写了及格线和还原时限的 <b>' + fmtInt(pts.length) + '</b> 轮里，及格线平均是时限的 <b>' + (avg * 100).toFixed(0) + '%</b>；' + pct(half / pts.length, 0) + ' 不到时限一半；最常见 <b>' + BK[topI].label + '</b>（' + pct(cnt[topI] / pts.length, 0) + '）。');
    const shares = cnt.map(c => +(c / pts.length * 100).toFixed(1));
    const yMax = Math.max(10, Math.ceil(Math.max.apply(null, shares) / 10) * 10);
    setOpt('chartRatioHist', {
      animationDuration: 500,
      grid: { left: 50, right: 18, top: 30, bottom: 40 },
      tooltip: baseTooltip({ trigger: 'item', formatter: p => '<b>及格线 = 时限的 ' + BK[p.dataIndex].label + '</b><br>' + fmtInt(cnt[p.dataIndex]) + ' 轮 · 占 <b>' + pct(cnt[p.dataIndex] / pts.length, 1) + '</b>' }),
      xAxis: baseAxis({ type: 'category', data: BK.map(b => b.label), axisLabel: { color: C.ink2, fontSize: 11, interval: 0, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: 0, max: yMax, name: '占多少比赛', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      series: [{ type: 'bar', barWidth: '46%', data: shares.map((v, i) => ({ value: v, itemStyle: { color: BK[i].color, borderRadius: [6, 6, 0, 0] } })),
        label: { show: true, position: 'top', fontSize: 11, fontWeight: 700, color: C.ink2, fontFamily: FONT, formatter: p => (p.value >= 10 ? Math.round(p.value) : p.value.toFixed(1)) + '%' } }]
    });
  }
  function renderCutMix(rows) {
    let both = 0, tlOnly = 0, cutOnly = 0, none = 0, cutAny = 0;
    for (const r of rows) { const hT = r.tl !== null, hC = r.cut !== null; if (hT && hC) both++; else if (hT) tlOnly++; else if (hC) cutOnly++; else none++; if (hC) cutAny++; }
    const total = rows.length;
    if (!total) { emptyChart('chartCutMix', '当前筛选下没有轮次'); return; }
    clearEmpty('chartCutMix', 400);
    setTake('chartCutMix', fmtInt(total) + ' 轮里，<b>' + pct((both + tlOnly) / total, 1) + '</b> 写了还原时限，<b>' + pct((both + cutOnly) / total, 1) + '</b> 写了及格线；两项都写的只有 <b>' + pct(both / total, 1) + '</b>。');
    const data = [
      { name: '两项都写了', value: both, pct: both / total, color: C.blue },
      { name: '只写了时限', value: tlOnly, pct: tlOnly / total, color: '#9dbcf5' },
      { name: '只写了及格线', value: cutOnly, pct: cutOnly / total, color: C.orange },
      { name: '两项都没写', value: none, pct: none / total, color: '#cfd8e5' }
    ];
    setOpt('chartCutMix', {
      animationDuration: 550,
      legend: { bottom: 4, left: 'center', itemWidth: 12, itemHeight: 12, itemGap: 14, icon: 'roundRect', textStyle: { color: C.ink2, fontSize: 12, fontFamily: FONT }, formatter: n => { const d = data.find(x => x.name === n); return n + '　' + (d ? fmtInt(d.value) + ' 轮（' + pct(d.pct, 0) + '）' : ''); } },
      grid: { left: 14, right: 14, top: '44%', bottom: 58, containLabel: false },
      graphic: [
        { type: 'text', left: 'center', top: '9%', style: { text: pct(cutAny / total, 1), fill: C.orange, fontSize: 36, fontWeight: 700, fontFamily: FONT, textAlign: 'center' } },
        { type: 'text', left: 'center', top: '25%', style: { text: '的轮次写了及格线（共 ' + fmtInt(cutAny) + ' 轮）', fill: C.muted, fontSize: 12.5, fontFamily: FONT, textAlign: 'center' } }
      ],
      tooltip: baseTooltip({ trigger: 'item', formatter: p => '<b>' + p.seriesName + '</b><br>' + fmtInt(p.value) + ' 轮 · 占 <b>' + pct(p.value / total, 1) + '</b>' }),
      xAxis: { type: 'value', max: total, show: false }, yAxis: { type: 'category', data: ['当前筛选'], show: false },
      series: data.map((d, i) => ({
        name: d.name, type: 'bar', stack: 'mix', barWidth: 44, data: [d.value],
        itemStyle: { color: d.color, borderRadius: i === 0 ? [7, 0, 0, 7] : i === 3 ? [0, 7, 7, 0] : 0 },
        label: { show: true, color: (d.name === '只写了时限' || d.name === '两项都没写') ? C.ink : '#fff', fontSize: 11.5, fontWeight: 700, fontFamily: FONT, formatter: p => p.value / total >= 0.06 ? d.name + ' ' + pct(p.value / total, 0) : '' }
      }))
    });
  }
  function renderRatioTrend() {
    const b = CUR.buckets.filter(o => o.ratioAvg !== null);
    if (b.length < 2) { emptyChart('chartRatio', '样本不足：至少需要两个进度档各有同时录有及格线与时限的首轮'); return; }
    clearEmpty('chartRatio', 340);
    const avg = b.map(o => +(o.ratioAvg * 100).toFixed(1));
    const e = b[0], l = b[b.length - 1], d = avg[avg.length - 1] - avg[0];
    setTake('chartRatio', '到 <b>' + l.label + '</b>（进度 ' + l.pct.toFixed(0) + '%），及格线平均是时限的 <b>' + avg[avg.length - 1].toFixed(0) + '%</b>；' + e.label + '是 ' + avg[0].toFixed(0) + '%，' + (Math.abs(d) < 1 ? '之后基本没变' : (d < 0 ? '后来收紧了 ' + Math.abs(d).toFixed(0) + ' 个百分点' : '后来放宽了 ' + d.toFixed(0) + ' 个百分点')) + '。');
    const allAvg = mean(b.map(o => o.ratioAvg)) * 100;
    setOpt('chartRatio', {
      animationDuration: 500,
      grid: { left: 50, right: 22, top: 30, bottom: 66 },
      tooltip: baseTooltip({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: ps => { const o = b[ps[0].dataIndex]; return bucketTip(o) + ' · ' + fmtInt(o.ratio.length) + ' 场首轮<br>及格线 ÷ 时限 平均：<b style="color:#f7b077">' + avg[ps[0].dataIndex].toFixed(1) + '%</b>'; } }),
      xAxis: baseAxis({ type: 'category', data: b.map(bucketAxis), axisLabel: { color: C.muted, fontSize: 10, interval: 'auto', rotate: b.length > 18 ? 42 : 0, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: 0, name: '及格线 ÷ 时限', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      series: [{ name: '平均', type: 'bar', barWidth: '56%', data: avg, itemStyle: { color: gradV('#f7b267', C.orange), borderRadius: [5, 5, 0, 0] },
        markLine: { symbol: 'none', silent: true, data: [{ yAxis: +allAvg.toFixed(1) }], lineStyle: { color: '#5c6875', type: 'dashed', width: 1.2 }, label: { formatter: '全期 ' + allAvg.toFixed(0) + '%', position: 'insideEndTop', color: C.muted, fontSize: 10, fontFamily: FONT } } }]
    });
  }
  function renderCutFav(rows) {
    const m = new Map(); let total = 0;
    for (const r of rows) { if (!r.isTimeCut || r.cut === null) continue; total++; let o = m.get(r.cut); if (!o) { o = { cut: r.cut, n: 0, tl: [] }; m.set(r.cut, o); } o.n++; if (r.tl !== null) o.tl.push(r.tl); }
    const meta = document.getElementById('cutFavMeta');
    if (!total) { if (meta) meta.textContent = ''; emptyChart('chartCutFav', '当前筛选下没有时间类及格线'); return; }
    clearEmpty('chartCutFav', 340);
    const arr = Array.from(m.values()).sort((a, b) => b.n - a.n || a.cut - b.cut).slice(0, 10).map(o => ({ cut: o.cut, n: o.n, share: o.n / total, tlAvg: mean(o.tl) }));
    const topShare = arr.reduce((acc, o) => acc + o.n, 0) / total;
    if (meta) meta.textContent = ' · 前 10 个数值合计占 ' + pct(topShare, 0);
    setTake('chartCutFav', '最常填的是 <b>' + fmtTime(arr[0].cut) + '</b>，出现 <b>' + fmtInt(arr[0].n) + '</b> 次（占 ' + pct(arr[0].share, 1) + '）；前 10 个合计占 <b>' + pct(topShare, 0) + '</b>。');
    setOpt('chartCutFav', {
      animationDuration: 500,
      grid: { left: 72, right: 88, top: 10, bottom: 26 },
      tooltip: baseTooltip({ trigger: 'item', formatter: p => { const o = p.data.info; return '<b>及格线 ' + fmtTime(o.cut) + '</b><br>出现 <b>' + fmtInt(o.n) + '</b> 次 · 占 <b>' + pct(o.share, 1) + '</b>' + (o.tlAvg === null ? '' : '<br>这些轮次平均时限：<b style="color:#8fb3f7">' + fmtTime(o.tlAvg) + '</b>'); } }),
      xAxis: baseAxis({ type: 'value', axisLabel: { color: C.muted, fontSize: 10, formatter: v => fmtInt(v), fontFamily: FONT } }),
      yAxis: baseAxis({ type: 'category', data: arr.map(o => fmtTime(o.cut)), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
      series: [{ type: 'bar', barWidth: 11, data: arr.map(o => ({ value: o.n, info: o })), itemStyle: { color: gradH(C.orange, '#f7b267'), borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: '#b4531a', fontFamily: FONT, formatter: p => fmtInt(p.value) + ' 次' } }]
    });
  }
  function renderOverview() { renderInsights(CUR.rows, CUR.base); renderRatioHist(CUR.rows); renderCutMix(CUR.rows); renderRatioTrend(); renderCutFav(CUR.rows); }

  /* ================= 03 国家 / 地区 ================= */
  function initCompareControls() {
    const sel = document.getElementById('cmpBin');
    if (!sel) return;
    sel.innerHTML = CUR.buckets.map((o, i) => '<option value="' + i + '">' + o.label + ' · ' + o.date0.slice(0, 4) + '</option>').join('');
    /* 初次进入默认选最后一个（最近）进度档：早期档尚无时限记录，选最近档才有可比的门槛 */
    if (cmp.bin === null) cmp.bin = CUR.buckets.length - 1;
    cmp.bin = Math.min(cmp.bin, Math.max(0, CUR.buckets.length - 1));
    sel.value = String(cmp.bin);
    if (!cmp.ctries) {
      const def = ['China', 'United States', 'Japan', 'Korea', 'Germany'];
      const ids = def.map(id => CT.findIndex(c => c.id === id)).filter(x => x >= 0);
      cmp.ctries = ids.slice(0, 5);
    }
    renderCtryList();
  }
  function renderCtryList() {
    const el = document.getElementById('cmpCtryList'); if (!el) return;
    const counts = new Array(CT.length).fill(0);
    for (const r of CUR.baseAll) if (r.rno === 1) counts[r.ctry]++;
    el.innerHTML = CT.map((c, i) => ({ c, i, n: counts[i] })).filter(o => o.n >= 40)
      .sort((a, b) => b.n - a.n).slice(0, 40)
      .map(o => '<label class="cp-dd-opt"><input type="checkbox" value="' + o.i + '"' + (cmp.ctries.indexOf(o.i) >= 0 ? ' checked' : '') + '><span>' + esc(o.c.zh) + '</span><span class="cp-n">' + fmtInt(o.n) + '</span></label>').join('');
    updateCmpCtryText();
  }
  function updateCmpCtryText() { const el = document.getElementById('cmpCtryText'); if (el) el.textContent = '已选 ' + cmp.ctries.length + ' 个国家/地区'; }
  function cmpRows(binIdx, ev, round) {
    const o = CUR.buckets[binIdx]; if (!o) return [];
    const base = [], all = [], ctrySet = new Set();
    for (const r of CUR.baseAll) {
      if (r.comp < o.seq0 - 1 || r.comp > o.seq1 - 1) continue;
      if (r.ev !== ev) continue;
      if (round === 'first' && r.rno !== 1) continue;
      if (round === 'final' && r.rno !== r.tot) continue;
      all.push(r); ctrySet.add(r.ctry);
      if (state.cont && CONT[COMPS[r.comp].cont].key !== state.cont) continue;
      if (state.ctry >= 0 && r.ctry !== state.ctry) continue;
      base.push(r);
    }
    return { base, all, ctrySet };
  }
  function renderCountry() {
    document.getElementById('cmpEvName').textContent = EV[state.event].zh;
    const seg = document.getElementById('cmpRound'); if (seg) $$('button', seg).forEach(b => b.classList.toggle('active', b.dataset.round === cmp.round));
    if (!CUR.buckets.length) {
      ['chartCmpRank', 'chartCmpTrendTL', 'chartCmpTrendCut'].forEach(id => emptyChart(id, '当前筛选下没有数据'));
      return;
    }
    const o = CUR.buckets[cmp.bin];
    const { base, all, ctrySet } = cmpRows(cmp.bin, state.event, cmp.round);
    const byCtry = new Map();
    for (const r of all) {
      let a = byCtry.get(r.ctry); if (!a) { a = { tl: [], cut: [], n: 0 }; byCtry.set(r.ctry, a); }
      a.n++; if (r.tl !== null) a.tl.push(r.tl); if (r.isTimeCut && r.cut !== null) a.cut.push(r.cut);
    }
    const gTlArr = [], gCutArr = [];
    byCtry.forEach(a => { const m = mean(a.tl); if (m !== null) gTlArr.push(m); const c = mean(a.cut); if (c !== null) gCutArr.push(c); });
    const gTl = mean(gTlArr), gCut = mean(gCutArr);
    let cutCtry = 0; byCtry.forEach(a => { if (a.cut.length) cutCtry++; });
    document.getElementById('cmpCountries').textContent = fmtInt(byCtry.size);
    document.getElementById('cmpCountriesSub').textContent = o.label + ' · ' + EV[state.event].zh + ' · ' + CMP_ROUND_LABEL[cmp.round];
    document.getElementById('cmpGlobalTL').textContent = fmtTime(gTl);
    document.getElementById('cmpGlobalTLSub').textContent = '各国平均的均值';
    document.getElementById('cmpGlobalCut').textContent = fmtTime(gCut);
    document.getElementById('cmpGlobalCutSub').textContent = '仅时间类及格线';
    document.getElementById('cmpCutCtry').textContent = fmtInt(cutCtry);
    document.getElementById('cmpCutCtrySub').textContent = '共 ' + byCtry.size + ' 个国家 / 地区';
    const pts = Array.from(byCtry.entries()).map(([ci, a]) => ({ ci, tlAvg: mean(a.tl), cutAvg: mean(a.cut), n: a.n })).filter(p => p.tlAvg !== null).sort((a, b) => a.tlAvg - b.tlAvg);
    if (!pts.length) { emptyChart('chartCmpRank', '该进度段没有可比的时限记录'); renderCompareTrends(); return; }
    clearEmpty('chartCmpRank', 420);
    const top = pts.slice(0, 10);
    const strictN = pts.filter(p => gTl !== null && p.tlAvg < gTl).length;
    const strictest = top[0];
    document.getElementById('cmpNote').innerHTML = o.label + '（' + o.date0 + ' ~ ' + o.date1 + '）' + EV[state.event].zh + CMP_ROUND_LABEL[cmp.round] + '：<b>' + fmtInt(pts.length) + '</b> 个国家 / 地区里，<b>' + fmtInt(strictN) + '</b> 个的时限比全球平均更严，最严的是 <b>' + esc(CT[strictest.ci].zh) + '</b>（' + fmtTime(strictest.tlAvg) + '，全球平均 ' + fmtTime(gTl) + '）；点横条可加进下方按进度对比。';
    setOpt('chartCmpRank', {
      animationDuration: 500,
      grid: { left: 96, right: 84, top: 14, bottom: 30 },
      tooltip: baseTooltip({ trigger: 'item', formatter: p => { const d = p.data.info; return '<b>' + esc(CT[d.ci].zh) + '</b> <span style="color:#57647a">' + o.label + '</span><br>首轮时限平均：<b style="color:#8fb3f7">' + fmtTime(d.tlAvg) + '</b> · ' + fmtInt(d.n) + ' 轮' + (d.cutAvg !== null ? '<br>及格线平均：<b style="color:#f7b077">' + fmtTime(d.cutAvg) + '</b>' : ''); } }),
      xAxis: baseAxis({ type: 'log', logBase: 10, axisLabel: { color: C.muted, fontSize: 10, formatter: v => axisTime(v), fontFamily: FONT } }),
      yAxis: baseAxis({ type: 'category', data: top.map(p => CT[p.ci].zh), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
      series: [{ type: 'bar', barWidth: 13, data: top.map(p => ({ value: +(p.tlAvg / 100).toFixed(1), info: p, itemStyle: { color: gradH('#8fb3f7', C.blue), borderRadius: [0, 5, 5, 0] } })),
        label: { show: true, position: 'right', fontSize: 11, fontWeight: 700, color: C.blue, fontFamily: FONT, formatter: p => fmtSec(p.value) } }]
    });
    renderCompareTrends();
  }
  const CMP_ROUND_LABEL = { first: '初赛', final: '决赛', all: '全部轮次' };
  const CMP_COLORS = ['#2f6feb', '#f08c1a', '#20b561', '#a167f1', '#e54b52', '#00a7a7'];
  function renderCompareTrends() {
    const bs = CUR.buckets, ctries = cmp.ctries;
    if (!bs.length || !ctries.length) { emptyChart('chartCmpTrendTL', '没有选中的国家 / 地区'); emptyChart('chartCmpTrendCut', '没有选中的国家 / 地区'); return; }
    /* 先建「比赛 → 进度档」映射：直接按分档的场次序号区间归属，筛选后不再用全局场次数硬算档位 */
    const binOf = new Map();
    bs.forEach((o, bi) => { for (let c = o.seq0 - 1; c <= o.seq1 - 1; c++) binOf.set(c, bi); });
    const acc = new Map();
    for (const r of CUR.baseAll) {
      if (r.ev !== state.event) continue;
      if (cmp.round === 'first' && r.rno !== 1) continue;
      if (cmp.round === 'final' && r.rno !== r.tot) continue;
      const bi = binOf.get(r.comp);
      if (bi === undefined) continue;
      const k = r.ctry + '|' + bi; let a = acc.get(k); if (!a) { a = { tl: [], n: 0, cut: 0 }; acc.set(k, a); }
      a.n++; if (r.tl !== null) a.tl.push(r.tl); if (r.cut !== null) a.cut++;
    }
    const labels = bs.map(bucketAxis);
    const tlSeries = [], cutSeries = [];
    ctries.slice(0, 6).forEach((ci, j) => {
      const color = CMP_COLORS[j % CMP_COLORS.length];
      tlSeries.push({ name: CT[ci].zh, type: 'line', data: bs.map((o, bi) => { const a = acc.get(ci + '|' + bi); return a && a.tl.length >= 1 ? mean(a.tl) / 100 : null; }), connectNulls: false, symbol: 'circle', symbolSize: 4, showSymbol: bs.length <= 24, lineStyle: { color, width: 2.2 }, itemStyle: { color } });
      cutSeries.push({ name: CT[ci].zh, type: 'line', data: bs.map((o, bi) => { const a = acc.get(ci + '|' + bi); return a && a.n >= 1 ? +(a.cut / a.n * 100).toFixed(1) : null; }), connectNulls: false, symbol: 'circle', symbolSize: 4, showSymbol: bs.length <= 24, lineStyle: { color, width: 2.2 }, itemStyle: { color } });
    });
    clearEmpty('chartCmpTrendTL', 290); clearEmpty('chartCmpTrendCut', 290);
    const axX = baseAxis({ type: 'category', data: labels, boundaryGap: false, axisLabel: { color: C.muted, fontSize: 9.5, interval: 'auto', rotate: bs.length > 18 ? 45 : 0, fontFamily: FONT }, splitLine: { show: false } });
    setOpt('chartCmpTrendTL', {
      animationDuration: 450, legend: legendBase({ top: 0, left: 'center', right: 'auto' }),
      grid: { left: 52, right: 16, top: 36, bottom: 76 },
      tooltip: baseTooltip({ trigger: 'axis', formatter: ps => bucketTip(bs[ps[0].dataIndex]) + ps.map(p => '<div><span style="color:' + p.color + '">●</span> ' + esc(p.seriesName) + '：<b>' + (p.value === null ? '—' : fmtSec(p.value)) + '</b></div>').join('') }),
      xAxis: axX, yAxis: baseAxis({ type: 'value', min: 0, name: '时间', nameTextStyle: { color: C.muted, fontSize: 10, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10, formatter: v => axisTime(v), fontFamily: FONT } }),
      series: tlSeries
    });
    setOpt('chartCmpTrendCut', {
      animationDuration: 450, legend: legendBase({ top: 0, left: 'center', right: 'auto' }),
      grid: { left: 46, right: 16, top: 36, bottom: 76 },
      tooltip: baseTooltip({ trigger: 'axis', formatter: ps => bucketTip(bs[ps[0].dataIndex]) + ps.map(p => '<div><span style="color:' + p.color + '">●</span> ' + esc(p.seriesName) + '：<b>' + (p.value === null ? '—' : p.value.toFixed(1) + '%') + '</b></div>').join('') }),
      xAxis: axX, yAxis: baseAxis({ type: 'value', min: 0, max: 100, axisLabel: { color: C.muted, fontSize: 10, formatter: '{value}%', fontFamily: FONT } }),
      series: cutSeries
    });
  }

  /* ================= 04 项目对比 ================= */
  function renderEvents(baseAll) {
    const metricSeg = document.getElementById('evoMetricSeg2');
    if (metricSeg) $$('button', metricSeg).forEach(b => b.classList.toggle('active', b.dataset.metric === evoMetric2));
    const isCut = evoMetric2 === 'cut';
    const evRows = new Map();
    for (const r of baseAll) { if (r.rno !== 1 || r.cat !== 'official') continue; let a = evRows.get(r.ev); if (!a) { a = []; evRows.set(r.ev, a); } a.push(r); }
    const items = [];
    evRows.forEach((rs, id) => {
      const v = isCut ? rs.filter(r => r.isTimeCut && r.cut !== null).map(r => r.cut) : rs.filter(r => r.tl !== null).map(r => r.tl);
      if (v.length < 6) return;
      const ord = rs.slice().sort((a, b) => a.comp - b.comp), n = ord.length, k = Math.max(2, Math.floor(n * 0.3));
      const early = [], late = [];
      for (let i = 0; i < k; i++) { const r = ord[i], val = isCut ? (r.isTimeCut ? r.cut : null) : r.tl; if (val !== null) early.push(val); }
      for (let i = n - k; i < n; i++) { const r = ord[i], val = isCut ? (r.isTimeCut ? r.cut : null) : r.tl; if (val !== null) late.push(val); }
      const e = mean(early), l = mean(late), d = chg(e, l);
      if (e === null || l === null) return;
      items.push({ id, zh: EV[id].zh, e, l, d, n });
    });
    items.sort((a, b) => (a.d === null ? 999 : a.d) - (b.d === null ? 999 : b.d));
    const box = document.getElementById('chartEvolution');
    if (!items.length) { emptyChart('chartEvolution', '当前筛选下没有足够的项目数据'); }
    else {
      clearEmpty('chartEvolution', 400);
      const chartItems = items.slice(0, 18);
      document.getElementById('evoFoot').textContent = '每个项目拿最早 30% 场次与最近 30% 场次比平均，按变化百分比排序（向下 = 更严）；只列现行官方项目且两端各有足够样本。';
      setOpt('chartEvolution', {
        animationDuration: 500, grid: { left: 96, right: 74, top: 20, bottom: 36 },
        tooltip: baseTooltip({ trigger: 'item', formatter: p => { const o = p.data.info; return '<b>' + esc(o.zh) + '</b><br>早期（前 30% 场次）平均 <b>' + fmtTime(o.e) + '</b><br>近期（后 30% 场次）平均 <b>' + fmtTime(o.l) + '</b><br>变化：<b style="color:' + (o.d < 0 ? '#fe676a' : '#4cc38a') + '">' + (o.d < 0 ? '缩短 ' : '延长 ') + Math.abs(o.d).toFixed(0) + '%</b> · ' + fmtInt(o.n) + ' 轮'; } }),
        xAxis: baseAxis({ type: 'value', axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => (v > 0 ? '+' : '') + v.toFixed(0) + '%', fontFamily: FONT }, name: '变化 %', nameTextStyle: { color: C.muted, fontSize: 10.5 } }),
        yAxis: baseAxis({ type: 'category', data: chartItems.map(o => o.zh), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
        series: [{ type: 'bar', barWidth: 13, data: chartItems.map(o => ({ value: +(o.d || 0).toFixed(1), info: o, itemStyle: { color: o.d < -0.5 ? gradH('#fe676a', '#e54b52') : o.d > 0.5 ? gradH('#4cc38a', '#20b561') : '#94a3b8', borderRadius: o.d < 0 ? [5, 0, 0, 5] : [0, 5, 5, 0] } })),
          label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: C.ink2, fontFamily: FONT, formatter: p => (p.value > 0 ? '+' : '') + p.value.toFixed(0) + '%' } }]
      });
    }
    renderEventMedians(baseAll);
    renderFinalGap(baseAll);
    renderEventTrend(levelFirstRows(baseAll));
  }
  function levelFirstRows(baseAll) { return baseAll.filter(r => r.rno === 1 && r.cat === 'official'); }
  function renderEventMedians(baseAll) {
    const isCut = evoMetric2 === 'cut', groups = new Map();
    for (const r of baseAll) {
      if (r.rno !== 1 || r.cat !== 'official') continue;
      const v = isCut ? (r.isTimeCut ? r.cut : null) : r.tl;
      let o = groups.get(r.ev); if (!o) { o = { ev: r.ev, n: 0, vals: [] }; groups.set(r.ev, o); }
      o.n++; if (v !== null) o.vals.push(v);
    }
    const arr = Array.from(groups.values()).map(o => ({ ev: o.ev, n: o.n, nv: o.vals.length, avg: o.vals.length ? mean(o.vals) / 100 : null })).filter(o => o.avg !== null).sort((a, b) => b.avg - a.avg);
    if (!arr.length) { emptyChart('chartEventMedians', isCut ? '当前筛选下没有项目具备时间类及格线记录' : '当前筛选下没有项目具备还原时限记录'); return; }
    clearEmpty('chartEventMedians', Math.max(300, arr.length * 26 + 76));
    setChartHeight('chartEventMedians', Math.max(300, arr.length * 26 + 76));
    setOpt('chartEventMedians', {
      animationDuration: 500, grid: { left: 96, right: 82, top: 14, bottom: 40 },
      tooltip: baseTooltip({ trigger: 'item', formatter: p => { const o = p.data.info; return '<b>' + esc(EV[o.ev].zh) + '</b>　' + fmtInt(o.n) + ' 场首轮<br>平均' + (isCut ? '及格线' : '还原时限') + '：<b style="color:' + (isCut ? '#c96a0a' : '#2f6feb') + '">' + fmtSec(o.avg) + '</b>'; } }),
      xAxis: baseAxis({ type: 'log', logBase: 10, axisLabel: { color: C.muted, fontSize: 10, formatter: v => axisTime(v), fontFamily: FONT } }),
      yAxis: baseAxis({ type: 'category', data: arr.map(o => EV[o.ev].zh), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 700, fontFamily: FONT }, splitLine: { show: false } }),
      series: [{ type: 'bar', barWidth: 13, data: arr.map(o => ({ value: +o.avg.toFixed(1), info: o, itemStyle: { color: isCut ? gradH('#f7b267', C.orange) : gradH('#8fb3f7', C.blue), borderRadius: [0, 5, 5, 0] } })),
        label: { show: true, position: 'right', fontSize: 11, fontWeight: 700, color: isCut ? '#b4531a' : '#1e4fb0', fontFamily: FONT, formatter: p => fmtSec(p.value) } }]
    });
  }
  function renderFinalGap(baseAll) {
    const byEv = new Map(), pm = new Map();
    for (const r of baseAll) {
      if (r.tl === null || r.tot < 2 || r.cat !== 'official') continue;
      const k = r.comp * 32 + r.ei; let o = pm.get(k); if (!o) { o = { ev: r.ev, f: null, l: null }; pm.set(k, o); }
      if (r.rno === 1) o.f = r.tl; else if (r.rno === r.tot) o.l = r.tl;
    }
    pm.forEach(o => { if (o.f === null || o.l === null) return; let a = byEv.get(o.ev); if (!a) { a = { strict: 0, same: 0, loose: 0 }; byEv.set(o.ev, a); } if (o.l < o.f) a.strict++; else if (o.l === o.f) a.same++; else a.loose++; });
    const arr = Array.from(byEv.entries()).map(([ev, a]) => ({ ev, zh: EV[ev].zh, ...a, tot: a.strict + a.same + a.loose, share: a.strict / (a.strict + a.same + a.loose) })).filter(o => o.tot >= 10).sort((a, b) => b.share - a.share);
    if (!arr.length) { emptyChart('chartFinalGap', '当前筛选下没有可对比的初赛 / 决赛对'); return; }
    clearEmpty('chartFinalGap', Math.max(300, arr.length * 26 + 76));
    setChartHeight('chartFinalGap', Math.max(300, arr.length * 26 + 76));
    setOpt('chartFinalGap', {
      animationDuration: 500, grid: { left: 96, right: 74, top: 14, bottom: 40 },
      tooltip: baseTooltip({ trigger: 'item', formatter: p => { const o = p.data.info; return '<b>' + esc(o.zh) + '</b><br>决赛比初赛更严：<b style="color:#8fb3f7">' + pct(o.share, 1) + '</b><br>完全一样 ' + pct(o.same / o.tot, 1) + ' · 决赛更松 ' + pct(o.loose / o.tot, 1) + ' · ' + fmtInt(o.tot) + ' 对'; } }),
      xAxis: baseAxis({ type: 'value', min: 0, max: 100, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
      yAxis: baseAxis({ type: 'category', data: arr.map(o => o.zh), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
      series: [{ type: 'bar', barWidth: 13, data: arr.map(o => ({ value: +(o.share * 100).toFixed(1), info: o, itemStyle: { color: gradH('#8fb3f7', C.blue), borderRadius: [0, 5, 5, 0] } })),
        label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: C.blue, fontFamily: FONT, formatter: p => p.value.toFixed(0) + '%' } }]
    });
  }
  function renderEventTrend(rows) {
    const sel = document.getElementById('evTrendSel');
    if (sel && !sel.options.length) {
      sel.innerHTML = EV_IDS.filter(id => EV[id].cat === 'official').map(id => '<option value="' + id + '"' + (id === '333' ? ' selected' : '') + '>' + EV[id].zh + '</option>').join('');
      sel.value = evTrendEv;
    }
    const tr = rows.filter(r => r.ev === evTrendEv);
    const el = document.getElementById('chartEventTrend');
    const pts = compPoints(tr);
    const tlPts = pts.filter(p => p.tl !== null);
    const cutPts = EV[evTrendEv].cutUnit === 'time' ? pts.filter(p => p.isTimeCut && p.cut !== null) : [];
    if (!tlPts.length && !cutPts.length) { emptyChart('chartEventTrend', '该进度范围内没有项目首轮记录'); return; }
    clearEmpty('chartEventTrend', 340);
    const totalComps = META.totalComps || COMPS.length;
    const series = [];
    if (tlPts.length) series.push({ name: '还原时限', type: 'scatter', data: tlPts.map(p => [p.seq, p.tl / 100]), symbolSize: tlPts.length > 2500 ? 3.5 : 6, itemStyle: { color: C.blue, opacity: .6 } });
    if (cutPts.length) series.push({ name: '及格线', type: 'scatter', data: cutPts.map(p => [p.seq, p.cut / 100]), symbolSize: cutPts.length > 2500 ? 3.5 : 6.5, itemStyle: { color: C.orange, opacity: .85 } });
    const maxVals = tlPts.map(p => p.tl / 100).concat(cutPts.map(p => p.cut / 100));
    const yAxis = baseAxis({ type: 'value', min: 0, name: '时间', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => axisTime(v), fontFamily: FONT } });
    if (maxVals.length) { const na = niceTimeAxis({ min: 0, max: Math.max.apply(null, maxVals) * 1.08 }, 5); if (na) { yAxis.max = na.max; yAxis.interval = na.interval; } }
    setOpt('chartEventTrend', {
      animationDuration: 450,
      legend: legendBase({ top: 0, left: 'center', right: 'auto', data: series.map(s => s.name) }),
      grid: { left: 56, right: 22, top: 36, bottom: 56 },
      tooltip: baseTooltip({ trigger: 'item', formatter: p => {
        const arr = p.seriesName === '及格线' ? cutPts : tlPts;
        const o = arr[p.dataIndex]; if (!o) return '';
        const c = COMPS[o.comp];
        return '<b>第 ' + fmtInt(o.seq) + ' 场</b> · ' + o.date + '<br>' + esc(c.name) + ' <span style="color:#aab6c8">· ' + esc(CT[o.ctry].zh) + '</span><br><span style="color:' + (p.seriesName === '及格线' ? '#f7b077' : '#8fb3f7') + '">●</span> ' + p.seriesName + '：<b>' + fmtSec(p.value[1]) + '</b>';
      } }),
      xAxis: baseAxis({ type: 'value', min: 1, max: totalComps, axisLabel: { color: C.muted, fontSize: 10, formatter: v => v >= 1000 ? trimNum(v / 1000) + 'k' : String(v), fontFamily: FONT }, splitLine: { show: false } }),
      yAxis,
      series
    });
  }

  /* ================= 05 人数 × 门槛 ================= */
  function renderCorr() {
    const seg = document.getElementById('corrYSeg'); if (seg) $$('button', seg).forEach(b => b.classList.toggle('active', b.dataset.y === corr.y));
    const rows = CUR.rows.filter(r => r.ev === state.event && r.rno === 1);
    const el = document.getElementById('corrTiles');
    if (rows.length < 30) { el.innerHTML = '<div class="cp-tile"><div class="cp-tl">样本不足</div></div>'; ['chartCorrBin', 'chartCorrPresence'].forEach(id => emptyChart(id, '当前筛选下样本不足')); document.getElementById('corrNote').textContent = ''; return; }
    const withP = rows.filter(r => COMPS[r.comp].parts > 0).sort((a, b) => COMPS[a.comp].parts - COMPS[b.comp].parts);
    const BIN = 5, groups = Array.from({ length: BIN }, (_, i) => ({ i, rows: [] }));
    withP.forEach((r, i) => groups[Math.min(BIN - 1, Math.floor(i * BIN / withP.length))].rows.push(r));
    /* 单位统一：r.tl / r.cut 存的是厘秒，这里换成秒（旧实现把厘秒当秒传给 fmtSec，放大了 100 倍）；
       比例项保持百分数（0–100）。 */
    const val = r => corr.y === 'tl'
      ? (r.tl === null ? null : r.tl / 100)
      : corr.y === 'cut'
        ? (r.isTimeCut && r.cut !== null ? r.cut / 100 : null)
        : (r.isTimeCut && r.cut !== null && r.tl > 0 ? r.cut / r.tl * 100 : null);
    const avgs = groups.map(g => { const a = g.rows.map(val).filter(v => v !== null); return a.length ? mean(a) : null; });
    const pRanges = groups.map(g => { const p = g.rows.map(r => COMPS[r.comp].parts); return { lo: Math.min.apply(null, p), hi: Math.max.apply(null, p), avg: mean(p) }; });
    el.innerHTML = groups.map((g, i) => '<div class="cp-tile"><div class="cp-tl">第 ' + (i + 1) + ' 组 · ' + fmtInt(pRanges[i].lo) + '–' + fmtInt(pRanges[i].hi) + ' 人</div>' +
      '<div class="cp-tv" style="color:' + (corr.y === 'cut' ? C.orange : corr.y === 'ratio' ? C.purple : C.blue) + '">' + (avgs[i] === null ? '—' : (corr.y === 'ratio' ? avgs[i].toFixed(0) + '%' : fmtSec(avgs[i]))) + '</div>' +
      '<div class="cp-ts"><b>' + fmtInt(g.rows.length) + '</b> 轮 · 人数平均 <b>' + fmtInt(pRanges[i].avg) + '</b></div></div>').join('');
    clearEmpty('chartCorrBin', 420);
    const xs = withP.filter(r => val(r) !== null).map(r => Math.log(COMPS[r.comp].parts));
    const ys = withP.filter(r => val(r) !== null).map(r => (corr.y === 'ratio' ? val(r) : Math.log(val(r))));
    const rr = xs.length >= 30 ? spearman(xs, ys) : null;
    document.getElementById('corrNote').innerHTML = rr === null ? '样本不足，无法计算相关性。' : '参赛人数与' + (corr.y === 'tl' ? '还原时限' : corr.y === 'cut' ? '及格线' : '及格线占时限') + '的 Spearman 相关 r = <b>' + fmtR(rr) + '</b>（' + (Math.abs(rr) < 0.08 ? '看不出关系' : Math.abs(rr) < 0.3 ? '关系较弱' : '有一定关系') + '）。';
    setOpt('chartCorrBin', {
      animationDuration: 500, grid: { left: 58, right: 20, top: 24, bottom: 54 },
      tooltip: baseTooltip({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: ps => { const i = ps[0].dataIndex; return '<b>第 ' + (i + 1) + ' 组 · ' + fmtInt(pRanges[i].lo) + '–' + fmtInt(pRanges[i].hi) + ' 人</b><br>' + (corr.y === 'ratio' ? '及格线 ÷ 时限 平均：' : (corr.y === 'cut' ? '及格线平均：' : '还原时限平均：')) + '<b>' + (avgs[i] === null ? '—' : (corr.y === 'ratio' ? avgs[i].toFixed(1) + '%' : fmtSec(avgs[i]))) + '</b><br>' + fmtInt(groups[i].rows.length) + ' 轮'; } }),
      xAxis: baseAxis({ type: 'category', data: groups.map((g, i) => '第 ' + (i + 1) + ' 组'), axisLabel: { color: C.ink2, fontSize: 11, fontFamily: FONT }, splitLine: { show: false } }),
      yAxis: baseAxis({ type: 'value', min: corr.y === 'ratio' ? 0 : undefined, name: corr.y === 'ratio' ? '及格线 ÷ 时限' : '时间', nameTextStyle: { color: C.muted, fontSize: 10.5, fontFamily: FONT }, axisLabel: { color: C.muted, fontSize: 10.5, formatter: v => corr.y === 'ratio' ? v.toFixed(0) + '%' : axisTime(v), fontFamily: FONT } }),
      series: [{ type: 'bar', barWidth: '52%', data: avgs.map(v => v === null ? null : +v.toFixed(2)), itemStyle: { color: corr.y === 'cut' ? C.orange : corr.y === 'ratio' ? C.purple : C.blue, borderRadius: [6, 6, 0, 0] },
        label: { show: true, position: 'top', fontSize: 11, fontWeight: 700, color: C.ink2, fontFamily: FONT, formatter: p => p.value === null ? '' : (corr.y === 'ratio' ? Math.round(p.value) + '%' : fmtSec(p.value)) } }]
    });
    const hasCut = rows.filter(r => r.cut !== null), noCut = rows.filter(r => r.cut === null);
    const mHas = mean(hasCut.map(r => COMPS[r.comp].parts)), mNo = mean(noCut.map(r => COMPS[r.comp].parts));
    clearEmpty('chartCorrPresence', 380);
    setOpt('chartCorrPresence', {
      animationDuration: 500, grid: { left: 96, right: 74, top: 20, bottom: 30 },
      tooltip: baseTooltip({ trigger: 'item', formatter: p => '<b>' + p.name + '</b><br>平均参赛人数：<b>' + fmtInt(p.value) + '</b>' }),
      xAxis: baseAxis({ type: 'value', axisLabel: { color: C.muted, fontSize: 10, formatter: v => fmtInt(v), fontFamily: FONT } }),
      yAxis: baseAxis({ type: 'category', data: ['没写及格线', '写了及格线'], inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
      series: [{ type: 'bar', barWidth: 30, data: [
        { name: '没写及格线', value: mNo || 0, itemStyle: { color: '#94a3b8', borderRadius: [0, 5, 5, 0] } },
        { name: '写了及格线', value: mHas || 0, itemStyle: { color: gradH(C.orangeSoft, C.orange), borderRadius: [0, 5, 5, 0] } }
      ], label: { show: true, position: 'right', fontSize: 11.5, fontWeight: 700, color: C.ink2, fontFamily: FONT, formatter: p => fmtInt(p.value) + ' 人' } }]
    });
  }

  /* ================= 06 口径 ================= */
  function renderQuality() {
    const Q = QUAL;
    document.getElementById('auditStats').innerHTML =
      '<div class="cp-audit-stat"><div class="cp-av">' + fmtInt(META.totalComps) + '</div><div class="cp-al">纳入统计赛事（转储 ' + fmtInt(Q.allCompsInDump) + ' − 取消 ' + fmtInt(Q.cancelledComps) + '）</div></div>' +
      '<div class="cp-audit-stat"><div class="cp-av">' + fmtInt(META.totalRounds) + '</div><div class="cp-al">纳入统计轮次（原始 ' + fmtInt(Q.rawRounds) + '）</div></div>' +
      '<div class="cp-audit-stat"><div class="cp-av">' + fmtInt(Q.firstRoundRows) + '</div><div class="cp-al">首轮记录 · 其中 <b>' + pct(Q.firstRoundsWithTimeLimit / Q.firstRoundRows) + '</b> 有时限、<b>' + pct(Q.firstRoundsWithCutoff / Q.firstRoundRows) + '</b> 有及格线</div></div>' +
      '<div class="cp-audit-stat"><div class="cp-av">' + fmtInt(Q.nResults) + '</div><div class="cp-al">官方成绩导出条数（参赛人数来源）</div></div>';
    const bs = progressBuckets(levelFirstRows(CUR.baseAll), state.nbins);
    if (!bs.length) { emptyChart('chartQuality', '当前筛选下没有首轮记录'); }
    else {
      clearEmpty('chartQuality', 370);
      setOpt('chartQuality', {
        animationDuration: 500, legend: legendBase({ top: 0, left: 'center', right: 'auto', data: ['写了还原时限', '写了及格线'], itemGap: 16 }),
        grid: { left: 46, right: 18, top: 36, bottom: 70 },
        tooltip: baseTooltip({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: ps => { const o = bs[ps[0].dataIndex]; return bucketTip(o) + ' · 共 ' + fmtInt(o.nRows) + ' 条首轮<br>写了还原时限：<b style="color:#8fb3f7">' + pct(o.tlCov, 1) + '</b><br>写了及格线：<b style="color:#f7b077">' + pct(o.cutCov, 1) + '</b>'; } }),
        xAxis: baseAxis({ type: 'category', data: bs.map(bucketAxis), axisLabel: { color: C.muted, fontSize: 10, interval: 'auto', rotate: bs.length > 18 ? 42 : 0, fontFamily: FONT }, splitLine: { show: false } }),
        yAxis: baseAxis({ type: 'value', min: 0, max: 100, axisLabel: { color: C.muted, fontSize: 10.5, formatter: '{value}%', fontFamily: FONT } }),
        series: [
          { name: '写了还原时限', type: 'bar', data: bs.map(o => +(o.tlCov * 100).toFixed(1)), barWidth: bs.length > 30 ? 8 : 12, itemStyle: { color: C.blue, borderRadius: [3, 3, 0, 0] } },
          { name: '写了及格线', type: 'bar', data: bs.map(o => +(o.cutCov * 100).toFixed(1)), barWidth: bs.length > 30 ? 8 : 12, itemStyle: { color: C.orange, borderRadius: [3, 3, 0, 0] } }
        ]
      });
    }
    const miss = Object.keys(Q.missingTimeLimitByEvent || {}).map(id => ({ id, zh: EV[id] ? EV[id].zh : id, n: Q.missingTimeLimitByEvent[id] })).sort((a, b) => b.n - a.n).slice(0, 10);
    if (!miss.length) emptyChart('chartMissing', '无缺失统计');
    else {
      clearEmpty('chartMissing', 380);
      setOpt('chartMissing', {
        animationDuration: 500, grid: { left: 96, right: 74, top: 14, bottom: 30 },
        tooltip: baseTooltip({ trigger: 'item', formatter: p => '<b>' + esc(p.data.info.zh) + '</b><br>没写还原时限：<b>' + fmtInt(p.value) + '</b> 轮' }),
        xAxis: baseAxis({ type: 'value', axisLabel: { color: C.muted, fontSize: 10, formatter: v => fmtInt(v), fontFamily: FONT } }),
        yAxis: baseAxis({ type: 'category', data: miss.map(o => o.zh), inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink2, fontSize: 11.5, fontWeight: 600, fontFamily: FONT }, splitLine: { show: false } }),
        series: [{ type: 'bar', barWidth: 13, data: miss.map(o => ({ value: o.n, info: o, itemStyle: { color: gradH('#9dbcf5', C.blue), borderRadius: [0, 5, 5, 0] } })),
          label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: C.ink2, fontFamily: FONT, formatter: p => fmtInt(p.value) } }]
      });
    }
  }

  /* ================= 筛选控件初始化与同步 ================= */
  function initContinentSelect() {
    const el = document.getElementById('fContinent');
    el.innerHTML = '<option value="">全部大洲</option>' + CONT.map(c => '<option value="' + c.key + '">' + esc(c.zh) + '</option>').join('');
  }
  function rebuildCountrySelect() {
    const el = document.getElementById('fCountry'), counts = new Array(CT.length).fill(0);
    for (const r of ROWS) if (r.rno === 1) counts[r.ctry]++;
    const contKey = state.cont;
    const opts = CT.map((c, i) => ({ c, i, n: counts[i] })).filter(o => o.n > 0 && (!contKey || CONT[o.c.cont].key === contKey)).sort((a, b) => b.n - a.n);
    el.innerHTML = '<option value="-1">全部国家 / 地区</option>' + opts.map(o => '<option value="' + o.i + '">' + esc(o.c.zh) + ' (' + fmtInt(o.n) + ')</option>').join('');
    if (state.ctry >= 0 && opts.some(o => o.i === state.ctry)) el.value = String(state.ctry); else { el.value = '-1'; state.ctry = -1; }
  }
  function initFormats() {
    const el = document.getElementById('fFormat');
    el.innerHTML = '<option value="">全部赛制</option>' + FMT_IDS.map(id => '<option value="' + id + '">' + esc(FMT[id].zh) + ' (' + FMT[id].short + ')</option>').join('');
  }
  function initEventSelect() {
    const el = document.getElementById('fEvent');
    el.innerHTML = EV_IDS.map(id => '<option value="' + id + '">' + esc(EV[id].zh) + '</option>').join('');
    el.value = state.event;
  }
  function syncControls() {
    document.getElementById('fFrom').value = state.from;
    document.getElementById('fTo').value = state.to;
    document.getElementById('fContinent').value = state.cont;
    rebuildCountrySelect();
    document.getElementById('fEvent').value = state.event;
    document.getElementById('fFormat').value = state.format;
    document.getElementById('fCum').value = state.cum;
    $$('#roundSeg button').forEach(b => b.classList.toggle('active', b.dataset.round === state.round));
    $$('#binSeg button').forEach(b => b.classList.toggle('active', +b.dataset.bin === state.nbins));
  }
  function hideSug() { const el = document.getElementById('compSug'); if (el) el.classList.remove('show'); SUG = []; SUG_IDX = -1; }
  function searchComps(q) {
    q = q.toLowerCase();
    return COMPS.map((c, i) => ({ c, i })).filter(o => o.c._s.indexOf(q) >= 0).sort((a, b) => {
      const an = a.c.name.toLowerCase().indexOf(q) === 0 ? 0 : 1, bn = b.c.name.toLowerCase().indexOf(q) === 0 ? 0 : 1;
      return an - bn || b.c.parts - a.c.parts;
    }).slice(0, 12).map(o => ({ idx: o.i, name: o.c.name, sub: o.c.country.zh + ' · ' + o.c.start + ' · ' + o.c.id }));
  }
  function renderSug(list) {
    const el = document.getElementById('compSug'); if (!el) return;
    el.innerHTML = list.map((c, i) => '<div class="cp-sugitem" data-i="' + i + '"><div class="cp-sugname">' + esc(c.name) + '</div><div class="cp-sugsub">' + esc(c.sub) + '</div></div>').join('');
    el.classList.add('show');
  }
  function selectComp(idx) {
    state.comp = idx;
    const c = COMPS[idx], inp = document.getElementById('fComp');
    inp.value = c.name; document.getElementById('compWrap').classList.add('has-value');
    hideSug(); updateCompHint(); refresh(true);
  }
  function updateCompHint() {
    const h = document.getElementById('compHint'), op = document.getElementById('compOpen');
    if (state.comp === null) { h.textContent = ''; h.classList.remove('show'); op.style.display = 'none'; return; }
    const c = COMPS[state.comp];
    h.textContent = '第 ' + fmtInt(state.comp + 1) + ' 场 · ' + c.start;
    h.classList.add('show');
    op.style.display = 'inline-flex'; op.href = c.alias ? ('https://cubing.com/competition/' + encodeURIComponent(c.alias)) : ('https://www.worldcubeassociation.org/competitions/' + c.id);
  }
  function switchTab(name) {
    if (!name) return;
    CUR.tab = name;
    $$('#cpTabs .cp-tab').forEach(b => { const on = b.dataset.ctab === name; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $$('.cp-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
    refresh(true);
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
    requestAnimationFrame(() => setTimeout(() => Object.keys(charts).forEach(k => { try { charts[k].resize(); } catch (e) { } }), 30));
  }
  function refresh() {
    const res = computeFiltered();
    CUR.baseAll = res.baseAll; CUR.base = res.base; CUR.rows = res.rows;
    CUR.buckets = progressBuckets(res.rows, state.nbins);
    renderKpis(res.rows);
    const tab = CUR.tab;
    if (tab === 'evolution') renderEvolutionTab();
    else if (tab === 'overview') renderOverview();
    else if (tab === 'country') { if (CUR.buckets.length) initCompareControls(); renderCountry(); }
    else if (tab === 'events') renderEvents(res.baseAll);
    else if (tab === 'corr') renderCorr();
    else if (tab === 'quality') renderQuality();
  }
  function exportRows() {
    const rows = CUR.rows;
    const head = ['场次序号', '日期', '比赛ID', '比赛名称', '国家/地区', '项目', '轮次', '总轮数', '赛制', '及格线(秒)', '还原时限(秒)', '累计时限', '时段来源', '参赛人数'];
    const lines = [head.join(',')];
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    for (const r of rows) lines.push([
      r.comp + 1, r.date, COMPS[r.comp].id, q(COMPS[r.comp].name), q(CT[r.ctry].zh), q(EV[r.ev].zh),
      r.rno, r.tot, FMT[r.fmt] ? FMT[r.fmt].short : r.fmt,
      r.cut === null ? '' : (r.cut / (r.cutUnit === 'time' ? 100 : 1)).toFixed(2),
      r.tl === null ? '' : (r.tl / 100).toFixed(2), r.cum ? '是' : '否', r.sched ? '赛程' : '回退', r.ep
    ].join(','));
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'wca_cutoff_progress.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function on(el, ev, fn) { if (!el) return; el.addEventListener(ev, fn); listeners.push([el, ev, fn]); }

  function bindEvents() {
    on(document.getElementById('cpFbToggle'), 'click', () => {
      const fb = document.getElementById('cpFilterbar'), open = fb.classList.toggle('open');
      document.getElementById('cpFbToggle').textContent = open ? '收起筛选 ▴' : '更多筛选 ▾';
    });
    const onDate = () => {
      let f = document.getElementById('fFrom').value || '2003-01-01', t = document.getElementById('fTo').value || '2027-12-31';
      if (f > t) { const tmp = f; f = t; t = tmp; }
      state.from = f; state.to = t; document.getElementById('fFrom').value = f; document.getElementById('fTo').value = t; refresh(true);
    };
    on(document.getElementById('fFrom'), 'change', onDate); at(document.getElementById('fTo'), 'change', onDate);
    on(document.getElementById('fContinent'), 'change', e => { state.cont = e.target.value; rebuildCountrySelect(); refresh(true); });
    on(document.getElementById('fCountry'), 'change', e => {
      state.ctry = parseInt(e.target.value, 10); if (isNaN(state.ctry)) state.ctry = -1;
      if (state.ctry >= 0) { const key = CONT[CT[state.ctry].cont].key; if (document.getElementById('fContinent').querySelector('option[value="' + key + '"]')) state.cont = key; document.getElementById('fContinent').value = state.cont; rebuildCountrySelect(); document.getElementById('fCountry').value = String(state.ctry); }
      refresh(true);
    });
    const compInput = document.getElementById('fComp');
    on(compInput, 'input', () => {
      const v = compInput.value.trim();
      document.getElementById('compWrap').classList.toggle('has-value', !!v);
      if (!v) { hideSug(); if (state.comp !== null) { state.comp = null; updateCompHint(); refresh(true); } else updateCompHint(); return; }
      if (state.comp !== null && COMPS[state.comp].name !== v) { state.comp = null; refresh(true); }
      const cands = searchComps(v);
      if (cands.length === 1 && cands[0].name.toLowerCase() === v.toLowerCase()) { selectComp(cands[0].idx); return; }
      SUG = cands; SUG_IDX = -1; renderSug(cands);
      const h = document.getElementById('compHint'); h.classList.add('show'); h.textContent = cands.length ? ('匹配 ' + cands.length + ' 场，从列表选一场') : '没找到，换个关键词';
    });
    on(compInput, 'keydown', e => {
      if (e.key === 'Escape') { hideSug(); return; }
      if (!SUG.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); SUG_IDX = e.key === 'ArrowDown' ? Math.min(SUG.length - 1, SUG_IDX + 1) : Math.max(0, SUG_IDX - 1);
        $$('#compSug .cp-sugitem').forEach((el, i) => el.classList.toggle('sel', i === SUG_IDX));
        const cur = document.querySelector('#compSug .cp-sugitem.sel'); if (cur) cur.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') { e.preventDefault(); const pick = SUG_IDX >= 0 ? SUG[SUG_IDX] : SUG[0]; if (pick) selectComp(pick.idx); }
    });
    on(document.getElementById('compSug'), 'mousedown', e => {
      const el = e.target.closest('.cp-sugitem'); if (!el) return; e.preventDefault();
      const c = SUG[parseInt(el.dataset.i, 10)]; if (c) selectComp(c.idx);
    });
    on(compInput, 'blur', () => setTimeout(hideSug, 180));
    on(document.getElementById('compClear'), 'click', () => {
      compInput.value = ''; document.getElementById('compWrap').classList.remove('has-value'); state.comp = null; hideSug(); updateCompHint(); refresh(true);
    });
    on(document.getElementById('fEvent'), 'change', e => { state.event = e.target.value; refresh(true); });
    on(document.getElementById('roundSeg'), 'click', e => { const b = e.target.closest('button'); if (!b) return; state.round = b.dataset.round; $$('#roundSeg button').forEach(x => x.classList.toggle('active', x === b)); refresh(true); });
    on(document.getElementById('binSeg'), 'click', e => { const b = e.target.closest('button'); if (!b) return; state.nbins = +b.dataset.bin; $$('#binSeg button').forEach(x => x.classList.toggle('active', x === b)); refresh(true); });
    on(document.getElementById('fFormat'), 'change', e => { state.format = e.target.value; refresh(true); });
    on(document.getElementById('fCum'), 'change', e => { state.cum = e.target.value; refresh(true); });
    on(document.getElementById('cpReset'), 'click', () => {
      state = Object.assign({}, DEFAULT_STATE); cmp = { bin: null, round: 'first', ctries: null };
      evoMetric = 'both'; evoMetric2 = 'tl'; evTrendEv = '333'; corr = { y: 'tl' };
      document.getElementById('cpFilterbar').classList.remove('open');
      document.getElementById('cpFbToggle').textContent = '更多筛选 ▾';
      document.getElementById('fComp').value = ''; document.getElementById('compWrap').classList.remove('has-value');
      updateCompHint(); syncControls(); refresh(true);
    });
    on(document.getElementById('cpTabs'), 'click', e => { const b = e.target.closest('.cp-tab'); if (b) switchTab(b.dataset.ctab); });
    on(document.getElementById('evoMetricSeg'), 'click', e => { const b = e.target.closest('button'); if (!b) return; evoMetric = b.dataset.m; renderEvolutionTab(); });
    on(document.getElementById('evoMetricSeg2'), 'click', e => { const b = e.target.closest('button'); if (!b) return; evoMetric2 = b.dataset.metric; renderEvents(CUR.baseAll); });
    on(document.getElementById('evTrendSel'), 'change', e => { evTrendEv = e.target.value; renderEventTrend(levelFirstRows(CUR.baseAll)); });
    on(document.getElementById('cmpBin'), 'change', e => { cmp.bin = parseInt(e.target.value, 10) || 0; renderCountry(); });
    on(document.getElementById('cmpRound'), 'click', e => { const b = e.target.closest('button'); if (!b) return; cmp.round = b.dataset.round; $$('#cmpRound button').forEach(x => x.classList.toggle('active', x === b)); renderCountry(); });
    on(document.getElementById('cmpCtryList'), 'change', e => {
      if (e.target.type !== 'checkbox') return;
      const ci = parseInt(e.target.value, 10), el = document.getElementById('cmpCtryText');
      if (e.target.checked) { if (cmp.ctries.length >= 6) { e.target.checked = false; el.textContent = '最多 6 个，先取消一个'; setTimeout(() => { if (el.textContent === '最多 6 个，先取消一个') updateCmpCtryText(); }, 1800); return; } if (cmp.ctries.indexOf(ci) === -1) cmp.ctries.push(ci); }
      else cmp.ctries = cmp.ctries.filter(x => x !== ci);
      updateCmpCtryText(); renderCompareTrends();
    });
    on(document.getElementById('cmpCtryDD'), 'toggle', e => { if (e.target.open) renderCtryList(); });
    on(document.getElementById('corrYSeg'), 'click', e => { const b = e.target.closest('button'); if (!b) return; corr.y = b.dataset.y; renderCorr(); });
    on(document.getElementById('cpExport'), 'click', exportRows);
    on(document.getElementById('cpExport2'), 'click', exportRows);
    const onDD = e => { const dd = document.getElementById('cmpCtryDD'); if (dd && dd.open && !dd.contains(e.target)) dd.open = false; };
    document.addEventListener('click', onDD); listeners.push([document, 'click', onDD]);
    const onKey = e => { if (e.key === 'Escape') { const dd = document.getElementById('cmpCtryDD'); if (dd) dd.open = false; hideSug(); } };
    document.addEventListener('keydown', onKey); listeners.push([document, 'keydown', onKey]);
    const onResize = debounce(() => Object.keys(charts).forEach(k => { try { charts[k].resize(); } catch (e) { } }), 120);
    window.addEventListener('resize', onResize); listeners.push([window, 'resize', onResize]);
  }
  function at(el, ev, fn) { on(el, ev, fn); }

  /* ================= 主题 ================= */
  function readTheme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function applyTheme(theme) {
    THEME = theme || readTheme();
    C = Object.assign({}, THEME === 'dark' ? C_DARK : C_LIGHT);
    if (booted) refresh();
  }

  /* ================= 生命周期 ================= */
  function init(root) {
    ROOT = root;
    if (!ROOT) return;
    if (!decodeData()) { ROOT.innerHTML = '<div class="cp-boot">数据未加载</div>'; return; }
    ROOT.innerHTML = template();
    COMPS.forEach(c => { c._s = (c.name + ' ' + c.nameEn + ' ' + c.id + ' ' + c.country.zh).toLowerCase(); });
    initContinentSelect(); initFormats(); initEventSelect();
    syncControls(); bindEvents(); updateCompHint();
    applyTheme(readTheme());
    booted = true;
    CUR.tab = 'evolution';
    refresh();
  }
  function destroy() {
    Object.keys(charts).forEach(k => { try { charts[k].dispose(); } catch (e) { } });
    charts = {};
    listeners.forEach(([el, ev, fn]) => { try { el.removeEventListener(ev, fn); } catch (e) { } });
    listeners = [];
    booted = false;
  }

  window.CutoffPage = { init, destroy, applyTheme };
})();
