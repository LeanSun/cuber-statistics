/* ============================================================
   pages-extra.js — 动态可视化 / 趣味统计 / 评分原理说明
   ============================================================ */
(function () {
  const t = window.I18N, U = window.U, M = window.MOCK, Ic = window.Icons, Pm = window.Params;
  const P = window.P || (window.P = {});
  const MOD = P.util.MOD, MODC = P.util.MODC;
  const esc = U.esc;
  const { flag, playerLink, modName, ecBox, scoreOf, infoTip, evName, contName, countryName } = P.util;

  /* 国家配色：取**该国国旗的真实主色**（2026-10-30 全量 169 国，覆盖全部有选手的国家/地区）。
     方案：以各面国旗的主色为基准，整体**提亮到舒适中明度**（亮度 +12%，区间 0.42–0.64），
     解决此前「整体加深导致偏暗、观感沉」的问题；美国固定为 #0A3161（用户指定，不提亮）。
     竞速图/泳道图按国籍取色，国旗本身另加轻微阴影描边；条内文字按色条亮度自动取黑/白。
     可在「参数设置 → 国家配色」逐国自定义（localStorage 持久化，用户覆盖优先）。 */
  const CCOL_KEY = 'goat-countrycolors-v1';
  const COUNTRY_COLORS = {
    /* —— 东亚/东南亚/南亚/中亚/西亚 —— */
    AE: '#FF2424', AF: '#00D65F', AM: '#FF172A',
    AZ: '#00C2F9', BD: '#00D69E', BH: '#EE2E44',
    BN: '#FFD632', BT: '#FFA83D', CN: '#F1513A',
    GE: '#EE2748', HK: '#F1513A', ID: '#EE2E44',
    IL: '#004BF5', IN: '#E0A366', IQ: '#EE2E44',
    IR: '#2ED154', JO: '#00D66B', JP: '#F9003C',
    KG: '#FF172A', KH: '#0047DD', KR: '#DB5D67',
    KW: '#00D66B', KZ: '#2DC6FF', LA: '#EE2E44',
    LB: '#E36368', LK: '#C21D50', MM: '#FFD83C',
    MN: '#EE2748', MO: '#00D851', MV: '#EF3053',
    MY: '#0052D6', NP: '#EE4062', OM: '#EE2E44',
    PH: '#004CE5', PK: '#03D35B', PS: '#EE2E44',
    QA: '#BF1D4E', SA: '#00D669', SG: '#D96E75',
    SY: '#EE2E44', TH: '#DA2141', TJ: '#EE2E44',
    TL: '#E75652', TM: '#00D660', TR: '#F63440',
    TW: '#FF3C3C', UZ: '#00CDF2', VN: '#E7534D',
    YE: '#EE2E44',
    /* —— 欧洲 —— */
    AD: '#0049D6', AL: '#DC6364', AT: '#DD6A73',
    BA: '#0032D6', BE: '#F63440', BG: '#00D69D',
    BY: '#D85F69', CH: '#E6564B', CY: '#9EBE55',
    CZ: '#1967BD', DE: '#FF1B1B', DK: '#F11E47',
    EE: '#0C93FF', ES: '#E01C24', FI: '#0059D6',
    FR: '#0075E1', GB: '#0243D4', GR: '#117DE8',
    HR: '#EE2748', HU: '#DB675D', IE: '#1ED184',
    IS: '#0372D8', IT: '#00D667', LI: '#0049D6',
    LT: '#00D689', LU: '#DD6A73', LV: '#C6454F',
    MC: '#EE2E44', MD: '#0063E2', ME: '#EE2748',
    MK: '#EE2748', MT: '#EB354B', NL: '#DD2A39',
    NO: '#F01340', PL: '#EE4062', PT: '#00D600',
    RO: '#0049D6', RS: '#EE2748', RU: '#004EE3',
    SE: '#0091E4', SI: '#0080E1', SK: '#0F83DD',
    SM: '#14B9FF', UA: '#0079F8', XK: '#2B6CAB',
    /* —— 北美 —— */
    AG: '#EE2E44', BB: '#0040D6', BS: '#1ED6FF',
    BZ: '#0072D8', CA: '#E6564B', CR: '#0049D6',
    CU: '#003FD6', DO: '#0062D6', GD: '#EE2E44',
    GT: '#0047DD', HN: '#0D94FF', HT: '#002CDC',
    JM: '#00D851', KN: '#00DB65', KP: '#036CDE',
    LC: '#0049D6', MX: '#00D692', NI: '#0487FF',
    PA: '#EE2E44', PR: '#FF2B2B', SV: '#145EE7',
    US: '#0A3161',
    /* —— 南美 —— */
    AR: '#8CA4BA', BO: '#E6564B', BR: '#00D952',
    CL: '#E6564B', CO: '#EFD257', EC: '#EFD258',
    GY: '#00DB65', PE: '#F03648', PY: '#E6564B',
    SR: '#33DD53', TT: '#EE2E44', UY: '#86A5C0',
    VE: '#EFD258',
    /* —— 非洲 —— */
    AO: '#EE2E44', BW: '#13BDFF', CD: '#3D9EFF',
    CG: '#00DB85', CI: '#FF9D35', CM: '#00D6A5',
    CV: '#0052D6', DZ: '#00D69E', EG: '#EE2E44',
    ER: '#53BF74', ET: '#0ACC47', GH: '#EE2E44',
    KE: '#F80000', LS: '#0032D6', LY: '#2ED154',
    MA: '#DB4B50', MG: '#DF6E67', MR: '#00E579',
    MU: '#DC6B75', MW: '#EE2F49', MZ: '#00D65A',
    NA: '#0047DD', NG: '#00D681', RW: '#145EE7',
    SD: '#EE2E44', SN: '#00D665', SO: '#7BA0CC',
    TG: '#00D75F', TN: '#FF2537', TZ: '#00E381',
    UG: '#FF172A', ZA: '#00D687', ZM: '#00DA79',
    ZW: '#00D665',
    /* —— 大洋洲 —— */
    AU: '#003ED6', FJ: '#86A5C0', NZ: '#003ED6',
    PG: '#EE2E44', TO: '#EE2748', WS: '#EE2E44',
  };
  /* YYYYMMDD → YYYY-MM-DD（泳道清单用；非法值统一显示为「至今」） */
  function laneDate(dn) {
    const s = String(dn == null ? '' : dn);
    if (s.length !== 8) return t.isEn() ? 'ongoing' : '至今';
    return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8);
  }

  /* ---- 国家配色自定义（与模块配色同一套交互，评分原理页可改） ---- */
  let ccCustom = null;
  function loadCCustom() {
    if (ccCustom) return ccCustom;
    ccCustom = {};
    try {
      const s = localStorage.getItem(CCOL_KEY);
      if (s) { const o = JSON.parse(s); Object.keys(o).forEach((k) => { if (/^#[0-9a-fA-F]{3,8}$/.test(o[k])) ccCustom[k] = o[k]; }); }
    } catch (e) { }
    return ccCustom;
  }
  function countryColor(iso) {
    const k = String(iso || '').toUpperCase();
    const cu = loadCCustom();
    if (cu[k]) return cu[k];
    if (COUNTRY_COLORS[k]) return COUNTRY_COLORS[k];
    return 'hsl(' + U.hue(iso || '??') + ',55%,50%)';
  }
  P.countryColorDefaults = COUNTRY_COLORS;
  P.countryColor = countryColor;
  P.hasCustomCountryColor = function (k) { return !!loadCCustom()[String(k || '').toUpperCase()]; };
  P.setCountryColor = function (k, v) {
    const key = String(k || '').toUpperCase();
    if (!/^#[0-9a-fA-F]{3,8}$/.test(v)) return false;
    const cu = loadCCustom();
    if (COUNTRY_COLORS[key] && v.toLowerCase() === COUNTRY_COLORS[key].toLowerCase()) delete cu[key];
    else cu[key] = v;
    try {
      if (Object.keys(cu).length) localStorage.setItem(CCOL_KEY, JSON.stringify(cu));
      else localStorage.removeItem(CCOL_KEY);
    } catch (e) { }
    return true;
  };
  P.resetCountryColors = function () { ccCustom = {}; try { localStorage.removeItem(CCOL_KEY); } catch (e) { } };

  /* ================= 动态可视化 ================= */
  /* 视图：分数竞速图 / 纪录持有图（名次变迁图已移除） */
  const VIEWS = [['race', 'tl.view.race', 'speed'], ['lane', 'tl.view.lane', 'record']];
  let TL_MS = M.milestones; /* 当前单项筛选下的里程碑集合（供图表标线使用） */
  P.tlIdxToInfo = tlIdxToInfo; P.tlSlider = tlSlider; /* 供 app.js 滑块 / 播放使用 */

  /* 动画速率：可自定义「时间跳跃（天/秒）/ 动画时长 / 刷新间隔」，持久化到 localStorage
     每项同时提供滑杆与数字输入框：滑杆用于快速手调，数字框用于精确输入（如 45 天/秒）。 */
  const RATE_KEY = 'goat-tlrate-v1';
  /* 默认值按「看得清又不拖沓」来定。
     ★ jump（时间跳跃）：2026-10-31 起默认 **60 天/秒**（原 30，约 2 分钟多一点走完 23 年）；
       旧用户 localStorage 里存的是 30，若原值等于旧默认就静默升到 60（只升级没动过的人），
       手动调过速率的人保持自己的值。
     ★ anim（换位补间）：2026-11-01 用户指定默认 **100ms**（原 200）；更短的补间让
       名次更替看起来是「跟上节奏的滑动」，而不是慢半拍。
     ★ fps（重绘间隔）：2026-11-01 用户指定默认 **20ms**（原 100）。播放走 rAF 逐帧重绘，
       每 fps 毫秒才真正重绘一次图表（0 = 不节流、逐帧重绘）。20ms ≈ 50 帧/秒，
       配合 100ms 补间，视觉上是连续的；低端机器调大即可降负载。 */
  const RATE_DEF = { jump: 60, anim: 100, fps: 20 };
  /* 迁移标记：旧预设值 → 新预设值（只升级「仍是旧默认」的人，不覆盖手调过的） */
  const RATE_OLD_DEF = { jump: 30, anim: 200, fps: 100 };
  const RATE_META = {
    jump: { min: 1, max: 365, step: 1, unit: () => (t.isEn() ? 'days/s' : ' 天/秒') },
    anim: { min: 0, max: 2500, step: 20, unit: () => 'ms' },
    fps: { min: 0, max: 1000, step: 20, unit: () => 'ms' }
  };
  function clampRate(k, v) {
    const mt = RATE_META[k]; if (!mt) return v;
    let n = parseInt(v, 10);
    if (isNaN(n)) n = RATE_DEF[k];
    return Math.max(mt.min, Math.min(mt.max, n));
  }
  function loadRate() {
    try {
      const o = JSON.parse(localStorage.getItem(RATE_KEY));
      if (o) {
        const r = Object.assign({}, RATE_DEF, o);
        Object.keys(RATE_META).forEach((k) => { r[k] = clampRate(k, r[k]); });
        /* 预设升级：只把「仍然停在旧预设」的那几项升到新预设，不覆盖手调过的值。
           2026-10-31 jump 30→60；2026-11-01 anim 200→100、fps 100→20。 */
        let migrated = false;
        Object.keys(RATE_OLD_DEF).forEach((k) => {
          if (o[k] === RATE_OLD_DEF[k]) { r[k] = RATE_DEF[k]; migrated = true; }
        });
        if (migrated) saveRate(r);
        return r;
      }
    } catch (e) { }
    return Object.assign({}, RATE_DEF);
  }
  function saveRate(o) { try { localStorage.setItem(RATE_KEY, JSON.stringify(o)); } catch (e) { } }
  P.tlRate = function () { return loadRate(); };
  P.tlRateMeta = RATE_META;
  P.tlClampRate = clampRate;

  /* 自定义重大事件：localStorage 持久化 + 与内置合并 */
  const MS_KEY = 'goat-milestones-custom';
  function loadCustomMs() {
    try { var a = JSON.parse(localStorage.getItem(MS_KEY)); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  /* 内置事件也可删除：把被删掉的内置事件键（日期|标题）记在这里，
     「恢复内置事件」时清空即可。此前只能删除自己新增的事件。 */
  const MS_HIDE_KEY = 'goat-milestones-hidden';
  function msKeyOf(m) { return String(m.date || m.year) + '|' + String(m.zh || m.en || ''); }
  /* 事件标题的存储格式是「项目名 · 内容」。编辑时要把项目名前缀剥掉再回填输入框，
     否则点「保存修改」时会再拼一次前缀，得到「三阶 · 三阶 · 内容」。
     抽成纯函数便于冒烟测试直接覆盖这一条。 */
  P.msSplitText = function (zh, evId) {
    const s = String(zh || '');
    if (!evId || !M.EV || !M.EV[evId]) return s;
    const evTxt = t.isEn() ? (M.EV[evId].en || M.EV[evId].zh) : (M.EV[evId].zh || M.EV[evId].en);
    if (!evTxt) return s;
    const pre = evTxt + ' · ';
    return s.indexOf(pre) === 0 ? s.slice(pre.length) : s;
  };
  function loadHiddenMs() {
    try { var a = JSON.parse(localStorage.getItem(MS_HIDE_KEY)); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function saveHiddenMs(a) { try { localStorage.setItem(MS_HIDE_KEY, JSON.stringify(a)); } catch (e) { } }
  P.msHiddenCount = function () { return loadHiddenMs().length; };
  P.msUnhideAll = function () { saveHiddenMs([]); };
  P.msKeyOf = msKeyOf;
  /* 内置事件也可「编辑」（时间 / 项目 / 文字）：把覆盖写进这张映射，
     键为事件原始键（日期|标题），渲染时套用即可，不影响原数据。 */
  const MS_EDIT_KEY = 'goat-milestones-edit';
  function loadEditedMs() {
    try { var o = JSON.parse(localStorage.getItem(MS_EDIT_KEY)); return (o && typeof o === 'object') ? o : {}; }
    catch (e) { return {}; }
  }
  P.loadEditedMs = loadEditedMs;
  function saveCustomMs(a) { try { localStorage.setItem(MS_KEY, JSON.stringify(a)); } catch (e) { } }
  function msSample() {
    return [
      { year: 2015, zh: '三阶单次首次突破 5 秒', en: '3x3 single breaks 5 seconds' },
      { year: 2019, zh: '你自定义的某个里程碑', en: 'Your custom milestone' }
    ];
  }
  P.msSample = msSample;

  /* 事件轨道高亮：播放经过的事件点亮 */
  P.tlHighlightRail = function (fy) {
    const rail = document.getElementById('msRail');
    if (!rail || !rail.querySelectorAll) return;
    const items = rail.querySelectorAll('.ms-rail-item');
    Array.prototype.forEach.call(items, function (b) {
      const d = b.getAttribute('data-msjump') || '';
      const m = d.match(/^(\d{4})(?:-(\d{2}))?/);
      if (!m) return;
      const y = +m[1] + ((+m[2] || 1) - 1) / 12;
      b.classList.toggle('on', y <= fy + 0.02);
    });
  };

  P.timeline = function (state) {
    const view = (state.tlView === 'rank') ? 'race' : (state.tlView || 'race');
    const mode = 'cumulative';
    const step = 'day';
    const metric = 'overall';
    /* 生效的项目集合必须**先**算出来 —— 时间轴终点依赖它（选中停办项目时终点提前）。
       以前这段在拼完滑块之后才算，于是再也改不了已经渲染出去的上限。 */
    const evSel0 = state.evSel || [];
    let evsBox = evSel0.slice();
    if (!evsBox.length && state.group && state.group !== 'all' && !M.EV[state.group]) {
      const g0 = M.presetGroups.filter(function (x) { return x.id === state.group; })[0];
      if (g0 && g0.ids) evsBox = g0.ids.slice();
    } else if (!evsBox.length && state.group && M.EV[state.group]) {
      evsBox = [state.group];
    }
    const tlEnd = tlEndFromEvs(evsBox);
    /* 终点提前后，原来停在 2026 的游标要一起夹回来，否则会出现「时间轴到底了但图上写着 2026」 */
    const fy = Math.min(state.tlFy || tlEnd, tlEnd);
    if (state.tlFy != null && state.tlFy > tlEnd) state.tlFy = tlEnd;
    const sl = tlSlider(step, fy);
    const rate = loadRate();
    /* 时间跳跃（天/秒）：2026-11-06 起回到播放控件行，紧挨播放按钮。
       上一轮曾挪到筛选行居中，但那一行的「图表切换 + 五维筛选」固定占 755px，
       右侧登顶徽标遇到长姓名可到 343px，再加这枚 170px 药丸在 1422px 窗口下
       必然把徽标挤到第二行（用户截图复现）。它本来就只影响播放速度，
       放回播放托盘既避免换行，语义上也更顺：播放 · 每秒推进多少天 · 轨道 · 日期。 */
    const jumpHtml = '<label class="tl-jump" title="' + esc(t('tl.rate.jumpTip')) + '">' +
      '<span>' + esc(t('tl.rate.jump')) + '</span>' +
      '<input type="number" id="tlRatejump" min="' + RATE_META.jump.min + '" max="' + RATE_META.jump.max +
      '" step="1" value="' + rate.jump + '" aria-label="' + esc(t('tl.rate.jump')) + '">' +
      '<b>' + esc(RATE_META.jump.unit()) + '</b></label>';

    /* 2026-11-01 用户要求删掉页面顶部那段说明文字（「历史地位随时间的推移而演变…」）；
       第五轮又要求把两个视图各自的说明（.tl-desc）也删掉，图表直接贴着控件开始。 */
    let h = '<div class="page-head reveal"><h1>' + esc(t('tl.title')) + '</h1></div>';

    /* 纪录范围（大洲 cont:* / 国家 ISO2 / 细分地区 reg:*）必须在拼筛选条之前算出来：
       登顶时长徽标就在这一行里，文案要跟着范围走（世界 / 亚洲 / 中国 …）。
       细分地区在 state.region（reg:*）里 —— 以前这里只读 state.geo，
       于是选了「东亚」这类地区筛选时图表完全没反应。 */
    const geoRegion = (state.geo && state.geo.indexOf('cont:') === 0) ? state.geo.slice(5) : (state.region || '');
    const geoCountry = (state.geo && state.geo.indexOf('cont:') !== 0 && state.geo) ? state.geo : '';

    h += '<div class="card reveal">';
    h += '<div class="row tl-top">';
    /* ★ 2026-11-02 第二轮（用户要求）：视图切换按钮上方补一个可见标签「图表切换」，
       与右侧「五维筛选」那张 .flabel 水平对齐。以前这里是个 visibility:hidden 的占位符
       （只为把两种视图的行高撑成一样），现在它有真名字了，对齐与等高两件事一起解决。 */
    h += '<div class="fgroup"><span class="flabel">' + esc(t('tl.viewLabel')) + '</span><div class="seg" id="tlViewSeg">';
    VIEWS.forEach(function (v) {
      h += '<button data-tlview="' + v[0] + '" class="' + (view === v[0] ? 'on' : '') + '">' + Ic.glyph(v[2]) + ' ' + esc(t(v[1])) + '</button>';
    });
    h += '</div></div>';
    /* 五维单独筛选（仅竞速图）：总分 / M1…M6。选中某一维后，竞速图按该维度分比拼。 */
    if (view === 'race') {
      const WDIM = MOD.filter(function (k) {
        const w = (P.util && P.util.sixW) ? P.util.sixW() : null;
        return !w || (w[k] || 0) > 0;
      });
      const dimCur = WDIM.indexOf(state.tlDim) >= 0 ? state.tlDim : '';
      h += '<div class="fgroup"><span class="flabel">' + esc(t('tl.dimLabel')) + '</span>' +
        '<div class="seg dim-seg" id="tlDimSeg" title="' + esc(t('tl.dimTip')) + '" role="group" aria-label="' + esc(t('tl.dimLabel')) + '">';
      h += '<button data-tldim="" class="' + (!dimCur ? 'on' : '') + '">' + esc(t('f.all')) + '</button>';
      WDIM.forEach(function (k) {
        h += '<button data-tldim="' + k + '" class="' + (dimCur === k ? 'on' : '') + '">' + esc(t('m' + k[1] + '.name')) + '</button>';
      });
      h += '</div></div>';
    }
    /* 2026-11-06：时间跳跃已从这一行移走（见下面的 .tl-ctl）。
       筛选行只留「图表切换 / 五维筛选」两组按钮 + 最右侧登顶徽标，
       .tl-top 强制 nowrap，徽标可收缩（姓名走跑马灯）而不是被挤到第二行。 */
    /* 登顶时长徽标（2026-11-01 用户要求，第五轮再挪到**整行最右端**）：常驻显示。
       内容是「某选手登顶（当前榜单第一）已持续多久」，随筛选范围（世界 / 亚洲 / 中国 …，
       女子再加「女子」）和播放时间实时更新；单击在「xx 天 / xx 年 xx 个月 xx 天」之间切换。
       靠 margin-left:auto 贴住右边界（2026-11-06 起这一行不再放 spacer）。
       没算完时不再整块隐藏（那样会跳一下布局），而是显示占位「—」，由 tlCrownPaint 换成真值。 */
    if (view === 'race') {
      h += '<div class="tl-crown" id="tlCrown" data-st="pending">' +
        '<button type="button" class="tl-crown-btn" id="tlCrownBtn" title="' + esc(t('tl.crown.tip')) + '">' +
        '<span class="tl-crown-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3.2 8.4l4.6 3.4L12 4.2l4.2 7.6 4.6-3.4-1.7 9.9H4.9L3.2 8.4z"/></svg></span>' +
        '<img class="tl-crown-flag" alt="" hidden>' +
        '<span class="tl-crown-tx">' +
        /* 姓名两层结构：外层定宽 + 裁剪，内层放两份同样的文字并做循环平移（跑马灯）。
           短名只有第一份显示（.cn-b 默认 display:none），行为与普通文本完全一致；
           名字长到装不下时，tlCrownPaint 给外层加 .run，第二份显示、内层开始滚动。
           两份之间靠 .cn-a/.cn-b 各自相同的 padding-right 制造间隔，平移 -50%
           正好越过「一份文字 + 一个间隔」，接缝处不会闪。 */
        '<b class="tl-crown-name">' +
        '<span class="tl-crown-name-in"><span class="cn-a"></span><span class="cn-b" aria-hidden="true"></span></span>' +
        '</b>' +
        '<span class="tl-crown-lab">' + esc(crownLabel(geoRegion, geoCountry, state.gender)) + '</span>' +
        '</span>' +
        '<b class="tl-crown-val">—</b>' +
        '<span class="tl-crown-swap" aria-hidden="true">⇄</span>' +
        '</button></div>';
    }
    /* 「3 期滑动平滑」已按需求移除：它只在中间帧起作用，用户感知不到差别反而多一个开关。 */
    h += '</div>';

    /* 动画速率自定义：2026-11-04 起只保留「时间跳跃」一项，且去掉滑杆（只留数字框）。
       2026-11-05 晚曾挪到筛选行居中，2026-11-06 因长姓名把徽标挤到第二行又移回来，
       现在贴在播放按钮右侧：播放 · 时间跳跃 · 轨道 · 终点年 · 大号日期。
       动画时长 / 重绘间隔不开放调节，回落 RATE_DEF 内部默认值（100ms / 20ms）。 */

    /* 两个视图的说明文字（「纪录持有图：每个项目一条泳道…」/「分数竞速图：横向条形…」）
       已按用户 2026-11-01 第五轮要求整块删除 —— 图表直接贴着控件开始，少一层噪声。 */

    if (view !== 'lane') {
      h += '<div class="tl-ctl">';
      /* 播放 / 暂停 / 重播：**图标 + 文字**，形状过渡走 YouTube 那套
         （▶ 与 ❙❙ 之间用同一枚 clip-path 多边形插值形变，不是两张图切换），
         时间走完后图标换成「重播」循环箭头（data-state 由 app.js 驱动）。 */
      const atEnd = fy >= P.tlEndFy() - 1e-6;
      const st0 = state.tlPlaying ? 'pause' : (atEnd ? 'replay' : 'play');
      const tx0 = st0 === 'pause' ? t('tl.pause') : (st0 === 'replay' ? t('tl.replay') : t('tl.play'));
      h += '<button class="btn btn-primary tl-play" id="tlPlay" data-state="' + st0 + '">' +
        '<span class="tl-play-ic" aria-hidden="true">' +
          '<span class="tl-pp"></span>' +
          '<svg class="tl-rp" viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>' +
        '</span>' +
        '<span class="tl-play-tx">' + esc(tx0) + '</span></button>';

      /* 时间跳跃：只影响播放时每秒推进多少天，与播放按钮同处一个托盘。
         2026-11-06 从筛选行移回（长姓名会把登顶徽标挤到第二行，见上方说明）。 */
      h += jumpHtml;

      /* ---- 时间轴（2026-11-05 第十四轮改成单行紧凑版） ----
         上一版是「大号日期 + 提示 + 轨道 + 5 年刻度」四层，托盘高 95px，
         而里面真正有内容的只有轨道那一行 —— 用户反馈「太高、大部分是空的」。
         现在压成一行：播放按钮 · 细轨道 · 终点年 · 大号当前日期（右侧），
         日期改成大号等宽字排在托盘最右（不再夹在轨道左边，也不单独占一行），
         刻度行整块去掉（轨道上没有任何参考点时反而更干净，日期本身就给出了位置）。
         托盘高度约 48px。 */
      h += '<div class="tl-rail">' +
        '<div class="tl-rail-slot">' +
          '<div class="tl-rail-track" aria-hidden="true"><i class="tl-rail-fill" id="tlRailFill"></i></div>' +
          '<input type="range" id="tlRange" min="' + sl.min + '" max="' + sl.max + '" step="' + sl.step + '" value="' + sl.value + '" aria-label="' + esc(t('tl.title')) + '">' +
        '</div>' +
        /* 终点用 floor：11 月的日期四舍五入会显示成下一年，与上方「2026-11-04」对不上 */
        '<span class="tl-year-end">' + Math.floor(P.tlEndFy ? P.tlEndFy() : 2026) + '</span>' +
        '</div>';
      /* ★ 当前日期：2026-11-05 晚用户要求「放到右侧、加大显示」。
         从轨道左边挪到整条托盘的最右端，字号 13 → 22px，等宽数字避免逐日播放时抖动。 */
      h += '<span class="tl-year tl-year-big" id="tlYear">' + sl.label + '</span>';
      h += '</div>';
    }

    /* 竞速图画幅：条高 25px + 条间 10px（用户 2026-11-03 要求，条间距恢复成以前的 10px）。
       Y 轴范围 0..n+1（n = 15 个可见名次，上下各留一格缓冲）共 16 格 →
       画幅 = 16 × 35 + 网格上下留白 64 = 624px。以前 520px 时一格只有 28.5px，
       条子加高到 25px 后间隙被挤成 3px，所以这里把画幅一并加高。 */
    const RACE_PITCH = 35;
    const chH = view === 'race' ? (RACE_PITCH * 16 + 64) : Math.max(560, (M.events.length * 46 + 90));

    /* 生效的项目集合（显式多选 / 预设分组 / 单个项目）已在函数开头算出（evsBox / evSel0）——
       时间轴终点要用它，不能等到这里才算。 */
    const singleEv = evSel0.length === 1 ? evSel0[0] : (state.group && M.EV[state.group] ? state.group : '');;
    const msBase = singleEv ? M.eventMilestones(singleEv) : M.milestones;
    const hidden = loadHiddenMs();
    const custom = loadCustomMs().map(function (m) { return Object.assign({ custom: true }, m); });
    const edits = loadEditedMs();
    const ms = msBase.filter(function (m) { return hidden.indexOf(msKeyOf(m)) < 0; })
      .concat(custom)
      .map(function (m) {
        /* 给每个事件打上「原始键」，删除 / 编辑都按它定位，避免排序或覆盖后索引错位 */
        m._ok = msKeyOf(m);
        const e = edits[m._ok];
        return e ? Object.assign({}, m, { date: e.date, year: +String(e.date).slice(0, 4), zh: e.zh, en: e.en, ev: e.ev || m.ev, edited: true }) : m;
      })
      .sort(function (a, b) { return String(a.date || a.year).localeCompare(String(b.date || b.year)); });
    TL_MS = ms;
    h += '<div class="tl-stage">';
    h += '<div class="chart-box tl-chart-link" id="tlChart" style="height:' + chH + 'px" data-view="' + view + '" data-mode="' + mode +
      '" data-fy="' + fy + '" data-metric="' + metric + '" data-lane="' + state.tlLane + '" data-smooth="' + (state.tlSmooth ? 1 : 0) +
      '" data-tlregion="' + geoRegion + '" data-tlcountry="' + geoCountry + '" data-ev="' + evsBox.join(',') +
      '" data-tlgender="' + (state.gender || 'all') + '" data-tltype="' + (state.recType || 'all') + '" data-tldimv="' + (state.tlDim || '') +
      '" data-y0="' + (state.y0 || '') + '" data-y1="' + (state.y1 || '') + '" data-tlretired="' + (state.retired ? 1 : 0) + '"></div>';

    /* 纪录持有图：缩放 / 平移提示条（「恢复默认」只在调节过之后出现） */
    if (view === 'lane') {
      h += '<div class="tl-zoom-bar" id="tlZoomBar">' +
        '<span class="tl-zoom-hint">' + Ic.glyph('info') + ' ' + esc(t('tl.zoom.tip')) + '</span>' +
        '<button class="btn btn-ghost tl-zoom-reset" id="tlZoomReset" hidden>' + esc(t('tl.zoom.reset')) + '</button>' +
        '</div>';
    }

    /* 纪录持有图：按需求不再在图表下方罗列持有者清单（原 laneList /「纪录内容」），
       姓名 / 国旗 / 起止时间改为鼠标移到色块上时跟随光标显示（见 Charts.lanes 的 tooltip）。 */
    /* 重大事件：竞速图横轴是分数，里程碑竖线无处安放。
       按需求做成「浮在分数竞速图右下角」的一块：
         · 折叠标签 —— 点开可看到全部事件，点条目跳到对应时间；
         · 到达提示 —— 播放/拖动时一旦跨过某个事件的日期，就在右下角弹出一张提示卡。 */
    /* 重大事件到达提示：播放 / 拖动时间条时，一旦跨过某个事件的日期就弹出一张卡片。
       只提示「上一步还没到、这一步已经过了」的那一条，避免每帧重复弹。 */
    if (view !== 'lane') {
      const recent = ms.slice().reverse().slice(0, 40);
      h += '<div class="ms-pop" id="msPop">';
      h += '<div class="ms-toast" id="msToast" aria-live="polite"></div>';
      h += '<button type="button" class="ms-pop-tab" id="msPopTab" aria-expanded="false">' +
        Ic.glyph('star') + '<span>' + esc(t('tl.events')) + '</span><b>' + ms.length + '</b>' +
        '<i class="ms-pop-caret">▾</i></button>';
      h += '<div class="ms-pop-body" id="msPopBody" hidden>';
      h += '<div class="ms-pop-h">' + esc(t('tl.events')) +
        (singleEv ? ' · ' + esc(evName(M.EV[singleEv])) : '') +
        '<span class="tiny muted">' + esc(t('tl.msWhy')) + '</span></div>';
      h += '<div class="ms-pop-list" id="msRail">';
      recent.forEach(function (m) {
        const label = t.isEn() ? (m.en || m.zh) : m.zh;
        h += '<button class="ms-rail-item' + (m.custom ? ' ms-custom' : '') + '" data-msjump="' + (m.date || (m.year + '-01-01')) + '" title="' + esc(String(label)) + '">' +
          '<b>' + (m.date || m.year) + '</b> ' + esc(String(label).slice(0, 26)) + '</button>';
      });
      h += '</div></div></div>';
    }
    h += '</div>';

    /* 纪录持有图（lane 视图）下方不再罗列冗长的「重大事件」清单 —— 重大事件仅在「分数竞速图」中呈现；
       竞速图已在右下角 ms-pop 里给出事件轨道与到达提示。 */
    if (view !== 'lane') {
    h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('tl.events')) +
      (singleEv ? ' · ' + esc(evName(M.EV[singleEv])) : '') + '</h2>' +
      (custom.length ? '<span class="tiny muted">+' + custom.length + ' ' + esc(t('tl.msCustom')) + '</span>' : '') + '</div>';
    h += '<div class="milestone-list">';
    ms.forEach(function (m, mi) {
      const isC = !!m.custom;
      const ok = m._ok || msKeyOf(m);
      h += '<span class="ms-item' + (isC ? ' ms-custom' : '') + (m.edited ? ' ms-edited' : '') + '"><b>' + (m.date || m.year) + '</b> ' + esc(t.isEn() ? (m.en || m.zh) : m.zh);
      if (isC) h += ' <span class="ms-tag">' + esc(t('tl.msCustom')) + '</span>';
      if (m.edited) h += ' <span class="ms-tag ms-tag-edit">已编辑</span>';
      /* 内置 / 自定义事件都可编辑：把原始键与时间 / 标题 / 项目带进按钮，点开即回填表单 */
      h += ' <button class="ms-edit" data-msedit="' + esc(ok) + '" data-msedit-date="' + esc(m.date || m.year) + '" data-msedit-zh="' + esc(m.zh || m.en) + '" data-msedit-ev="' + esc(m.ev || '') + '" aria-label="编辑">✎</button>';
      /* 内置事件同样可以删除（删除＝加入隐藏列表，「恢复内置事件」可还原） */
      h += ' <button class="ms-del" data-msdel="' + esc(ok) + '" aria-label="' + esc(t('tl.msDel')) + '">×</button>';
      h += '</span>';
    });
    h += '</div>';
    if (hidden.length) {
      h += '<div class="row" style="margin-top:8px"><span class="tiny muted">' +
        esc(t('tl.msHidden', { n: hidden.length })) + '</span>' +
        '<button class="btn btn-ghost" data-msunhide>' + esc(t('tl.msRestore')) + '</button></div>';
    }
    h += '</div>';
    }

    /* 自定义重大事件：三个输入框（项目 / 时间 / 事件内容）
       ⚠ 2026-11-01 用户要求：这块**只在分数竞速图出现**，纪录持有图下方不再显示
       （纪录持有图与重大事件无关，表单留在那里只是噪声）。 */
    if (view !== 'lane') {
      h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('tl.msEdit')) + '</h2></div>';
      h += '<p class="tiny muted" style="margin-bottom:8px">' + esc(t('tl.msGuide')) + '</p>';
      h += '<div class="ms-form">';
      h += '<label class="ms-field"><span>' + esc(t('tl.msEv')) + '</span><select id="msEv">' +
        '<option value="">' + esc(t('tl.msEvAll')) + '</option>' +
        M.events.map(function (e) { return '<option value="' + e.id + '">' + esc(evName(e)) + '</option>'; }).join('') +
        '</select></label>';
      h += '<label class="ms-field"><span>' + esc(t('tl.msTime')) + '</span><input type="text" id="msYear" inputmode="numeric" placeholder="2019" maxlength="10"></label>';
      h += '<label class="ms-field ms-grow"><span>' + esc(t('tl.msText')) + '</span><input type="text" id="msText" placeholder="' + esc(t('tl.msText')) + '" maxlength="120"></label>';
      h += '<button class="btn btn-primary" data-msimport id="msImportBtn">' + esc(t('tl.msAdd')) + '</button>';
      h += '</div>';
      h += '<input type="hidden" id="msEditKey">';
      h += '<div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap">';
      h += '<span class="tiny muted" id="msEditHint"></span>';
      h += '<button class="btn" data-msreset>' + esc(t('tl.msReset')) + '</button>';
      h += '</div></div>';
    }
    return h;
  };

  /* 滑块：默认按天步进（60 天/秒），保留年 / 月 / 周切换 */
  const TL_START = new Date(2003, 0, 1);
  const TL_END = (function () {
    const u = (M.meta && M.meta.updated) || '';
    const m = u.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
    return isNaN(d.getTime()) ? new Date() : d;
  })();
  const TL_DAYS = Math.max(1, Math.round((TL_END - TL_START) / 86400000));
  function tlDayOfYear(d) { const s = new Date(d.getFullYear(), 0, 0); return (d - s) / 86400000; }
  function tlIsLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function tlDateToFy(d) { return d.getFullYear() + tlDayOfYear(d) / (tlIsLeap(d.getFullYear()) ? 366 : 365); }
  function tlWeekStart(k) { return new Date(TL_START.getTime() + k * 7 * 86400000); }
  function tlPad(n) { return (n < 10 ? '0' : '') + n; }
  function tlDateLabel(d) { return d.getFullYear() + '-' + tlPad(d.getMonth() + 1) + '-' + tlPad(d.getDate()); }
  /* 时间轴「最新时刻」：默认落点应该是数据的**最后一天**，而不是写死的 2025 年初。
     之前 state.tlFy 默认 2025，打开图表看到的是「2025-01-01 的排名」，
     用户自然觉得「数据进入 2026 年就不动了」。现在默认直接落在最新日期。 */
  const TL_END_ALL = tlDateToFy(TL_END);
  /* ★ 2026-11-02：选中「已停办」的项目时，时间轴要停在该项目停办的那一刻。
     以前的实现把终点写死成「数据最后一天」，于是选八板 / 脚拧 / 旧多盲，
     时间轴仍然一路拉到今天：后面十几年里所有人分数纹丝不动，
     播放也只是白跑一遍。这里把「当前终点」做成一个可变值：
       · 选中的项目**全是停办项目** → 终点取这些项目里最晚的那一天（M.meta.evLast）；
       · 只要含一个在办项目（或没选项目）→ 终点仍是数据最后一天。 */
  let TL_END_CUR = TL_END_ALL;
  /* 终点同时记住「日序号」：由日期直接算出，不经过小数年往返 ——
     tlDateToFy(12-31) 按「年末=下一年初」的约定会得到 2019-12-31→2020.0，
     再换回日序号就成了 2020-01-01，滑块标签会显示成停办项目之后的那一天。 */
  let TL_END_IDX = TL_DAYS;
  function tlDnToDate(dn) {
    const s = String(dn);
    return new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8));
  }
  function tlDayIndexOf(d) {
    return Math.max(0, Math.min(TL_DAYS, Math.round((d - TL_START) / 86400000)));
  }
  /* 某项目最后一次有人比赛的日期（YYYYMMDD）。优先用 ETL 下发的 meta.evLast；
     老数据包里没有，就退回泳道段的结束日（停办项目的段本来就停在停办年）。 */
  function tlEvLastDn(ev) {
    const m = (M.meta && M.meta.evLast) || null;
    if (m && m[ev]) return +m[ev];
    let best = 0;
    const pools = [M.lanes, M.lanesAvg];
    for (let k = 0; k < pools.length; k++) {
      const p = pools[k];
      if (!p) continue;
      for (const key in p) {
        const arr = p[key];
        if (!arr || !arr.length) continue;
        for (let i = 0; i < arr.length; i++) {
          const L = arr[i];
          if (!L || L.ev !== ev) continue;
          (L.segs || []).forEach(function (sg) {
            const dn = sg && (sg.td != null ? sg.td : sg.toDn);
            if (dn && dn > best) best = +dn;
          });
        }
      }
    }
    return best;
  }
  /* 按「当前选中的项目」重置时间轴终点，返回终点（小数年） */
  function tlEndFromEvs(evs) {
    let end = TL_END_ALL;
    TL_END_IDX = TL_DAYS;                 /* 默认：数据最后一天 */
    if (evs && evs.length) {
      let mx = 0, allRetired = true;
      for (let i = 0; i < evs.length; i++) {
        const e = M.EV && M.EV[evs[i]];
        if (!e || !e.retired) { allRetired = false; break; }
        const dn = tlEvLastDn(evs[i]);
        if (dn > mx) mx = dn;
      }
      if (allRetired && mx > 0) {
        const d = tlDnToDate(mx);
        const fy = tlDateToFy(d);
        /* 至少留出一年半的可见跨度，否则只剩头几段、图会很挤 */
        if (fy > 2003.5) { end = fy; TL_END_IDX = tlDayIndexOf(d); }
      }
    }
    TL_END_CUR = end;
    return end;
  }
  P.tlSetEnd = function (evs) { return tlEndFromEvs(evs); };
  P.tlEndFy = function () { return TL_END_CUR; };
  function tlFyToDayIdx(fy) {
    const y = Math.max(2003, Math.min(TL_END.getFullYear(), Math.floor(fy)));
    const jan1 = new Date(y, 0, 1);
    const d = new Date(jan1.getTime() + (fy - y) * (tlIsLeap(y) ? 366 : 365) * 86400000);
    return Math.max(0, Math.min(TL_DAYS, Math.round((d - TL_START) / 86400000)));
  }
  function tlIdxToInfo(idx, step) {
    if (step === 'day' || step == null) {
      const d = new Date(TL_START.getTime() + Math.max(0, Math.min(TL_DAYS, idx)) * 86400000);
      return { fy: tlDateToFy(d), label: tlDateLabel(d) };
    }
    if (step === 'year') return { fy: idx, label: String(idx) };
    if (idx <= 0) return { fy: 2002.4, label: '1982–2003', pre: true };
    if (step === 'month') {
      const me = idx - 1, y = 2003 + Math.floor(me / 12), m = (me % 12) + 1;
      return { fy: y + (m - 1) / 12, label: y + '.' + (m < 10 ? '0' : '') + m };
    }
    const d = tlWeekStart(idx - 1);
    return { fy: tlDateToFy(d), label: d.getFullYear() + '.' + (d.getMonth() + 1 < 10 ? '0' : '') + (d.getMonth() + 1) };
  }
  function tlSlider(step, fy) {
    /* 滑块上限跟着「当前终点」走（选了停办项目 → 终点提前），
       否则停办项目的播放会白跑十几年的空白。 */
    const endIdx = TL_END_IDX;
    if (step === 'day' || step == null) {
      const v = Math.max(0, Math.min(endIdx, tlFyToDayIdx(fy || 2003)));
      return { min: 0, max: endIdx, step: 1, value: v, label: tlIdxToInfo(v, 'day').label };
    }
    if (step === 'year') {
      const v = Math.max(2003, Math.min(Math.round(TL_END_CUR), Math.round(fy)));
      return { min: 2003, max: Math.round(TL_END_CUR), step: 1, value: v, label: String(v) };
    }
    if (step === 'month') {
      const maxM = Math.max(0, Math.round((TL_END_CUR - 2003) * 12));
      const v = Math.max(0, Math.min(maxM, Math.round((fy - 2003) * 12) + 1));
      return { min: 0, max: maxM, step: 1, value: v, label: tlIdxToInfo(v, 'month').label };
    }
    const maxW = Math.max(0, Math.round((TL_END_CUR - 2003) * 365.25 / 7));
    const v = Math.max(0, Math.min(maxW, Math.round((fy - 2003) * 365.25 / 7) + 1));
    return { min: 0, max: maxW, step: 1, value: v, label: tlIdxToInfo(v, 'week').label };
  }
  /* 日期串（YYYY-MM-DD 或 YYYY）→ 滑块索引，供事件轨道跳转 */
  P.tlDateToIdx = function (s) {
    const m = String(s || '').match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
    if (!m) return 0;
    const d = new Date(+m[1], +(m[2] || 1) - 1, +(m[3] || 1));
    return Math.max(0, Math.min(TL_DAYS, Math.round((d - TL_START) / 86400000)));
  };
  /* 小数年（fy）→ 日期串（YYYY-MM-DD），供播放时按图表真实时间精确触发里程碑 */
  P.tlDateAtFy = function (fy) {
    const y = Math.max(2003, Math.min(TL_END.getFullYear(), Math.floor(fy)));
    const jan1 = new Date(y, 0, 1);
    const d = new Date(jan1.getTime() + (fy - y) * (tlIsLeap(y) ? 366 : 365) * 86400000);
    return tlDateLabel(d);
  };

  /* 由 app.js 调用：渲染 / 更新动态图表 */
  /* 播放态读取：state 由 app.js 在脚本顶层定义，这里容错读取 ——
     早期直接写 state.tlPlaying，一旦作用域不同（例如冒烟环境 / 未来模块化）就会抛错，
     而外层 try 会把异常吞掉，表现为「图表一片空白且控制台无提示」。 */
  function tlIsPlaying() { try { return !!state.tlPlaying; } catch (e) { return false; } }

  P.drawTimeline = function (box) {
    if (!box || !window.Charts || !window.Charts.has()) return null;
    const view = box.getAttribute('data-view');
    const mode = box.getAttribute('data-mode');
    const evs = (box.getAttribute('data-ev') || '').split(',').filter(Boolean);
    /* 时间轴终点与「是否停办项目」有关，必须在这里同步一次：
       播放循环 / 延迟 rAF 里的调用都可能晚于渲染，若不刷新就还按旧终点跑。 */
    const tlEnd = tlEndFromEvs(evs);
    const fy = Math.min(parseFloat(box.getAttribute('data-fy')) || tlEnd, tlEnd);
    const metric = box.getAttribute('data-metric') || 'overall';
    const lane = box.getAttribute('data-lane') || 'single';
    const smooth = box.getAttribute('data-smooth') === '1';
    const region = box.getAttribute('data-tlregion') || '';
    const country = box.getAttribute('data-tlcountry') || '';
    const gender = box.getAttribute('data-tlgender') || '';
    const rtype = box.getAttribute('data-tltype') || 'all';
    const dim = box.getAttribute('data-tldimv') || '';
    /* 容器尚不可见（刚切视图 / 父级尚未布局完成）时宽高为 0，此时 init 出来的画布是 0×0，
       之后即使 DOM 有了尺寸也只会显示空白。先等尺寸就绪再画，最多重试 12 帧（约 200ms），
       超过后仍画一次，保证不会因为容器一直隐藏而彻底不画。 */
    if (!box.clientHeight && !box.offsetHeight && !box.__tlRetry) {
      box.__tlRetry = 0;
      const wait = function () {
        box.__tlRetry++;
        if ((box.clientHeight || box.offsetHeight) || box.__tlRetry > 12) {
          box.__tlRetry = 0;
          P.drawTimeline(box);
        } else if (window.requestAnimationFrame) {
          window.requestAnimationFrame(wait);
        } else {
          setTimeout(wait, 16);
        }
      };
      if (window.requestAnimationFrame) window.requestAnimationFrame(wait); else setTimeout(wait, 16);
      return null;
    }
    try {
      const opt = tlOption(view, mode, fy, smooth, metric, region, country, lane, evs, gender, rtype, box, dim);
      if (!opt) return null;
      opt.backgroundColor = 'transparent';
      window.Charts.resolveDeep ? window.Charts.resolveDeep(opt) : (function () { })(opt);
      /* 结构（视图 / 模式 / 维度 / 单均 / 项目 / 性别）不变时做增量合并，名次与分数丝滑过渡 */
      const sig = view + '|' + mode + '|' + metric + '|' + lane + '|' + evs.join('+') + '|' + gender + '|' + rtype + '|' + region + '|' + country + '|' + (smooth ? 1 : 0) + '|' + dim +
        '|' + (box.getAttribute('data-y0') || '') + '|' + (box.getAttribute('data-y1') || '') + '|' + (box.getAttribute('data-tlretired') || '0');
      const sameStruct = box.__tlSig === sig;
      /* 播放时每帧都在重画，换位过渡必须短于帧间隔的几倍，否则名次变化会「追不上」
         当前帧、看起来一顿一顿。动画时长滑杆直接决定这段补间的快慢。 */
      /* 播放时把过渡动画设为 0，让「名次 / 姓名 / 分数」每帧同步刷新、不再有延迟感；
         手动拖动时保留一小段过渡（按速率参数缩放），体验更顺。 */
      const animMs = tlIsPlaying() ? 0 : Math.max(0, Math.min(2500, (P.tlRate ? P.tlRate().anim : 800)));
      /* 缩放 / 平移过程中（400ms 内有过一次交互）关掉补间，否则每滚一格都要等动画走完，拖起来发黏 */
      const fast = (Date.now() - (box.__tlFastTs || 0)) < 400;
      if (sameStruct) {
        opt.animationDuration = 0;
        opt.animationDurationUpdate = (tlIsPlaying() || fast) ? 0 : Math.round(animMs * 0.35);
        opt.animationEasingUpdate = 'cubicInOut';
      } else if (fast) {
        opt.animationDuration = 0;
      }
      let inst = null;
      try { inst = window.Charts.render(box, opt, { notMerge: !sameStruct }); } catch (e) { inst = null; }
      box.__tlSig = sig;
      if (inst) { box.removeAttribute('data-ec-fail'); }
      if (view === 'lane') {
        P.tlSyncZoomBtn(box);
        bindLaneCursor(box, inst);
      } else if (inst) {
        P.bindTlCrown(box);
        if (P.tlCrownPaint) P.tlCrownPaint(box, fy);
      }
      return inst;
    } catch (e) {
      /* 早期这里把异常整个吞掉，结果线上只看到一块空白图表、控制台也没有线索。
         现在至少留下可排查的痕迹：控制台报错 + 容器里给出可读提示。 */
      try { console.error('[timeline] 图表绘制失败:', view, e && e.message, e); } catch (e2) { }
      try {
        if (!box.getAttribute('data-ec-fail')) {
          box.setAttribute('data-ec-fail', '1');
          box.innerHTML = '<div class="chart-fail">图表绘制失败：' + String((e && e.message) || e) + '</div>';
        }
      } catch (e3) { }
      return null;
    }
  };

  /* ---------- 纪录持有图：光标形态 ---------- */
  /* 交互约定（用户 2026-11-01 更新）：
       · 鼠标压在选手色块上 → 普通指针（色块上没有可拖的东西，抓手会误导）；
       · 鼠标在空白处     → 抓手，可按住左右拖动（缩放后才有平移余量）。
     ECharts 在命中 series 项时会触发 showTip，离开时 hideTip，用它切换 .over-seg 即可，
     不必自己做命中测试。 */
  function bindLaneCursor(box, inst) {
    if (!inst || typeof inst.on !== 'function') return;
    box.__lcBox = box;
    if (inst.__lcBound) return;
    inst.__lcBound = true;
    inst.on('showTip', function () {
      const b = box.__lcBox; if (b) b.classList.add('over-seg');
    });
    inst.on('hideTip', function () {
      const b = box.__lcBox; if (b) b.classList.remove('over-seg');
    });
    /* 鼠标直接移出画布时个别版本不会补发 hideTip，兜一层 */
    try {
      box.addEventListener('mouseleave', function () { box.classList.remove('over-seg'); });
    } catch (e) { }
  }

  /* ---------- 纪录持有图：缩放 / 平移 ---------- */
  /* 交互约定（用户 2026-11-01 指定）：
       · ctrl + 滚轮 —— 以光标所在年份为中心缩放（1 年 ~ 满量程）；
       · alt + 滚轮 —— 左右平移；
       · 空白处按住拖动 —— 左右平移（缩放后才有意义，所以只有缩放状态下光标才是抓手）；
       · 一旦调节过，图表右下角出现「恢复默认」，点一下回到满量程并隐藏按钮。
     缩放窗口存在 box.__tlWin（{a,b} 小数年），tlOption 里夹进满量程后作为 x 轴范围；
     满量程存在 box.__tlFull（由 tlOption 每次按当前筛选重算）。 */
  const ZOOM_MIN_SPAN = 0.6;      /* 最小可视窗口（年）：再窄就只剩一根柱了 */
  function zoomInst(box) {
    try { return window.echarts ? window.echarts.getInstanceByDom(box) : null; } catch (e) { return null; }
  }
  function zoomFull(box) {
    const f = box && box.__tlFull;
    return (f && f.b > f.a) ? f : { a: 2003, b: new Date().getFullYear() + 1 };
  }
  function zoomCur(box) {
    const w = box && box.__tlWin;
    const f = zoomFull(box);
    return (w && w.b > w.a) ? w : f;
  }
  function zoomYearAt(box, px) {
    const ch = zoomInst(box);
    if (!ch) return null;
    try {
      const p = ch.convertFromPixel({ gridIndex: 0 }, [px, 0]);
      return (p && isFinite(p[0])) ? p[0] : null;
    } catch (e) { return null; }
  }
  function zoomYearsPerPx(box) {
    const ch = zoomInst(box);
    if (!ch) return 0.02;
    const w = ch.getWidth() || 1;
    const a = zoomYearAt(box, 0), b = zoomYearAt(box, w);
    if (a == null || b == null || !w) return 0.02;
    const r = (b - a) / w;
    return isFinite(r) && r > 0 ? r : 0.02;
  }
  let zoomRaf = 0;
  function zoomApply(box, a, b) {
    const f = zoomFull(box);
    const fullSpan = f.b - f.a;
    let span = Math.max(ZOOM_MIN_SPAN, Math.min(fullSpan, b - a));
    let x = a;
    if (x + span > f.b) x = f.b - span;
    if (x < f.a) x = f.a;
    if (span >= fullSpan - 1e-6) box.__tlWin = null;
    else box.__tlWin = { a: x, b: x + span };
    box.__tlFastTs = Date.now();
    if (zoomRaf) return;
    zoomRaf = (window.requestAnimationFrame || function (f2) { return setTimeout(f2, 16); })(function () {
      zoomRaf = 0;
      P.drawTimeline(box);
    });
  }
  P.tlResetZoom = function (box) {
    if (!box) return;
    box.__tlWin = null;
    box.__tlFastTs = Date.now();
    P.drawTimeline(box);
    P.tlSyncZoomBtn(box);
  };
  P.tlSyncZoomBtn = function (box) {
    const bar = document.getElementById('tlZoomBar');
    if (!bar || !box) return;
    const zoomed = !!(box.__tlWin && box.__tlWin.b > box.__tlWin.a);
    bar.classList.toggle('on', zoomed);
    box.classList.toggle('zoomed', zoomed);
    const btn = document.getElementById('tlZoomReset');
    if (btn) btn.hidden = !zoomed;
  };
  /* 缩放交互：box 级监听随节点销毁无妨，但 window 上的 mousemove / mouseup
     不会因为旧容器被 innerHTML 换掉而消失。全局只保留「当前活跃容器」的一对，
     重绑前先解绑上一对 —— CDP DOMDebugger 实测旧实现每进出一次时间轴就 +1，
     4 轮路由往返后 window.mousemove / mouseup 各 0→9。 */
  let zoomWinCleanup = null;
  P.bindLaneZoom = function (box) {
    if (!box || box.__zoomBound || !window.echarts) return;
    box.__zoomBound = true;
    if (zoomWinCleanup) { zoomWinCleanup(); zoomWinCleanup = null; }
    const px = function (e) { const r = box.getBoundingClientRect(); return e.clientX - r.left; };
    box.addEventListener('wheel', function (e) {
      /* 不按 ctrl / alt 时一律放行，页面照常滚动 —— 用户可能只是想往下看页面 */
      if (!(e.ctrlKey || e.metaKey || e.altKey)) return;
      if (!box.__tlFull) return;
      e.preventDefault();
      const w0 = zoomCur(box);
      if (e.altKey) {
        const dy = (e.deltaY + (e.deltaX || 0)) * zoomYearsPerPx(box);
        zoomApply(box, w0.a + dy, w0.b + dy);
      } else {
        const span = w0.b - w0.a;
        const k = e.deltaY > 0 ? 1.28 : 0.78;
        const nspan = Math.max(ZOOM_MIN_SPAN, Math.min(zoomFull(box).b - zoomFull(box).a, span * k));
        const y = zoomYearAt(box, px(e));
        const cx = (y == null) ? (w0.a + w0.b) / 2 : y;
        const t = Math.max(0, Math.min(1, (cx - w0.a) / span));
        const a = cx - t * nspan;
        zoomApply(box, a, a + nspan);
      }
    }, { passive: false });

    let drag = null;
    box.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      const w0 = zoomCur(box), f = zoomFull(box);
      if (w0.b - w0.a >= f.b - f.a - 1e-6) return;   /* 满量程时没有可平移的余量 */
      drag = { x: e.clientX, a: w0.a, b: w0.b, moved: false, x0: e.clientX, y0: e.clientY };
      box.classList.add('dragging');
      e.preventDefault();
    });
    const onMove = function (e) {
      if (!drag) return;
      if (Math.abs(e.clientX - drag.x0) > 3 || Math.abs(e.clientY - drag.y0) > 3) drag.moved = true;
      const dy = (e.clientX - drag.x) * zoomYearsPerPx(box);
      zoomApply(box, drag.a - dy, drag.b - dy);
    };
    const onUp = function () {
      if (!drag) return;
      /* ★ 真拖动过的，浏览器仍会补发一次 click（按下/抬起都落在 canvas 上就会）。
         若不拦掉，这次 click 会被当成「点击色块 → 跳选手主页」，刚拖完就离开页面了。
         记下时间戳，交给下面的捕获阶段监听吞掉。 */
      if (drag.moved) box.__tlSkipClick = Date.now();
      drag = null;
      box.classList.remove('dragging');
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    zoomWinCleanup = function () {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    /* 捕获阶段吞掉「拖动结束后的那次 click」：ECharts 的 click 监听挂在 canvas（子节点）上，
       父级在捕获阶段 stopPropagation 就能拦在它之前。 */
    box.addEventListener('click', function (e) {
      if (Date.now() - (box.__tlSkipClick || 0) < 400) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
    P.tlSyncZoomBtn(box);
  };

  function inScope(p, region, country, gender, evs) {
    if (country) { if (p.country !== country) return false; }
    else if (region) {
      const c = M.continentOf[p.country];
      if (M.continents[region]) { if (c !== region) return false; }
      else if (M.regionOf[c] !== region) return false;
    }
    if (gender && gender !== 'all') {
      const g = p.gender ? String(p.gender).charAt(0).toUpperCase() : '';
      if (g !== gender) return false;
    }
    if (evs && evs.length) {
      let hit = false;
      for (let i = 0; i < evs.length; i++) if ((p.events || []).indexOf(evs[i]) >= 0) { hit = true; break; }
      if (!hit) return false;
    }
    return true;
  }

  /* 分数竞速图：未选项目时用「生涯累计 × 截至当日比例」逐年缩放（末帧＝总榜综合能力分）；
     选中项目时改按「所选项目的五维总分」(p.sixEv) 求和排序，见下方 snapshot()。
     旧的 evYearlyOf（按项目按年纪录/金牌，分母缺失且忽略 ev 参数）会让单项目分数算错，
     已删除。 */

  /* 所选项目内的「年度荣誉曲线」：与全项目模式同一套口径
     （领奖台按赛级 × 名次加权 ×2，破纪录 +1；对应 ETL 里 p.yearly 的算法），
     只是把统计范围收窄到所选项目。数据来自 p.podiums（ev/year/tier/place）
     与 p.records（ev/date/type），两者在明细档选手里都是完整的。
     结果按「项目组合 + 单均口径」缓存在选手对象上：播放时每帧都会调用，
     不能逐帧重扫一遍领奖台与纪录。 */
  function evYearlyOf(p, evList, rtype, ckKey) {
    const ck = ckKey || ('__evy' + (rtype || 'all') + '_' + evList.join('+'));
    const hit0 = p[ck];
    if (hit0) return hit0;
    const y = {};
    (p.podiums || []).forEach(function (d) {
      if (evList.indexOf(d.ev) < 0) return;
      const tw = d.tier === 'WC' ? 1 : (d.tier === 'CC' ? 0.7 : 0.4);
      const pw = d.place === 1 ? 1 : (d.place === 2 ? 0.6 : 0.4);
      y[d.year] = (y[d.year] || 0) + pw * tw * 2;
    });
    (p.records || []).forEach(function (r) {
      if (evList.indexOf(r.ev) < 0) return;
      /* 单次 / 平均口径与全项目分支一致：yearlyS 只算单次纪录、yearlyA 只算平均纪录 */
      if (rtype === 'single' && r.type === 'avg') return;
      if (rtype === 'avg' && r.type === 'single') return;
      const yy = parseInt(String(r.date || '').slice(0, 4), 10);
      if (yy) y[yy] = (y[yy] || 0) + 1;
    });
    p[ck] = y;
    return y;
  }

  /* 所选项目范围内的五维总分（与榜单 `sixIn()` 同一把尺子：t = Σ_d w_d · s_d）。
     ★ 单次 / 平均口径：ETL 只下发了**全局**的 sixS / sixA，没有按项目的单均分解
       （data.js 已 ~60MB，再翻倍会严重膨胀）。这里的做法是「按项目份额缩放」：
         s_d(口径, 项目范围) = s_d(口径, 全局) × [ s_d(合并, 项目范围) ÷ s_d(合并, 全局) ]
       项目范围 = 全部项目时份额恒为 1，公式精确退化为全局单/均分，不会凭空造数。 */
  const SIXD_RACE = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
  /* 所选项目的**逐维求和**（不合成、不含权重）—— 这是与时间无关的常量，
     按「项目组合」缓存在选手对象上。原来每帧每人都在这里 forEach 一遍 evList、
     还每次都去问一次五维权重，多选项目时（17 个项目）单单这一步就要几十毫秒。
     权重改为每帧现乘（6 次乘法），所以参数页改占比依然实时生效，不会读到旧缓存。 */
  function evScopeVec(p, evList, ckKey) {
    const ck = ckKey || ('__evs6_' + evList.join('+'));
    const hit = p[ck];
    if (hit !== undefined) return hit || null;
    const se = p && p.sixEv;
    let s = null;
    if (se) {
      const a6 = [0, 0, 0, 0, 0, 0];
      let hitN = 0;
      for (let i = 0; i < evList.length; i++) {
        const a = se[evList[i]];
        if (!a) continue;
        for (let d = 0; d < 6; d++) a6[d] += (a[d] || 0);
        hitN++;
      }
      if (hitN) s = a6;
    }
    p[ck] = s || false;
    return s;
  }
  function evScopeT(p, evList, rtype, w, ckKey) {
    const s = evScopeVec(p, evList, ckKey);
    if (!s) return 0;
    let t = 0;
    for (let d = 0; d < 6; d++) t += (w[SIXD_RACE[d]] || 0) * s[d];
    if (rtype !== 'single' && rtype !== 'avg') return t;
    const vs = rtype === 'single' ? p.sixS : p.sixA;
    const vb = p.six;
    if (!vs || !vb) return t;
    let t2 = 0;
    for (let d = 0; d < 6; d++) {
      const all = vb[SIXD_RACE[d]] || 0;
      const share = all > 0 ? Math.max(0, Math.min(1, s[d] / all)) : 0;
      t2 += (w[SIXD_RACE[d]] || 0) * (vs[SIXD_RACE[d]] || 0) * share;
    }
    return t2;
  }

  /* 选手在所选项目里的「第一个有成绩的年份」（查不到返回 null）。
     ★ 为什么需要它：此前按项目筛选只查 p.events（**生涯**有没有玩过这个项目），
       于是「2007 年才出现第一条中国三盲成绩」的人，在 2003 年的画面里就已经有一条
       属于他的分数条 —— 那几年本该是空白。events 只能回答「玩过没有」，
       回答不了「从哪一年开始的」，所以要读 ETL 下发的 evStat[eid].years。
     结果按「项目组合」缓存到选手对象上：播放时每帧都会调用，不能逐帧重扫。
     ★ ck（缓存键）由调用方预算好传进来：原来每次调用都要 `evList.join('+')` 拼一次键，
       播放时「人数 × 每帧」次字符串拼接光 GC 就吃掉一百多毫秒。 */
  function evFirstYear(p, evList, ckKey) {
    const ck = ckKey || ('__evfy_' + evList.join('+'));
    const hit = p[ck];
    if (hit !== undefined) return hit;
    /* 再按「单个项目」缓存一层：换项目组合（加减一个项目）时只需要解码新增的那个，
       不必把已有项目的 evStat 重新拆一遍 —— evStat 是紧凑字符串，拆一次不便宜。 */
    let m = p.__evfy1;
    if (!m) m = p.__evfy1 = {};
    let first = null;
    for (let i = 0; i < evList.length; i++) {
      const ev = evList[i];
      let v = m[ev];
      if (v === undefined) {
        let f = null;
        const b = (M.evStatRaw ? M.evStatRaw(p, ev) : (p.evStat && p.evStat[ev])) || null;
        if (b && b.years && b.years.length) {
          for (let j = 0; j < b.years.length; j++) {
            const n = +b.years[j];
            if (n > 0 && (f === null || n < f)) f = n;
          }
        }
        v = m[ev] = (f === null ? 0 : f);   /* 0 = 该项目上查不到数据 */
      }
      if (v > 0 && (first === null || v < first)) first = v;
    }
    /* 兜底（长尾名册档没有 evStat）：先用该项目上最早的领奖台 / 纪录年份，
       再不行退回生涯起始年 —— 宁可少筛一个人，也不能把人凭空删掉。 */
    if (first === null) {
      (p.podiums || []).forEach(function (d) { if (evList.indexOf(d.ev) >= 0) { const n = +d.year; if (n > 0 && (first === null || n < first)) first = n; } });
      (p.records || []).forEach(function (r) {
        if (evList.indexOf(r.ev) >= 0) { const n = +String(r.date || '').slice(0, 4); if (n > 0 && (first === null || n < first)) first = n; }
      });
      if (first === null && p.start) { const n = +p.start; if (n > 0) first = n; }
    }
    p[ck] = first;
    return first;
  }

  /* ★ 性能（2026-11-01 第五轮）：逐年对象（p.yearly / p.yearlyS / p.yearlyA /
     按项目组合的 evYearly）的「累计值」原来每帧都 for-in 一遍全部键、
     还要把键从字符串转成数字再比较。多选项目时一个人的评分开销因此翻了好几倍，
     播放就变成一帧几十毫秒、动画明显卡顿。
     现在首次访问时把它整理成「有序年份 + 前缀和」，之后用二分查找，
     「到 END_Y 为止的合计」直接取最后一项，均摊 O(log n) 且没有任何分配。 */
  function seriesOf(p, yv, ck) {
    let s = p[ck];
    if (s) return s;
    const ys = [], cs = [];
    let acc = 0;
    for (const k in yv) {
      const n = +k;
      if (n > 0) ys.push(n);
    }
    ys.sort(function (a, b) { return a - b; });
    for (let i = 0; i < ys.length; i++) { acc += (yv[ys[i]] || 0); cs.push(acc); }
    s = { ys: ys, cs: cs, yv: yv };
    p[ck] = s;
    return s;
  }
  function seriesCum(ser, f) {
    const ys = ser.ys, yv = ser.yv, cs = ser.cs;
    const yi = Math.floor(f), frac = f - yi;
    /* ★ 2026-11-30 修正锚点错位：采样点 (y, 累计) 的语义是「截至 y 年末」，
       到达时刻应是 y+1（年末）。f = yi + frac 是「yi 年内过 frac」的时刻，
       正确值 = 截至 (yi−1) 年末累计 + yi 年增量 × frac —— 年内匀速。
       旧实现 s = cs[yi]（yi 年末累计）+ yv[yi+1]×frac：整条曲线提前一年播放，
       快照年（2026）的真实增长全部显示在 2025 年里、2026 年内纹丝不动 ——
       用户报的「进入 2026 年就没有变化」正是它。仍是纯匀速年内线性，
       不恢复比赛日曲线（红线保留）。 */
    let prev = 0;
    {
      let lo = 0, hi = ys.length - 1, idx = -1;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (ys[m] <= yi - 1) { idx = m; lo = m + 1; } else hi = m - 1; }
      if (idx >= 0) prev = cs[idx];
    }
    const v = yv[yi] || 0;
    return prev + v * frac;
  }

  /* ================= 五维各自的年度曲线（ETL 下发 p.sy[dim]） =================
     p.sy[dim] = "2009:0,2010:82,2011:302,…"，值是「占本人该维最终分的千分比」。
     来源是五维引擎自己的事实现表（M1 纪录持有 / M2 赛事成就 / M3 稳定性 /
     M4 统治力 / M5 当前水平 / M6 待定），所以每一维的起始年、人员构成、
     增长节奏都跟着这一维的事实走 —— 不再拿「领奖台 + 纪录次数」的通用年度曲线去套。
     缺这条曲线（旧数据包 / 该维没有事实）时返回 null，调用方退回旧算法。 */
  function dimCurve(p, dim) {
    if (!p.sy || !p.sy[dim]) return null;
    let c = p.__syc;
    if (!c) c = p.__syc = {};
    if (c[dim] !== undefined) return c[dim];
    const ys = [], rs = [];
    p.sy[dim].split(',').forEach(function (kv) {
      const i = kv.indexOf(':');
      if (i <= 0) return;
      const y = +kv.slice(0, i), r = +kv.slice(i + 1);
      if (y > 0 && isFinite(r)) { ys.push(y); rs.push(r); }
    });
    c[dim] = ys.length ? { ys: ys, rs: rs } : null;
    return c[dim];
  }
  function dimRatioAt(p, dim, fy) {
    const c = dimCurve(p, dim);
    if (!c) return null;
    const ys = c.ys, rs = c.rs;
    if (fy < ys[0] - 1e-9) return 0;       /* 该维事实发生之前一律 0（不再「提前出现」） */
    let lo = 0, hi = ys.length - 1, idx = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (ys[m] <= fy + 1e-9) { idx = m; lo = m + 1; } else hi = m - 1; }
    if (idx < 0) return 0;
    /* ★ 2026-11-30 修正锚点错位（与 seriesCum 同病）：
       采样点 (y, r) 的语义是「截至 y 年末，占比 r/1000」，应在 fy = y+1 到达。
       fy 落在年 ys[idx] 内（frac = 年内进度）→ 从 rs[idx−1]（上一年末）
       匀速涨向 rs[idx]（本年末）。旧实现在 [ys[idx], ys[idx+1]) 区间就播
       rs[idx]→rs[idx+1]，整条曲线提前一年：快照年 2026 的增长全显示在
       2025、2026 年内恒定 —— 用户报的「进入 2026 年就没有变化」。 */
    const frac = Math.max(0, Math.min(1, fy - ys[idx]));
    const prev = idx > 0 ? rs[idx - 1] : 0;   /* 首年：当年年内从 0 涨到首值 */
    const r = prev + (rs[idx] - prev) * frac;
    return Math.max(0, r / 1000);
  }
  /* 生涯进度（0→1）：只给「该维没有任何事实」的极少数人兜底用。
     旧实现这种情况下直接给 ratio=1，于是 2003 年的画面里坐满当代选手。 */
  function careerRamp(p, fy) {
    const a = +p.start || 2003;
    const b = Math.max(a + 1, +p.end || 2026);
    return Math.max(0, Math.min(1, (fy - a) / (b - a)));
  }

  /* 与时间无关的筛选池：region / country / gender / evs 一旦确定，「谁在范围内」就固定了。
     播放时每帧都重新做一遍 inScope（多选项目还要逐个比对 p.events 数组）纯属浪费，
     这里按签名缓存候选池，之后每帧只遍历池内的人（筛了国家 / 大洲时人数还会大幅减少）。 */
  const POOL_CACHE = {};
  const POOL_ORDER = [];
  function poolFor(region, country, gender, evs) {
    const k = [region || '', country || '', (gender && gender !== 'all') ? gender : 'all',
      (evs && evs.length) ? evs.join('+') : ''].join('|');
    const hit = POOL_CACHE[k];
    if (hit) return hit;
    const out = [];
    const R = M.ranked;
    for (let i = 0; i < R.length; i++) {
      const p = R[i];
      if (inScope(p, region, country, gender, evs)) out.push(p);
    }
    POOL_CACHE[k] = out;
    POOL_ORDER.push(k);
    while (POOL_ORDER.length > 6) {
      const old = POOL_ORDER.shift();
      if (old !== k) delete POOL_CACHE[old];
    }
    return out;
  }

  /* 竞速分求值器：吃一位选手 + 一个时间点，返回他在这一刻的竞速分（≤0 表示这一帧不计入）。
     抽成独立函数是为了三处复用：
       ① 常规快照（每帧一次全量扫描）；
       ② 登顶时间线的「候选筛选」（在若干采样时刻取榜首）；
       ③ 登顶时间线的「逐点求解」（只看候选集合，反复调用）。
     三处必须是同一把尺子，否则榜首时间线与画面上的 #1 会对不上。
     ★ 范围判定（region / country / gender / evs）不再放在这里 —— 由 poolFor 预先筛好，
       调用方各自遍历 val.pool，等价但每帧省掉一次全量 inScope。 */
  function mkScorer(mode, smooth, region, country, evs, gender, rtype, dim) {
    /* 选中项目（单项目 / 多项目）时，整张图切换成「所选项目的五维能力分排名」，与上方筛选项目实时联动：
         分数取每个所选项目的五维总分（p.sixEv 已含 per-event 五维分 a[6]=t_ev）求和，
         与「历史地位排名」单 / 多项目筛选共用同一把五维尺子（不再依赖缺失的逐项目按年统计）。
         不选项目时仍用全项目历史地位分（生涯累计 × 年度比例）。 */
    const evList = (evs && evs.length) ? evs : null;
    const key = rtype === 'single' ? 'yearlyS' : (rtype === 'avg' ? 'yearlyA' : 'yearly');
    const serKey = '__ser_' + key;
    /* ★ 缓存键在这里预算一次。以前是在每个选手的每次求值里现拼（join + 字符串相加），
       播放时「人数 × 每帧」次分配，光是 GC 就占掉一百多毫秒 —— 这才是多选项目卡顿的真凶。 */
    let ckFirst = '', ckVec = '', ckEvSer = '', ckEvY = '';
    if (evList) {
      const combo = evList.join('+');
      ckFirst = '__evfy_' + combo;
      ckVec = '__evs6_' + combo;
      ckEvY = '__evy' + rtype + '_' + combo;
      ckEvSer = '__sere' + rtype + '_' + combo;
    }
    /* 五维权重每帧只取一次（原来在 evScopeT 里每人取一次） */
    const W6 = (P.util && P.util.sixW) ? P.util.sixW() : { m1: 0.47, m2: 0.28, m3: 0.06, m4: 0.13, m5: 0.06, m6: 0 };
    /* 归一化分母的截止年：旧值硬编码 2026，配合 seriesCum 的年末锚点
       （f=2026.0 = 截至 2025 年末），2026 全年增量被排除在分母之外，
       播放中 ratio 提前封顶。改为「快照年 + 1」（f=2027.0 = 截至 2026 年末）。 */
    const END_Y = (parseInt((M.meta && M.meta.updated) || '', 10) || 2026) + 1;
    /* 五维单独筛选：直接用该维度的维度分作为基准分，再乘同一条年度进度曲线，
       这样「只看 M3」的竞速图里条形只按稳定性这一维比拼。 */
    const dimMode = (dim && ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].indexOf(dim) >= 0);
    /* 该口径下的五维分（单次 / 平均 / 合并） */
    function sixOfTrack(p) {
      return rtype === 'single' ? (p.sixS || p.six) : (rtype === 'avg' ? (p.sixA || p.six) : p.six);
    }
    /* 单维竞速图的进度曲线键：M2 领奖台在单/平均口径下改用 sixyear.tsv 的
       m2s / m2a（按对应轨的领奖台事实累积），否则会出现「2015 年才有第一个
       单次领奖台，却按合并档曲线从 2007 年就在涨分」。旧数据包没有这两列时
       退回合并档 m2 曲线，绝不退回 ratio=1。 */
    function dimCurveKey(p, dim) {
      if (dim !== 'm2') return dim;
      const k = rtype === 'single' ? 'm2s' : (rtype === 'avg' ? 'm2a' : 'm2');
      return (p.sy && p.sy[k]) ? k : 'm2';
    }
    function valueOf(p, fy) {
      if (evList) {
        /* 多项目（含单项目）：把所选项目的五维分逐维求和，再用当前权重合成，
           与榜单「项目筛选」完全同一把尺子（不再直接读 ETL 预置的 a[6]，
           否则在参数设置页改了五维占比，竞速图不会跟着变）。
           ★ rtype（单次 / 平均）此前在这里被完全忽略 —— 项目模式只认合并档，
             所以「单次 / 平均」筛选看着像失效；现在由 evScopeT 按口径取值。 */
        /* ★ 该项目（组合）里还没有他的任何成绩 → 这一帧不该有这个人。
           以前这段缺失，导致早期年份里出现后来才进这个项目的选手（例如 2007 年前的中国三盲）。 */
        const firstY = evFirstYear(p, evList, ckFirst);
        if (firstY != null && Math.floor(fy) < firstY) return 0;
        /* ★ 项目 + 维度同时选中时，只比这一维（以前会忽略维度、拿五维加权和去比） */
        if (dimMode) {
          const vec = evScopeVec(p, evList, ckVec);
          if (!vec) return 0;
          const di = SIXD_RACE.indexOf(dim);
          let base0 = vec[di] || 0;
          /* ★ 项目 + 维度 + 成绩口径：evScopeVec 是合并档的逐项目和，此前完全
             不看 rtype，所以「选项目 + 选 M2 + 切单次」也纹丝不动。按该维
             「所选口径全局分 ÷ 合并档全局分」缩放，与 evScopeT 同源（总量精确，
             项目之间的份额是比例分摊；逐项目精确档由榜单侧 sixIn 懒加载承担）。 */
          if (rtype === 'single' || rtype === 'avg') {
            const vs = rtype === 'single' ? p.sixS : p.sixA;
            const vb = p.six;
            if (vs && vb) {
              const all = vb[dim] || 0;
              base0 = all > 0 ? base0 * ((vs[dim] || 0) / all) : 0;
            }
          }
          if (!(base0 > 0)) return 0;
          const dr = dimRatioAt(p, dimCurveKey(p, dim), fy);
          return base0 * (dr == null ? careerRamp(p, fy) : dr);
        }
        const t = evScopeT(p, evList, rtype, W6, ckVec);
        if (t <= 0) return 0;
        /* ★ 时间演化（此前缺失 → 单/多项目播放时条形纹丝不动，只显示最终名次）：
           总分 t 是「截至今天」的能力值，必须再乘一条随时间推进的进度曲线，
           播放时才会逐年长出来。进度曲线用「该选手在所选项目上的年度荣誉累计占比」，
           与全项目分支的 p.yearly 读法完全同源（领奖台按赛级/名次加权 + 破纪录计数），
           只是把统计范围收窄到所选项目 —— 所以三阶图只会随他三阶上的成绩推进。 */
        const evSer = seriesOf(p, evYearlyOf(p, evList, rtype, ckEvY), ckEvSer);
        const evAll = seriesCum(evSer, END_Y);
        let ratio;
        if (evAll > 0) {
          let cf = seriesCum(evSer, fy);
          if (smooth) cf = (seriesCum(evSer, fy) + seriesCum(evSer, fy - 1) + seriesCum(evSer, fy - 2)) / 3;
          ratio = Math.max(0, Math.min(1, cf / evAll));
        } else {
          /* 该项目上没有任何领奖台 / 纪录（例如只靠「当前水平」拿分的人）：
             按生涯进度长出来，而不是从 2003 年起就满值站着。 */
          ratio = careerRamp(p, fy);
        }
        return t * ratio;
      }
      /* ★ 单维模式：走**该维度自己的年度曲线**（ETL 下发的 p.sy[dim]）。
         旧实现拿 p.yearly（领奖台 + 纪录次数）当所有维度的进度曲线，
         该曲线为空时还直接给 ratio=1 —— 结果「统治力」在首次参赛前就冒出来，
         「当前水平」2003 年的画面里坐满 2020 年代才出道的选手。 */
      if (dimMode) {
        const sv = sixOfTrack(p);
        const base0 = sv ? (sv[dim] || 0) : 0;
        if (!(base0 > 0)) return 0;
        if (fy < (+p.start || 2003) - 1e-9) return 0;      /* 首次参赛之前不设此人 */
        const dr = dimRatioAt(p, dimCurveKey(p, dim), fy);
        if (dr != null) return base0 * dr;
        /* 旧数据包（没有 p.sy）：退回年度荣誉曲线，为空则按生涯进度，绝不直接给 1 */
        const serD = seriesOf(p, p[key] || {}, serKey);
        const allD = seriesCum(serD, END_Y);
        let cfD = seriesCum(serD, fy);
        if (smooth) cfD = (seriesCum(serD, fy) + seriesCum(serD, fy - 1) + seriesCum(serD, fy - 2)) / 3;
        const ratioD = allD > 0 ? Math.max(0, Math.min(1, cfD / allD)) : careerRamp(p, fy);
        return base0 * ratioD;
      }
      const ser = seriesOf(p, p[key] || {}, serKey);
      const all = seriesCum(ser, END_Y);
      if (all <= 0) {
        /* ★ 2026-11-07 修复：首屏 core-only（明细分片未到达）时 p.yearly 可能尚缺。
           原逻辑直接 return 0，会让「全项目 / 全维度」总分行全员 0 分、分数演进图整张空白。
           退回生涯进度曲线，保证图表立即可见；分片到达后自然切换回精确的年度演化。 */
        const cr = careerRamp(p, fy);
        if (!(cr > 0)) return 0;
        const sc0 = P.util.scoreOf(p, rtype);
        const r2 = Math.max(0.05, Math.min(3, sc0.peak / Math.max(sc0.career, 0.01)));
        return sc0.career * cr * Math.pow(r2, 0.4);
      }
      let cf = seriesCum(ser, fy);
      if (smooth) cf = (seriesCum(ser, fy) + seriesCum(ser, fy - 1) + seriesCum(ser, fy - 2)) / 3;
      const ratio = Math.max(0, Math.min(1, cf / all));
      if (ratio <= 0) return 0;
      const sc = P.util.scoreOf(p, rtype);
      const career = sc.career * ratio;
      const ratio2 = Math.max(0.05, Math.min(3, sc.peak / Math.max(sc.career, 0.01)));
      return career * Math.pow(ratio2, 0.4);
    }
    /* 候选池挂在函数上：调用方遍历 valueOf.pool 即可，不必再各自做一次 inScope */
    valueOf.pool = poolFor(region, country, gender, evs);
    return valueOf;
  }

  /* ★ 性能（2026-11-01）：这里原来会把**所有有分的选手**都塞进数组再整体排序 ——
     早期年份只有几百人有分，播到 2020 年代变成几万人，于是每帧要分配几万个对象、
     排一次几万元素的序，帧时间随播放推进越来越长，画面就「跟不上分数变化」。
     实际只有前 15 名会被画出来，所以改成「只保留前 K 名」的插入式选择：
     绝大多数选手连第 15 名的门槛都过不了，直接跳过，不分配对象、不排序。 */
  function snapshot(mode, fy, smooth, region, country, evs, gender, rtype, dim, topK) {
    const val = mkScorer(mode, smooth, region, country, evs, gender, rtype, dim);
    const K = (topK > 0) ? Math.round(topK) : 0;
    const out = [];
    const ranked = val.pool;
    function makeRow(p, v) {
      return {
        name: p.name, country: p.country, hue: p.hue, id: p.id, iso: p.country,
        value: v, color: countryColor(p.country), flag: window.Charts.flagUri(p.country)
      };
    }
    for (let i = 0; i < ranked.length; i++) {
      const p = ranked[i];
      const v = val(p, fy);
      if (!(v > 0)) continue;
      if (!K) { out.push(makeRow(p, v)); continue; }
      if (out.length >= K && v <= out[out.length - 1].value) continue;
      const row = makeRow(p, v);
      let j = out.length;
      while (j > 0 && out[j - 1].value < v) j--;
      out.splice(j, 0, row);
      if (out.length > K) out.pop();
    }
    if (!K) out.sort(function (a, b) { return b.value - a.value; });
    /* 排名序号 1–15（barRace 画在条形左端外侧） */
    for (let i = 0; i < out.length; i++) out[i].no = i + 1;
    return out;
  }

  /* 暴露给冒烟测试：验证筛选项目确实改变了竞速图结果 */
  P.tlSnapshot = function (evs, fy, rtype, gender, country) {
    return snapshot('cumulative', fy == null ? P.tlEndFy() : fy, false, '', country || '', evs || [], gender || 'all', rtype || 'all');
  };
  /* 暴露给冒烟测试：直接检查泳道 / 竞速图的图表配置（dim 传入 m1..m6 可测单维竞速） */
  P.tlOption = function (view, mode, fy, smooth, metric, region, country, lane, evs, gender, rtype, dim) {
    return tlOption(view || 'race', mode || 'cumulative', fy == null ? P.tlEndFy() : fy, !!smooth,
      metric || 'overall', region || '', country || '', lane || 'single', evs || [], gender || 'all', rtype || 'all', null, dim || '');
  };
  /* 暴露给冒烟测试：范围解析（大洲 / 地区 / 国家 → 纪录链 scope）与纪录类型文案 */
  P.laneScopeOf = laneScopeOf;
  P.recScopeLabel = recScopeLabel;
  P.recScopeBadge = recScopeBadge;
  P.tlDaysBetweenDn = daysBetweenDn;
  /* 供冒烟测试：竞速快照（topK=0 → 全量排序）与登顶时长的内部工具 */
  P._snap = snapshot;
  P.tlCrownSince = crownSince;
  P.tlCrownYmd = daysToYmd;
  P.tlCrownComputeSync = function () {
    const rec = crownCompute({
      mode: 'cumulative', smooth: false, region: '', country: '',
      evs: [], gender: 'all', rtype: 'all', dim: ''
    }, '__smoke', P.tlEndFy(), true);
    return rec ? rec.spells : [];
  };

  /* 重大事件到达提示：给定「上一步 / 当前」两个日期（YYYY-MM-DD），
     返回这一步刚刚跨过的事件（可能多条）。供 app.js 在时间推进时调用。 */
  P.tlMsCrossed = function (prevDate, curDate) {
    if (!TL_MS || !TL_MS.length) return [];
    if (!prevDate) return [];
    const out = [];
    TL_MS.forEach(function (m) {
      const d = m.date || (m.year ? (m.year + '-01-01') : '');
      if (!d) return;
      if (d > prevDate && d <= curDate) out.push(m);
    });
    return out;
  };
  /* 当前时间条位置对应的日期字符串（YYYY-MM-DD） */
  P.tlDateAt = function (idx, step) {
    if (step === 'day' || step == null) {
      const d = new Date(TL_START.getTime() + Math.max(0, Math.min(TL_DAYS, idx)) * 86400000);
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }
    const info = tlIdxToInfo(idx, step);
    const y = Math.floor(info.fy);
    const m = Math.round((info.fy - y) * 12) + 1;
    return y + '-' + pad2(Math.max(1, Math.min(12, m))) + '-01';
  };
  /* 播放时的「小数天 → 小数年」：idx 是整数天，frac 是天内的小数部分。
     分数按小数年累计，因此条形长度在两天之间连续变化（不再一格一格跳）。 */
  P.tlFyAt = function (idx, frac, step) {
    if (step === 'day' || step == null) {
      const d0 = new Date(TL_START.getTime() + Math.max(0, Math.min(TL_DAYS, idx)) * 86400000);
      return tlDateToFy(d0) + (frac || 0) / 365.25;
    }
    return tlIdxToInfo(idx, step).fy;
  };
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function markLines() {
    const T = window.Charts.theme();
    const list = (TL_MS || []).filter(function (m) { return m.year >= 2003 && m.year <= 2026; });
    return {
      silent: true, symbol: 'none',
      label: {
        show: true, position: 'insideEndTop', color: T.text, fontSize: 10, rotate: 90,
        formatter: function (p) { return p.name; },
        backgroundColor: 'rgba(127,127,127,.12)', padding: [2, 3], borderRadius: 3
      },
      lineStyle: { color: T.accent || T.text3, type: 'dashed', width: 1.4, opacity: 0.85 },
      data: list.map(function (m) {
        return { xAxis: +m.year, name: (t.isEn() ? (m.en || m.zh) : m.zh).slice(0, 14), lineStyle: m.custom ? { color: T.accent, width: 1.8 } : undefined };
      })
    };
  }

  /* ---------- 纪录链（泳道图）范围解析 ---------- */
  /* 筛选条上的「大洲」和「地区」在本项目里是一一对应的（REGION_OF 把每个洲映射成一个地区），
     所以两者都落到同一条「洲纪录」链上。国家优先于大洲。 */
  function laneScopeOf(region, country) {
    if (country) return 'N:' + String(country).toUpperCase();
    if (region) {
      if (M.continents && M.continents[region]) return 'C:' + region;
      const rf = M.regionOf || {};
      const ks = Object.keys(rf);
      for (let i = 0; i < ks.length; i++) if (rf[ks[i]] === region) return 'C:' + ks[i];
    }
    return 'W';
  }
  function countryLabel(iso) {
    const k = String(iso || '').toUpperCase();
    if (t.isEn()) return (M.countries && M.countries[k]) || k;
    return (M.countriesZh && M.countriesZh[k]) || (M.countries && M.countries[k]) || k;
  }
  function contLabel(code) {
    const c = M.continents && M.continents[code];
    if (!c) return code;
    return t.isEn() ? c.en : c.zh;
  }
  /* 「女子 · 亚洲纪录」这类标签，用于图表 tooltip 抬头 */
  const CONT_EN = { As: 'Asian', Eu: 'European', NAm: 'North American', SAm: 'South American', Oc: 'Oceanian', Af: 'African' };
  function recScopeLabel(scope, gen) {
    let s;
    if (scope === 'W') s = t('tl.rec.world');
    else if (String(scope).indexOf('C:') === 0) {
      const code = scope.slice(2);
      s = (t.isEn() ? (CONT_EN[code] || contLabel(code)) : contLabel(code)) + t('tl.rec.suffix');
    } else s = countryLabel(scope.slice(2)) + t('tl.rec.suffix');
    return (gen === 'f' ? t('tl.rec.women') : '') + s;
  }
  /* 纪录级别「胶囊徽标」（2026-11-02 用户要求：与历史地位排名页的 WR / CR / NR 胶囊同一套外观）
     · 缩写走 WCA 官方口径：WR / AsR / ER / NAR / SAR / AfR / OcR / NR
       —— 洲纪录不写笼统的「CR」，而是落实到具体是哪一洲；
     · cls 只取 WR / CR / NR 三档，用来套 css 里 .rec-chip.lv-* 的配色
       （WR 红 / 洲纪录橙 / NR 绿，与历史地位排名页完全共用，改一处两处同步）；
     · name 是全称（世界纪录 / 大洋洲纪录 / 中国纪录 …），跟在缩写后面显示，
       中英文自动切换；女子纪录把「女子」并进全称。 */
  const CONT_ABBR = { Af: 'AfR', Eu: 'ER', Oc: 'OcR', NAm: 'NAR', As: 'AsR', SAm: 'SAR' };
  function recScopeBadge(scope, gen) {
    let code, cls, name;
    if (scope === 'W') {
      code = 'WR'; cls = 'WR'; name = t('tl.rec.world');
    } else if (String(scope).indexOf('C:') === 0) {
      const c = scope.slice(2);
      code = CONT_ABBR[c] || 'CR'; cls = 'CR';
      name = (t.isEn() ? (CONT_EN[c] || contLabel(c)) : contLabel(c)) + t('tl.rec.suffix');
    } else {
      code = 'NR'; cls = 'NR';
      name = countryLabel(String(scope).slice(2)) + t('tl.rec.suffix');
    }
    return { code: code, cls: cls, name: (gen === 'f' ? t('tl.rec.women') : '') + name };
  }
  /* 日期整数（YYYYMMDD）→ 小数年，口径与 etl/build.js 的 fyOfDn 一致 */
  function dnFy(dn) {
    const s = String(dn || '');
    if (s.length !== 8) return 0;
    const y = +s.slice(0, 4), mo = +s.slice(4, 6), d = +s.slice(6, 8);
    if (!(y > 1900) || mo < 1 || mo > 12 || d < 1 || d > 31) return y || 0;
    const dt = Date.UTC(y, mo - 1, d), y0 = Date.UTC(y, 0, 1);
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return y + (dt - y0) / 86400000 / (leap ? 366 : 365);
  }
  function daysBetweenDn(a, b) {
    const p = function (v) {
      const s = String(v || '');
      if (s.length !== 8) return 0;
      return Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8));
    };
    const x = p(a), y = p(b);
    if (!x || !y) return 0;
    return Math.max(0, Math.round((y - x) / 86400000));
  }

  /* 段的「真实纪录级别」反推（2026-11-01 第五轮）：
     ETL 里同一个成绩会**同时**推进世界 / 洲 / 国家三条链（见 build.js 的 feedRec），
     所以「国家链」里也躺着其实是世界纪录的段、「洲链」里也有世界纪录。
     tooltip 抬头如果只按当前筛选范围写死（筛亚洲就一律写「亚洲纪录」），
     这些段就会标错。这里按「该段是否也出现在更高级别的链里」反推真实级别。
     链是静态数据，结果按「范围 | 口径 | 性别」缓存，只建一次。 */
  const LSEG_SETS = {};
  function chainSegSet(kindKey, gen, scopeKey) {
    const ck = scopeKey + '|' + kindKey + '|' + (gen || '');
    if (LSEG_SETS[ck]) return LSEG_SETS[ck];
    const out = {};
    const arr = (M.laneChains && M.laneChains[ck]) || [];
    for (let i = 0; i < arr.length; i++) {
      const L = arr[i];
      const m = {};
      const segs = L.segs || [];
      for (let j = 0; j < segs.length; j++) {
        const raw = segs[j];
        const dn = raw.fd != null ? raw.fd : raw.fromDn;
        const id = raw.i != null ? raw.i : (raw.id || '');
        if (dn) m[dn + '|' + id] = 1;
      }
      out[L.ev] = m;
    }
    LSEG_SETS[ck] = out;
    return out;
  }

  function tlOption(view, mode, fy, smooth, metric, region, country, lane, evs, gender, rtype, box, dim) {
    if (window.Charts.setLaneI18n) window.Charts.setLaneI18n({
      mo: (t.isEn() ? 'mo' : '个月'), y: (t.isEn() ? 'y' : '年'), day: (t.isEn() ? 'd' : '天'),
      refresh: t('tl.rec.refresh'), times: t('tl.rec.times'),
      multi: t('tl.rec.multi'), shared: t('tl.rec.shared'), people: t('tl.rec.people'), since: t('tl.rec.since'),
      shareN: t('tl.rec.shareN'), result: t('tl.rec.result'),
      click: t('tl.laneClick'),
      /* 分数竞速图 tooltip 的措辞（原来只塞了国家两位码 + 分数，没有可读信息） */
      raceRank: t('tl.race.rank'), raceAhead: t('tl.race.ahead'), raceOfTop: t('tl.race.ofTop'),
      pt: t('tl.race.pt')
    });
    if (view === 'lane') {
      /* 泳道顺序严格按 WCA 官方项目默认顺序（正阶→单手→盲拧→最少步→异形→已停办），
         不依赖数据里 events 数组的偶然顺序，保证纪录持有图的项目排列符合用户预期。 */
      const WCA_ORDER = ['333', '222', '444', '555', '666', '777', '333oh', '333bf', '444bf', '555bf', '333mbf', '333fm', 'clock', 'minx', 'pyram', 'skewb', 'sq1', '333ft', 'magic', 'mmagic', '333mbo'];
      function orderOf(ev) { const i = WCA_ORDER.indexOf(ev); return i < 0 ? 999 : i; }
      /* ★ 筛选联动（2026-11-01 用户反馈「上方的筛选对纪录持有图无效」）：
         之前这里直接拿 M.lanes / M.lanesAvg 全量画，项目、国家、性别、年份区间、
         停办项目、成绩口径六项一律无效。现在逐项接上：
           · 成绩口径：单次 / 平均各有一条世界纪录链（总计对「世界纪录」无意义，退回单次）；
           · 项目：只保留所选项目（多选 / 预设分组 / 单个项目都会落到 evs）；
           · 停办项目：按筛选条的「不计入 / 包含」开关决定是否出现 magic 等已停办项目；
           · 年份区间：段与区间相交才画，并把首尾裁到区间边界；
           · 国家 / 大洲 / 性别：只保留这些选手持有的段（其余留白即「无人持有」）。 */
      const retiredIn = !!(box && box.getAttribute('data-tlretired') === '1');
      const yFrom = parseInt((box && box.getAttribute('data-y0')) || '', 10) || 0;
      const yTo = parseInt((box && box.getAttribute('data-y1')) || '', 10) || 0;
      const useAvg = rtype === 'avg' || (rtype !== 'single' && lane === 'avg');
      const gNeed = (gender && gender !== 'all') ? String(gender).toUpperCase() : '';
      /* ★ 2026-11-01：筛选大洲 / 地区 / 国家 / 性别时，下面画的**不再是「世界纪录里这些人持有
         的片段」**，而是对应范围的**真实纪录链**：
             · 世界（默认）→ 世界纪录；
             · 大洲 / 地区（本项目里两者一一对应）→ 洲纪录；
             · 国家 → 国家纪录；
             · 性别选女 → 对应范围的女子纪录（WCA 不维护女子纪录，ETL 自己按历史最快推进）。
         因此「谁持有」与筛选范围一致，不会出现「筛了中国却有大段空白」这种伪缺口。 */
      const scope = laneScopeOf(region, country);
      const gen = gNeed === 'F' ? 'f' : '';
      const kindKey = useAvg ? 'a' : 's';
      const chainKey = scope + '|' + kindKey + '|' + gen;
      /* 段级抬头：先备好「世界链 / 洲链」的索引，tooltip 抬头跟着每一段自己的级别走 */
      const baseLab = recScopeLabel(scope, gen);
      const baseBadge = recScopeBadge(scope, gen);
      let wSetA = null, cSetA = null, wLabA = '', cLabA = '', wBadgeA = null, cBadgeA = null;
      if (scope !== 'W') {
        wSetA = chainSegSet(kindKey, gen, 'W');
        wLabA = recScopeLabel('W', gen);
        wBadgeA = recScopeBadge('W', gen);
        if (scope.indexOf('N:') === 0) {
          const contA = M.continentOf ? M.continentOf[String(scope.slice(2)).toUpperCase()] : '';
          if (contA) {
            cSetA = chainSegSet(kindKey, gen, 'C:' + contA);
            cLabA = recScopeLabel('C:' + contA, gen);
            cBadgeA = recScopeBadge('C:' + contA, gen);
          }
        }
      }
      /* 旧数据包（还没有 laneChains）退回「世界纪录链 + 按人筛选」的老行为，保证不白屏。 */
      const hasChains = !!(M.laneChains && typeof M.laneChains === 'object');
      let srcLanes;
      if (hasChains) srcLanes = M.laneChains[chainKey] || [];
      else srcLanes = (useAvg ? M.lanesAvg : M.lanes) || [];
      const personFiltered = !hasChains && !!(country || region || gNeed);
      function holderOf(pid) {
        if (!pid) return null;
        if (!M.__byId) { M.__byId = {}; (M.players || []).forEach(function (p) { M.__byId[p.id] = p; }); }
        return M.__byId[pid] || null;
      }
      function personOk(sg) {
        /* 段的 country 是 WCA 原始国名（"Sweden"），而筛选条与 M.continentOf 用的都是 ISO2，
           所以统一用段里的 iso 字段比对。
           多人段：只要**任意一位**并列者命中筛选就保留（否则「筛中国」会把
           刘伊玮与人共享的那几年整段丢掉）。 */
        const who = (sg.multi && sg.multi.length) ? sg.multi : [{ id: sg.id, iso: sg.iso }];
        for (let i = 0; i < who.length; i++) {
          if (oneOk(who[i])) return true;
        }
        return false;
      }
      function oneOk(h) {
        const iso = String(h.iso || '').toUpperCase();
        if (country && iso !== String(country).toUpperCase()) return false;
        if (region) {
          const c = M.continentOf[iso];
          if (M.continents[region]) { if (c !== region) return false; }
          else if (M.regionOf[c] !== region) return false;
        }
        if (gNeed) {
          const p = holderOf(h.id);
          if (!p || String(p.gender || '').charAt(0).toUpperCase() !== gNeed) return false;
        }
        return true;
      }
      /* 段格式归一：新数据是短键压缩格式（f/t/fd/td/h/i/o/s），旧数据是长键（from/to/…）。
         统一成内部结构后，下面的裁剪 / 上色 / 渲染都只认一种。 */
      function segNormalize(sg) {
        const from = sg.f != null ? sg.f : +sg.from;
        const to = sg.t != null ? sg.t : +sg.to;
        const fd = sg.fd != null ? sg.fd : sg.fromDn;
        const td = sg.td != null ? sg.td : sg.toDn;
        const subs = sg.s || sg.subs || (fd ? [fd] : null);
        /* 口径 A 的「多人段」：m = [{h:姓名, i:WCA ID, o:ISO2, d:加入日期}]。
           有它就代表这一段是并列纪录，图上画彩色斜纹、文字写「多人」、
           tooltip 列出全部并列者。单人段没有这个字段。 */
        const m = sg.m || null;
        const multi = (m && m.length > 1)
          ? m.map(function (x) { return { name: x.h, id: x.i, iso: x.o || '', from: x.d }; })
          : null;
        return {
          from: from, to: to, fromDn: fd, toDn: td,
          holder: sg.h != null ? sg.h : sg.holder,
          iso: sg.o != null ? sg.o : (sg.iso || ''),
          id: sg.i != null ? sg.i : sg.id,
          multi: multi,
          subs: subs,
          /* 多人段共享的那条纪录的成绩（ETL 已格式化；旧数据包没有这个字段） */
          res: sg.r || '',
          days: sg.days != null ? sg.days : daysBetweenDn(fd, td)
        };
      }
      function clipSeg(sg) {
        const a = +sg.from, b = +sg.to;
        if (!isFinite(a) || !isFinite(b)) return null;
        if (yFrom && b < yFrom) return null;
        if (yTo && a > yTo) return null;
        const f = yFrom ? Math.max(a, yFrom) : a;
        const e = yTo ? Math.min(b, yTo) : b;
        return e > f ? { f: f, e: e } : null;
      }
      const anyFilter = !!yFrom || !!yTo;
      const lanes = srcLanes.slice()
        .filter(function (L) { return (!evs.length || evs.indexOf(L.ev) >= 0) && (retiredIn || !L.retired); })
        .sort(function (a, b) { return orderOf(a.ev) - orderOf(b.ev); })
        .map(function (L) {
          const segs = [];
          (L.segs || []).forEach(function (raw) {
            const sg = segNormalize(raw);
            if (personFiltered && !personOk(sg)) return;
            const c = clipSeg(sg);
            if (!c) return;
            /* 段被年份区间裁过之后，段内的刷新刻度也只留区间内的那些 */
            let subs = sg.subs;
            if (subs && (yFrom || yTo)) {
              const a0 = yFrom || -Infinity, a1 = yTo || Infinity;
              subs = subs.filter(function (dn) { const fy = dnFy(dn); return fy >= a0 && fy <= a1; });
              if (!subs.length) subs = [c.f];
            }
            /* 这一段自己的纪录级别：抬头文字 + 胶囊徽标（同一套判定，只算一次）。
               ⚠ 数据里同一份成绩会同时进 WR / 洲 / 国家三条链，必须按「是否也出现在
               更高级别的链里」反推真实级别，不能按当前筛选范围写死。 */
            const k2 = (sg.fromDn || 0) + '|' + (sg.id || '');
            const isW = !!(wSetA && wSetA[L.ev] && wSetA[L.ev][k2]);
            const isC = !isW && !!(cSetA && cSetA[L.ev] && cSetA[L.ev][k2]);
            const segLv = isW ? wBadgeA : (isC ? cBadgeA : baseBadge);
            /* 段内每一次刷新**各自的**级别（2026-11-02 用户指出）：
               同一个人连续刷纪录时色块是合并的，但这一串刷新并不必然都是抬头那个级别 ——
               典型的是一段以 WR 开场、中途 WR 被别人拿走，之后他再推进的只是洲纪录。
               抬头只能写一个级别，所以逐条算：这个 (刷新日期, 选手) 是否也出现在
               更高级别的链里（判定与段首完全同源），交给 tooltip 标在日期旁边。
               subs 与 slv 一一对应，null 表示没有明细（单次刷新的段）。 */
            let slv = null;
            if (subs && subs.length) {
              slv = subs.map(function (dn) {
                const kk = dn + '|' + (sg.id || '');
                if (wSetA && wSetA[L.ev] && wSetA[L.ev][kk]) return wBadgeA;
                if (cSetA && cSetA[L.ev] && cSetA[L.ev][kk]) return cBadgeA;
                return baseBadge;
              });
            }
            segs.push({
              from: c.f, to: c.e, holder: sg.holder, iso: sg.iso,
              id: sg.id, days: sg.days, fromDn: sg.fromDn, toDn: sg.toDn, subs: subs,
              multi: sg.multi, res: sg.res,
              /* 抬头文字（世界纪录 / 亚洲纪录 / 中国纪录 …） */
              lab: isW ? wLabA : (isC ? cLabA : baseLab),
              /* 抬头胶囊（WR / AsR / OcR / NR …，含配色档 cls 与全称 name） */
              lv: segLv,
              /* 段内每次刷新的胶囊，与 subs 同序（tooltip 只给「与抬头不同级」的日期挂小标签） */
              slv: slv
            });
          });
          return { ev: L.ev, label: evName(M.EV[L.ev] || { zh: L.zh, en: L.en }), segs: segs };
        })
        .filter(function (L) { return L.segs.length > 0 || !anyFilter; });
      /* x 轴范围：有年份筛选就贴合筛选，否则用数据真实跨度（原来写死 2004–2026，
         会把 2003 年起的头几段截在画布外）。 */
      let ax0 = yFrom || 0, ax1 = yTo || 0;
      if (!ax0 || !ax1) {
        let mn = Infinity, mx = -Infinity;
        lanes.forEach(function (L) {
          L.segs.forEach(function (sg) { if (sg.from < mn) mn = sg.from; if (sg.to > mx) mx = sg.to; });
        });
        if (isFinite(mn)) { if (!ax0) ax0 = Math.max(2003, Math.floor(mn)); if (!ax1) ax1 = Math.ceil(mx); }
      }
      if (!isFinite(ax0) || !ax0) ax0 = 2004;
      if (!isFinite(ax1) || !ax1 || ax1 <= ax0) ax1 = ax0 + 1;
      /* 交给外层做「缩放 / 平移」的满量程参考：用户 ctrl+滚轮缩放、alt+滚轮或拖动平移后，
         box.__tlWin 里存的是当前可视窗口，这里把它夹进满量程再作为 x 轴范围。 */
      if (box) { box.__tlFull = { a: ax0, b: ax1 }; }
      let win = (box && box.__tlWin) ? box.__tlWin : null;
      /* 换了筛选范围后旧窗口可能已经完全落在新数据之外，直接失效回到满量程 */
      if (win && (win.b <= ax0 || win.a >= ax1)) { win = null; if (box) box.__tlWin = null; }
      let v0 = ax0, v1 = ax1;
      if (win && win.b > win.a) {
        const w0 = Math.max(ax0, Math.min(win.a, ax1 - 0.5));
        const w1 = Math.min(ax1, Math.max(win.b, ax0 + 0.5));
        if (w1 - w0 > 0.5) { v0 = w0; v1 = w1; }
      }
      const opt = window.Charts.lanes(lanes, {
        y0: v0, y1: v1, laneH: 34,
        empty: t(hasChains && !srcLanes.length ? 'tl.laneNoScope' : 'tl.laneEmpty'),
        recLabel: recScopeLabel(scope, gen)
      });
      /* 纪录持有图不再画重大事件的竖向标注线（用户反馈不好看）；重大事件仅在「分数竞速图」中以弹入/淡出动效呈现 */
      return opt;
    }
    const TOP = 15;
    const rate = loadRate();
    const all = snapshot(mode, fy, smooth, region, country, evs, gender, rtype, dim, TOP); // 已按 value 降序，带 no
    /* 竞速图需要「按选手 id 键控」才能在名次变化时让条形与姓名一起滑动。
       这里维护一个稳定的「选手宇宙」(box.__raceU)：首次或筛选口径变化时，用逐年采样
       把历年进过前 N 名的选手都收进来；之后每帧只在宇宙内更新名次/分数，
       保证 id→数据下标稳定，过渡动画连续（条形、姓名、国旗、分数整体滑动）。 */
    const raceSig = [mode, smooth ? 1 : 0, region, country, evs.join('+'), gender, rtype, dim || ''].join('|');
    let universe = (box && box.__raceU && box.__raceSig === raceSig) ? box.__raceU : null;
    if (box && !universe) {
      universe = buildUniverse(mode, smooth, region, country, evs, gender, rtype, TOP, dim);
      box.__raceU = universe;
      box.__raceSig = raceSig;
    }
    let idList;
    if (universe) {
      idList = universe.slice();
      all.forEach(function (r) { if (r.no <= TOP && universe.indexOf(r.id) < 0) { universe.push(r.id); idList.push(r.id); } });
    } else {
      idList = all.slice(0, TOP).map(function (r) { return r.id; });
    }
    const byId = {};
    all.forEach(function (r) { byId[r.id] = r; });
    const rows = idList.map(function (id) {
      const r = byId[id];
      if (r && r.no <= TOP) {
        /* cname：tooltip 里显示国家**全名**（原来塞的是 ISO 两位码「AU/AU」这种，
           既不好读也没信息量）；no 留作「第 N 名」用。 */
        return { id: r.id, name: r.name, iso: r.iso, cname: countryName(r.iso) || r.iso || '', flag: r.flag, color: r.color, value: r.value, rank: r.no, no: r.no };
      }
      return { id: id, name: '', iso: '', cname: '', flag: '', color: '#cfcfcf', value: 0, rank: TOP + 1, no: TOP + 1 };
    });
    /* ★ 2026-11-01 第七轮修复「姓名/国旗比条形先到位、两者不同步」：
       ECharts 自定义系列的补间只作用于 rect 的 shape（y/宽/高），
       而姓名、国旗、分数这些 text 元素的 style.y **不参与补间** ——
       实测（逐帧采样 #tlChart 的 zrender 元素）：名次一变，
       姓名 y 立刻跳到新槽位（315→286.5），条形中心还在 315，再用约 60ms 缓动追上去。
       单纯加大动画时长只会让「条追人」的错位更久，治不了根。
       改法：不再依赖 ECharts 的元素补间，而是**自己插值「显示名次/显示分数」**——
       每帧把上一帧的显示值往目标值靠一点，条形和姓名都用同一个插值结果绘制，
       于是二者从定义上就不可能不同步。播放时 drawTimeline 本就逐帧调用，
       所以每帧只走一小步，观感是连续平移；非播放状态（拖时间轴 / 切筛选）
       由下面那段 rAF 抖动自己补几帧，补到收敛为止。 */
    if (box) {
      const prev = (box.__raceDisp && box.__raceDisp.sig === raceSig) ? box.__raceDisp.v : null;
      const next = {};
      let moving = false;
      rows.forEach(function (r) {
        if (!r.id) return;
        const p = prev && prev[r.id];
        if (!p) { next[r.id] = { r: r.rank, v: +r.value || 0 }; return; }   /* 首次出现：直接就位 */
        /* 0.58：约 5~6 帧收敛（60fps 下 ≈ 90ms），与原来 60~100ms 的观感相当 */
        const k = 0.58;
        let nr = p.r + (r.rank - p.r) * k;
        let nv = p.v + ((+r.value || 0) - p.v) * k;
        const doneR = Math.abs(nr - r.rank) < 0.004;
        const doneV = Math.abs(nv - (+r.value || 0)) < 0.05;
        if (!doneR || !doneV) moving = true;
        if (doneR) nr = r.rank;
        if (doneV) nv = +r.value || 0;
        next[r.id] = { r: nr, v: nv };
      });
      rows.forEach(function (r) {
        const d = next[r.id];
        if (!d) return;
        /* no 保留真实名次（tooltip「第 N 名」照旧），只把「画在哪一行」换成插值后的 rank */
        r.rank = d.r;
        r.value = d.v;
      });
      box.__raceDisp = { sig: raceSig, v: next };
      /* 非播放状态：自己补帧，把插值走到收敛（播放时由主循环逐帧驱动，不必再补） */
      if (moving && !tlIsPlaying() && !box.__raceEaseRaf) {
        const step = function () {
          box.__raceEaseRaf = 0;
          /* 页面重渲染后旧容器已脱离文档：直接收手，不往幽灵节点里画 */
          if (box.isConnected === false) return;
          try { P.drawTimeline(box); } catch (e) { /* 容器已消失就安静退出 */ }
        };
        box.__raceEaseRaf = (window.requestAnimationFrame ? window.requestAnimationFrame(step) : setTimeout(step, 16));
      }
    }
    /* 登顶时长徽标：记住本帧的榜首（画到条形上的第 1 名），并确保「榜首时间线」已经算过。
       徽标本身由 drawTimeline 在渲染后调用 P.tlCrownPaint 更新，这里只负责把数据挂到容器上。 */
    if (box) {
      box.__raceLeader = (all[0] && all[0].no === 1) ? all[0] : null;
      /* 已经算好（或正在算）就直接复用：之前每次拿到新容器都无条件重算，
         来回切筛选会把同一条榜首时间线反复构建，徽标长时间停在「—」。 */
      let rec = CROWN_CACHE[raceSig];
      if (!rec || (!rec.ready && !rec.busy)) {
        /* 失败也不能把整张图带崩：徽标算不出来就只是不显示 */
        try {
          rec = crownCompute({
            mode: mode, smooth: !!smooth, region: region || '', country: country || '',
            evs: evs || [], gender: gender || 'all', rtype: rtype || 'all', dim: dim || ''
          }, raceSig, P.tlEndFy()) || null;
        } catch (e) { rec = CROWN_CACHE[raceSig] || null; }
      }
      box.__crown = rec || CROWN_CACHE[raceSig] || null;
    }
    return window.Charts.barRace(rows, { top: TOP, duration: rate.anim });
  }

  /* 构建竞速图「选手宇宙」：在若干代表年份采样，把历年进过前 N 名的选手一次性收进来，
     使整段播放过程中名次更替都在已知 id 集合内发生，过渡动画连续。
     只取代表性年份（而非逐年），既覆盖各时代强者，又避免对每位选手逐项目逐年扫描的过高开销。 */
  function buildUniverse(mode, smooth, region, country, evs, gender, rtype, TOP, dim) {
    const ids = [], seen = {};
    const sampleYears = evs && evs.length
      ? [2006, 2010, 2014, 2018, 2022, 2025]
      : [2005, 2010, 2015, 2020, 2025];
    sampleYears.forEach(function (y) {
      const s = snapshot(mode, y, smooth, region, country, evs, gender, rtype, dim, TOP + 8);
      for (let i = 0; i < s.length; i++) {
        const id = s[i].id;
        if (!seen[id]) { seen[id] = 1; ids.push(id); }
      }
    });
    return ids;
  }

  /* ================= 登顶时长（分数竞速图的「世界第一持续了多久」徽标） ================= */
  /* 需求（2026-11-01）：在竞速图上给出「某选手登顶（当前 N 名榜第一）的持续时间」，
     以「xx 天」显示，单击可在「xx 年 xx 月 xx 天」之间切换。
     做法：竞速名次是逐帧算出来的，没有现成的历史时间线，所以这里**按当前筛选口径**
     离线重建一条「榜首时间线」：
       ① 采样 18 个时刻，各做一次全量扫描，取每个时刻的前 10 名 → 候选集（几十人）；
       ② 只在候选集里按周扫描求每个时刻的榜首；
       ③ 榜首换人时用二分把交接点精确到天。
     为什么可以先筛候选集：每位选手的竞速分随时间**单调不减**（年度累计 × 总分的占比），
     榜首只会在各时刻的前列里产生；再加上每周扫描而非一次性求解，漏判的概率极低。
     整个构建按片（每帧一小段）跑，不阻塞主线程；结果按筛选签名缓存，换筛选才重算。 */
  const CROWN_CACHE = {};
  let CROWN_SEQ = 0;
  /* 每发起一次构建就 +1；旧任务在下一个分片边界自检时发现自己已过期就退出，
     避免连续换筛选时堆起一串半成品任务和播放循环抢主线程。 */
  let CROWN_GEN = 0;
  const CROWN_TOP = 10;
  const CROWN_SAMPLES = 18;
  function crownIt(fn) {
    return (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(function () {
      try { fn(); } catch (e) { }
    });
  }
  function playerById(pid) {
    if (!pid) return null;
    if (!M.__byId) { M.__byId = {}; (M.ranked || []).forEach(function (p) { M.__byId[p.id] = p; }); }
    return M.__byId[pid] || null;
  }
  /* 年（小数）→ 绝对日序号，用来把「持续时长」换算成准确的天数 / 年月日 */
  function fyToDays(f) {
    const y = Math.floor(f);
    return Date.UTC(y, 0, 1) / 86400000 + (f - y) * (tlIsLeap(y) ? 366 : 365);
  }
  /* 天数 → 「x 年 x 个月 x 天」。从**真实起点日**（startDays，绝对日序号）往后推，
     所以「正好一年」会得到 1 年 0 个月 0 天，而不是因为跨了闰年变成 11 个月 30 天。 */
  function daysToYmd(days, startDays) {
    const n = Math.max(0, Math.round(days));
    const a = new Date((startDays == null ? Date.UTC(2000, 0, 1) / 86400000 : startDays) * 86400000);
    const b = new Date(a.getTime() + n * 86400000);
    let y = b.getUTCFullYear() - a.getUTCFullYear();
    let m = b.getUTCMonth() - a.getUTCMonth();
    let d = b.getUTCDate() - a.getUTCDate();
    if (d < 0) { m--; d += new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), 0)).getUTCDate(); }
    if (m < 0) { y--; m += 12; }
    return { y: Math.max(0, y), m: Math.max(0, m), d: Math.max(0, d) };
  }
  /* 在 [a,b] 内二分出「pid 最早成为榜首」的时刻（a 处还不是，b 处已经是） */
  function refineCrown(list, val, a, b, pid) {
    function leaderAt(t) {
      let bi = -1, bv = 0;
      for (let i = 0; i < list.length; i++) {
        const v = val(list[i], t);
        if (v > bv) { bv = v; bi = i; }
      }
      return bi >= 0 ? list[bi].id : null;
    }
    let lo = a, hi = b;
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      if (leaderAt(mid) === pid) hi = mid; else lo = mid;
    }
    return hi;
  }
  function crownCompute(cfg, sig, endFy, sync) {
    const rec = CROWN_CACHE[sig] = { ready: false, spells: [], busy: true, ts: ++CROWN_SEQ };
    /* ★ 只留最新的那一份：换筛选时旧的构建立刻作废。
       以前多次连续换筛选会同时挂起好几条「18 次全量采样 + 每步 240 个周」的分片任务，
       和播放循环抢主线程 —— 表现就是「不停下来就永远算不完、看不到新内容」。
       冒烟测试走 sync 分支，不受影响。 */
    const gen = ++CROWN_GEN;
    const alive = function () { return sync || gen === CROWN_GEN; };
    /* sync = 同步跑完（只给冒烟测试用）；正常路径按片让出主线程 */
    const defer = sync ? function (f) { f(); } : crownIt;
    const val = mkScorer(cfg.mode, cfg.smooth, cfg.region, cfg.country, cfg.evs, cfg.gender, cfg.rtype, cfg.dim);
    const t0 = 2003.25;
    const t1 = Math.max(t0 + 0.5, endFy || P.tlEndFy());
    const samples = [];
    for (let i = 0; i < CROWN_SAMPLES; i++) samples.push(t0 + (t1 - t0) * i / (CROWN_SAMPLES - 1));
    const candIds = [], seen = {};
    let si = 0;
    function sampleTick() {
      if (!alive()) { rec.busy = false; return; }
      const tt = samples[si];
      const best = [];
      const ranked = val.pool;
      for (let i = 0; i < ranked.length; i++) {
        const p = ranked[i];
        const v = val(p, tt);
        if (!(v > 0)) continue;
        if (best.length >= CROWN_TOP && v <= best[best.length - 1].v) continue;
        let j = best.length;
        while (j > 0 && best[j - 1].v < v) j--;
        best.splice(j, 0, { id: p.id, v: v });
        if (best.length > CROWN_TOP) best.pop();
      }
      for (let i = 0; i < best.length; i++) {
        const id = best[i].id;
        if (id && !seen[id]) { seen[id] = 1; candIds.push(id); }
      }
      si++;
      if (si < CROWN_SAMPLES) { defer(sampleTick); return; }
      phaseTwo();
    }
    function phaseTwo() {
      const list = [];
      for (let i = 0; i < candIds.length; i++) {
        const p = playerById(candIds[i]);
        if (p) list.push(p);
      }
      if (!list.length) { rec.busy = false; rec.ready = true; return; }
      const stops = [];
      for (let x = t0; x <= t1; x += 7 / 365.25) stops.push(x);
      const spells = [];
      let prevPid;
      let k = 0;
      function leaderAt(t) {
        let bi = -1, bv = 0;
        for (let i = 0; i < list.length; i++) {
          const v = val(list[i], t);
          if (v > bv) { bv = v; bi = i; }
        }
        return bi >= 0 ? list[bi].id : null;
      }
      function stepTick() {
        if (!alive()) { rec.busy = false; return; }
        let n = 0;
        while (k < stops.length && n < 240) {
          const tt = stops[k];
          const pid = leaderAt(tt);
          if (pid !== prevPid) {
            /* 没有榜首的区间不该被记成一段榜首：某些筛选组合 / 早期年份会出现
               「全员 0 分」的真空档，此时 leaderAt() 返回 null，硬记一段
               pid:null 会让徽标显示空名字、登顶时长从真空档开始算。
               跳过空档，但 prevPid 仍要更新：等第一位真正有分的人出现时，
               refineCrown 会从空档边界二分出准确登顶日。 */
            if (pid) {
              let from = tt;
              if (k > 0) from = refineCrown(list, val, stops[k - 1], tt, pid);
              spells.push({ pid: pid, from: from });
            }
            prevPid = pid;
          }
          k++; n++;
        }
        if (k < stops.length) { defer(stepTick); return; }
        rec.spells = spells;
        rec.ready = true;
        rec.busy = false;
        /* 缓存上限：签名组合不多，超了先丢最旧的（当前正在用的那份除外） */
        const ks = Object.keys(CROWN_CACHE);
        if (ks.length > 8) {
          ks.sort(function (a, b) { return CROWN_CACHE[a].ts - CROWN_CACHE[b].ts; });
          for (let i = 0; i < ks.length - 8; i++) if (ks[i] !== sig) delete CROWN_CACHE[ks[i]];
        }
        crownRepaint();
      }
      defer(stepTick);
    }
    defer(sampleTick);
    return rec;
  }
  /* 某选手在 fy 时刻「连续登顶」的起点（找不到返回 null） */
  function crownSince(spells, pid, fy) {
    if (!spells || !pid) return null;
    for (let i = spells.length - 1; i >= 0; i--) {
      if (spells[i].pid === pid && spells[i].from <= fy + 1e-6) return spells[i].from;
    }
    return null;
  }
  /* 「登顶 xx 第一」里的 xx —— 跟随上方筛选的纪录范围（世界 / 亚洲 / 欧洲 / 中国 …），
     选了女子再补一个「女子」。数据本身由 crownCompute 按同一口径重建，这里只把说法说对。 */
  function crownScopeName(region, country) {
    /* 筛选值可能是国家码（CN）、大洲码（As）或地区码（如 EastAsia），一律换成可读名称；
       之前直接把 'As' 拼进文案，页面上会出现「登顶As第一」。 */
    if (country) return countryLabel(country);
    if (region) {
      if (M.continents && M.continents[region]) return contLabel(region);
      const o = M.regions && M.regions[region];
      if (o) return t.isEn() ? (o.en || o.zh) : (o.zh || o.en);
      return region;
    }
    return t('tl.crown.world');
  }
  function crownLabel(region, country, gender) {
    const fem = !!(gender && gender !== 'all' && String(gender).charAt(0).toUpperCase() === 'F');
    return t(fem ? 'tl.crown.labelF' : 'tl.crown.labelIn', { scope: crownScopeName(region, country) });
  }
  P.crownLabel = crownLabel;
  function crownEl() { try { return document.getElementById('tlCrown'); } catch (e) { return null; } }

  /* 姓名是否要滚动（2026-11-03 用户要求）：
     名字长到徽标装不下时，过去是打省略号，读不到全名。现在改成「跑马灯」——
     外层 .tl-crown-name 定宽裁剪、内层 .tl-crown-name-in 放两份同样的文字，
     平移 -50%（= 一份文字 + 一个间隔）后从头再来，循环无缝。
     判定方式：先摘掉 .run（回到「只显示一份」的状态）量 scrollWidth 与 clientWidth，
     有溢出才加回去。多留 8px 容差：差距只有一两像素时滚动反而像抖动，不如老实省略。
     时长按「一份文字的宽度 ÷ 34px/s」算，长名滚得慢、短一点的名滚得快，
     但视觉速度恒定 —— 用固定时长会让长名飞快掠过。 */
  function crownNameFit(nm) {
    if (!nm) return;
    nm.classList.remove('run');
    let over = false, oneW = 0;
    try {
      /* 摘掉 .run 后只剩一份文字，此时 scrollWidth 就是「一份文字 + 一个间隔」的宽度，
         正好是滚动一周期要平移的距离（内层是两份，所以是 -50%）。 */
      oneW = nm.scrollWidth || 0;
      over = oneW > nm.clientWidth + 8;
    } catch (e) { over = false; }
    if (!over) { nm.style.removeProperty('--run-dur'); nm.style.removeProperty('--run-x'); return; }
    nm.classList.add('run');
    try {
      /* 一段文字的步进量：优先直接量「第二份相对第一份的偏移」（最准，含两份之间的间隔），
         量不到才退回上面那份 scrollWidth 估值。 */
      let step = oneW;
      const ca = nm.querySelector('.cn-a');
      const cb = nm.querySelector('.cn-b');
      if (ca && cb) { const dd = cb.offsetLeft - ca.offsetLeft; if (dd > 20) step = dd; }
      const dur = Math.max(3.5, Math.min(40, step / 34));
      nm.style.setProperty('--run-x', (-Math.round(step)) + 'px');
      nm.style.setProperty('--run-dur', dur.toFixed(2) + 's');
    } catch (e) { }
  }
  P.crownNameFit = crownNameFit;
  /* 窗口尺寸变了 → 姓名可用宽度也变了，重新判断该省略还是该滚动。
     监听挂在 window 上、只挂一次：徽标节点每次 render() 都会重建，
     若按节点挂监听，来回切筛选会不断累积（旧节点已是幽灵，闭包却还活着）。 */
  let _crownRzT = 0;
  let _crownRzBound = false;
  P.crownBindResize = function () {
    if (_crownRzBound || !window.addEventListener) return;
    _crownRzBound = true;
    window.addEventListener('resize', function () {
      if (_crownRzT) clearTimeout(_crownRzT);
      _crownRzT = setTimeout(function () {
        _crownRzT = 0;
        const cur = crownEl();
        if (cur) crownNameFit(cur.querySelector('.tl-crown-name'));
      }, 180);
    });
  };

  /* 量出一段文字在徽标数值样式下的像素宽，用于把徽标数值区锁定为固定宽度。
     ★ 量的是「上界模板」而不是当前文本：时长会随时间推进、筛选范围变化而增长
     （「96 天」→「1 年 2 个月 20 天」），若按当前文本锁宽，数值位数一变宽度就跟着抖。
     模板用两位数字占位（88 年 88 个月 88 天）：tabular-nums 下同位数等宽，
     WCA 始于 2003 年，年/月/日都不可能超过两位，因此它就是最大显示宽度的上界。
     字体等属性直接从真实元素（dv）的计算样式取，避免与实际渲染的字体族/字重不一致。
     结果按文本缓存，避免逐帧重复测量。 */
  const _crownMeasCache = {};
  /* 两种格式各有一条上界模板：按「当前格式」锁宽即可，不必永远按最长的年月日锁 ——
     锁成最宽值时数值区白占四五十像素，姓名就只剩几个字可显示（用户反馈的名字被截断）。
     天数用 5 位（WCA 至今最长在位约 6000 天）作上界，年月日用两位数字占位。 */
  const CROWN_VAL_TPL = function (fmt) {
    if (fmt === 'ymd') return t.isEn() ? '88y 88mo 88d' : '88 年 88 个月 88 天';
    return t.isEn() ? '99999 d' : '99999 天';
  };
  function measureVal(txt, ref) {
    if (_crownMeasCache[txt] != null) return _crownMeasCache[txt];
    let w = 0;
    try {
      const s = document.createElement('span');
      s.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;' +
        'font-variant-numeric:tabular-nums';
      let cs = null;
      try { cs = ref && window.getComputedStyle ? window.getComputedStyle(ref) : null; } catch (e2) { cs = null; }
      if (cs && cs.fontSize) {
        s.style.fontFamily = cs.fontFamily || 'system-ui,sans-serif';
        s.style.fontSize = cs.fontSize;
        s.style.fontWeight = cs.fontWeight || '800';
        s.style.letterSpacing = cs.letterSpacing || 'normal';
      } else {
        s.style.cssText += ';font:800 14px system-ui,sans-serif;letter-spacing:-.2px';
      }
      s.textContent = txt;
      document.body.appendChild(s);
      w = s.offsetWidth || 0;
      document.body.removeChild(s);
    } catch (e) { w = 0; }
    if (!w) w = (txt.length || 1) * 9;
    _crownMeasCache[txt] = w;
    return w;
  }
  /* 由 drawTimeline 每帧调用：更新徽标文案（只有天数变化时才写 DOM）。
     2026-11-01 用户要求徽标常驻（五维筛选同一行），所以「还没算完 / 当前时刻没有榜首」时
     不再 hidden（会让整行布局跳一下），而是留在原地显示占位「—」并把状态写到 data-st，
     由 CSS 做半透明 / 呼吸效果。 */
  P.tlCrownPaint = function (box, fy) {
    const el = crownEl();
    if (!el) return;
    /* 一律以「屏幕上那个 #tlChart」为准：传入的 box 可能是上一轮渲染留下、
       已经脱离文档的节点（例如播放循环 / 延迟 rAF 里的闭包），拿它的榜首去写
       徽标会写出一个和画面完全对不上的结果（表现为时长突然变成「—」且不再刷新）。 */
    if (document.getElementById) {
      const live = document.getElementById('tlChart');
      if (live && live !== box && live.getAttribute && live.getAttribute('data-view') === 'race') {
        box = live;
        fy = parseFloat(live.getAttribute('data-fy')) || fy;
      }
    }
    /* 筛选范围变了（大洲 / 国家 / 性别）→「登顶 xx 第一」的说法也要跟着变，
       否则会出现「筛选了中国，徽标还写世界第一」的错配。 */
    const lab = el.querySelector('.tl-crown-lab');
    const labTxt = box ? crownLabel(box.getAttribute('data-tlregion') || '', box.getAttribute('data-tlcountry') || '', box.getAttribute('data-tlgender') || '') : '';
    if (lab && labTxt && lab.textContent !== labTxt) lab.textContent = labTxt;
    const lead = box && box.__raceLeader;
    const rec = box && box.__crown;
    const ready = !!(rec && rec.ready);
    const since = (lead && ready) ? crownSince(rec.spells, lead.id, fy) : null;
    /* 'ok' = 时长已知；'pending' = 榜首时间线还在分片构建；'none' = 当前时刻还没人上榜 */
    const st = (since != null) ? 'ok' : (ready ? 'none' : 'pending');
    const days = (since != null) ? Math.max(0, Math.round(fyToDays(fy) - fyToDays(since))) : -1;
    const fmt = (box && box.__crownFmt === 'ymd') ? 'ymd' : 'd';
    /* ★ 2026-11-01 第五轮：换筛选时徽标不再「先清空、等算完再出现」。
       榜首（姓名 + 国旗）每帧都是现成的（就画在竞速图第 1 条上），先写上去，
       只有「时长」在 pending 阶段显示「—」。这样筛选一改，徽标立刻有反应，
       不会出现「必须暂停才看到内容变化」的观感。 */
    const showName = !!lead && st !== 'none';
    const key = [st, showName ? lead.id : '', days, fmt].join('|');
    if (el.getAttribute('data-k') === key) return;
    el.setAttribute('data-k', key);
    el.setAttribute('data-st', st);
    const nm = el.querySelector('.tl-crown-name');
    const dv = el.querySelector('.tl-crown-val');
    const flag = el.querySelector('.tl-crown-flag');
    if (nm) {
      const nmTxt = showName ? (lead.name || '') : '';
      /* 两份文字都要写（滚动时第二份是接缝后的下一段）；内容没变就不动，
         否则每帧写 textContent 会让 CSS 动画不断从头开始，看着像在抽搐。 */
      const a = nm.querySelector('.cn-a');
      const b2 = nm.querySelector('.cn-b');
      if (a) { if (a.textContent !== nmTxt) a.textContent = nmTxt; }
      if (b2) { if (b2.textContent !== nmTxt) b2.textContent = nmTxt; }
      if (!a && nm.textContent !== nmTxt) nm.textContent = nmTxt;   /* 兜底：老结构 */
      /* 没有榜首时把姓名整块收掉（内层元素常驻，:empty 判不出来），
         否则会留下一个「国旗 + 7px 间隙 + 空姓名」的豁口贴着「登顶 xx 第一」 */
      if (nmTxt) nm.classList.remove('isempty'); else nm.classList.add('isempty');
      /* 姓名会按徽标宽度出省略号，用 title 补上全名（鼠标悬停可读全） */
      if (showName && lead.name) nm.setAttribute('title', lead.name); else nm.removeAttribute('title');
      /* 宽度判定放在写入之后：这一帧名字变了才需要重新判断能不能放下 */
      crownNameFit(nm);
    }
    if (flag) {
      const uri = showName ? window.Charts.flagUri(lead.iso) : '';
      if (uri) { flag.src = uri; flag.hidden = false; } else { flag.removeAttribute('src'); flag.hidden = true; }
    }
    if (!dv) return;
    /* 先按当前格式锁宽度：pending（时长还是「—」）时也锁，否则徽标会先窄后宽跳一下 */
    try { dv.style.minWidth = measureVal(CROWN_VAL_TPL(fmt), dv) + 'px'; } catch (e) { }
    if (since == null) { dv.textContent = '—'; return; }
    const ymd = daysToYmd(days, Math.round(fyToDays(since)));
    const ymdTxt = t.isEn()
      ? ((ymd.y ? ymd.y + 'y ' : '') + (ymd.m ? ymd.m + 'mo ' : '') + ymd.d + 'd')
      : ((ymd.y ? ymd.y + ' 年 ' : '') + (ymd.m ? ymd.m + ' 个月 ' : '') + ymd.d + ' 天');
    /* 数值区宽度已在上面按格式锁定，这里不再重复设置 */
    if (fmt === 'd') dv.textContent = (U.num ? U.num(days) : String(days)) + (t.isEn() ? ' d' : ' 天');
    else dv.textContent = ymdTxt;
  };
  function crownRepaint() {
    /* 构建完成后立刻按当前时间点补画一次（不等下一次 drawTimeline） */
    const boxes = document.querySelectorAll ? document.querySelectorAll('#tlChart') : [];
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.getAttribute('data-view') === 'race') P.tlCrownPaint(b, parseFloat(b.getAttribute('data-fy')) || P.tlEndFy());
    }
  }
  P.bindTlCrown = function (box) {
    const el = crownEl();
    if (!el || el.__bound) return;
    el.__bound = true;
    if (P.crownBindResize) P.crownBindResize();
    try { box.__crownFmt = localStorage.getItem('goat-crown-fmt') === 'ymd' ? 'ymd' : 'd'; } catch (e) { box.__crownFmt = 'd'; }
    const btn = el.querySelector('.tl-crown-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      /* 点击时重新取一次容器：筛选变化会整页重渲染，闭包里那个 box 可能已经是脱离文档的旧节点 */
      const b2 = document.getElementById('tlChart') || box;
      b2.__crownFmt = (b2.__crownFmt || box.__crownFmt) === 'ymd' ? 'd' : 'ymd';
      try { localStorage.setItem('goat-crown-fmt', b2.__crownFmt); } catch (e) { }
      el.removeAttribute('data-k');
      P.tlCrownPaint(b2, parseFloat(b2.getAttribute('data-fy')) || P.tlEndFy());
    });
  };

  /* ================= 趣味统计 ================= */
  const TABS = [
    ['rec', 'top.rec', 'record'], ['part', 'top.part', 'calendar'], ['medal', 'top.medal', 'medal'],
    ['eff', 'top.eff', 'lab'], ['other', 'top.other', 'star']
  ];

  const DIST_TRACKS = [
    ['pb', 'top.dist.track.pb'], ['pavg', 'top.dist.track.pavg'],
    ['attempts', 'top.dist.track.attempts'], ['best', 'top.dist.track.best'], ['avg', 'top.dist.track.avg']
  ];
  let distData = null, distPromise = null, distReq = 0;

  function distEnsure() {
    if (distData) return Promise.resolve(distData);
    if (!distPromise) distPromise = fetch('api/result_dist.json', { cache: 'no-cache' }).then(function (r) {
      if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 'offline'));
      return r.json();
    }).then(function (d) {
      if (!d || !d.events) throw new Error('bad data');
      distData = d;
      return d;
    }).catch(function (e) { distPromise = null; throw e; });
    return distPromise;
  }

  function distVerdict(st, fit) {
    const r2 = fit && fit.normal ? fit.normal.r2 : null;
    const sk = Number(st.skew) || 0;
    if (r2 != null && r2 >= 0.95 && Math.abs(sk) < 0.5) return 'top.dist.verdict.close';
    return sk >= 0 ? 'top.dist.verdict.right' : 'top.dist.verdict.left';
  }

  function distContent(state, d) {
    const evId = state.distEvent || '333';
    const ev = d.events[evId];
    if (!ev) return '<div class="empty">' + esc(t('top.dist.empty')) + '</div>';
    let track = state.distTrack || 'pb';
    if (!ev.tracks[track]) track = ev.tracks.pb ? 'pb' : Object.keys(ev.tracks)[0];
    const trackSel = document.getElementById('distTrack');
    if (trackSel) {
      Array.prototype.forEach.call(trackSel.options, function (opt) { opt.disabled = !ev.tracks[opt.value]; });
      if (state.distTrack !== track) state.distTrack = track;
      trackSel.value = track;
    }
    const fullRow = ev.tracks[track];
    if (!fullRow) return '<div class="empty">' + esc(t('top.dist.empty')) + '</div>';
    /* 默认剔除尾端 0.1%；切到「保留」时整组指标（样本量/均值/拟合）一并切到全量版本。 */
    const trimOn = state.distTrim !== false;
    const row = trimOn ? fullRow : (fullRow.full || fullRow);
    const trim = fullRow.trim || { omitted: 0 };
    const st = row.stats, fit = row.fit, hist = row.hist;
    const unit = t('top.dist.unit.' + ev.unit);
    const dec = ev.unit === 'sec' ? 2 : ev.unit === 'moves' ? 2 : 1;
    const val = function (x) { return x == null ? '—' : U.fmt(x, dec); };
    const r2 = fit && fit.normal ? fit.normal.r2 : null;
    const log = fit && fit.lognormal ? fit.lognormal.r2 : null;
    const verdict = t(distVerdict(st, fit));
    const countName = t('top.dist.count.' + track);
    let h = '<div class="dist-metrics grid grid-4">';
    [
      [t('top.dist.sample'), U.num(row.n)],
      [t('top.dist.mean'), val(st.mean) + ' ' + unit],
      [t('top.dist.median'), val(st.p50) + ' ' + unit],
      [t('top.dist.sd'), val(st.sd)],
      [t('top.dist.skew'), U.fmt(st.skew, 2)],
      [t('top.dist.normalR2'), r2 == null ? '—' : U.fmt(r2, 3)],
      [t('top.dist.lognormalR2'), log == null ? '—' : U.fmt(log, 3)],
      [t('top.dist.ks'), fit && fit.normal && fit.normal.ks != null ? U.fmt(fit.normal.ks, 3) : '—']
    ].forEach(function (m) {
      h += '<div class="dist-metric"><span>' + esc(m[0]) + '</span><b>' + esc(m[1]) + '</b></div>';
    });
    h += '</div>';
    h += '<div class="dist-verdict"><b>' + esc(t('top.dist.verdict')) + '：' + esc(verdict) + '</b><span>' +
      esc(t('top.dist.verdictNote')) + '</span></div>';
    h += ecBox('histogram', hist, {
      xName: t('top.dist.xName') + '（' + unit + '）', yName: countName,
      barName: countName, normalName: t('top.dist.normal'), lognormalName: t('top.dist.lognormal'), unit: unit
    }, 460);
    const footKey = (evId === '333fm' && hist.openEnd) ? 'top.dist.foot.fmc'
      : (trimOn ? 'top.dist.foot.trim' : 'top.dist.foot.full');
    h += '<p class="tiny muted dist-foot">' + esc(t(footKey, {
      n: U.num(row.n), omitted: U.num(trim.omitted || 0), wr: hist.x0, date: d.generated || '—'
    })) + '</p>';
    if (evId === '333fm' && hist.openEnd) {
      h += '<p class="tiny muted dist-foot">' + esc(t('top.dist.fmc', { wr: hist.x0 })) + '</p>';
    }
    return h;
  }

  P.distAfter = function (state) {
    const root = document.getElementById('distPanel');
    if (!root) return;
    const req = ++distReq;
    root.innerHTML = '<div class="empty">' + esc(t('top.dist.loading')) + '</div>';
    distEnsure().then(function (d) {
      if (req !== distReq || !document.body.contains(root)) return;
      root.innerHTML = distContent(state, d);
      if (window.Charts && window.Charts.mount) window.Charts.mount(root);
    }).catch(function () {
      if (req !== distReq || !document.body.contains(root)) return;
      root.innerHTML = '<div class="empty">' + esc(t('top.dist.error')) + '</div>';
    });
  };

  function distTab(state) {
    const evId = state.distEvent || '333';
    const track = state.distTrack || 'pb';
    const trimOn = state.distTrim !== false;
    let h = '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.dist.d')) + '</p>';
    h += '<div class="card reveal dist-card"><div class="card-head"><h2>' + esc(t('top.dist')) + '</h2>' +
      '<span class="tiny muted">' + esc(t('top.dist.source')) + '</span></div>';
    h += '<div class="dist-controls"><label>' + esc(t('top.dist.event')) + '<select id="distEvent">';
    M.events.forEach(function (e) {
      h += '<option value="' + e.id + '"' + (evId === e.id ? ' selected' : '') + '>' + esc(evName(e)) + '</option>';
    });
    h += '</select></label><label>' + esc(t('top.dist.track')) + '<select id="distTrack">';
    DIST_TRACKS.forEach(function (x) {
      h += '<option value="' + x[0] + '"' + (track === x[0] ? ' selected' : '') + '>' + esc(t(x[1])) + '</option>';
    });
    h += '</select></label><label>' + esc(t('top.dist.trim')) + '<select id="distTrim">' +
      '<option value="1"' + (trimOn ? ' selected' : '') + '>' + esc(t('top.dist.trim.on')) + '</option>' +
      '<option value="0"' + (trimOn ? '' : ' selected') + '>' + esc(t('top.dist.trim.off')) + '</option>' +
      '</select></label></div><div id="distPanel"><div class="empty">' + esc(t('top.dist.loading')) + '</div></div></div>';
    return h;
  }

  /* 指标数值格式化：百分比型（如转化率）按 ×100 显示，其余走千分位 */
  function fmtBoardVal(d, v) { return d.pct ? U.fmt(v * 100, 1) + '%' : U.num(v); }

  /* ============================================================
     及格线统计（#/cutoff）— 2026-12-31 集成
     独立子页 cutoff/index.html（WCA 赛事门槛统计 2003–2027：19,083 场赛事 / 265,130 条轮次）
     以整视口 iframe 嵌入：保留原页面全部筛选（日期 / 项目 / 大洲 / 国家 / 及格线 / 时限 /
     赛制 / 轮次）、6 个视图（演进 / 总览 / 国家地区 / 项目对比 / 人数×门槛 / 口径）与 CSV 导出。
     主题经 postMessage 与主站同步（app.js applyTheme / mount）；子页自己管内部滚动。
     ============================================================ */
  P.cutoff = function () {
    const v = window.__BUILD || '';
    const base = 'cutoff/index.html';
    const src = base + '?embed=1' + (v ? '&v=' + encodeURIComponent(v) : '');
    let h = '<div class="cutoff-wrap" id="cutoffWrap">';
    h += '<iframe class="cutoff-frame" id="cutoffFrame" src="' + esc(src) + '" title="' +
      esc(t('cutoff.frameTitle')) + '" loading="eager"></iframe>';
    h += '<div class="cutoff-loading" aria-hidden="true">' + esc(t('cutoff.loading')) + '</div>';
    h += '<noscript><p class="sub"><a href="' + base + '">' + esc(t('cutoff.openNew')) + '</a></p></noscript>';
    h += '</div>';
    return h;
  };

  P.topics = function (state) {
    const tab = state.topicTab || 'rec';
    let h = '<div class="page-head reveal"><h1>' + esc(t('top.title')) + '</h1><p class="sub">' + esc(t('top.lead')) + '</p></div>';
    /* 2026-10-27：顶端五个分类标签改用与「图表可视化」页完全相同的 .seg 分段控件，
       不再用下划线 tab —— 用户要求「与其他两个板块风格一致」。 */
    h += '<div class="top-tabs reveal"><div class="seg" id="topicTabs">';
    TABS.forEach(function (x) {
      h += '<button data-topic="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + Ic.glyph(x[2]) + ' ' + esc(t(x[1])) + '</button>';
    });
    h += '</div></div>';

    if (tab === 'other') return h + otherTab(state);

    /* 榜单池 = 全局筛选（国家 / 大洲 / 性别 / 年份区间 / 项目多选）后的选手，
       否则顶部筛选条在趣味统计页会完全失效 */
    const pool = P.util.topicPool(state);

    /* ★ 2026-11-05（第十五轮）：项目筛选统一到**顶部筛选条**。
       以前这里另放一套「按项目筛选」按钮（两行、带文字、只能单选 state.topicEvent），
       与另外两页的「预设 chips + 纯图标多选」既不同构、也不同操作。
       现在正文不再重复渲染项目控件，直接读全局 state.group / state.evSel；
       候选池 topicPool 已经按它们过滤过。
       只有当范围恰好落在**单个项目**上，才把该项目 id 传给 M.board，
       启用「该项目上的真实指标」（evStatOf）；多项目 / 预设组时按全项目 stats 排名。 */
    const sel = state.evSel || [];
    let te = '';
    if (sel.length === 1) te = sel[0];
    else if (!sel.length && state.group && state.group !== 'all' && M.EV[state.group]) te = state.group;
    const evScoped = sel.length > 0 || (state.group && state.group !== 'all');
    const rt = state.recType || 'all';

    const defs = M.boards[tab] || [];
    /* 指标筛选：同一 tab 下只展示选中的一个排行，其余通过此处切换 */
    const tbKey = (state.topicBoard && defs.some(function (b) { return b.k === state.topicBoard; })) ? state.topicBoard : (defs[0] && defs[0].k);

    /* 统计指标切换条：与顶部筛选条同一套 .seg，收敛进工具栏 */
    if (defs.length > 1) {
      h += '<div class="rank-toolbar topic-toolbar reveal">';
      h += '<span class="tiny muted">' + esc(t('top.board')) + '</span>';
      h += '<div class="seg" id="topicBoardSeg" role="group" aria-label="' + esc(t('top.board')) + '">';
      defs.forEach(function (b) {
        h += '<button class="' + (b.k === tbKey ? 'on' : '') + '" data-topicboard="' + b.k + '">' + esc(t('stat.' + b.k)) + '</button>';
      });
      h += '</div><span class="spacer"></span></div>';
    }

    /* 口径说明 + 动态提示（项目筛选 / 成绩口径） */
    let note = esc(t('top.' + tab + '.d'));
    if (tab === 'part') note += ' <b>' + esc(t('stat.mbldNote')) + '</b>';
    if (evScoped) note += ' <b>' + esc(t('top.eventFiltered')) + '</b>';
    if (rt !== 'all') note += ' <b>' + esc(t('top.typeNote')) + '</b>';
    h += '<div class="note-box reveal">' + Ic.glyph('info') + '<div>' + note + '</div></div>';

    const d = defs.filter(function (b) { return b.k === tbKey; })[0];
    if (d) {
      /* rt 透传给 calc.board：选「单次 / 平均」时纪录类指标按该轨重算，
         与另外两页「切成绩口径 → 数值变」的操作语义一致（人数不变）。 */
      const list = M.board(tab, d.k, 12, te, pool, rt);
      if (list.length) {
        h += '<div class="card reveal board-card"><div class="card-head"><h2>' + esc(t('stat.' + d.k)) + '</h2>' +
          '<span class="tiny muted">' + (t.isEn() ? 'Top' : '前') + ' ' + list.length + '</span></div>';
        h += '<div class="grid grid-2" style="align-items:start">';
        h += '<div class="table-wrap" style="border:none"><table class="data mini"><thead><tr><th scope="col" class="tl">#</th><th scope="col" class="tl">' +
          esc(t('col.player')) + '</th><th scope="col" class="tl">' + esc(t('col.country')) + '</th><th scope="col">' + esc(t('stat.' + d.k)) + '</th></tr></thead><tbody>';
        list.forEach(function (row, i) {
          h += '<tr><td class="tl"><span class="rank-no ' + (i < 3 ? 'top' + (i + 1) : '') + '">' + (i + 1) + '</span></td>' +
            '<td class="tl"><div class="pname">' + playerLink(row.p) + '</div></td>' +
            '<td class="tl">' + flag(row.p.country) + '</td>' +
            '<td class="num"><b>' + fmtBoardVal(d, row.v) + '</b></td></tr>';
        });
        h += '</tbody></table></div>';
        /* 图表：柔和面板包裹，与左侧表格形成平衡 */
        h += '<div class="chart-side"><div class="chart-cap">' + (t.isEn() ? 'Top 8 · ' : '前 8 · ') + esc(t('stat.' + d.k)) + '</div>' +
          ecBox('groupBars', list.slice(0, 8).map(function (row) {
            return { label: row.p.name.split(' ')[0], value: d.pct ? round(row.v * 100, 1) : row.v };
          }), { rotate: 30 }, 240) + '</div>';
        h += '</div></div>';
      } else {
        h += '<div class="empty reveal">' + esc(t('ui.noresult')) + '</div>';
      }
    }

    if (tab === 'eff') h += sensitivity(state);
    return h;
  };

  /* 专题榜通用表格：行结构 {p, v, n?}，v 走 fmtVal，n 走 fmtExtra（可空） */
  function genericBoard(rows, title, fmtVal, fmtExtra) {
    if (!rows.length) return '<div class="empty reveal">' + esc(t('ui.noresult')) + '</div>';
    let h = '<div class="card reveal"><div class="card-head"><h2>' + esc(title) + '</h2>' +
      '<span class="tiny muted">' + (t.isEn() ? 'Top' : '前') + ' ' + rows.length + '</span></div>' +
      '<div class="table-wrap" style="border:none"><table class="data mini"><thead><tr><th scope="col" class="tl">#</th>' +
      '<th scope="col" class="tl">' + esc(t('col.player')) + '</th><th scope="col" class="tl">' + esc(t('col.country')) +
      '</th><th scope="col">' + esc(title) + '</th>' + (fmtExtra ? '<th scope="col" class="tl">' + esc(t('top.gap.note')) + '</th>' : '') +
      '</tr></thead><tbody>';
    rows.forEach(function (r, i) {
      h += '<tr><td class="tl"><span class="rank-no ' + (i < 3 ? 'top' + (i + 1) : '') + '">' + (i + 1) + '</span></td>' +
        '<td class="tl"><div class="pname">' + playerLink(r.p) + '</div></td>' +
        '<td class="tl">' + flag(r.p.country) + '</td>' +
        '<td class="num"><b>' + esc(fmtVal(r)) + '</b></td>' +
        (fmtExtra ? '<td class="tl tiny muted">' + esc(fmtExtra(r) || '') + '</td>' : '') + '</tr>';
    });
    return h + '</tbody></table></div></div>';
  }

  function otherTab(state) {
    const sub = state.otherTab || 'king';
    const pool = P.util.topicPool ? P.util.topicPool(state) : M.ranked;
    let h = '<div class="seg reveal" id="otherSeg" style="margin-bottom:14px">';
    [['king', 'top.king'], ['era', 'top.era'], ['nearwr', 'top.nearwr'], ['gap', 'top.gap'], ['cohort', 'top.cohort'], ['effscatter', 'top.effscatter'], ['nation', 'top.nation'], ['unknown', 'top.unknown'], ['counter', 'top.counter'], ['dist', 'top.dist']].forEach(function (x) {
      h += '<button data-other="' + x[0] + '" class="' + (sub === x[0] ? 'on' : '') + '">' + esc(t(x[1])) + '</button>';
    });
    h += '</div>';
    if (sub === 'dist') return h + distTab(state);
    if (sub === 'king') {
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.king.d')) + '</p>';
      h += '<div class="grid grid-3 king-grid">';
      M.events.filter(function (e) { return !e.retired; }).forEach(function (e) {
        /* 项目第一人 = 该项目五维分（sixEv[e][6]）最高者。
           旧代码取 pool.filter(...)[0]，pool 按总分排，Feliks 总分第一且参加所有项目，
           于是每个项目都显示他 —— 这是 bug。sixEv 未就绪时退回按该项目 WR 数排。 */
        const cands = pool.filter(function (p) { return (p.events || []).indexOf(e.id) >= 0; });
        const evScore = function (p) { const se = p.sixEv && p.sixEv[e.id]; return se ? (se[6] || 0) : 0; };
        const ready = cands.some(function (p) { return evScore(p) > 0; });
        cands.sort(function (a, b) {
          return ready ? (evScore(b) - evScore(a)) : ((b.wr || 0) - (a.wr || 0)) || scoreOf(b).overall - scoreOf(a).overall;
        });
        const best = cands[0] || pool[0] || M.ranked[0];
        h += '<div class="card reveal king-card">';
        /* 2026-12-13：删除选手头像，魔方图标与选手名字同一水平行；项目名移到页脚与系数并列。 */
        h += '<div class="king-body"><span class="king-ic">' + Ic.event(e.id, 'ev-ic') + '</span>' +
          '<span class="king-name">' + playerLink(best) + '</span>' +
          '<span class="king-meta">' + flag(best.country) + ' <span class="tiny muted">' + esc(countryName(best.country)) + '</span></span></div>';
        h += '<div class="king-foot"><span><span class="king-ev">' + esc(evName(e)) + '</span> · w<sub>e</sub> ' + U.fmt(e.w, 2) + '</span><span>' +
          (ready ? U.fmt(evScore(best), 1) : U.fmt(best.wr || 0, 0) + (t.isEn() ? ' WR' : ' WR')) + '</span></div>';
        h += '</div>';
      });
      h += '</div>';
    } else if (sub === 'era') {
      /* 时代校正榜：把每年的年度分按「当年全体活跃选手」做 z-score，再取生涯前 5 年均值。
         这样 2005 年 8000 分与 2024 年 8000 分不再直接可比 —— 各自对应当年的难度。 */
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.era.d')) + '</p>';
      const yr = {};
      pool.forEach(function (p) {
        const yy = p.yearly || {};
        Object.keys(yy).forEach(function (y) {
          const v = +yy[y] || 0;
          if (v > 0) (yr[y] = yr[y] || []).push(v);
        });
      });
      const statsY = {};
      Object.keys(yr).forEach(function (y) {
        const a = yr[y];
        if (a.length < 5) return;
        const mean = a.reduce(function (x, v) { return x + v; }, 0) / a.length;
        const sd = Math.sqrt(a.reduce(function (x, v) { return x + (v - mean) * (v - mean); }, 0) / a.length) || 1;
        statsY[y] = { mean: mean, sd: sd };
      });
      const rows = [];
      pool.forEach(function (p) {
        const zs = [];
        Object.keys(p.yearly || {}).forEach(function (y) {
          const st = statsY[y]; if (!st) return;
          zs.push(((+p.yearly[y]) - st.mean) / st.sd);
        });
        if (!zs.length) return;
        zs.sort(function (a, b) { return b - a; });
        const top = zs.slice(0, 5);
        rows.push({ p: p, v: top.reduce(function (a, b) { return a + b; }, 0) / top.length, n: zs.length });
      });
      rows.sort(function (a, b) { return b.v - a.v; });
      h += genericBoard(rows.slice(0, 40), t('top.era'), function (r) { return U.fmt(r.v, 2) + ' σ'; },
        function (r) { return r.n + (t.isEn() ? ' yrs' : ' 年'); });
    } else if (sub === 'nearwr') {
      /* 最接近 WR 却从未破纪录：用 M5 的当前水平绝对刻度（与筛选无关）做排序，wr=0 才是候选 */
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.nearwr.d')) + '</p>';
      const rows = pool.filter(function (p) { return !p.wr; }).map(function (p) {
        return { p: p, v: ((p.six && p.six.m5) || 0) / 100 };
      }).filter(function (r) { return r.v > 0; }).sort(function (a, b) { return b.v - a.v; });
      h += genericBoard(rows.slice(0, 40), t('top.nearwr'), function (r) { return U.fmt(r.v, 2) + '%'; });
    } else if (sub === 'gap') {
      /* 复出/空窗榜：从 yearly 的年份集合里找最长连续断档，要求断档后仍有活跃年份（真复出） */
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.gap.d')) + '</p>';
      const rows = [];
      pool.forEach(function (p) {
        const ys = Object.keys(p.yearly || {}).map(Number).sort(function (a, b) { return a - b; });
        let best = { n: 0, from: 0, to: 0 };
        for (let i = 1; i < ys.length; i++) {
          const cur = ys[i] - ys[i - 1] - 1;
          if (cur > best.n && i + 1 < ys.length) best = { n: cur, from: ys[i - 1], to: ys[i] };
        }
        if (best.n >= 2) rows.push({ p: p, v: best.n, n: best });
      });
      rows.sort(function (a, b) { return b.v - a.v || scoreOf(b.p).overall - scoreOf(a.p).overall; });
      h += genericBoard(rows.slice(0, 40), t('top.gap'), function (r) { return r.v + (t.isEn() ? ' yrs' : ' 年'); },
        function (r) { return r.n.from + '→' + r.n.to; });
    } else if (sub === 'cohort') {
      /* 同代对比：按首次参赛年份分 5 年一档，档内名次与总分同时给出 */
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.cohort.d')) + '</p>';
      const bk = state.cohort || 'all';
      const groups = {};
      pool.forEach(function (p) {
        const y = +p.start || 0;
        const key = y ? (Math.floor(y / 5) * 5) + '–' + (Math.floor(y / 5) * 5 + 4) : '—';
        (groups[key] = groups[key] || []).push(p);
      });
      h += '<div class="seg" id="cohortSeg" style="margin-bottom:14px">';
      [['all', 'f.all']].concat(Object.keys(groups).sort().map(function (k) { return [k, null]; })).forEach(function (x) {
        h += '<button data-cohort="' + esc(x[0]) + '" class="' + (bk === x[0] ? 'on' : '') + '">' + esc(x[1] ? t(x[1]) : x[0]) + '</button>';
      });
      h += '</div>';
      const list = (bk === 'all' ? pool : (groups[bk] || [])).slice().sort(function (a, b) { return scoreOf(b).overall - scoreOf(a).overall; });
      h += genericBoard(list.slice(0, 40).map(function (p, i) {
        return { p: p, v: scoreOf(p).overall, n: bk === 'all' ? '' : ('#' + (i + 1)) };
      }), t('top.cohort'), function (r) { return U.fmt(r.v, 2); }, function (r) { return r.n; });
    } else if (sub === 'effscatter') {
      /* 效率散点：x = 参赛比赛数，y = 总分。每个点一位选手，点名靠 tooltip。 */
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.effscatter.d')) + '</p>';
      /* 重要选手（当前池前 8 名 + 世界纪录数≥20 的老将）单独高亮：金色大点 + 名字标注。
         第 4 位 = 点大小权重（WR 数），第 5 位 = 是否标注名字（散点渲染器读取）。 */
      const pts = pool.slice(0, 400).map(function (p, i) {
        const star = i < 8 || (p.wr || 0) >= 20;
        return [p.comps || 0, Math.round(scoreOf(p).overall * 10) / 10, esc(p.name), p.wr || 0, star ? 1 : 0];
      });
      h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('top.effscatter')) + '</h2>' +
        '<span class="tiny muted">' + pts.length + '</span></div>' +
        ecBox('scatter', pts, { xName: t('col.comps'), yName: t('col.total'), starColor: '#e2a63b', nameLabels: true }, 460) + '</div>';
    } else if (sub === 'nation') {
      const metric = state.nationMetric || 'total';
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.nation.d')) + '</p>';
      h += '<div class="seg" id="nationSeg" style="margin-bottom:14px">';
      [['total', 'top.nation.total'], ['per', 'top.nation.per'], ['top', 'top.nation.top']].forEach(function (x) {
        h += '<button data-nation="' + x[0] + '" class="' + (metric === x[0] ? 'on' : '') + '">' + esc(t(x[1])) + '</button>';
      });
      h += '</div>';
      const key = metric === 'per' ? 'perCapita' : (metric === 'top' ? 'best' : 'total');
      const items = M.nations.slice().sort(function (a, b) { return b[key] - a[key]; }).slice(0, 14);
      h += '<div class="grid grid-2 nation-grid">';
      h += '<div class="card reveal nation-chart"><div class="card-head"><h2>' + esc(t('top.nation.' + metric)) + '</h2><span class="tiny muted">Top 14</span></div>' +
        ecBox('groupBars', items.map(function (n) {
          return { label: (countryName(n.iso) || n.iso), value: n[key], color: countryColor(n.iso) };
        }), { top: 14 }, 320) + '</div>';
      h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('top.nation.total')) + ' · ' + esc(t('col.player')) + '</h2></div>';
      h += '<div class="table-wrap" style="border:none"><table class="data mini"><thead><tr><th scope="col" class="tl">' + esc(t('f.region')) +
        '</th><th scope="col" class="tl">' + esc(t('f.continent')) + '</th><th scope="col">' + esc(t('top.nation.total')) + '</th><th scope="col">' +
        esc(t('top.nation.per')) + '</th><th scope="col">' + esc(t('top.nation.top')) + '</th><th scope="col" class="tl">' + esc(t('col.player')) + '</th></tr></thead><tbody>';
      M.nations.slice(0, 24).forEach(function (n) {
        h += '<tr><td class="tl">' + flag(n.iso) + ' ' + esc(countryName(n.iso) || n.name || n.iso) + '</td><td class="tl tiny muted">' + esc(contName(n.continent)) + '</td>' +
          '<td class="num">' + U.num(n.total) + '</td><td class="num">' + U.fmt(n.perCapita, 1) + '</td><td class="num">' + U.fmt(n.best, 2) + '</td>' +
          '<td class="tl tiny">' + esc(n.bestName) + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
      h += '</div>';
      h += '<p class="tiny muted" style="margin-top:12px">' + esc(t('top.nation.split')) + '</p>';
    } else if (sub === 'unknown') {
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.unknown.d')) + '</p>';
      const list = pool.filter(function (p) { return p.wr === 0; }).slice(0, 40);
      h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('top.unknown')) + '</h2><span class="tiny muted">Top ' + list.length + '</span></div>';
      h += '<div class="table-wrap" style="border:none"><table class="data mini"><thead><tr><th scope="col" class="tl">#</th><th scope="col" class="tl">' +
        esc(t('col.player')) + '</th><th scope="col">' + esc(t('col.total')) + '</th><th scope="col">' + esc(t('col.months')) + '</th><th scope="col">' +
        esc(t('col.m4')) + '</th><th scope="col">' + esc(t('stat.yearsTop10')) + '</th></tr></thead><tbody>';
      list.forEach(function (p, i) {
        h += '<tr><td class="tl"><span class="rank-no ' + (i < 3 ? 'top' + (i + 1) : '') + '">' + (i + 1) + '</span></td><td class="tl"><div class="pname">' + playerLink(p) + '</div></td>' +
          '<td class="num">' + U.fmt(scoreOf(p).overall, 2) + '</td><td class="num">' + p.months1 + '</td>' +
          '<td class="num">' + U.fmt((p.six && p.six.m4) || 0, 2) + '</td><td class="num">' + Math.round(p.months10 / 12) + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
    } else {
      const zero = state.counterZero || 'wr';
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.counter.d')) + '</p>';
      h += '<div class="row reveal" style="margin-bottom:14px"><span class="tiny muted">' + esc(t('top.counter.pick')) + '</span>';
      h += '<select id="counterSel">';
      [['wr', 'col.wr'], ['wc', 'col.wc'], ['months', 'col.months'], ['m1', 'col.m1'], ['m2', 'col.m2'], ['m6', 'col.m6']].forEach(function (x) {
        h += '<option value="' + x[0] + '"' + (zero === x[0] ? ' selected' : '') + '>' + esc(t(x[1])) + '</option>';
      });
      h += '</select></div>';
      const base = pool.slice(0, 20);
      const factor = function (p) {
        return zero === 'wr' ? (p.wr ? 0.6 : 1) : zero === 'wc' ? (p.wcGold ? 0.7 : 1) :
          zero === 'months' ? (p.months1 > 12 ? 0.65 : 1) : zero === 'm1' ? 0.7 : zero === 'm2' ? 0.75 : 0.8;
      };
      const after = base.slice().sort(function (a, b) { return scoreOf(b).overall * factor(b) - scoreOf(a).overall * factor(a); });
      h += '<div class="card reveal"><div class="card-head"><h2>' + esc(t('top.counter.result')) + '</h2></div>';
      h += '<div class="table-wrap" style="border:none"><table class="data mini"><thead><tr><th scope="col" class="tl">' + esc(t('col.player')) +
        '</th><th scope="col">' + esc(t('col.rank')) + '</th><th scope="col">' + esc(t('top.counter.result')) + '</th><th scope="col">' + esc(t('col.total')) + '</th></tr></thead><tbody>';
      after.forEach(function (p, i) {
        const before = base.indexOf(p) + 1;
        const dd = before - (i + 1);
        h += '<tr><td class="tl"><div class="pname">' + playerLink(p) + '</div></td><td class="num">' + before + '</td>' +
          '<td class="num" style="color:' + (dd > 0 ? 'var(--m4)' : (dd < 0 ? 'var(--m1)' : 'var(--text-3)')) + '">' +
          (dd > 0 ? '↑' : (dd < 0 ? '↓' : '·')) + ' ' + Math.abs(dd) + '</td>' +
          '<td class="num">' + U.fmt(scoreOf(p).overall * factor(p), 2) + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
    }
    return h;
  }

  /* 权重敏感性：扫描 M1（纪录持有）权重，其余四维按原比例等比缩放保持 Σ=1，
     直接用五维维度分本地重算总分（不再依赖旧 β 参数）。 */
  function sensitivity(state) {
    let h = '<div class="card reveal"><div class="card-head"><h2>' + esc(t('top.sens')) + '</h2>' + infoTip(t('top.sens.d')) + '</div>';
    /* 用「参数设置」页的当前权重做敏感性扫描（而不是写死的默认值） */
    const W = (P.util.sixW && P.util.sixW()) || (M.meta && M.meta.sixWeights) || { m1: 0.47, m2: 0.28, m3: 0.06, m4: 0.13, m5: 0.06, m6: 0 };
    const wsum = W.m1 + W.m2 + W.m3 + W.m4 + W.m5 + W.m6;
    for (const kk in W) W[kk] = W[kk] / (wsum || 1);
    const rest0 = 1 - W.m1;
    const pts = [];
    const pool = (P.util.topicPool ? P.util.topicPool(state) : M.ranked).slice(0, 60);
    function totalWith(p, w1) {
      const s = p.six || {};
      let v = w1 * (s.m1 || 0), rest = 0;
      ['m2', 'm3', 'm4', 'm5', 'm6'].forEach(function (k) { rest += (W[k] / (rest0 || 1)) * (s[k] || 0); });
      return v + rest * (1 - w1);
    }
    for (let i = 0; i <= 10; i++) {
      const w1 = 0.05 + i * 0.05;
      let best = null;
      pool.forEach(function (p) {
        const o = totalWith(p, w1);
        if (!best || o > best.o) best = { p: p, o: o };
      });
      if (!best) continue;
      pts.push([round(w1, 2), round(best.o, 1), esc(best.p.name)]);
    }
    if (!pts.length) return '';
    h += ecBox('scatter', pts, { xName: 'w(M1) ' + t('m1.name'), yName: t('col.total') }, 300);
    h += '<p class="tiny muted" style="margin-top:8px">' + esc(t('top.sens.d')) + '</p></div>';
    return h;
  }

  function round(x, n) { const p = Math.pow(10, n); return Math.round(x * p) / p; }

  /* ================= 评分原理说明 ================= */
  const MD = [
    {"id":"overview","h":["五维模型总览","Five-dimension model overview"],"g":null,"ex":"sum","summary":true,"simple":[["本模型用五个维度评价 WCA 选手的历史竞技成就：M1 纪录持有（持有时间 + 突破幅度）、M2 赛事成就（领奖台 + 大赛纪录）、M3 稳定性、M4 统治力、M5 当前水平；M6 待定（预留空槽），权重暂为 0。默认权重依次为 47%、28%、6%、13%、6%、0%。","The model scores WCA players along five dimensions: M1 record holding (holding time 0.84 plus breakthrough margin 0.16), M2 achievements (podiums 2/3 plus records set at majors 1/3), M3 stability, M4 dominance, M5 Kinch; M6 Reserved (an empty slot) with weight 0. Default weights are 47%, 28%, 6%, 13%, 6% and 0%."],["每个维度先在项目内部按该项目榜首归一、逐项目累加，得到维度原始分；再按权重线性合成总分。维度之间不做二次归一，所以各维量级不同，数值只在同一维度内可比。","Inside a dimension every event is normalised against that event’s leader and summed; the five dimension scores are then combined linearly by weight. There is no second-level normalisation between dimensions, so their scales differ and numbers are comparable only within one dimension."]],"f":["$$t=\\sum_{d=1}^{6}w_{d}\\,s_{d},\\qquad \\sum_{d=1}^{6}w_{d}=1$$"],"fn":[["\\(t\\)：综合总分，\\(w_d\\)：第 \\(d\\) 个维度的权重，\\(s_d\\)：第 \\(d\\) 个维度的原始累加分。","\\(t\\): composite total, \\(w_d\\): weight of dimension \\(d\\), \\(s_d\\): the dimension’s accumulated score."]],"detail":[{"h":["（1）五个维度的分工","(1) What each dimension covers"],"p":["M1 与 M2 回答「得到过什么」：纪录（守得久 / 推得远）与名次（站上台 / 在大赛破纪录）。M4 回答「领先多少、领先多久」。M5 是当前水平的绝对刻度。M3 是唯一不依赖荣誉的维度：它只看你自己的成绩稳不稳。M6 暂空。","M1 and M2 answer what a player has achieved: records (held long, pushed far) and placings (podiums, records at majors). M4 measures the margin and duration of leadership. M5 is an absolute gauge of current level. M3 is the only dimension that needs no honours — it only asks how steady the player’s own results are. M6 is empty for now."]},{"h":["（2）为什么是合并而不是继续加维","(2) Why merge instead of adding dimensions"],"p":["旧模型把「纪录持有」与「突破幅度」分列（42% / 8%）、把「领奖台」与「大赛表现」分列（20% / 10%）。实测后两类各自高度同源：破纪录幅度只有 281 人有分，大赛表现又几乎被领奖台覆盖，独轴只会制造大片零分。合并后按原比例折算（0.84 : 0.16 与 2/3 : 1/3），信息不丢，空轴减少。","The old model split record ownership from breakthrough margin (42% / 8%) and podiums from championship performance (20% / 10%). Both pairs proved near-duplicates: only 281 players ever scored on breakthrough margin, and championship performance was largely a shadow of podiums, so each axis on its own produced mass zeros. Merging keeps the original ratios (0.84 : 0.16 and 2/3 : 1/3) without losing information."]},{"h":["（3）归一基准与跨榜不可比","(3) Baselines and cross-board comparison"],"p":["五维都在当前筛选范围内按「该项目榜首」归一，所以总榜、单项目榜、女子榜、任意截止年份各有各的基准，数值不能跨榜比较，只比同一榜里的顺序。M5 是例外：它用 Kinch 绝对刻度，不随筛选范围变化。","All five dimensions normalise against the current event leader, so the overall board, an event board, the women’s board and any as-of cut each have their own baseline. Compare order inside one board, not raw numbers across boards. M5 is the exception: it uses the absolute Kinch scale."]},{"h":["（4）数据来源","(4) Data source"],"p":["性别、项目、成绩口径（单次 / 平均 / 合计）和截止年份都直接改各维的原始输入，而不是在总分上做截断。数据来自 WCA 官方导出的 2026-10-15 快照。","Gender, event, result track (single, average, combined) and the as-of year change the raw inputs of each dimension rather than truncating a finished total. The source is the official WCA export dated 2026-10-15."]}]},
    {"id":"m1","h":["M1 · 纪录持有（权重 47%）","M1 · Record holding (47%)"],"g":"m1","ex":1,"simple":[["评价选手在世界纪录、洲际纪录及国家纪录上的历史贡献。前半是持有时间：一段连续持有按「天数 × 纪录级别价 × 竞争密度 × 时代系数 × 项目系数」累加，同一段内反复刷新不重复计分。后半是突破幅度：每次刷新世界纪录所推进的相对成绩，按该项目历史典型幅度与五年纪元标准化后累加。两部分按 0.84 : 0.16 合成。","This dimension covers a player’s contribution to world, continental and national records. The first part is holding time: each continuous run adds days × tier price × field density × era factor × event coefficient, and repeated refreshes inside one run add nothing. The second part is breakthrough margin: how far each world record pushed the event, standardised by the event’s typical gain and its five-year era. The two parts combine at 0.84 : 0.16."],["前半衡量「守得久」，后半衡量「推得远」。它们原先是两个独立维度（42% 与 8%），因为同属纪录叙事、且后半覆盖极窄（仅 281 人有分），合并为一维后按原权重比例折算。","The first part rewards holding long, the second pushing far. They were two separate dimensions (42% and 8%); both belong to the record story and the second covered only 281 players, so they merge with the original ratio preserved."]],"f":["$$s_{1}=0.84\\,s_{\\mathrm{hold}}+0.16\\,s_{\\mathrm{break}}$$","$$s_{\\mathrm{hold}}=\\sum_{\\mathrm{run}}\\frac{\\min(T,\\,30\\,\\mathrm{yr})}{365}\\,V_L\\,\\rho_s\\,f_L\\,w_e,\\qquad V_L=\\begin{cases}1.0 & \\mathrm{WR}\\\\0.4 & \\mathrm{CR}\\\\0.15 & \\mathrm{NR}\\end{cases}$$","$$s_{\\mathrm{break}}=\\sum_i\\min\\left(\\frac{\\mathrm{rawNorm}_i}{\\mathrm{eraMedian}},\\,5\\right),\\qquad \\mathrm{rawNorm}_i=\\frac{\\min\\left(\\ln\\frac{v_{\\mathrm{prev}}}{v_{\\mathrm{next}}},\\,0.5\\right)}{\\mathrm{ref}_i}$$"],"fn":[["\\(T=\\tau_{\\mathrm{end}}-\\tau_{\\mathrm{start}}\\)：单次连续持有的天数，单段最多按 30 年计算。","\\(T=\\tau_{\\mathrm{end}}-\\tau_{\\mathrm{start}}\\): days in one holding run, capped at 30 years."],["\\(V_L\\)：纪录级别价，WR / CR / NR 分别为 1.0 / 0.4 / 0.15。","\\(V_L\\): tier price, 1.0 / 0.4 / 0.15 for WR / CR / NR."],["\\(\\rho_s\\)：该范围、该年份的竞争密度；\\(f_L\\)：纪录级别的时代折算系数；\\(w_e\\)：项目系数（\\(10/\\mathrm{rank}_e\\)）。","\\(\\rho_s\\): field density for that scope and year; \\(f_L\\): era factor for the tier; \\(w_e\\): event weight, \\(10/\\mathrm{rank}_e\\)."],["\\(\\tau_{\\mathrm{end}}\\)：纪录被其他选手**严格超越**的日期（被追平不结束）；未被超越时取快照截止日期。","\\(\\tau_{\\mathrm{end}}\\): the date someone posted a strictly better result (a tie does not end the run), or the snapshot date if it still stands."],["\\(v_{\\mathrm{prev}}\\)、\\(v_{\\mathrm{next}}\\)：刷新前后的成绩；\\(\\mathrm{ref}_i\\)：该项目此前刷新增益的滚动中位数；\\(\\mathrm{eraMedian}\\)：所在五年纪元的增益中位数。","\\(v_{\\mathrm{prev}}\\), \\(v_{\\mathrm{next}}\\): results before and after the break; \\(\\mathrm{ref}_i\\): rolling median of earlier gains in that event; \\(\\mathrm{eraMedian}\\): median gain of the five-year era."]],"detail":[{"h":["（1）合并比例从哪来","(1) Where the ratio comes from"],"p":["旧模型的五维权重是 42 : 20 : 10 : 14 : 6 : 8。把旧 M1（42）与旧 M6（8）并为一维后，两者合计 50，内部比例自然是 \\(42/50=0.84\\) 与 \\(8/50=0.16\\)。新维度权重 47% 是合并后重新分配的结果，不再与旧值逐位对应。","The old weights were 42 : 20 : 10 : 14 : 6 : 8. Merging old M1 (42) with old M6 (8) gives a subtotal of 50, hence \\(42/50=0.84\\) and \\(8/50=0.16\\) inside the dimension. The new outer weight of 47% is a fresh allocation and no longer maps one-to-one onto the old numbers."]},{"h":["（2）持有区间的划分","(2) Defining a holding run"],"p":["以项目、成绩轨道、纪录级别及所属地域共同确定一条独立纪录序列。按纪录产生时间排序，连续由同一选手持有的纪录归为一个区间：起点是该选手首次取得纪录的日期，终点是下一位选手首次**超越**该成绩的日期；尚未被超越则以数据快照日期为终点。","A ladder is defined by event, track, tier and territory. Sorted by date, consecutive submissions by one player form a run: it starts at that player’s first submission and ends when someone posts a strictly better result, or at the snapshot date if nobody has."]},{"h":["（3）追平即并列持有，段内刷新不重复计分","(3) Ties share the record; refreshes add nothing"],"p":["追平纪录同样视为取得纪录：被追平不截断原持有者的计时，并列双方各自计时，只有严格更优才结束区间。同一选手在连续持有期间多次刷新自身纪录属于同一区间，不额外增加时间分。纪录被打断后再次夺回，才建立新区间。","Tying a record also counts as taking it: a tie does not stop the previous holder’s clock — co-holders are timed in parallel and only a strictly better result ends the run. Multiple refreshes by the same holder belong to one run and add no time. Winning the record back after losing it starts a new run."]},{"h":["（4）级别价、竞争密度与时代折算","(4) Tier price, field density and era"],"p":["世界纪录按全球范围统计，洲际按所属洲，国家按所属国家。竞争密度按对应范围与年份分别计算，使新增数据不会改写既有年份的基准。时代折算采用对数函数 \\(f=\\frac{\\ln(1+N)}{\\ln(1+N_{\\mathrm{base}})}\\)，\\(N\\) 为该年活跃选手数。同一次提交只按取得的最高级别计分：同时刷新 WR / CR / NR 只算 WR。","World records count globally, continental by continent and national by country. Density is computed per scope and year so new data never rewrites old baselines. The era factor is \\(f=\\frac{\\ln(1+N)}{\\ln(1+N_{\\mathrm{base}})}\\), with \\(N\\) the active players that year. One submission scores only its highest tier: a result that is WR, CR and NR at once counts as WR."]},{"h":["（5）突破幅度的标准化与两级截顶","(5) Standardising the margin, two caps"],"p":["不同项目的提升空间差异极大，原始对数增益不能直接比较。先用该项目此前刷新增益的滚动中位数做基准，再用五年纪元的增益中位数平权。两级上限：原始对数增益截到 0.5，标准化后的单次突破截到 5，避免一次异常成绩主导维度。自我刷新同样计分，不按参赛人数折算。","Events differ hugely in headroom, so raw log gains are not comparable. Each gain is first divided by the rolling median of earlier gains in that event, then by the era median. Two caps apply: the raw log gain at 0.5 and the standardised single break at 5, so one anomaly cannot dominate. Self-refreshes count too, with no field-size discount."]},{"h":["（6）归属与停办项","(6) Attribution and retired events"],"p":["国家纪录归属于刷新时登记的代表国，而不是今天的国籍；换籍选手的旧纪录仍归原属国，国家榜按同一规则汇总，所以国家分与选手分严格一致。停办项目按 rank 190 档再乘 0.85 定价，魔板对 M1 的贡献因此只有 0.01 分 —— 项目死了就刷不动。","A national record belongs to the country registered at the time, not today’s nationality; country boards use the same rule so country totals match player totals exactly. Retired events are priced at rank band 190 with an extra 0.85 factor, so Magic contributes 0.01 points to M1 — a dead event cannot be farmed."]}]},
    {"id":"m2","h":["M2 · 赛事成就（权重 28%）","M2 · Achievements (28%)"],"g":"m2","ex":2,"simple":[["评价选手在正式锦标赛上的成就。前半是领奖台：世锦赛、洲锦赛、国锦赛决赛前三名，按「名次价 1 / 0.6 / 0.4 × 赛事级别价 × 竞争密度 × 时代系数 × 项目系数」累加。后半是大赛纪录：在这些赛场上创造的 WR / CR / NR，按纪录级别与赛事级别交叉赋分。两部分按 2/3 : 1/3 合成。","This dimension covers achievements at official championships. The first part is podiums: top three in world, continental and national championship finals, priced at 1 / 0.6 / 0.4 × competition tier × field density × era × event coefficient. The second part is records set on those stages, priced jointly by record tier and competition tier. The parts combine at 2/3 : 1/3."],["前半衡量「站上台」，后半衡量「在大赛破纪录」。旧模型分列 20% 与 10%，合并后为 28%，内部比例保持 2 : 1。","The first part rewards standing on the podium, the second breaking records there. The old model split them 20% and 10%; merged they carry 28% with the 2 : 1 ratio preserved."]],"f":["$$s_{2}=\\tfrac{2}{3}\\,s_{\\mathrm{podium}}+\\tfrac{1}{3}\\,s_{\\mathrm{major}}$$","$$s_{\\mathrm{podium}}=\\sum_i P(r_i)\\,T_L\\,\\rho_s\\,f(y)\\,w_e,\\qquad P(1):P(2):P(3)=1:0.6:0.4$$","$$s_{\\mathrm{major}}=\\sum_k W_{\\mathrm{REC}}(L_k)\\,W_{\\mathrm{TIER}}(T_k)\\,f(y,e)$$"],"fn":[["\\(r_i\\)：该场决赛官方名次，\\(P(r_i)\\)：名次折价后的分。","\\(r_i\\): official final placing; \\(P(r_i)\\): value after the placing discount."],["\\(T_L\\)：赛事级别价，WC / CC / NC 为 1.0 / 0.4 / 0.15，与 M1 的纪录级别表同一套价格。","\\(T_L\\): competition tier, 1.0 / 0.4 / 0.15 for WC / CC / NC — the same price table as M1 record tiers."],["\\(L_k\\)、\\(T_k\\)：第 \\(k\\) 条大赛纪录的纪录级别与赛事级别。","\\(L_k\\), \\(T_k\\): record tier and competition tier of the \\(k\\)-th major record."],["\\(W_{\\mathrm{REC}}\\)、\\(W_{\\mathrm{TIER}}\\)：分别为 1.0 / 0.4 / 0.15 与 1.0 / 0.6 / 0.4。","\\(W_{\\mathrm{REC}}\\) and \\(W_{\\mathrm{TIER}}\\): 1.0 / 0.4 / 0.15 and 1.0 / 0.6 / 0.4."],["\\(f(y)\\)、\\(f(y,e)\\)：年份与项目的时代折算系数。","\\(f(y)\\), \\(f(y,e)\\): era factors by year and event."]],"detail":[{"h":["（1）合并比例与信息量","(1) Ratio and information"],"p":["旧 M2（领奖台，20%）与旧 M3（大赛表现，10%）合计 30，内部即 \\(20/30=2/3\\) 与 \\(10/30=1/3\\)。合并的直接原因：旧 M3 的正分人群与领奖台高度重合，单列时大量选手为 0，却又占 10% 权重；合并后同样的信息用更少的轴承载。","Old M2 (podiums, 20%) plus old M3 (championship performance, 10%) make 30, so the split is \\(2/3\\) and \\(1/3\\). The reason is direct: old M3 scored almost the same population as podiums, so as a standalone axis it handed 10% weight to a largely empty column."]},{"h":["（2）名次认定与赛事范围","(2) Placings and scope"],"p":["只统计世锦赛、洲锦赛、国锦赛的官方决赛成绩；公开赛不计。前三名按 1.0 / 0.6 / 0.4 赋值，其余名次为 0。默认用官方最终名次，不按单次或平均重新排序；切换成绩轨道时只影响同一场决赛内部的名次重排。","Only official finals at world, continental and national championships count; opens do not. First, second and third earn 1.0 / 0.6 / 0.4, everything else is zero. The official final placing is the default; switching the result track only re-ranks inside one final."]},{"h":["（3）与 M1 共享价格表","(3) Prices shared with M1"],"p":["M2 直接复用 M1 的级别价、竞争密度、时代折算与项目系数，不另立一套：世界冠军与世界纪录属于同一类成就，站内给两个价格只会互相打架。M2 新增的定价只有名次折价 \\(P(r)\\)。","M2 reuses the M1 tier price, field density, era factor and event weights. A world title and a world record are the same class of achievement; two different prices would contradict each other. The only new price is the placing discount \\(P(r)\\)."]},{"h":["（4）大赛纪录的计分与去重","(4) Scoring and de-duplication of major records"],"p":["纪录级别与赛事级别各给一个系数，相乘得到单次纪录的基础分。同一场赛事、同一项目、同一纪录类型在多个轮次重复出现只计一次。若某范围、项目、轨道此前没有任何有效成绩，首次出现属于「项目开荒」而非突破，不计入。","Record tier and competition tier each carry a coefficient; their product is the base score. The same record type repeated across rounds of one competition and event counts once. If a scope, event and track had no earlier valid result, the first entry is a pioneer record rather than a breakthrough and scores nothing."]},{"h":["（5）跨地域赛事","(5) Multi-region competitions"],"p":["使用 XE、XA、XW、XO 等特殊属地代码、无法归属单一国家的赛事，不进入国家锦标赛统计，避免把区域赛选手记成某国冠军；这类成绩不会凭空消失，只是在 M2 不产生领奖台分。","Competitions carrying host codes such as XE, XA, XW or XO belong to no single country and stay out of national-championship counting, so a regional competitor is never booked as a national champion. Such results do not vanish — they simply earn no podium points in M2."]}]},
    {"id":"m3","h":["M3 · 稳定性（权重 6%）","M3 · Stability (6%)"],"g":"m3","ex":3,"simple":[["衡量同一选手相对自己近期正常水平的波动幅度。把每场末轮的官方平均取对数，减去本人前后共 5 场的中位基线得到偏离；除以该项目的典型波动得到无量纲 \\(z\\)；用 10% 截尾 RMS 汇总成个人波动 \\(\\sigma_z\\)，向总体中位收缩后映射成分数。","This dimension measures how much a player’s own results swing relative to their recent normal level. Each final-round official average is logged, the median of a five-competition window (two before, two after) is subtracted, and the deviation is divided by the event’s typical swing to give a unit-free \\(z\\). A 10% trimmed RMS aggregates it into a personal \\(\\sigma_z\\), which is shrunk toward the pool median and mapped to a score."],["它不看名次、不看对手、不看纪录，是唯一「不靠荣誉也能得分」的轴：站点池 99.2% 的选手有正分，用来压住尾部选手雷达图大片为零的问题。","It ignores placings, opponents and records — the only axis that scores without honours. 99.2% of the site pool receives a positive score, which is what fills the empty half of a tail-end player’s radar."]],"f":["$$e_i=\\ln t_i-\\ln b_i,\\qquad b_i=\\operatorname{median}\\left(t_{i-2},\\ldots,t_{i+2}\\right)$$","$$z_i=\\frac{e_i}{\\sigma^{*}_{e}},\\qquad \\sigma_z=\\operatorname{TrimRMS}_{10\\%}(z),\\qquad \\tilde{\\sigma}=\\sqrt{\\frac{n\\,\\sigma_z^{2}+\\lambda\\,\\sigma_0^{2}}{n+\\lambda}}$$","$$v=\\max\\left(0,\\,1-\\frac{\\tilde{\\sigma}}{\\sigma_{\\mathrm{ref}}}\\right),\\qquad s_{3}=1000\\sum_{e}\\kappa_{e}\\frac{v_{e}}{v^{*}_{e}}$$"],"fn":[["\\(t_i\\)：该场该项目的末轮官方平均（无平均用单次；平均为 DNF 记一次崩溃）；\\(b_i\\)：本人前后各 2 场共 5 场的中位值。","\\(t_i\\): the final-round official average (single if no average; a DNF average counts as one blow-up); \\(b_i\\): median of the five competitions centred on \\(i\\)."],["\\(e_i\\)：相对自身近期水平的对数偏离；\\(\\sigma^{*}_{e}\\)：该项目全体选手的典型波动（三阶 0.0575）。","\\(e_i\\): log deviation from the player’s own recent level; \\(\\sigma^{*}_{e}\\): typical swing in that event (0.0575 for 3×3×3)."],["\\(\\sigma_z\\)：10% 截尾 RMS（单项 \\(|z|\\le4\\)）；\\(n\\)：有效场次；\\(\\lambda=10\\)、\\(\\sigma_0=1.497\\)：收缩强度与总体中位。","\\(\\sigma_z\\): 10% trimmed RMS (each \\(|z|\\le4\\)); \\(n\\): valid competitions; \\(\\lambda=10\\), \\(\\sigma_0=1.497\\): shrinkage strength and pool median."],["\\(\\sigma_{\\mathrm{ref}}=2.326\\)：全站 90 分位波动，映射后为 0 分；\\(v\\)：稳定性得分，\\(v^{*}_{e}\\) 为该项目榜首。","\\(\\sigma_{\\mathrm{ref}}=2.326\\): the 90th-percentile swing site-wide, which maps to zero; \\(v\\): the stability score, \\(v^{*}_{e}\\) its event leader."],["计分门槛：至少 5 场有效末轮成绩；5–7 场主要靠收缩，不再单独设更高门槛。","Threshold: at least five valid final rounds; 5–7 rely on shrinkage rather than a higher cut-off."]],"detail":[{"h":["（1）为什么用局部中位基线，而不是线性趋势","(1) Why a local median, not a linear trend"],"p":["线性趋势在「先进步、后下滑」的职业曲线上会留下系统性弯曲，被误算成「不稳」。改用前后共 5 场的滚动中位数作「近期正常水平」，只要求局部可比，不假设整条生涯单调。实测 Feliks 三阶：不去趋势波动 11.2%，扣掉基线后只剩 6.2% —— 44% 的「波动」其实是他 2009 到 2026 从 13.74 s 到 6.5 s 的进步。","A linear trend leaves systematic curvature on a career that rises then fades, and that curvature is misread as instability. A five-competition rolling median only assumes local comparability. For Feliks on 3×3×3 the raw swing is 11.2% but only 6.2% after the baseline — 44% of the apparent volatility was simply his improvement from 13.74 s in 2009 to 6.5 s in 2026."]},{"h":["（2）为什么不用名次百分位","(2) Why not use placing percentiles"],"p":["名次百分位对冠军恒等于 1，顶尖选手整列都是满分、方差为 0，等于把「稳定性」退化成「统治力」。改用成绩本身的对数偏离，与名次和对手完全无关。","A placing percentile is identically 1 for the winner, so an elite player’s column is all 1s with zero variance and the dimension collapses back into dominance. Log deviation of the result itself is independent of placings and opponents."]},{"h":["（3）项目标准化","(3) Normalising by event"],"p":["不同项目的天然波动差得很远：盲拧一类的单场方差远大于三阶。先把每项偏离除以该项目全体选手的中位波动 \\(\\sigma^{*}_{e}\\)，\\(z\\) 才是跨项目可比的。","Natural swing differs widely: blindfold events are far noisier than 3×3×3. Dividing each deviation by the event’s median swing \\(\\sigma^{*}_{e}\\) makes \\(z\\) comparable across events."]},{"h":["（4）截尾 RMS 与收缩","(4) Trimmed RMS and shrinkage"],"p":["单场灾难（例如一次 4.91 s 与常态 6.5 s 的落差）不应定义一个人的稳定能力，因此每项 \\(z\\) 截到 \\(\\pm4\\)，再取 10% 截尾 RMS。样本少时向总体中位 \\(\\sigma_0\\) 收缩：\\(n\\) 大几乎不动，\\(n\\) 小则被拉回中位，避免「只参加过 5 场且恰好都很稳」被当成顶级稳定性。","One disaster (a 4.91 s against a 6.5 s normal) should not define a player, so each \\(z\\) is capped at \\(\\pm4\\) before a 10% trimmed RMS. Small samples shrink toward the pool median \\(\\sigma_0\\): large \\(n\\) barely moves, small \\(n\\) is pulled back so that five lucky steady competitions cannot masquerade as elite stability."]},{"h":["（5）映射与已知边界","(5) Mapping and known limits"],"p":["\\(v=1-\\tilde{\\sigma}/\\sigma_{\\mathrm{ref}}\\)，全站 90 分位波动记 0 分，榜首记 1000 分，中间线性。必须说清的边界：这一维的奇偶拆分信度只有 0.34（Spearman–Brown 校正 0.51），原因是单场成绩的日常波动本身含大量随机成分，用几十场估计「稳定能力」的天花板就在 0.5 附近。正因如此它只拿 6% 权重，作为辅助轴而不是主币。","\\(v=1-\\tilde{\\sigma}/\\sigma_{\\mathrm{ref}}\\) maps the 90th-percentile swing to zero and the leader to 1000, linearly between. A limit must be stated: split-half reliability is only 0.34 (0.51 after Spearman–Brown correction), because day-to-day variation in single results is itself largely random, so estimating a stable trait from a few dozen competitions tops out near 0.5. That is exactly why it carries 6% as a support axis rather than a main coin."]},{"h":["（6）与其它维度的关系","(6) Relation to other dimensions"],"p":["与 M1 / M2 / M4 / M5 的秩相关分别约 +0.08 / +0.18 / +0.09 / +0.28，是现有五维里独立性最好的一个：它奖励长期稳定参赛，而不是某一场的神迹，也不奖励多项目数量。","Rank correlations with M1 / M2 / M4 / M5 are about +0.08 / +0.18 / +0.09 / +0.28 — the most independent axis in the model. It rewards steady long-term competing, not a single miracle result, and not event breadth."]}]},
    {"id":"m4","h":["M4 · 统治力（权重 13%）","M4 · Dominance (13%)"],"g":"m4","ex":4,"simple":[["评价选手在各项目世界排名前十中的持续竞争能力，以进入世界前十的累计时间及对应名次作为核心指标，并结合年度活跃选手规模和项目系数进行加权。","This dimension evaluates sustained competition in the world top ten of each event, using cumulative time in the top ten and the rank held as core measures, weighted by annual field size and event coefficient."],["该维度同时考察排名高度与维持高水平的时间：领先得越多、越久，得分越高。它是「王者」专用轴，站点池里只有约 2.3% 的选手有分。","It considers both how high a player ranked and how long they sustained it. It is the specialist axis for champions: only about 2.3% of the site pool scores here."]],"f":["$$s_{4}=\\sum_e w_e\\sum_{\\mathrm{run}}\\frac{\\mathrm{days}}{365}\\,g(r)\\,f(y),\\qquad g(r)=r^{-1.0}$$","$$f(y)=\\frac{\\ln\\bigl(1+N(y)\\bigr)}{\\ln\\bigl(1+N_{\\mathrm{base}}\\bigr)}$$"],"fn":[["\\(e\\)：统计项目，\\(w_e\\) 为项目系数（\\(10/\\mathrm{rank}_e\\)）。","\\(e\\): the event, \\(w_e\\) its weight, \\(10/\\mathrm{rank}_e\\)."],["一段：世界前十里名次不变的一段时间，\\(\\mathrm{days}\\) 为其天数，\\(r\\) 为该段名次。","A run is a stretch with an unchanged top-ten rank; \\(\\mathrm{days}\\) is its length and \\(r\\) the rank."],["\\(g(r)=1/r\\)：世界第一的单位时间得分是世界第十的 10 倍。","\\(g(r)=1/r\\): one day at number one is worth ten days at number ten."],["\\(N(y)\\)：该年该项目的活跃选手数，\\(N_{\\mathrm{base}}\\) 为基准值。","\\(N(y)\\): active players in that event and year; \\(N_{\\mathrm{base}}\\) the reference."]],"detail":[{"h":["（1）历史排名数据的重建","(1) Rebuilding ranking history"],"p":["WCA 导出只有快照时的单次与平均排名，没有历史序列，所以按个人最好成绩的推进逐条重算当时的有效成绩排序，维护世界前十名单。名单一变就结束旧区间、开新区间，累计实际持有时间。","The export carries only a snapshot of single and average ranks, so the history is rebuilt from personal-best progression: each improvement re-orders the valid results at that moment and refreshes the top-ten list. Whenever the list changes, the old run ends and a new one starts."]},{"h":["（2）名次权重与时间累计","(2) Rank weighting and time"],"p":["用反比例 \\(g(r)=1/r\\)，比更陡的衰减温和：既承认世界第一的价值，也不让「短暂登顶」压过「长期前列」。同时保留 \\(d_{10}\\)（前十累计天数）与 \\(d_1\\)（世界第一累计天数）两个原始量，用于选手页展示。","The inverse curve \\(g(r)=1/r\\) is gentler than a steep decay: it credits the top spot without letting a brief reign outweigh long tenure near the front. Raw \\(d_{10}\\) and \\(d_1\\) are kept and shown on player pages."]},{"h":["（3）年度竞争规模与停办项","(3) Field size and retired events"],"p":["按项目年度活跃人数做时代折算：人越多、池子越深，同样的名次越值钱。某项目某年没有有效选手时该年不计分。停办项目的排名时间截止到停办日，避免因后续无竞争者而持续白拿排名分。","An era factor uses annual active players: deeper fields make the same rank worth more. A year with no valid competitors earns nothing, and retired events stop at their retirement date so nobody keeps collecting tenure against an empty field."]},{"h":["（4）与稳定性的分工","(4) Division of labour with stability"],"p":["M4 是「比别人强多少、强多久」，M3 是「相对自己稳不稳」。一个长期世界第二的选手可以在 M3 很高、M4 中等；一个短暂登顶但忽高忽低的选手反过来。两轴一起读，才分得清「统治」与「可靠」。","M4 asks how far ahead of others and for how long; M3 asks how steady a player is against their own level. A long-standing world number two can be high on M3 and moderate on M4; a brief champion with erratic results is the reverse."]}]},
    {"id":"m5","h":["M5 · 当前水平（权重 6%）","M5 · Kinch (6%)"],"g":"m5","ex":5,"link":["https://wca.cuber.pro/","Kinch 参考榜：wca.cuber.pro"],"simple":[["评价选手当前个人最好成绩与世界纪录之间的相对差距，以 17 个现役项目的世界纪录比值作为统一评价标准，并计算各项目得分的平均值。","This dimension evaluates the relative gap between a player’s current personal bests and the world records, using the ratio in each of the 17 active events on a common scale and averaging the event scores."],["该维度反映选手当前竞技水平与世界顶尖水平之间的接近程度，属于绝对刻度，不与本站榜首比较，也不涉及历史纪录持有或突破贡献。","It reflects how close current performance is to the world elite on an absolute scale, without reference to the site leader, historical holding or breakthroughs."]],"f":["$$K=\\frac{1}{17}\\sum_{e=1}^{17}k_e,\\qquad k_e=100\\times\\frac{WR_e}{PB_e},\\qquad s_5=10K$$"],"fn":[["\\(e\\)：17 个现役项目之一。","\\(e\\): one of the 17 active events."],["\\(WR_e\\)：项目 \\(e\\) 的世界纪录，\\(PB_e\\)：选手个人最好成绩。","\\(WR_e\\): world record of event \\(e\\), \\(PB_e\\): the player’s personal best."],["\\(k_e\\)：单项目纪录接近度得分，\\(K\\)：17 项的平均值。","\\(k_e\\): event score, \\(K\\): the mean over 17 events."],["\\(s_5\\)：M5 维度最终得分。","\\(s_5\\): final M5 score."]],"detail":[{"h":["（1）成绩轨道的选取","(1) Track selection"],"p":["不同项目按官方排名体系取轨：多盲、四盲和五盲采用单次；三盲和最少步在单次与平均中取较优；其余 12 项采用平均。切换轨道会重算，但分母始终是 17 个现役项目，未参加的项目记 0 —— 缺项不能靠平均分母缩小来占便宜。","Track choice follows each event’s official ranking: multiblind, 4BLD and 5BLD use single; 3BLD and FMC take the better of single and average; the other twelve use average. Switching tracks recomputes, but the denominator stays at 17 active events and missing events score zero, so a thin programme cannot gain by shrinking the denominator."]},{"h":["（2）绝对基准与得分含义","(2) Absolute baseline and meaning"],"p":["M5 以世界纪录为绝对参照，不按本站选手归一：达到世界纪录得 100，慢一倍得 50。因此它是唯一不随筛选范围变化的维度，可以直接与外部 Kinch 榜对照。","M5 uses world records as the absolute reference instead of the site leader: reaching the WR scores 100 and being twice as slow scores 50. It is the only dimension that does not move with the filter scope, which makes it directly comparable with external Kinch boards."]},{"h":["（3）得分转换","(3) Score conversion"],"p":["最终得分 \\(s_5=10K\\)，与站内 0—1000 的维度刻度一致；\\(K\\) 除以 10 就是 0—100 的 Kinch 值。本站使用 2026-10-15 的导出，比参考站新约 10 个月，期间 WR 与 PB 都在变，合计差 1 分左右属于正常。","The final score \\(s_5=10K\\) matches the site’s 0–1000 scale; dividing \\(K\\) by ten gives the 0–100 Kinch value. This site uses the 2026-10-15 export, about ten months newer than the reference, so a one-point difference is expected."]},{"h":["（4）权重与定位","(4) Weight and role"],"p":["M5 只反映当前水平，带明显的时间截面属性：它不奖励过去的持有时间、历史排名或突破幅度。因为与 M1 / M4 在评价对象上有明确区别，权重保持 6%，作为当前实力的补充刻度。","M5 is a cross-section of current level only: it rewards no holding time, ranking history or breakthrough margin. Clearly distinct from M1 and M4 in what it measures, it keeps a 6% weight as a supplementary gauge of present strength."]}]},
    {"id":"m6","h":["M6 · 待定（权重 0%）","M6 · Reserved (0%)"],"g":"m6","simple":[["该槽位当前为空：\\(s_6\\equiv0\\)、\\(w_6=0\\)，任何选手在此维度都是 0 分，对总分、名次、图表与导出表均无影响。保留它是为了让五维数据结构、权重面板与交付表在不改表结构的前提下接入未来的第六维。","This slot is currently empty: \\(s_6\\equiv0\\) and \\(w_6=0\\), so every player scores zero here and it changes no total, rank, chart or export. It is kept so that a future sixth dimension can be plugged into the existing data structures, weight panel and delivery tables without a schema change."],["不建议为了凑满六个轴而硬加维度：低相关如果只是来自小样本或噪声，加进去只会制造新的空雷达。","Filling the sixth axis for its own sake is not advisable: low correlation that comes from small samples or noise just creates a new empty radar."]],"f":["$$s_{6}\\equiv0,\\qquad w_{6}=0$$"],"fn":[["\\(s_6\\)：该维得分恒为 0；\\(w_6\\)：权重恒为 0，可在参数页调整，但非零之前不参与任何计算。","\\(s_6\\): identically zero; \\(w_6\\): weight zero, adjustable on the parameters page but inert until non-zero."]],"detail":[{"h":["（1）为什么保留空槽","(1) Why keep an empty slot"],"p":["五维的表结构、排名接口、导出文件与前端图表都按 6 个槽位写死。留一个权重 0 的空槽，比先删掉再改回要安全：数据结构不变、缓存版本不用反复失效、外部引用不会断。","The tables, ranking API, exports and charts are all built around six slots. Keeping one at weight zero is safer than deleting and restoring it later: no schema change, no repeated cache invalidation and no broken external references."]},{"h":["（2）已实测否决的候选方向","(2) Candidates already rejected by test"],"p":["强敌胜率 / 胜利质量：与领奖台维度相关 0.536，覆盖率 48%，奇偶信度 0.73。单次—平均双轨一致性：信度仅 0.227，测到的主要是噪声。关键轮次抗压、大场面超额发挥：覆盖率不足 10% 且系统性反向。项目广度、活跃年数、出场次数、领奖台率：分别与 M5 / M5 / M5 / M2 高度重复（最高 0.94）。","Strong-opponent win rate: 0.536 correlation with the podium dimension, 48% coverage, 0.73 split-half reliability. Single-vs-average consistency: reliability only 0.227, mostly noise. Pressure in later rounds and clutch over-performance: under 10% coverage and systematically reversed. Event breadth, active years, number of competitions and podium rate: 0.94 at worst, all duplicating M5 or M2."]},{"h":["（3）仍在验证与暂不可用的方向","(3) Still under test, and unavailable"],"p":["跨项迁移力（进入新项目后多快接近自己的原有水平）：概念最独立，但覆盖率可能只有 30%–50%，必须先过覆盖率这一关。技术效率（步数效率、解法接近最优的程度）：理论上最干净，但 WCA 官方导出没有逐次复原步数，当前覆盖率不足，只能等外部数据。","Cross-event transfer (how fast a player reaches their own level in a newly adopted event): conceptually the most independent, but coverage may be only 30–50% and must be verified first. Technical efficiency (moves per solve, closeness to optimal): the cleanest concept, yet the official export has no per-solve move counts, so it waits on external data."]},{"h":["（4）接入条件","(4) Adoption criteria"],"p":["任何候选维度要进入这个槽位，必须同时满足：五维池覆盖率 ≥ 65%；与合并后的领奖台维度相关 ≤ 0.50、与 M5 相关 ≤ 0.40；奇偶拆分信度 ≥ 0.70；零分比例 ≤ 20%。达不到就继续留空，不为凑数上线。","A candidate must clear all four at once: coverage ≥ 65% of the five-dimension pool; correlation ≤ 0.50 with the merged achievement dimension and ≤ 0.40 with M5; split-half reliability ≥ 0.70; no more than 20% zeros. Failing that, the slot stays empty rather than shipping noise."]}]},
    {
      id: 'weights', h: ['维度权重与合成', 'Dimension weights'], g: 'weights', ex: 'w',
      simple: ['权重按三条标准定：信息量、抗刷分、覆盖度。M1 纪录持有 47%（主币，含持有时间与突破幅度），M2 赛事成就 28%（领奖台与大赛纪录），M4 统治力 13%，M3 稳定性 6%，M5 当前水平 6%，M6 待定 0%。合计恒为 1，页面顶部可实时调整。',
        'Weights follow three criteria: information content, resistance to farming and coverage. M1 record ownership takes 47 percent (holding time plus breakthrough margin), M2 championship achievements 28 (podiums plus records at majors), M4 dominance 13, M3 stability 6, M5 Kinch 6 and M6 (reserved) zero. They always sum to one and can be changed at the top of this page.'],
      f: ['$$t=0.47\\,s_{M1}+0.28\\,s_{M2}+0.06\\,s_{M3}+0.13\\,s_{M4}+0.06\\,s_{M5}+0\\,s_{M6}$$'],
      fn: [
        ['符号：\\(s_{M1}\\ldots s_{M6}\\) 是五个有效维度分（M6 为预留空槽、恒为 0），前面的六个数是默认权重，合计为 1；改任一权重时其余四维按原比例缩放。',
          'Symbols: \\(s_{M1}\\ldots s_{M6}\\) are the five active dimension scores (M6 is a reserved empty slot, always zero) and the six coefficients are the default weights, summing to one. Editing one weight rescales the other four proportionally.']
      ],
      detail: [
        ['调一个权重时，其余四维按原比例缩放，合计始终是 100%。把 M1 调到 60% 不会把别的维度压成 0，只会等比压缩。页面顶部还有默认 / 偏纪录 / 偏领奖台 / 偏统治力 / 平均几套预设，可以直接比较同一批选手在不同取向下的名次。',
          'Editing one weight rescales the other four so the total stays at 100 percent. Raising M1 to 60 percent compresses the rest rather than zeroing them. The presets at the top of the page compare the same players under different priorities.'],
        ['稳定性只拿 6%，不是因为它不重要，而是它的奇偶拆分信度只有 0.34（Spearman–Brown 校正 0.51）：单场成绩的日常波动本身含大量随机成分，用几十场估计「稳定能力」的天花板就在 0.5 附近。信度决定权重上限，这条规则同样适用于任何新维度。',
          'Stability carries only 6 percent not because it is unimportant but because its split-half reliability is 0.34 (0.51 after Spearman-Brown): day-to-day variation in single results is largely random, so estimating a trait from a few dozen competitions tops out near 0.5. Reliability caps the weight, and the same rule applies to any future dimension.'],
        ['这张公式是全站唯一的总分口径，选手页、时间轴、竞速图和国家榜都用它重算，不存在另一套隐藏公式。任何权重变化都会立刻反映到所有榜单。',
          'This is the only total used anywhere. Player pages, the timeline, the race chart and the country board all recompute from it, with no hidden second formula, so a weight change shows up on every board at once.']
      ]
    },
    {
      id: 'uncertainty', h: ['不确定度与敏感性', 'Uncertainty'], g: null, ex: 'u',
      simple: ['模型里有几处主观取值。要问的是：换一套同样讲得通的参数，榜单会不会大变？做法是把参数在合理区间内扰动、反复重算，看名次抖不抖。',
        'Several parameters are subjective. The question is whether an equally defensible alternative would reshuffle the board. Parameters are perturbed inside reasonable ranges and the model is recomputed repeatedly to see how much ranks move.'],
      f: ['$$\\Pr(\\mathrm{rank}_{i}\\le 10)\\ \\text{由多次重抽样的经验分布给出}$$'],
      fn: [
        ['符号：\\(i\\) 是选手，\\(\\mathrm{rank}_i\\) 是他在某次重算里的名次；这个概率等于他在全部重算中进入前十的比例。',
          'Symbols: \\(i\\) is a player and \\(\\mathrm{rank}_i\\) is their rank in one rerun; the probability is the share of reruns in which they finish in the top ten.']
      ],
      detail: [
        ['第 1 名在绝大多数重算里不变，结论就硬；第 7、8 名在近半数重算里互换，这个名次差就不可信，只是参数选择的产物。相当于给榜单加一根误差棒。',
          'If the leader survives almost every rerun the conclusion is solid. If seventh and eighth swap in nearly half of them, that gap is an artefact of parameter choice. This works like an error bar on the board.'],
        ['页面上的「权重敏感性」图把 \\(w_{M1}\\) 从 0.05 扫到 0.55，其余四维等比缩放。曲线越平，说明榜首对「纪录该占多重」越不敏感。',
          'The weight-sensitivity chart sweeps \\(w_{M1}\\) from 0.05 to 0.55 while scaling the other five proportionally. The flatter the curve, the less the leader depends on how much records should weigh.']
      ]
    },
    {
      id: 'dataprep', h: ['数据口径与边界', 'Data conventions'], g: null, ex: 'd',
      simple: ['数据源是 WCA 官方数据库导出的 TSV 永久链接。锦标赛直接读官方 championships 表，不靠比赛名猜；旧规则多盲可以从数值编码自动识别；纪录历史没有现成表，只能从 results 逐条重建。',
        'The source is the official WCA export as permanent TSV links. Championships come from the official table instead of competition names, old-style multiblind is detected from its numeric encoding, and record history has to be rebuilt from the raw results.'],
      f: ['$$\\mathrm{old\\ MBLD}=1SSAATTTTT\\ (\\ge 10^{10}),\\qquad \\mathrm{new\\ MBLD}=0DDTTTTTMM\\ (<10^{10})$$'],
      fn: [
        ['符号：多盲的成绩编码是一个整数，旧规则以 \\(1\\) 开头且不小于 \\(10^{10}\\)，新规则以 \\(0\\) 开头且小于 \\(10^{10}\\)；\\(S\\) / \\(A\\) / \\(T\\) / \\(D\\) / \\(M\\) 分别代表还原数、尝试数、时间、差值与分钟段。',
          'Symbols: a multiblind result is stored as one integer. The old format starts with \\(1\\) and is at least \\(10^{10}\\); the new one starts with \\(0\\) and is below \\(10^{10}\\). \\(S\\) / \\(A\\) / \\(T\\) / \\(D\\) / \\(M\\) denote solved, attempted, time, difference and minutes.']
      ],
      detail: [
        ['数值约定：\\(-1\\) 是 DNF，\\(-2\\) 是 DNS，\\(0\\) 是无成绩；time 单位是厘秒，number 用于最少步，multi 用于多盲。所有维度比较前都先折成「越小越强」的同一方向。',
          'Conventions: \\(-1\\) is DNF, \\(-2\\) is DNS and \\(0\\) means no result. Time is in centiseconds, number is used for fewest moves and multi for multiblind. Every dimension is folded into a smaller-is-stronger direction before comparison.'],
        ['纪录历史按日期逐条滚动求最小值，重建 WR / CR / NR 时间线。国家和洲的归属按成绩发生当时确定，不按今天的现籍。这一条规则同时决定 M1 的归属、M2 里大赛纪录的判定范围和 M4 的排名重建。',
          'Record timelines are rebuilt by scanning results in date order for running minima at world, continental and national scope. Country and continent follow the time of the result rather than current nationality. This rule drives M1 attribution, the major-record scope inside M2 and the M4 rebuild alike.']
      ]
    }
  ];
  P.model = function (state) {
    const en = t.isEn();
    const secId = state.mdSection || (MD[0] && MD[0].id) || 'overview';
    /* 参数设置页的二级导航：本页（参数/原理）↔ 五维分数细则子页面。
       P.sixdimSubTabs 由 pages-sixdim.js 提供；冒烟环境未加载该文件时优雅降级为空。 */
    let h = P.sixdimSubTabs ? P.sixdimSubTabs('doc') : '';
    h += '<div class="page-head reveal"><h1>' + esc(t('md.title')) + '</h1><p class="sub">' + esc(t('md.sub')) + '</p></div>';

    /* 五维权重 / 五维名称：被下方的「五维占比自定义」与「预设」复用，必须在使用前定义。
       注意：原先附带的「总分口径（现行）」卡片已按需求删除，这里只保留两个常量声明。 */
    const SW = (P.util.sixW && P.util.sixW()) || (M.meta && M.meta.sixWeights) || { m1: 0.47, m2: 0.28, m3: 0.06, m4: 0.13, m5: 0.06, m6: 0 };
    const SN = (M.meta && M.meta.sixNames) || { m1: '纪录持有', m2: '赛事成就', m3: '稳定性', m4: '统治力', m5: '当前水平', m6: '待定' };

    /* ---- 五维占比自定义（2026-11-05 第十四轮重排） ----
       前几版依次是「六根竖柱拖动」→「六条横向滑杆 + 数字框」，
       用户反馈滑杆太占地方、也不好看。现在改成卡片式：
         · 顶部一条「堆叠总览条」，六段按各自权重占宽，占比一眼可读；
         · 下面 3×2 的卡片网格，每张卡是「色点 + 名称 + −/数字/+ + 细进度条」，
           高度只有原来一半，也没有滑杆那种「可拖区域」;
         · 改任一维时，其余四维按原比例缩放，五维合计恒为 100%；
           步进按钮一次 ±1%，数字框可直接输入（精确到 0.1%）。
       整页顺序：五维权重 → 模型说明（目录）→ 模块配色。 */
    const CW = (P.util.sixW ? P.util.sixW() : null) || SW;
    let wsum = 0;
    MOD.forEach(function (k) { wsum += (CW[k] || 0); });

    h += '<section class="card reveal pz-card pz-weights">' +
      '<div class="pz-head"><div class="pz-h-main">' +
      '<h2 class="pz-title">' + Ic.glyph('sliders') + ' ' + esc(t('md.weightsCustom')) + '</h2>' +
      '<p class="pz-desc">' + esc(t('pz.weightsSub')) + '</p></div>' +
      '<span class="tag acc pz-sum" id="wSum">' + esc(t('md.weightsSum', { s: U.fmt(wsum * 100, 1) })) + '</span></div>';

    /* 预设方案：chips（原先是 select，展开才能看到选项，且与页面其他控件风格不一致） */
    h += '<div class="pz-presets"><span class="pz-lab">' + esc(t('md.preset')) + '</span>';
    Object.keys(Pm.presets).forEach(function (k) {
      h += '<button type="button" class="pz-chip" data-preset="' + k + '">' + esc(Pm.presets[k][en ? 1 : 0]) + '</button>';
    });
    h += '</div>';

    /* 堆叠总览条：宽度直接按权重，颜色与各维主色一致 */
    h += '<div class="wstack" id="wStack" aria-hidden="true">';
    MOD.forEach(function (k) {
      const pct = (CW[k] || 0) * 100;
      if (pct <= 0) return;
      h += '<i data-wseg="' + k + '" style="width:' + U.fmt(pct, 2) + '%;background:' + MODC[k] + '"></i>';
    });
    h += '</div>';

    h += '<div class="wgrid" id="wGrid">';
    MOD.forEach(function (k) {
      const pct = (CW[k] || 0) * 100;
      /* 维度名走 i18n（中英各一套）：M.meta.sixNames 只有中文，英文界面会露出中文。
         t() 在缺键时返回键名本身，所以要比一次再决定是否退回中文名。 */
      const nmKey = 'm' + k.slice(1) + '.name';
      const nmT = t(nmKey);
      const nm = (nmT && nmT !== nmKey) ? nmT : (SN[k] || modName(k));
      /* 单行卡：左「色点 + 名称」、右「− 数字 +」，底部一条 3px 进度条（绝对定位，不占行高） */
      h += '<div class="wcard" data-wrow="' + k + '" style="--wc:' + MODC[k] + '">' +
        '<span class="wc-hd"><i class="wdot"></i><b>' + esc(nm) + '</b>' +
        '<span class="wc-badge">M' + k.slice(1) + '</span></span>' +
        '<span class="wc-ctl">' +
        '<button type="button" class="wc-btn" data-wstep="' + k + '" data-dir="-1" aria-label="' + esc(nm) + ' −1%">−</button>' +
        '<input type="number" class="wc-num" data-wdim="' + k + '" min="0" max="100" step="0.1" ' +
        'value="' + U.fmt(pct, 1) + '" aria-label="' + esc(nm) + ' ' + esc(t('player.weight')) + '">' +
        '<span class="wc-pct">%</span>' +
        '<button type="button" class="wc-btn" data-wstep="' + k + '" data-dir="1" aria-label="' + esc(nm) + ' +1%">+</button>' +
        '</span>' +
        '<span class="wc-bar"><i data-wbar="' + k + '" style="width:' + U.fmt(pct, 2) + '%"></i></span>' +
        '</div>';
    });
    h += '</div>';

    h += '<div class="pz-foot">' +
      '<button class="btn btn-ghost" id="wReset">' + esc(t('pz.wReset')) + '</button>' +
      '<button class="btn btn-ghost" id="wEven">' + esc(t('md.weightsEven')) + '</button>' +
      '<button class="btn btn-ghost" id="pReset">' + esc(t('pz.resetAll')) + '</button>' +
      '<span class="tiny muted pz-note">' + esc(t('md.weightsNote')) + '</span></div>' +
      '</section>';

    /* ---- 「外观与交互」板块已按用户 2026-11-05 要求整块删除 ----
       主题切换仍在顶栏 ☀/☾；界面密度 / 动效 / 每页行数不再暴露入口
       （Prefs 里的默认值 cozy / full / 20 继续生效，系统级 reduced-motion 依然尊重）。 */

    /* ---- 两栏：左目录 + 右详情（一次只展示一个章节） ---- */
    h += '<div class="md-layout">';
    h += '<aside class="md-side card reveal"><div class="md-side-title">' + esc(t('md.toc')) + '</div><nav class="md-nav">';
    MD.forEach(function (s) {
      const on = s.id === secId ? ' on' : '';
      h += '<button class="md-nav-a' + on + '" data-mdsec="' + s.id + '"><span class="md-dot"></span>' + esc(s.h[en ? 1 : 0].replace(/<[^>]+>/g, '')) + '</button>';
    });
    h += '</nav></aside>';

    h += '<div class="md-main">';
    const s = MD.filter(function (x) { return x.id === secId; })[0] || MD[0];
    h += mdSectionHtml(s, en, state);
    h += '</div></div>';

    /* ===== 颜色设置统一放在页面最下方 =====
       2026-11-04 晚：国家配色整块删除（用户要求），只保留五维模块配色，
       并改成「色块 + 名称 + 色值」的卡片式网格，比原来一排圆圈更容易认。 */
    const C = Pm.colors();
    h += '<section class="card reveal pz-card pz-colors" id="mdColors">' +
      '<div class="pz-head"><div class="pz-h-main">' +
      '<h2 class="pz-title">' + Ic.glyph('record') + ' ' + esc(t('md.colors')) + '</h2>' +
      '<p class="pz-desc">' + esc(t('md.colorsHint')) + '</p></div></div>' +
      '<div class="pz-swatches">';
    MOD.forEach(function (k) {
      h += '<div class="pz-sw"><button type="button" class="swatch" data-cmod="' + k + '" data-cmod-label="' + esc(modName(k)) +
        '" style="background:' + esc(C[k]) + '" aria-label="' + esc(modName(k)) + ' 配色"></button>' +
        '<div class="pz-sw-t"><b>' + esc(modName(k)) + '</b><small>' + esc(String(C[k]).toUpperCase()) + '</small></div></div>';
    });
    h += '</div><div class="pz-foot"><button class="btn btn-ghost" id="mColorReset">' + esc(t('md.resetDefault')) + '</button></div></section>';

    return h;
  };

  /* 单个章节的 HTML（含简单版 / 详细版切换 + 该章节专属参数） */
  /* 章节正文：先转义再处理行内标记。
     以前是直接 esc()，于是文案里的 **加粗** 会把星号原样显示出来；
     这里补一个最小化的行内语法：**粗体** → <b>，`代码` → <code>。 */
  function mdInline(s) {
    let x = esc(s);
    /* 正文里的公式统一用 \(...\) 书写；先还原定界符，交给 MathJax 排版。 */
    x = x.replace(/\\\((.+?)\\\)/g, function (_, m) { return '\\(' + m + '\\)'; });
    x = x.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    x = x.replace(/`([^`]+)`/g, '<code>$1</code>');
    return x;
  }
  /* 公式下方的一行符号说明；和正文用同一套行内 LaTeX 语法。 */
  function fmlNote(note, en, cls) {
    if (!note) return '';
    return '<div class="fml-note' + (cls ? ' ' + cls : '') + '">' + mdInline(note[en ? 1 : 0]) + '</div>';
  }
  /* ============ Feliks 算分实例（2026-11-30 第三版：逐维拆分 + 全项展开） ============
     需求演进：
       · 11-29 在总览下方集中展示 M1–M6 算例 → 11-30 用户要求「分散到各个维度里面，
         总览仅保留对五维各个分项分再加权计算的总分」；
       · 「其余 N 项」合并被否决 —— 17 现役 + 1 停办全部逐项展开写全；
       · 「维度权重与合成 / 不确定度与敏感性 / 数据口径与边界」三章也要有具体计算；
       · 每个系数与数字写清来源（rank → κ → v/v* → 贡献，逐列成表）。
     数据源：etl/score/sixdim_by_event.tsv.gz（2026-11-05 交付快照）。每行
       [项目id, 中文名, 英文名, rank, κ, v/v*, 贡献]（M5 为 [.., k_e, 贡献]），
     κ = 10/rank（停办项按 retiredRank=190 再 ×0.85）。
     冒烟脚本会从交付表重算求和并逐串比对 —— 手改这里的数字必然报错。 */
  const FX_TOT = {1: 2028.1217, 2: 2272.0714, 3: 3055.1092, 4: 2072.8286, 5: 524.7813, 6: 0};
  const FX_DIMS = {
    1: [
      ['333','3×3','3x3',10,1.000000,1.000000,1000.0000],

      ['222','2×2','2x2',20,0.500000,0.353034,176.5168],

      ['444','4×4','4x4',30,0.333333,0.720661,240.2202],

      ['555','5×5','5x5',40,0.250000,1.000000,250.0000],

      ['666','6×6','6x6',50,0.200000,0.674613,134.9225],

      ['777','7×7','7x7',60,0.166667,0.748294,124.7156],

      ['333bf','三盲','3BLD',70,0.142857,0.000174,0.0248],

      ['333fm','最少步','FMC',80,0.125000,0.004575,0.5719],

      ['333oh','3×3 单手','3x3 OH',90,0.111111,0.861204,95.6893],

      ['clock','魔表','Clock',110,0.090909,0.001236,0.1124],

      ['minx','五魔','Mega',120,0.083333,0.006985,0.5821],

      ['pyram','金字塔','Pyra',130,0.076923,0.002448,0.1883],

      ['skewb','斜转','Skewb',140,0.071429,0.000000,0.0000],

      ['sq1','SQ1','SQ1',150,0.066667,0.002736,0.1824],

      ['444bf','四盲','4BLD',160,0.062500,0.069606,4.3504],

      ['555bf','五盲','5BLD',170,0.058824,0.000000,0.0000],

      ['333mbf','多盲','MBLD',180,0.055556,0.000641,0.0356],

      ['magic','魔板','Magic',997,0.044737,0.000210,0.0094]
    ],
    2: [
      ['333','3×3','3x3',10,1.000000,0.946082,946.0816],

      ['222','2×2','2x2',20,0.500000,0.674828,337.4138],

      ['444','4×4','4x4',30,0.333333,0.679232,226.4108],

      ['555','5×5','5x5',40,0.250000,0.959241,239.8102],

      ['666','6×6','6x6',50,0.200000,0.749112,149.8224],

      ['777','7×7','7x7',60,0.166667,0.771290,128.5483],

      ['333bf','三盲','3BLD',70,0.142857,0.077441,11.0630],

      ['333fm','最少步','FMC',80,0.125000,0.287957,35.9946],

      ['333oh','3×3 单手','3x3 OH',90,0.111111,0.785853,87.3170],

      ['clock','魔表','Clock',110,0.090909,0.117930,10.7209],

      ['minx','五魔','Mega',120,0.083333,0.823876,68.6563],

      ['pyram','金字塔','Pyra',130,0.076923,0.144989,11.1530],

      ['skewb','斜转','Skewb',140,0.071429,0.006268,0.4477],

      ['sq1','SQ1','SQ1',150,0.066667,0.178938,11.9292],

      ['444bf','四盲','4BLD',160,0.062500,0.024770,1.5481],

      ['555bf','五盲','5BLD',170,0.058824,0.010516,0.6186],

      ['333mbf','多盲','MBLD',180,0.055556,0.068683,3.8157],

      ['magic','魔板','Magic',997,0.044737,0.016099,0.7202]
    ],
    3: [
      ['333','3×3','3x3',10,1.000000,0.888153,888.1532],

      ['222','2×2','2x2',20,0.500000,0.888153,444.0766],

      ['444','4×4','4x4',30,0.333333,0.888153,296.0511],

      ['555','5×5','5x5',40,0.250000,0.888153,222.0383],

      ['666','6×6','6x6',50,0.200000,0.888153,177.6306],

      ['777','7×7','7x7',60,0.166667,0.888153,148.0255],

      ['333bf','三盲','3BLD',70,0.142857,0.888153,126.8790],

      ['333fm','最少步','FMC',80,0.125000,0.888153,111.0191],

      ['333oh','3×3 单手','3x3 OH',90,0.111111,0.888153,98.6837],

      ['clock','魔表','Clock',110,0.090909,0.888153,80.7412],

      ['minx','五魔','Mega',120,0.083333,0.888154,74.0128],

      ['pyram','金字塔','Pyra',130,0.076923,0.888153,68.3195],

      ['skewb','斜转','Skewb',140,0.071429,0.888153,63.4395],

      ['sq1','SQ1','SQ1',150,0.066667,0.888153,59.2102],

      ['444bf','四盲','4BLD',160,0.062500,0.888154,55.5096],

      ['555bf','五盲','5BLD',170,0.058824,0.888153,52.2443],

      ['333mbf','多盲','MBLD',180,0.055556,0.888152,49.3418],

      ['magic','魔板','Magic',997,0.044737,0.888151,39.7332]
    ],
    4: [
      ['333','3×3','3x3',10,1.000000,1.000000,1000.0000],

      ['222','2×2','2x2',20,0.500000,0.360500,180.2498],

      ['444','4×4','4x4',30,0.333333,0.808559,269.5196],

      ['555','5×5','5x5',40,0.250000,1.000000,250.0000],

      ['666','6×6','6x6',50,0.200000,0.667276,133.4552],

      ['777','7×7','7x7',60,0.166667,0.654820,109.1367],

      ['333bf','三盲','3BLD',70,0.142857,0.000000,0.0000],

      ['333fm','最少步','FMC',80,0.125000,0.001843,0.2304],

      ['333oh','3×3 单手','3x3 OH',90,0.111111,0.960870,106.7633],

      ['clock','魔表','Clock',110,0.090909,0.000000,0.0000],

      ['minx','五魔','Mega',120,0.083333,0.226489,18.8741],

      ['pyram','金字塔','Pyra',130,0.076923,0.000000,0.0000],

      ['skewb','斜转','Skewb',140,0.071429,0.000874,0.0624],

      ['sq1','SQ1','SQ1',150,0.066667,0.000000,0.0000],

      ['444bf','四盲','4BLD',160,0.062500,0.072594,4.5371],

      ['555bf','五盲','5BLD',170,0.058824,0.000000,0.0000],

      ['333mbf','多盲','MBLD',180,0.055556,0.000000,0.0000],

      ['magic','魔板','Magic',997,0.044737,0.000000,0.0000]
    ],
    6: [
      ['333','3×3','3x3',10,1.000000,0.000000,0.0000],

      ['222','2×2','2x2',20,0.500000,0.000000,0.0000],

      ['444','4×4','4x4',30,0.333333,0.000000,0.0000],

      ['555','5×5','5x5',40,0.250000,0.000000,0.0000],

      ['666','6×6','6x6',50,0.200000,0.000000,0.0000],

      ['777','7×7','7x7',60,0.166667,0.000000,0.0000],

      ['333bf','三盲','3BLD',70,0.142857,0.000000,0.0000],

      ['333fm','最少步','FMC',80,0.125000,0.000000,0.0000],

      ['333oh','3×3 单手','3x3 OH',90,0.111111,0.000000,0.0000],

      ['clock','魔表','Clock',110,0.090909,0.000000,0.0000],

      ['minx','五魔','Mega',120,0.083333,0.000000,0.0000],

      ['pyram','金字塔','Pyra',130,0.076923,0.000000,0.0000],

      ['skewb','斜转','Skewb',140,0.071429,0.000000,0.0000],

      ['sq1','SQ1','SQ1',150,0.066667,0.000000,0.0000],

      ['444bf','四盲','4BLD',160,0.062500,0.000000,0.0000],

      ['555bf','五盲','5BLD',170,0.058824,0.000000,0.0000],

      ['333mbf','多盲','MBLD',180,0.055556,0.000000,0.0000],

      ['magic','魔板','Magic',997,0.044737,0.000000,0.0000]
    ],
    5: [
      ['333','3×3','3x3',10,63.4721,37.3365],
      ['222','2×2','2x2',20,59.3103,34.8884],
      ['444','4×4','4x4',30,86.0455,50.6150],
      ['555','5×5','5x5',40,82.7681,48.6871],
      ['666','6×6','6x6',50,83.5047,49.1204],
      ['777','7×7','7x7',60,84.5347,49.7263],
      ['333bf','三盲','3BLD',70,33.6340,19.7847],
      ['333fm','最少步','FMC',80,69.5207,40.8945],
      ['333oh','3×3 单手','3x3 OH',90,72.8125,42.8309],
      ['clock','魔表','Clock',110,18.1356,10.6680],
      ['minx','五魔','Mega',120,63.8472,37.5572],
      ['pyram','金字塔','Pyra',130,27.1429,15.9664],
      ['skewb','斜转','Skewb',140,26.9685,15.8638],
      ['sq1','SQ1','SQ1',150,36.8045,21.6497],
      ['444bf','四盲','4BLD',160,23.8568,14.0334],
      ['555bf','五盲','5BLD',170,16.5629,9.7429],
      ['333mbf','多盲','MBLD',180,43.2077,25.4163],
      ['magic','魔板','Magic',997,0.0000,0.0000]
    ]
  };
  /* M5 选轨（与 M5 章节「选轨与参考站一致」同源）：多盲/四盲/五盲只有单次榜 → 单次；
     三盲/最少步 → 单次与平均取优；其余 12 项 → 平均。 */
  const FX_TRACK = { '333bf': '取优', '333fm': '取优', '333mbf': '单次', '444bf': '单次', '555bf': '单次' };
  /* 预设权重下的 Feliks 总分（由交付表 s_d × 权重直接算出，冒烟脚本会复核）。 */
  const FX_PRESETS = [
    ['默认（定稿权重）', 'Default weights', '47 / 28 / 6 / 13 / 6 / 0', 2073.66],
    ['纪录持有优先', 'Record holding first', '60 / 24 / 4 / 8 / 4 / 0', 2071.19],
    ['赛事成就优先', 'Achievements first', '34 / 40 / 6 / 12 / 8 / 0', 2072.42],
    ['均衡型', 'Balanced', '24 / 24 / 10 / 22 / 20 / 0', 1898.54],
    ['统治力优先', 'Dominance first', '30 / 22 / 5 / 35 / 8 / 0', 2028.52]
  ];
  function fx2(v) { return U.fmt(Math.round(v * 100) / 100, 2); }
  function fxPct(r) {
    const p = r * 100;
    return U.fmt(p, p >= 10 ? 1 : (p >= 1 ? 2 : 3)) + '%';
  }
  /* 逐项显示值四舍五入后，「读者现场相加」可能与总分最多差 0.09；
     把残差全部吸收进贡献最大的那一项（百位数量级，肉眼不可见），
     保证屏幕上各项相加正好等于维度总分。 */
  function fxDisp(rows, kIdx, tot) {
    const d = rows.map(function (r) { return Math.round(r[kIdx] * 100) / 100; });
    let mi = 0;
    d.forEach(function (v, i) { if (d[mi] < v) mi = i; });
    let s = 0;
    d.forEach(function (v, i) { if (i !== mi) s += v; });
    d[mi] = Math.round((tot - s) * 100) / 100;
    return d;
  }
  /* 公式区（2026-11-30 第五轮重设）：只放与模型同构的核心定义式。
     此前把 18 项用 underbrace 全塞进公式，标签互相叠压、挤成三行，而且与下方
     表格的「贡献」列完全重复。逐项代入交给表格承担——每一行就是一条
     「1000 × κ × (v/v*) = 贡献」的代入式，既直观又不会挤。 */
  function fxDimEq(dn, en) {
    return '$$s_{' + dn + '}=1000\\sum_{e}\\kappa_{e}\\frac{v_{e}}{v_{e}^{*}},\\qquad ' +
      '\\kappa_{e}=\\frac{10}{\\mathrm{rank}_{e}},\\qquad v_{e}^{*}=\\text{' + (en ? 'field leader' : '该项目榜首') + '}$$';
  }
  /* 带数据条的分析表：贡献列内嵌横条（长度 = 该项 ÷ 全表最大项），
     榜首项高亮、停办项淡化；v/v* 单元格里画一条细进度线，
     这样「1000.00 vs 0.01」「100% vs 0.025%」一眼就能读出量级。 */
  function fxDimTable(dn, en) {
    const rows = FX_DIMS[dn], disp = fxDisp(rows, 6, FX_TOT[dn]);
    const maxC = Math.max.apply(null, rows.map(function (r) { return r[6]; }));
    const maxR = Math.max.apply(null, rows.map(function (r) { return r[5]; }));
    let h = '<div class="md-ex-tbwrap"><table class="md-ex-tb md-ex-tb-fx"><thead><tr>' +
      '<th scope="col">' + esc(en ? 'Event' : '项目') + '</th><th scope="col" class="num">' + esc(en ? 'rank' : 'rank') + '</th>' +
      '<th scope="col" class="num">\\(\\kappa=10/\\mathrm{rank}\\)</th><th scope="col" class="num">\\(v/v^{*}\\)</th>' +
      '<th scope="col" class="num">' + esc(en ? 'Contribution' : '贡献') + ' \\(1000\\kappa(v/v^{*})\\)</th></tr></thead><tbody>';
    rows.forEach(function (r, i) {
      const c = disp[i], cb = Math.max(0, Math.min(100, c / maxC * 100));
      const vb = Math.max(0, Math.min(100, r[5] / maxR * 100));
      const cls = (r[3] >= 990 ? 'fx-retired' : '') + (c >= maxC * 0.5 ? ' fx-peak' : '');
      h += '<tr' + (cls ? ' class="' + cls.trim() + '"' : '') + '><td class="fx-ev">' + esc(en ? r[2] : r[1]) + '</td>' +
        '<td class="num">' + r[3] + '</td><td class="num">' + U.fmt(r[4], 4) + '</td>' +
        '<td class="num fx-vr"><span class="fx-vbar" style="width:' + vb.toFixed(1) + '%"></span><span>' + fxPct(r[5]) + '</span></td>' +
        '<td class="num fx-cr"><span class="fx-cbar" style="width:' + cb.toFixed(1) + '%"></span><b>' + fx2(c) + '</b></td></tr>';
    });
    h += '</tbody><tfoot><tr><td colspan="4">' + esc(en ? 'M' + dn + ' total (18 events, all expanded)' : 'M' + dn + ' 合计（18 项逐项相加）') + '</td>' +
      '<td class="num"><b>' + fx2(FX_TOT[dn]) + '</b></td></tr></tfoot></table></div>';
    return h;
  }
  function fxM5Table(en) {
    const rows = FX_DIMS[5].filter(function (r) { return r[0] !== 'magic'; });
    const disp = fxDisp(rows, 4, FX_TOT[5] * 1.7);   /* Σk = 17K = 892.13，展示值平衡到最大项 */
    const maxC = Math.max.apply(null, rows.map(function (r) { return r[5]; }));
    let h = '<div class="md-ex-tbwrap"><table class="md-ex-tb md-ex-tb-m5"><thead><tr>' +
      '<th scope="col">' + esc(en ? 'Event' : '项目') + '</th><th scope="col">' + esc(en ? 'Track' : '选轨') + '</th>' +
      '<th scope="col" class="num">\\(k=100\\,WR/PB\\)</th><th scope="col" class="num">' + esc(en ? 'Contribution' : '贡献') + ' \\((10/17)k\\)</th></tr></thead><tbody>';
    rows.forEach(function (r, i) {
      const cb = Math.max(0, Math.min(100, r[5] / maxC * 100));
      const cls = r[5] >= maxC * 0.5 ? ' fx-peak' : '';
      h += '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td class="fx-ev">' + esc(en ? r[2] : r[1]) + '</td>' +
        '<td class="fx-track">' + esc(en ? (FX_TRACK[r[0]] === '单次' ? 'single' : (FX_TRACK[r[0]] === '取优' ? 'best of' : 'average')) : FX_TRACK[r[0]]) + '</td>' +
        '<td class="num">' + U.fmt(disp[i], 2) + '</td>' +
        '<td class="num fx-cr"><span class="fx-cbar" style="width:' + cb.toFixed(1) + '%"></span><b>' + fx2(r[5]) + '</b></td></tr>';
    });
    h += '</tbody><tfoot><tr><td colspan="2">' + esc(en ? 'Σk (17 active events)' : 'Σk（17 个现役项目）') + '</td>' +
      '<td class="num"><b>' + fx2(FX_TOT[5] * 1.7) + '</b></td><td class="num"><b>' + fx2(FX_TOT[5]) + '</b></td></tr></tfoot></table></div>';
    return h;
  }
  /* M1 专用：解释 v / v* 列（用户 2026-11-30 追问「四阶 74.2% 怎么来的」）。
     v 是选手在该项目的原始积分（M1 = 独占纪录的加权天数积分），
     v* 是同口径下该项目全场最高的原始积分（榜首）；v/v* 是「达到榜首的百分之几」。
     以 4×4 为例：Feliks 复合原始 5.8955、该项目榜首 2012PARK03 为 8.1805 → 72.07%，
     再乘 κ=10/30 与 1000 得贡献 240.22。数字来自 sixdim_by_event.tsv，冒烟脚本会重算核对。 */
  function fxVVStarNote(en) {
    return '<div class="md-ex-note">' +
      '<b>' + esc(en ? 'How to read' : '怎么读') + ' \\(v/v^{*}\\) ' + esc(en ? 'column' : '这一列') + '</b>' +
      '<p>' + mdInline(en
        ? '\\(v\\) is the composite raw score in that event (0.84 × weighted days held + 0.16 × record margin); \\(v^{*}\\) is the highest raw score of that event under the same scope (the field leader). So \\(v/v^{*}\\) is the share of the leader the player reached — not a win rate, and computed per event rather than across the dimension.'
        : '\\(v\\) 是选手在该项目上的复合原始分（持有时间 × 0.84 + 突破幅度 × 0.16）；\\(v^{*}\\) 是同口径下该项目的全场最高原始分（榜首）。所以 \\(v/v^{*}\\) 表示「达到榜首的百分之几」——**不是**胜率，也不是跨项目平均，而是逐项目算的。') + '</p>' +
      '<p>' + mdInline(en
        ? 'Take 4×4: Feliks composite raw = 5.8955, the event leader 2012PARK03 raw = 8.1805, so \\(v/v^{*}=5.8955/8.1805=72.07\\%\\). The contribution column then is \\(1000\\times(10/30)\\times0.7207=240.22\\). The 3×3 shows 100% because Feliks is the 3×3 leader.'
        : '以 4×4 为例：Feliks 该维复合原始分 5.8955，该项目榜首 2012PARK03 为 8.1805，故 \\(v/v^{*}=5.8955/8.1805=72.07\\%\\)；再乘 \\(\\kappa=10/30\\)、再乘 1000，就是表里的贡献 \\(240.22\\)。3×3 显示 100%，是因为 3×3 的榜首正是 Feliks 本人。') + '</p>' +
      '</div>';
  }
  /* 单维算例块（挂在 M1–M6 各章正文下方） */
  function feliksDim(en, dn) {
    const V = {
      1: en ? '\\(v\\) = 0.84 × weighted days held + 0.16 × world-record margin, per event'
            : '\\(v\\) = 本项目纪录原始分（持有时间 × 0.84 + 突破幅度 × 0.16）',
      2: en ? '\\(v\\) = 2/3 × final placing score + 1/3 × major-record bonus, per event'
            : '\\(v\\) = 本项目赛事成就原始分（领奖台 × 2/3 + 大赛纪录 × 1/3）',
      3: en ? '\\(v\\) = 1 − σ̃/σ_ref for this event (baseline-relative log deviation, trimmed RMS, shrunk)'
            : '\\(v\\) = 本项目稳定性原始分（1 − σ̃/σ_ref：对数偏离 → 截尾 RMS → 收缩）',
      4: en ? '\\(v\\) = time integrated inside the world top ten (rank weighted \\(r^{-1}\\), era factor)'
            : '\\(v\\) = 坐世界前十的时间积分（名次按 \\(r^{-1}\\) 加权 × 时代折算）'
    };
    let h = '<div class="md-ex">';
    h += '<div class="md-ex-head"><span class="md-ex-tag">' + esc(en ? 'Worked example' : '算分实例') + '</span>' +
      '<h3>' + esc(en ? 'Feliks Zemdegs · M' + dn + ' = ' + fx2(FX_TOT[dn]) : 'Feliks Zemdegs · M' + dn + ' = ' + fx2(FX_TOT[dn])) + '</h3></div>';
    if (dn !== 5) {
      h += '<p class="md-ex-lead">' + mdInline(en
        ? 'Scope: full field, combined track, as-of 2026, all genders. \\(\\kappa=10/\\mathrm{rank}\\) from the official WCA event order (retired Magic uses rank band 190 then \\(\\times0.85\\)); \\(v^{*}\\) is the field leader of this event under the same scope; contribution = \\(1000\\kappa(v/v^{*})\\). ' + V[dn]
        : '口径：全量 · 合计轨 · as-of 2026 · 不筛性别。\\(\\kappa=10/\\mathrm{rank}\\)，rank 取 WCA 官方项目序位（停办的魔板按 190 档再 \\(\\times0.85\\)）；\\(v^{*}\\) 是同口径下该项目的全场榜首值；贡献 = \\(1000\\kappa(v/v^{*})\\)。' + V[dn] + (dn === 1 || dn === 2 ? '。本维是两个组件按固定比例合成的复合量：先各自按本项目榜首归一，再加权相加，所以下表 \\(v/v^{*}\\) 是「本项目综合达到榜首的百分之几」' : '')) + '</p>';
      h += '<div class="md-ex-eq">' + fxDimEq(dn, en) + '</div>';
      h += fmlNote(['符号：\\(s_{' + dn + '}\\) 是本维总分，\\(e\\) 遍历项目，\\(\\kappa_e\\) 是项目系数，\\(v_e\\) 与 \\(v_e^{*}\\) 是选手在该项目的原始分与榜首分。',
        'Symbols: \\(s_{' + dn + '}\\) is the dimension total, \\(e\\) runs over events, \\(\\kappa_e\\) is the event coefficient and \\(v_e\\) / \\(v_e^{*}\\) are the player score and the event leader score.'], en, 'md-ex-fml-note');
      h += '<div class="md-ex-hint">' + (en
        ? 'Substitute event by event — each row below is \\(1000\\kappa(v/v^{*})\\), and all ' + FX_DIMS[dn].length + ' rows add up to '
        : '逐项代入 → 下表每一行就是 \\(1000\\kappa(v/v^{*})\\)，' + FX_DIMS[dn].length + ' 行相加正好等于 ') +
        '<b>' + fx2(FX_TOT[dn]) + '</b>' + (en ? '. Bars are scaled to the largest event.' : '。横条长度按该项占最大项的比例绘制。') + '</div>';
      h += fxDimTable(dn, en);
      if (dn === 1) h += fxVVStarNote(en);
    } else {
      const SUMK = fx2(FX_TOT[5] * 1.7);
      h += '<p class="md-ex-lead">' + esc(en
        ? 'M5 does not normalise against the field leader: it uses the absolute Kinch scale k = 100 × WR ÷ PB (track per the table below), averaged equally over the 17 active events and ×10. Retired Magic is excluded from the mean.'
        : 'M5 不按榜首归一，用 Kinch 绝对刻度：k = 100 × WR ÷ PB（选轨见下表），17 个现役项目等权平均后 ×10；魔板已停办，不计入均值。') + '</p>';
      h += '<div class="md-ex-eq">$$s_{5}=10K,\\qquad K=\\frac{1}{17}\\sum_{e=1}^{17}k_{e}=\\frac{' + SUMK + '}{17}=52.478,\\qquad s_{5}=10\\times52.478=524.78$$</div>';
      h += fmlNote(['符号：\\(K\\) 是 17 个现役项目 \\(k_e\\) 的平均值，\\(k_e=100\\,WR_e/PB_e\\)，\\(s_5\\) 是站内维度分。',
        'Symbols: \\(K\\) is the mean of the 17 active \\(k_e\\) values, \\(k_e=100\\,WR_e/PB_e\\) and \\(s_5\\) is the dimension score.'], en, 'md-ex-fml-note');
      h += '<div class="md-ex-eq">$$' + (en ? '\\text{one event: }' : '\\text{单项目：}') + 'k_{3\\times3}=100\\times\\frac{\\text{WR}}{\\text{PB}}=63.47\\;\\Longrightarrow\\;s_{5,e}=\\frac{10}{17}\\times63.47=37.34$$</div>';
      h += fmlNote(['符号：\\(k_{3\\times3}\\) 是三阶的 Kinch 值，\\(s_{5,e}\\) 是这一项对 \\(s_5\\) 的贡献（17 项等权，故系数为 \\(10/17\\)）。',
        'Symbols: \\(k_{3\\times3}\\) is the Kinch value for 3x3x3 and \\(s_{5,e}\\) is its contribution to \\(s_5\\) (17 equal events, hence \\(10/17\\)).'], en, 'md-ex-fml-note');
      h += '<div class="md-ex-hint">' + (en
        ? 'Substitute event by event — each row below is \\(k=100\\,WR/PB\\); the 17 active events average to '
        : '逐项代入 → 下表每行就是 \\(k=100\\,WR/PB\\)，17 个现役项目等权平均得 ') +
        '<b>K = 52.478</b>' + (en ? ', then ×10. Bars are scaled to the largest event.' : '，再 ×10 就是 s₅。横条长度按该项占最大项的比例绘制。') + '</div>';
      h += fxM5Table(en);
    }
    return h;
  }
  /* 总览：只保留「五维分项分 → 加权合成总分」 */
  function feliksSum(en) {
    const LEAD_EQ = '$$t=\\sum_{d=1}^{6}w_{d}\\,s_{d},\\qquad \\sum_{d=1}^{6}w_{d}=1,\\qquad w=(\\underbrace{0.47}_{M1},\\underbrace{0.28}_{M2},\\underbrace{0.06}_{M3},\\underbrace{0.13}_{M4},\\underbrace{0.06}_{M5},\\underbrace{0}_{M6})$$';
    const SUM_EQ = ['$$\\begin{aligned}' +
      't&=\\sum_{d=1}^{6}w_{d}s_{d}\\\\' +
      '&=0.47\\times2028.117+0.28\\times2272.071+0.06\\times3055.109\\\\' +
      '&\\quad+0.13\\times2072.829+0.06\\times524.781+0\\times0\\\\' +
      '&=953.217+636.180+183.307+269.468+31.487+0=\\mathbf{2073.66}' +
      '\\end{aligned}$$'];
    let h = '<div class="md-ex">';
    h += '<div class="md-ex-head"><span class="md-ex-tag">' + esc(en ? 'Worked example' : '算分实例') + '</span>' +
      '<h3>' + esc(en ? 'Feliks Zemdegs: composing 2073.66 from five dimension scores'
                        : 'Feliks Zemdegs：五维分项分 → 加权合成总分 2073.66') + '</h3></div>';
    h += '<p class="md-ex-lead">' + esc(en
      ? 'Scope: full field, all events, combined track, as-of 2026, default weights 47:28:6:13:6:0. The overview only composes: t is the weighted sum of the dimension scores, nothing else. How each s_d accumulates from per-event contributions is worked out dimension by dimension in the M1–M6 chapters below (all 17 active events plus retired Magic, fully expanded); the weight, sensitivity and data-scope calculations live in their own chapters.'
      : '口径：全量 · 全部项目 · 合计轨 · as-of 2026 · 默认权重 47:28:6:13:6:0。总览只做合成这一件事：\\(t\\) 是各维度分的加权和。每一维 \\(s_d\\) 内部怎么从逐项目贡献累加出来，在左侧目录 M1–M6 各章的「算分实例」里逐项展开（17 个现役项目 + 停办魔板全部写全）；权重、敏感性与口径本身的计算，分别在「维度权重与合成」「不确定度与敏感性」「数据口径与边界」三章。') + '</p>';
    h += '<div class="md-ex-eq md-ex-eq-lead">' + LEAD_EQ + '</div>';
      h += fmlNote(['符号：\\(d\\) 遍历 M1–M6，\\(w_d\\) 是权重，\\(s_d\\) 是维度分；前五个权重之和为 1，M6 权重为 0。',
        'Symbols: \\(d\\) runs over M1–M6, \\(w_d\\) is a weight and \\(s_d\\) a dimension score; the first five sum to one and M6 carries zero.'], en, 'md-ex-fml-note');
    SUM_EQ.forEach(function (e) { h += '<div class="md-ex-eq">' + e + '</div>'; });
      h += fmlNote(['符号：\\(s_{M1}\\ldots s_{M6}\\) 是 Feliks 的五个维度分，乘积项依次是它们乘对应权重；M6 恒为 0，对总分没有贡献。',
        'Symbols: \\(s_{M1}\\ldots s_{M6}\\) are Feliks dimension scores, each multiplied by its weight; M6 is identically zero and adds nothing.'], en, 'md-ex-fml-note');
    h += '<div class="md-ex-step">' + esc(en ? 'Four cross-checks' : '四点校验') + '</div>';
    h += '<ul class="md-ex-list">' + (en ? [
      'The per-dimension ceiling is 1000·Σκ = 3395.11, so 2073.66 uses 61.1% of a fully-maxed profile.',
      'M5 is absolute: s5 = 10K with K = (1/17)Σk, so 524.78 corresponds to K = 52.478%, which is 52.48 on the Kinch board (divide by ten).',
      'Adding the six raw scores (2028.12 + 2272.07 + 3055.11 + 2072.83 + 524.78 + 0 = 9952.91) means nothing — t is the weighted sum, not the plain sum.',
      'Weights only recombine: raising M1 to 60% rescales the rest proportionally and changes t, but leaves every s_d untouched.'
    ] : [
      '单维刻度上限 = 1000·Σκ = 3395.11，2073.66 相当于把五维潜力用满了 61.1%。',
      'M5 是绝对刻度：\\(s_5=10K\\)，\\(K=(1/17)\\sum k\\)，524.78 对应 \\(K=52.478\\%\\)，除以 10 就是 Kinch 榜上的 52.48。',
      '五个维度分**直接相加**（2028.12 + 2272.07 + 3055.11 + 2072.83 + 524.78 + 0 = 9952.91）没有意义——\\(t\\) 是加权和，不是求和。',
      '权重只重排合成：把 M1 调到 60%，其余各维等比缩放，\\(t\\) 会变、各维 \\(s_d\\) 不变。'
    ]).map(function (x) { return '<li>' + mdInline(x) + '</li>'; }).join('') + '</ul>';
    h += '</div>';
    return h;
  }
  /* 「维度权重与合成」章：同一套 s_d、六套权重 */
  function feliksWeights(en) {
    let h = '<div class="md-ex">';
    h += '<div class="md-ex-head"><span class="md-ex-tag">' + esc(en ? 'Worked example' : '算分实例') + '</span>' +
      '<h3>' + esc(en ? 'Feliks Zemdegs under six weight presets' : 'Feliks Zemdegs：同一套五维分、六套权重') + '</h3></div>';
    h += '<p class="md-ex-lead">' + esc(en
      ? 'The five dimension scores are fixed (2028.12 / 2272.07 / 3055.11 / 2072.83 / 524.78 / 0); only the weights move. When one weight is edited the other five rescale proportionally so \(\sum w=1\) — no \(s_d\) is ever recomputed.'
      : '五个维度分固定不动（2028.12 / 2272.07 / 3055.11 / 2072.83 / 524.78 / 0），动的只有权重。改任一维时其余四维按原比例缩放、\(\sum w=1\) —— 任何 \(s_d\) 都不会被重算。') + '</p>';
    h += '<div class="md-ex-tbwrap"><table class="md-ex-tb"><thead><tr>' +
      '<th scope="col">' + esc(en ? 'Preset' : '预设') + '</th><th scope="col">' + esc(en ? 'w (M1/M2/M3/M4/M5/M6, %)' : 'w（M1/M2/M3/M4/M5/M6，%）') + '</th><th scope="col">t</th></tr></thead><tbody>';
    FX_PRESETS.forEach(function (p) {
      h += '<tr><td>' + esc(en ? p[1] : p[0]) + '</td><td class="num">' + p[2] + '</td><td class="num"><b>' + U.fmt(p[3], 2) + '</b></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<ul class="md-ex-list">' + (en ? [
      'Spread across all five presets: 2073.66 − 1898.54 = 175.12 points, about 8.4% of t. Weights change the emphasis, not the facts.',
      'The default preset scores highest for this player, but every preset re-ranks the whole board — compare the same players under different presets from the chips at the top of this page.'
    ] : [
      '五套取向的极差 = 2073.66 − 1898.54 = 175.12 分，约为 t 的 8.4% —— 权重改变的是「取向」，不是事实。',
      '默认权重对这个选手最高，但每套预设都会重排整个榜单：用页面顶部的预设 chips 可以直接对比同一批选手在不同取向下的名次变化。'
    ]).map(function (x) { return '<li>' + mdInline(x) + '</li>'; }).join('') + '</ul>';
    h += '</div>';
    return h;
  }
  /* 「不确定度与敏感性」章：M1 权重扫描的具体数值 */
  function feliksUncertainty(en) {
    let h = '<div class="md-ex">';
    h += '<div class="md-ex-head"><span class="md-ex-tag">' + esc(en ? 'Worked example' : '算分实例') + '</span>' +
      '<h3>' + esc(en ? 'Sweeping the M1 weight: how much can t move?' : 'M1 权重扫描：Feliks 的总分最多动多少？') + '</h3></div>';
    h += '<p class="md-ex-lead">' + esc(en
      ? 'The weight-sensitivity chart sweeps w(M1) from 0.05 to 0.55 while the other five weights rescale proportionally (\(\sum w=1\)). For Feliks the sweep evaluates exactly to:'
      : '「权重敏感性」图把 M1 权重从 0.05 扫到 0.55，其余四维等比缩放（\(\sum w=1\)）。对 Feliks，这条扫描线上的三个端点与中点是：') + '</p>';
    h += '<div class="md-ex-eq">$$t(w_{1})=w_{1}\\,s_{M1}+(1-w_{1})\\cdot\\frac{\\sum_{d\\ne1}w_{d}\\,s_{d}}{1-w_{M1}},\\qquad \\sum_{d\\ne1}w_{d}\\,s_{d}=1120.44$$</div>';
    h += fmlNote(['符号：\\(w_1\\) 是 M1 权重，\\(s_{M1}\\) 是 M1 分，分式是其余四维按原权重合成的基准分（1120.44；M6 权重为 0 不参与）。',
      'Symbols: \\(w_1\\) is the M1 weight, \\(s_{M1}\\) its score and the fraction is the weight-summed score of the other four (1120.44; M6 is zero and drops out).'], en, 'md-ex-fml-note');
    h += '<div class="md-ex-eq">$$w_{1}=0.05\\Rightarrow2109.74,\\qquad w_{1}=0.47\\Rightarrow2073.66,\\qquad w_{1}=0.55\\Rightarrow2066.79$$</div>';
    h += fmlNote(['符号：三个 \\(w_1\\) 取值分别是扫描左端、默认值和右端，箭头后是对应的总分 \\(t\\)。',
      'Symbols: the three \\(w_1\\) values are the low end, default and high end of the sweep; each arrow points to the resulting total \\(t\\).'], en, 'md-ex-fml-note');
    h += '<ul class="md-ex-list">' + (en ? [
      'Total swing across the whole sweep: 2109.74 − 2066.79 = **42.96 points ≈ 2.1% of t** — the curve is nearly flat.',
      'The runner-up (Max Park, 1393.70) trails by 679.96 points, far wider than the 43-point swing, so the leader is insensitive to this subjective parameter. That is exactly what the weight-sensitivity chart is for: a ranking gap narrower than the sweep band would be an artefact, not a fact.'
    ] : [
      '整条扫描线的波幅 = 2109.74 − 2066.79 = **42.96 分，约为 t 的 2.1%** —— 曲线近乎水平。',
      '第 2 名（Max Park，1393.70）落后 679.96 分，远大于 43 分的波幅：榜首对「纪录到底该占多重」这个主观参数不敏感。这正是权重敏感性图的用途 —— 名次差若窄于扫描波幅，那只是参数选择的产物，不是事实。'
    ]).map(function (x) { return '<li>' + mdInline(x) + '</li>'; }).join('') + '</ul>';
    h += '</div>';
    return h;
  }
  /* 「数据口径与边界」章：口径如何进算例 */
  function feliksDataprep(en) {
    let h = '<div class="md-ex">';
    h += '<div class="md-ex-head"><span class="md-ex-tag">' + esc(en ? 'Worked example' : '算分实例') + '</span>' +
      '<h3>' + esc(en ? 'Which scope decisions Feliks\u2019 numbers encode' : 'Feliks 的数字里编码了哪些口径决定') + '</h3></div>';
    h += '<ul class="md-ex-list">' + (en ? [
      'Snapshot: official WCA export 2026-10-15, delivery tables rebuilt 2026-11-05. Example scope: full field, combined track, as-of 2026, all genders — every figure in the M1–M6 examples is read under exactly this scope.',
      'M5 track choice changes the input of \(k=100\,WR/PB\): multiblind / 4BLD / 5BLD only have single boards (k = 43.21 / 23.86 / 16.56), 3BLD and FMC take the better of single and average (33.63 / 69.52), the other twelve use average (3x3: 100×3.681÷5.80 = 63.47).',
      'Retired events are priced out structurally: \(\kappa=(10/190)\times0.85=0.0447\), so Magic contributes \(0.84\times1000\times0.0447\times0.000253=\mathbf{0.01}\) points to \(M_1\) — a dead event can never be farmed.'
    ] : [
      '快照：WCA 官方导出 2026-10-15，交付表 2026-11-05 重建。算例口径 = 全量 · 合计轨 · as-of 2026 · 不筛性别 —— M1–M6 各章实例里的每个数字都严格按这个口径读取。',
      'M5 的选轨决定 \(k=100\,WR/PB\) 的输入：多盲 / 四盲 / 五盲只有单次榜（k = 43.21 / 23.86 / 16.56），三盲与最少步取单次/平均较优（33.63 / 69.52），其余 12 项用平均（3×3：100×3.681÷5.80 = 63.47）。',
      '停办项在结构上被定价封死：\(\kappa=(10/190)\times0.85=0.0447\)，魔板对 \(M_1\) 的贡献 \(=0.84\times1000\times0.0447\times0.000253=\mathbf{0.01}\) 分 —— 项目死了就刷不动。'
    ]).map(function (x) { return '<li>' + mdInline(x) + '</li>'; }).join('') + '</ul>';
    h += '<div class="md-ex-eq">$$\\kappa_{\\text{停办}}=\\frac{10}{190}\\times0.85=0.0447,\\qquad \\text{魔板}M_{1}=0.84\\times1000\\times0.0447\\times0.000253=0.01$$</div>';
    h += fmlNote(['符号：停办项目系数按 190 档再乘 0.85，\\(M_1\\) 是魔板对纪录持有维的贡献。',
      'Symbols: the retired-event coefficient uses rank band 190 then x0.85; \\(M_1\\) is Magics contribution to record ownership.'], en, 'md-ex-fml-note');
    h += '</div>';
    return h;
  }
  function feliksExample(en, kind) {
    if (kind === 'sum') return feliksSum(en);
    if (kind === 'w') return feliksWeights(en);
    if (kind === 'u') return feliksUncertainty(en);
    if (kind === 'd') return feliksDataprep(en);
    return feliksDim(en, kind);
  }

  /* 2026-12-13：按用户提供的学术范本重排维度说明 —— 每章三段：
     1 简要原理 / 2 计算公式 / 3 详细介绍（带编号小标题）。
     新章节（overview + M1–M6）用新数据形态（simple 多段、fn 为“其中”列表、detail 为 {h,p}）；
     辅助三章（weights / uncertainty / dataprep）沿用旧形态，这里做兼容分支。 */
  function isNewStyle(s) { return Array.isArray(s.simple) && Array.isArray(s.simple[0]); }

  /* 范本末尾的综合评价总表：五维一句话概括 + 权重 */
  const SUM_ROWS = [
    ['M1', '纪录持有：持有时间（0.84）与突破幅度（0.16）', 'Record holding: holding time (0.84) and breakthrough margin (0.16)', '47%'],
    ['M2', '赛事成就：领奖台（2/3）与大赛纪录（1/3）', 'Achievements: podiums (2/3) and records at majors (1/3)', '28%'],
    ['M3', '稳定性：末轮平均相对本人近期水平的波动', 'Stability: swing of final-round averages against your recent level', '6%'],
    ['M4', '统治力：长期占据世界前十的时间与名次高度', 'Dominance: time in the world top ten and the rank held', '13%'],
    ['M5', '当前水平：100×WR/PB，17 个现役项目等权平均', 'Kinch: 100 × WR/PB averaged equally over 17 active events', '6%'],
    ['M6', '待定：预留空槽（暂不计分）', 'Reserved: empty slot (not scored yet)', '0%']
  ];
  function summaryTableHtml(en) {
    let h = '<div class="md-summary"><h3 class="md-h3"><span class="md-h3-n">4</span>' +
      esc(en ? 'Comprehensive evaluation' : '综合评价') + '</h3>' +
      '<table class="data mini md-sum-tb"><thead><tr>' +
      '<th scope="col">' + esc(en ? 'Dimension' : '维度') + '</th>' +
      '<th scope="col">' + esc(en ? 'What it measures' : '评价内容') + '</th>' +
      '<th scope="col" class="num">' + esc(en ? 'Weight' : '权重') + '</th></tr></thead><tbody>';
    SUM_ROWS.forEach(function (r) {
      h += '<tr><td><b>' + r[0] + '</b></td><td>' + esc(en ? r[2] : r[1]) + '</td><td class="num">' + r[3] + '</td></tr>';
    });
    h += '<tr class="md-sum-total"><td><b>' + esc(en ? 'Total' : '合计') + '</b></td><td>' +
      esc(en ? 'Five-dimension composite evaluation' : '五维综合评价') + '</td><td class="num">100%</td></tr>';
    h += '</tbody></table></div>';
    return h;
  }

  function mdSectionHtml(s, en, state) {
    const nz = isNewStyle(s);
    let h = '<section class="card reveal md-sec" id="md-' + s.id + '">';
    h += '<div class="md-sec-head"><span class="md-sec-ic">' + Ic.glyph('book') + '</span><h2>' + s.h[en ? 1 : 0] + '</h2></div>';

    /* 1 简要原理 */
    h += '<div class="md-block md-part md-lead"><h3 class="md-h3"><span class="md-h3-n">1</span>' +
      esc(t('md.brief')) + '</h3>';
    const simples = nz ? s.simple : [s.simple];
    simples.forEach(function (p) { h += '<p>' + mdInline(p[en ? 1 : 0]) + '</p>'; });
    h += '</div>';

    /* 2 计算公式 */
    h += '<div class="md-block md-part"><h3 class="md-h3"><span class="md-h3-n">2</span>' +
      esc(t('md.formula')) + '</h3>';
    (s.f || []).forEach(function (f, i) {
      h += '<div class="fml">' + f + '</div>';
      if (!nz && (s.fn || [])[i]) h += fmlNote(s.fn[i], en);
    });
    if (nz && (s.fn || []).length) {
      h += '<div class="md-where fml-note"><b>' + esc(t('md.where')) + '</b><ul>';
      s.fn.forEach(function (n) { h += '<li>' + mdInline(n[en ? 1 : 0]) + '</li>'; });
      h += '</ul></div>';
    }
    h += '</div>';

    /* 3 详细介绍 */
    h += '<div class="md-block md-part md-detail"><h3 class="md-h3"><span class="md-h3-n">3</span>' +
      esc(t('md.detailBody')) + '</h3>';
    (s.detail || []).forEach(function (d) {
      if (nz && d && d.h) {
        h += '<p class="md-item"><b class="md-item-h">' + mdInline(d.h[en ? 1 : 0]) + '</b>' +
          mdInline(d.p[en ? 1 : 0]) + '</p>';
      } else if (nz && d && d.p) {
        h += '<p>' + mdInline(d.p[en ? 1 : 0]) + '</p>';
      } else {
        h += '<p>' + mdInline(d[en ? 1 : 0]) + '</p>';
      }
    });
    if (s.warn) h += '<div class="warnbox"><b>' + esc(t('md.warn')) + '</b> ' + mdInline(s.warn[en ? 1 : 0]) + '</div>';
    h += '</div>';

    /* 综合评价表（总览章，范本末尾那张表） */
    if (s.summary) h += summaryTableHtml(en);

    /* 算例：总览只留加权合成（'sum'），M1–M6 各章挂自己的逐项展开，
       权重/敏感/口径三章各挂 'w'/'u'/'d'。 */
    if (s.ex) h += feliksExample(en, s.ex);
    if (s.link) {
      h += '<p class="md-ext"><a href="' + esc(s.link[0]) + '" target="_blank" rel="noopener">' +
        esc(s.link[1]) + '</a></p>';
    }
    if (s.g) {
      const grp = Pm.meta.filter(function (x) { return x.g === s.g; })[0];
      if (grp) {
        h += '<div class="md-params"><div class="md-params-title">' + Ic.glyph('sliders') + ' ' + esc(t('md.params')) + '</div><div class="md-params-body">';
        grp.keys.forEach(function (k) {
          const r = Pm.range[k] || [0, 1, 0.01];
          const lb = Pm.label[k] || [k, k];
          h += '<label class="prow"><span class="pr-name">' + esc(lb[en ? 1 : 0]) + '</span>' +
            '<input type="number" class="pr-input" data-pk="' + k + '" value="' + Pm.get(k) + '" min="' + r[0] + '" max="' + r[1] + '" step="' + r[2] + '">' +
            '</label>';
        });
        h += '</div></div>';
      }
    }
    h += '</section>';
    return h;
  }
})();
