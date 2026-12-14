/* ============================================================
   pages-sixdim.js — 六维分数细则（参数设置页的子页面）
   ------------------------------------------------------------
   由原独立实验页 sixdim.html 迁移而来（旧页已于 2026-11-04 晚删除），首批修复两处结构性 bug：

   ① 表头与表内容不对齐：旧 render() 里 `cells += DIMS.filter(...)` 是**无条件**
      执行的，导致「六维总分」视图下每行有 15 列、表头只有 9 列（多出重复的
      6 个维度列），列错位一整屏。现在表头与表体统一由 colsFor(dim) 生成，
      列数与列序恒等，任何维度下都是 9 列。

   ② 莫名其妙的条状物：旧 CSS 定义了 `.bar-cell{position:relative}` 却从未给
      任何 <td> 加上这个类，于是 `.bar{position:absolute}` 相对表格/页面左上角
      定位，几十条半透明色条全部堆在表格外。现在色条放在带 `.sd-cell` 的
      单元格里（position:relative + overflow:hidden），数值另用 `.sd-val`
      提升层级，色条永远被裁在单元格内部。

   数据 js/sixdim_data.js 约 7.3MB，**只在进入本子页面时动态加载**，
   绝不阻塞首屏（首屏已有 65MB 的 data.js）。
   ============================================================ */
