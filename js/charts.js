/* ============================================================
   charts.js — ECharts 封装（主题取色 / 自适应 / 动画 / 懒挂载）
   用法：容器内放置 <div class="ec" data-ec="{...}"></div>，由 Charts.mount() 统一渲染
   或：Charts.render(el, option)
   ============================================================ */
(function () {
  const has = function () { return !!window.echarts; };
  let palette = null;
  /* ★ 2026-11-06 第五轮：图形描边一律不再取主题背景色 T.elev。
     浅色主题 --bg-elev = #ffffff，于是每个竞速条 / 泳道段 / 饼图扇区 / 折线圆点
     外都有一圈 1~2px 纯白环；深色主题下它是 #151b24，几乎看不见。
     主题切换时 crossFadeCharts 会把「切换前的旧 canvas 位图」(.theme-ghost) 以
     opacity 1→0 盖在刚用新配色重绘的深色图表上淡出 630ms —— 旧位图里的白环
     在深色背景上就变成用户截图里「每条分数条一圈白边、随后消失」。VT 的
     old(root) 整页快照同理。CDP 探针实测浅→深那张旧位图有 18807 个近纯白像素，
     亮线行 52/77/87/112/122/147… 与用户截图逐行吻合。
     修法：条形 / 段形描边改成与自身填充同色（边缘依旧实，但任何主题下都不亮），
     扇区 / 圆点需要分隔时用主题无关的低对比中性色 EDGE。 */
  const EDGE = 'rgba(80,96,116,.30)';
  /* ★ 2026-12-14：雷达分环底色同样不许取主题背景色 T.soft（--bg-soft）。
     同一类坑、更大的面积：浅色主题 #eef2f7 是近白，雷达的分环扇区占了画布 60%+；
     切到深色时图表是 canvas，重绘要等圆形扩散结束（deferCharts）才发生，
     于是那 490ms 里深色页面上顶着一张「白色雷达」，用户截图里就是大块反差色。
     半透明中性色一次解决两个方向：白底上 1−α 混成 #edf0f2（与旧值几乎无色差），
     深色底 #151b24 上混成 #1b222c（正是深色主题 --bg-soft 的观感）——
     画布内容因此与主题解耦，切换期间新旧两版像素一致，不靠重绘时机遮丑。 */
  const AREA_SOFT = 'rgba(80,96,116,.10)';

  function cssVar(name, fb) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fb;
    } catch (e) { return fb; }
  }
  /* ECharts 渲染在 canvas 上，无法解析 CSS 变量；凡是 'var(--x)' 都需先解析为真实色值 */
  function resolveColor(c) {
    if (typeof c === 'string' && c.indexOf('var(') === 0) return cssVar(c.slice(4, -1).trim(), '#888');
    return c;
  }
  function resolveDeep(obj) {
    if (Array.isArray(obj)) { for (let i = 0; i < obj.length; i++) obj[i] = resolveDeep(obj[i]); }
    else if (obj && typeof obj === 'object') {
      for (const k in obj) {
        if ((k === 'color' || k === 'borderColor' || k === 'lineStyle' || k === 'areaStyle' || k === 'itemStyle') && typeof obj[k] === 'string' && obj[k].indexOf('var(') === 0) {
          obj[k] = resolveColor(obj[k]);
        } else if (k === 'lineStyle' || k === 'areaStyle' || k === 'itemStyle') {
          obj[k] = resolveDeep(obj[k]);
        } else if (typeof obj[k] === 'string' && obj[k].indexOf('var(') === 0) {
          obj[k] = resolveColor(obj[k]);
        } else if (obj[k] && typeof obj[k] === 'object') {
          obj[k] = resolveDeep(obj[k]);
        }
      }
    }
    return obj;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  /* 「第 {n} 名」这类模板填充：文案由 pages-extra 经 setLaneI18n 注入（中英各一套） */
  function fillTpl(tpl, o) {
    return String(tpl == null ? '' : tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return (o && o[k] != null) ? String(o[k]) : '';
    });
  }
  function theme() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      dark: dark,
      text: cssVar('--text', '#151a21'),
      text2: cssVar('--text-2', '#5a6675'),
      text3: cssVar('--text-3', '#5c6875'),
      border: cssVar('--border', '#e0e6ee'),
      border2: cssVar('--border-2', '#c7d0dc'),
      bg: cssVar('--bg', '#f5f7fa'),
      elev: cssVar('--bg-elev', '#fff'),
      soft: cssVar('--bg-soft', '#eef1f6'),
      accent: cssVar('--accent', '#2f6feb'),
      m: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'].map(function (k) { return cssVar('--' + k, '#888'); })
    };
  }
  function pal() { if (!palette) palette = theme(); return palette; }
  function refreshPalette() { palette = null; }

  function base(opts) {
    opts = opts || {};
    const T = pal();
    return {
      animation: true,
      animationDuration: opts.duration == null ? 720 : opts.duration,
      animationEasing: 'cubicOut',
      animationDelay: function (idx) { return opts.stagger ? idx * (opts.stagger) : idx * 18; },
      textStyle: { fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",Roboto,Helvetica,Arial,sans-serif' },
      tooltip: {
        confine: true,
        backgroundColor: T.elev, borderColor: T.border, borderWidth: 1,
        textStyle: { color: T.text, fontSize: 12 },
        extraCssText: 'box-shadow:0 6px 20px rgba(0,0,0,.14);border-radius:10px;padding:8px 10px;'
      },
      color: opts.colors || T.m.concat([T.accent])
    };
  }

  /* ---------- 悬浮框统一「贴在光标正上方」 ---------- */
  /* 2026-11-01 用户要求：纪录持有图与分数竞速图的 tooltip 都要浮在鼠标上方，
     允许越出图表顶层（不再被 confine 关回图内），但**绝不允许压住鼠标**。
     ★ 坑：position(point,…) 的 point 是「相对图表容器」的坐标，而边界判断要的是视口坐标，
       混用会让它永远判成「上方放不下」、反而把弹窗盖到光标上 —— 所以先换算再算，算完换回去。 */
  function tipPos(point, params, dom, rect, size) {
    /* 尺寸优先量真实 DOM：size.contentSize 没算上内边距 / 边框，小弹窗上会差十几像素，
       于是「上方」算出来的位置其实还压着光标。 */
    let cw = (size && size.contentSize ? size.contentSize[0] : 200);
    let ch = (size && size.contentSize ? size.contentSize[1] : 80);
    try {
      if (dom && dom.offsetHeight > 0) { cw = dom.offsetWidth; ch = dom.offsetHeight; }
    } catch (e) { }
    let ox = 0, oy = 0;
    try {
      const host = dom && dom.parentNode;
      if (host && host.getBoundingClientRect) {
        const hr = host.getBoundingClientRect();
        ox = hr.left; oy = hr.top;
      }
    } catch (e) { }
    const de = document.documentElement || {};
    const vw = de.clientWidth || window.innerWidth || 800;
    const vh = de.clientHeight || window.innerHeight || 600;
    /* 顶部安全线：顶栏是 position:sticky + z-index，弹窗一旦钻到它下面就会被盖住半截。
       允许越出图表顶层，但不能越到顶栏下面去。 */
    let safeTop = 6;
    try {
      const tb = document.querySelector('.topbar');
      if (tb) {
        const tr = tb.getBoundingClientRect();
        if (tr.top <= 0.5) safeTop = Math.max(6, Math.round(tr.bottom + 6));
      }
    } catch (e) { }
    const px = point[0] + ox, py = point[1] + oy;
    let x = px - cw / 2;
    x = Math.max(6, Math.min(x, vw - cw - 6));
    /* 先试光标上方；顶部放不下才翻到下方（并留 18px 让开鼠标） */
    let y = py - ch - 16;
    if (y < safeTop) y = py + 18;
    if (y + ch > vh - 6) y = Math.max(safeTop, vh - ch - 6);
    return [Math.round(x - ox), Math.round(y - oy)];
  }

  function axisCommon() {
    const T = pal();
    return {
      /* 轴线同样不取 T.border：浅色主题下 #e2e8f0 在旧位图里是一条贯穿全宽
         的近白长线，交叉淡化时会在深色背景上留一道亮横线（探针 y=30/1232px）。
         换成主题无关的 EDGE 后，快照里只剩条内白字与国旗这些正常内容。 */
      axisLine: { lineStyle: { color: EDGE } },
      axisTick: { show: false },
      axisLabel: { color: T.text3, fontSize: 11 },
      splitLine: { lineStyle: { color: EDGE, type: 'dashed' } }
    };
  }

  /* ★ 2026-11-07 全站自查：图表生命周期收敛为「一个全局 resize + 一个共享 RO」。
     旧实现每渲染一张图就 window.addEventListener('resize') 一次、并给每个 .ec
     节点新建一个 ResizeObserver（闭包强引用 inst）。app.js 的 render() 会用
     view.innerHTML 换掉整页节点，旧节点上的监听 / RO / ECharts 实例从不释放：
     CDP DOMDebugger 实测走 4 轮路由往返，window resize 监听 1→22、最终 40，
     mousemove / mouseup 各 0→9，随时间单调增长。
     现在：resize 只绑一次并遍历「当前文档里」的实例；RO 全局共享且对已脱离
     文档的节点自动 unobserve；disposeWithin() 在 innerHTML 替换前显式回收旧实例。 */
  let sharedRO = null, globalResizeBound = false;
  function resizeAll() {
    if (!has()) return;
    const nodes = document.querySelectorAll('.ec,#tlChart');
    Array.prototype.forEach.call(nodes, function (el) {
      try { const i = window.echarts.getInstanceByDom(el); if (i) i.resize(); } catch (e) { /* 单图失败不影响其余 */ }
    });
  }
  function observeOne(el) {
    if (!window.ResizeObserver) return;
    if (!sharedRO) {
      sharedRO = new window.ResizeObserver(function (entries) {
        for (let j = 0; j < entries.length; j++) {
          const target = entries[j].target;
          /* 节点已被 innerHTML 换掉：立刻停止观察，别让 RO 继续强引用旧 DOM */
          if (!target.isConnected) { try { sharedRO.unobserve(target); } catch (e) { } continue; }
          try { const i = window.echarts.getInstanceByDom(target); if (i) i.resize(); } catch (e) { }
        }
      });
    }
    try { sharedRO.observe(el); } catch (e) { }
  }
  /* 在父容器被替换前调用：释放旧 ECharts 实例并停止观察，避免 zrender 动画帧常驻 */
  function disposeWithin(root) {
    if (!root || !has()) return;
    const nodes = root.querySelectorAll ? root.querySelectorAll('.ec,#tlChart') : [];
    Array.prototype.forEach.call(nodes, function (el) {
      if (sharedRO) { try { sharedRO.unobserve(el); } catch (e) { } }
      try {
        const i = window.echarts.getInstanceByDom(el);
        if (i) i.dispose();
      } catch (e) { }
      el.__ecSpec = null;
    });
  }

  /* ---------- 通用渲染 ---------- */
  function render(el, option, opts) {
    opts = opts || {};
    if (!el || !has()) return null;
    let inst = null;
    try { inst = window.echarts.getInstanceByDom(el); } catch (e) { }
    if (!inst) {
      /* init 也可能失败（容器被销毁 / 非法尺寸），不要让它把整页渲染带崩 */
      try { inst = window.echarts.init(el, null, { renderer: 'canvas' }); } catch (e) { inst = null; }
    }
    if (!inst) return null;
    const notMerge = opts.notMerge !== false; /* 默认整图替换；仅当显式 notMerge:false 时做增量合并 */
    /* 五维雷达入场生长：builder 把 series data 预置为全 0、真实值挂在 __growData 上。
       ⚠ 不能只靠 ECharts 的 setOption 补间：radar 在 data 更新时只给 symbol 做补间，
         line / area 会直接跳到终值，看起来就是「只有点在扩散、五边形没扩散」。
       这里改为 rAF 逐帧插值整个 series data 并关掉 ECharts 自身动画，
       每帧都重新画出完整的线 + 面 + 点，五边形从中心整体展开。
       进度按 growKey 记在 window.__ecGrowState 里，DOM 重建时沿用同一 t0 续播。 */
    const grow = option.__growData;
    const growMs = option.__growMs || 1900;
    const growKey = option.__growKey || '';
    if (grow) { delete option.__growData; delete option.__growMs; delete option.__growKey; }

    /* ⚠ 关键：setOption 之前必须先把序列压成「当前动画进度」的值。
       旧实现直接把真实值交给 setOption，浏览器会先合成一帧完整五边形，
       rAF 才开始插值 → 视觉上就是「闪现一下又缩回去长大」。
       动画进度用全局状态表（growKey → 起始时刻）记录，而不是「播过/没播过」的布尔：
       首屏数据分片合并会 GOAT.render(true) 重建 DOM，新元素拿不到 el.__ecGrown，
       若按布尔守卫直接落终值，动画就被拦腰截断（线上表现为闪一下定住）。
       现在新实例沿用同一个 t0，从当前进度无缝续播，既不断档也不重播。 */
    const clock = (typeof performance !== 'undefined' && performance.now) ? performance : Date;
    const GS = (window.__ecGrowState = window.__ecGrowState || {});
    let gs = null;
    if (grow) {
      const gk = growKey || ('el:' + (el.__ecGrowSeq = el.__ecGrowSeq || (window.__ecGrowSeq = (window.__ecGrowSeq || 0) + 1)));
      gs = GS[gk];
      if (!gs) { gs = GS[gk] = { t0: clock.now(), done: false }; }
    }
    const easeIO = function (p) {
      /* cubicInOut：起步与收尾都慢，扩散过程更均匀、更容易看清五边形长大 */
      return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    };
    const atProgress = function (e) {
      return grow.map(function (r) {
        return Object.assign({}, r, { value: r.value.map(function (v) { return Math.round(v * e * 100) / 100; }) });
      });
    };
    if (grow) {
      const p0 = gs.done ? 1 : Math.min(1, (clock.now() - gs.t0) / growMs);
      if (p0 >= 1) gs.done = true;
      try { option.series[0].data = atProgress(gs.done ? 1 : easeIO(p0)); } catch (e) { /* ignore */ }
    }
    inst.setOption(option, notMerge);
    if (grow && !gs.done) {
      const frames = atProgress(0);
      const step = function () {
        if (!el.isConnected) return;
        try {
          if (inst.isDisposed && inst.isDisposed()) return;
          const p = Math.min(1, (clock.now() - gs.t0) / growMs);
          const e = easeIO(p);
          frames.forEach(function (fr, i) {
            fr.value = grow[i].value.map(function (v) { return Math.round(v * e * 100) / 100; });
          });
          inst.setOption({ series: [{ data: frames }] }, false);
          if (p >= 1) { gs.done = true; return; }
          requestAnimationFrame(step);
        } catch (err) { /* 容器已被 dispose */ }
      };
      requestAnimationFrame(step);
    }
    /* 容器在初始化时若尚不可见（宽高为 0，例如刚切到该视图 / 父级布局未稳定），
       首帧会画出一张 0 尺寸的空白图。下一帧补一次 resize，让图表按真实尺寸重绘，
       避免「图表区域空白、需手动缩放窗口才出现」这类问题。 */
    if ((!el.clientWidth && !el.offsetWidth) || (!el.clientHeight && !el.offsetHeight)) {
      requestAnimationFrame(function () { try { inst.resize(); } catch (e) { } });
    }
    /* 尺寸变化（含从隐藏变可见）时自动重绘一次：仅靠 window.resize 兜不住 Tab / 视图切换。
       共享 RO + 单一全局 resize，不再为每张图各留一条永不释放的监听。 */
    observeOne(el);
    if (!globalResizeBound) {
      globalResizeBound = true;
      window.addEventListener('resize', resizeAll, { passive: true });
    }
    return inst;
  }

  /* ---------- 堆叠条：模块构成 ---------- */
  function stacked(items, opts) {
    opts = opts || {};
    const T = pal();
    const cats = items.map(function (d) { return d.name; });
    const series = (opts.series || []).map(function (s, i) {
      return {
        name: s.name, type: 'bar', stack: 'total',
        barMaxWidth: 26,
        itemStyle: { color: s.color || T.m[i % 7], borderRadius: [0, 0, 0, 0] },
        emphasis: { focus: 'series' },
        data: items.map(function (d) { return round(d.values[i]); })
      };
    });
    return Object.assign(base({ stagger: 22 }), {
      grid: { left: 8, right: 12, top: 10, bottom: 4, containLabel: true },
      xAxis: Object.assign({ type: 'value', max: opts.max || 100 }, axisCommon(), { splitLine: { lineStyle: { color: EDGE, type: 'dashed' } } }),
      yAxis: Object.assign({ type: 'category', data: cats, inverse: true }, axisCommon(), { splitLine: { show: false } }),
      tooltip: Object.assign({ trigger: 'axis', axisPointer: { type: 'shadow' } }, base().tooltip),
      legend: { show: !!opts.legend, data: (opts.series || []).map(function (s) { return s.name; }), textStyle: { color: T.text2, fontSize: 11 }, bottom: 0, itemWidth: 10, itemHeight: 10 },
      series: series
    });
  }

  /* ---------- 分组柱（多序列并列，PK 对位用） ----------
     items：[{ name, values:[v0,v1,...] }]，values 与各序列一一对应；
     opts.series：[{ name, color }]。
     与 stacked 的区别：stacked 把多序列累加成一柱（看构成），grouped 把多序列
     并排成一组（看「同口径下谁更高」），正是 PK 对位要的表达。 */
  function grouped(items, opts) {
    opts = opts || {};
    const T = pal();
    const cats = items.map(function (d) { return d.name; });
    const series = (opts.series || []).map(function (s, i) {
      return {
        name: s.name, type: 'bar', barGap: '14%', barCategoryGap: '34%', barMaxWidth: 26,
        itemStyle: { color: s.color || T.m[i % 7], borderRadius: [3, 3, 0, 0] },
        emphasis: { focus: 'series' },
        label: opts.label ? {
          show: true, position: 'top', color: T.text3, fontSize: 10,
          formatter: function (p) { return round(p.value, 0); }
        } : undefined,
        data: items.map(function (d) { return round(d.values[i]); })
      };
    });
    return Object.assign(base({ stagger: 18 }), {
      grid: { left: 8, right: 12, top: opts.legend === false ? 10 : 30, bottom: 6, containLabel: true },
      xAxis: Object.assign({ type: 'category', data: cats, boundaryGap: true }, axisCommon(), {
        splitLine: { show: false },
        axisLabel: { color: T.text3, fontSize: 11, interval: 0, rotate: opts.rotate || 0 }
      }),
      yAxis: Object.assign({ type: 'value', min: 0 }, axisCommon()),
      tooltip: Object.assign({ trigger: 'axis', axisPointer: { type: 'shadow' } }, base().tooltip),
      legend: { show: opts.legend !== false, data: (opts.series || []).map(function (s) { return s.name; }), textStyle: { color: T.text2, fontSize: 11 }, top: 0, itemWidth: 10, itemHeight: 10 },
      series: series
    });
  }

  /* ---------- 瀑布式贡献条（选手页） ---------- */
  function waterfall(items, opts) {
    const T = pal();
    const base0 = [], up = [], down = [];
    let acc = 0, total = 0;
    items.forEach(function (d) { total += d.value; });
    items.forEach(function (d) {
      if (d.value >= 0) { base0.push(round(acc)); up.push(round(d.value)); down.push('-'); acc += d.value; }
      else { acc += d.value; base0.push(round(acc)); up.push('-'); down.push(round(-d.value)); }
    });
    return Object.assign(base({ stagger: 60 }), {
      grid: { left: 8, right: 16, top: 10, bottom: 22, containLabel: true },
      xAxis: Object.assign({ type: 'category', data: items.map(function (d) { return d.name; }) }, axisCommon(), { splitLine: { show: false } }),
      yAxis: Object.assign({ type: 'value' }, axisCommon()),
      tooltip: Object.assign({ trigger: 'axis', axisPointer: { type: 'shadow' } }, base().tooltip),
      series: [
        { name: '', type: 'bar', stack: 'w', itemStyle: { color: 'transparent' }, silent: true, data: base0, barMaxWidth: 34 },
        {
          name: opts.name || '', type: 'bar', stack: 'w', barMaxWidth: 34,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: items.map(function (d, i) { return { value: up[i] === '-' ? '-' : up[i], itemStyle: { color: d.color || T.m[i % 7] } }; })
        }
      ]
    });
  }

  /* ---------- 环形图 ---------- */
  function donut(items, opts) {
    opts = opts || {};
    const T = pal();
    return Object.assign(base({ stagger: 60 }), {
      tooltip: Object.assign({ trigger: 'item', formatter: '{b}: {c} ({d}%)' }, base().tooltip),
      legend: { show: !!opts.legend, orient: 'vertical', right: 4, top: 'middle', textStyle: { color: T.text2, fontSize: 11.5 }, itemWidth: 10, itemHeight: 10 },
      series: [{
        type: 'pie', radius: opts.radius || ['52%', '76%'], center: opts.center || ['50%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: EDGE, borderWidth: 2, borderRadius: 4 },
        label: { show: !!opts.label, color: T.text2, fontSize: 11, formatter: '{b}\n{d}%' },
        labelLine: { show: !!opts.label },
        emphasis: { scale: true, scaleSize: 6, itemStyle: { shadowBlur: 12, shadowColor: 'rgba(0,0,0,.2)' } },
        data: items.map(function (d) { return { name: d.name, value: round(d.value), itemStyle: { color: d.color } }; })
      }]
    });
  }

  /* ---------- 雷达 ---------- */
  /* 雷达超分映射（2026-12-18 定稿）：图表层与选手页过渡动画共用同一套对数刻度。
     r = 真实分 / 外环满分（该维第 10 名）。r≤1 线性画到 r；r>1 用
       d = 1 + LOG_CAP · ln(r) / ln(LOG_REF)
     · 2 倍 → 1.16（旧线性只画 1.075，超一倍几乎看不出）；4 倍 → 1.32；
       7 倍 → 1.45（与旧封顶值相同，画布/圆心无需调整）。
     · 超过 7 倍继续单调增长、不再一刀切封顶 —— 顶尖选手之间始终可区分。
     LOG_MAX=1.6 仅是画布保护（约 13 倍才触发，远超当前榜首的 6.5 倍）：
     桌面 radius 66% + center 58% 时 d=1.6 的顶点仍在画布内，不会越界。
     ★ 两处映射必须共用本函数：以前 charts.js 的 capAt/overScale 与
       pages-player.js 的 R_CAP/R_OVER 各存一份，改一处忘一处就会出现
       「动画终点与静止图形不一致」的闪跳。 */
  const LOG_CAP = 0.45, LOG_REF = 7, LOG_MAX = 1.6;
  function radarRatio(v, mx) {
    mx = Number(mx) || 1;
    const r = (Number(v) || 0) / mx;
    if (r <= 1) return Math.max(0, r);
    return Math.min(LOG_MAX, 1 + LOG_CAP * Math.log(r) / Math.log(LOG_REF));
  }
  function radarRatioInv(d, mx) {
    mx = Number(mx) || 1;
    d = Number(d) || 0;
    if (d <= 1) return d * mx;
    return Math.exp((d - 1) * Math.log(LOG_REF) / LOG_CAP) * mx;
  }

  function radar(data, opts) {
    /* 兼容两种调用：ecBox('radar', { rows, indicators }, opts) 与旧式 radar(rows, indicators, opts) */
    opts = opts || {};
    const T = pal();
    const rows = data && data.rows ? data.rows : data;
    const indicators = data && data.indicators ? data.indicators : opts.indicators || [];
    /* 逐轴满分：opts.max 可以是数字（所有轴同一个满分），也可以是数组（每轴各一个）。
       五维维度分是「Σ_项目 归一分」，天然可以远大于 1000（Feliks 的 M3 = 5640），
       所以再用同一个 1000 当满分会让图形整个冲出图表 —— 满分必须逐轴给。 */
    const maxArr = Array.isArray(opts.max) ? opts.max : null;
    const maxOne = maxArr ? 0 : (opts.max || 100);
    /* 超满分映射走 radarRatio 对数刻度（见上方定义）：r≤1 线性、r>1 对数、
       不再按旧的 7 倍一刀切封顶（仅保留 LOG_MAX 画布保护）。
       opts.capAt/overScale 是旧线性方案的残留，已忽略，仅为兼容旧调用名。 */
    /* ★ 2026-11-29：单序列雷达（选手页「横向对比」）把每个维度的真实分数
       标到轴名第二行，用户不用悬停也能读到数值。多序列时会给不出「一条」
       分数（PK 页四人对比），所以只在 rows.length === 1 时生效。 */
    const vals = (opts.valueLabels && rows.length === 1)
      ? rows[0].values.map(function (v) { return Number(v) || 0; })
      : null;
    /* 分数取一位小数：维度分动辄四位数，抹成整数会丢掉「1992 还是 1997」的差别，
       两位小数又太长、会把轴名挤成两行压在图形上。 */
    function shortNum(v) {
      const n = Number(v) || 0;
      return n >= 100 ? n.toFixed(1) : n.toFixed(2);
    }
    /* 分数跟在维度名同一行（不是第二行）：雷达的轴名是按「整块文本」贴在轴端，
       两行文本在上下两根轴会让第一行压到多边形顶点上。
       另外给左右两根轴各垫两个空格：轴名是从轴端**向外**排的，
       顶点刚好落在最外环时（榜首选手常态），文字会紧贴甚至压到多边形边线。 */
    const axisNameOf = function (n, i) {
      if (!vals) return n;
      const ang = (-90 + i * 360 / Math.max(1, indicators.length)) * Math.PI / 180;
      const c = Math.cos(ang);
      const padL = c > 0.35 ? '  ' : '';
      const padR = c < -0.35 ? '  ' : '';
      /* 2026-12-18：轴外侧同时标「真实分 ×相对外环倍数」。倍数与对数映射同源，
         读者能直接从标注看出超了多少，不必靠被压缩的顶点去猜比例。
         未超标（r≤1）时只标真实分，避免 ×0.8 这种无意义的噪声。 */
      const mx = maxArr ? (maxArr[i] || 1) : maxOne;
      const times = vals[i] / mx;
      const label = shortNum(vals[i]) + (times > 1.001 ? ' ×' + times.toFixed(1) : '');
      return padL + n + '  ' + label + padR;
    };
    const mk = rows.map(function (r) {
      const real = r.values.map(function (v) { return Number(v) || 0; });
      const capped = real.map(function (v, i) {
        const mx = maxArr ? (maxArr[i] || 1) : maxOne;
        return round(mx * radarRatio(v, mx));
      });
      return {
        name: r.name, value: capped, real: real,
        itemStyle: { color: r.color }, lineStyle: { color: r.color }, areaStyle: { color: r.color }
      };
    });
    const option = Object.assign(base({ duration: 620 }), {
      /* 悬浮框显示**真实值**（不是封顶后的值），否则读到的数字是假的 */
      tooltip: Object.assign({
        trigger: 'item',
        formatter: function (p) {
          const r = mk[p.dataIndex];
          if (!r) return '';
          const vs = r.real || r.value;
          let s = '<b>' + esc(r.name) + '</b>';
          indicators.forEach(function (n, i) {
            const mx = maxArr ? (maxArr[i] || 1) : maxOne;
            s += '<br/>' + esc(String(n)) + '：' + f2(vs[i]) +
              (vs[i] > mx ? ' <span style="opacity:.7">（外环 = 该维第 10 名 ' + f2(mx) + '，是外环的 ' +
                (vs[i] / mx).toFixed(1) + ' 倍；超环部分按对数刻度显示，仍可区分高低）</span>' : '');
          });
          return s;
        }
      }, base().tooltip),
      /* 图例默认显示（PK 页多人对比需要）；单人页面传 legend:false 关掉——
         只有一个选手名时图例纯属冗余，还会占掉底部一圈空间，让五边形无法做大。 */
      legend: {
        show: opts.legend !== false, bottom: 0,
        textStyle: { color: T.text2, fontSize: 11.5 }, itemWidth: 12, itemHeight: 8,
        data: rows.map(function (r) { return r.name; })
      },
      radar: {
        /* 有图例时中心略上移给图例让位；无图例则居中，五边形可用满整个容器。
           选手页首屏雷达传 center 把圆心下移：桌面画布紧贴上方项目图标条，
           超满分顶点 + 顶部轴名会顶到图标栏，下移后完整落在画布内。 */
        center: opts.center || (opts.legend === false ? ['50%', '50%'] : ['50%', '48%']),
        radius: opts.radius || '62%',
        /* 圆形底图（21 轴的全项目排名雷达用）：21 轴的多边形会被切成一圈细碎折线，
           圆形的分环更清楚，也更容易看出「某一项凹得很深」。默认仍是多边形。 */
        shape: opts.shape || 'polygon',
        /* 分环数：五维用默认 5 环；21 轴排名雷达只有 0–100 一档尺度，4 环更干净 */
        splitNumber: opts.splitNumber || 5,
        /* 起始角（度）。ECharts 默认 90 = 12 点、indicator 逆时针铺开；
           全项目雷达要靠它把「反序后的数组」旋转成顺时针读法（见 pages-player 的
           rrStartAngle）。没传就不写，保持默认。 */
        startAngle: opts.startAngle == null ? 90 : opts.startAngle,
        indicator: indicators.map(function (n, i) {
          return { name: axisNameOf(n, i), max: maxArr ? (maxArr[i] || 1) : maxOne, color: T.text2 };
        }),
        axisName: { color: T.text2, fontSize: 11.5 },
        splitLine: { lineStyle: { color: EDGE } },
        splitArea: { areaStyle: { color: [AREA_SOFT, 'transparent'] } },
        axisLine: { lineStyle: { color: EDGE } }
      },
      series: [{
        type: 'radar', symbolSize: 5,
        areaStyle: { opacity: 0.16 },
        lineStyle: { width: 2 },
        emphasis: { lineStyle: { width: 3 } },
        data: mk
      }]
    });
    /* 自定义 tooltip（2026-12-13：21 轴全项目排名雷达）：
       默认 formatter 会把这 21 个轴逐行列出来，提示框被拉成一条长条、根本读不了。
       调用方通过 opts.tipLines=[{n:'三阶', r:12, s:712}, …] 给出紧凑清单，
       这里排成两列（每列 11 行），名次 + 排名分一起显示。 */
    if (opts.tipLines && opts.tipLines.length) {
      const tl = opts.tipLines;
      option.tooltip.formatter = function () {
        let h = '<b>' + esc(rows[0] ? rows[0].name : '') + '</b>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:1px 16px;margin-top:4px;font-size:11.5px">';
        tl.forEach(function (x) {
          h += '<span style="display:flex;justify-content:space-between;gap:12px">' +
            '<span>' + esc(x.n) + '</span><span><b>' + (x.rt || (x.r > 0 ? '#' + x.r : '—')) + '</b>' +
            (x.s > 0 ? ' <span style="opacity:.6">' + (x.s >= 10 ? Math.round(x.s) : Math.round(x.s * 10) / 10) + '</span>' : '') + '</span></span>';
        });
        return h + '</div>';
      };
    }

    /* 选手页首屏雷达：首次进入时五边形从中心（全 0）整体展开到当前分数。
       只在显式 opts.grow 且单序列时启用；真实 data 挂 __growData，
       render() 用 rAF 逐帧插值（见上方说明）。多序列（PK 页）不启用。
       ⚠ 必须关掉 ECharts 自身动画：它只会补间 symbol，line/area 依旧瞬间跳变，
         与逐帧插值叠加还会出现拖影。 */
    if (opts.grow && rows.length === 1 && mk.length) {
      /* 初始值 = 五轴全 0（五边形收在中心） */
      option.__growData = mk;
      option.__growMs = opts.growDuration || 1900;
      option.__growKey = opts.growKey || '';
      option.series[0].data = mk.map(function (r) {
        return Object.assign({}, r, { value: r.value.map(function () { return 0; }) });
      });
      option.animation = false;
      option.animationDuration = 0;
      option.animationDurationUpdate = 0;
    }
    return option;
  }

  /* ---------- 排名带 bump ---------- */
  function bump(rows, years, opts) {
    opts = opts || {};
    const T = pal();
    const top = opts.top || 10;
    /* 补齐到固定条数，保证增量合并时序列身份稳定，不会残留旧序列 */
    while (rows.length < top) rows.push({ name: '', color: T.text3, pts: {} });
    const series = rows.map(function (r) {
      return {
        name: r.name, type: 'line', smooth: 0.28, symbol: 'circle', symbolSize: 7,
        lineStyle: { width: 2.6, color: r.color, shadowBlur: 6, shadowColor: r.color, shadowOffsetY: 2 },
        itemStyle: { color: r.color, borderColor: EDGE, borderWidth: 1.5 },
        emphasis: { focus: 'series', scale: 1.4 },
        endLabel: { show: true, formatter: function (p) { return p.seriesName; }, color: r.color, fontSize: 11.5, distance: 6 },
        data: years.map(function (y) { return r.pts[y] == null ? null : r.pts[y]; })
      };
    });
    return Object.assign(base({ stagger: 40 }), {
      grid: { left: 6, right: opts.right || 96, top: 12, bottom: 26, containLabel: true },
      xAxis: Object.assign({ type: 'category', data: years, boundaryGap: false }, axisCommon(), { splitLine: { show: false } }),
      yAxis: Object.assign({
        type: 'value', inverse: true, min: 1, max: top, interval: 1,
        axisLabel: { color: T.text3, fontSize: 11, formatter: function (v) { return '#' + v; } }
      }, axisCommon()),
      tooltip: Object.assign({ trigger: 'axis', axisPointer: { type: 'line' } }, base().tooltip),
      series: series
    });
  }

  /* ---------- 文本宽度测量（供条形竞赛判断「条内能否放下完整国旗+名字」） ---------- */
  /* 用 canvas 的 measureText 精确测宽，比「字数 × 固定字宽」靠得住：
     中英混排（如 "Baoqiang Dong (董百强)"）里汉字约占 11.5px、拉丁字母约 6px，
     用同一个平均字宽估算必然一头偏大一头偏小。结果按「字体|文本」缓存，
     竞速图每帧只会命中缓存，不产生额外测量开销。 */
  const _twCache = {};
  let _twCtx = null;
  let _twTried = false;
  function textW(s, font) {
    if (!s) return 0;
    const key = font + '\u0001' + s;
    const hit = _twCache[key];
    if (hit != null) return hit;
    if (!_twTried) {
      _twTried = true;
      /* 冒烟测试环境可能没有 canvas 2d 上下文，失败后永久回退到估算值 */
      try { _twCtx = document.createElement('canvas').getContext('2d'); } catch (e) { _twCtx = null; }
    }
    let w = 0;
    if (_twCtx) {
      try { _twCtx.font = font; w = _twCtx.measureText(s).width || 0; } catch (e) { w = 0; }
    }
    if (!w) w = s.length * 7.2;
    /* 缓存上限保护：名字集合有限，正常不会触发 */
    if (Object.keys(_twCache).length > 20000) { for (const k in _twCache) delete _twCache[k]; }
    _twCache[key] = w;
    return w;
  }

  /* ---------- 条形竞赛（value 型 Y 轴 + 按选手 id 键控，名次变化时条形与姓名/国旗整体滑动） ---------- */
  function barRace(items, opts) {
    opts = opts || {};
    const T = pal();
    const n = opts.top || 15;
    const dur = opts.duration == null ? 720 : opts.duration;
    /* items：已包含稳定 id 与预计算 rank（1..n 为可见名次，>n 为屏幕外占位）。
       Y 轴改用「数值坐标」（= 名次），名次变化时 y 在帧间连续插值，
       于是条形、姓名、国旗、分数会作为一个整体上下滑动，而不再是「槽位固定、名字瞬跳」。 */
    const data = items.slice();
    /* 分数列固定宽度（用户 2026-11-01 要求）：
       名称/国旗放在「条形 + 条尾分数」之后时，分数文字每帧都在变（999.87 → 1000.02），
       字形宽度一变，紧跟其后的国旗+姓名就被推着左右抖一下。这里按本帧数据里
       最长的整数位数预先量好一列的宽度，名称总线一律按这个常量排 —— 分数再怎么涨，
       名称的位置只随条形右端平滑移动，不再有抖动。 */
    let maxIntLen = 1;
    data.forEach(function (d) {
      const s = String(Math.floor(Math.abs(+d.value || 0)));
      if (s.length > maxIntLen) maxIntLen = s.length;
    });
    const scoreColW = textW(new Array(Math.max(3, maxIntLen) + 1).join('0') + '.00',
      '600 11.5px "Segoe UI",system-ui,sans-serif');
    /* 榜首 / 榜眼分数：tooltip 里要给出「领先多少 / 距榜首多少」，比原来的国家两位码有用得多。
       每帧建一次，data 长度是「选手宇宙」规模（几百），这点开销可以忽略。 */
    let lead1 = 0, lead2 = 0;
    data.forEach(function (d) {
      const x = Math.max(0, +d.value || 0);
      if (x > lead1) { lead2 = lead1; lead1 = x; } else if (x > lead2) { lead2 = x; }
    });
    return Object.assign(base({ stagger: 0, duration: dur }), {
      /* ★ 关掉 ECharts 自己的补间：名次与分数的平滑由调用方（pages-extra）逐帧插值提供，
         条形 / 姓名 / 国旗 / 分数都按同一个插值值绘制，所以天然同步。
         若保留这里的元素补间，rect 的 shape 会被 ECharts 再缓动一次（text 却不会），
         「姓名先跳、条形再追」的错位会重新出现。 */
      animation: false,
      /* 上下留白 30：Y 轴范围 1..n 时，第 1 名 / 第 n 名的条形中心正好贴在
         网格上下边界，条形高约 25px，留白不够上半条 / 下半条会被切掉。
         同时 series.clip 关掉（见下），双保险：就算有极端行高也不会被裁。 */
      /* 2026-10-27 彻底修「x 轴刻度被第 15 名遮挡」：
         之前只是把 grid.bottom 从 30 加到 46 —— 但那没用，因为末名的条形中心就画在
         网格**底边**上（yAxis max = n），条形下半截本来就探进了 x 轴刻度所在的留白区，
         留白加大只是把刻度推得更远，条形照样压在刻度上。
         真正的解法是给 Y 轴多留一格（max = n + 1）并隐藏这一格的标签：
         末名条形整体上移半格，x 轴刻度与其下方留白完全空出来，两者物理上不再重叠。 */
      grid: { left: 34, right: 86, top: 30, bottom: 34, containLabel: false },
      /* 顶部也加一条与底部完全一致的分数轴（让用户一眼读到「当前最高分」）。
         两条轴共用同一 min/max，所以先把 x 轴最大值按本帧数据算成定值
         （底部轴原来用函数式自适应，那样两条轴会对不上）。 */
      xAxis: (function () {
        let xm = 1;
        data.forEach(function (d) { const x = Math.max(0, +d.value || 0); if (x > xm) xm = x; });
        xm = xm * 1.05;
        /* 刻度文字：千分位、取整；**最右端那个「最大值」刻度不画**（用户 2026-11-01 要求）——
           它是 最大值×1.05 的裸值（如 3,791.4343393500008），既不是整刻度也没人看，
           贴在右上角还会压着条形。用 v 与 xm 的差判等，避免浮点误差漏判。 */
        function fmtTick(v) {
          if (Math.abs(v - xm) < Math.max(1e-6, xm * 1e-9)) return '';
          const r = Math.round(v);
          return String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        }
        return [
          Object.assign({ type: 'value', min: 0, max: xm }, axisCommon(), {
            axisLabel: { color: T.text3, fontSize: 11, formatter: fmtTick },
            splitLine: { lineStyle: { color: EDGE, type: 'dashed' } }
          }),
          Object.assign({ type: 'value', min: 0, max: xm, position: 'top', gridIndex: 0 }, axisCommon(), {
            axisLabel: { color: T.text3, fontSize: 10.5, formatter: fmtTick },
            axisLine: { show: true, lineStyle: { color: EDGE, width: 1 } },
            axisTick: { show: false },
            splitLine: { show: false }
          })
        ];
      })(),
      /* Y 轴范围 0..n+1：刻度落在整数名次上（条形中心与刻度严格同线）。
         2026-11-01 用户反馈「顶部分数轴被第 1 名的条压住」——
         原来 min=1，第 1 名条形中心正好贴着网格顶边，上半条探进顶部刻度的位置。
         现在上方多留一个空格（min=0，v=0 不画标签），第 1 名整体下移约一格，
         顶部分数轴与条形彻底分开；下方仍保留 n+1 的缓冲格给 x 轴刻度。 */
      yAxis: Object.assign(axisCommon(), {
        type: 'value', inverse: true, min: 0, max: n + 1, interval: 1,
        axisLabel: {
          color: T.text3, fontSize: 11,
          /* 0 与 n+1 两格只是上下缓冲，不画序号 */
          formatter: function (v) { return (v < 1 || v > n) ? '' : String(Math.round(v)); }
        },
        axisLine: { lineStyle: { color: EDGE }, show: false },
        axisTick: { show: false },
        splitLine: { show: false }
      }),
      /* 悬浮框与纪录持有图统一：浮在光标上方、允许越出图表顶层、留 16~18px 让开鼠标
         （见 tipPos；原来的 base().tooltip 是 confine:true，贴着图表顶部时只能压住鼠标）。 */
      tooltip: Object.assign({}, base().tooltip, {
        confine: false, position: tipPos,
        trigger: 'item', axisPointer: { type: 'shadow' },
        extraCssText: 'box-shadow:0 6px 20px rgba(0,0,0,.14);border-radius:10px;padding:8px 10px;pointer-events:none;',
        formatter: function (p) {
          const d = p.data || {};
          if (!d || !d.id || !d.name) return '';
          const v = (d.value && d.value[0]) || 0;
          const no = d.no || 0;
          /* 姓名前加一面国旗（用户 2026-11-01 要求）：条内已经有小国旗，
             但条被裁短时国旗可能落在条外，tooltip 里始终带上更稳。 */
          const fu = flagUri(d.iso);
          const ft = fu ? '<img src="' + fu + '" style="width:15px;height:11px;vertical-align:-1px;margin-right:5px" alt="">' : '';
          const ptTxt = esc(LANE_I18N.pt || '分');
          const num = function (x) {
            return '<b style="font-variant-numeric:tabular-nums">' + f2(x) + '</b>' + ptTxt;
          };
          /* 分隔点：两侧各留 7px，让「第 N 名 · 分数」读起来清清楚楚（用户 2026-11-01 要求拉开间距）。 */
          const dot = '<span style="display:inline-block;min-width:6px;padding:0 7px;opacity:.55;font-weight:400">·</span>';
          /* 版式（2026-11-01 第五轮，用户指定）：
               国旗 姓名
               第 N 名   ·   1553.94分       ← 名次 + 自己的分数
               领先第二名 75.3%   ·   2146.25分   ← 与参照选手的相对关系 + 参照选手的分数
             第 1 名的参照是第二名，其余名次的参照是榜首。 */
          let h = '<div style="display:flex;align-items:center;gap:2px">' + ft + '<b>' + esc(d.name) + '</b></div>';
          const rankTxt = no ? esc(fillTpl(LANE_I18N.raceRank || '第 {n} 名', { n: no })) + dot : '';
          h += '<div style="margin-top:3px;font-size:11.5px;opacity:.85">' + rankTxt + num(v) + '</div>';
          let rel = '';
          let ref = 0;
          if (no === 1 && lead2 > 0 && lead1 > lead2) {
            rel = fillTpl(LANE_I18N.raceAhead || '领先第二名 {p}%', { p: ((lead1 - lead2) / lead2 * 100).toFixed(1) });
            ref = lead2;
          } else if (no > 1 && lead1 > 0 && v > 0) {
            rel = fillTpl(LANE_I18N.raceOfTop || '榜首的 {p}%', { p: (v / lead1 * 100).toFixed(1) });
            ref = lead1;
          }
          if (rel) {
            h += '<div style="margin-top:2px;font-size:11.5px;opacity:.85">' + esc(rel) +
              (ref > 0 ? dot + num(ref) : '') + '</div>';
          }
          return h;
        }
      }),
      series: [{
        type: 'custom',
        /* clip 关掉：首末两名的条形有一半落在网格外，打开会被裁成半条。 */
        clip: false,
        renderItem: function (params, api) {
          const rank = api.value(1);
          const val = Math.max(0, api.value(0));
          const d = data[params.dataIndex];
          if (!d || !d.id || !d.name) return;   /* 屏幕外占位：不画 */
          const yc = api.coord([0, rank])[1];
          const x0 = api.coord([0, rank])[0];
          const x1 = api.coord([val, rank])[0];
          /* 条高（2026-11-02 第二轮用户要求：从 20px 加高到 25px）：
             一格名次 = 绘图高 /(n+1)，当前 520px 高、top30+bottom34 时约 28.5px/格，
             取 0.88 落到 ≈25px（留 12% 间隙，名字与条不糊在一起）。
             上限一并从 24 提到 30，这样更高的视口 / 更少的入选人数也能同步变粗。 */
          /* 条高与条间距（2026-11-03 用户要求）：
             条高固定 25px、两条之间留 10px。一格名次 = 绘图高 /(n+1)，
             由调用方把画幅定成 35px/格（见 pages-extra 的 RACE_PITCH），
             因此这里直接取「格高 − 10」当条高，间隙就恒为 10px；
             换窗口 / 换入选人数让格高变化时，先保间隙、再把条高夹在 10~34px。 */
          const pitch = api.size([0, 1])[1];
          const h = Math.max(10, Math.min(34, pitch - 10));

          const w = Math.max(2, x1 - x0);
          const kids = [{
            type: 'rect', transition: ['shape'],
            shape: { x: x0, y: yc - h / 2, width: w, height: h, r: 5 },
            /* 描边与填充同色：边缘更实，但绝不会像 T.elev 那样在浅色主题下变成纯白环 */
            style: { fill: d.color || T.m[0], stroke: d.color || T.m[0], lineWidth: 1 }
          }];
          /* 名字/国旗的落位规则（用户 2026-11-01 指定）：
             ① 条内放得下「完整国旗 + 完整名字」→ 照旧画在条形左端内侧（白字）；
             ② 放不下（条形太短）→ 整块挪到「条形 + 条尾分数」的后方（正文色），不再截成半个字。
             两种模式的坐标由同一组元素的两个 x 表达，配合 transition:['style']，
             ECharts 会把 x 插值成一段横向滑动，跨越阈值不会瞬跳。 */
          const FONT = '600 11.5px "Segoe UI",system-ui,sans-serif';
          const uri = d.flag || flagUri(d.iso);
          const flagW = uri ? 20 : 0;
          const nameW = textW(d.name, FONT);
          const scoreTxt = val > 0 ? f2(val) : '';
          const inside = w >= 6 + flagW + nameW + 6;
          /* 条外模式：名称锚点用固定的 scoreColW（而不是本帧分数实测宽度），见上方说明 */
          const ax = inside ? (x0 + 6) : (x1 + 6 + scoreColW + 6);   /* 国旗左边缘 = 文本块锚点 */
          let tx = ax + flagW;
          if (uri) {
            /* 国旗不加白底片：仅给图片加一层轻微阴影（紧贴轮廓的深色描边 + 轻微投影），
               让国旗在同色色条上也能描出边缘、不被浸没。 */
            kids.push({ type: 'image', transition: ['style'], style: {
              image: uri, x: ax, y: yc - 5, width: 15, height: 11,
              shadowBlur: 1.2, shadowColor: 'rgba(0,0,0,0.7)', shadowOffsetX: 0, shadowOffsetY: 1
            } });
          }
          let txt = d.name;
          if (!inside) {
            /* 极端情况的安全阀：名字长到画布右边缘都装不下时，才按可用宽度补省略号 */
            const avail = Math.max(0, api.getWidth() - 6 - tx);
            if (nameW > avail) {
              const maxc = Math.max(1, Math.floor(avail / 7.2));
              txt = maxc > 1 ? txt.slice(0, maxc - 1) + '…' : txt.slice(0, maxc);
            }
          }
          if (txt) {
            kids.push({
              type: 'text', transition: ['style'], style: {
                text: txt, x: tx, y: yc, fill: inside ? '#fff' : T.text2,
                font: FONT,
                textVerticalAlign: 'middle', textBaseline: 'middle',
                shadowBlur: inside ? 2 : 0, shadowColor: 'rgba(0,0,0,0.55)', shadowOffsetX: 0, shadowOffsetY: 1
              }
            });
          }
          /* 条尾分数：随条形右端 x1 一起左右滑动，并与名次一起上下滑动。
             两位小数（与全站分数显示一致），右侧留白已同步加宽到 86。 */
          kids.push({
            type: 'text', transition: ['style'], style: {
              text: scoreTxt, x: x1 + 6, y: yc,
              fill: T.text2, font: FONT,
              textVerticalAlign: 'middle', textBaseline: 'middle'
            }
          });
          return { type: 'group', children: kids };
        },
        encode: { x: 0, y: 1 },
        data: data.map(function (d, i) {
          return {
            value: [round(d.value || 0), d.rank != null ? d.rank : (i + 1)],
            id: d.id, name: d.name, iso: d.iso, cname: d.cname || '', flag: d.flag, color: d.color,
            no: d.no != null ? d.no : (d.rank != null ? d.rank : i + 1)
          };
        }),
        itemStyle: { opacity: 0.96 },
        emphasis: { itemStyle: { opacity: 1 } }
      }]
    });
  }

  /* ---------- WR 泳道 ---------- */
  /* 从 css/flags.css 读取国旗的 data URI（首次访问时用一个隐藏节点探测，结果缓存） */
  const _flagUri = {};
  let _flagProbe = null;
  function probeUri(cls) {
    try {
      if (!_flagProbe) {
        _flagProbe = document.createElement('span');
        _flagProbe.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px';
        document.body.appendChild(_flagProbe);
      }
      _flagProbe.className = cls;
      const bg = getComputedStyle(_flagProbe).backgroundImage || '';
      const m = bg.match(/url\((['"]?)(.*?)\1\)/);
      if (m) return m[2];
    } catch (e) { /* ignore */ }
    return '';
  }
  function flagUri(iso) {
    const code = String(iso || '').toUpperCase();
    if (!code || code === 'UNKNOWN') return '';
    if (_flagUri[code] !== undefined) return _flagUri[code];
    const url = probeUri('fi fi-' + code.toLowerCase());
    _flagUri[code] = url;
    return url;
  }
  /* 项目图标：cubing-icons 是「图标字体」而不是背景图
     （.cubing-icon.event-333:before { content:"\f106" }），
     所以不能像国旗那样去读 background-image。
     这里先从 :before 的 content 里拿到字形码点，再用 canvas 把字形栅格化成
     data URI，才能交给 ECharts 的 rich backgroundColor.image 渲染。 */
  const _evUri = {};
  function glyphOf(cls) {
    try {
      if (!_flagProbe) {
        _flagProbe = document.createElement('span');
        _flagProbe.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px';
        document.body.appendChild(_flagProbe);
      }
      _flagProbe.className = cls;
      const st = getComputedStyle(_flagProbe, ':before');
      let c = (st && st.content) || '';
      if (!c || c === 'none' || c === 'normal') return '';
      c = c.trim().replace(/^["']+/, '').replace(/["']+$/, '');
      if (c.length === 1) return c;
      const m = c.match(/\\([0-9a-fA-F]{1,6})/);
      if (m) return String.fromCharCode(parseInt(m[1], 16));
      return c.charAt(0) || '';
    } catch (e) { /* ignore */ }
    return '';
  }
  function glyphUri(ch, color, size) {
    try {
      const s = size || 20;
      const cv = document.createElement('canvas');
      cv.width = s; cv.height = s;
      const g = cv.getContext('2d');
      if (!g) return '';
      g.clearRect(0, 0, s, s);
      g.font = Math.round(s * 0.84) + 'px "cubing-icons",cubing-icons';
      g.fillStyle = color || '#8a8f9c';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(ch, s / 2, s / 2 + 1);
      return cv.toDataURL('image/png');
    } catch (e) { /* ignore */ }
    return '';
  }
  /* 图标字体是异步加载的：首次画泳道时它可能还没就绪，画出来会是「豆腐块」。
     这里显式触发一次字体加载，就绪后派发 resize 让 ECharts 重绘一次补上图标。 */
  let _iconFontWarm = false;
  function warmIconFont() {
    if (_iconFontWarm) return;
    _iconFontWarm = true;
    try {
      if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
        document.fonts.load('20px "cubing-icons"').then(function () {
          try { window.dispatchEvent(new Event('resize')); } catch (e) { /* ignore */ }
        }).catch(function () { /* ignore */ });
      }
    } catch (e) { /* ignore */ }
  }
  function eventIconUri(ev, color) {
    if (!ev) return '';
    const ck = ev + '|' + (color || '');
    if (_evUri[ck] !== undefined) return _evUri[ck];
    warmIconFont();
    const ch = glyphOf('cubing-icon event-' + ev);
    _evUri[ck] = ch ? glyphUri(ch, color) : '';
    return _evUri[ck];
  }

  /* ---------- 泳道持有者配色：一人一色 + 相邻不同 ---------- */
  /* 以前泳道颜色取「持有者国籍色」，同国的两名选手前后接力时两段同色，
     视觉上像是一个人一直持有（用户 2026-11-01 明确要求改掉）。
     现在：
       · 基色 = 按 pid 稳定散列落到 60 档调色板（黄金角 137.508° 排色相 × 3 档明度），
         同一名选手在任何泳道、任何筛选下都是同一个颜色；
       · 再逐泳道按时间顺序走一遍，若本段与上一段（或下一段）撞同一档，
         就地换到下一个未占用的档位并写回色表，保证相邻两段永不撞色；
       · 色表每次调用重建，输入顺序固定（泳道序 + 时间序），结果可复现。 */
  const LANE_PAL_N = 180;          /* 3 档明度 × 60 个色相 */
  const LANE_MIN_DE = 24;          /* CIE Lab 色差阈值：相邻持有者至少达到此距离 */
  let _lanePal = null, _lanePalLab = null;
  let _laneSrc = null, _laneTable = null, _laneExtra = new Map();
  function hslHex(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const f = function (v) {
      const n = Math.round((v + m) * 255);
      return ('0' + Math.max(0, Math.min(255, n)).toString(16)).slice(-2);
    };
    return '#' + f(r) + f(g) + f(b);
  }
  function lanePalette() {
    if (_lanePal) return _lanePal;
    const out = [];
    /* 固定三档明度 + 每 6° 一个色相：候选空间足够大，图染色时可在真实色相差约束下
       绕开任何邻近颜色，而不是只按「色相档位」做粗判。 */
    [0.44, 0.54, 0.64].forEach(function (l) {
      for (let h = 0; h < 360; h += 6) out.push(hslHex(h, 0.70, l));
    });
    _lanePal = out;
    return out;
  }
  /* 相对亮度（sRGB 线性化后按 Rec.709 加权）：用来决定这段色块上的姓名用白字还是深色字。
     只按颜色明暗选字色，就不必为了白字可读而把所有色块都压暗。 */
  function colorLum(hex) {
    let s = String(hex || '').replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (s.length !== 6) return 0.5;
    const ch = function (i) {
      const v = parseInt(s.substr(i, 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * ch(0) + 0.7152 * ch(2) + 0.0722 * ch(4);
  }
  /* FNV-1a：同一 pid 的偏好色档固定，跟筛选 / 泳道顺序无关。 */
  function holderHash(key) {
    let h = 2166136261;
    const s = String(key || '');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function hexRgb(hex) {
    const s = String(hex || '').replace('#', '');
    const t = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s;
    if (t.length !== 6) return [128, 128, 128];
    return [parseInt(t.substr(0, 2), 16) || 0, parseInt(t.substr(2, 2), 16) || 0, parseInt(t.substr(4, 6), 16) || 0];
  }
  /* sRGB → CIE Lab（D65），用感知色差而不是「色相编号相差多少」判断颜色是否接近。 */
  function rgbLab(c) {
    let v = c.map(function (x) { return x / 255; });
    v = v.map(function (x) { return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    const r = v[0], g = v[1], b = v[2];
    let x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
    let y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750;
    let z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
    const f = function (t) { return t > Math.pow(6 / 29, 3) ? Math.cbrt(t) : t / (3 * Math.pow(6 / 29, 2)) + 4 / 29; };
    x = f(x); y = f(y); z = f(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  function deltaE(a, b) {
    const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
    return Math.sqrt(x * x + y * y + z * z);
  }
  function lanePaletteLab() {
    if (!_lanePalLab) _lanePalLab = lanePalette().map(function (c) { return rgbLab(hexRgb(c)); });
    return _lanePalLab;
  }
  function palClash(a, b) {
    if (a === b) return true;
    const L = lanePaletteLab();
    return deltaE(L[a], L[b]) < LANE_MIN_DE;
  }
  /* 原始纪录链段（短键 m/i/h）与前端归一段（multi/id/holder）共用一套选手键。 */
  function laneRawKeys(sg) {
    if (sg && sg.m && sg.m.length > 1) return sg.m.map(function (h) { return String(h.i || h.h || ''); });
    return [String(sg && (sg.i != null ? sg.i : (sg.id || sg.h || sg.holder)) || '')];
  }
  function laneSegKeys(sg) {
    if (sg && sg.multi && sg.multi.length > 1) {
      return sg.multi.map(function (h) { return String(h.id || h.name || ''); });
    }
    return [String((sg && (sg.id || sg.holder)) || '')];
  }
  function graphNode(adj, k) { if (k && !adj.has(k)) adj.set(k, new Set()); }
  function graphLink(adj, a, b) {
    if (!a || !b || a === b) return;
    graphNode(adj, a); graphNode(adj, b);
    adj.get(a).add(b); adj.get(b).add(a);
  }
  /* 从「全部纪录链」建立一张全局邻接图：同一条链里前后接力的选手相连，并列段内部两两相连。
     单次、平均、世界、洲、国家链一起求解，因此切换口径 / 筛选不会重新配色。 */
  function buildLaneColorTable(chains) {
    const PAL = lanePalette(), L = lanePaletteLab(), adj = new Map();
    Object.keys(chains || {}).sort().forEach(function (key) {
      (chains[key] || []).forEach(function (lane) {
        let prev = [];
        (lane.segs || []).forEach(function (sg) {
          const keys = laneRawKeys(sg);
          keys.forEach(function (k) { graphNode(adj, k); });
          for (let i = 0; i < keys.length; i++) {
            for (let j = i + 1; j < keys.length; j++) graphLink(adj, keys[i], keys[j]);
            for (let p = 0; p < prev.length; p++) graphLink(adj, keys[i], prev[p]);
          }
          prev = keys;
        });
      });
    });
    const order = Array.from(adj.keys()).sort(function (a, b) {
      return adj.get(b).size - adj.get(a).size || a.localeCompare(b);
    });
    const idxOf = new Map(), byId = new Map();
    let fail = 0;
    order.forEach(function (k) {
      const used = [];
      adj.get(k).forEach(function (n) { if (idxOf.has(n)) used.push(idxOf.get(n)); });
      const start = holderHash(k) % PAL.length;
      let pick = -1;
      for (let d = 0; d < PAL.length; d++) {
        const cand = (start + d) % PAL.length;
        if (!used.some(function (c) { return palClash(c, cand); })) { pick = cand; break; }
      }
      /* 正常数据不会到这里；防御性回退仍选「与已着色邻居平均距离最大」的颜色。 */
      if (pick < 0) {
        fail++;
        let best = -1;
        for (let i = 0; i < PAL.length; i++) {
          let md = Infinity;
          used.forEach(function (c) { md = Math.min(md, deltaE(L[c], L[i])); });
          if (md > best) { best = md; pick = i; }
        }
      }
      idxOf.set(k, pick); byId.set(k, PAL[pick]);
    });
    let minDE = Infinity, edgeN = 0;
    adj.forEach(function (ns, k) {
      edgeN += ns.size;
      ns.forEach(function (n) {
        if (k >= n) return;
        minDE = Math.min(minDE, deltaE(L[idxOf.get(k)], L[idxOf.get(n)]));
      });
    });
    return { byId: byId, adj: adj, edgeN: edgeN / 2, minDE: isFinite(minDE) ? minDE : null, fail: fail };
  }
  function laneColorTable() {
    const m = window.MOCK;
    const src = (m && m.laneChains && typeof m.laneChains === 'object') ? m.laneChains : null;
    if (src !== _laneSrc) {
      _laneSrc = src;
      _laneTable = src ? buildLaneColorTable(src) : { byId: new Map(), adj: new Map(), edgeN: 0, minDE: null, fail: 0 };
      _laneExtra = new Map();
    }
    return _laneTable;
  }
  /* 兼容旧数据包 / 冒烟样本：全局表里没有的 id 只做增量补色，绝不改动已有选手颜色。 */
  function laneExtraColors(laneData, table) {
    const PAL = lanePalette(), adj = new Map();
    laneData.forEach(function (lane) {
      let prev = [];
      (lane.segs || []).forEach(function (sg) {
        const keys = laneSegKeys(sg);
        keys.forEach(function (k) { graphNode(adj, k); });
        for (let i = 0; i < keys.length; i++) {
          for (let j = i + 1; j < keys.length; j++) graphLink(adj, keys[i], keys[j]);
          for (let p = 0; p < prev.length; p++) graphLink(adj, keys[i], prev[p]);
        }
        prev = keys;
      });
    });
    const unknown = Array.from(adj.keys()).filter(function (k) {
      return k && !table.byId.has(k) && !_laneExtra.has(k);
    }).sort(function (a, b) { return adj.get(b).size - adj.get(a).size || a.localeCompare(b); });
    unknown.forEach(function (k) {
      const used = [];
      adj.get(k).forEach(function (n) {
        const c = table.byId.get(n) || _laneExtra.get(n);
        if (c) used.push(PAL.indexOf(c));
      });
      const start = holderHash(k) % PAL.length;
      let pick = -1;
      for (let d = 0; d < PAL.length; d++) {
        const cand = (start + d) % PAL.length;
        if (!used.some(function (c) { return c >= 0 && palClash(c, cand); })) { pick = cand; break; }
      }
      if (pick < 0) pick = start;
      _laneExtra.set(k, PAL[pick]);
    });
  }
  function laneColorOf(k) {
    const table = laneColorTable();
    return table.byId.get(k) || _laneExtra.get(k) || lanePalette()[holderHash(k) % lanePalette().length];
  }
  function laneSegColors(laneData) {
    const table = laneColorTable();
    laneExtraColors(laneData, table);
    return laneData.map(function (L) {
      return L.segs.map(function (sg) {
        const cols = laneSegKeys(sg).map(laneColorOf);
        return cols.length > 1 ? cols : cols[0];
      });
    });
  }
  function laneColorAudit() {
    const t = laneColorTable();
    return { nodes: t.byId.size, edges: t.edgeN, minDE: t.minDE, fail: t.fail, extra: _laneExtra.size, threshold: LANE_MIN_DE };
  }

  /* 多人段配色仍用「整段一条 45° 渐变」（见 renderItem 里多人段分支）：
     沿 x+y 方向按人数等分上色，2 人就是两条斜带（左 A 右 B），不会 ABAB 循环。
     原来的半平面裁剪工具（clipHalf / roundRectPoly / diagClip / diagBand）已无用，删除。 */

  /* 日期整数（YYYYMMDD）→ 天数差。多人段的「各自持有多少天」要用它：
     每个人都从自己加入那天开始计时（并行，不是分摊），所以不能共用段的 days。 */
  function dnDays(a, b) {
    const p = function (v) {
      const s = String(v || '');
      if (s.length !== 8) return 0;
      return Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8));
    };
    const x = p(a), y = p(b);
    if (!x || !y) return 0;
    return Math.max(0, Math.round((y - x) / 86400000));
  }

  /* 日期整数（YYYYMMDD）→ 小数年，口径与 etl/build.js 的 fyOfDn 完全一致
     （按当年实际天数 365/366 折算），保证段内刻度与段首尾落在同一条坐标上。 */
  function dnFy(dn) {
    const s = String(dn || '');
    if (s.length !== 8) return 0;
    const y = +s.slice(0, 4), mo = +s.slice(4, 6), d = +s.slice(6, 8);
    if (!(y > 1900) || mo < 1 || mo > 12 || d < 1 || d > 31) return y || 0;
    const dt = Date.UTC(y, mo - 1, d), y0 = Date.UTC(y, 0, 1);
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return y + (dt - y0) / 86400000 / (leap ? 366 : 365);
  }

  function lanes(laneData, opts) {
    opts = opts || {};
    const T = pal();
    const y0 = opts.y0 || 2004, y1 = opts.y1 || 2026;
    const laneH = opts.laneH || 34;          /* 每条泳道的色块高度（可调大以容纳名字与国旗） */
    /* 筛选后一条泳道都不剩（例如「中国 + 平均」再叠一个没人拿过纪录的项目）时，
       不能返回一张空白画布 —— 直接给一句居中的兜底文案。 */
    if (!laneData.length) {
      return {
        backgroundColor: 'transparent',
        graphic: [{
          type: 'text', left: 'center', top: 'middle', silent: true,
          style: {
            text: opts.empty || '',
            fill: T.text3, font: '13px "Segoe UI",system-ui,sans-serif', textAlign: 'center'
          }
        }]
      };
    }
    const cats = laneData.map(function (L) { return L.label; });
    const data = [];
    const colorRows = laneSegColors(laneData);
    laneData.forEach(function (L, li) {
      L.segs.forEach(function (sg, si) {
        const raw = (colorRows[li] && colorRows[li][si]) || (sg.color || '#888');
        /* 多人段：colors 是一组颜色（每位并列者一色），斜纹按它循环；
           单人段：一个字符串，沿用原来的单色色块。 */
        const cols = Array.isArray(raw) ? raw.slice() : null;
        const laneColor = cols ? cols[0] : raw;
        const multi = (sg.multi && sg.multi.length > 1) ? sg.multi : null;
        data.push({
          /* value[5] 是国旗用的国码：新数据直接给 ISO2；旧数据只有国名全称，退回旧字段 */
          value: [sg.from, li, sg.to, li, multi ? (LANE_I18N.multi || '多人') : sg.holder,
            sg.iso || sg.country, sg.days, sg.fromDn || 0, sg.toDn || 0],
          /* 多人段不跳转（点哪一位都说不通），所以不给 pid */
          pid: multi ? '' : sg.id,
          /* 并列持有者：[{name, iso, from, col}]，斜纹配色与 tooltip 都读它 */
          multi: multi ? multi.map(function (h, i2) {
            return { name: h.name, id: h.id, iso: h.iso || '', from: h.from, col: cols[i2 % cols.length] };
          }) : null,
          cols: cols,
          /* 多人段共享的那条纪录的成绩（ETL 已格式化好，例如 4.22 / 22 / 5/5 34:12） */
          res: sg.res || '',
          /* 该段属于哪个项目（tooltip / 冒烟反查「这一段是不是也是世界纪录」都要用） */
          ev: L.ev,
          /* 合并段内每一次刷新的日期（同一个人连续破纪录时合并成一段，这里保留明细） */
          subs: sg.subs || null,
          /* 与 subs 同序：每一次刷新自己的纪录级别胶囊 {code,cls,name}（缺省 null） */
          slv: sg.slv || null,
          scopes: sg.scopes || null,
          /* 该段自己的纪录级别抬头（世界纪录 / 亚洲纪录 / 中国纪录 …），由调用方按
             「这一段是否也出现在更高级别的链里」反推；缺省时退回整体口径 opts.recLabel */
          lab: sg.lab || '',
          /* 同一级别的胶囊徽标 {code:'WR'|'AsR'|…, cls:'WR'|'CR'|'NR', name:'世界纪录'|…}
             —— tooltip 第一行用它渲染成彩色胶囊，配色与历史地位排名页共用 css */
          lv: sg.lv || null,
          itemStyle: { color: laneColor }
        });
      });
    });
    function renderItem(params, api) {
      const catIdx = api.value(1);
      const start = api.coord([api.value(0), catIdx]);
      const end = api.coord([api.value(2), catIdx]);
      const h = Math.min(laneH, api.size([0, 1])[1] * 0.78);
      const rect = window.echarts.graphic.clipRectByRect(
        { x: start[0], y: start[1] - h / 2, width: Math.max(2, end[0] - start[0]), height: h },
        { x: params.coordSys.x, y: params.coordSys.y, width: params.coordSys.width, height: params.coordSys.height }
      );
      if (!rect) return;
      const row = data[params.dataIndex] || {};
      const w = rect.width;
      /* ── 多人段（并列纪录）：按人数一次铺开的 45° 斜向渐变 + 「多人」标签 ──────
         口径 A 下「追平 = 并列」，同一段时间会有 2~6 个人同时是世界纪录保持者。
         一段只能占一行，所以不能叠画，用「一段分成几块颜色」表达复数的持有者：
           · 沿 45° 方向（x+y）把整段等分成 N 份，第 k 份 = 第 k 位并列者的本色
             （色表与单人段同源于 laneSegColors，一人一色、按加入先后排）；
           · 份与份之间留一段窄渐变过渡，相邻两人颜色平滑衔接 —— 于是
             2 人＝两条斜带（左 A 右 B）、3 人＝三条，**绝不 ABAB 循环**；
           · 分界线是 45° 斜的（2026-12-14 用户要求「保持倾斜的形式」）；
           · 文字 = 「多人」（写不下名字，具体是谁看 tooltip）。 */
      if (row.multi && row.cols && row.cols.length > 1) {
        /* 并列者已由全局邻接图保证两两色差达标，这里不再做段内局部换色，
           否则同一位选手在多人段与单人段会显示不同颜色。 */
        const COL = row.cols, nC = COL.length;
        const LG = (window.echarts && window.echarts.graphic && window.echarts.graphic.LinearGradient) || null;
        /* 渐变向量必须严格 45°（与色带边界 x+y=const 垂直）：起点 = 矩形左上角，
           终点 = 左上角 + ((w+h)/2, (w+h)/2)，归一化后是 (S/2w, S/2h)（S=w+h）。
           w≠h 时终点会超出 [0,1] —— zrender 只做 x*rect.width+rect.x 的线性映射、
           不 clamp（已在 vendor 源码核实），所以 offset 与 x+y 严格成正比，
           条纹不会被宽高比拉成水平。 */
        const S = Math.max(1, w) + Math.max(1, h);
        const stops = [];
        if (nC === 1) {
          stops.push({ offset: 0, color: COL[0] }, { offset: 1, color: COL[0] });
        } else {
          /* 边界处各留半个过渡带：段越窄过渡带越窄，保证每个人仍有一块纯色可辨 */
          const hw = Math.min(0.12, 0.36 / nC);
          stops.push({ offset: 0, color: COL[0] });
          for (let k = 1; k < nC; k++) {
            const tb = k / nC;
            stops.push({ offset: Math.max(0, tb - hw), color: COL[k - 1] });
            stops.push({ offset: Math.min(1, tb + hw), color: COL[k] });
          }
          stops.push({ offset: 1, color: COL[nC - 1] });
        }
        const fill = LG ? new LG(0, 0, S / (2 * Math.max(1, w)), S / (2 * Math.max(1, h)), stops) : COL[0];
        const mKids = [{
          type: 'rect', transition: ['shape'], shape: Object.assign({ r: 5 }, rect),
          style: { fill: fill, stroke: COL[0], strokeOpacity: 0.34, lineWidth: 1 }
        }];
        const label = String(api.value(4) || '');
        const font = '700 11px "Segoe UI",system-ui,sans-serif';
        const tw = label ? textW(label, font) : 0;
        /* 标签底板跟着段宽收缩：默认「文字 + 6px 内边距」，段窄时把内边距压到 2px，
           只要还剩 w ≥ tw+2 就仍然写「多人」—— 默认视野（25 年跨度）里多人段普遍只有
           25~45px 宽，早期门槛 tw+18 会让绝大多数段只剩斜纹、没有文字。 */
        const pillW = Math.min(tw + 12, w - 4);
        if (label && h >= 12 && pillW >= tw + 2) {
          const bx = rect.x + (w - pillW) / 2, bh = Math.min(17, h - 4);
          mKids.push({
            type: 'rect', silent: true,
            shape: { x: bx, y: rect.y + h / 2 - bh / 2, width: pillW, height: bh, r: bh / 2 },
            style: { fill: 'rgba(10,14,20,.52)' }
          });
          mKids.push({
            type: 'text', silent: true, style: {
              text: label, x: bx + pillW / 2, y: rect.y + h / 2, fill: '#fff', font: font,
              textAlign: 'center', textVerticalAlign: 'middle', textBaseline: 'middle'
            }
          });
        }
        return { type: 'group', children: mKids };
      }
      const kids = [{
        type: 'rect', transition: ['shape'], shape: Object.assign({ r: 5 }, rect),
        style: { fill: api.visual('color'), stroke: api.visual('color'), lineWidth: 1 }
      }];
      const segCol = api.visual('color') || '#888';
      const onDark = colorLum(segCol) < 0.34;
      /* 段内「刷了几次」的可视化（2026-11-01 第三轮：细竖线 + 角标用户完全看不出来）：
         把段按「每一次刷新」切成若干小格，**奇偶格交替压一层半透明遮罩**（一亮一暗），
         格与格之间再压一根高对比分隔线 —— 于是「这一段被刷了几次」直接数条纹就有了，
         不依赖文字，再窄的段也看得见；段尾另有「×N」角标给出确切次数（放得下才挂）。 */
      const subs = row.subs;
      const nRef = (subs && subs.length > 1) ? subs.length : 0;
      const bandTop = rect.y + 1.5;
      const bandH = Math.max(4, h - 3);
      if (nRef && w > 6) {
        /* 每次刷新的像素位置（段首 → 各次刷新 → 段尾），只保留真正落在段内的 */
        const xs = [rect.x];
        for (let i = 1; i < subs.length; i++) {
          const px = api.coord([dnFy(subs[i]), catIdx])[0];
          if (px > rect.x + 1.5 && px < rect.x + w - 1.5) xs.push(px);
        }
        xs.push(rect.x + w);
        const bandFill = onDark ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.10)';
        for (let i = 1; i < xs.length - 1; i += 2) {
          const a = xs[i], b = xs[i + 1];
          if (b - a > 1.2) {
            kids.push({
              type: 'rect', silent: true,
              shape: { x: a, y: bandTop, width: b - a, height: bandH },
              style: { fill: bandFill }
            });
          }
        }
        if (xs.length > 2) {
          let d = '';
          for (let i = 1; i < xs.length - 1; i++) {
            const px = Math.round(xs[i]) + 0.5;
            d += 'M' + px + ' ' + bandTop + 'L' + px + ' ' + (bandTop + bandH);
          }
          kids.push({
            type: 'path', silent: true,
            shape: { path: d },
            style: { stroke: onDark ? 'rgba(255,255,255,.62)' : 'rgba(0,0,0,.38)', lineWidth: 1, fill: 'none' }
          });
        }
      }
      const name = String(api.value(4) || '');
      if (w > 22 && h >= 13) {
        const txtFill = onDark ? '#fff' : '#16202c';
        /* 角标：先量宽度，再决定给姓名留多少地方（角标永远贴在段尾）。
           ★ 门槛从 w > badgeW+34 放宽到 w >= badgeW+8 —— 默认视野下大多数段只有 40~60px 宽，
             旧门槛导致角标几乎从不出现，这才是「怎么都看不出来」的直接原因。 */
        const badgeLabel = nRef ? '×' + nRef : '';
        const badgeW = badgeLabel ? Math.round(textW(badgeLabel, '700 10px "Segoe UI",system-ui,sans-serif') + 10) : 0;
        const badgeH = Math.min(16, h - 4);
        const hasBadge = !!badgeLabel && badgeH >= 11 && w >= badgeW + 8;
        const x0t = rect.x + 6;
        const room = rect.x + w - x0t - 5 - (hasBadge ? badgeW + 4 : 0);
        const per = 6.4;
        let txt = name;
        const maxc = Math.max(0, Math.floor(room / per));
        if (txt.length > maxc) txt = maxc > 1 ? txt.slice(0, maxc - 1) + '…' : '';
        /* 空间只够角标时（room < 22）宁可不画名字，也别画成「F…」这种没有信息量的残字 */
        if (txt && room >= 22) {
          kids.push({
            type: 'text', style: {
              text: txt, x: x0t, y: rect.y + h / 2, fill: txtFill,
              font: '600 11.5px "Segoe UI",system-ui,sans-serif',
              textVerticalAlign: 'middle', textBaseline: 'middle',
              shadowBlur: onDark ? 2 : 0, shadowColor: 'rgba(0,0,0,0.55)', shadowOffsetX: 0, shadowOffsetY: 1
            }
          });
        }
        if (hasBadge) {
          /* 没有姓名时角标居中，视觉上像一枚「次数徽章」；有姓名时贴段尾 */
          const bx = (room >= 22) ? (rect.x + w - badgeW - 5) : (rect.x + (w - badgeW) / 2);
          kids.push({
            type: 'rect', silent: true,
            shape: { x: bx, y: rect.y + h / 2 - badgeH / 2, width: badgeW, height: badgeH, r: badgeH / 2 },
            style: { fill: onDark ? 'rgba(0,0,0,.34)' : 'rgba(255,255,255,.66)' }
          });
          kids.push({
            type: 'text', silent: true, style: {
              text: badgeLabel, x: bx + badgeW / 2, y: rect.y + h / 2, fill: txtFill,
              font: '700 10px "Segoe UI",system-ui,sans-serif',
              textAlign: 'center', textVerticalAlign: 'middle', textBaseline: 'middle'
            }
          });
        }
      }
      return { type: 'group', children: kids };
    }
    /* y 轴项目名：图标 + 名称（图标来自 vendor/cubing-icons.css，探测成 data URI 后用 rich 渲染；
       图标与文字都放大，更易辨识；顺序由调用方按 WCA 默认项目顺序排好 */
    const rich = {
      nm: { color: T.text2, fontSize: 13, padding: [0, 0, 0, 3] }
    };
    laneData.forEach(function (L, li) {
      const uri = eventIconUri(L.ev, T.text);
      if (uri) rich['ic' + li] = { height: 20, width: 20, padding: [0, 4, 0, 0], backgroundColor: { image: uri } };
    });

    /* x 轴刻度：缩放后 min/max 是小数年（例如 2004.6473），直接拿去做刻度会得到
       「2004.6473257698542」这种无法阅读的标签。这里先把窗口按跨度对齐到 1 / 0.5 / 0.25 年的格子，
       再挑一个「约 8~10 格」的间隔，刻度就总是 2004 / 2006 / … 或 2010.5 / 2011 / … 这类整齐的值。 */
    const span = Math.max(0.2, y1 - y0);
    const snap = span >= 6 ? 1 : (span >= 2 ? 0.5 : 0.25);
    const axMin = Math.floor(y0 / snap + 1e-9) * snap;
    const axMax = Math.ceil(y1 / snap - 1e-9) * snap;
    const axSpan = axMax - axMin;
    const STEPS = (snap >= 1) ? [1, 2, 3, 5, 10, 20, 25, 50] : [0.25, 0.5, 1, 2, 5, 10];
    let axStep = STEPS[STEPS.length - 1];
    for (let i = 0; i < STEPS.length; i++) { if (axSpan / STEPS[i] <= 10) { axStep = STEPS[i]; break; } }
    function fmtYear(v) {
      const r = Math.round(v);
      if (Math.abs(v - r) < 1e-6) return String(r);
      return String(Math.round(v * 10) / 10);
    }

    return Object.assign(base({ stagger: 8 }), {
      grid: { left: 6, right: 16, top: 30, bottom: 6, containLabel: true },
      /* 两条口径完全相同的 xAxis 共用同一 grid：index 0 在底部（数据轴，泳道色块按它定位），
         index 1 在顶部（position:'top'），仅作镜像显示，让上方也有一条与下方一致的时间刻度。
         系列默认用 xAxisIndex 0，顶部轴纯展示，不影响色块坐标。 */
      xAxis: [
        Object.assign({ type: 'value', min: axMin, max: axMax, interval: axStep }, axisCommon(), {
          axisLabel: { color: T.text3, fontSize: 10.5, formatter: fmtYear },
          splitLine: { show: false }
        }),
        Object.assign({ type: 'value', min: axMin, max: axMax, interval: axStep, position: 'top', gridIndex: 0 }, axisCommon(), {
          axisLabel: { color: T.text3, fontSize: 10.5, formatter: fmtYear },
          axisLine: { show: true, lineStyle: { color: EDGE, width: 1 } },
          axisTick: { show: false },
          splitLine: { show: false }
        })
      ],
      yAxis: Object.assign({ type: 'category', data: cats, inverse: true }, axisCommon(), {
        splitLine: { show: false },
        axisLabel: {
          color: T.text2, fontSize: 13,
          formatter: function (v, i) { return rich['ic' + i] ? '{ic' + i + '|}{nm|' + v + '}' : '{nm|' + v + '}'; },
          rich: rich
        }
      }),
      tooltip: {
        /* ★ 2026-11-01 去掉 confine：
           confine:true 会把弹窗强行关在图表矩形内，于是「贴着图表顶边的项目条」
           弹出的框只能压在光标下面，鼠标正好挡住内容。改为不限制边界，统一走 tipPos：
             · 默认放在光标正上方（水平居中）；
             · 上方放不下才翻到光标下方，且始终留出 18px 让开鼠标；
             · 左右 / 底部越出视口时再收进来。 */
        confine: false, backgroundColor: T.elev, borderColor: T.border, borderWidth: 1,
        textStyle: { color: T.text, fontSize: 12 },
        position: tipPos,
        /* 跟随鼠标：把姓名 + 国旗 + 起止时间 + 持有天数直接显示在光标旁，
           取代原先图表下方那份冗长的持有者清单。
           2026-11-01 起再补两段：
             · 纪录类型（世界 / 亚洲 / 中国 …，由调用方传 opts.recLabel）；
             · 段内刷新明细 —— 同一个人连续破纪录时色块是合并的，这里把每一次的日期列出来。
           刷新日期用「小胶囊 + 三列栅格」排布（原来是一串「A · B · C …」长文本，
           次数一多就会顶出弹窗；后来改成最多 9 枚 + 「+N」，用户要求**全部列出**，
           所以现在不做截断，靠固定列宽的栅格保证对齐、整齐。 */
        extraCssText: 'box-shadow:0 6px 20px rgba(0,0,0,.14);border-radius:10px;max-width:312px;pointer-events:none;',
        formatter: function (p) {
          const v = p.data.value;
          const days = v[6] || 0;
          const iso = String(v[5] || '').toUpperCase();
          function fd(dn) { const s = String(dn || ''); return s.length === 8 ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) : (LANE_I18N.now || '至今'); }
          const flagTag = iso ? '<img src="' + flagUri(iso) + '" style="width:15px;height:11px;vertical-align:-1px;margin-right:4px" alt="">' : '';
          /* 抬头：优先用这一段自己的级别（数据里同一份成绩会同时进 WR / 洲 / 国家三条链，
             所以「筛选亚洲」时也可能有真正的世界纪录段），没有才退回整体口径。
             2026-11-02 起抬头改为**胶囊徽标**（WR / AsR / OcR / NR …，加全称），
             外观与配色跟「历史地位」排名页选手卡里的 WR / CR / NR 胶囊完全共用
             .rec-chip.lv-* 这一套 css：WR 红 / 洲纪录橙 / NR 绿。
             缺 lv（旧数据包 / 其他调用方）时退回原来的纯文字抬头。 */
          const lv = (p.data && p.data.lv) || null;
          const labTxt = (p.data && p.data.lab) || opts.recLabel;
          const recTag = lv
            ? '<div style="margin-bottom:3px"><span class="rec-chip lv-' + (lv.cls || '') + '">' +
              '<b>' + esc(lv.code) + '</b><i>' + esc(lv.name) + '</i></span></div>'
            : (labTxt ? '<div style="font-size:11px;opacity:.7;margin-bottom:2px">' + esc(labTxt) + '</div>' : '');
          /* ── 多人段：列出全部并列者（口径 A）────────────────────────────
             这一段里 2~6 个人同时持有同一条纪录，所以不能只写一个人名：
             抬头写「N人共享 · 成绩 X」（口语化，不再写「多人 / 多人共享 · N 人」两截），
             下面按加入先后逐行列出「国旗 + 姓名 + 自哪天起 + 已持有多少天」。
             各自的天数 = 加入日 → 本段结束（同一段里每人的计时是并行的，不是分摊）。 */
          const mm = p.data && p.data.multi;
          if (mm && mm.length > 1) {
            const shareTxt = String(LANE_I18N.shareN || '{n}人共享').split('{n}').join(String(mm.length));
            const resTxt = (p.data && p.data.res) || '';
            const head = recTag + '<div style="display:flex;align-items:baseline;gap:6px;margin-bottom:3px;flex-wrap:wrap">' +
              '<b>' + esc(shareTxt) + '</b>' +
              (resTxt
                ? '<span style="font-size:11px;opacity:.7">' + esc(LANE_I18N.result || '成绩') + '</span>' +
                  '<b style="font-size:13px;letter-spacing:.2px">' + esc(resTxt) + '</b>'
                : '') +
              '</div>' +
              '<div style="font-size:11.5px;opacity:.85">' + fd(v[7]) + ' → ' + fd(v[8]) + ' · <b>' + days + '</b> ' + (LANE_I18N.day || '天') + '</div>';
            let rows = '';
            for (let i = 0; i < mm.length; i++) {
              const h = mm[i];
              const own = dnDays(h.from, v[8]);
              rows += '<div class="tl-tip-mrow">' +
                '<span class="tl-tip-mname">' +
                (h.iso ? '<img src="' + flagUri(String(h.iso).toUpperCase()) + '" style="width:15px;height:11px;vertical-align:-1px;margin-right:4px" alt="">' : '') +
                '<b>' + esc(h.name) + '</b></span>' +
                '<span class="tl-tip-mdays">' + (LANE_I18N.since || '自') + ' ' + fd(h.from) +
                ' · ' + own + ' ' + (LANE_I18N.day || '天') + '</span>' +
                '</div>';
            }
            return head + '<div class="tl-tip-multi">' + rows + '</div>';
          }
          /* 单人段抬头下面也补一行「成绩 X」（2026-12-14 起 ETL 对每段都下发 r）：
             多人段的成绩写在抬头同一行，单人段姓名独占一行，所以成绩另起一行放，
             字号更高一档加粗，与多人段里的成绩视觉权重一致。 */
          const soloRes = (p.data && p.data.res) || '';
          let h = recTag + '<div style="display:flex;align-items:center;gap:2px">' + flagTag + '<b>' + esc(v[4]) + '</b></div>' +
            (soloRes
              ? '<div style="margin-top:3px;font-size:11.5px"><span style="opacity:.7">' +
                esc(LANE_I18N.result || '成绩') + '</span> <b style="font-size:13px;letter-spacing:.2px">' +
                esc(soloRes) + '</b></div>'
              : '') +
            '<div style="margin-top:3px;font-size:11.5px;opacity:.85">' + fd(v[7]) + ' → ' + fd(v[8]) + '</div>' +
            '<div style="margin-top:2px;font-size:11.5px"><b>' + days + '</b> ' + (LANE_I18N.day || '天') + '</div>';
          const subs = p.data.subs;
          const slv = p.data.slv;
          if (subs && subs.length > 1) {
            /* 逐条标「与抬头不同级」的刷新（2026-11-02 用户要求）：
               合并段以 WR 开场、后来 WR 被别人拿走，他之后推进的只是洲纪录 —— 抬头写 WR，
               这一串日期里却混着 AsR。这里给级别不等于抬头的日期挂一枚小胶囊（WR/AsR/NR…），
               与抬头同级的日期保持原样（留空＝就是抬头那个级别），干扰最小、信息最全。
               出现小胶囊时栅格从 3 列降为 2 列，保证「日期 + 胶囊」不被裁掉。 */
            let chips = '', tagged = 0;
            for (let i = 0; i < subs.length; i++) {
              const b = slv && slv[i];
              const diff = !!(b && lv && b.code !== lv.code);
              if (diff) tagged++;
              chips += '<i>' + fd(subs[i]) +
                (diff ? '<em class="tl-tip-lv lv-' + (b.cls || '') + '">' + esc(b.code) + '</em>' : '') + '</i>';
            }
            h += '<div class="tl-tip-sub">' +
              '<div class="tl-tip-sub-h">' + (LANE_I18N.refresh || '刷新') + ' ' + subs.length + ' ' + (LANE_I18N.times || '次') + '</div>' +
              '<div class="tl-tip-chips' + (tagged ? ' has-lv' : '') + '">' + chips + '</div></div>';
          }
          /* 点击色块可跳转选手主页 —— 在弹窗底部提示一句，避免只能靠猜 */
          if (LANE_I18N.click) {
            h += '<div style="margin-top:6px;font-size:10.5px;opacity:.55">' + esc(LANE_I18N.click) + '</div>';
          }
          return h;
        }
      },
      series: [{
        type: 'custom', renderItem: renderItem, encode: { x: [0, 2], y: 1 },
        data: data,
        itemStyle: { opacity: 0.94 },
        emphasis: { itemStyle: { opacity: 1 } }
      }]
    });
  }
  let LANE_I18N = {
    mo: '个月', y: '年', multi: '多人', shared: '多人共享', people: '人', since: '自',
    shareN: '{n}人共享', result: '成绩'
  };
  function setLaneI18n(o) { LANE_I18N = o || LANE_I18N; }

  /* ---------- 折线 ---------- */
  function lineChart(series, opts) {
    opts = opts || {};
    const T = pal();
    return Object.assign(base({ stagger: 40 }), {
      grid: { left: 6, right: 16, top: 14, bottom: 24, containLabel: true },
      xAxis: Object.assign({ type: opts.xType || 'category', data: opts.cats, boundaryGap: false }, axisCommon(), { splitLine: { show: false } }),
      yAxis: Object.assign({
        type: 'value', inverse: !!opts.inverse, min: opts.min, max: opts.max,
        axisLabel: { color: T.text3, fontSize: 11, formatter: opts.yFmt }
      }, axisCommon()),
      tooltip: Object.assign({ trigger: 'axis' }, base().tooltip),
      series: series.map(function (s) {
        return {
          name: s.name, type: 'line', smooth: 0.3, symbol: 'circle', symbolSize: 6,
          data: s.pts.map(function (p) { return p[1]; }),
          lineStyle: { width: 2.4, color: s.color }, itemStyle: { color: s.color },
          areaStyle: opts.area ? { color: s.color, opacity: 0.12 } : undefined
        };
      })
    });
  }

  /* ---------- 数值区间直方图（WCA 全项目成绩分布） ----------
     新数据带 edges（变宽桶边界）：头部细分、稀疏尾部合并，所有极值都入桶。
     每个桶仍占一个柱位（与截尾版同样的等距观感，主体形状直观），
     合并出的宽桶用浅色 + 区间标签提示，真实区间与人数在 tooltip 里给出。
     没有 edges 的旧产物继续走原等宽路径，保持向后兼容。 */
  function histogram(data, opts) {
    opts = opts || {};
    const T = pal();
    const h = data || {};
    const counts = h.counts || [];
    const x0 = Number(h.x0) || 0;
    const step = Number(h.step) || 1;
    const dec = step < 0.1 ? 3 : step < 1 ? 2 : step < 10 ? 1 : 0;
    const edges = (Array.isArray(h.edges) && h.edges.length === counts.length + 1) ? h.edges : null;
    const lastI = counts.length - 1;
    const openLast = !!(h.openEnd && edges && lastI >= 0);
    const wide = function (i) { return !!edges && (openLast && i === lastI || (edges[i + 1] - edges[i]) > step * 1.5); };
    const tipHtml = function (i, a, b, d) {
      if (i < 0 || i >= counts.length) return '';
      const open = openLast && i === lastI;
      const range = open ? (h.lastLabel || round(a, d) + '+') : round(a, d) + ' – ' + round(b, d);
      let s = '<b>' + range + ' ' + esc(opts.unit || '') +
        (wide(i) ? '（合并区间）' : '') + '</b><br>' +
        esc(opts.barName || '') + ': <b>' + U.num(counts[i]) + '</b>';
      if (h.normal && h.normal[i] != null) s += '<br>' + esc(opts.normalName || 'Normal') + ': ' + U.num(h.normal[i]);
      if (h.lognormal && h.lognormal[i] != null) s += '<br>' + esc(opts.lognormalName || 'Lognormal') + ': ' + U.num(h.lognormal[i]);
      return s;
    };
    const axisTitles = {
      name: opts.xName || '', nameLocation: 'middle', nameGap: 26,
      nameTextStyle: { color: T.text3, fontSize: 11 }
    };
    const yAxisCfg = Object.assign({
      type: 'value', name: opts.yName || '', nameTextStyle: { color: T.text3, fontSize: 11 },
      minInterval: 1
    }, axisCommon());
    const shell = function (xAxis, series, hasCurves) {
      return Object.assign(base({ stagger: 35 }), {
        grid: { left: 6, right: 18, top: hasCurves ? 42 : 18, bottom: 8, containLabel: true },
        legend: hasCurves ? {
          top: 4, left: 'center', itemWidth: 18, itemHeight: 10,
          textStyle: { color: T.text3, fontSize: 11 },
          data: series.slice(1).map(function (s) { return s.name; })
        } : undefined,
        xAxis: xAxis, yAxis: yAxisCfg, series: series
      });
    };

    const labels = counts.map(function (_, i) {
      if (!edges) return round(x0 + i * step, dec);
      if (openLast && i === lastI) return h.lastLabel || round(edges[i], dec) + '+';
      return wide(i) ? round(edges[i], dec) + '–' + round(edges[i + 1], dec) : round(edges[i], dec);
    });
    const series = [{
      name: opts.barName || '', type: 'bar', barMaxWidth: 22,
      itemStyle: { color: T.accent, borderRadius: [3, 3, 0, 0], opacity: 0.82 },
      data: counts.map(function (c, i) {
        return wide(i) ? { value: c, itemStyle: { color: T.accent, opacity: 0.45 } } : c;
      }),
      emphasis: { itemStyle: { opacity: 1 } }
    }];
    if (h.normal && h.normal.length) series.push({
      name: opts.normalName || 'Normal', type: 'line', data: h.normal,
      smooth: 0.25, symbol: 'none', lineStyle: { color: '#e2a63b', width: 2, type: 'dashed' },
      itemStyle: { color: '#e2a63b' }, z: 5
    });
    if (h.lognormal && h.lognormal.length) series.push({
      name: opts.lognormalName || 'Lognormal', type: 'line', data: h.lognormal,
      smooth: 0.25, symbol: 'none', lineStyle: { color: '#3fa06a', width: 2 },
      itemStyle: { color: '#3fa06a' }, z: 6
    });
    const cfg = shell(Object.assign({
      type: 'category', data: labels, boundaryGap: true
    }, axisTitles, axisCommon(), {
      splitLine: { show: false },
      axisLabel: { color: T.text3, fontSize: 10.5, interval: 'auto', hideOverlap: true }
    }), series, series.length > 1);
    cfg.tooltip = Object.assign({
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: function (ps) {
        const i = ps && ps[0] ? ps[0].dataIndex : -1;
        if (!edges) return tipHtml(i, x0 + i * step, x0 + (i + 1) * step, dec);
        return tipHtml(i, edges[i], edges[i + 1], dec);
      }
    }, base().tooltip);
    return cfg;
  }

  /* ---------- 分组柱（国家实力 / 榜单） ---------- */
  function groupBars(items, opts) {
    opts = opts || {};
    const T = pal();
    return Object.assign(base({ stagger: 45 }), {
      grid: { left: 6, right: 12, top: 16, bottom: 6, containLabel: true },
      xAxis: Object.assign({ type: 'category', data: items.map(function (d) { return d.label; }) }, axisCommon(), { splitLine: { show: false }, axisLabel: { color: T.text3, fontSize: 11, interval: 0, rotate: opts.rotate || 0 } }),
      yAxis: Object.assign({ type: 'value' }, axisCommon()),
      tooltip: Object.assign({ trigger: 'axis', axisPointer: { type: 'shadow' } }, base().tooltip),
      series: [{
        type: 'bar', barMaxWidth: 34,
        itemStyle: { borderRadius: [5, 5, 0, 0] },
        label: { show: true, position: 'top', color: T.text3, fontSize: 10.5, formatter: function (p) { return round(p.value, 1); } },
        data: items.map(function (d, i) { return { value: round(d.value), itemStyle: { color: d.color || T.m[i % 7] } }; })
      }]
    });
  }

  /* ---------- 双向对比条（PK 逐模块差值） ---------- */
  function diverging(items, opts) {
    opts = opts || {};
    const T = pal();
    /* 数据兼容两种形状：
       · 本站 PK 页传入 { name, d:[vA, vB] }（d 为各序列取值数组）
       · 旧式裸数组 [vA, vB]（无分类名）
       统一先归一为「每项的取值数组 arr」，再按序列下标 si 取数，
       避免直接读 d[si] 时对象形态下取到 undefined → NaN → 整张图空白。 */
    const valOf = function (d, si) {
      const arr = Array.isArray(d) ? d : (d && (d.d || d.values));
      return Number((arr && arr[si]) || 0);
    };
    return Object.assign(base({ stagger: 40 }), {
      grid: { left: 6, right: 12, top: 10, bottom: 6, containLabel: true },
      xAxis: Object.assign({ type: 'value' }, axisCommon()),
      yAxis: Object.assign({ type: 'category', inverse: true, data: items.map(function (d) { return d && d.name != null ? d.name : ''; }) }, axisCommon(), { splitLine: { show: false }, axisLabel: { color: T.text2, fontSize: 11.5 } }),
      tooltip: Object.assign({ trigger: 'axis', axisPointer: { type: 'shadow' } }, base().tooltip),
      series: (opts.series || []).map(function (s, si) {
        return {
          name: s.name, type: 'bar', stack: 'x', barMaxWidth: 20,
          itemStyle: { color: s.color, borderRadius: 3 },
          label: { show: true, position: si === 0 ? 'left' : 'right', color: T.text2, fontSize: 10.5, formatter: function (p) { return Math.abs(p.value) > 0.05 ? round(Math.abs(p.value), 1) : ''; } },
          data: items.map(function (d) { const v = valOf(d, si); return si === 0 ? -Math.abs(v) : Math.abs(v); })
        };
      })
    });
  }

  /* ---------- 仪表盘（稳健性） ---------- */
  function gauge(value, opts) {
    opts = opts || {};
    const T = pal();
    return Object.assign(base(), {
      series: [{
        type: 'gauge', startAngle: 200, endAngle: -20, radius: '96%',
        min: 0, max: 100, splitNumber: 5,
        axisLine: {
          lineStyle: {
            width: 12,
            color: [[0.5, T.border2], [0.75, cssVar('--m2', '#ef8f3c')], [1, cssVar('--m4', '#3fa06a')]]
          }
        },
        pointer: { icon: 'path://M2.9,0.7L2.9,0.7c1.4,0,2.6,1.2,2.6,2.6v115c0,1.4-1.2,2.6-2.6,2.6l0,0c-1.4,0-2.6-1.2-2.6-2.6V3.3C0.3,1.9,1.4,0.7,2.9,0.7z', width: 6, length: '62%', offsetCenter: [0, '5%'], itemStyle: { color: T.accent } },
        axisTick: { distance: -14, length: 5, lineStyle: { color: T.border, width: 1 } },
        splitLine: { distance: -16, length: 12, lineStyle: { color: T.border2, width: 2 } },
        axisLabel: { distance: -8, color: T.text3, fontSize: 10 },
        anchor: { show: true, size: 12, itemStyle: { color: T.accent } },
        title: { show: false },
        detail: { valueAnimation: true, fontSize: 24, fontWeight: 600, color: T.text, offsetCenter: [0, '38%'], formatter: '{value}%' },
        data: [{ value: round(value, 1) }]
      }]
    });
  }

  /* ---------- 散点象限（效率 vs 成就） ---------- */
  function scatter(points, opts) {
    opts = opts || {};
    const T = pal();
    const starColor = opts.starColor || '#e2a63b';
    /* 数据点：[x, y, 名字, 大小权重(WR数), 是否星标]。星标点用金色大点并在图上标注名字。 */
    function decorate(d) {
      const isStar = !!d[4];
      return {
        value: [d[0], d[1]],
        name: d[2],
        symbolSize: isStar ? 17 : (7 + Math.sqrt(Math.max(0, d[3] || 0)) * 0.8),
        itemStyle: { color: isStar ? starColor : T.accent, opacity: isStar ? 1 : 0.62,
                     borderColor: isStar ? T.text : EDGE, borderWidth: isStar ? 1.2 : 1 },
        label: (opts.nameLabels && isStar) ? {
          show: true, formatter: d[2], position: 'top', color: T.text,
          fontSize: 10.5, fontWeight: 600, distance: 4
        } : { show: false }
      };
    }
    return Object.assign(base({ stagger: 20 }), {
      grid: { left: 6, right: 26, top: 26, bottom: 24, containLabel: true },
      xAxis: Object.assign({ type: 'value', name: opts.xName || '', nameTextStyle: { color: T.text3, fontSize: 11 }, nameLocation: 'middle', nameGap: 22 }, axisCommon()),
      yAxis: Object.assign({ type: 'value', name: opts.yName || '', nameTextStyle: { color: T.text3, fontSize: 11 } }, axisCommon()),
      tooltip: Object.assign({ trigger: 'item', formatter: function (p) { return (p.data && p.data.name) || ''; } }, base().tooltip),
      series: [{
        type: 'scatter',
        emphasis: { scale: 1.35, itemStyle: { opacity: 1 } },
        data: points.map(decorate)
      }]
    });
  }

  function round(x, n) { const p = Math.pow(10, n == null ? 2 : n); return Math.round(x * p) / p; }
  /* 两位小数的固定显示（竞速图条尾 / 悬浮框）：与全站分数口径一致 */
  function f2(v) { const n = Number(v); return (isFinite(n) ? Math.round(n * 100) / 100 : 0).toFixed(2); }

  /* ---------- 统一挂载：扫描 [data-ec] ---------- */
  function mount(root) {
    if (!has()) return;
    refreshPalette();
    const scope = root || document;
    const nodes = scope.querySelectorAll ? scope.querySelectorAll('.ec[data-ec]') : [];
    Array.prototype.forEach.call(nodes, function (el) {
      let opt = null;
      try { opt = JSON.parse(el.getAttribute('data-ec')); } catch (e) { opt = null; }
      if (!opt) return;
      const builder = BUILDERS[opt.type];
      if (!builder) return;
      try {
        const o = builder(opt.data || {}, opt.opts || {});
        o.backgroundColor = 'transparent';
        resolveDeep(o);
        render(el, o, opt.opts || {});
        /* 记下原始 spec：主题切换时 repaint() 要用新调色板重跑 builder，
           而 data-ec 属性下面会被删掉（避免重复挂载）。 */
        el.__ecSpec = opt;
        el.removeAttribute('data-ec');
      } catch (e) { /* 单个图表失败不影响其余 */ }
    });
  }
  /* ★ 2026-11-07 第六轮：只重绘 canvas，不重建整页 DOM。
     以前主题切换靠 app.js 的 render(true) 换掉 #view.innerHTML 来触发重新挂载，
     代价是登顶徽标的跑马灯动画从头重播、crownNameFit() 重新 remove/add .run，
     徽标宽度先窄后宽 → 用户反馈「登顶徽标左右抖动」。现在 pal() 刷新后直接
     用 __ecSpec 重跑 builder，ECharts 实例复用同一个 canvas 节点。
     时间轴竞速图不走 data-ec（由 pages-extra 逐帧绘制），app.js 会单独调
     P.drawTimeline(box)。 */
  function repaint(root) {
    if (!has()) return;
    refreshPalette();
    const scope = root || document;
    const nodes = scope.querySelectorAll ? scope.querySelectorAll('.ec') : [];
    Array.prototype.forEach.call(nodes, function (el) {
      const spec = el.__ecSpec;
      if (!spec) return;
      const builder = BUILDERS[spec.type];
      if (!builder) return;
      try { if (!window.echarts.getInstanceByDom(el)) return; } catch (e) { return; }
      try {
        const o = builder(spec.data || {}, spec.opts || {});
        o.backgroundColor = 'transparent';
        resolveDeep(o);
        render(el, o, spec.opts || {});
      } catch (e) { /* 单图失败不影响其余 */ }
    });
  }

  const BUILDERS = {
    stacked: stacked, grouped: grouped, waterfall: waterfall, donut: donut, radar: radar, bump: bump,
    barRace: barRace, lanes: lanes, line: lineChart, groupBars: groupBars, histogram: histogram,
    setLaneI18n: setLaneI18n, flagUri: flagUri,
    diverging: diverging, gauge: gauge, scatter: scatter
  };

  window.Charts = {
    has: has, mount: mount, render: render, refresh: refreshPalette, repaint: repaint,
    dispose: disposeWithin,
    theme: pal, round: round,
    radarRatio: radarRatio, radarRatioInv: radarRatioInv,
    resolveColor: resolveColor, resolveDeep: resolveDeep,
    stacked: stacked, grouped: grouped, waterfall: waterfall, donut: donut, radar: radar, bump: bump,
    barRace: barRace, lanes: lanes, line: lineChart, groupBars: groupBars, histogram: histogram,
    setLaneI18n: setLaneI18n, flagUri: flagUri,
    _laneColorOf: laneColorOf, _laneColorAudit: laneColorAudit,
    diverging: diverging, gauge: gauge, scatter: scatter
  };
})();
