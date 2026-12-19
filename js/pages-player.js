/* ============================================================
   pages-player.js — 选手主页 / 选手 PK
   ============================================================ */
(function () {
  const t = window.I18N, U = window.U, M = window.MOCK, Ic = window.Icons, Pm = window.Params;
  const P = window.P || (window.P = {});
  const MOD = P.util.MOD, MODC = P.util.MODC;
  /* 雷达只画「当前有权重」的维度：M6 是预留空槽（权重 0），画出来会是一根恒为 0
     的轴，把五边形的形状压塌成缺口。权重改回非零时它自动回到图上。
     索引对齐 MOD；radarDims 仍返回 6 元数组（内部按 MOD 下标累加），出口再投影。 */
  let RAD_IX = null;
  function radIx() {
    if (RAD_IX) return RAD_IX;
    let w = null;
    try { w = P.util.sixW && P.util.sixW(); } catch (e) { w = null; }
    const ix = [];
    MOD.forEach(function (k, i) { if (!w || (w[k] || 0) > 0) ix.push(i); });
    RAD_IX = ix.length ? ix : MOD.map(function (_, i) { return i; });
    return RAD_IX;
  }
  /* ★ 投影时必须同时给出「下标」和「维度键」两个语义：
     旧写法 `radPick(MOD, modName)` 把**下标**当维度键传给 modName，
     modName(0) 里 k[1] 是 undefined → 轴名变成 `mundefined.name`（截图实测）。
     现在 f 收到 (值, 维度键, 下标)，`max` 这类「按维键取值」的回调用第二参。 */
  function radPick(arr, f) {
    return radIx().map(function (i) {
      const k = MOD[i], v = arr ? arr[i] : undefined;
      return f ? f(v, k, i) : v;
    });
  }
  const esc = U.esc;
  /* sixW / sixK：五维权重与维度分的统一入口。
     sixK 此前在整个代码库里**从未定义**（只有调用），sixW 也没被解构进来，
     于是 PK 页一渲染就抛 ReferenceError —— 这里一并补齐。 */
  const { avatar, flag, playerLink, modName, contribs, ecBox, scoreOf, infoTip, evName, contName, regionName, countryName, strength, sixW, sixHex } = P.util;
  function tt(zh, en) { return t.isEn() ? en : zh; }
  /* 性别归一化（兼容 'Male'/'Female'/'m'/'f' 等真实导出写法） */
  function genderOf(g) { if (!g) return ''; g = String(g).charAt(0).toUpperCase(); return g === 'F' ? 'F' : 'M'; }
  /* 五维维度分统一入口（旧代码里 sixK 从未定义，PK 页一进来就抛 ReferenceError） */
  function sixK(p, k) { const v = p && p.six; return v ? (v[k] || 0) : 0; }
  /* ── 五维雷达的逐轴满分（2026-12-13 定稿） ─────────────────────────
     维度分 s_d 是「Σ_项目 (v/max × 项目权重 × 1000)」，是**跨项目累加**值，
     可以远大于 1000（Feliks 的 M3 是 2699.7），所以不能用统一的 1000 当满分。
     ★ 用户要求：外环（五边形满分）= 该维度**第 10 名**的分数，
       前十名选手允许「超满分」——溢出灰色五边形之外，超环部分按对数刻度显示
       （charts.js radarRatio，2 倍→1.16、7 倍→1.45、更高继续单调增长不封顶）。
       · 各维第 10 名差异很大（M1 357 / M2 972 / M3 526 / M4 318 / M5 597 / M6 351），
         逐轴给满分可让五轴尺度统一到「前十门槛」这一可比的基准上；
       · 用维护长度 10 的降序小顶数组求第 10 名，O(n×10)，避免 6 万人数 6 次全排序；
       · 样本构建（M.ranked < 1000，如 CI 冒烟的 8 人）不足 10 人时退回该维最大值，
         保证小样本下图仍能画、不出现 0 满分。 */
  let SIX_AXIS_MAX = null;
  function sixAxisMax() {
    if (SIX_AXIS_MAX) return SIX_AXIS_MAX;
    const out = {};
    MOD.forEach(function (k) {
      const top = [];
      for (let i = 0; i < M.ranked.length; i++) {
        const v = M.ranked[i].six && M.ranked[i].six[k];
        if (!(v > 0)) continue;
        if (top.length < 10 || v > top[top.length - 1]) {
          top.push(v);
          top.sort(function (a, b) { return b - a; });
          if (top.length > 10) top.pop();
        }
      }
      const tenth = top.length >= 10 ? top[9] : (top[0] || 1);
      out[k] = Math.round(tenth * 100) / 100;
    });
    SIX_AXIS_MAX = out;
    return out;
  }

  /* ── 五维雷达的筛选（2026-12-13 新增）──────────────────────────────
     用户要求：雷达图可以按项目单选 / 多选、按「世界 / 本洲 / 本国」限定参照范围，
     选定后**外环（满分）= 该范围、该口径下的第 10 名分数**。
       · evs 为空 = 全部项目 → 直接用生涯五维分 p.six（与改动前完全一致）；
       · evs 非空 = 把所选项目的逐项目五维分 p.sixEv[ev] 逐维相加（同尺，见 build.js
         的 WCA_SIXEV scale=1000 解码，值与 p.six 完全同单位）；
       · 选手自己没有 sixEv 分解时忽略项目筛选（退回生涯分），满分也退回全项目口径，
         否则「分子是生涯分、分母是单项目满分」根本没法比；
       · 第 10 名仍用「维护长度 10 的降序小顶数组」求，人数不足 10 时退回该维最大值。
     缓存键带 __WCA_SIXEV_READY 与人数：分片后到会整体作废重算，不会读到旧结果。 */
  const RADAR_F = { evs: [], scope: 'world', multi: false, track: 'all' };
  const RADAR_MAX_CACHE = Object.create(null);
  /* ★ M5「当前水平」的分组口径（2026-12-14 修）：
     ETL 把 M5 拆到每个项目时存的是「17 项平均的 1/17 份」
       v = (k/100) / N / evW(ev)，N = 17 现役项目（见 etl/score/sixdim.js）
     所以全项目 17 份相加 = 10 × Kinch 均值 = p.six.m5（1000 满分）。
     其余维度（纪录持有 / 赛事成就 / 统治力 / 当前水平）是**累加型**：
     选的项目少，分数本来就该少 —— 一律求和是对的。
     M5 是唯一的**平均型**：筛子集若也只求和，n 项子组会被压成正确值的 n/17。
     实例：Tommy Cherry 正阶组 6 项分项 37.47+32.57+40.26+38.78+37.32+38.25
     = 224.65，而正确值应是 10 × 该项 Kinch 均值(63.6) ≈ 636.5。
     修法：只对 M5 乘 17/n（n = 选中的现役项目数），分子与外环满分
     （radarAxisMax 同样走 radarDims）同步缩放，未筛 / 全 17 项时因子恒为 1。 */
  const M5_IDX = MOD.indexOf('m5');
  const M5_FULL_N = 17;
  let RADAR_ACTIVE_EVS = null;
  function radarActiveSet() {
    if (!RADAR_ACTIVE_EVS) {
      const s = Object.create(null);
      (M.events || []).forEach(function (e) { if (!e.retired && e.id !== 'fto') s[e.id] = 1; });
      RADAR_ACTIVE_EVS = s;
    }
    return RADAR_ACTIVE_EVS;
  }

  /* 某成绩口径下的全局五维向量：总计 p.six / 单次 p.sixS / 平均 p.sixA。
     缺分轨字段（老数据包）时退回 p.six，保证不出现全 0 雷达。 */
  function radarGlobalVec(p, track) {
    const v = track === 'single' ? (p.sixS || p.six)
      : track === 'avg' ? (p.sixA || p.six)
      : p.six;
    return v || null;
  }
  function radarDims(p, evs, track) {
    const rt = (track === 'single' || track === 'avg') ? track : 'all';
    if (!evs || !evs.length) {
      const g = radarGlobalVec(p, rt);
      return MOD.map(function (k) { return (g && g[k]) || 0; });
    }
    /* 分轨逐项目分块（2026-12-19）：
       · 总计 → p.sixEv（合并档，原有行为）；
       · 单次 / 平均 → P.util.sixEvOf：精确档 sixev_{single,avg}.tsvz 就绪时用精确值，
         未就绪先按全局比例近似，就绪后 ensureSixEv 触发重渲染换成精确值；
       · p.sixEv 整体缺失（分片没到 / 老数据）→ null：调用方退回该轨的全局分，
         分子分母同口径。有分块但所选项目一个都没参加 → 返回全 0（不是 null），
         否则「筛到没参加过的项目」会悄悄退回生涯分、与第 10 名分母对不上。 */
    const pack = rt === 'all'
      ? (p.sixEv ? { se: p.sixEv, ratio: null } : null)
      : (P.util.sixEvOf ? P.util.sixEvOf(p, rt) : null);
    if (!pack) return null;
    const se = pack.se, ratio = pack.ratio;
    const out = [0, 0, 0, 0, 0, 0];
    const active = radarActiveSet();
    let m5n = 0;
    for (let i = 0; i < evs.length; i++) {
      const a = se[evs[i]];
      if (!a) continue;
      for (let d = 0; d < 6; d++) out[d] += (a[d] || 0) * (ratio ? ratio[d] : 1);
      /* 只数现役项目：停办项的 sixEv[M5] 恒为 0（M5 只统计 17 个现役项），
         把它们算进分母会平白放大系数。 */
      if (active[evs[i]]) m5n++;
    }
    /* M5 是平均型维度：按所选现役项目数还原到「10 × Kinch 均值」刻度。
       全项目（n=17）与只选停办项（n=0）都不动，老口径完全不变。 */
    if (M5_IDX >= 0 && m5n > 0 && m5n < M5_FULL_N) out[M5_IDX] = out[M5_IDX] * M5_FULL_N / m5n;
    return out;
  }
  function radarScopeKey(p, scope) {
    if (scope === 'country') return 'c:' + p.country;
    if (scope === 'cont') return 'g:' + ((M.continentOf && M.continentOf[p.country]) || '');
    return 'w';
  }
  function radarAxisMax(p, evs, scope, track) {
    const rt = (track === 'single' || track === 'avg') ? track : 'all';
    /* 缓存键必须带成绩口径与精确档就绪状态：单次 / 平均的逐项目精确表
       （sixev_*.tsvz）是懒加载的，加载完成前后同一把筛选必须分别重算。 */
    const exactSz = rt === 'all' ? '' : (P.util && P.util.sixEvSize ? P.util.sixEvSize(rt) : -1);
    const key = evs.slice().sort().join(',') + '|' + radarScopeKey(p, scope) + '|' + rt + '|' +
      (window.__WCA_SIXEV_READY ? 1 : 0) + '|' + exactSz + '|' + M.ranked.length;
    if (RADAR_MAX_CACHE[key]) return RADAR_MAX_CACHE[key];
    const cont = M.continentOf && M.continentOf[p.country];
    const top = MOD.map(function () { return []; });
    for (let i = 0; i < M.ranked.length; i++) {
      const q = M.ranked[i];
      if (scope === 'country' && q.country !== p.country) continue;
      if (scope === 'cont' && cont && (!M.continentOf || M.continentOf[q.country] !== cont)) continue;
      const d = radarDims(q, evs, rt);
      if (!d) continue;
      for (let k = 0; k < 6; k++) {
        const v = d[k];
        if (!(v > 0)) continue;
        const arr = top[k];
        if (arr.length < 10 || v > arr[arr.length - 1]) {
          arr.push(v);
          arr.sort(function (a, b) { return b - a; });
          if (arr.length > 10) arr.pop();
        }
      }
    }
    const out = {};
    MOD.forEach(function (k, i) {
      const arr = top[i];
      out[k] = Math.round((arr.length >= 10 ? arr[9] : (arr[0] || 1)) * 100) / 100;
    });
    RADAR_MAX_CACHE[key] = out;
    return out;
  }
  /* 当前筛选下的雷达数据：序列（选手本人）+ 逐轴满分。
     ★ F 可传：选手页用 RADAR_F；PK 页传 PK_RADAR_F（两套筛选互不干扰）。 */
  function radarSpec(p, F) {
    F = F || RADAR_F;
    const track = (F.track === 'single' || F.track === 'avg') ? F.track : 'all';
    const d = radarDims(p, F.evs, track);
    const evs = d ? F.evs : [];   /* 无分解数据 → 退回该轨全项目口径（分子分母同口径） */
    const g = radarGlobalVec(p, track);
    const vals = d || MOD.map(function (k) { return (g && g[k]) || 0; });
    const mx = radarAxisMax(p, evs, F.scope, track);
    return {
      rows: [{ name: p.name, color: 'hsl(' + p.hue + ',58%,50%)', values: radPick(vals) }],
      indicators: radPick(MOD, modName),
      max: radPick(mx, function (_, k) { return mx[k]; })
    };
  }
  /* 成绩口径 chips（2026-12-19）：总计 / 单次 / 平均 —— 与总榜筛选条、
     全项目排名雷达同一组词（rank.type.*）；切换后五维分与外环（逐维第 10 名）一起按所选轨重算。 */
  function radarTrackHTML(F) {
    F = F || RADAR_F;
    const cur = (F.track === 'single' || F.track === 'avg') ? F.track : 'all';
    const tip = esc(t('radar.track.d'));
    let h = '<div class="radar-track" role="group" aria-label="' + tip + '">';
    [['all', 'rank.type.all'], ['single', 'rank.type.single'], ['avg', 'rank.type.avg']].forEach(function (x) {
      h += '<button type="button" class="chip' + (cur === x[0] ? ' on' : '') +
        '" data-radartrack="' + x[0] + '" title="' + tip + '" aria-pressed="' +
        (cur === x[0] ? 'true' : 'false') + '">' + esc(t(x[1])) + '</button>';
    });
    h += '</div>';
    return h;
  }
  /* 卡头右侧控件组：成绩口径 + 参照范围（两者一起换行 / 一起被筛选取代）。 */
  function radarCtlHTML(p, F) {
    return '<div class="radar-ctl">' + radarTrackHTML(F) + radarScopeHTML(p, F) + '</div>';
  }
  /* 区域 chips：世界 / 本洲 / 本国（洲名与国名用选手自己的） */
  function radarScopeHTML(p, F) {
    F = F || RADAR_F;
    const rk = M.ranksOf(p);
    const btn = function (v, label) {
      return '<button class="chip' + (F.scope === v ? ' on' : '') + '" data-radarscope="' + v + '">' +
        esc(label) + '</button>';
    };
    return '<div class="radar-scope">' +
      btn('world', t('radar.world')) +
      btn('cont', contName(rk.contName)) +
      btn('country', countryName(p.country)) +
      '</div>';
  }
  /* 项目图标栏（2026-12-13 末四版）：雷达**上方 2 行 × 11 个**（46px 图标），
     22 个项目正好铺满两行（11 × 46 + 10 × 6 = 566，卡片内宽 ≥ 700 时一屏可见）。
     行首两枚按钮：「全部项目」（选中若干项时显示「已选 n 项」）与「多选」开关
     —— 默认单选（点一个只选一个，再点同一个取消），打开多选才累加。
     停办项目一并列出、可悬停看名。 */
  function radarEvHTML(F) {
    F = F || RADAR_F;
    const evs = F.evs;
    let h = '<div class="radar-bar">';
    h += '<div class="ev-ctl">';
    h += '<button type="button" class="ev-all' + (evs.length ? '' : ' on') + '" data-radarev="all">' +
      esc(evs.length ? t('radar.picked', { n: evs.length }) : t('radar.allEv')) + '</button>';
    h += '<button type="button" class="ev-multi' + (F.multi ? ' on' : '') + '" data-radarmulti="1"' +
      ' aria-pressed="' + (F.multi ? 'true' : 'false') + '" data-tip="' +
      esc(t('radar.multi.d')) + '" data-tip-pos="bottom">' + esc(t('radar.multi')) + '</button>';
    h += '</div>';
    h += '<div class="radar-ev-grid">';
    (M.events || []).forEach(function (e) {
      const on = evs.indexOf(e.id) >= 0;
      h += '<button class="ev-tab ev-sm' + (on ? ' on' : '') + (e.retired ? ' retired' : '') +
        '" data-radarev="' + e.id + '" data-tip="' + esc(t.isEn() ? e.en : e.zh) + '" data-tip-pos="top"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + Ic.event(e.id) + '</button>';
    });
    h += '</div></div>';
    return h;
  }
  /* 项目预设分组（正阶组 / 盲拧组 / 异型组 / 已停办）：
     复用 calc.js 的 PRESET_GROUPS（与顶部筛选条同一套定义，避免两处口径漂移），
     去掉其中的「全部项目」——它由项目条首颗「全部项目」按钮负责。
     位置：雷达**左侧**竖排（第一版排法）。 */
  function radarPresets() {
    const G = (window.Calc && window.Calc.PRESET_GROUPS) || [];
    return G.filter(function (g) { return g.id !== 'all'; });
  }
  function presetActive(ids, F) {
    F = F || RADAR_F;
    const evs = F.evs;
    if (!ids || !ids.length || evs.length !== ids.length) return false;
    for (let i = 0; i < ids.length; i++) if (evs.indexOf(ids[i]) < 0) return false;
    return true;
  }
  function radarPresetHTML(F) {
    F = F || RADAR_F;
    let h = '<div class="radar-presets">';
    radarPresets().forEach(function (g) {
      const on = presetActive(g.ids, F);
      h += '<button type="button" class="radar-pre' + (on ? ' on' : '') + '" data-radarpre="' + esc(g.id) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(t.isEn() ? g.en : g.zh) + '</button>';
    });
    h += '</div>';
    return h;
  }
  /* 筛选切换的过渡：多边形与顶点必须一起走。
     ⚠ ECharts 的 radar 在 setOption 时**只补间 symbol，line/area 直接跳到终值**，
       所以「直接 setOption 到最终形状」看起来就是「面先变、点随后追」。
       这里改成和入场生长同一套办法：rAF 逐帧把「真实值 + 逐轴满分」一起插值，
       每帧重建整条 option 并关掉 ECharts 自身动画 —— 面、线、点、外环同步变化。
     ★ 2026-12-13 末二版（用户报「1000→0 先很慢、随后突然飞快缩到 0」）：
       插值必须做在**画出来的比例**上，不能直接插值真实分数。
       charts.js 对超满分的轴做了软压缩：
         r = v / 满分；r ≤ 1 → 画到 r；r > 1 → 画到 1 + (cap−1)·min(1, (r−1)/(OVER−1))
       所以超满分区间被压成 ~6 倍斜率。直接线性插值 v（例如 2058 → 0）时，
       前半段 r 还在 1 以上 → 图形几乎不动，直到 v 掉回满分以下才开始真动，
       视觉上就是「先卡住、然后突然一下缩到底」。现在改为：
       起止点各自先把 (v, 满分) 换算成显示比例 d，对 d 做线性插值（视觉匀速），
       每帧再用反函数把 d 还原成 (v, 满分) 交给 charts.js —— 图形严格匀速，
       轴名上的数字也始终等于那条边代表的分数（图形与数字同步）。
       时长 900 → 1200 → **600ms**（末三版：用户要求过渡再快一倍），全程线性、无缓动。 */
  /* ★ 2026-12-18：超分映射统一走 charts.js 的 radarRatio/radarRatioInv 对数刻度。
     以前这里与 charts.js 各存一份线性常量（R_CAP/R_OVER），改一处忘一处就会让
     「过渡动画终点」与「静止图形」对不上而闪跳。现在两处共用同一函数。 */
  function dispRatio(v, mx) { return window.Charts.radarRatio(v, mx); }
  function ratioVal(d, mx) { return window.Charts.radarRatioInv(d, mx); }
  /* 雷达半径：桌面 66%（画布 340 高、更宽；340/2×0.66 ≈ 112）。
     原来 70% 且圆心居中时，顶部轴名离上方项目图标条只有 ~6px 画布边距，
     选手某维超满分后顶点还会继续外扩，视觉上被图标栏压住。
     现在半径略收 + 圆心下移（见 radarCenter），顶部/超满分顶点都留在画布内；
     窄屏画布只有 ~330 宽，46% 才能让左右轴名完整落在画布内。 */
  function radarRadius() { return (window.innerWidth <= 960) ? '46%' : '66%'; }
  /* 首屏雷达圆心下移，给顶部轴名与超满分顶点留出安全区。
     桌面 58%：顶部轴名距画布上沿 ~69px、1.45 倍封顶顶点距上沿 ~35px；
     底部两轴标签距下沿 ~36px，上下都不越界。窄屏卡片额外留了预设条一行，取 54%。 */
  function radarCenter() { return (window.innerWidth <= 960) ? ['50%', '54%'] : ['50%', '58%']; }
  let RADAR_RAF = 0;
  function stopRadarRaf() { if (RADAR_RAF) { cancelAnimationFrame(RADAR_RAF); RADAR_RAF = 0; } }
  function drawRadar(el, sp, vals, mx, merge) {
    const opts = { max: mx, radius: radarRadius(), center: radarCenter(), valueLabels: true, legend: false };
    const o = window.Charts.radar({
      rows: [{ name: sp.rows[0].name, color: sp.rows[0].color, values: vals }],
      indicators: sp.indicators
    }, opts);
    o.backgroundColor = 'transparent';
    o.animation = false; o.animationDuration = 0; o.animationDurationUpdate = 0;
    window.Charts.resolveDeep(o);
    /* ★ 过渡的每一帧必须走**增量合并**（notMerge:false）：
       Charts.render 默认整图替换，每帧都销毁重建雷达组件 → 网格环数、轴名位置
       会随着逐帧变化的满分反复重算，肉眼看到的就是「抖动」。
       合并模式下组件只更新数据与文字，不再重建。 */
    window.Charts.render(el, o, merge ? { notMerge: false } : {});
    /* 记下这一帧真正画出去的值：过渡被打断（连点筛选项）时起点要取这里，
       否则会从「上一次还没走到的终值」跳一下。 */
    el.__ecCur = { v: vals.slice(), m: mx.slice() };
  }
  /* 筛选变化后重画雷达：从当前形状平滑过渡到目标形状，不再走「从 0 生长」2 秒。 */
  function paintRadar(p) {
    const card = document.querySelector('.player-hero-radar');
    if (!card || !p) return;
    const ctl = card.querySelector('.radar-ctl');
    if (ctl) ctl.outerHTML = radarCtlHTML(p, RADAR_F);
    const bar = card.querySelector('.radar-bar');
    if (bar) {
      /* 图标条可能已横滑到中段（46px × 22 一行放不下）：重排后要保住滚动位置，
         否则点一下就弹回最左边，后面的图标再点又得重新滑。 */
      const sl = bar.scrollLeft;
      bar.outerHTML = radarEvHTML();
      const nb = card.querySelector('.radar-bar');
      if (nb) nb.scrollLeft = sl;
    }
    const pre = card.querySelector('.radar-presets');
    if (pre) pre.outerHTML = radarPresetHTML();
    const el = card.querySelector('.ec');
    if (!el || !window.Charts) return;
    const sp = radarSpec(p);
    /* 过渡起点 = 上一帧真正画出去的值（__ecCur）；没有则退回 __ecSpec 里的目标值 */
    const prev = el.__ecCur || null;
    const specPrev = el.__ecSpec && el.__ecSpec.data && el.__ecSpec.data.rows && el.__ecSpec.data.rows[0];
    const specMax = (el.__ecSpec && el.__ecSpec.opts && el.__ecSpec.opts.max) || null;
    /* 记下新 spec：主题切换的 repaint() 靠它重跑 builder，筛选状态不能丢 */
    el.__ecSpec = { type: 'radar', data: { rows: sp.rows, indicators: sp.indicators },
      opts: { max: sp.max, radius: radarRadius(), center: radarCenter(), valueLabels: true, legend: false } };
    stopRadarRaf();
    const toV = sp.rows[0].values.map(Number);
    const toM = sp.max.map(Number);
    const fromV = (prev && prev.v) ? prev.v.map(Number)
      : (specPrev && specPrev.values ? specPrev.values.map(Number) : toV);
    const fromM = ((prev && prev.m) ? prev.m : (Array.isArray(specMax) ? specMax : toM)).map(Number);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const same = toV.every(function (v, i) { return v === fromV[i]; }) &&
      toM.every(function (v, i) { return v === fromM[i]; });
    if (reduce || same) { drawRadar(el, sp, toV, toM); return; }
    /* 插值主轴 = 显示比例（0..cap），图形位移严格匀速。
       ★ 逐轴满分固定用**目标口径**的满分：过渡中不再逐帧改 max。
         满分每一帧都在变，ECharts 就得重算分环数量与轴名锚点，逐帧重算 = 抖动。
         起点值按目标满分反算（ratioVal(dFrom, toM)），视觉位置与切换前完全一致。 */
    const dFrom = fromV.map(function (v, i) { return dispRatio(v, fromM[i]); });
    const dTo = toV.map(function (v, i) { return dispRatio(v, toM[i]); });
    const vFrom = dFrom.map(function (d, i) { return ratioVal(d, toM[i]); });
    const t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    const dur = 600;
    const step = function () {
      if (!el.isConnected) { RADAR_RAF = 0; return; }
      const now = (window.performance && performance.now) ? performance.now() : Date.now();
      const pgs = Math.min(1, (now - t0) / dur);
      const e = pgs;   /* 匀速：进度即插值系数，起收都不加缓动 */
      const vals = dTo.map(function (d, i) {
        const dn = dFrom[i] + (d - dFrom[i]) * e;
        return ratioVal(dn, toM[i]);
      });
      drawRadar(el, sp, vals, toM, true);
      RADAR_RAF = pgs < 1 ? requestAnimationFrame(step) : 0;
    };
    /* 首帧先落在「视觉等价于切换前」的位置，再开始插值 */
    drawRadar(el, sp, vFrom, toM, true);
    RADAR_RAF = requestAnimationFrame(step);
  }
  P.radarPaint = paintRadar;
  /* 离开选手页时把雷达筛选恢复成「全部项目 + 世界 + 总计」（由 app.js 在切换路由时调用） */
  P.radarReset = function () { RADAR_F.evs = []; RADAR_F.scope = 'world'; RADAR_F.multi = false; RADAR_F.track = 'all'; };
  P.radarPick = function (el) {
    const pkCard = el.closest('.pk-radar6');
    if (pkCard) { pkRadarPick(el, pkCard); return; }
    const card = el.closest('.player-hero-radar');
    const pid = card && card.getAttribute('data-pid');
    const p = pid ? M.ranked.filter(function (x) { return x.id === pid; })[0] : null;
    if (!p) return;
    if (el.hasAttribute('data-radartrack')) {
      /* 成绩口径：总计 / 单次 / 平均（切到单次/平均时懒加载逐项目精确档，就绪后自动重渲染） */
      const tr = el.getAttribute('data-radartrack');
      RADAR_F.track = (tr === 'single' || tr === 'avg') ? tr : 'all';
      if (RADAR_F.track !== 'all' && P.util.ensureSixEv) P.util.ensureSixEv(RADAR_F.track);
    } else if (el.hasAttribute('data-radarscope')) {
      RADAR_F.scope = el.getAttribute('data-radarscope');
    } else if (el.hasAttribute('data-radarmulti')) {
      /* 单选 / 多选开关。关掉多选时把叠着的多项收成第一项，
         避免「开关显示单选、图形却还叠着好几个项目」。 */
      RADAR_F.multi = !RADAR_F.multi;
      if (!RADAR_F.multi && RADAR_F.evs.length > 1) RADAR_F.evs = [RADAR_F.evs[0]];
    } else if (el.hasAttribute('data-radarpre')) {
      /* 预设分组：点一下整体选中该组，再点一次取消（回到全部项目）。
         分组天然是多项，不受单选开关约束。 */
      const gid = el.getAttribute('data-radarpre');
      const g = radarPresets().filter(function (x) { return x.id === gid; })[0];
      if (!g) return;
      RADAR_F.evs = presetActive(g.ids) ? [] : g.ids.slice();
    } else {
      const id = el.getAttribute('data-radarev');
      if (id === 'all') {
        RADAR_F.evs = [];
      } else if (RADAR_F.multi) {
        /* 多选：加入 / 移出 */
        const i = RADAR_F.evs.indexOf(id);
        if (i >= 0) RADAR_F.evs.splice(i, 1);
        else RADAR_F.evs.push(id);
      } else {
        /* 单选（默认）：只留这一项；点已选中的同一项 = 取消，回到全部项目 */
        RADAR_F.evs = (RADAR_F.evs.length === 1 && RADAR_F.evs[0] === id) ? [] : [id];
      }
    }
    paintRadar(p);
  };

  /* ══════════════════════════════════════════════════════════════════
     全项目排名雷达（2026-12-13 新增；末版改为 Kinch 计分）
     ──────────────────────────────────────────────────────────────────
     把「选手在每个项目上的水平」画成一张全项目雷达（默认 21 轴，含 4 个已停办
     项目 —— 停办项目可一键关掉，只剩 17 个现役项），并可按
     单次 / 平均 / 总计 与 世界 / 本洲 / 本国 切换。

     ★ 分数 = Kinch 计分（2026-12-13 用户要求，与五维 M5 同一套公式）
           k = 100 × 纪录成绩 / 个人成绩      （0–100，纪录持有者 = 100）
       分子里的「纪录」随区域口径走：
         · 世界 → 该项目的世界纪录（= 榜上最好成绩）
         · 本洲 → 该洲最好成绩（洲纪录 = 榜内同洲最优）
         · 本国 → 该国最好成绩（国家纪录 = 榜内同国最优）
       于是「世界第一 = 100 分」「本国第一 = 100 分」在各自口径下都成立；
       分数是绝对刻度（不按本站榜首归一、不压缩），跨项目、跨选手可直接比。

     ★ 多盲（333mbf / 333mbo）单独一套方向（2026-12-14 修）：
         原始值是 0DDTTTTTMM / 1SSAATTTTT 编码，官方 Kinch 先把它折算成一个数
             adj = 净得分 + 剩余小时比例 = (成 − 错) + (3600 − 秒) / 3600
         再算 k = 100 × adj(个人) ÷ adj(纪录) —— **方向与时间类项目相反**（越大越好）。
         旧实现把多盲也套「纪录 ÷ 个人」：本人弱于纪录时比值 > 1，被 min(100,·) 截到 100，
         于是任何有多盲成绩的人都拿满分（Feliks 11 分 → 100 分）。现在正确值为 18.4。

     ★ 轴序顺时针（2026-12-14 用户要求）：ECharts 的 radar 是逆时针铺 indicator 的，
       所以 indicators / series 数组反序，再用 startAngle = 90 + 360/n 把「三阶」推回
       12 点 —— 从三阶起「二阶、四阶、五阶…」顺时针读；右侧名次表仍是自然顺序。

     ★ 三档口径的选轨规则：完全照抄 etl/score/m5_facts.js 的 Kinch 官方规则，
       保证这张图与五维 M5 处处一致。
         · 多盲 / 四盲 / 五盲：只有单次榜 → 单次
         · 三盲 / 最少步：单次与平均取 k 较大者
         · 其余项目：平均（平均缺项时退回单次）
       「单次」「平均」两档则强制只读对应轨道 —— 多盲没有平均成绩，该轴 0。

     ★ 数据来源：CFG.eventBoards（每项目世界排名榜，前 5000）。榜项里除了名次
       （r 单次 / ra 平均）还带原始成绩（b 单次 / a 平均），Kinch 的分子与分母
       都从这里取，不必另发一张成绩表。榜外（世界 5000 名以外）或没参赛 →
       该轴 0 分，tooltip 显示「—」。
     ══════════════════════════════════════════════════════════════════ */
  /* group：项目分组（all / speed 正阶 / blind 盲拧 / other 异型），复用 calc.js 的
     PRESET_GROUPS；「已停办」仍由独立的 retired 开关控制，不并入分组。 */
  const RR_F = { track: 'all', scope: 'world', retired: false, group: 'all' };
  const RR_MAX = 100;
  /* Kinch 官方选轨（与 etl/score/m5_facts.js 的 STRICT_SINGLE / STRICT_BEST 同步） */
  const RR_SINGLE_ONLY = { '333mbf': 1, '333mbo': 1, '444bf': 1, '555bf': 1 };
  const RR_BEST_OF = { '333bf': 1, '333fm': 1 };
  let RR_RAF = 0;
  /* 21 个轴的英文短名：全名（"3x3x3 Multi-Blind"）放不下，统一用圈内惯用缩写 */
  const EV_SHORT_EN = {
    '333': '3x3', '222': '2x2', '444': '4x4', '555': '5x5', '666': '6x6', '777': '7x7',
    '333oh': 'OH', '333bf': '3BLD', '444bf': '4BLD', '555bf': '5BLD', '333mbf': 'MBLD',
    '333fm': 'FMC', clock: 'Clock', minx: 'Mega', pyram: 'Pyra', skewb: 'Skewb', sq1: 'SQ1',
    '333ft': 'Feet', magic: 'Magic', mmagic: 'M.Magic', '333mbo': 'MBLD old'
  };
  function rrAxisName(e) {
    return t.isEn() ? (EV_SHORT_EN[e.id] || e.en || e.id) : (e.zh || e.id);
  }
  /* 全项目雷达的项目分组：复用 calc.js 的 PRESET_GROUPS（与筛选条、五维雷达同一套
     定义），只取三个现役组 —— 「全部」由本组第一颗按钮承担，「已停办」由旁边的
     retired 开关单独控制（分组里选 speed/blind/other 时它天然不起作用）。 */
  function rrGroups() {
    const G = (window.Calc && window.Calc.PRESET_GROUPS) || [];
    return G.filter(function (g) { return g.id !== 'all' && g.id !== 'retired'; });
  }
  function rrGroupIds(F) {
    F = F || RR_F;
    if (F.group === 'all') return null;
    const G = (window.Calc && window.Calc.PRESET_GROUPS) || [];
    const g = G.filter(function (x) { return x.id === F.group; })[0];
    return g ? g.ids : null;
  }
  /* 选手国家：eventBoards 里只有 id，需要一张 id → ISO2 的表（ranked 变了就重建） */
  let RR_CTRY = null;
  function rrCountryOf(id) {
    if (!RR_CTRY || RR_CTRY.n !== M.ranked.length) {
      const m = Object.create(null);
      for (let i = 0; i < M.ranked.length; i++) m[M.ranked[i].id] = M.ranked[i].country;
      RR_CTRY = { n: M.ranked.length, m: m };
    }
    return RR_CTRY.m[id] || '';
  }
  /* 榜上一条记录 → 指定轨的世界名次（0 = 无） */
  function rrRankVal(ent, track) {
    if (!ent) return 0;
    const s = ent.r > 0 ? ent.r : 0, a = ent.ra > 0 ? ent.ra : 0;
    if (track === 'single') return s;
    if (track === 'avg') return a;
    return (s && a) ? Math.min(s, a) : (s || a);
  }
  /* 榜上一条记录 → 指定轨的原始成绩（0 = 无；多盲是编码值） */
  function rrRawVal(ent, tr) {
    if (!ent) return 0;
    const v = tr === 'single' ? ent.b : tr === 'avg' ? ent.a : 0;
    return v > 0 ? v : 0;
  }
  /* 选手在某项目上的原始成绩：**先看全量成绩分片**，再退回榜单。
     榜单只有世界前 5000 名，榜外选手在上面取不到成绩 → 那根轴会被记 0，
     而「世界第 6000 名」和「从没参加过」本该是两回事。分片到位后榜外也有分。 */
  function rrRawOf(p, eid, tr) {
    const PB = window.__WCA_PB;
    const pb = PB && PB.raw ? PB.raw(p.id, eid) : null;
    if (pb) return (tr === 'single' ? pb[0] : pb[1]) || 0;
    return rrRawVal((boardIdx(eid) || {})[p.id], tr);
  }
  /* 该项目有没有平均成绩（多盲 333mbf / 旧多盲 333mbo 只有单次榜；
     四盲 / 五盲在 WCA ranks_average 里是有平均的，别顺手一起删） */
  const RR_HAS_AVG = Object.create(null);
  function rrHasAvg(eid) {
    if (eid in RR_HAS_AVG) return RR_HAS_AVG[eid];
    const arr = (M.eventBoards && M.eventBoards[eid]) || [];
    let ok = false;
    for (let i = 0; i < arr.length; i++) if (arr[i].a > 0) { ok = true; break; }
    RR_HAS_AVG[eid] = ok;
    return ok;
  }
  const RR_MBLD = { '333mbf': 1, '333mbo': 1 };
  /* 多盲原始值 → 官方 Kinch 的「折算值」：
         adj = 净得分 + 剩余小时比例 = (成 − 错) + (3600 − 秒) / 3600
     净得分优先、时间次之（多盲规则 H1a1），越大越强。这是 wca.cuber.pro / cubingapp
     一致的算法，不是自创。
     ★ 2026-12-14 修的坑：旧实现把多盲换算成 pts×1e5 − 秒 这种「越大越好」的正数，
       再套 100 × 纪录 ÷ 本人 —— 分子分母方向反了。只要本人成绩弱于纪录，比值就 >1，
       于是被 `min(100, ·)` 一口气截到 100：Feliks 的多盲（11 分）因此显示 100 分。
       现在多盲单独按「个人 ÷ 纪录」，其他项目仍是「纪录 ÷ 个人」（越小越好 → 取负，
       比值方向自洽）。两类的共同点是 rrQ 都返回**越大越好**的量，取纪录时统一用 max。*/
  function rrMbldAdj(v) {
    if (!(v > 0)) return null;
    let pts, t;
    if (v < 1e9) {                    /* 新制 0DDTTTTTMM：DD = 99 − (成 − 错) */
      const s = String(v).padStart(9, '0');
      pts = 99 - parseInt(s.slice(0, 2), 10);
      t = parseInt(s.slice(2, 7), 10);
    } else {                          /* 旧制 1SSAATTTTT */
      const s = String(v).padStart(10, '0');
      const solved = parseInt(s.slice(1, 3), 10), att = parseInt(s.slice(3, 5), 10);
      pts = 2 * solved - att;
      t = parseInt(s.slice(5, 10), 10);
    }
    return pts + (3600 - t) / 3600;
  }
  /* 原始成绩 → 「越大越好」的可比值：普通项目取负时间（−4.05 秒），多盲取折算值。
     两类都满足「越强 → 值越大」，所以「取该口径下的纪录」永远是一句 max。 */
  function rrQ(eid, raw) {
    const v = Number(raw) || 0;
    if (!(v > 0)) return null;
    if (RR_MBLD[eid]) return rrMbldAdj(v);
    return -v;
  }
  /* Kinch：普通项目 k = 100 × 纪录 ÷ 个人（越小越好，故比值 <1）；
             多盲   k = 100 × 个人 ÷ 纪录（越大越好，故比值 <1）。
     两者都落在 0–100，纪录持有者 = 100。 */
  function rrKinch(eid, recQ, myQ) {
    if (recQ == null || myQ == null) return 0;
    /* 普通项目的 q 是负数（−时间），多盲是正数：符号必须一致才谈比值 */
    if (!recQ || !myQ || (recQ > 0) !== (myQ > 0)) return 0;
    const v = RR_MBLD[eid] ? 100 * myQ / recQ : 100 * recQ / myQ;
    return v > 0 ? (v > 100 ? 100 : v) : 0;
  }
  /* 该口径下的「纪录」可比值（世界纪录 / 洲纪录 / 国家纪录）：
     遍历榜内符合区域条件的项取最优 —— 榜按单次名次排序，平均榜的最优项不一定
     排在第 1 位（ra 与 r 不同步），所以不能只读 arr[0]。 */
  const RR_RECQ = Object.create(null);
  function rrRecQ(eid, tr, scope, p) {
    const key = eid + '|' + tr + '|' + scope + '|' +
      (scope === 'country' ? p.country : '') + '|' + M.ranked.length;
    if (key in RR_RECQ) return RR_RECQ[key];
    const arr = (M.eventBoards && M.eventBoards[eid]) || [];
    const cont = M.continentOf[p.country] || '';
    let best = null;
    for (let i = 0; i < arr.length; i++) {
      const e2 = arr[i];
      if (scope !== 'world') {
        const c2 = rrCountryOf(e2.id);
        if (!c2) continue;
        if (scope === 'country' ? c2 !== p.country : (M.continentOf[c2] !== cont)) continue;
      }
      const q = rrQ(eid, rrRawVal(e2, tr));
      if (q == null) continue;
      if (best === null || q > best) best = q;
    }
    RR_RECQ[key] = best;
    return best;
  }
  /* 某项目在某档口径下的 {Kinch 分, 原始成绩, 实际用的轨道} */
  function rrEventK(eid, p, track, F) {
    F = F || RR_F;
    const pick = function (tr) {
      const raw = rrRawOf(p, eid, tr);
      if (!(raw > 0)) return { k: 0, raw: 0, tr: tr };
      return { k: rrKinch(eid, rrRecQ(eid, tr, F.scope, p), rrQ(eid, raw)), raw: raw, tr: tr };
    };
    if (track === 'single' || track === 'avg') return pick(track);
    if (RR_SINGLE_ONLY[eid]) return pick('single');
    /* 合计档：三盲 / 最少步取两轨里 k 更大的（同一个 100 分刻度，可直接比） */
    const a = pick('avg'), s = pick('single');
    if (RR_BEST_OF[eid]) return (s.k > a.k ? s : a);
    return a.raw > 0 ? a : s;
  }
  /* 把世界名次换成洲 / 国名次：榜内同洲（同国）里名次更好的人数 + 1 */
  function rrScopedRank(p, ev, rank, track, scope) {
    if (!(rank > 0) || scope === 'world') return rank;
    const arr = (M.eventBoards && M.eventBoards[ev]) || [];
    const nation = scope === 'nation' || scope === 'country';
    const cont = M.continentOf[p.country] || '';
    let better = 0;
    for (let i = 0; i < arr.length; i++) {
      const e2 = arr[i];
      if (e2.id === p.id) continue;
      const c2 = rrCountryOf(e2.id);
      if (!c2) continue;
      if (nation ? c2 !== p.country : (M.continentOf[c2] !== cont)) continue;
      const v = rrRankVal(e2, track);
      if (v > 0 && v < rank) better++;
    }
    return better + 1;
  }
  /* 当前筛选下每个项目的 {名次, Kinch 分} + 轴名 */
  function rrData(p, F) {
    F = F || RR_F;
    const cont = M.continentOf[p.country] || '';
    const evs = M.events || [];
    const gids = rrGroupIds(F);
    const pts = [], vals = [], names = [];
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i];
      /* 项目分组：只画所选组的项目（右侧名次表与 tooltip 同步） */
      if (gids && gids.indexOf(e.id) < 0) continue;
      /* FTO 是 app.js 注入的「展示用」项目（WCA 导出里没有它的数据），
         画进来会是一根恒为 0 的轴，只会误导 —— 跳过。
         停办项目（脚拧 / 八板 / 十二板 / 旧多盲）按 RR_F.retired 决定去留。 */
      if (e.id === 'fto') continue;
      /* 「平均」口径下，多盲（含旧多盲）本来就没有平均成绩，
         再画就是一根恒为 0 的空轴 —— 自动去掉。 */
      if (F.track === 'avg' && !rrHasAvg(e.id)) continue;
      if (e.retired && !F.retired) continue;
      const ent = (boardIdx(e.id) || {})[p.id];
      const r = rrEventK(e.id, p, F.track, F);
      /* 名次只用于列表 / tooltip 展示：平均轨缺 ra（旧数据包）时退回「单次优先」的 r，
         免得有成绩却显示「—」。分数本身不依赖名次。 */
      const wrank = r.raw > 0 ? (rrRankVal(ent, r.tr) || rrRankVal(ent, 'all')) : 0;
      const rank = wrank > 0 ? rrScopedRank(p, e.id, wrank, r.tr, F.scope) : 0;
      const nm = rrAxisName(e);
      /* rt = 名次文字：榜外（有成绩但世界 5000 名以外）显示「5000+」而不是「—」，
         免得看着像「没成绩」；只有真的没参加过才是「—」。 */
      pts.push({ n: nm, r: rank, s: r.k, rt: rank > 0 ? '#' + U.num(rank) : (r.k > 0 ? '5000+' : '—') });
      names.push(nm);
      vals.push(r.k);
    }
    /* ★ 轴序顺时针（2026-12-14 用户要求）：ECharts 的 radar 是**逆时针**铺开
       indicator 的（实测 index 0 在 12 点、index 1 在左上），所以喂给它的数组要
       反过来；再用 startAngle 把「三阶」推回 12 点，于是从三阶起「二阶、四阶、五阶…」
       顺时针一路读下去（见 rrStartAngle）。
       · vals / indicators → 反序，与雷达一致；
       · pts 保持自然顺序 —— 右侧名次表和 tooltip 是列表，从上往下读才是原顺序。 */
    const n = vals.length;
    return {
      pts: pts,
      vals: vals.slice().reverse(),
      indicators: names.slice().reverse(),
      n: n, cont: cont
    };
  }
  /* 反序后 index n−1 是「三阶」，它要落在 12 点（90°）：
     startAngle + (n−1) × 360/n = 90  →  startAngle = 90 + 360/n */
  function rrStartAngle(n) { return 90 + 360 / Math.max(1, n); }
  function rrRadius() { return (window.innerWidth <= 960) ? '62%' : '82%'; }
  function rrHeight() { return (window.innerWidth <= 960) ? 400 : 500; }
  function rrChipsHTML(p, F) {
    F = F || RR_F;
    const cont = contName(M.continentOf[p.country] || '');
    const bT = function (v, label) {
      return '<button class="chip' + (F.track === v ? ' on' : '') + '" data-rrtrack="' + v + '">' + esc(label) + '</button>';
    };
    const bS = function (v, label) {
      return '<button class="chip' + (F.scope === v ? ' on' : '') + '" data-rrscope="' + v + '">' + esc(label) + '</button>';
    };
    /* 停办项目（脚拧 / 八板 / 十二板 / 旧多盲）默认计入 = 21 轴；关掉只剩 17 个现役项 */
    const bR = '<button class="chip' + (F.retired ? ' on' : '') + '" data-rrretired="1"' +
      ' aria-pressed="' + (F.retired ? 'true' : 'false') + '" data-tip="' +
      esc(t('rr.retired.d')) + '" data-tip-pos="bottom">' +
      esc(F.retired ? t('rr.retiredOn') : t('rr.retiredOff')) + '</button>';
    /* 项目分组：全部 / 正阶组 / 盲拧组 / 异型组（复用 calc.js 的 PRESET_GROUPS 名） */
    const G = (window.Calc && window.Calc.PRESET_GROUPS) || [];
    const allG = G.filter(function (g) { return g.id === 'all'; })[0] || { zh: '全部项目', en: 'All events' };
    const bG = function (id, label) {
      return '<button class="chip' + (F.group === id ? ' on' : '') + '" data-rrgroup="' + id + '">' +
        esc(label) + '</button>';
    };
    let gh = '<div class="rr-seg">' + bG('all', t.isEn() ? allG.en : allG.zh);
    rrGroups().forEach(function (g) { gh += bG(g.id, t.isEn() ? g.en : g.zh); });
    gh += '</div>';
    return '<div class="rr-ctl">' +
      '<div class="rr-seg">' + bT('all', t('rank.type.all')) + bT('single', t('rank.type.single')) + bT('avg', t('rank.type.avg')) + '</div>' +
      '<div class="rr-seg">' + bS('world', t('radar.world')) + bS('continent', cont) + bS('country', countryName(p.country)) + '</div>' +
      gh +
      '<div class="rr-seg">' + bR + '</div>' +
      '</div>';
  }
  function rrOption(p, d, vals) {
    const o = window.Charts.radar({
      rows: [{ name: p.name, color: 'hsl(' + p.hue + ',58%,50%)', values: vals }],
      indicators: d.indicators
    }, {
      max: RR_MAX, radius: rrRadius(), shape: 'circle', splitNumber: 4, legend: false,
      /* 轴序顺时针：indicators 已反序，startAngle 让「三阶」正好落在 12 点 */
      startAngle: rrStartAngle(d.n),
      /* 轴名 + 分数会糊成一片：关掉轴上的数值，名次与 Kinch 分走两列 tooltip */
      valueLabels: false, tipLines: d.pts
    });
    o.backgroundColor = 'transparent';
    o.animation = false; o.animationDuration = 0; o.animationDurationUpdate = 0;
    if (o.radar && o.radar.axisName) o.radar.axisName.fontSize = 10.5;
    o.series[0].symbolSize = 4;
    return o;
  }
  /* 首屏静态渲染（ecBox 交给 Charts.mount）：与切换后的图形同一套口径。
     桌面把项目名次表放在雷达右侧 —— 雷达只画形状，具体第几名、Kinch 几分要靠这张表读，
     否则整宽卡片里只有一个偏小的圆、两侧全是空白。窄屏隐藏表格（一行放不下）。 */
  function rrListHTML(d) {
    let h = '<div class="rr-list"><div class="rr-row rr-lh"><span class="rr-nm">' + esc(t('pod.event')) +
      '</span><b>' + esc(t('pod.place')) + '</b><i>' + esc(t('rr.score')) + '</i></div>';
    d.pts.forEach(function (x) {
      const has = x.s > 0;   /* 有成绩就有分；名次可能缺（旧数据包无 ra） */
      h += '<div class="rr-row' + (has ? '' : ' zero') + '">' +
        '<span class="rr-nm">' + esc(x.n) + '</span>' +
        '<b>' + esc(x.rt || (x.r > 0 ? '#' + U.num(x.r) : '—')) + '</b>' +
        '<i>' + (has ? (x.s >= 10 ? Math.round(x.s) : x.s.toFixed(1)) : '') + '</i></div>';
    });
    return h + '</div>';
  }
  /* 全项目雷达第一次画时就把逐人成绩分片取回来：榜外选手的轴要等它到位才有分 */
  function rrEnsurePB() {
    if (window.__WCA_PB || !window.GOAT || !window.GOAT.loadPB) return;
    try { window.GOAT.loadPB(); } catch (e) { }
  }
  function rrCanvasHTML(p) {
    rrEnsurePB();
    const d = rrData(p);
    const allZero = d.vals.every(function (v) { return !(v > 0); });
    return '<div class="rr-wrap"><div class="rr-chart">' + ecBox('radar',
      { rows: [{ name: p.name, color: 'hsl(' + p.hue + ',58%,50%)', values: d.vals }], indicators: d.indicators },
      { max: RR_MAX, radius: rrRadius(), shape: 'circle', splitNumber: 4, legend: false, valueLabels: false, tipLines: d.pts, startAngle: rrStartAngle(d.n) },
      rrHeight()) + '</div>' + rrListHTML(d) + '</div>' +
      (allZero ? '<p class="tiny muted rr-hint">' + esc(t('player.evRadar.empty')) + '</p>' : '');
  }
  /* 切换单次 / 平均 / 总计、世界 / 洲 / 国、含不含停办：600ms 匀速补间
     （与五维雷达同一节奏）。满分恒为 100、值恒 ≤ 满分，所以直接线性插值
     就是视觉匀速，不需要五维那套「显示比例」换算。 */
  function rrPaint(p, anim) {
    const card = document.querySelector('.rank-radar');
    if (!card || !p || !window.Charts) return;
    rrEnsurePB();
    const ctl = card.querySelector('.rr-ctl');
    if (ctl) ctl.outerHTML = rrChipsHTML(p);
    const el = card.querySelector('.ec');
    if (!el) return;
    const d = rrData(p);
    const list = card.querySelector('.rr-list');
    if (list) list.outerHTML = rrListHTML(d);
    /* 全轴为 0（榜外 / 未参赛）时补一句说明：否则用户看到的只是一个空网格，像是图坏了 */
    const hint = card.querySelector('.rr-hint');
    const allZero = d.vals.every(function (v) { return !(v > 0); });
    if (allZero) {
      if (!hint) {
        const wrap = card.querySelector('.rr-wrap');
        if (wrap) wrap.insertAdjacentHTML('afterend', '<p class="tiny muted rr-hint">' + esc(t('player.evRadar.empty')) + '</p>');
      }
    } else if (hint) hint.remove();
    const toV = d.vals.slice();
    el.__ecSpec = {
      type: 'radar',
      data: { rows: [{ name: p.name, color: 'hsl(' + p.hue + ',58%,50%)', values: toV }], indicators: d.indicators },
      opts: { max: RR_MAX, radius: rrRadius(), shape: 'circle', splitNumber: 4, legend: false, valueLabels: false, tipLines: d.pts, startAngle: rrStartAngle(d.n) }
    };
    const fromV = (el.__rrCur || toV).slice();
    if (RR_RAF) { cancelAnimationFrame(RR_RAF); RR_RAF = 0; }
    const draw = function (vals, merge) {
      const o = rrOption(p, d, vals);
      window.Charts.resolveDeep(o);
      window.Charts.render(el, o, merge ? { notMerge: false } : {});
      el.__rrCur = vals.slice();
    };
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const same = toV.every(function (v, i) { return v === fromV[i]; });
    /* 轴数变了（21 ↔ 17，切「含停办项目」）不能补间：直接重画，否则数组长度对不上 */
    if (!anim || reduce || same || fromV.length !== toV.length) { draw(toV, false); return; }
    const t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    const dur = 600;
    const step = function () {
      if (!el.isConnected) { RR_RAF = 0; return; }
      const now = (window.performance && performance.now) ? performance.now() : Date.now();
      const pgs = Math.min(1, (now - t0) / dur);
      draw(toV.map(function (v, i) { return fromV[i] + (v - fromV[i]) * pgs; }), true);
      RR_RAF = pgs < 1 ? requestAnimationFrame(step) : 0;
    };
    RR_RAF = requestAnimationFrame(step);
  }
  P.rankRadarPaint = rrPaint;
  /* 逐人成绩分片到位后（boot.js 调）重画当前选手的全项目雷达：
     之前榜外的那几根轴是 0，现在有成绩了。不播补间，位置直接替换。 */
  P.rankRadarRepaint = function () {
    const card = document.querySelector('.rank-radar');
    if (card) {
      const pid = card.getAttribute('data-pid');
      const p = pid ? M.ranked.filter(function (x) { return x.id === pid; })[0] : null;
      if (p) rrPaint(p, false);
    }
    /* PK 页的多人全项目雷达：PB 分片到位后同样要重画（榜外选手的轴从 0 变有分） */
    const pk = document.querySelector('.pk-rank-radar');
    if (pk) pkRRPaint(pk, pkPlayers(pk), false);
  };
  P.rankRadarPick = function (el) {
    const pkCard = el.closest('.pk-rank-radar');
    if (pkCard) { pkRRPick(el, pkCard); return; }
    const card = el.closest('.rank-radar');
    const pid = card && card.getAttribute('data-pid');
    const p = pid ? M.ranked.filter(function (x) { return x.id === pid; })[0] : null;
    if (!p) return;
    if (el.hasAttribute('data-rrtrack')) RR_F.track = el.getAttribute('data-rrtrack');
    else if (el.hasAttribute('data-rrscope')) RR_F.scope = el.getAttribute('data-rrscope');
    else if (el.hasAttribute('data-rrgroup')) RR_F.group = el.getAttribute('data-rrgroup');
    else if (el.hasAttribute('data-rrretired')) RR_F.retired = !RR_F.retired;
    rrPaint(p, true);
  };
  /* 离开选手页时把全项目雷达的筛选也复位（默认：总计 / 世界 / 全部项目 / 仅现役） */
  P.rankRadarReset = function () {
    RR_F.track = 'all'; RR_F.scope = 'world'; RR_F.retired = false; RR_F.group = 'all';
  };
  /* 领奖台按赛级的**真实**计数：ETL 会把明细截断到前 10 条（按 R 排序），
     洲锦 / 国家赛的领奖台几乎进不了前 10，前端再数一遍必然全是 0。
     所以这里优先读 ETL 在截断前算好的 podTier / podGold；旧数据没有这两个字段时，
     才退回逐条统计（至少不会比现在更差）。 */
  function podTierCount(p, tier) {
    if (p && p.podTier && p.podTier[tier] != null) return p.podTier[tier] || 0;
    let n = 0;
    ((p && p.podiums) || []).forEach(function (r) { if (r.tier === tier) n++; });
    return n;
  }
  function podGoldCount(p, tier) {
    if (p && p.podGold && p.podGold[tier] != null) return p.podGold[tier] || 0;
    let n = 0;
    ((p && p.podiums) || []).forEach(function (r) { if (r.tier === tier && r.place === 1) n++; });
    return n;
  }

  /* ---------- LaTeX 公式工具 ---------- */
  function tex(s, display) {
    return display ? '\\[\\displaystyle ' + s + '\\]' : '\\(' + s + '\\)';
  }
  function notation(sym) { return '\\(' + sym + '\\)'; }

  /* ---------- 按项目的五维分（选手页「各项目贡献」用）----------
     口径与总榜一致：s_d[ev] 由 ETL 的 sixdim_by_event.tsv 下发，
     Σ_ev s_d[ev] ≡ 全站维度分，故「各项目五维小计」之和 = 该选手总分。
     旧的 evRows（单项分 = 100 × 世界名次^-γ）属已停用的 esum 口径，已删除。 */
  /* 项目配色统一走 P.util.evColorOf（与总榜同一套调色板），本文件不再自带一份 ——
     之前这里另有一套 12 色，同一个项目在选手页和总榜会显示成两种颜色。 */
  function evRows(p) {
    const se = (p && p.sixEv) || null;
    if (!se) return [];
    const out = [];
    for (const eid in se) {
      const a = se[eid];
      const ev = (M.EV && M.EV[eid]) || {};
      const t = a[6] || 0;
      if (!(t > 0)) continue;
      out.push({ eid: eid, name: evName(ev), t: t, s: a });
    }
    out.sort(function (a, b) { return b.t - a.t; });
    return out;
  }

  const ANCHOR = {
    we: 'eventweight', S: 'era', T: 'm1', K: 'm1', G: 'm1', A: 'm1', O: 'm1', z: 'era',
    V: 'rankvalue', C: 'podium', CSI: 'podium', Tpod: 'm1', m: 'podium'
  };
  const SYM = {
    we: 'w_{e}', S: 'S_{e}(t)', T: 'T_{\\tau}', K: 'K_{e}', G: 'G_{g}', A: 'A', O: 'O', z: 'z',
    V: 'V(r)', C: 'C_{c}', CSI: 'F^{\\mathrm{CSI}}', Tpod: 'T^{\\mathrm{pod}}', m: 'm'
  };
  const DESC = {
    we: ['项目权重：规模因子 × 深度因子 × 状态系数', 'Event weight: scale × depth × status'],
    S: ['时代折减：当年参赛规模相对参考年的比值', 'Era discount: field size relative to the reference year'],
    T: ['单次 / 平均权重比', 'Single vs average weight ratio'],
    K: ['纪录线数补偿（单线项目）', 'Record-line compensation (single-line events)'],
    G: ['层级系数：WR / CR / NR', 'Tier coefficient: WR / CR / NR'],
    A: ['破纪录幅度', 'Improvement margin'],
    O: ['场合加成（大赛破纪录）', 'Occasion bonus (records at championships)'],
    z: ['领先度：相对同时代精英的 z 分数', 'Dominance: z-score against contemporaneous elites'],
    V: ['名次价值函数', 'Place-value function'],
    C: ['赛级加成（世锦 / 洲锦 / 国锦 / 公开）', 'Championship-tier bonus'],
    CSI: ['赛事强度（参赛名单实力）', 'Field strength'],
    Tpod: ['领奖台的赛制可靠性修正', 'Format reliability adjustment for podiums'],
    m: ['夺冠幅度（领先亚军的比例）', 'Winning margin over the runner-up']
  };
  function factorChip(key, val) {
    const a = ANCHOR[key] || 'm1';
    const d = DESC[key] || ['', ''];
    return '<a class="fchip" href="#/model#' + a + '" title="' + esc(t.isEn() ? d[1] : d[0]) + '">' +
      '<span class="fchip-s">' + notation(SYM[key] || key) + '</span>' +
      '<span class="fchip-v">' + U.fmt(val, 2) + '</span></a>';
  }

  /* ================= 选手主页 ================= */
  P.player = function (id) {
    const p = M.ranked.filter(function (x) { return x.id === id; })[0];
    if (!p) return '<div class="empty">' + esc(t('ui.noresult')) + '</div>';
    /* 换到另一位选手时，雷达的项目 / 区域筛选回到「全部项目 + 世界」：
       用户要求「退出个人页面后筛选恢复全部」，pid 变化是最直接的判据
       （离开页面由 app.js 调 P.radarReset）。 */
    if (RADAR_F.pid !== p.id) { RADAR_F.evs = []; RADAR_F.scope = 'world'; }
    RADAR_F.pid = p.id;
    M.ensureDetail(p);
    const sc = scoreOf(p);
    const cs = contribs(p, 'career');
    const tot = cs.reduce(function (a, c) { return a + c.v; }, 0) || 1;
    const rk = M.ranksOf(p);
    const st = M.stats(p);
    /* 五维雷达上移到首屏右侧：提前取数，避免到页面末尾才构造 */
    const cmp = P.playerCompare ? P.playerCompare(p) : null;
    /* 雷达的「按项目筛选」依赖逐项目五维分片（data_sixev.js）：
       进入选手页就主动取一次，否则要等 boot 的空闲预取（约 2.2s）才可用。 */
    if (window.GOAT && window.GOAT.loadSixEv) { try { window.GOAT.loadSixEv(); } catch (e) { } }

    let h = '<div class="page-head reveal"><a class="tiny" href="#/rank">‹ ' + esc(t('player.back')) + '</a></div>';
    /* 精简档案（排名 2500 名之后）：不含纪录 / 领奖台明细，引导到 WCA 官网 */
    if (p.slim) {
      h += '<div class="warnbox reveal" style="margin-bottom:12px">' +
        esc(tt('该选手为本站点收录的精简档案：包含评分、世界排名与参赛概况，但不含逐条纪录与领奖台明细。完整成绩请查看 WCA 官方主页。',
          'This player is stored as a compact profile: scores, world rankings and participation summary are included, but per-record and podium details are not. See their WCA profile for the full results.')) +
        ' <a href="https://www.worldcubeassociation.org/persons/' + esc(p.wcaId) + '" target="_blank" rel="noopener">WCA ↗</a></div>';
    }

    /* 信息栏（无头像；国旗 / WCA ID / 性别放大并加外框）
       姓名与右侧综合能力分放在同一行并按基线对齐（align-items:baseline），
       避免大号分数因为行高不同而比姓名高出一截。 */
    h += '<div class="player-hero">';
    h += '<div class="card pcard reveal player-hero-info">';
    /* 与右侧雷达卡同构的标题行，保证两卡顶部严格对齐 */
    h += '<div class="card-head"><h2>' + esc(tt('选手档案', 'Player profile')) + '</h2>' +
      '<span class="tiny muted">' + esc(t('rank.tab.overall')) + ' #' + (rk.world || '—') + '</span></div>';
    h += '<div class="pcard-main">';
    /* 信息栏布局（2026-10-27 重排）：
       左列 = 姓名 → 国籍 / WCA ID / 性别 → 标签行（主项目 / 生涯 / 场次 / 项目数）；
       右列 = 综合能力分。
       旧版把「姓名 + 分数」放在同一行按基线对齐，34px 的姓名被 52px 的分数撑出
       一大段空白，国籍行看着像是隔了一行 —— 现在姓名独占左列顶部，
       身份胶囊紧跟其后（margin 6px），整块与右侧分数平行排布。 */
    h += '<div class="pcard-topline">';
    h += '<div class="pcard-idcol">';
    /* 姓名双链接（2026-12-13 按用户要求拆分）：
       · 姓名 → 粗饼（cubing.com）成绩页，路径 /results/person/<wcaId>，与 WCA 同一套 ID；
       · 姓名右侧的徽标 → WCA 官网选手页，用 WCA 官方 logo SVG（原来是「WCA」文字块）。
       旧实现把姓名指向 WCA、并在名字后面挂一个「外链箭头」，箭头不好辨识也不像图标。 */
    h += '<h1 class="pcard-h1">' +
      '<a class="pcard-name-link" href="https://cubing.com/results/person/' + esc(p.wcaId) + '"' +
      ' target="_blank" rel="noopener" title="' + esc(t('player.cubing')) + '">' + esc(p.nameZh || p.name) + '</a>' +
      '<a class="wca-badge" href="https://www.worldcubeassociation.org/persons/' + esc(p.wcaId) + '"' +
      ' target="_blank" rel="noopener" title="' + esc(t('player.wca')) + '"' +
      ' aria-label="' + esc(t('player.wca')) + '">' +
      '<img src="vendor/wca-logo.svg" alt="WCA" width="22" height="22" draggable="false"></a>' +
      '</h1>';
    h += '<div class="pid-box">' +
      '<span class="pid-cell pid-flag">' + flag(p.country, 'f-lg') + '<span class="pid-txt">' + esc(countryName(p.country)) + '</span></span>' +
      /* WCA ID 胶囊：点一下即复制，悬停时底色做渐变填充（见 css .pid-copy） */
      '<button type="button" class="pid-cell pid-copy mono" data-copy="' + esc(p.wcaId) + '"' +
      ' data-tip="' + esc(t('player.copyId')) + '" aria-label="' + esc(t('player.copyId')) + '">' + esc(p.wcaId) + '</button>' +
      '<span class="pid-cell">' + (genderOf(p.gender) === 'F' ? t('f.gender.f') : t('f.gender.m')) + '</span>' +
      '</div>';
    h += '</div>';
    h += '<div class="pcard-score">';
    h += '<div class="sc-wrap"><div class="sc-label">' + esc(t('rank.tab.overall')) + '</div>' +
      '<div class="sc-value grad">' + U.fmt(sc.overall, 2) + '</div></div>';
    h += '</div>';
    h += '</div>';
    h += '<div class="p-tags">';
    h += '<span class="tip tag-tip" tabindex="0" aria-label="' + esc(t('player.mainEventTip')) + '">' +
      '<span class="tag acc">' + esc(t('player.mainEvent')) + ' ' + esc(evName(M.EV[p.mainEvent])) + '</span>' +
      '<span class="tip-body">' + esc(t('player.mainEventTip')) + '</span></span>';
    h += '<span class="tag" title="' + esc(tt('首次参赛到最近参赛的年份区间', 'Years from your first to your latest competition')) + '">' + esc(t('player.career')) + ' ' + p.start + '–' + p.end + '</span>';
    h += '<span class="tag" title="' + esc(tt('你参加过的 WCA 比赛总场次', 'Total WCA competitions you have entered')) + '">' + esc(t('player.comps')) + ' ' + p.comps + '</span>';
    h += '<span class="tag" title="' + esc(tt('你参加过的 WCA 项目数量', 'Number of distinct WCA events you have entered')) + '">' + esc(t('player.events')) + ' ' + p.events.length + '</span>';
    h += '</div>';
    /* 次级分数：两个最能说明「状态」的维度分（M4 统治力 / M5 当前水平）。
       旧模型的「生涯 / 巅峰 / 均衡」三档已随七模块停用。 */
    h += '<div class="pcard-sub">';
    h += '<div class="sc-row">';
    h += '<div class="sc-mini"><span>' + esc(t('m4.name')) + infoTip(t('m4.desc')) + '</span><b>' + U.fmt((p.six && p.six.m4) || 0, 2) + '</b></div>';
    h += '<div class="sc-mini"><span>' + esc(t('m5.name')) + '</span><b>' + U.fmt((p.six && p.six.m5) || 0, 2) + '</b></div>';
    h += '</div>';
    h += '<button class="btn btn-primary pkadd-btn" data-pkadd="' + p.id + '">' + Ic.glyph('pk') + ' ' + esc(t('player.compare')) + '</button>';
    h += '</div>';
    h += '</div>';

    /* 世界 / 洲 / 国家 排名：按需求移入「选手信息板块」内部，
       做成信息栏下方的一排紧凑胶囊，不再单独占据一个区块。 */
    h += '<div class="pid-ranks">';
    h += rankPill(t('player.rankWorld'), rk.world, (M.meta && M.meta.players) || M.ranked.length, 'globe', '',
      tt('你在全球所有选手中的综合排名', 'Your overall rank among all players worldwide'));
    h += rankPill(contName(rk.contName) + t('player.rankSuffix'), rk.continent, rk.continentOf, 'globe', '',
      tt('你所在大洲（' + contName(rk.contName) + '）内的综合排名', 'Your rank within your continent (' + contName(rk.contName) + ')'));
    h += rankPill(t('player.rankNation'), rk.nation, rk.nationOf, 'flag', countryName(p.country),
      tt('你所在国家（' + countryName(p.country) + '）内的综合排名', 'Your rank within your country (' + countryName(p.country) + ')'));
    h += '</div>';

    /* 核心数据集成进左卡：填满雷达图对侧的空白，与右侧板块顶部对齐。
       世界前十年数不跨项目累加（见下方 t10y 说明），用 top10years.js 的按年去重值。 */
    const t10y = (window.T10Y && window.T10Y[p.wcaId] != null)
      ? window.T10Y[p.wcaId]
      : Math.max(0, Math.round((p.months10 || 0) / 12));
    const m4v = (p.six && p.six.m4) || 0;
    const cardList = [
      { k: 'col.wr', v: p.wr, tip: t('statTip.wr', { n: U.num(p.wr) }) },
      { k: 'rec.level.CR', v: p.cr, tip: t('statTip.cr', { n: U.num(p.cr) }) },
      { k: 'rec.level.NR', v: p.nr, tip: t('statTip.nr', { n: U.num(p.nr) }) },
      { k: 'col.wc', v: podGoldCount(p, 'WC'), tip: t('statTip.wc', { n: U.num(podGoldCount(p, 'WC')) }) },
      { k: 'pod.level.CC', v: podGoldCount(p, 'CC'), tip: t('statTip.cc', { n: U.num(podGoldCount(p, 'CC')) }) },
      { k: 'pod.level.NC', v: podGoldCount(p, 'NC'), tip: t('statTip.nc', { n: U.num(podGoldCount(p, 'NC')) }) },
      { k: 'col.top10years', v: t10y, tip: t('statTip.top10', { n: U.num(t10y) }) },
      { k: 'col.m4', v: m4v, tip: t('statTip.m4', { n: U.fmt(m4v, 2) }) },
      { k: 'stat.podiumTotal', v: st.podiumTotal, tip: t('statTip.podium', { n: U.num(st.podiumTotal) }) },
      { k: 'player.comps', v: p.comps, tip: t('statTip.comps', { n: U.num(p.comps) }) }
    ];
    h += '<div class="hero-core"><div class="hero-core-h">' + esc(t('player.coreStats')) + '</div><div class="hero-core-grid">';
    cardList.forEach(function (c) {
      h += '<div class="hc-stat" data-tip="' + esc(c.tip) + '" data-tip-follow="x" tabindex="0">' +
        '<div class="k">' + esc(t(c.k)) + '</div><div class="v">' + U.num(c.v) + '</div></div>';
    });
    h += '</div></div>';
    h += '</div>';

    /* 首屏右侧：五维雷达。个人信息压缩在左、雷达在右，进入选手页即可看到，无需下滑。
       标题行右侧带「世界 / 本洲 / 本国」三个参照范围 chip，左侧是项目多选图标：
       选定后雷达的数据与逐轴满分一起切到该口径（见 radarSpec / radarAxisMax）。 */
    h += '<div class="card reveal player-hero-radar" data-pid="' + esc(p.id) + '">';
    h += '<div class="card-head"><h2>' + esc(t('player.cmp')) + '</h2>' + radarCtlHTML(p) + infoTip(t('player.cmp.d')) + '</div>';
    if (cmp) {
      /* 外环 = 所选范围 / 口径下各维第 10 名分数；前十名按真实比例溢出环外（capAt 1.45 防冲出画布）。
         双栏卡高固定 500px（见 css .player-hero）：padding 32 + head 23 + 间距 2 +
         项目图标条 98（2 行 × 46）+ 下间距 6 ≈ 161，雷达容器取 340。 */
      const sp = radarSpec(p);
      const RADAR_H = 340;
      /* 第一版排法：项目图标条横排在雷达**上方**，
         快捷分组（正阶组 / 盲拧组 / 异型组 / 已停办）竖排在雷达**左侧**。 */
      h += radarEvHTML();
      h += '<div class="cmp-radar-wrap">' + radarPresetHTML() +
        '<div class="pk-radar-wrap">' + ecBox('radar', { rows: sp.rows, indicators: sp.indicators },
        { max: sp.max, radius: radarRadius(), center: radarCenter(), valueLabels: true, legend: false,
          grow: true, growDuration: 2000, growKey: 'player:' + (p.wcaId || p.id) }, RADAR_H) + '</div></div>';
    }
    /* 两个闭合：雷达卡 + 外层 .player-hero（漏掉外层会把后面的卡片塞进栅格变成多行） */
    h += '</div></div>';

    /* 核心数据已集成进上方左卡（hero-core），不再单独占一个板块。 */

    /* 全项目排名雷达（2026-12-13）：21 个项目各占一根轴，分数 = 该项目上的名次
       按对数归一倒置成 0–1000（世界第 1 = 满分）。右上角可切单次 / 平均 / 总计
       与 世界 / 本洲 / 本国 —— 名次与分母都随口径一起换，见 rrData。 */
    h += '<div class="card reveal rank-radar" data-pid="' + esc(p.id) + '">';
    h += '<div class="card-head"><h2>' + esc(t('player.evRadar')) + '</h2>' +
      rrChipsHTML(p) + infoTip(t('player.evRadar.d')) + '</div>';
    h += '<p class="tiny muted rr-note">' + esc(t('player.evRadar.note')) + '</p>';
    h += rrCanvasHTML(p);
    h += '</div>';

    /* 项目领域：按需求移到「核心数据」下方（原在页面最末），方便在看过基础数据后紧接着看项目覆盖 */
    h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('player.coverage')) + '</h2>' +
      infoTip(t('player.coverage.d', { n: 5000 })) + '</div>' +
      '<p class="tiny muted" style="margin-bottom:12px">' + esc(t('player.coverage.d', { n: 5000 })) + '</p>' +
      coverage(p) + '</div>';

    /* 五维加权贡献（当前模型唯一口径）：t = Σ_d w_d · s_d */
    h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('player.modSix')) + '</h2>' +
      '<span class="tiny muted">' + esc(t('player.weight')) + ' Σ=1</span></div>';
    /* 各模块计算过程：把每个模块的代入过程完整写出来 */
    h += '<div class="grid grid-2" style="align-items:start">';
    h += '<div>' + ecBox('donut', cs.map(function (c) { return { name: c.name, value: c.v, color: c.color }; }), { radius: ['48%', '74%'], legend: true }, 260) + '</div>';
    h += '<div>' + ecBox('waterfall', cs.map(function (c) { return { name: c.name, value: c.v, color: c.color }; }), { name: t('player.contrib') }, 260) + '</div>';
    h += '</div>';
    h += '<div class="breakdown-table">';
    h += '<div class="breakdown-row bk-head"><span>' + esc(t('m1.name')) + '</span><span>' + esc(t('player.pct')) + '</span><span>' + esc(t('player.raw')) + '</span><span class="bk-num">' + esc(t('player.weight')) + '</span><span class="bk-num">' + esc(t('player.contrib')) + '</span><span class="bk-num">' + esc(t('player.pct')) + '</span></div>';
    cs.forEach(function (c) {
      const pct = c.v / tot * 100;
      h += '<div class="breakdown-row">';
      h += '<span class="bk-name"><i style="background:' + c.color + '"></i>' + esc(c.name) + '</span>';
      /* 条形 = 该维加权贡献占**总分**的真实比例（此前用 原始分 ÷ 1000，
         而维度分是跨项目累加值、动辄几千，于是五根条全部撑满 100%，
         看着一样长，比例信息完全丢失）。现在条长与右侧「占比」列同一把尺子。 */
      h += '<span class="bk-bar" title="' + esc(t('player.contrib')) + ' ' + U.fmt(c.v, 2) +
        ' · 占总分 ' + U.fmt(pct, 1) + '%"><i style="width:' + U.fmt(Math.max(0.8, pct), 1) + '%;background:' + c.color + '"></i></span>';
      h += '<span class="bk-num">' + U.fmt(c.raw, 2) + '</span>';
      h += '<span class="bk-num">' + U.fmt(c.w * 100, 1) + '%</span>';
      h += '<span class="bk-num"><b>' + U.fmt(c.v, 2) + '</b></span>';
      h += '<span class="bk-num">' + U.fmt(pct, 1) + '%</span>';
      h += '</div>';
    });
    h += '</div>';
    h += '<p class="tiny muted" style="margin-top:8px">' + esc(tt(
      'Σ 加权贡献 = ' + U.fmt(tot, 2) + '，正好等于综合能力分；「占比」即各维在这 ' + U.fmt(tot, 2) + ' 分里分到的真实份额（条形同尺）。',
      'Σ weighted contribution = ' + U.fmt(tot, 2) + ', exactly the overall score; the share column is each dimension’s true slice of it (bars use the same scale).')) + '</p></div>';

    /* 各维度计算过程：公式 + 本选手真实输入 + 归一化维度分与加权贡献 */
    h += dimCalcCard(p, cs);

    /* 纪录事件明细（默认收起，点击标题展开） */
    h += '<details class="card reveal" id="recDetails">';
    h += '<summary class="card-head"><h2>' + esc(t('player.records')) + '</h2>' +
      '<span class="tiny muted">' + p.records.length + ' × M1</span><span class="sum-caret">›</span></summary>';
    h += '<div class="card-body">';
    h += '<div class="ach-toolbar">';
    h += '<div class="seg" id="recLevelSeg">' + segBtn('all', 'all', 'recLevel') + segBtn('WR', 'rec.level.WR', 'recLevel') + segBtn('CR', 'rec.level.CR', 'recLevel') + segBtn('NR', 'rec.level.NR', 'recLevel') + '</div>';
    h += '<div class="seg" id="recTypeSeg">' + segBtn('all', 'all', 'recType') + segBtn('single', 'rec.single', 'recType') + segBtn('avg', 'rec.average', 'recType') + '</div>';
    h += '<select id="recSort"><option value="score">' + esc(t('player.sort.score')) + '</option><option value="date">' + esc(t('player.sort.date')) + '</option><option value="held">' + esc(t('player.sort.held')) + '</option></select>';
    h += '<span class="spacer"></span>';
    h += '<button class="btn" data-expandall="rec">' + esc(t('ui.expandAll')) + '</button>';
    h += '</div>';
    h += '<div class="rec-head">' +
      '<span class="rc rc-lv">' + esc(t('player.filter.level')) + '</span>' +
      '<span class="rc rc-ev">' + esc(t('pod.event')) + '</span>' +
      '<span class="rc rc-val">' + esc(t('rec.value')) + '</span>' +
      '<span class="rc rc-date">' + esc(t('rec.date')) + '</span>' +
      '<span class="rc rc-held">' + esc(t('rec.held')) + '</span>' +
      '<span class="rc rc-score">' + esc(t('rec.score')) + '</span>' +
      '<span class="rc rc-caret"></span></div>';
    p.records.slice().sort(function (a, b) { return (b.R || 0) - (a.R || 0); }).forEach(function (r, i) {
      h += recRow(p, r, i);
    });
    h += '</div></details>';

    /* 领奖台明细（默认收起，点击标题展开） */
    h += '<details class="card reveal" id="podDetails">';
    h += '<summary class="card-head"><h2>' + esc(t('player.podiums')) + '</h2>' +
      '<span class="tiny muted">' + p.podiums.length + ' × M2+M3</span><span class="sum-caret">›</span></summary>';
    h += '<div class="card-body">';
    h += '<div class="ach-toolbar"><div class="seg" id="podTierSeg">' +
      segBtn('all', 'all', 'podTier') + segBtn('WC', 'pod.level.WC', 'podTier') + segBtn('CC', 'pod.level.CC', 'podTier') +
      segBtn('NC', 'pod.level.NC', 'podTier') + segBtn('OP', 'pod.level.OP', 'podTier') + '</div>';
    h += '<span class="spacer"></span><button class="btn" data-expandall="pod">' + esc(t('ui.expandAll')) + '</button></div>';
    p.podiums.slice().sort(function (a, b) { return (b.R || 0) - (a.R || 0); }).forEach(function (r, i) { h += podRow(p, r, i); });
    h += '</div></details>';

    return h;
  };

  /* 五维雷达对比：只画本选手个人五维分（每轴已是「该维度榜首=100」的归一分，即与满分对比） */
  P.playerCompare = function (p) {
    const aV = contribs(p, 'career').map(function (c) { return c.raw; });
    const series = [{ name: p.name, color: 'hsl(' + p.hue + ',58%,50%)', values: radPick(aV) }];
    return { indicators: radPick(MOD, modName), series: series };
  };

  function segBtn(val, labelKey, attr) {
    return '<button data-' + attr + '="' + val + '" class="' + (val === 'all' ? 'on' : '') + '">' + esc(labelKey === 'all' ? t('f.all') : t(labelKey)) + '</button>';
  }

  /* 旧七模块的 .rank4 排名卡片：样式与调用点都已不存在，2026-11-07 删除 rankCard()；
     现行排名展示用下面的 .pid-rank 胶囊。 */
  /* 信息栏内的排名胶囊：世界 / 洲 / 地区 / 巅峰高度 */
  function rankPill(label, rank, of, icon, sub, explain) {
    return '<div class="pid-rank" title="' + esc(explain || label) + '">' +
      '<span class="pr-ic">' + Ic.glyph(icon) + '</span>' +
      '<span class="pr-label">' + esc(label) + '</span>' +
      '<span class="pr-val"><b>' + rank + '</b><i>/ ' + U.num(of) + '</i></span>' +
      (sub ? '<span class="pr-sub">' + esc(sub) + '</span>' : '') + '</div>';
  }

  function recRow(p, r, i) {
    const lvCls = r.level === 'WR' ? 'var(--m1)' : (r.level === 'CR' ? 'var(--m2)' : 'var(--m5)');
    let h = '<div class="rec-item" data-ach="rec" data-pid="' + p.id + '" data-idx="' + i + '" data-level="' + r.level + '" data-type="' + (r.type === 'single' ? 'single' : 'avg') +
      '" data-score="' + r.R + '" data-date="' + esc(r.date) + '" data-held="' + r.held + '">';
    h += '<div class="rec-row" data-toggle tabindex="0" role="button" aria-expanded="false">';
    h += '<span class="rc rc-lv"><b style="color:' + lvCls + '">' + esc(t('rec.level.' + r.level)) + '</b></span>';
    h += '<span class="rc rc-ev">' + Ic.event(r.ev, 'ev-mini') + ' ' + esc(evName(M.EV[r.ev])) + ' · ' + esc(t('rec.' + (r.type === 'single' ? 'single' : 'average'))) + '</span>';
    h += '<span class="rc rc-val mono">' + esc(r.value) + '</span>';
    h += '<span class="rc rc-date tiny muted">' + esc(r.date) + '</span>';
    h += '<span class="rc rc-held tiny muted">' + esc(P.util.heldText(r.held)) + '</span>';
    h += '<span class="rc rc-score"><b>' + U.fmt(r.R, 1) + '</b></span>';
    h += '<span class="rc rc-caret"><span class="caret">›</span></span>';
    h += '</div>';
    h += '<div class="rec-body" data-body="rec-' + i + '"></div></div>';
    return h;
  }

  function recBody(r, p) {
    let h = '<div class="chain-latex">' +
      tex('R = B_{R}\\;\\cdot\\;w_{e\\,' + U.fmt(r.factors.we, 2) + '}\\;\\cdot\\;S_{e}(t)_{' + U.fmt(r.factors.S, 2) + '}\\;\\cdot\\;T_{\\tau\\,' + U.fmt(r.factors.T, 2) + '}\\;\\cdot\\;K_{e\\,' + U.fmt(r.factors.K, 2) + '}\\;\\cdot\\;G_{g\\,' + U.fmt(r.factors.G, 2) + '}\\;\\cdot\\;A_{' + U.fmt(r.factors.A, 2) + '}\\;\\cdot\\;O_{' + U.fmt(r.factors.O, 2) + '}\\;\\cdot\\;(1+k_{r}z)_{' + U.fmt(1 + 0.15 * r.factors.z, 2) + '}\\;=\\;\\mathbf{' + U.fmt(r.R, 1) + '}', true) +
      '</div>';
    h += '<div class="chain-chips">';
    ['we', 'S', 'T', 'K', 'G', 'A', 'O', 'z'].forEach(function (k, idx) {
      if (idx) h += '<span class="op">×</span>';
      h += factorChip(k, r.factors[k]);
    });
    h += '<span class="op">=</span><span class="chain-result">' + U.fmt(r.R, 1) + '</span>';
    h += '</div>';
    h += '<div class="rec-meta"><span class="tiny muted">' + esc(t('rec.date')) + ' ' + esc(r.date) + ' · ' + esc(r.comp) + '</span>' +
      '<span class="tiny muted">' + esc(t('rec.held')) + ' ' + esc(P.util.heldText(r.held)) + '</span>' +
      (r.current ? '<span class="tag acc">' + (t.isEn() ? 'still held' : '仍持有') + '</span>' : '') + '</div>';
    /* ★ 2026-11-02：换籍选手的纪录按「发生当时的代表国」归属（build.js 写入 r.cty，
       只有与当前国籍不同时才有值）。这里明确标出来，避免读者以为国籍登记错乱。 */
    if (r.cty) {
      const iso = (window.Calc && window.Calc.isoNorm) ? window.Calc.isoNorm(r.cty) : r.cty;
      const nowIso = p ? p.country : '';
      if (iso && iso !== nowIso) {
        h += '<div class="rec-meta"><span class="tag">' + flag(iso) +
          ' ' + esc(t('rec.repAt')) + ' ' + esc(countryName(iso)) + '</span></div>';
      }
    }
    /* NR 记分按「该国该项目参赛人数」加权：人数少的国家 NR 更贬值，避免靠刷 NR 堆分 */
    if (r.level === 'NR' && r.factors && r.factors.NRS != null) {
      h += '<div class="rec-meta"><span class="tiny muted">' +
        esc(tt('NR 记分已按该国该项目的参赛人数加权：人数越少，NR 越容易拿到，记分越低。',
          'This NR is weighted by how many people from that country compete in the event: fewer competitors means an easier NR and a lower score.')) +
        '　<b>' + esc(t('rec.nrScale')) + ' ' + U.fmt(r.factors.NRS, 2) + '×</b>' +
        (r.factors.natN ? '（' + esc(t('rec.natN')) + ' ' + U.num(r.factors.natN) + '）' : '') +
        '</span></div>';
    }
    return h;
  }

  function podRow(p, r, i) {
    const tierColor = r.tier === 'WC' ? 'var(--m1)' : (r.tier === 'CC' ? 'var(--m2)' : (r.tier === 'NC' ? 'var(--m5)' : 'var(--text-2)'));
    let h = '<div class="rec-item" data-ach="pod" data-pid="' + p.id + '" data-idx="' + i + '" data-tier="' + r.tier + '">';
    h += '<div class="rec-row" data-toggle tabindex="0" role="button" aria-expanded="false">';
    h += '<span class="rc rc-lv"><b style="color:' + tierColor + '">' + esc(t('pod.level.' + r.tier)) + '</b></span>';
    h += '<span class="rc rc-ev">' + Ic.event(r.ev, 'ev-mini') + ' ' + esc(evName(M.EV[r.ev])) + ' · ' + esc(t('pod.placeName.' + r.place)) + '</span>';
    h += '<span class="rc rc-val mono tiny muted">' + esc(r.comp) + ' · ' + r.year + '</span>';
    h += '<span class="rc rc-date tiny muted">' + esc(t('pod.field')) + ' ' + r.field + '</span>';
    h += '<span class="rc rc-held tiny muted">' + esc(t('pod.csi')) + ' ' + U.fmt(r.factors.CSI, 2) + '</span>';
    h += '<span class="rc rc-score"><b>' + U.fmt(r.R, 1) + '</b></span>';
    h += '<span class="rc rc-caret"><span class="caret">›</span></span>';
    h += '</div>';
    h += '<div class="rec-body" data-body="pod-' + i + '"></div></div>';
    return h;
  }

  function podBody(r) {
    let h = '<div class="chain-latex">' +
      tex('P = B_{P}\\;\\cdot\\;w_{e\\,' + U.fmt(r.factors.we, 2) + '}\\;\\cdot\\;S_{e}(t)_{' + U.fmt(r.factors.S, 2) + '}\\;\\cdot\\;T^{\\mathrm{pod}}_{' + U.fmt(r.factors.Tpod, 2) + '}\\;\\cdot\\;V(r)_{' + U.fmt(r.factors.V, 3) + '}\\;\\cdot\\;C_{c\\,' + U.fmt(r.factors.C, 2) + '}\\;\\cdot\\;F^{\\mathrm{CSI}}_{' + U.fmt(r.factors.CSI, 2) + '}\\;\\cdot\\;(1+k_{p}z+\\mu m)_{' + U.fmt(1 + 0.1 * r.factors.z + 1.5 * r.factors.margin, 2) + '}\\;=\\;\\mathbf{' + U.fmt(r.R, 1) + '}', true) +
      '</div>';
    h += '<div class="chain-chips">';
    ['we', 'S', 'Tpod', 'V', 'C', 'CSI'].forEach(function (k, idx) {
      if (idx) h += '<span class="op">×</span>';
      h += factorChip(k, r.factors[k]);
    });
    h += '<span class="op">×</span>' + factorChip('z', r.factors.z) + '<span class="op">×</span>' + factorChip('m', r.factors.margin);
    h += '<span class="op">=</span><span class="chain-result">' + U.fmt(r.R, 1) + '</span>';
    h += '</div>';
    return h;
  }

  /* 各维度计算过程：用本选手真实代入的输入值，逐步算出「维度分 s」与「加权贡献 w·s」。
     cs 来自 contribs(p,'career')，已含 name/color/w/raw(=s_d)/v(=w·s_d)。
     整体包在 <details> 里，默认收起，点标题展开（满足「可收回可展开」需求）。 */
  const DIM_ANS = {
    m1: '刷新了多少次纪录（守得久再加分）', m2: '拿过多少冠亚季军', m3: '锦标赛上突破的加成',
    m4: '保持在世界前十有多久', m5: '此刻站在世界各榜什么位置', m6: '破纪录瞬间把人类前沿推远多少'
  };
  /* 各维度「原始分」的计算方式（与 M1–M6 封存文档一致，用本选手能看懂的大白话写出），
     不是 s×w=v 的加权，而是「维度分 s 在被归一前的真实累加口径」。 */
  const DIM_FORMULA = {
    m1: ['每条纪录每刷新一次记 1 份分（同一条线第 n 次 ×0.9ⁿ⁻¹ 递减），再乘「层级价值(WR&gt;CR&gt;NR) × 项目权重 × 属地系数 × 时代折算」；守得久只把该段放大最多 1.5 倍。累加后按榜首归一为 1000。',
      'Each record improvement scores one unit (n-th refresh on the same line ×0.9^(n-1)), times tier value (WR>CR>NR) × event weight × locality × era; holding long only scales the segment up to 1.5x. Summed, then normalised to leader = 1000.'],
    m2: ['每次冠/亚/季军按「赛级系数(世锦/洲锦1.6，国锦/公开1.0) × 名次权重(1/0.6/0.4) × 赛事强度CSI × 项目权重」累加，本人实力与对手实力各占一半(α=0.5)。',
      'Per podium: tier factor (WC/CC 1.6, NC/open 1.0) × place weight (1/0.6/0.4) × field strength CSI × event weight; own strength and field strength each weigh half (α=0.5).'],
    m3: ['每次在锦标赛上打破的 WR/CR/NR，按「纪录层级(WR1.0/CR0.4/NR0.15) × 赛级(世锦1.0/洲锦0.6/国锦0.4)」累加；公开赛不计。',
      'Per record broken at a championship: record tier (WR1.0/CR0.4/NR0.15) × event tier (WC1.0/CC0.6/NC0.4), summed; opens do not count.'],
    m4: ['对每个项目、每个处世界前十的时间段，按「项目权重 × 段长(年) × 名次函数(r⁻¹) × 年代系数(当年参赛人数对数比)」累加；当年零参赛则该年不计分。',
      'Per event and per spell in the top ten: event weight × spell length (y) × rank function (r⁻¹) × era factor (log ratio of that year’s field size), summed; a year with no competitors scores nothing.'],
    m5: ['对每个项目取前100名，按「项目权重 × 名次⁻¹ × 末次参赛新鲜度衰减 × PB新鲜度衰减」累加（双衰减，5年降到0.2地板）。',
      'Per event, top 100 only: event weight × rank⁻¹ × recency decay (last appearance) × PB decay, both decaying to a 0.2 floor over 5 years.'],
    m6: ['对每条WR链条，取 min(ln(前值/新值), 0.5) 累加（截顶0.5≈65%幅度，自我刷新也计，不做人数或时代折算）。',
      'Per WR chain: min(ln(prev/new), 0.5) summed (cap 0.5 ≈ 65% margin; self-refreshes count; no field or era discount).']
  };
  function dimCalcCard(p, cs) {
    const rec = p.records || [], pod = p.podiums || [];
    const recByLv = { WR: 0, CR: 0, NR: 0 };
    let heldDays = 0, recR = 0, champRec = 0;
    rec.forEach(function (r) {
      if (recByLv[r.level] != null) recByLv[r.level]++;
      heldDays += (r.held || 0);
      recR += (r.R || 0);
      if (r.factors && r.factors.O > 1.0001) champRec++;
    });
    const podByTier = { WC: 0, CC: 0, NC: 0, OP: 0 };
    let podR = 0;
    pod.forEach(function (r) {
      if (podByTier[r.tier] != null) podByTier[r.tier]++;
      podR += (r.R || 0);
    });
    const rk = M.ranksOf(p);
    const metrics = {
      m1: [['WR', recByLv.WR], ['CR', recByLv.CR], ['NR', recByLv.NR],
        ['累计持有', U.fmt(heldDays / 365.25, 1) + ' 年'], ['ΣR', U.fmt(recR, 1)]],
      /* 冠军数按赛级取 ETL 在明细截断前算好的真实计数（详见 podGoldCount 注释）；
         「公开赛」一栏沿用逐条统计（ETL 未下发按赛级的公开赛冠军数）。 */
      m2: [['世锦冠军', podGoldCount(p, 'WC')], ['洲锦冠军', podGoldCount(p, 'CC')], ['国锦冠军', podGoldCount(p, 'NC')], ['公开赛冠军', podGoldCount(p, 'OP')], ['ΣP', U.fmt(podR, 1)]],
      m3: [['大赛纪录(估)', champRec], ['WR', recByLv.WR], ['CR', recByLv.CR], ['NR', recByLv.NR]],
      /* 「世界第一 X 月」原来读 p.months1，但 ETL 的 M4_seats.tsv 没有随仓库下发，
         线上 data.js 里 months1/months10 全是 0（实测 5447 人无一例外），
         继续显示只会让人以为数据坏了。改为两个真实可算的量：
         ①世界前十年数（js/top10years.js，按年去重）②进过世界前十的项目数（sixEv 的 M4 分量 > 0）。 */
      m4: [['世界前十',
        ((window.T10Y && window.T10Y[p.wcaId] != null) ? window.T10Y[p.wcaId]
          : Math.round((p.months10 || 0) / 12)) + ' 年（按年去重）'],
      ['进过前十的项目', (function () {
        const e = p.sixEv; if (!e) return 0;
        let n = 0;
        Object.keys(e).forEach(function (k) { if (e[k] && e[k][3] > 0) n++; });
        return n;
      })() + ' 个'],
      ['当前世界排名', '#' + rk.world]],
      m5: [['当前世界排名', '#' + rk.world]],
      m6: [['WR 链条数', recByLv.WR]]
    };
    let h = '<details class="card reveal dimcalc-wrap"><summary class="card-head"><h2>' + esc(t('player.dimCalc')) + '</h2>' +
      '<span class="sum-caret">›</span></summary>';
    h += '<div class="card-body">';
    h += '<p class="tiny muted" style="margin:2px 0 10px">' + esc(t('player.dimCalc.d')) + '</p>';
    cs.forEach(function (c) {
      const k = c.k;
      h += '<div class="dimcalc">';
      h += '<div class="dc-head"><i class="dc-dot" style="background:' + c.color + '"></i>' +
        '<b>' + esc(c.name) + '</b><span class="dc-q">' + esc(DIM_ANS[k]) + '</span>' +
        '<span class="dc-w">权重 ' + U.fmt(c.w * 100, 0) + '%</span></div>';
      /* 2026-10-27 用户反馈：「计算过程只看到分数×权重，没看到原始分怎么来」。
         因此把三步拆开显式编号 —— ①原始分口径 ②本选手代入的数值 ③归一与加权，
         让「原始分」自己成为主角，而不是被 s×w 那一步盖住。 */
      h += '<div class="dc-step"><span class="dc-no">1</span><b>' + esc(t('player.rawHow')) + '</b></div>';
      h += '<div class="dc-raw">' + esc(t.isEn() ? DIM_FORMULA[k][1] : DIM_FORMULA[k][0]) + '</div>';
      if (k === 'm4') {
        /* 统治力最容易被误解成「某天排第几」，这里给一段人话说明 */
        h += '<div class="dc-mean">' + esc(t('m4.desc')) + '</div>';
      }
      h += '<div class="dc-step"><span class="dc-no">2</span><b>' + esc(t('player.rawInputs')) + '</b></div>';
      h += '<div class="dc-inputs">';
      (metrics[k] || []).forEach(function (m) {
        h += '<span class="dc-in"><b>' + esc(String(m[1])) + '</b>' + esc(m[0]) + '</span>';
      });
      h += '</div>';
      h += '<div class="dc-step"><span class="dc-no">3</span><b>' + esc(t('player.rawNorm')) + '</b></div>';
      /* 计算过程：原始分先按该维榜首归一为 1000 得到维度分 s，再 × 权重 w ＝ 加权贡献 v */
      h += '<div class="dc-process">原始分 ÷ 该维榜首值 × 1000 → <b>维度分 s = ' + U.fmt(c.raw, 2) + '</b>' +
        '<span class="op">×</span> 权重 <b>' + U.fmt(c.w * 100, 0) + '%</b>' +
        '<span class="op">=</span> 加权贡献 <b class="dc-v">' + U.fmt(c.v, 2) + '</b></div>';
      h += '</div>';
    });
    const grand = cs.reduce(function (a, c) { return a + c.v; }, 0);
    h += '<div class="dc-foot tiny muted">总分 t = Σ 各维加权贡献 = <b>' + U.fmt(grand, 2) + '</b></div>';
    h += '</div></details>';
    return h;
  }

  /* 项目领域：每格显示该项目的世界名次（WCA 官方 ranks 口径，取单次/平均更优者） */
  const EVENT_RANK_MAX = 5000;
  const _covIdx = {};
  function boardIdx(ev) {
    if (_covIdx[ev]) return _covIdx[ev];
    const arr = (M.eventBoards || {})[ev] || [];
    const m = {};
    arr.forEach(function (e) { m[e.id] = e; });
    _covIdx[ev] = m;
    return m;
  }
  function coverage(p) {
    let h = '<div class="cov-grid">';
    M.events.forEach(function (e) {
      const has = (p.events || []).indexOf(e.id) >= 0;
      const nm = esc(evName(e));
      if (!has) {
        h += '<div class="cov-cell empty" data-tip="' + esc(nm + '\n' + t('cov.tip.none')) + '" data-tip-follow="x">' +
          Ic.event(e.id, 'ev-mini') +
          '<span class="cov-name">' + nm + '</span><span class="cov-rank">—</span></div>';
        return;
      }
      const ent = boardIdx(e.id)[p.id];
      const r = ent ? ent.r : 0;
      /* 名次越靠前颜色越实（对数缩放，与色条一致） */
      const q = r > 0 ? Math.max(0.08, Math.min(1, 1 - Math.log(r) / Math.log(EVENT_RANK_MAX + 1))) : 0.08;
      const best = ent ? (ent.s || '') + (ent.af ? ' / ' + ent.af : '') : '';
      /* 悬浮提示：把这个项目上的全部细节一次给全（当前名次 / 最好成绩 / 参赛 /
         复盘次数 / 领奖台 / 纪录 / 保持时长 / 活跃年数），而不仅是格子里的一个名次。 */
      const tip = covTip(p, e, ent, r, best);
      h += '<div class="cov-cell" style="--a:' + round(q, 2) + '" data-tip="' + esc(tip) + '" data-tip-follow="x">' +
        Ic.event(e.id, 'ev-mini') + '<span class="cov-name">' + nm + '</span>' +
        '<span class="cov-rank">' + (r > 0 ? 'No.' + r : '—') + '</span></div>';
    });
    h += '</div>';
    return h;
  }
  /* 单个项目的细节提示文案（多行，.wb-tip 用 pre-line 渲染） */
  function covTip(p, e, ent, r, best) {
    const lines = [evName(e) + (t.isEn() ? '' : ' · ' + (e.en || ''))];
    const b = (M.evStatRaw ? M.evStatRaw(p, e.id) : null) || null;
    if (r > 0) {
      lines.push(t('cov.tip.rank', { r: U.num(r) }) + (best ? ' · ' + t('cov.tip.best', { v: best }) : ''));
    } else {
      lines.push(t('cov.tip.norank', { n: U.num(EVENT_RANK_MAX) }));
    }
    if (b) {
      if (b.comps || b.rows) {
        lines.push(t('cov.tip.comp', { c: U.num(b.comps || 0), r: U.num(b.rows || 0), s: U.num(b.sol || 0) }));
      }
      if (b.pod) {
        lines.push(t('cov.tip.pod', { n: U.num(b.pod), g: U.num(b.gold || 0), s: U.num(b.sil || 0), b: U.num(b.bro || 0) }));
      }
      const rec = (b.wr || 0) + (b.cr || 0) + (b.nr || 0);
      if (rec) {
        lines.push(t('cov.tip.rec', { w: U.num(b.wr || 0), c: U.num(b.cr || 0), n: U.num(b.nr || 0) }));
        lines.push(t('cov.tip.held', {
          t: U.fmt((b.held || 0) / 365.25, 1), l: U.fmt((b.heldLong || 0) / 365.25, 1), k: U.num(b.heldNow || 0)
        }));
      }
      const ys = (b.years || []).slice().sort(function (x, y) { return x - y; });
      if (ys.length) {
        lines.push(t('cov.tip.year', { n: ys.length, a: ys[0], b: ys[ys.length - 1] }));
      }
    }
    return lines.filter(Boolean).join('\n');
  }
  function round(x, n) { const p = Math.pow(10, n); return Math.round(x * p) / p; }
  function f2(x) { return U.fmt(x, 2); }


  /* ══════════════════════════════════════════════════════════════════
     PK 页的两张雷达（2026-12-14 新增）
     ──────────────────────────────────────────────────────────────────
     与选手页共用**同一套计算函数**（radarDims / radarAxisMax / rrData /
     rrChipsHTML 都已支持传入筛选状态 F），但使用独立的筛选状态：
       · 五维雷达：PK_RADAR_F（项目 / 区域 / 多选）
       · 全项目雷达：PK_RR_F（总计·单次·平均 / 世界·洲·国 / 分组 / 停办）
     这样在 PK 页切筛选不会污染选手页的筛选，反之亦然。
     区域口径按「对比组里第一位选手」的国家 / 洲取参照（PK 卡片上会注明），
     因为一张雷达只有一套「外环 = 第 10 名」的满分，多人必须共用同一把尺子。
     ══════════════════════════════════════════════════════════════════ */
  const PK_RADAR_F = { evs: [], scope: 'world', multi: false, track: 'all' };
  const PK_RR_F = { track: 'all', scope: 'world', retired: false, group: 'all' };
  let PK_R_RAF = 0, PK_RR_RAF = 0;
  const PK_HUES = [212, 356, 150, 38, 280];
  function pkColors(ps) {
    const light = P.util.themeDark() ? 62 : 46;
    return ps.map(function (p, i) {
      return 'hsl(' + PK_HUES[i % PK_HUES.length] + ',70%,' + light + '%)';
    });
  }
  function pkPlayers(card) {
    const ids = ((card && card.getAttribute('data-pids')) || '').split(',').filter(Boolean);
    return ids.map(function (id) { return M.ranked.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
  }
  /* —— 五维：多人共用一个逐轴满分（参照选手 = 对比组第一位）—— */
  function pkRadarSpec(ps, colors) {
    const ref = ps[0];
    const track = (PK_RADAR_F.track === 'single' || PK_RADAR_F.track === 'avg') ? PK_RADAR_F.track : 'all';
    const rows = ps.map(function (p, i) {
      const d = radarDims(p, PK_RADAR_F.evs, track);
      const evs = d ? PK_RADAR_F.evs : [];
      const g = radarGlobalVec(p, track);
      const vals = d || MOD.map(function (k) { return (g && g[k]) || 0; });
      return { name: p.name, color: colors[i], values: radPick(vals), evs: evs };
    });
    const mx = radarAxisMax(ref, rows[0].evs, PK_RADAR_F.scope, track);
    return { rows: rows, indicators: radPick(MOD, modName), max: radPick(mx, function (_, k) { return mx[k]; }) };
  }
  function pkRadarOption(sp, valss) {
    const rows = sp.rows.map(function (r, i) {
      return { name: r.name, color: r.color, values: valss[i] };
    });
    const o = window.Charts.radar({ rows: rows, indicators: sp.indicators }, {
      max: sp.max, radius: radarRadius(), center: radarCenter(), valueLabels: false, legend: true
    });
    o.backgroundColor = 'transparent';
    o.animation = false; o.animationDuration = 0; o.animationDurationUpdate = 0;
    window.Charts.resolveDeep(o);
    return o;
  }
  function pkRadarDraw(el, sp, valss, merge) {
    window.Charts.render(el, pkRadarOption(sp, valss), merge ? { notMerge: false } : {});
    el.__pkCur = valss.map(function (v) { return v.slice(); });
  }
  function pkRadarPaint(card, ps, anim) {
    if (!card || !ps.length || !window.Charts) return;
    const colors = pkColors(ps);
    const bar = card.querySelector('.radar-bar');
    if (bar) {
      const sl = bar.scrollLeft;
      bar.outerHTML = radarEvHTML(PK_RADAR_F);
      const nb = card.querySelector('.radar-bar');
      if (nb) nb.scrollLeft = sl;
    }
    const ctl = card.querySelector('.radar-ctl');
    if (ctl) ctl.outerHTML = radarCtlHTML(ps[0], PK_RADAR_F);
    const pre = card.querySelector('.radar-presets');
    if (pre) pre.outerHTML = radarPresetHTML(PK_RADAR_F);
    const el = card.querySelector('.ec');
    if (!el) return;
    const sp = pkRadarSpec(ps, colors);
    el.__ecSpec = { type: 'radar', data: { rows: sp.rows.map(function (r, i) {
      return { name: r.name, color: r.color, values: r.values }; }), indicators: sp.indicators },
      opts: { max: sp.max, radius: radarRadius(), center: radarCenter(), valueLabels: false, legend: true } };
    const toV = sp.rows.map(function (r) { return r.values.map(Number); });
    const fromV = (el.__pkCur && el.__pkCur.length === toV.length) ? el.__pkCur.map(function (v) { return v.slice(); }) : toV;
    if (PK_R_RAF) { cancelAnimationFrame(PK_R_RAF); PK_R_RAF = 0; }
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const same = toV.every(function (v, i) { return v.every(function (x, j) { return x === fromV[i][j]; }); });
    if (!anim || reduce || same) { pkRadarDraw(el, sp, toV, false); return; }
    const dFrom = fromV.map(function (v, i) { return v.map(function (x, j) { return dispRatio(x, sp.max[j]); }); });
    const dTo = toV.map(function (v, i) { return v.map(function (x, j) { return dispRatio(x, sp.max[j]); }); });
    const t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    const dur = 600;
    const step = function () {
      if (!el.isConnected) { PK_R_RAF = 0; return; }
      const now = (window.performance && performance.now) ? performance.now() : Date.now();
      const e = Math.min(1, (now - t0) / dur);
      pkRadarDraw(el, sp, dTo.map(function (dv, i) {
        return dv.map(function (x, j) { return ratioVal(dFrom[i][j] + (x - dFrom[i][j]) * e, sp.max[j]); });
      }), true);
      PK_R_RAF = e < 1 ? requestAnimationFrame(step) : 0;
    };
    pkRadarDraw(el, sp, dFrom.map(function (dv, i) {
      return dv.map(function (x, j) { return ratioVal(x, sp.max[j]); });
    }), true);
    PK_R_RAF = requestAnimationFrame(step);
  }
  function pkRadarPick(el, card) {
    const ps = pkPlayers(card);
    if (!ps.length) return;
    const F = PK_RADAR_F;
    if (el.hasAttribute('data-radartrack')) {
      const tr = el.getAttribute('data-radartrack');
      F.track = (tr === 'single' || tr === 'avg') ? tr : 'all';
      if (F.track !== 'all' && P.util.ensureSixEv) P.util.ensureSixEv(F.track);
    } else if (el.hasAttribute('data-radarscope')) F.scope = el.getAttribute('data-radarscope');
    else if (el.hasAttribute('data-radarmulti')) {
      F.multi = !F.multi;
      if (!F.multi && F.evs.length > 1) F.evs = [F.evs[0]];
    } else if (el.hasAttribute('data-radarpre')) {
      const gid = el.getAttribute('data-radarpre');
      const g = radarPresets().filter(function (x) { return x.id === gid; })[0];
      if (!g) return;
      F.evs = presetActive(g.ids, F) ? [] : g.ids.slice();
    } else {
      const id = el.getAttribute('data-radarev');
      if (id === 'all') F.evs = [];
      else if (F.multi) {
        const i = F.evs.indexOf(id);
        if (i >= 0) F.evs.splice(i, 1); else F.evs.push(id);
      } else F.evs = (F.evs.length === 1 && F.evs[0] === id) ? [] : [id];
    }
    pkRadarPaint(card, ps, true);
  }

  /* —— 全项目：多人共用轴序 / 分组 / 满分（100），逐人一条 Kinch 序列 —— */
  function pkRRSpec(ps) {
    const ds = ps.map(function (p) { return rrData(p, PK_RR_F); });
    const colors = pkColors(ps);
    const rows = ps.map(function (p, i) { return { name: p.name, color: colors[i], values: ds[i].vals }; });
    return { rows: rows, indicators: ds[0].indicators, pts: ds[0].pts, n: ds[0].n };
  }
  function pkRROption(d, valss) {
    const rows = d.rows.map(function (r, i) { return { name: r.name, color: r.color, values: valss[i] }; });
    const o = window.Charts.radar({ rows: rows, indicators: d.indicators }, {
      max: RR_MAX, radius: rrRadius(), shape: 'circle', splitNumber: 4, legend: true,
      valueLabels: false, startAngle: rrStartAngle(d.n)
    });
    o.backgroundColor = 'transparent';
    o.animation = false; o.animationDuration = 0; o.animationDurationUpdate = 0;
    if (o.radar && o.radar.axisName) o.radar.axisName.fontSize = 10.5;
    o.series[0].symbolSize = 4;
    window.Charts.resolveDeep(o);
    return o;
  }
  function pkRRListHTML(ps) {
    /* 逐人名次表：每人一列（名次 / Kinch 分），项目为行 —— 与选手页的单人表同口径。 */
    const ds = ps.map(function (p) { return rrData(p, PK_RR_F); });
    let h = '<div class="rr-list pk-rr-list list-slot" style="--pkcols:' + ps.length + '"><div class="rr-row rr-lh"><span class="rr-nm">' + esc(t('pod.event')) + '</span>' +
      ps.map(function (p) { return '<b>' + esc(p.nameZh || p.name) + '</b>'; }).join('') + '</div>';
    ds[0].pts.forEach(function (x, j) {
      h += '<div class="rr-row' + (ds.some(function (d) { return d.pts[j].s > 0; }) ? '' : ' zero') + '">' +
        '<span class="rr-nm">' + esc(x.n) + '</span>' +
        ds.map(function (d) {
          const q = d.pts[j];
          return '<span class="pk-rr-cell"><b>' + esc(q.rt || '—') + '</b><i>' +
            (q.s > 0 ? (q.s >= 10 ? Math.round(q.s) : q.s.toFixed(1)) : '') + '</i></span>';
        }).join('') + '</div>';
    });
    return h + '</div>';
  }
  function pkRRPaint(card, ps, anim) {
    if (!card || !ps.length || !window.Charts) return;
    rrEnsurePB();
    const ctl = card.querySelector('.rr-ctl');
    if (ctl) ctl.outerHTML = rrChipsHTML(ps[0], PK_RR_F);
    const list = card.querySelector('.list-slot');
    if (list) list.outerHTML = pkRRListHTML(ps);
    const el = card.querySelector('.ec');
    if (!el) return;
    const d = pkRRSpec(ps);
    const toV = d.rows.map(function (r) { return r.values.map(Number); });
    el.__ecSpec = { type: 'radar', data: { rows: d.rows, indicators: d.indicators },
      opts: { max: RR_MAX, radius: rrRadius(), shape: 'circle', splitNumber: 4, legend: true,
        valueLabels: false, startAngle: rrStartAngle(d.n) } };
    const fromV = (el.__pkRRCur && el.__pkRRCur.length === toV.length) ? el.__pkRRCur.map(function (v) { return v.slice(); }) : toV;
    if (PK_RR_RAF) { cancelAnimationFrame(PK_RR_RAF); PK_RR_RAF = 0; }
    const draw = function (vals, merge) {
      window.Charts.render(el, pkRROption(d, vals), merge ? { notMerge: false } : {});
      el.__pkRRCur = vals.map(function (v) { return v.slice(); });
    };
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const same = toV.every(function (v, i) { return v.every(function (x, j) { return x === fromV[i][j]; }); });
    if (!anim || reduce || same || fromV[0].length !== toV[0].length) { draw(toV, false); return; }
    const t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    const dur = 600;
    const step = function () {
      if (!el.isConnected) { PK_RR_RAF = 0; return; }
      const now = (window.performance && performance.now) ? performance.now() : Date.now();
      const e = Math.min(1, (now - t0) / dur);
      draw(toV.map(function (v, i) { return v.map(function (x, j) { return fromV[i][j] + (x - fromV[i][j]) * e; }); }), true);
      PK_RR_RAF = e < 1 ? requestAnimationFrame(step) : 0;
    };
    PK_RR_RAF = requestAnimationFrame(step);
  }
  function pkRRPick(el, card) {
    const ps = pkPlayers(card);
    if (!ps.length) return;
    const F = PK_RR_F;
    if (el.hasAttribute('data-rrtrack')) F.track = el.getAttribute('data-rrtrack');
    else if (el.hasAttribute('data-rrscope')) F.scope = el.getAttribute('data-rrscope');
    else if (el.hasAttribute('data-rrgroup')) F.group = el.getAttribute('data-rrgroup');
    else if (el.hasAttribute('data-rrretired')) F.retired = !F.retired;
    pkRRPaint(card, ps, true);
  }
  /* 离开 PK 页时复位两套筛选（app.js 路由切换调用） */
  P.pkRadarReset = function () {
    PK_RADAR_F.evs = []; PK_RADAR_F.scope = 'world'; PK_RADAR_F.multi = false; PK_RADAR_F.track = 'all';
    PK_RR_F.track = 'all'; PK_RR_F.scope = 'world'; PK_RR_F.retired = false; PK_RR_F.group = 'all';
  };

  /* ================= 选手 PK ================= */
  P.pk = function (state) {
    const ids = state.pk || [];
    const ps = ids.map(function (id) { return M.ranked.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);

    let h = '<div class="page-head reveal"><h1>' + esc(t('pk.title')) + '</h1><p class="sub">' + esc(t('pk.sub')) + '</p></div>';

    h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('pk.pick')) + '</h2>' +
      '<span class="tiny muted" id="pkCount">' + ps.length + ' / 4</span></div>';
    h += '<div class="row" style="margin-bottom:10px">';
    h += '<input type="search" id="pkSearch" placeholder="' + esc(t('pk.pickPh')) + '" style="flex:1;min-width:160px">';
    h += '<button class="btn" id="pkClear">' + esc(t('pk.clear')) + '</button></div>';
    h += '<div id="pkResult" class="row" style="margin-bottom:10px"></div>';
    h += '<div class="row">' + ps.map(function (p) {
      return '<span class="tag acc pk-tag">' + avatar(p, 'sm') + esc(p.name) +
        ' <button class="expand-btn" data-pkrm="' + p.id + '" aria-label="remove">×</button></span>';
    }).join('') + '</div></div>';

    if (ps.length < 2) {
      h += '<div class="empty reveal">' + esc(t('pk.pick')) + '（' + ps.length + '/2）</div>';
      return h;
    }

    /* ★ 多人配色统一走 pkColors()（固定高区分度色板，按位次分配），
       两张雷达与下方所有对比图、概览卡颜色恒定一致。 */
    const colors = pkColors(ps);

    /* 选手概览：整齐的一行卡片，自动适配 2–4 人 */
    h += '<div class="pk-hero">';
    ps.forEach(function (p, i) { h += pkHeroCard(p, colors[i]); });
    h += '</div>';

    /* 逐项目五维分片 + 逐人 PB 分片：两张雷达的项目筛选 / 榜外有分都依赖它们 */
    if (window.GOAT && window.GOAT.loadSixEv) { try { window.GOAT.loadSixEv(); } catch (e) { } }
    rrEnsurePB();

    /* 图表区：统一两列网格，整齐简洁 */
    h += '<div class="pk-charts">';

    /* —— 五维雷达：与选手页同一套筛选（项目 / 区域 / 分组 / 多选），多人共用外环 —— */
    const pkSpec = pkRadarSpec(ps, colors);
    h += '<div class="card reveal pk-radar6" data-pids="' + esc(ps.map(function (p) { return p.id; }).join(',')) + '">';
    h += '<div class="card-head"><h2>' + esc(t('pk.radar')) + '</h2>' +
      radarCtlHTML(ps[0], PK_RADAR_F) + infoTip(t('pk.radar.d')) + '</div>';
    h += radarEvHTML(PK_RADAR_F);
    h += '<div class="cmp-radar-wrap">' + radarPresetHTML(PK_RADAR_F) +
      '<div class="pk-radar-wrap">' + ecBox('radar',
        { rows: pkSpec.rows, indicators: pkSpec.indicators },
        { max: pkSpec.max, radius: radarRadius(), center: radarCenter(), valueLabels: false, legend: true }, 380) +
      '</div></div>';
    h += '<p class="tiny muted pk-radar-note">' + esc(t('pk.radar.scopeNote')) + '</p></div>';

    /* —— 全项目排名雷达：与选手页同一套筛选，多人各一条 Kinch 序列 —— */
    const pkRR = pkRRSpec(ps);
    h += '<div class="card reveal pk-rank-radar" data-pids="' + esc(ps.map(function (p) { return p.id; }).join(',')) + '">';
    h += '<div class="card-head"><h2>' + esc(t('player.evRadar')) + '</h2>' +
      rrChipsHTML(ps[0], PK_RR_F) + infoTip(t('pk.radar.rr.d')) + '</div>';
    h += '<p class="tiny muted rr-note">' + esc(t('player.evRadar.note')) + '</p>';
    h += '<div class="rr-wrap"><div class="rr-chart">' + ecBox('radar',
      { rows: pkRR.rows, indicators: pkRR.indicators },
      { max: RR_MAX, radius: rrRadius(), shape: 'circle', splitNumber: 4, legend: true,
        valueLabels: false, startAngle: rrStartAngle(pkRR.n) }, rrHeight()) + '</div>' +
      pkRRListHTML(ps) + '</div>';
    h += '<p class="tiny muted pk-radar-note">' + esc(t('pk.radar.scopeNote')) + '</p></div>';

    /* —— 维度优势对比：五维加权贡献，谁在哪一维领先 —— */
    h += pkDimCompare(ps, colors);

    /* —— 项目优势地图：共同参赛项目上，谁更强 —— */
    h += pkEventCompare(ps, colors);

    /* —— 成就对比：纪录数 + 奖牌 / 参赛量 —— */
    h += pkAchievements(ps, colors);

    /* —— 生涯时间线（跨全宽；留在网格内让 grid-column:1/-1 生效） —— */
    h += pkLifeline(ps, colors);

    h += '</div>'; /* /.pk-charts */

    /* —— 胜负稳健性（仅两人有意义） —— */
    if (ps.length === 2) h += robustness(ps[0], ps[1], colors);

    return h;
  };

  /* 维度优势对比：五维加权贡献（维度分 × 权重）逐维对比。
     2 人用镜像 diverging（一眼看出谁在哪一维领先），3–4 人用并列 grouped 柱。 */
  function pkDimCompare(ps, colors) {
    let h = '<div class="card reveal"><div class="card-head"><h2>' + esc(t('pk.dims')) + '</h2>' + infoTip(t('pk.dims.d')) + '</div>';
    if (ps.length === 2) {
      const a = ps[0], b = ps[1];
      h += ecBox('diverging', MOD.map(function (k) {
        return { name: modName(k), d: [sixW()[k] * sixK(a, k), sixW()[k] * sixK(b, k)] };
      }), {
        series: [{ name: a.name, color: colors[0] }, { name: b.name, color: colors[1] }]
      }, MOD.length * 34 + 70);
      h += '<div class="legend"><span><i style="background:' + colors[0] + '"></i>' + esc(a.name) + '</span>' +
        '<span><i style="background:' + colors[1] + '"></i>' + esc(b.name) + '</span></div>';
    } else {
      h += ecBox('grouped', MOD.map(function (k) {
        return { name: modName(k), values: ps.map(function (p) { return sixW()[k] * sixK(p, k); }) };
      }), { series: ps.map(function (p, i) { return { name: p.name, color: colors[i] }; }) }, MOD.length * 30 + 90);
    }
    h += '</div>';
    return h;
  }

  /* 项目优势地图：取所有选手都参赛的项目（sixEv 交集），用每个项目五维小计 t 比较实力。
     这样无论两人项目重叠多寡，都能给出「谁在哪个项目更强」的真实对位。 */
  function pkEventCompare(ps, colors) {
    let shared = null;
    ps.forEach(function (p) {
      const arr = p.sixEv ? Object.keys(p.sixEv) : [];
      if (shared == null) shared = arr.slice();
      else shared = shared.filter(function (x) { return arr.indexOf(x) >= 0; });
    });
    const evs = shared || [];
    evs.sort(function (x, y) {
      const sx = ps.reduce(function (a, p) { return a + evT(p, x); }, 0);
      const sy = ps.reduce(function (a, p) { return a + evT(p, y); }, 0);
      return sy - sx;
    });
    const head = '<div class="card reveal"><div class="card-head"><h2>' + esc(t('pk.events')) + '</h2>' + infoTip(t('pk.events.d')) + '</div>';
    if (!evs.length) return head + '<p class="tiny muted" style="padding:18px 4px">' + esc(t('pk.events.none')) + '</p></div>';
    let h = head;
    if (ps.length === 2) {
      const a = ps[0], b = ps[1];
      h += ecBox('diverging', evs.map(function (ev) {
        return { name: evName(M.EV[ev]), d: [evT(a, ev), evT(b, ev)] };
      }), {
        series: [{ name: a.name, color: colors[0] }, { name: b.name, color: colors[1] }]
      }, evs.length * 30 + 90);
      h += '<div class="legend"><span><i style="background:' + colors[0] + '"></i>' + esc(a.name) + '</span>' +
        '<span><i style="background:' + colors[1] + '"></i>' + esc(b.name) + '</span></div>';
    } else {
      h += ecBox('grouped', evs.map(function (ev) {
        return { name: evName(M.EV[ev]), values: ps.map(function (p) { return evT(p, ev); }) };
      }), { series: ps.map(function (p, i) { return { name: p.name, color: colors[i] }; }) }, evs.length * 30 + 90);
    }
    return h + '</div>';
  }
  function evT(p, ev) { return (p.sixEv && p.sixEv[ev] && p.sixEv[ev][6]) || 0; }

  /* 成就对比：纪录数（WR/CR/NR）走分组柱；下方表格补充冠军、总领奖台与参赛量，每行高亮领先者。 */
  function pkAchievements(ps, colors) {
    let h = '<div class="card reveal"><div class="card-head"><h2>' + esc(t('pk.ach')) + '</h2>' + infoTip(t('pk.ach.d')) + '</div>';
    h += ecBox('grouped', [
      { name: t('col.wr'), values: ps.map(function (p) { return p.wr || 0; }) },
      { name: t('col.cr'), values: ps.map(function (p) { return p.cr || 0; }) },
      { name: t('col.nr'), values: ps.map(function (p) { return p.nr || 0; }) }
    ], { series: ps.map(function (p, i) { return { name: p.name, color: colors[i] }; }), label: true }, 220);
    const rows = [
      { k: 'pod.level.WC', v: function (p) { return podGoldCount(p, 'WC'); } },
      { k: 'pod.level.CC', v: function (p) { return podGoldCount(p, 'CC'); } },
      { k: 'pod.level.NC', v: function (p) { return podGoldCount(p, 'NC'); } },
      { k: 'stat.podiumTotal', v: function (p) { return M.stats(p).podiumTotal; } },
      { k: 'player.comps', v: function (p) { return p.comps; } },
      /* 世界前十年数优先读 T10Y（按年去重）。缺失时 months10 是跨项目×双轨
         累加的月数，直接 /12 会算出上百年的荒谬值，故按实际生涯年数封顶。 */
      { k: 'col.top10years', v: function (p) {
        if (window.T10Y && window.T10Y[p.wcaId] != null) return window.T10Y[p.wcaId];
        return Math.min(Math.max(0, (p.end || 0) - (p.start || 0) + 1), Math.round((p.months10 || 0) / 12));
      } },
      { k: 'player.events', v: function (p) { return p.events.length; } }
    ];
    const cols = '1.5fr repeat(' + ps.length + ',1fr)';
    h += '<div class="pk-ach-table">';
    h += '<div class="pk-ach-row pk-ach-head" style="grid-template-columns:' + cols + '"><span class="pk-ach-k">' + esc(t('pk.ach.more')) + '</span>' +
      ps.map(function (p, i) { return '<span class="pk-ach-v" style="color:' + colors[i] + '">' + esc(p.name) + '</span>'; }).join('') + '</div>';
    rows.forEach(function (r) {
      const vals = ps.map(r.v);
      const mx = Math.max.apply(null, vals);
      h += '<div class="pk-ach-row" style="grid-template-columns:' + cols + '"><span class="pk-ach-k">' + esc(t(r.k)) + '</span>';
      vals.forEach(function (v) {
        const lead = v === mx && mx > 0;
        h += '<span class="pk-ach-v' + (lead ? ' lead' : '') + '">' + U.num(v) + '</span>';
      });
      h += '</div>';
    });
    h += '</div></div>';
    return h;
  }

  /* 生涯时间线：各选手活跃年份（start–end）相对位置，重叠区间即同时代竞技。 */
  function pkLifeline(ps, colors) {
    let minY = Infinity, maxY = -Infinity;
    ps.forEach(function (p) { if (p.start < minY) minY = p.start; if (p.end > maxY) maxY = p.end; });
    if (!isFinite(minY)) { minY = 2004; maxY = 2026; }
    minY = Math.floor(minY / 2) * 2;
    maxY = Math.ceil(maxY / 2) * 2;
    const span = Math.max(1, maxY - minY);
    let h = '<div class="card reveal" style="grid-column:1/-1"><div class="card-head"><h2>' + esc(t('pk.life')) + '</h2>' + infoTip(t('pk.life.d')) + '</div>';
    h += '<div class="pk-life">';
    const step = Math.max(2, Math.round(span / 8 / 2) * 2);
    const ticks = [];
    for (let y = minY; y < maxY; y += step) ticks.push(y);
    ticks.push(maxY);
    h += '<div class="pk-life-axis">';
    ticks.forEach(function (y) {
      const left = (y - minY) / span * 100;
      h += '<span class="pk-life-tick" style="left:' + left + '%">' + y + '</span>';
    });
    h += '</div>';
    ps.forEach(function (p, i) {
      const L = (p.start - minY) / span * 100;
      const W = Math.max(1.5, (p.end - p.start) / span * 100);
      h += '<div class="pk-life-row"><span class="pk-life-name"><i style="background:' + colors[i] + '"></i>' +
        esc(p.name) + ' <b>' + p.start + '–' + p.end + '</b></span>' +
        '<div class="pk-life-track"><div class="pk-life-bar" style="left:' + L + '%;width:' + W + '%;background:' + colors[i] + '" title="' + p.start + '–' + p.end + '"></div></div></div>';
    });
    h += '</div></div>';
    return h;
  }

  /* 选手概览卡（PK 页顶部一排，自动适配 2–4 人） */
  function pkHeroCard(p, color) {
    const sc = scoreOf(p);
    let h = '<div class="pk-hero-card reveal" style="--pkc:' + color + '">';
    h += '<div class="pk-hero-head">' +
      '<div class="pk-hero-id"><h3>' + esc(p.nameZh || p.name) + '</h3>' +
      '<div class="row" style="gap:6px;margin-top:3px">' + flag(p.country) + '<span class="tiny muted">' + esc(countryName(p.country)) + '</span>' +
      '<span class="tiny muted">' + (p.gender === 'F' ? t('f.gender.f') : t('f.gender.m')) + '</span></div></div>' +
      '<div class="pk-hero-score"><b>' + U.fmt(sc.overall, 2) + '</b><span>' + esc(t('rank.tab.overall')) + '</span></div>';
    h += '</div>';
    const keys = [['col.wr', p.wr], ['col.wc', p.wcGold], ['player.events', p.events.length],
      ['player.comps', p.comps], ['m4.name', U.fmt(sixK(p, 'm4'), 2)], ['m5.name', U.fmt(sixK(p, 'm5'), 2)]];
    h += '<div class="pk-hero-stats">';
    keys.forEach(function (s) {
      h += '<div class="pk-hero-stat"><span class="hk">' + esc(t(s[0])) + '</span><span class="hv">' + s[1] + '</span></div>';
    });
    h += '</div>';
    h += '<button class="btn" data-pkrm="' + p.id + '" style="width:100%;margin-top:12px">' + esc(t('pk.remove')) + '</button>';
    h += '</div>';
    return h;
  }

  function robustness(a, b, colors) {
    const w = Pm.weights();
    const sa = scoreOf(a), sb = scoreOf(b);
    const la = Math.log(Math.max(sa.overall, .01)), lb = Math.log(Math.max(sb.overall, .01));
    const winner = sa.overall >= sb.overall ? a : b;
    const loser = sa.overall >= sb.overall ? b : a;
    const gap = Math.abs(la - lb);
    const prob = Math.max(0.5, Math.min(0.995, 0.5 + gap * 0.95));

    let h = '<div class="grid grid-2">';
    h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('pk.robust')) + '</h2>' + infoTip(t('pk.robust.d')) + '</div>';
    /* gauge 的刻度是 0–100 且 detail 自带 % 后缀，传 0–1 概率会显示成 0.9%、指针归零 */
    h += ecBox('gauge', prob * 100, {}, 220);
    h += '<p class="tiny muted" style="text-align:center">' + esc(winner.name) + ' ' + esc(t('pk.win')) + ' · ' +
      U.fmt(Math.max(sa.overall, sb.overall), 2) + ' vs ' + U.fmt(Math.min(sa.overall, sb.overall), 2) + '</p>';
    h += '</div>';

    h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('pk.flip')) + '</h2>' + infoTip(t('pk.flip.d')) + '</div>';
    h += '<div class="flip-list">';
    MOD.forEach(function (k) {
      const dA = sixK(a, k), dB = sixK(b, k);
      const dj = (winner === a ? dA - dB : dB - dA);
      let S = 0;
      MOD.forEach(function (kk) { if (kk !== k) S += w[kk] * (winner === a ? sixK(a, kk) - sixK(b, kk) : sixK(b, kk) - sixK(a, kk)); });
      const den = dj * (1 - w[k]) - S;
      let x = den !== 0 ? -S / den : NaN;
      let verdict, cls = 'flip-ok';
      if (isNaN(x) || x < 0 || x > 0.95) { verdict = '<span class="muted">' + esc(t('ui.coming')) + '</span>'; cls = 'flip-no'; }
      else verdict = '<b>' + Math.round(x * 100) + '%</b><span class="tiny muted"> ← ' + Math.round(w[k] * 100) + '%</span>';
      h += '<div class="flip-row ' + cls + '"><span class="bk-name"><i style="background:' + MODC[k] + '"></i>' + esc(modName(k)) + '</span>' +
        '<span class="flip-bar"><i style="width:' + (cls === 'flip-ok' ? Math.min(100, x * 100) : 0) + '%;background:' + MODC[k] + '"></i></span>' +
        '<span class="flip-v">' + verdict + '</span></div>';
    });
    h += '</div></div></div>';
    return h;
  }

  /* 明细 body 懒渲染：由 app.js 在展开时调用 */
  P.achBody = function (pid, kind, idx) {
    const p = M.ranked.filter(function (x) { return x.id === pid; })[0];
    if (!p) return '';
    M.ensureDetail(p);
    if (kind === 'rec') {
      const r = p.records[idx];
      return r ? recBody(r, p) : '';
    }
    const r2 = p.podiums[idx];
    return r2 ? podBody(r2) : '';
  };
})();