(function () {
  const t = window.I18N, U = window.U;
  const P = window.P || (window.P = {});
  const esc = U && U.esc ? U.esc : function (s) { return String(s == null ? '' : s); };

  /* M6 是预留空槽（权重 0，全列恒为 0），不占表格列；启用新维时把它加回来即可。 */
  const DIMS = ['M1', 'M2', 'M3', 'M4', 'M5'];
  const DIM_EN = {
    M1: 'Record holding', M2: 'Achievements', M3: 'Stability',
    M4: 'Dominance', M5: 'WR ratio', M6: 'Reserved'
  };
  const COLOR = {
    total: 'var(--accent)',
    M1: 'var(--m1)', M2: 'var(--m2)', M3: 'var(--m3)',
    M4: 'var(--m4)', M5: 'var(--m5)', M6: 'var(--m6)'
  };

  /* 语言包：站点 i18n 里没有本页专属文案，集中在此，避免散落硬编码 */
  function L() {
    const en = t && t.isEn && t.isEn();
    return en ? {
      title: 'Six-dimension score breakdown',
      sub: 'Per-player scores for M1–M5 and the weighted total (M6 is a reserved empty slot). Switch a dimension to re-sort, filter by gender, or search by name / WCA ID.',
      tabDoc: 'Model & parameters', tabThis: 'Score breakdown',
      total: 'Total', all: 'All', male: 'Male', female: 'Female',
      search: 'Search name / WCA ID…',
      empty: 'No matching players',
      count: '{n} matched',
      range: 'Rows {a}–{b} of {n}', rowLabel: 'Player',
      loading: 'Loading six-dimension scores (about 7 MB)…',
      fail: 'Could not load the score data. Please check your connection and refresh.',
      rank: '#', player: 'Player', totalCol: 'Weighted total', idCol: 'WCA ID',
      snapshot: 'Snapshot {d} · {n} players',
      snapshotStale: 'Live leaderboard data is {d} days newer — the ranking takes precedence',
      weights: 'Weights',
      noteTitle: 'Method',
      noteBody: 'Weighted total = Σ (dimension score × weight); each dimension is accumulated from per-event contributions normalised to the event leader. Weights: M1 record ownership .47 / M2 achievements .28 / M3 stability .06 / M4 dominance .13 / M5 WR ratio .06 / M6 reserved 0.',
      noteStatic: 'This is a static full-scope snapshot. Gender filtering and search run in the browser; event / track / as-of cuts require a rerun of the unified engine (etl/score/sixdim.js) and are not available here. Data is embedded in js/sixdim_data.js and is independent of the live leaderboard.',
      chipsTotal: 'Weighted total'
    } : {
      title: '六维分数细则',
      sub: '逐人查看 M1–M5 各维得分与加权总分（M6 为预留空槽，暂不计分）。可切换维度排序、按性别筛选、按姓名或 WCA ID 搜索。',
      tabDoc: '参数设置', tabThis: '六维分数细则',
      total: '六维总分', all: '全部', male: '男', female: '女',
      search: '搜索选手姓名 / WCA ID…',
      empty: '无匹配选手',
      count: '{n} 人符合',
      range: '第 {a}–{b} 人 / 共 {n} 人', rowLabel: '选手',
      loading: '正在加载六维分数数据（约 7 MB）…',
      fail: '分数数据加载失败，请检查网络后刷新重试。',
      rank: '#', player: '选手', totalCol: '六维总分', idCol: 'WCA ID',
      snapshot: '数据快照 {d} · {n} 名选手',
      snapshotStale: '榜单数据比本快照新 {d} 天，排名请以榜单为准',
      weights: '权重',
      noteTitle: '口径说明',
      noteBody: '六维总分 = Σ 维度分（同筛选范围内按榜首 = 1 归一）× 维度权重，各维度内部先按项目小计 × 项目系数累加。权重：M1 纪录持有 .47 / M2 赛事成就 .28 / M3 稳定性 .06 / M4 统治力 .13 / M5 纪录比 .06 / M6 待定 0。',
      noteStatic: '本页为全量口径的静态快照：性别筛选与搜索在页面内完成；项目 / 轨道 / as-of 时间截取需经统一引擎（etl/score/sixdim.js）重算，暂不进本页。数据由 js/sixdim_data.js 内嵌，与站点正式榜单相互独立、互不影响。',
      chipsTotal: '六维总分'
    };
  }

  function dimName(d, l, metaLabels) {
    if (d === 'total') return l.total;
    const zh = (metaLabels && metaLabels[d]) || d;
    return d + ' ' + (t && t.isEn && t.isEn() ? (DIM_EN[d] || d) : zh);
  }

  /* ★ 唯一的列定义来源：表头与表体都从这里取，列数 / 列序永远一致。
     返回 [{key, label, cls, cur}] —— cur 表示该列是当前排序维度（加粗放大）。
     2026-11-04 晚（第十三轮）：色条整块删除，改为「数字本身用该维度颜色」，
     所以这里不再有 bar 标记，列宽也随之收窄。 */
  function colsFor(dim, l, metaLabels) {
    /* 2026-11-29：WCA ID 从姓名单元格里的小字拆成独立一列，紧跟姓名；
       姓名本身改成指向 #/player/<id> 的链接（原先是纯文本，进不了选手主页）。 */
    const cols = [
      { key: 'rk', label: l.rank, cls: 'sd-rk tl', cur: false },
      { key: 'nm', label: l.player, cls: 'sd-nm tl', cur: false },
      { key: 'id', label: l.idCol, cls: 'sd-id tl', cur: false }
    ];
    if (dim !== 'total') {
      cols.push({ key: dim, label: dimName(dim, l, metaLabels), cls: 'sd-cur', cur: true });
    }
    DIMS.filter(function (d) { return d !== dim; }).forEach(function (d) {
      cols.push({ key: d, label: dimName(d, l, metaLabels), cls: 'sd-off sd-sm', cur: false });
    });
    cols.push({
      key: 't', label: l.totalCol,
      cls: dim === 'total' ? 'sd-cur' : 'sd-tot',
      cur: dim === 'total'
    });
    return cols;
  }

  /* 某一列数字的颜色：六维各用自己的主色，六维总分用强调色 */
  function colorOf(key) {
    if (key === 't') return 'var(--accent)';
    return COLOR[key] || 'var(--text)';
  }

  /* 每页固定 20 人（2026-11-04 用户要求；原先是「加载更多，每次 +100」） */
  const PER_PAGE = 20;

  function fmt(v) {
    const x = Number(v) || 0;
    return x >= 1 ? x.toFixed(2) : x.toFixed(3);
  }

  function view(D, st) {
    const key = st.dim === 'total' ? 't' : st.dim;
    const q = st.q;
    const arr = D.rows.filter(function (r) {
      if (st.g !== 'all' && r.g !== st.g) return false;
      if (q && String(r.n).toLowerCase().indexOf(q) < 0 && String(r.id).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    arr.sort(function (a, b) { return (Number(b[key]) || 0) - (Number(a[key]) || 0); });
    return { arr: arr, key: key };
  }

  /* 页码与切片的统一来源（纯函数，便于冒烟直接校验边界）：
     页码越界（搜索后结果变少、切维度后人数变化）会自动夹回有效区间，不会出现空白页。 */
  function pagingOf(total, st) {
    const per = Math.max(1, parseInt(st && st.per, 10) || PER_PAGE);
    const pages = Math.max(1, Math.ceil(total / per));
    let page = parseInt(st && st.page, 10) || 1;
    page = Math.min(Math.max(1, page), pages);
    return { per: per, pages: pages, page: page, from: (page - 1) * per, to: Math.min(page * per, total) };
  }

  /* 单元格：只留数字，用该维度的颜色着色（2026-11-04 晚用户要求删除分数条）。
     条状图与排行榜一致但在这里显得拥挤 —— 20 行 × 7 列全是条会盖过数字本身，
     所以回到「颜色即维度」：M1 玫粉 / M2 红 / M3 金 / M4 绿 / M5 蓝 / M6 紫，总分用强调色。 */

  /* 底部分页条：结构 / 类名与榜单页的 .pager 完全一致（« ‹ 1 2 3 › » + 「第 a–b 人 / 共 n 人」） */
  function pagerHtml(total, pg, l) {
    if (pg.pages <= 1) return '';
    const from = Math.max(1, Math.min(pg.page - 2, pg.pages - 4));
    const to = Math.min(pg.pages, from + 4);
    let nums = '';
    for (let i = from; i <= to; i++) {
      nums += '<button type="button" data-sdpage="' + i + '"' + (i === pg.page ? ' class="on"' : '') + '>' + i + '</button>';
    }
    const a = total ? pg.from + 1 : 0, b = pg.to;
    return '<button type="button" data-sdpage="1"' + (pg.page === 1 ? ' disabled' : '') + ' aria-label="first">«</button>' +
      '<button type="button" data-sdpage="' + (pg.page - 1) + '"' + (pg.page === 1 ? ' disabled' : '') + ' aria-label="prev">‹</button>' +
      '<div class="pages">' + nums + '</div>' +
      '<button type="button" data-sdpage="' + (pg.page + 1) + '"' + (pg.page === pg.pages ? ' disabled' : '') + ' aria-label="next">›</button>' +
      '<button type="button" data-sdpage="' + pg.pages + '"' + (pg.page === pg.pages ? ' disabled' : '') + ' aria-label="last">»</button>' +
      '<span class="info">' + esc(l.range.replace('{a}', String(a)).replace('{b}', String(b)).replace('{n}', String(total))) + '</span>';
  }

  /* 纯函数：生成表头与表体 HTML。抽出供冒烟测试直接校验「列数一致 / 分页边界」。 */
  function tableHtml(D, st, l) {
    const labels = (D.meta && D.meta.labels) || {};
    const cols = colsFor(st.dim, l, labels);
    const v = view(D, st);
    const pg = pagingOf(v.arr.length, st);
    const show = v.arr.slice(pg.from, pg.to);

    const head = cols.map(function (c) {
      return '<th scope="col" class="' + c.cls + '">' + c.label + '</th>';
    }).join('');

    const body = show.map(function (r, i) {
      const no = pg.from + i + 1;
      return '<tr>' + cols.map(function (c) {
        if (c.key === 'rk') {
          return '<td class="sd-rk tl' + (no <= 3 ? ' sd-top3' : '') + '">' + no + '</td>';
        }
        if (c.key === 'nm') {
          return '<td class="sd-nm tl"><a class="linkish" href="#/player/' + encodeURIComponent(r.id) + '">' + esc(r.n) + '</a></td>';
        }
        /* WCA ID 单独一列（等宽字体，便于逐字核对） */
        if (c.key === 'id') {
          return '<td class="sd-id tl">' + esc(r.id) + '</td>';
        }
        /* 分数：数字即颜色（该维度主色），当前排序列加粗放大 */
        return '<td class="' + c.cls + ' sd-num" style="color:' + colorOf(c.key) + '">' +
          fmt(Number(r[c.key]) || 0) + '</td>';
      }).join('') + '</tr>';
    }).join('');

    return {
      head: head,
      body: body || '<tr><td class="sd-empty" colspan="' + cols.length + '">' + esc(l.empty) + '</td></tr>',
      cols: cols.length,
      rows: show.length,
      matched: v.arr.length,
      per: pg.per,
      page: pg.page,
      pages: pg.pages,
      pager: pagerHtml(v.arr.length, pg, l)
    };
  }

  /* ---------- 子页面骨架（不含数据） ---------- */
  function subTabs(active) {
    const l = L();
    return '<div class="sd-subtabs">' +
      '<a href="#/model" class="sd-subtab' + (active === 'doc' ? ' on' : '') + '">' + esc(l.tabDoc) + '</a>' +
      '<a href="#/model/sixdim" class="sd-subtab' + (active === 'sixdim' ? ' on' : '') + '">' + esc(l.tabThis) + '</a>' +
      '</div>';
  }

  P.sixdimSubTabs = subTabs;

  P.sixdim = function (state) {
    const l = L();
    let h = subTabs('sixdim');
    h += '<div class="page-head reveal"><h1>' + esc(l.title) + '</h1><p class="sub">' + esc(l.sub) + '</p></div>';
    h += '<div class="card reveal sd-card" id="sdRoot">';
    h += '<div class="sd-chips" id="sdChips"></div>';
    h += '<div class="sd-ctrl">';
    h += '<div class="sd-dims" id="sdDims"></div>';
    h += '<div class="seg sd-g" id="sdG">' +
      '<button type="button" data-sdg="all" class="on">' + esc(l.all) + '</button>' +
      '<button type="button" data-sdg="m">' + esc(l.male) + '</button>' +
      '<button type="button" data-sdg="f">' + esc(l.female) + '</button>' +
      '</div>';
    h += '<input type="search" class="sd-q" id="sdQ" placeholder="' + esc(l.search) + '" aria-label="' + esc(l.search) + '">';
    h += '<span class="sd-count" id="sdCount"></span>';
    h += '</div>';
    h += '<div class="table-wrap sd-wrap"><table class="data sd-table">' +
      '<thead><tr id="sdHead"></tr></thead><tbody id="sdBody"></tbody></table></div>';
    /* 分页条（原先是「加载更多」按钮）：每页固定 20 人，页码由 tableHtml 一并算出 */
    h += '<div class="pager sd-pager" id="sdPager" hidden></div>';
    h += '<div class="sd-note"><b>' + esc(l.noteTitle) + '</b>：' + esc(l.noteBody) + '<br>' + esc(l.noteStatic) + '</div>';
    h += '<div class="sd-status" id="sdStatus">' + esc(l.loading) + '</div>';
    h += '</div>';
    return h;
  };

  /* ---------- 数据懒加载 + 交互挂载 ---------- */
  let loading = null;

  function dataURL() {
    const b = document.getElementsByTagName('base')[0];
    const base = b ? (b.getAttribute('href') || './') : './';
    return base + 'js/sixdim_data.js';
  }

  function ensureData(cb) {
    if (window.SIXDIM && window.SIXDIM.rows) { cb(window.SIXDIM); return; }
    if (loading) { loading.push(cb); return; }
    loading = [cb];
    const s = document.createElement('script');
    s.src = dataURL();
    s.onload = function () {
      const D = window.SIXDIM;
      const list = loading || [];
      loading = null;
      list.forEach(function (f) { f(D && D.rows ? D : null); });
    };
    s.onerror = function () {
      const list = loading || [];
      loading = null;
      list.forEach(function (f) { f(null); });
    };
    document.head.appendChild(s);
  }

  P.sixdimMount = function () {
    const root = document.getElementById('sdRoot');
    if (!root || root.__sdMounted) return;
    root.__sdMounted = true;
    const l = L();
    const status = document.getElementById('sdStatus');
    /* page 每页 20 人（PER_PAGE）；换维度 / 换性别 / 改搜索词一律回到第 1 页 */
    const st = { dim: 'total', g: 'all', q: '', page: 1, per: PER_PAGE };

    const dimsEl = document.getElementById('sdDims');
    const gEl = document.getElementById('sdG');
    const qEl = document.getElementById('sdQ');
    const headEl = document.getElementById('sdHead');
    const bodyEl = document.getElementById('sdBody');
    const cntEl = document.getElementById('sdCount');
    const pagerEl = document.getElementById('sdPager');
    const chipsEl = document.getElementById('sdChips');

    function paint(D) {
      /* ★ 2026-11-07：7MB 数据表加载期间用户可能已切走，ensureData 的回调队列里
         还留着旧 root 的 paint。别给已脱离文档的节点跑 tableHtml / 写 innerHTML。 */
      if (!root.isConnected) return;
      if (!D) {
        if (status) { status.textContent = l.fail; status.className = 'sd-status err'; }
        return;
      }
      if (status) status.hidden = true;
      const meta = D.meta || {};
      const weights = meta.weights || {};
      const labels = meta.labels || {};
      if (chipsEl && !chipsEl.innerHTML) {
        /* 2026-11-07：细则页是随仓库入库的静态快照，而榜单由 CI 每周重建。
           两者日期差超过两周时明确提示，避免用户把旧快照当成实时榜单。 */
        let stale = '';
        try {
          const live = window.MOCK && window.MOCK.meta && window.MOCK.meta.updated;
          if (meta.generated && live) {
            const days = Math.floor((Date.parse(live) - Date.parse(meta.generated)) / 86400000);
            if (days > 14) stale = '<span class="sd-chip sd-stale">' +
              esc((l.snapshotStale || '').replace('{d}', String(days))) + '</span>';
          }
        } catch (e) { /* 日期不可解析时不做提示 */ }
        chipsEl.innerHTML = DIMS.map(function (d) {
          return '<span class="sd-chip"><b>' + esc(dimName(d, l, labels)) + '</b> ×' + esc(weights[d]) + '</span>';
        }).join('') + '<span class="sd-chip"><b>' + esc(l.chipsTotal) + '</b> = Σ ' + esc(l.weights) + '</span>' +
          '<span class="sd-chip sd-snapshot">' + esc(l.snapshot.replace('{d}', meta.generated || '—').replace('{n}', String(meta.count || D.rows.length))) + '</span>' + stale;
      }
      if (dimsEl && !dimsEl.innerHTML) {
        const keys = ['total'].concat(DIMS);
        dimsEl.innerHTML = keys.map(function (d) {
          return '<button type="button" class="sd-dim' + (d === st.dim ? ' on' : '') + '" data-sddim="' + d + '">' +
            esc(dimName(d, l, labels)) + '</button>';
        }).join('');
      }
      const res = tableHtml(D, st, l);
      if (headEl) headEl.innerHTML = res.head;
      if (bodyEl) bodyEl.innerHTML = res.body;
      if (cntEl) cntEl.textContent = l.count.replace('{n}', String(res.matched));
      if (pagerEl) {
        pagerEl.innerHTML = res.pager;
        pagerEl.hidden = res.pages <= 1;   /* 只有一页时不显示（避免「1 1」这种无意义的分页条） */
      }
    }

    function rerender() { ensureData(paint); }

    if (dimsEl) dimsEl.addEventListener('click', function (e) {
      const b = e.target.closest ? e.target.closest('[data-sddim]') : null;
      if (!b) return;
      st.dim = b.getAttribute('data-sddim'); st.page = 1;
      dimsEl.querySelectorAll('.sd-dim').forEach(function (x) { x.classList.toggle('on', x === b); });
      rerender();
    });
    if (gEl) gEl.addEventListener('click', function (e) {
      const b = e.target.closest ? e.target.closest('[data-sdg]') : null;
      if (!b) return;
      st.g = b.getAttribute('data-sdg'); st.page = 1;
      gEl.querySelectorAll('[data-sdg]').forEach(function (x) { x.classList.toggle('on', x === b); });
      rerender();
    });
    if (qEl) qEl.addEventListener('input', function () {
      st.q = String(qEl.value || '').trim().toLowerCase(); st.page = 1; rerender();
    });
    /* 分页：点页码只重画表体 / 表头 / 分页条，不重新加载数据（数据已在内存里） */
    if (pagerEl) pagerEl.addEventListener('click', function (e) {
      const b = e.target.closest ? e.target.closest('[data-sdpage]') : null;
      if (!b || b.disabled) return;
      const n = parseInt(b.getAttribute('data-sdpage'), 10);
      if (!n || n === st.page) return;
      st.page = n;
      rerender();
      /* 翻页后把表格卷回顶部，并让表头留在视野里（20 行不会一屏放不下） */
      const wrap = root.querySelector('.sd-wrap');
      if (wrap) wrap.scrollTop = 0;
      const rb = root.getBoundingClientRect();
      if (rb.top < 0) root.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });

    rerender();
  };

  /* 导出纯函数供冒烟测试做「表头列数 === 表体列数」回归断言 */
  P.sixdimCols = colsFor;
  P.sixdimTableHtml = tableHtml;
  P.sixdimLabels = L;
  P.sixdimPaging = pagingOf;
  P.sixdimPer = PER_PAGE;
})();
