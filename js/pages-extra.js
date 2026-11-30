/* ============================================================
   pages-extra.js — 动态可视化 / 趣味统计 / 评分原理说明
   ============================================================ */
(function () {
  const t = window.I18N, U = window.U, M = window.MOCK, Ic = window.Icons, Pm = window.Params;
  const P = window.P || (window.P = {});
  const MOD = P.util.MOD, MODC = P.util.MODC;
  const esc = U.esc;
  const { avatar, flag, playerLink, modName, ecBox, scoreOf, infoTip, evName, contName, countryName } = P.util;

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
       上一轮曾挪到筛选行居中，但那一行的「图表切换 + 六维筛选」固定占 755px，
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
       与右侧「六维筛选」那张 .flabel 水平对齐。以前这里是个 visibility:hidden 的占位符
       （只为把两种视图的行高撑成一样），现在它有真名字了，对齐与等高两件事一起解决。 */
    h += '<div class="fgroup"><span class="flabel">' + esc(t('tl.viewLabel')) + '</span><div class="seg" id="tlViewSeg">';
    VIEWS.forEach(function (v) {
      h += '<button data-tlview="' + v[0] + '" class="' + (view === v[0] ? 'on' : '') + '">' + Ic.glyph(v[2]) + ' ' + esc(t(v[1])) + '</button>';
    });
    h += '</div></div>';
    /* 六维单独筛选（仅竞速图）：总分 / M1…M6。选中某一维后，竞速图按该维度分比拼。 */
    if (view === 'race') {
      const dimCur = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].indexOf(state.tlDim) >= 0 ? state.tlDim : '';
      h += '<div class="fgroup"><span class="flabel">' + esc(t('tl.dimLabel')) + '</span>' +
        '<div class="seg dim-seg" id="tlDimSeg" title="' + esc(t('tl.dimTip')) + '" role="group" aria-label="' + esc(t('tl.dimLabel')) + '">';
      h += '<button data-tldim="" class="' + (!dimCur ? 'on' : '') + '">' + esc(t('f.all')) + '</button>';
      ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].forEach(function (k) {
        h += '<button data-tldim="' + k + '" class="' + (dimCur === k ? 'on' : '') + '">' + esc(t('m' + k[1] + '.name')) + '</button>';
      });
      h += '</div></div>';
    }
    /* 2026-11-06：时间跳跃已从这一行移走（见下面的 .tl-ctl）。
       筛选行只留「图表切换 / 六维筛选」两组按钮 + 最右侧登顶徽标，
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

      /* 2026-11-29：导出图片（PNG）。放在播放托盘里、紧挨时间跳跃 —— 都是「拿到图之后要做的事」。 */
      h += tlExportBtn();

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
        tlExportBtn() +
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

  /* ============ 导出当前时间轴（2026-11-29 新增；11-30 起支持 SVG） ============
     两种格式共用同一份元信息（标题 / 口径 / 数据来源），差别只在载体：
       · PNG：ECharts 画布 getDataURL(2x) → 离屏 canvas 拼页眉页脚 → toBlob 下载；
       · SVG：另建一个离屏 echarts 实例（renderer: 'svg'），按**横向至少 2000px** 重排
         后再取 renderToSVGString()，因此图例、轴名、刻度、里程碑标签都是重新布局过的，
         不是「把屏幕截图放大」——放大才会在边缘被裁掉，重排不会。
     为什么 SVG 要重排而不是缩放：图上字号是固定 px，画布越宽、字相对越小、
     可用的横向空间越多。纪录持有图有 17 条泳道 × 二十多年，屏幕上接近正方，
     导出时拉成 2:1 以上的横条才读得下去（用户要求「横向篇幅要全长比例」）。
     另：PNG 的画布宽度会按标题 / 副标题 / 页脚里最长的一行撑开，
     免得口径行（日期 · 范围 · 维度 · 项目）在右边被切掉（「各个部分都要显示完整」）。 */

  /* SVG 导出的字体常量：带引号的只留在外层（属性里用单引号），图表内部一律用无引号版，
     避免 style="…" 里出现裸双引号把 XML 切断。 */
  const SAFE_FONT = "'Segoe UI','PingFang SC','Microsoft YaHei',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif";
  const ECHARTS_DEF_FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",Roboto,Helvetica,Arial,sans-serif';

  function xmlEsc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function cssVarOf(name, fb) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fb;
    } catch (e) { return fb; }
  }

  function tlExportBtn() {
    return '<div class="tl-exp" id="tlExp">' +
      '<button type="button" class="btn btn-ghost tl-export" id="tlExport" aria-haspopup="menu" aria-expanded="false" title="' + esc(t('tl.exportTip')) + '">' +
      Ic.glyph('download') + '<span>' + esc(t('tl.export')) + '</span><i class="tl-exp-caret" aria-hidden="true"></i></button>' +
      '<div class="tl-exp-menu" id="tlExpMenu" role="menu" hidden>' +
      '<button type="button" role="menuitem" data-fmt="png"><b>PNG</b><small>' + esc(t('tl.export.png')) + '</small></button>' +
      '<button type="button" role="menuitem" data-fmt="svg"><b>SVG</b><small>' + esc(t('tl.export.svg')) + '</small></button>' +
      '</div></div>';
  }

  /* 从容器上的 data-* 重建当前这一帧的 option：导出用另一块画布重排，配置必须同源，
     否则导出图与屏幕上的图会差一个筛选条件。
     exp=true 时进入「导出模式」：泳道块加高、名字全量外置标注（见 charts.lanes exportMode）。 */
  function tlOptFromBox(box, exp) {
    const evs = (box.getAttribute('data-ev') || '').split(',').filter(Boolean);
    const tlEnd = tlEndFromEvs(evs);
    const fy = Math.min(parseFloat(box.getAttribute('data-fy')) || tlEnd, tlEnd);
    return tlOption(box.getAttribute('data-view') || 'race', box.getAttribute('data-mode'), fy,
      box.getAttribute('data-smooth') === '1', box.getAttribute('data-metric') || 'overall',
      box.getAttribute('data-tlregion') || '', box.getAttribute('data-tlcountry') || '',
      box.getAttribute('data-lane') || 'single', evs, box.getAttribute('data-tlgender') || 'all',
      box.getAttribute('data-tltype') || 'all', box, box.getAttribute('data-tldimv') || '', !!exp);
  }

  P.tlExport = function (box, btn, fmt) {
    box = box || document.getElementById('tlChart');
    if (!box || !window.echarts) return;
    let inst = null;
    try { inst = window.echarts.getInstanceByDom(box); } catch (e) { inst = null; }
    if (!inst) return;
    if (btn && btn.getAttribute('data-busy')) return;
    if (btn) { btn.setAttribute('data-busy', '1'); btn.disabled = true; }
    const label = btn && btn.querySelector('span');
    const oldTx = label ? label.textContent : '';
    if (label) label.textContent = t('tl.exporting');

    const en = t.isEn();
    const view = box.getAttribute('data-view') || 'race';
    const vi = VIEWS.filter(function (v) { return v[0] === view; })[0];
    const viewName = vi ? t(vi[1]) : view;
    const fy = parseFloat(box.getAttribute('data-fy'));
    const dateText = (P.tlDateAtFy && isFinite(fy)) ? P.tlDateAtFy(fy) : '';
    const region = box.getAttribute('data-tlregion') || '';
    const country = box.getAttribute('data-tlcountry') || '';
    const gender = box.getAttribute('data-tlgender') || '';
    const dim = box.getAttribute('data-tldimv') || '';
    const evs = (box.getAttribute('data-ev') || '').split(',').filter(Boolean);

    /* 副标题：日期 · 范围（含女子） · 维度 · 项目 —— 只放开有值的那几项 */
    const parts = [];
    if (dateText) parts.push(dateText);
    const fem = !!(gender && gender !== 'all' && String(gender).charAt(0).toUpperCase() === 'F');
    parts.push(crownScopeName(region, country) + (fem ? ' · ' + t('tl.rec.women') : ''));
    if (view !== 'lane' && dim) parts.push(t('m' + dim.charAt(1) + '.name'));
    if (evs.length === 1 && M.EV[evs[0]]) parts.push(evName(M.EV[evs[0]]));
    else if (evs.length > 1) parts.push(evs.length + (en ? ' events' : ' 项'));
    const subtitle = parts.join('  ·  ');

    const updated = (M.meta && M.meta.updated) || '';
    const footer = (en ? 'Data: official WCA export' : '数据来源：WCA 官方导出') +
      (updated ? ' ' + updated : '') + '  ·  leansun.github.io/cuber-statistics';
    const title = t('tl.exportTitle', { v: viewName });
    const baseName = 'cuber-timeline-' + (dateText || new Date().toISOString().slice(0, 10)).replace(/[^\w.-]+/g, '-');

    const bg = cssVarOf('--bg-elev', '#ffffff');
    const cText = cssVarOf('--text', '#151a21');
    const cText2 = cssVarOf('--text-2', '#5a6675');
    const cText3 = cssVarOf('--text-3', '#5c6875');
    const cAcc = cssVarOf('--accent', '#2f6feb');
    const FONT = '"Segoe UI","PingFang SC","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';

    function saveBlob(blobUrl, name, revoke) {
      const a = document.createElement('a');
      a.href = blobUrl; a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () {
        if (revoke) URL.revokeObjectURL(blobUrl);
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 1200);
    }

    function finish(okFlag) {
      if (btn) { btn.removeAttribute('data-busy'); btn.disabled = false; }
      if (label) {
        label.textContent = okFlag ? t('tl.exportDone') : t('tl.exportFail');
        setTimeout(function () { if (label.isConnected) label.textContent = oldTx; }, 1600);
      }
    }

    /* ---------- 导出画布（SVG 与 PNG 共用一次离屏重排） ----------
       2026-11-30 放宽尺寸并统一双格式：
       · 宽度 2400–6000px（屏幕逻辑宽的 2 倍起步）—— 用户要求「导出的文件可以很大」；
       · 泳道图按 laneH=64 重算画布高度（泳道数×64 + 轴与页边距），
         段内/段外的持有者标注才有地方画；
       · PNG 不再从屏幕实例 getDataURL，而是把同一份 SVG 光栅化成 2 倍像素位图 ——
         两种格式出自同一布局，重排结果完全一致。 */
    function buildSvgString() {
      const bw = box.clientWidth || 900, bh = box.clientHeight || 480;
      const W = Math.min(Math.max(2400, Math.round(bw * 2)), 6000);
      const opt = tlOptFromBox(box, true);
      if (!opt) return '';
      /* 泳道视图：每条泳道 130px（色块 + 上下各 3 层外置标签）+ 轴/页边距 */
      const nL = (opt.yAxis && opt.yAxis.data && opt.yAxis.data.length) || 0;
      const H = (view === 'lane' && nL) ? Math.max(bh, nL * 130 + 150) : bh;
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-100000px;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none';
      document.body.appendChild(host);
      let ghost = null, inner = '';
      try {
        ghost = window.echarts.init(host, null, { renderer: 'svg', width: W, height: H });
        opt.animation = false;
        opt.backgroundColor = bg;
        /* 字体给一份「不带引号」的列表：ECharts 默认字体串里带 "Segoe UI" 这类
           双引号，写进 style="…" 就成了双引号套双引号（见下面的兜底替换）。 */
        opt.textStyle = Object.assign({}, opt.textStyle, { fontFamily: SAFE_FONT });
        ghost.setOption(opt, true);
        inner = String(ghost.renderToSVGString() || '');
      } catch (e) {
        inner = '';
      }
      try { if (ghost) ghost.dispose(); } catch (e) { }
      if (host.parentNode) host.parentNode.removeChild(host);
      /* 只留根节点里的内容：外层 <svg> 由我们自己写，好统一 viewBox 与页眉页脚 */
      inner = inner.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
      /* ★ 关键一步：ECharts 的 SVG 序列化把默认字体表原样写进 style="font-family:…"，
         内层仍是双引号 —— 生成的是一段**非法 XML**，浏览器打开是空白（img / 打开文件都不显示）。
         echarts 不会替我们转义，只能在出口把字体名上的引号换成单引号。 */
      inner = inner.split(ECHARTS_DEF_FONT).join(SAFE_FONT);
      if (/"[A-Za-z][A-Za-z ]{1,24}"[,;]/.test(inner)) {
        inner = inner.replace(/"([A-Za-z][A-Za-z ]{1,24})"(?=[,;])/g, "'$1'");
      }
      if (!inner) return '';

      const pad = 30, head = 84, foot = 46;
      const TW = W + pad * 2, TH = head + H + foot;
      return '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ' +
        'width="' + TW + '" height="' + TH + '" viewBox="0 0 ' + TW + ' ' + TH + '" font-family=\'' + FONT + '\'>' +
        '<rect width="100%" height="100%" fill="' + bg + '"/>' +
        '<rect x="0" y="0" width="100%" height="3" fill="' + cAcc + '"/>' +
        '<text x="' + pad + '" y="37" font-size="22" font-weight="600" fill="' + cText + '">' + xmlEsc(title) + '</text>' +
        '<text x="' + pad + '" y="62" font-size="17" fill="' + cText2 + '">' + xmlEsc(subtitle) + '</text>' +
        '<g transform="translate(' + pad + ',' + head + ')">' + inner + '</g>' +
        '<text x="' + pad + '" y="' + (head + H + 29) + '" font-size="14.5" fill="' + cText3 + '">' + xmlEsc(footer) + '</text>' +
        '</svg>';
    }

    function buildSvg() {
      const out = buildSvgString();
      if (!out) { finish(false); return; }
      const blob = new Blob([out], { type: 'image/svg+xml;charset=utf-8' });
      saveBlob(URL.createObjectURL(blob), baseName + '.svg', true);
      finish(true);
    }

    /* ---------- PNG：同一份 SVG 光栅化成 2 倍像素位图 ---------- */
    function buildPng() {
      const out = buildSvgString();
      if (!out) { finish(false); return; }
      const url = URL.createObjectURL(new Blob([out], { type: 'image/svg+xml;charset=utf-8' }));
      const img = new Image();
      img.onload = function () {
        try {
          /* 2 倍像素；超大树限总面积 36MP，防一次性吃爆内存 */
          const sc = Math.min(2, Math.sqrt(36e6 / ((img.width || 1) * (img.height || 1))));
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round((img.width || 1) * sc));
          cv.height = Math.max(1, Math.round((img.height || 1) * sc));
          const ctx = cv.getContext('2d');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
          const dl = function (u) { saveBlob(u, baseName + '.png', true); finish(true); };
          if (cv.toBlob) {
            cv.toBlob(function (b) {
              if (b) dl(URL.createObjectURL(b));
              else dl(cv.toDataURL('image/png'));
            }, 'image/png');
          } else {
            dl(cv.toDataURL('image/png'));
          }
        } catch (e) { finish(false); }
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { URL.revokeObjectURL(url); finish(false); };
      img.src = url;
    }

    if (fmt === 'svg') buildSvg(); else buildPng();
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
     选中项目时改按「所选项目的六维总分」(p.sixEv) 求和排序，见下方 snapshot()。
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

  /* 所选项目范围内的六维总分（与榜单 `sixIn()` 同一把尺子：t = Σ_d w_d · s_d）。
     ★ 单次 / 平均口径：ETL 只下发了**全局**的 sixS / sixA，没有按项目的单均分解
       （data.js 已 ~60MB，再翻倍会严重膨胀）。这里的做法是「按项目份额缩放」：
         s_d(口径, 项目范围) = s_d(口径, 全局) × [ s_d(合并, 项目范围) ÷ s_d(合并, 全局) ]
       项目范围 = 全部项目时份额恒为 1，公式精确退化为全局单/均分，不会凭空造数。 */
  const SIXD_RACE = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
  /* 所选项目的**逐维求和**（不合成、不含权重）—— 这是与时间无关的常量，
     按「项目组合」缓存在选手对象上。原来每帧每人都在这里 forEach 一遍 evList、
     还每次都去问一次六维权重，多选项目时（17 个项目）单单这一步就要几十毫秒。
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

  /* ================= 六维各自的年度曲线（ETL 下发 p.sy[dim]） =================
     p.sy[dim] = "2009:0,2010:82,2011:302,…"，值是「占本人该维最终分的千分比」。
     来源是六维引擎自己的事实现表（M1 纪录持有 / M2 领奖台 / M3 大赛表现 /
     M4 统治力 / M5 纪录比 / M6 突破幅度），所以每一维的起始年、人员构成、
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
    /* 选中项目（单项目 / 多项目）时，整张图切换成「所选项目的六维能力分排名」，与上方筛选项目实时联动：
         分数取每个所选项目的六维总分（p.sixEv 已含 per-event 六维分 a[6]=t_ev）求和，
         与「历史地位排名」单 / 多项目筛选共用同一把六维尺子（不再依赖缺失的逐项目按年统计）。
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
    /* 六维权重每帧只取一次（原来在 evScopeT 里每人取一次） */
    const W6 = (P.util && P.util.sixW) ? P.util.sixW() : { m1: 0.42, m2: 0.20, m3: 0.10, m4: 0.14, m5: 0.06, m6: 0.08 };
    /* 归一化分母的截止年：旧值硬编码 2026，配合 seriesCum 的年末锚点
       （f=2026.0 = 截至 2025 年末），2026 全年增量被排除在分母之外，
       播放中 ratio 提前封顶。改为「快照年 + 1」（f=2027.0 = 截至 2026 年末）。 */
    const END_Y = (parseInt((M.meta && M.meta.updated) || '', 10) || 2026) + 1;
    /* 六维单独筛选：直接用该维度的维度分作为基准分，再乘同一条年度进度曲线，
       这样「只看 M3」的竞速图里条形只按大赛表现这一维比拼。 */
    const dimMode = (dim && ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].indexOf(dim) >= 0);
    /* 该口径下的六维分（单次 / 平均 / 合并） */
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
        /* 多项目（含单项目）：把所选项目的六维分逐维求和，再用当前权重合成，
           与榜单「项目筛选」完全同一把尺子（不再直接读 ETL 预置的 a[6]，
           否则在参数设置页改了六维占比，竞速图不会跟着变）。
           ★ rtype（单次 / 平均）此前在这里被完全忽略 —— 项目模式只认合并档，
             所以「单次 / 平均」筛选看着像失效；现在由 evScopeT 按口径取值。 */
        /* ★ 该项目（组合）里还没有他的任何成绩 → 这一帧不该有这个人。
           以前这段缺失，导致早期年份里出现后来才进这个项目的选手（例如 2007 年前的中国三盲）。 */
        const firstY = evFirstYear(p, evList, ckFirst);
        if (firstY != null && Math.floor(fy) < firstY) return 0;
        /* ★ 项目 + 维度同时选中时，只比这一维（以前会忽略维度、拿六维加权和去比） */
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
          /* 该项目上没有任何领奖台 / 纪录（例如只靠「纪录比」拿分的人）：
             按生涯进度长出来，而不是从 2003 年起就满值站着。 */
          ratio = careerRamp(p, fy);
        }
        return t * ratio;
      }
      /* ★ 单维模式：走**该维度自己的年度曲线**（ETL 下发的 p.sy[dim]）。
         旧实现拿 p.yearly（领奖台 + 纪录次数）当所有维度的进度曲线，
         该曲线为空时还直接给 ratio=1 —— 结果「统治力」在首次参赛前就冒出来，
         「纪录比」2003 年的画面里坐满 2020 年代才出道的选手。 */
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

  function tlOption(view, mode, fy, smooth, metric, region, country, lane, evs, gender, rtype, box, dim, exp) {
    if (window.Charts.setLaneI18n) window.Charts.setLaneI18n({
      mo: (t.isEn() ? 'mo' : '个月'), y: (t.isEn() ? 'y' : '年'), day: (t.isEn() ? 'd' : '天'),
      refresh: t('tl.rec.refresh'), times: t('tl.rec.times'),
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
           所以统一用段里的 iso 字段比对。 */
        const iso = String(sg.iso || '').toUpperCase();
        if (country && iso !== String(country).toUpperCase()) return false;
        if (region) {
          const c = M.continentOf[iso];
          if (M.continents[region]) { if (c !== region) return false; }
          else if (M.regionOf[c] !== region) return false;
        }
        if (gNeed) {
          const p = holderOf(sg.id);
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
        return {
          from: from, to: to, fromDn: fd, toDn: td,
          holder: sg.h != null ? sg.h : sg.holder,
          iso: sg.o != null ? sg.o : (sg.iso || ''),
          id: sg.i != null ? sg.i : sg.id,
          subs: subs,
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
        y0: v0, y1: v1, laneH: exp ? 130 : 34,
        empty: t(hasChains && !srcLanes.length ? 'tl.laneNoScope' : 'tl.laneEmpty'),
        recLabel: recScopeLabel(scope, gen),
        /* 导出模式：块加高 + 持有者全量标注（含短段外置标签），tooltip 信息进图 */
        exportMode: !!exp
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
     2026-11-01 用户要求徽标常驻（六维筛选同一行），所以「还没算完 / 当前时刻没有榜首」时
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

  /* 指标数值格式化：百分比型（如转化率）按 ×100 显示，其余走千分位 */
  function fmtBoardVal(d, v) { return d.pct ? U.fmt(v * 100, 1) + '%' : U.num(v); }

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

  function otherTab(state) {
    const sub = state.otherTab || 'king';
    const pool = P.util.topicPool ? P.util.topicPool(state) : M.ranked;
    let h = '<div class="seg reveal" id="otherSeg" style="margin-bottom:14px">';
    [['king', 'top.king'], ['nation', 'top.nation'], ['unknown', 'top.unknown'], ['counter', 'top.counter']].forEach(function (x) {
      h += '<button data-other="' + x[0] + '" class="' + (sub === x[0] ? 'on' : '') + '">' + esc(t(x[1])) + '</button>';
    });
    h += '</div>';
    if (sub === 'king') {
      h += '<p class="tiny muted" style="margin-bottom:14px">' + esc(t('top.king.d')) + '</p>';
      h += '<div class="grid grid-3 king-grid">';
      M.events.filter(function (e) { return !e.retired; }).forEach(function (e) {
        const best = pool.filter(function (p) { return p.events.indexOf(e.id) >= 0; })[0] || pool[0] || M.ranked[0];
        h += '<div class="card reveal king-card">';
        h += '<div class="king-head"><span class="king-ic">' + Ic.event(e.id, 'ev-ic') + '</span><span class="king-ev">' + esc(evName(e)) + '</span></div>';
        h += '<div class="king-body"><div class="king-av">' + avatar(best, 'sm') + '</div>' +
          '<div class="king-info"><div class="king-name">' + playerLink(best) + '</div>' +
          '<div class="king-meta">' + flag(best.country) + ' <span class="tiny muted">' + esc(countryName(best.country)) + '</span></div></div></div>';
        h += '<div class="king-foot"><span>' + notation('w_{e}') + ' ' + U.fmt(e.w, 2) + '</span><span>' + U.fmt(best.overall * (0.5 + e.w / 2), 2) + '</span></div>';
        h += '</div>';
      });
      h += '</div>';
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

  /* 权重敏感性：扫描 M1（纪录持有）权重，其余五维按原比例等比缩放保持 Σ=1，
     直接用六维维度分本地重算总分（不再依赖旧 β 参数）。 */
  function sensitivity(state) {
    let h = '<div class="card reveal"><div class="card-head"><h2>' + esc(t('top.sens')) + '</h2>' + infoTip(t('top.sens.d')) + '</div>';
    /* 用「参数设置」页的当前权重做敏感性扫描（而不是写死的默认值） */
    const W = (P.util.sixW && P.util.sixW()) || (M.meta && M.meta.sixWeights) || { m1: 0.42, m2: 0.20, m3: 0.10, m4: 0.14, m5: 0.06, m6: 0.08 };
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

  function notation(s) { return '\\(' + s + '\\)'; }
  function round(x, n) { const p = Math.pow(10, n); return Math.round(x * p) / p; }

  /* ================= 评分原理说明 ================= */
  const MD = [
    {
      id: 'overview', h: ['六维模型总览', 'Six-dimension overview'], g: null,
      simple: [
        '总分是六维的**线性加权合成量**：`t = Σ_d w_d·s_d`，`Σ_d w_d = 1`，默认 `w = (0.42, 0.20, 0.10, 0.14, 0.06, 0.08)`，依次对应 M1…M6。每个维度分 `s_d` 由逐项目小计累加得到：在单项目 e 内，先把选手成绩除以**当前筛选范围内该项目榜首值**得到相对值 `v/v*`（M5 例外，用 Kinch 绝对刻度），再乘项目系数 `κ_e = 10/rank_e`（rank 取 WCA 官网项目序号，三阶 = 10 → κ = 1）与刻度常数 1000，最后对全部项目求和。因此维度分不是百分制，而是一把**可跨项目累加的成就总量尺**：单项目单维满分 `1000·κ_e`，整维理论上限 `1000·Σκ ≈ 3395.1`。六维职能互不重叠：M1 纪录持有、M2 领奖台、M3 大赛表现、M4 统治力、M5 纪录比、M6 突破幅度。旧七模块模型（M1–M7，含 Elo 对战强度）已于 2026-11 整体停用，不参与任何口径。',
        'The total is a **linear weighted composite**: `t = Σ_d w_d·s_d` with `Σ_d w_d = 1` and defaults `w = (0.42, 0.20, 0.10, 0.14, 0.06, 0.08)` for M1…M6. Each dimension score `s_d` accumulates event by event: inside one event e the result is divided by **the event leader inside the current filter** to give `v/v*` (M5 excepted, on the absolute Kinch scale), multiplied by the event coefficient `κ_e = 10/rank_e` (rank is the WCA event order, 3x3x3 = 10 → κ = 1) and the scale constant 1000, then summed over events. Dimension scores are therefore not percentages but an **additive achievement scale spanning events**: one event contributes at most `1000·κ_e`, so a full dimension caps at `1000·Σκ ≈ 3395.1`. The six roles do not overlap: M1 record holding, M2 podiums, M3 championship performance, M4 dominance, M5 WR ratio, M6 breakthrough margin. The previous seven-module model (M1–M7, including Elo head-to-head) was retired in November 2026 and takes part in nothing.'
      ],
      f: ['$$t=\\sum_{d=1}^{6}w_{d}\\,s_{d},\\qquad \\sum_{d=1}^{6}w_{d}=1,\\qquad s_{d}=1000\\sum_{e}\\kappa_{e}\\,\\frac{v_{d,e}}{v_{d,e}^{*}}$$',
        '$$\\kappa_{e}=\\frac{10}{\\mathrm{rank}_{e}},\\qquad \\sum_{e}\\kappa_{e}=3.3951,\\qquad w=(\\underbrace{0.42}_{M1},\\underbrace{0.20}_{M2},\\underbrace{0.10}_{M3},\\underbrace{0.14}_{M4},\\underbrace{0.06}_{M5},\\underbrace{0.08}_{M6})$$'],
      detail: [
        ['M1 与 M6 是同一件事实的两个侧面，刻意拆开计分：M1 只问「这条纪录被独占了多少天」，M6 只问「人类前沿被推远了多少」。上一版把两者压进一条公式，等于同一份信息计两次，2026-10-25 起分家。',
          'M1 and M6 are two sides of one fact and are scored separately on purpose: M1 asks only how long a record was held outright, M6 only how far the frontier moved. The previous version folded both into one formula, double-counting the same information, and they were separated on 2026-10-25.'],
        ['维度分是**相对刻度**：每一维都按当前筛选范围内的该项目榜首归一，因此总榜、各项目榜、女子榜、任意 as-of 截止各自有一套基准，跨榜数值不可直接比较，只能比较同一榜内的序关系。唯一例外是 M5：它用 Kinch 绝对刻度，不随筛选范围漂移。',
          'Dimension scores are **relative**: every dimension is normalised against the event leader inside the current filter, so the overall board, per-event boards, the womens board and any as-of cut each carry their own baseline. Numbers are comparable only inside one board, never across boards. M5 is the sole exception, sitting on the absolute Kinch scale and immune to the filter.'],
        ['量纲差在合成层解决，不在事实层：项目系数 `κ_e = 10/rank_e` 让三阶（κ=1）的权重是 3×3 多盲（κ=0.0556）的 18 倍，避免了「刷满 17 个小项目」压过一个世界纪录。κ 只出现在合成层，改动它不需要重算任何事实表。',
          'The dimension gap is resolved at the composition layer, not in facts: `κ_e = 1/rank_e` makes 3x3 worth 18 times 17-event multiblind, so farming many minor events cannot outweigh one world record. κ lives only in the composition step, so changing it needs no fact-table rebuild.'],
        ['相关性逐对审查过（只在两维都非零的选手身上计算）：M1 × M6 = 0.769（仅 281 人有 M6，权重 8%）、M1 × M4 = 0.732。两对都是语义近邻，分年代桶内不降，判为真实机制而非时代混杂，处置方式是标注 + 权重压制，不做维度合并。',
          'Correlation was audited pair by pair on players non-zero in both: M1 x M6 = 0.769 (only 281 players carry M6, weighted 8 percent) and M1 x M4 = 0.732. Both are semantic neighbours and stay correlated inside decade buckets, so they are real mechanisms rather than era artefacts; they are documented and discounted by weight instead of merged.'],
        ['筛选一律在引擎内重算：性别、项目、成绩口径（单次 / 平均 / 合计）与 as-of 年份都作用于每个维度的原始输入，而不是对总分做截断，因此任何切法与总榜同一口径。数据为 WCA 官方导出（2026-10-15 快照）。',
          'Every cut is recomputed inside the engine: gender, event, result track (single / average / combined) and as-of year act on each dimension raw input rather than truncating a total, so every slice shares one definition. Data comes from the official WCA export (2026-10-15 snapshot).']
      ],
      ex: 'sum'
    },
    {
      id: 'm1', h: ['M1 · 纪录持有（权重 42%）', 'M1 · Record ownership (42%)'], g: 'm1', ex: 1,
      simple: ['不看「你破了几次」，看「你破完之后独自占着这条纪录多少天」。把每条纪录阶梯按选手切成「占有段」，段内刷几次都不进公式——从破纪录那天算起，直到被别人打破为止。级别越高（WR > CR > NR）、属地竞争越激烈、年代越晚，同样的天数越值钱。',
        'It is not about how many times you broke a record but how many days you held the line outright. Every record ladder is cut into ownership runs; refreshes inside a run never enter the formula. The clock starts on the day you break it and stops when someone else does. Higher tiers, deeper fields and later eras make the same days worth more.'],
      f: ['$$M_{1}=\\sum_{\\text{段}}\\frac{\\min(T,30\\,\\text{y})}{365}\\,V_{L}\\,\\rho_{s}\\,f_{L}\\,w_{e}$$',
        '$$V_{L}=\\{WR:1.0,\\ CR:0.4,\\ NR:0.15\\},\\qquad T=\\tau_{\\text{end}}-\\tau_{\\text{start}}\\ (\\text{封顶 30 年})$$'],
      detail: [
        ['占有段怎么切：一条阶梯 = （项目 × 轨道 × 级别 × 属地），把上面所有被官方承认的纪录提交按时间排好，连续的同一人算一段。段首是本段第一次提交，段末是**下一位选手**第一次提交（也就是纪录被抢走的那天）；若这一段到现在还有效，段末取数据快照日。因此段长由别人决定，本人无法自己延长。',
          'How runs are cut: a ladder is one combination of event, track, level and territory. All officially recognised record submissions on it are ordered in time and consecutive ones by the same person form a run. A run starts at its first submission and ends at the next person first submission, that is, the day the record was taken; an unbroken run ends at the snapshot date. Its length is therefore decided by others.'],
        ['为什么不用「破纪录次数」：拆分成 k 次破同一段进步，得分会是「一次到位」的 k 倍，等于奖励控成绩慢刷。占有段口径下，段内刷 k 次与一次到位完全等价（对数进步的望远镜求和恒等），k 根本不进公式。被抢走后再抢回来算新段，以「抢走者留下的值」为基准重新计时，不继承旧段余温。',
          'Why not count breaks: splitting one improvement into k submissions would score k times a single jump, rewarding sandbagging. Under ownership runs, k refreshes inside a run are exactly equivalent to one jump, since the telescoping sum of log improvements is identical, so k never appears. Winning a line back starts a new run timed against the value left by the previous holder.'],
        ['三处差别全部来自「阶梯」本身，不需要特判：WR 按全球切段、CR 按所属洲、NR 按所属国；竞争密度 ρ 取**当年**同一池子的占比（分子分母同年，所以每周更新数据不会让历史分数整体漂移）；时代折算 f = ln(1+N)/ln(1+N基准) 也按级别各自的池子算。',
          'Three differences follow from the ladder itself: WR runs are global, CR runs continental and NR runs national. Field density uses the same-year pool (numerator and denominator from the same year, so weekly data refreshes do not drift historical scores). The era factor uses the log of the same pool at that level.'],
        ['一条纪录只归一级：既是 WR 又是 CR/NR 的同一次提交，只按 WR 计一次，不重复计分。追平世界纪录也算「破纪录」（与 WCA 口径一致），同样开启一段新的持有。生涯合计封顶 30 年/段，避免一条远古纪录把整个生涯撑起来。',
          'Each record counts once at its highest tier: a submission that is both WR and CR/NR scores only as WR. Tying the world record also counts as breaking it, matching WCA practice, and starts a new run. Any single run is capped at 30 years so one ancient record cannot carry a whole career.'],
        ['防刷分是结构性的，不需要额外规则：小国 NR 的价格约 0.15 × ρ（ρ 常在 0.001–0.02），实测「全站纯 NR 得分最高者」只有约 0.31 分，而一条 WR 约 0.8–1.5 分。CR/NR 保留但只作符号性权重：1 条 WR ≈ 52 条洲纪录。这是有意的设计取向。',
          'Farming is prevented structurally: a small-country NR is worth roughly 0.15 x field density, which is usually 0.001 to 0.02, and the highest purely national record score on the site is about 0.31 while one WR is about 0.8 to 1.5. Continental and national records remain symbolic: one WR is worth about 52 continental records.'],
        ['纪录按「刷新当时所代表的国家」归属（取成绩表里登记的国籍，不是今天的现籍）。换过代表国的选手，早年的 NR 仍记在原国家名下；国家总分榜按同一原则分组求和，各国之和精确等于个人总分，不做比例分摊。',
          'Records belong to the country represented at the time, taken from the registered country on each result rather than the nationality shown today. For competitors who switched, earlier national records stay with the original country, and the country board sums the same way, so the parts add up exactly to the player total.']
      ]
    },
    {
      id: 'm2', h: ['M2 · 领奖台（权重 20%）', 'M2 · Podiums (20%)'], g: 'm2', ex: 2,
      simple: ['锦标赛决赛的官方名次：冠军 1、亚军 0.6、季军 0.4，再乘赛事级别的价格（世锦 1.0 / 洲锦 0.4 / 国锦 0.15）、属地规模与时代折算。只认官方名次，不另按单次或平均重排——名次只有一个。',
        'Official final placings at championships: gold 1, silver 0.6, bronze 0.4, multiplied by the event tier price (worlds 1.0, continental 0.4, national 0.15), field size and an era factor. Only the official placing counts; it is not re-derived from single or average, because a placing is a single fact.'],
      f: ['$$M_{2}=\\sum_{i}P(r_{i})\\;T_{L}\\;\\rho_{s}\\;f(y)\\;w_{e},\\qquad P(1):P(2):P(3)=1:0.6:0.4$$',
        '$$T_{L}=\\{WC:1.0,\\ CC:0.4,\\ NC:0.15\\}\\quad(\\text{与 M1 的 }V_{L}\\text{ 同一张表})$$'],
      detail: [
        ['与 M1 共用同一套函数：级别价格表、属地竞争密度 ρ、时代折算 f、项目权重 w 全部直接复用，不另立口径。理由是「世界冠军」和「世界纪录」属于同一层级的成就，站内若给两个价格，两套模型会互相打架。新增的只有 M1 没有的东西——名次折价 P(pos)。',
          'M2 reuses the M1 functions wholesale: the tier price table, field density, era factor and event weights are shared, with no second definition. A world title and a world record are the same class of achievement, and giving them different prices would make two models contradict each other. The only new ingredient is the placing discount.'],
        ['成绩口径切到「单次 / 平均」时，M2 会用该轮决赛的 best 或 average **重排前三**再计价（同一批决赛轮、同一 base，衰减按新序列重算）。这是全站唯一一处「同一场比赛可能给出两个领奖台」的地方，所以它只在用户显式切轨时生效；合计档逐字节不变。',
          'When the site is switched to single or average, M2 re-ranks the top three of every final by that track before pricing them, using the same finals and baseline with the decay recomputed. This is the only place where one competition can yield two podiums, so it applies only when the track is explicitly switched; the combined track is byte-identical.'],
        ['入口条件是「进决赛前三」，参赛本身不得分。防止堆小赛靠的是属地规模 ρ：小国冠军的价格本身接近 0，不需要额外的「每届最多计 N 个」规则。多次登台线性累加，是实力的证据而不是漏洞。',
          'The entry condition is a top-three finish in a final; merely competing scores nothing. Farming small events is handled by field density: a small-country title is already worth almost nothing, so no per-championship cap is needed. Repeat podiums accumulate linearly as evidence of strength.'],
        ['多区赛（举办国用 XE / XA / XW / XO 这类伪代码）不属于任何国家，归 M3 处理，不进 M2。这样「中华台北、中国香港等地区选手在区域赛的成绩」既不会被记成某个国家的冠军，也不会凭空消失。',
          'Multi-region championships, whose host country is a pseudo code such as XE, XA, XW or XO, belong to no single country and are handled in M3 rather than M2. Results of regional competitors in those events are therefore neither credited as a national title nor silently dropped.']
      ]
    },
    {
      id: 'm3', h: ['M3 · 大赛表现（权重 10%）', 'M3 · Championship performance (10%)'], g: 'm3', ex: 3,
      simple: ['只奖励「在锦标赛现场把纪录打出来」这个动作：同样的 WR，在世锦赛上打出比在周末公开赛上打出更难。按纪录级别（WR/CR/NR）× 赛事级别（世锦/洲锦/国锦）计价，单次与平均各计一次。',
        'Rewards one specific act: breaking a record on a championship floor, where the same WR is harder than at a weekend open. Priced by record tier (WR / CR / NR) times championship tier (worlds / continental / national), counted once for single and once for average.'],
      f: ['$$M_{3}=\\sum_{k}W_{\\text{REC}}(L_{k})\\;W_{\\text{TIER}}(T_{k})\\;f(y,e)^{1}$$',
        '$$W_{\\text{REC}}=\\{1.0,\\ 0.4,\\ 0.15\\},\\qquad W_{\\text{TIER}}=\\{WC:1.0,\\ CC:0.6,\\ NC:0.4\\}$$'],
      detail: [
        ['只对锦标赛生效：世锦赛 / 洲锦赛 / 国锦赛计入，普通公开赛不计。它与 M1 独立并存、各计一次：M1 奖励「守了多久」，M3 奖励「在什么场合打出来」，两者不重复。同场同项目同类型去重，避免多轮次把同一次突破反复计分。',
          'Championship results only: world, continental and national championships count, opens do not. M3 coexists with M1 and each counts once: M1 rewards holding, M3 rewards the stage. Duplicates within one competition, event and result kind are removed so multi-round finals cannot double count.'],
        ['时代折算 f（2026-11-01 起）：f = min(1, ln(1+N(y,e)) / ln(1+基准))，N 是该年该项目的活跃选手数，基准取该项目历史峰值的活跃人数（现役项目即最新年，停办项目取鼎盛年，避免「没有未来基准 → 不打折」的漏洞）。动机很直接：2003 年全世界只有 90 名活跃选手却产出 72 条锦标赛纪录，2026 年 5.2 万人只产出 505 条。',
          'Era factor since 2026-11-01: the log ratio of the active field that year to the historical peak of that event, with retired events using their peak year so they cannot dodge the discount. The motive is concrete: in 2003 about 90 active competitors produced 72 championship records, while in 2026 some 52,000 produced 505.'],
        ['开荒不计分（默认）：当某个（范围, 项目, 轨道）在此之前**没有任何成绩**时，第一个被录入的成绩会自动成为 WR/CR/NR —— 它前面没有人可以打破，因此不构成「打破纪录」。典型例子是 2003 年世锦赛 18 条 WR 中的 16 条、以及 1982 年 Minh Thai 的 22.95。判定范围随级别变化：WR 看全球线，CR 看所属洲，NR 看所属国。',
          'Pioneer results score nothing by default: when a combination of scope, event and track has no earlier result at all, the first entry automatically becomes a record without anyone to beat, so it is not a breakthrough. Examples include 16 of the 18 world records at the 2003 Worlds and Minh Thai 22.95 in 1982. The scope follows the tier: global for WR, continental for CR, national for NR.'],
        ['不受属地门槛约束：WR/CR/NR 都是客观成就，客场破纪录照样计分。NR 给 0.15 是承认国家纪录也是真实突破，但含金量远低于世界纪录（相邻档 2.5 倍）。',
          'No home-field requirement: world, continental and national records are objective achievements and count wherever they happen. A national record still earns 0.15 to recognise a real breakthrough, while staying 2.5 times below the next tier.']
      ]
    },
    {
      id: 'm4', h: ['M4 · 统治力（权重 14%）', 'M4 · Dominance (14%)'], g: 'm4', ex: 4,
      simple: ['对「坐在世界前十」这件事做时间积分：不是看你某天排第几，而是看你在前十里待了多少天、以什么名次待着、那个年代有多少人在竞争。名次用 r 的负一次幂加权（第 1 名是第 10 名的十倍），项目之间按项目价加权。',
        'Integrates time spent inside the world top ten: not where you rank on one day, but how many days you stayed there, at what rank, and how deep the field was then. Rank is weighted by the inverse first power (first is worth ten times tenth), and events are weighted by their price.'],
      f: ['$$M_{4}=\\sum_{e,t}w_{e}\\sum_{\\text{段}}\\frac{\\text{段长}}{365}\\,g(r)\\,f(y),\\qquad g(r)=r^{-1.0}$$',
        '$$f(y)=\\frac{\\ln\\bigl(1+N(y)\\bigr)}{\\ln\\bigl(1+N_{\\text{base}}\\bigr)}$$'],
      detail: [
        ['为什么必须重建：WCA 导出里的 ranks_single / ranks_average 只有**导出当日**的快照，没有历史排名序列。要算「保持了多久」只能从 results 逐条重建——某时刻的世界排名 = 所有人截至该时刻的最好成绩排序。做法是逐条扫描 PB 突破点、维护一个长度 10 的前十名单、名单一变就切段记时。',
          'Why a rebuild is required: the export only carries a snapshot of world rankings for the export date, with no historical series. Tenure can only be rebuilt from the raw results, where the ranking at any moment is the ordering of everyones best result up to that moment. The scan tracks personal-best improvements, maintains a top-ten list of length ten and cuts a segment whenever that list changes.'],
        ['名次函数取 r 的负一次幂：第 1 名是第 10 名的 10 倍，比主模型的衰减平缓得多 —— 长年第 5 与长年第 1 的差距不该被放大到十几倍。原始事实（世界前十总天数 d10、坐第一总天数 d1）同时保留，选手页可以直接看到这两个数字。',
          'The rank curve is the inverse first power, making first worth ten times tenth, much gentler than the main model, because a long-term fifth should not be a dozen times behind a long-term first. The raw facts, total days in the top ten and total days at number one, are kept as well and shown on the player page.'],
        ['方案 F（2026-10-25 拍板）：某项目某年**零人参赛**时，该年的席位一律不计分 —— 当年没有竞争者，那一年的「世界排名」只是小样本内部排序，不构成统治力。取消资格而不是打折，避免「没人参赛」被误读成「压过所有对手」。',
          'Rule F, decided on 2026-10-25: if an event had no competitors at all in a given year, seats in that year score nothing. With no rivals, the ranking for that year is only an ordering inside a tiny sample and cannot demonstrate dominance. It is voided rather than discounted so that absence of rivals is never read as beating them.'],
        ['口径边界：只统计正式成绩（DNF −1 / DNS −2 / 无成绩 0 一律剔除）；停办项目（脚拧 / 八板 / 十二板 / 旧规则多盲）的时间线封在停办日，否则「项目死了没人挑战」会白赚十几年席位；多盲成绩是编码值，先解码成 cost 再比较；被取消的赛事不计入。',
          'Boundaries: only valid results count, with DNF, DNS and empty results dropped. Retired events have their timeline frozen at the retirement date, otherwise a dead event would hand out a decade of free tenure. Multiblind results are decoded before comparison, and cancelled competitions are ignored.']
      ]
    },
    {
      id: 'm5', h: ['M5 · 纪录比（权重 6%）', 'M5 · WR ratio (6%)'], g: 'm5', ex: 5,
      simple: ['唯一用「绝对刻度」的维度：你的最好成绩离世界纪录有多近。每个项目按 k = 100 × WR ÷ PB 打分，世界纪录本人 100 分、慢一倍 50 分；17 个现役项目等权平均，没打过的项目记 0。',
        'The only dimension on an absolute scale: how close your personal best is to the world record. Each event scores k = 100 x WR / PB, so the WR holder gets 100 and twice as slow gets 50. The 17 active events are averaged equally and events you never entered count as zero.'],
      f: ['$$K=\\frac{1}{17}\\sum_{e=1}^{17}k_{e},\\qquad k_{e}=100\\times\\frac{WR_{e}}{PB_{e}},\\qquad s_{5}=10\\,K$$'],
      detail: [
        ['选轨与参考站一致：多盲 / 四盲 / 五盲只有单次榜 → 取单次；三盲 / 最少步 → 单次与平均取较优；其余 12 项 → 取平均。站点切到「单次 / 平均」时用对应轨重算，但分母始终是 17 个现役项目，缺项记 0，避免少打几个项目反而把平均分抬高。',
          'Track selection follows the reference board: multiblind, four-blind and five-blind use single, three-blind and fewest-moves take the better of single and average, and the other twelve use average. Switching the site to single or average recomputes from that track, while the denominator stays at 17 active events so missing events cannot inflate the mean.'],
        ['k 是相对世界纪录的绝对刻度，不按本站榜首归一。站点分 s5 = 10 × K（整维满分 1000），所以显示值除以 10 就是官方 0–100 的 Kinch 值，可以直接和参考站核对。',
          'k is absolute relative to the world record and is not normalised against the site leader. The site score is s5 = 10 x K with a full mark of 1000, so dividing by ten reproduces the official 0 to 100 Kinch value and can be checked against the reference board.'],
        ['数字对不上先看快照时点：本站用 2026-10-15 的导出，比参考站新约 10 个月，期间世界纪录与个人最好成绩都在动，逐项 k 有升有降，合计差 1 分左右是正常的。曾用三套选轨（全单次 / 全平均 / 两轨取优）反算，没有任何一套能复现参考站的历史数值，说明主因不是选轨而是时间差。',
          'When numbers disagree, check the snapshot date first: this site uses the 2026-10-15 export, about ten months newer than the reference, during which world records and personal bests both moved, so per-event k rises and falls and a gap of about one point in total is expected. Three alternative track policies were tested against the reference figures and none reproduced them, which points at the time gap rather than the track rule.'],
        ['权重只有 1%，因为它是截面快照：只反映「现在离纪录多近」，不带任何历史信息，与 M1（守了多久）、M6（推得多远）信息重叠最少但厚度也最薄。默认权重下它的实际加权贡献约为全站 23.9%、前 1000 名 2.3%、前 100 名 0.7%。',
          'Its weight is only 1 percent because it is a cross-section: it says how close you are right now, carries no history, and is the thinnest of the six. Under the default weights its actual weighted contribution is about 23.9 percent site-wide, 2.3 percent inside the top 1000 and 0.7 percent inside the top 100.']
      ],
      link: ['https://wca.cuber.pro/', 'Kinch 参考榜：wca.cuber.pro']
    },
    {
      id: 'm6', h: ['M6 · 突破幅度（权重 8%）', 'M6 · Breakthrough margin (8%)'], g: 'm6', ex: 6,
      simple: ['每次刷新世界纪录，你究竟把人类前沿往前推了多远。只看相对幅度：从 5.00 打到 4.00 是把极限推远 22%，从 4.00 打到 3.90 只有 2.5%。并且按同时代难度归一——早期随便一推就是大幅度的时代，不该天然占便宜。',
        'How far each world record pushed the frontier. Only the relative margin counts: 5.00 to 4.00 is 22 percent while 4.00 to 3.90 is 2.5 percent. It is then normalised by the typical margin of its own era, so an age of easy gains does not get a free head start.'],
      f: ['$$M_{6}=\\sum_{i}\\min\\!\\left(\\frac{\\text{rawNorm}_{i}}{\\text{eraMedian}},\\;5\\right),\\qquad \\text{rawNorm}_{i}=\\frac{\\min\\bigl(\\ln\\frac{v_{\\text{前}}}{v_{\\text{后}}},0.5\\bigr)}{\\text{ref}_{i}}$$',
        '$$\\text{ref}_{i}=\\text{同一事件此前 WR 刷新增益的滚动中位数},\\qquad \\text{eraMedian}=\\text{5 年纪元中位数}$$'],
      detail: [
        ['两步归一。第一步除以「该事件在此之前的典型增益」：同一项目里，把 4x4 从 30 秒推到 25 秒与把三阶从 6 秒推到 5 秒显然不是同一件事，除以各自的历史典型值后才有可比性；首条刷新没有历史基准，记中性 1 单位。第二步按 5 年纪元回中：把该纪元的 rawNorm 中位数找出来再除一次，于是**任一纪元的典型一次刷新都约等于 1 单位**。',
          'Two normalisations. First divide by the typical gain of that same event before this moment, because pushing a 4x4 from 30 to 25 seconds is not the same act as pushing a 3x3 from 6 to 5, and only the ratio to their own histories is comparable; the earliest refresh has no history and gets a neutral unit. Then re-centre by five-year era, dividing by the era median so that a typical refresh in any era is worth about one unit.'],
        ['这就是 2026-10-31「时代平权」升级要解决的问题：原口径直接累加 ln(前值/新值)，早期纪录密度低、提升空间大，后期选手即便打出更硬核的推进也会被清零。平权之后，同一份增益在不同年代得到相近的分数。',
          'This is what the 2026-10-31 era-equalisation addressed: the raw sum of log ratios let low-density early years with huge headroom dominate, while later competitors were flattened even when their gains were technically harder. After equalisation the same gain scores similarly in different decades.'],
        ['两处截顶：单次增益先截在 0.5（约 65% 的幅度），防止一条链条断裂或早期粗糙记录造成的假增益；归一后 finalNorm 再截在 5，防止某个极端事件一家独大。自我刷新同样计分，不做人数或时代之外的额外折算 —— 这是「高度类」指标，不该被环境稀释。',
          'Two caps: a single gain is first capped at 0.5, about a 65 percent margin, to absorb broken chains and rough early records; after normalisation the value is capped again at 5 so that one extreme event cannot dominate. Self-refreshes count too, with no further discount, because this is a height metric rather than an environment metric.'],
        ['成绩统一折成「越小越强」后再取对数比：time 用厘秒，number 用于最少步（步数即成本），multi 先解码成 cost = (99 − 差) × 100000 + 秒。只统计 WR 链条，不涉 CR/NR —— 国家纪录的领先幅度受本国人数影响太大，放进「人类前沿」会被稀释。',
          'All results are folded into a smaller-is-stronger scale before the log ratio: centiseconds for time, moves for fewest-moves, and multiblind decoded to a cost of (99 minus solved difference) times 100000 plus seconds. Only world record chains count; continental and national margins depend too much on domestic depth to belong on a human-frontier scale.']
      ]
    },
    {
      id: 'weights', h: ['维度权重与合成', 'Dimension weights'], g: 'weights', ex: 'w',
      simple: ['权重由「信息量 + 抗刷分 + 覆盖度」三条原则确定：M1 是主币（45%），M3 次之（20%，只覆盖锦标赛但含金量高），M2 与 M4 并列（各 15%），M6 因为只有 281 人能得分压到 4%，M5 是纯截面快照给最低的 1%。六者之和恒为 1，可在页面顶部实时调整。',
        'Weights follow three principles: information content, resistance to farming and coverage. M1 is the main coin at 45 percent, M3 next at 20 percent since it is narrow but dense, M2 and M4 tie at 15 percent, M6 is cut to 4 percent because only 281 players score at all, and M5 gets the floor of 1 percent as a pure cross-section. They always sum to one and are adjustable at the top of this page.'],
      f: ['$$t=0.42\\,s_{M1}+0.10\\,s_{M3}+0.20\\,s_{M2}+0.14\\,s_{M4}+0.08\\,s_{M6}+0.06\\,s_{M5}$$'],
      detail: [
        ['改权重时其余各维按原比例自动缩放，合计恒为 100%，所以「把 M1 调到 60%」不会把别的维度压成 0，只会等比压缩。顶部页面还提供几套预设（默认 / 平均 / 偏纪录 / 偏大赛），可直接对比同一批选手在不同取向下的名次变化。',
          'Adjusting one weight rescales the others proportionally so the sum stays at 100 percent, which means raising M1 to 60 percent compresses the rest rather than zeroing them. Several presets are provided so the same players can be compared under different priorities.'],
        ['相关性处置：M1 × M6 = 0.769、M1 × M4 = 0.732 是仅有的两对超标相关，都是语义近邻且分年代桶内不降，判为真实机制。处置方式是「标注 + 权重压制」（M6 只有 4%），而不是合并维度 —— 合并会丢掉「守得久」与「推得远」的区别。',
          'On correlation: M1 x M6 at 0.769 and M1 x M4 at 0.732 are the only pairs above threshold, both semantic neighbours that stay correlated inside decade buckets, so they are treated as real mechanisms. The response is to document them and discount by weight rather than merge the dimensions, since merging would erase the difference between holding and pushing.'],
        ['合成公式是全站唯一的总分口径，选手页、时间轴、竞速图、国家榜用的都是它重算出来的结果，不存在「另一套隐藏公式」。改动会立刻反映到所有榜单。',
          'This is the only total used anywhere: player pages, the timeline, the race chart and the country board all recompute from it, so there is no hidden second formula. Any change shows up on every board at once.']
      ]
    },
    {
      id: 'uncertainty', h: ['不确定度与敏感性', 'Uncertainty'], g: null, ex: 'u',
      simple: ['模型里有若干主观设定的参数。那就要问：换一套同样讲得通的主观设定，榜单会不会大变？做法是把参数在「同样合理」的区间内扰动、反复重算，看名次抖不抖。',
        'Several parameters are subjective, so the real question is whether an equally defensible alternative would reshuffle the board. Parameters are perturbed inside equally reasonable ranges and the model is recomputed repeatedly.'],
      f: ['$$\\Pr(\\text{rank}_{i}\\le 10)\\ \\text{由多次重抽样的经验分布给出}$$'],
      detail: [
        ['「第 1 名在绝大多数重算里不变」意味着结论硬；「第 7、8 名在近半数重算里互换」意味着这个名次差不可信，本质只是参数选择的产物。这相当于给榜单加一根误差棒。',
          'If the leader survives almost every rerun the conclusion is hard; if seventh and eighth swap in nearly half of them, that gap is an artefact of parameter choice. The result is effectively an error bar for the ranking.'],
        ['页面上的「权重敏感性」图扫描 M1 权重 0.05 到 0.55，其余五维等比缩放：曲线越平，说明榜首对「纪录到底该占多重」越不敏感。',
          'The weight-sensitivity chart sweeps the M1 weight from 0.05 to 0.55 while scaling the rest proportionally: the flatter the curve, the less the leader depends on how much records should weigh.']
      ]
    },
    {
      id: 'dataprep', h: ['数据口径与边界', 'Data conventions'], g: null, ex: 'd',
      simple: ['数据源为 WCA 官方数据库导出（TSV 永久链接）。锦标赛识别直接用官方 championships 表，不靠比赛名猜测；旧规则多盲可从数值编码自动判别；纪录历史没有现成表，需要从 results 逐条重建。',
        'The source is the official WCA export as a permanent TSV link. Championships come from the official table rather than guesswork on competition names, old-style multiblind is detected from its numeric encoding, and record history has to be rebuilt from the raw results.'],
      f: ['$$\\text{old MBLD}=1SSAATTTTT\\ (\\ge10^{10}),\\qquad \\text{new MBLD}=0DDTTTTTMM\\ (<10^{10})$$'],
      detail: [
        ['数值约定：−1 为 DNF，−2 为 DNS，0 为无成绩；time 单位为厘秒；number 用于最少步；multi 用于多盲。所有维度在比较前都先折成「越小越强」的同一方向。',
          'Conventions: -1 is DNF, -2 is DNS and 0 means no result. Time is in centiseconds, number is used for fewest moves and multi for multiblind. Every dimension folds results into a smaller-is-stronger direction before comparing.'],
        ['纪录历史需按日期逐条滚动求最小值来重建 WR / CR / NR 时间轴；国家与洲的归属按成绩发生当时确定，而不是按今天的现籍。这条规则同时决定了 M1 的归属、M3 的判定范围和 M4 的排名重建。',
          'Record timelines are rebuilt by scanning results chronologically for running minima at world, continental and national scope. Country and continent follow the time of the result rather than current nationality, a rule that drives M1 attribution, M3 scope and the M4 rebuild alike.']
      ]
    }
  ];
  P.model = function (state) {
    const en = t.isEn();
    const secId = state.mdSection || (MD[0] && MD[0].id) || 'overview';
    /* 参数设置页的二级导航：本页（参数/原理）↔ 六维分数细则子页面。
       P.sixdimSubTabs 由 pages-sixdim.js 提供；冒烟环境未加载该文件时优雅降级为空。 */
    let h = P.sixdimSubTabs ? P.sixdimSubTabs('doc') : '';
    h += '<div class="page-head reveal"><h1>' + esc(t('md.title')) + '</h1><p class="sub">' + esc(t('md.sub')) + '</p></div>';

    /* 六维权重 / 六维名称：被下方的「六维占比自定义」与「预设」复用，必须在使用前定义。
       注意：原先附带的「总分口径（现行）」卡片已按需求删除，这里只保留两个常量声明。 */
    const SW = (P.util.sixW && P.util.sixW()) || (M.meta && M.meta.sixWeights) || { m1: 0.42, m2: 0.20, m3: 0.10, m4: 0.14, m5: 0.06, m6: 0.08 };
    const SN = (M.meta && M.meta.sixNames) || { m1: '纪录持有', m2: '领奖台', m3: '大赛表现', m4: '统治力', m5: '纪录比', m6: '突破幅度' };

    /* ---- 六维占比自定义（2026-11-05 第十四轮重排） ----
       前几版依次是「六根竖柱拖动」→「六条横向滑杆 + 数字框」，
       用户反馈滑杆太占地方、也不好看。现在改成卡片式：
         · 顶部一条「堆叠总览条」，六段按各自权重占宽，占比一眼可读；
         · 下面 3×2 的卡片网格，每张卡是「色点 + 名称 + −/数字/+ + 细进度条」，
           高度只有原来一半，也没有滑杆那种「可拖区域」;
         · 改任一维时，其余五维按原比例缩放，六维合计恒为 100%；
           步进按钮一次 ±1%，数字框可直接输入（精确到 0.1%）。
       整页顺序：六维权重 → 模型说明（目录）→ 模块配色。 */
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
       2026-11-04 晚：国家配色整块删除（用户要求），只保留六维模块配色，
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
    x = x.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    x = x.replace(/`([^`]+)`/g, '<code>$1</code>');
    return x;
  }
  /* ============ Feliks 算分实例（2026-11-30 第三版：逐维拆分 + 全项展开） ============
     需求演进：
       · 11-29 在总览下方集中展示 M1–M6 算例 → 11-30 用户要求「分散到各个维度里面，
         总览仅保留对六维各个分项分再加权计算的总分」；
       · 「其余 N 项」合并被否决 —— 17 现役 + 1 停办全部逐项展开写全；
       · 「维度权重与合成 / 不确定度与敏感性 / 数据口径与边界」三章也要有具体计算；
       · 每个系数与数字写清来源（rank → κ → v/v* → 贡献，逐列成表）。
     数据源：etl/score/sixdim_by_event.tsv.gz（2026-11-05 交付快照）。每行
       [项目id, 中文名, 英文名, rank, κ, v/v*, 贡献]（M5 为 [.., k_e, 贡献]），
     κ = 10/rank（停办项按 retiredRank=190 再 ×0.85）。
     冒烟脚本会从交付表重算求和并逐串比对 —— 手改这里的数字必然报错。 */
  const FX_TOT = { 1: 1992.432, 2: 2058.2465, 3: 2699.7213, 4: 2072.8286, 5: 524.7813, 6: 2212.8992 };
  const FX_DIMS = {
    1: [
      ['333', '3×3', '3x3', 10, 1.000000, 1.000000, 1000.0000],
      ['222', '2×2', '2x2', 20, 0.500000, 0.290275, 145.1374],
      ['444', '4×4', '4x4', 30, 0.333333, 0.741579, 247.1929],
      ['555', '5×5', '5x5', 40, 0.250000, 1.000000, 250.0000],
      ['666', '6×6', '6x6', 50, 0.200000, 0.636892, 127.3784],
      ['777', '7×7', '7x7', 60, 0.166667, 0.745600, 124.2667],
      ['333bf', '三盲', '3BLD', 70, 0.142857, 0.000208, 0.0297],
      ['333fm', '最少步', 'FMC', 80, 0.125000, 0.005846, 0.7308],
      ['333oh', '3×3 单手', '3x3 OH', 90, 0.111111, 0.829525, 92.1694],
      ['clock', '魔表', 'Clock', 110, 0.090909, 0.001474, 0.1340],
      ['minx', '五魔', 'Mega', 120, 0.083333, 0.008352, 0.6960],
      ['pyram', '金字塔', 'Pyra', 130, 0.076923, 0.002383, 0.1833],
      ['skewb', '斜转', 'Skewb', 140, 0.071429, 0.000000, 0.0000],
      ['sq1', 'SQ1', 'SQ1', 150, 0.066667, 0.003136, 0.2091],
      ['444bf', '四盲', '4BLD', 160, 0.062500, 0.068010, 4.2506],
      ['555bf', '五盲', '5BLD', 170, 0.058824, 0.000000, 0.0000],
      ['333mbf', '多盲', 'MBLD', 180, 0.055556, 0.000765, 0.0425],
      ['magic', '魔板', 'Magic', 997, 0.044737, 0.000253, 0.0113]
    ],
    2: [
      ['333', '3×3', '3x3', 10, 1.000000, 0.919122, 919.1224],
      ['222', '2×2', '2x2', 20, 0.500000, 0.608396, 304.1982],
      ['444', '4×4', '4x4', 30, 0.333333, 0.518849, 172.9496],
      ['555', '5×5', '5x5', 40, 0.250000, 0.938861, 234.7153],
      ['666', '6×6', '6x6', 50, 0.200000, 0.623668, 124.7337],
      ['777', '7×7', '7x7', 60, 0.166667, 0.656935, 109.4891],
      ['333bf', '三盲', '3BLD', 70, 0.142857, 0.078089, 11.1556],
      ['333fm', '最少步', 'FMC', 80, 0.125000, 0.125258, 15.6572],
      ['333oh', '3×3 单手', '3x3 OH', 90, 0.111111, 0.678779, 75.4199],
      ['clock', '魔表', 'Clock', 110, 0.090909, 0.009173, 0.8339],
      ['minx', '五魔', 'Mega', 120, 0.083333, 0.783346, 65.2788],
      ['pyram', '金字塔', 'Pyra', 130, 0.076923, 0.098944, 7.6111],
      ['skewb', '斜转', 'Skewb', 140, 0.071429, 0.009401, 0.6715],
      ['sq1', 'SQ1', 'SQ1', 150, 0.066667, 0.095344, 6.3563],
      ['444bf', '四盲', '4BLD', 160, 0.062500, 0.037154, 2.3221],
      ['555bf', '五盲', '5BLD', 170, 0.058824, 0.015773, 0.9278],
      ['333mbf', '多盲', 'MBLD', 180, 0.055556, 0.103023, 5.7235],
      ['magic', '魔板', 'Magic', 997, 0.044737, 0.024148, 1.0803]
    ],
    3: [
      ['333', '3×3', '3x3', 10, 1.000000, 1.000000, 1000.0000],
      ['222', '2×2', '2x2', 20, 0.500000, 0.807690, 403.8449],
      ['444', '4×4', '4x4', 30, 0.333333, 1.000000, 333.3333],
      ['555', '5×5', '5x5', 40, 0.250000, 1.000000, 250.0000],
      ['666', '6×6', '6x6', 50, 0.200000, 1.000000, 200.0000],
      ['777', '7×7', '7x7', 60, 0.166667, 1.000000, 166.6667],
      ['333bf', '三盲', '3BLD', 70, 0.142857, 0.076146, 10.8780],
      ['333fm', '最少步', 'FMC', 80, 0.125000, 0.613356, 76.6695],
      ['333oh', '3×3 单手', '3x3 OH', 90, 0.111111, 1.000000, 111.1111],
      ['clock', '魔表', 'Clock', 110, 0.090909, 0.335443, 30.4948],
      ['minx', '五魔', 'Mega', 120, 0.083333, 0.904936, 75.4113],
      ['pyram', '金字塔', 'Pyra', 130, 0.076923, 0.237078, 18.2368],
      ['skewb', '斜转', 'Skewb', 140, 0.071429, 0.000000, 0.0000],
      ['sq1', 'SQ1', 'SQ1', 150, 0.066667, 0.346125, 23.0750],
      ['444bf', '四盲', '4BLD', 160, 0.062500, 0.000000, 0.0000],
      ['555bf', '五盲', '5BLD', 170, 0.058824, 0.000000, 0.0000],
      ['333mbf', '多盲', 'MBLD', 180, 0.055556, 0.000000, 0.0000],
      ['magic', '魔板', 'Magic', 997, 0.044737, 0.000000, 0.0000]
    ],
    4: [
      ['333', '3×3', '3x3', 10, 1.000000, 1.000000, 1000.0000],
      ['222', '2×2', '2x2', 20, 0.500000, 0.360500, 180.2498],
      ['444', '4×4', '4x4', 30, 0.333333, 0.808559, 269.5196],
      ['555', '5×5', '5x5', 40, 0.250000, 1.000000, 250.0000],
      ['666', '6×6', '6x6', 50, 0.200000, 0.667276, 133.4552],
      ['777', '7×7', '7x7', 60, 0.166667, 0.654820, 109.1367],
      ['333bf', '三盲', '3BLD', 70, 0.142857, 0.000000, 0.0000],
      ['333fm', '最少步', 'FMC', 80, 0.125000, 0.001843, 0.2304],
      ['333oh', '3×3 单手', '3x3 OH', 90, 0.111111, 0.960870, 106.7633],
      ['clock', '魔表', 'Clock', 110, 0.090909, 0.000000, 0.0000],
      ['minx', '五魔', 'Mega', 120, 0.083333, 0.226489, 18.8741],
      ['pyram', '金字塔', 'Pyra', 130, 0.076923, 0.000000, 0.0000],
      ['skewb', '斜转', 'Skewb', 140, 0.071429, 0.000874, 0.0624],
      ['sq1', 'SQ1', 'SQ1', 150, 0.066667, 0.000000, 0.0000],
      ['444bf', '四盲', '4BLD', 160, 0.062500, 0.072594, 4.5371],
      ['555bf', '五盲', '5BLD', 170, 0.058824, 0.000000, 0.0000],
      ['333mbf', '多盲', 'MBLD', 180, 0.055556, 0.000000, 0.0000],
      ['magic', '魔板', 'Magic', 997, 0.044737, 0.000000, 0.0000]
    ],
    6: [
      ['333', '3×3', '3x3', 10, 1.000000, 1.000000, 1000.0000],
      ['222', '2×2', '2x2', 20, 0.500000, 0.683718, 341.8589],
      ['444', '4×4', '4x4', 30, 0.333333, 0.610840, 203.6133],
      ['555', '5×5', '5x5', 40, 0.250000, 1.000000, 250.0000],
      ['666', '6×6', '6x6', 50, 0.200000, 0.872652, 174.5303],
      ['777', '7×7', '7x7', 60, 0.166667, 0.761463, 126.9105],
      ['333bf', '三盲', '3BLD', 70, 0.142857, 0.000000, 0.0000],
      ['333fm', '最少步', 'FMC', 80, 0.125000, 0.000000, 0.0000],
      ['333oh', '3×3 单手', '3x3 OH', 90, 0.111111, 1.000000, 111.1111],
      ['clock', '魔表', 'Clock', 110, 0.090909, 0.000000, 0.0000],
      ['minx', '五魔', 'Mega', 120, 0.083333, 0.000000, 0.0000],
      ['pyram', '金字塔', 'Pyra', 130, 0.076923, 0.000000, 0.0000],
      ['skewb', '斜转', 'Skewb', 140, 0.071429, 0.000000, 0.0000],
      ['sq1', 'SQ1', 'SQ1', 150, 0.066667, 0.000000, 0.0000],
      ['444bf', '四盲', '4BLD', 160, 0.062500, 0.078000, 4.8750],
      ['555bf', '五盲', '5BLD', 170, 0.058824, 0.000000, 0.0000],
      ['333mbf', '多盲', 'MBLD', 180, 0.055556, 0.000000, 0.0000],
      ['magic', '魔板', 'Magic', 997, 0.044737, 0.000000, 0.0000]
    ],
    5: [
      ['333', '3×3', '3x3', 10, 63.4721, 37.3365],
      ['222', '2×2', '2x2', 20, 59.3103, 34.8884],
      ['444', '4×4', '4x4', 30, 86.0455, 50.6150],
      ['555', '5×5', '5x5', 40, 82.7681, 48.6871],
      ['666', '6×6', '6x6', 50, 83.5047, 49.1204],
      ['777', '7×7', '7x7', 60, 84.5347, 49.7263],
      ['333bf', '三盲', '3BLD', 70, 33.6340, 19.7847],
      ['333fm', '最少步', 'FMC', 80, 69.5207, 40.8945],
      ['333oh', '3×3 单手', '3x3 OH', 90, 72.8125, 42.8309],
      ['clock', '魔表', 'Clock', 110, 18.1356, 10.6680],
      ['minx', '五魔', 'Mega', 120, 63.8472, 37.5572],
      ['pyram', '金字塔', 'Pyra', 130, 27.1429, 15.9664],
      ['skewb', '斜转', 'Skewb', 140, 26.9685, 15.8638],
      ['sq1', 'SQ1', 'SQ1', 150, 36.8045, 21.6497],
      ['444bf', '四盲', '4BLD', 160, 23.8568, 14.0334],
      ['555bf', '五盲', '5BLD', 170, 16.5629, 9.7429],
      ['333mbf', '多盲', 'MBLD', 180, 43.2077, 25.4163],
      ['magic', '魔板', 'Magic', 997, 0.0000, 0.0000]
    ]
  };
  /* M5 选轨（与 M5 章节「选轨与参考站一致」同源）：多盲/四盲/五盲只有单次榜 → 单次；
     三盲/最少步 → 单次与平均取优；其余 12 项 → 平均。 */
  const FX_TRACK = { '333bf': '取优', '333fm': '取优', '333mbf': '单次', '444bf': '单次', '555bf': '单次' };
  /* 预设权重下的 Feliks 总分（由交付表 s_d × 权重直接算出，冒烟脚本会复核）。 */
  const FX_PRESETS = [
    ['默认（定稿权重）', 'Default weights', '42 / 20 / 10 / 14 / 6 / 8', 2017.16],
    ['纪录持有优先', 'Record ownership first', '55 / 15 / 8 / 10 / 4 / 8', 2025.86],
    ['领奖台优先', 'Podiums first', '22 / 36 / 12 / 14 / 8 / 8', 2012.48],
    ['统治力优先', 'Dominance first', '20 / 18 / 8 / 34 / 12 / 8', 1929.72],
    ['均衡型', 'Balanced', '18 / 18 / 16 / 16 / 16 / 16', 1930.76],
    ['六维平均', 'Even', '1/6 × 6', 1926.82]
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
      '<th scope="col" class="num">κ = 10/rank</th><th scope="col" class="num">v / v*</th>' +
      '<th scope="col" class="num">' + esc(en ? 'Contribution = 1000·κ·(v/v*)' : '贡献 = 1000·κ·(v/v*)') + '</th></tr></thead><tbody>';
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
      '<th scope="col" class="num">k = 100·WR/PB</th><th scope="col" class="num">' + esc(en ? 'Contribution = (10/17)·k' : '贡献 = (10/17)·k') + '</th></tr></thead><tbody>';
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
     以 4×4 为例：Feliks 原始 6.0665、该项目榜首 2012PARK03 为 8.1805 → 74.16%，
     再乘 κ=10/30 与 1000 得贡献 247.19。数字来自 M1_facts.tsv，冒烟脚本会重算核对。 */
  function fxVVStarNote(en) {
    return '<div class="md-ex-note">' +
      '<b>' + esc(en ? 'How to read v / v*' : '怎么读 v / v* 这一列') + '</b>' +
      '<p>' + mdInline(en
        ? 'v is the raw score in that event (M1 = weighted days held outright); v* is the highest raw score of that event under the same scope (the field leader). So v/v* is the share of the leader the player reached — it is **not** a win rate, and it is computed per event, not across the whole dimension.'
        : 'v 是选手在该项目上的原始积分（M1 即独占纪录的加权天数积分）；v* 是同口径下该项目的全场最高原始积分（榜首）。所以 v/v* 表示选手「达到榜首的百分之几」——它**不是**胜率，也不是跨项目平均，而是逐项目算的。') + '</p>' +
      '<p>' + mdInline(en
        ? 'Take 4×4: Feliks raw = 6.0665, the event leader 2012PARK03 raw = 8.1805, so v/v* = 6.0665 / 8.1805 = 74.16%. The contribution column then is 1000 × (10/30) × 0.7416 = 247.19. The 3×3 shows 100% because Feliks is the 3×3 leader.'
        : '以 4×4 为例：Feliks 原始积分 6.0665，该项目榜首 2012PARK03 为 8.1805，故 v/v* = 6.0665 ÷ 8.1805 = 74.16%；再乘 κ = 10/30、再乘 1000，就是表里的贡献 247.19。3×3 显示 100%，是因为 3×3 的榜首正是 Feliks 本人。') + '</p>' +
      '</div>';
  }
  /* 单维算例块（挂在 M1–M6 各章正文下方） */
  function feliksDim(en, dn) {
    const V = {
      1: en ? 'v = weighted days held outright (run length × tier price × field density × era)'
            : 'v = 独占纪录的加权天数（段长 × 级别价 × 密度 × 时代）',
      2: en ? 'v = final placing score (1 / 0.6 / 0.4 × tier price × density × era)'
            : 'v = 决赛名次分（1 / 0.6 / 0.4 × 赛事级别价 × 密度 × 时代）',
      3: en ? 'v = record bonus (WR/CR/NR × worlds / continental / national, once per track)'
            : 'v = 破纪录计分（WR/CR/NR × 世锦/洲锦/国锦，单次与平均各计一次）',
      4: en ? 'v = time integrated inside the world top ten (rank weighted r⁻¹, era factor)'
            : 'v = 坐世界前十的时间积分（名次按 r⁻¹ 加权 × 时代折算）',
      6: en ? 'v = frontier push (ln(prev/next) ÷ typical gain ÷ era median, capped at 5)'
            : 'v = 前沿推进量（ln(前/后) ÷ 该事件典型增益 ÷ 纪元中位数，截顶 5）'
    };
    let h = '<div class="md-ex">';
    h += '<div class="md-ex-head"><span class="md-ex-tag">' + esc(en ? 'Worked example' : '算分实例') + '</span>' +
      '<h3>' + esc(en ? 'Feliks Zemdegs · M' + dn + ' = ' + fx2(FX_TOT[dn]) : 'Feliks Zemdegs · M' + dn + ' = ' + fx2(FX_TOT[dn])) + '</h3></div>';
    if (dn !== 5) {
      h += '<p class="md-ex-lead">' + esc(en
        ? 'Scope: full field, combined track, as-of 2026, all genders. κ = 10/rank from the official WCA event order (retired Magic uses rank band 190 then ×0.85); v* is the field leader of this event under the same scope; contribution = 1000 × κ × (v/v*). ' + V[dn]
        : '口径：全量 · 合计轨 · as-of 2026 · 不筛性别。κ = 10 ÷ rank，rank 取 WCA 官方项目序位（停办的魔板按 190 档再 ×0.85）；v* 是同口径下该项目的全场榜首值；贡献 = 1000 × κ × (v/v*)。' + V[dn]) + '</p>';
      h += '<div class="md-ex-eq">' + fxDimEq(dn, en) + '</div>';
      h += '<div class="md-ex-hint">' + (en
        ? 'Substitute event by event — each row below is 1000 × κ × (v / v*), and all ' + FX_DIMS[dn].length + ' rows add up to '
        : '逐项代入 → 下表每一行就是 1000 × κ × (v / v*)，' + FX_DIMS[dn].length + ' 行相加正好等于 ') +
        '<b>' + fx2(FX_TOT[dn]) + '</b>' + (en ? '. Bars are scaled to the largest event.' : '。横条长度按该项占最大项的比例绘制。') + '</div>';
      h += fxDimTable(dn, en);
      if (dn === 1) h += fxVVStarNote(en);
    } else {
      const SUMK = fx2(FX_TOT[5] * 1.7);
      h += '<p class="md-ex-lead">' + esc(en
        ? 'M5 does not normalise against the field leader: it uses the absolute Kinch scale k = 100 × WR ÷ PB (track per the table below), averaged equally over the 17 active events and ×10. Retired Magic is excluded from the mean.'
        : 'M5 不按榜首归一，用 Kinch 绝对刻度：k = 100 × WR ÷ PB（选轨见下表），17 个现役项目等权平均后 ×10；魔板已停办，不计入均值。') + '</p>';
      h += '<div class="md-ex-eq">$$s_{5}=10K,\\qquad K=\\frac{1}{17}\\sum_{e=1}^{17}k_{e}=\\frac{' + SUMK + '}{17}=52.478,\\qquad s_{5}=10\\times52.478=524.78$$</div>';
      h += '<div class="md-ex-eq">$$' + (en ? '\\text{one event: }' : '\\text{单项目：}') + 'k_{3\\times3}=100\\times\\frac{\\text{WR}}{\\text{PB}}=63.47\\;\\Longrightarrow\\;s_{5,e}=\\frac{10}{17}\\times63.47=37.34$$</div>';
      h += '<div class="md-ex-hint">' + (en
        ? 'Substitute event by event — each row below is k = 100 × WR ÷ PB; the 17 active events average to '
        : '逐项代入 → 下表每行就是 k = 100 × WR ÷ PB，17 个现役项目等权平均得 ') +
        '<b>K = 52.478</b>' + (en ? ', then ×10. Bars are scaled to the largest event.' : '，再 ×10 就是 s₅。横条长度按该项占最大项的比例绘制。') + '</div>';
      h += fxM5Table(en);
    }
    return h;
  }
  /* 总览：只保留「六维分项分 → 加权合成总分」 */
  function feliksSum(en) {
    const LEAD_EQ = '$$t=\\sum_{d=1}^{6}w_{d}\\,s_{d},\\qquad \\sum_{d=1}^{6}w_{d}=1,\\qquad w=(\\underbrace{0.42}_{M1},\\underbrace{0.20}_{M2},\\underbrace{0.10}_{M3},\\underbrace{0.14}_{M4},\\underbrace{0.06}_{M5},\\underbrace{0.08}_{M6})$$';
    const SUM_EQ = ['$$\\begin{aligned}' +
      't&=\\sum_{d=1}^{6}w_{d}s_{d}\\\\' +
      '&=0.42\\times1992.43+0.20\\times2058.25+0.10\\times2699.72\\\\' +
      '&\\quad+0.14\\times2072.83+0.06\\times524.78+0.08\\times2212.90\\\\' +
      '&=836.82+411.65+269.97+290.20+31.49+177.03=\\mathbf{2017.16}' +
      '\\end{aligned}$$'];
    let h = '<div class="md-ex">';
    h += '<div class="md-ex-head"><span class="md-ex-tag">' + esc(en ? 'Worked example' : '算分实例') + '</span>' +
      '<h3>' + esc(en ? 'Feliks Zemdegs: composing 2017.16 from six dimension scores'
                        : 'Feliks Zemdegs：六维分项分 → 加权合成总分 2017.16') + '</h3></div>';
    h += '<p class="md-ex-lead">' + esc(en
      ? 'Scope: full field, all events, combined track, as-of 2026, default weights 42:20:10:14:6:8. The overview only composes: t is the weighted sum of the six dimension scores, nothing else. How each s_d accumulates from per-event contributions is worked out dimension by dimension in the M1–M6 chapters below (all 17 active events plus retired Magic, fully expanded); the weight, sensitivity and data-scope calculations live in their own chapters.'
      : '口径：全量 · 全部项目 · 合计轨 · as-of 2026 · 默认权重 42:20:10:14:6:8。总览只做合成这一件事：t 是六个维度分的加权和。每一维 s_d 内部怎么从逐项目贡献累加出来，在左侧目录 M1–M6 各章的「算分实例」里逐项展开（17 个现役项目 + 停办魔板全部写全）；权重、敏感性与口径本身的计算，分别在「维度权重与合成」「不确定度与敏感性」「数据口径与边界」三章。') + '</p>';
    h += '<div class="md-ex-eq md-ex-eq-lead">' + LEAD_EQ + '</div>';
    SUM_EQ.forEach(function (e) { h += '<div class="md-ex-eq">' + e + '</div>'; });
    h += '<div class="md-ex-step">' + esc(en ? 'Four cross-checks' : '四点校验') + '</div>';
    h += '<ul class="md-ex-list">' + (en ? [
      'The scale ceiling is 1000·Σκ = 3395.11, so 2017.16 means 59.4% of a fully-maxed six-dimension profile.',
      'M5 is absolute: s5 = 10K with K = (1/17)Σk, so 524.78 corresponds to K = 52.478%, which is 52.48 on the Kinch board (divide by ten).',
      'Adding the six raw scores (1992.43 + 2058.25 + 2699.72 + 2072.83 + 524.78 + 2212.90 = 11560.91) means nothing — t is the weighted sum, not the plain sum.',
      'Weights only recombine: raising M1 to 60% rescales the other five proportionally and changes t, but leaves every s_d untouched.'
    ] : [
      '刻度上限 = 1000·Σκ = 3395.11，2017.16 相当于把六维潜力用满了 59.4%。',
      'M5 是绝对刻度：`s5 = 10K`，`K = (1/17)Σk`，524.78 对应 K = 52.478%，除以 10 就是 Kinch 榜上的 52.48。',
      '六个维度分**直接相加**（1992.43 + 2058.25 + 2699.72 + 2072.83 + 524.78 + 2212.90 = 11560.91）没有意义——t 是加权和，不是求和。',
      '权重只重排合成：把 M1 调到 60%，其余五维等比缩放，t 会变、各维 `s_d` 不变。'
    ]).map(function (x) { return '<li>' + mdInline(x) + '</li>'; }).join('') + '</ul>';
    h += '</div>';
    return h;
  }
  /* 「维度权重与合成」章：同一套 s_d、六套权重 */
  function feliksWeights(en) {
    let h = '<div class="md-ex">';
    h += '<div class="md-ex-head"><span class="md-ex-tag">' + esc(en ? 'Worked example' : '算分实例') + '</span>' +
      '<h3>' + esc(en ? 'Feliks Zemdegs under six weight presets' : 'Feliks Zemdegs：同一套六维分、六套权重') + '</h3></div>';
    h += '<p class="md-ex-lead">' + esc(en
      ? 'The six dimension scores are fixed (1992.43 / 2058.25 / 2699.72 / 2072.83 / 524.78 / 2212.90); only the weights move. When one weight is edited the other five rescale proportionally so Σw stays 1 — no s_d is ever recomputed.'
      : '六个维度分固定不动（1992.43 / 2058.25 / 2699.72 / 2072.83 / 524.78 / 2212.90），动的只有权重。改任一维时其余五维按原比例缩放、Σw 恒为 1 —— 任何 s_d 都不会被重算。') + '</p>';
    h += '<div class="md-ex-tbwrap"><table class="md-ex-tb"><thead><tr>' +
      '<th scope="col">' + esc(en ? 'Preset' : '预设') + '</th><th scope="col">' + esc(en ? 'w (M1/M2/M3/M4/M5/M6, %)' : 'w（M1/M2/M3/M4/M5/M6，%）') + '</th><th scope="col">t</th></tr></thead><tbody>';
    FX_PRESETS.forEach(function (p) {
      h += '<tr><td>' + esc(en ? p[1] : p[0]) + '</td><td class="num">' + p[2] + '</td><td class="num"><b>' + U.fmt(p[3], 2) + '</b></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<ul class="md-ex-list">' + (en ? [
      'Spread across all six presets: 2025.86 − 1926.82 = 99.04 points, about 4.9% of t. Weights change the emphasis, not the facts.',
      'The default preset wins on this player, but every preset re-ranks the whole board — compare the same players under different presets from the chips at the top of this page.'
    ] : [
      '六套取向的极差 = 2025.86 − 1926.82 = 99.04 分，约为 t 的 4.9% —— 权重改变的是「取向」，不是事实。',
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
      ? 'The weight-sensitivity chart sweeps w(M1) from 0.05 to 0.55 while the other five weights rescale proportionally (Σw stays 1). For Feliks the sweep evaluates exactly to:'
      : '「权重敏感性」图把 M1 权重从 0.05 扫到 0.55，其余五维等比缩放（Σw 恒为 1）。对 Feliks，这条扫描线上的三个端点与中点是：') + '</p>';
    h += '<div class="md-ex-eq">$$t(w_{1})=w_{1}\\,s_{M1}+(1-w_{1})\\cdot\\frac{\\sum_{d\\ne1}w_{d}\\,s_{d}}{1-w_{M1}},\\qquad \\sum_{d\\ne1}w_{d}\\,s_{d}=1180.34$$</div>';
    h += '<div class="md-ex-eq">$$w_{1}=0.05\\Rightarrow2032.93,\\qquad w_{1}=0.42\\Rightarrow2017.16,\\qquad w_{1}=0.55\\Rightarrow2011.62$$</div>';
    h += '<ul class="md-ex-list">' + (en ? [
      'Total swing across the whole sweep: 2032.93 − 2011.62 = **21.31 points ≈ 1.1% of t** — the curve is nearly flat.',
      'The runner-up (Max Park, 1319.69) trails by 697 points, far wider than the 21-point swing, so the leader is insensitive to this subjective parameter. That is exactly what the weight-sensitivity chart is for: a ranking gap narrower than the sweep band would be an artefact, not a fact.'
    ] : [
      '整条扫描线的波幅 = 2032.93 − 2011.62 = **21.31 分，约为 t 的 1.1%** —— 曲线近乎水平。',
      '第 2 名（Max Park，1319.69）落后 697 分，远大于 21 分的波幅：榜首对「纪录到底该占多重」这个主观参数不敏感。这正是权重敏感性图的用途 —— 名次差若窄于扫描波幅，那只是参数选择的产物，不是事实。'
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
      'M5 track choice changes the input of k = 100×WR/PB: multiblind / 4BLD / 5BLD only have single boards (k = 43.21 / 23.86 / 16.56), 3BLD and FMC take the better of single and average (33.63 / 69.52), the other twelve use average (3x3: 100×3.681÷5.80 = 63.47).',
      'Retired events are priced out structurally: κ = 10/190 × 0.85 = 0.0447, so Magic contributes 1000×0.0447×0.000253 = **0.01 points** to M1 — a dead event can never be farmed.'
    ] : [
      '快照：WCA 官方导出 2026-10-15，交付表 2026-11-05 重建。算例口径 = 全量 · 合计轨 · as-of 2026 · 不筛性别 —— M1–M6 各章实例里的每个数字都严格按这个口径读取。',
      'M5 的选轨决定 k = 100×WR/PB 的输入：多盲 / 四盲 / 五盲只有单次榜（k = 43.21 / 23.86 / 16.56），三盲与最少步取单次/平均较优（33.63 / 69.52），其余 12 项用平均（3×3：100×3.681÷5.80 = 63.47）。',
      '停办项在结构上被定价封死：κ = 10/190 × 0.85 = 0.0447，魔板对 M1 的贡献 = 1000×0.0447×0.000253 = **0.01 分** —— 项目死了就刷不动。'
    ]).map(function (x) { return '<li>' + mdInline(x) + '</li>'; }).join('') + '</ul>';
    h += '<div class="md-ex-eq">$$\\kappa_{\\text{停办}}=\\frac{10}{190}\\times0.85=0.0447,\\qquad \\text{魔板}M_{1}=1000\\times0.0447\\times0.000253=0.01$$</div>';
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

  function mdSectionHtml(s, en, state) {
    const key = s.id;
    const detail = state.mdDetail && state.mdDetail[key] === 'detail';
    let h = '<section class="card reveal md-sec" id="md-' + s.id + '">';
    h += '<div class="md-sec-head"><span class="md-sec-ic">' + Ic.glyph('book') + '</span><h2>' + s.h[en ? 1 : 0] + '</h2></div>';
    h += '<div class="md-togglebar"><button class="btn md-tgl' + (detail ? '' : ' on') + '" data-mdtgl="simple">' + esc(t('md.simple')) + '</button>' +
      '<button class="btn md-tgl' + (detail ? ' on' : '') + '" data-mdtgl="detail">' + esc(t('md.detail')) + '</button></div>';
    h += '<div class="md-block md-simple"' + (detail ? ' hidden' : '') + '><p>' + mdInline(s.simple[en ? 1 : 0]) + '</p></div>';
    h += '<div class="md-block md-detail"' + (detail ? '' : ' hidden') + '>';
    (s.f || []).forEach(function (f) { h += '<div class="fml">' + f + '</div>'; });
    (s.detail || []).forEach(function (d) { h += '<p>' + mdInline(d[en ? 1 : 0]) + '</p>'; });
    if (s.warn) h += '<div class="warnbox"><b>' + esc(t('md.warn')) + '</b> ' + mdInline(s.warn[en ? 1 : 0]) + '</div>';
    h += '</div>';
    /* 2026-11-30：算例分散到各章 —— 总览只留加权合成（'sum'），
       M1–M6 各章挂自己的逐维展开（1–6），权重/敏感/口径三章各挂 'w'/'u'/'d'。 */
    if (s.ex) h += feliksExample(en, s.ex);
    /* 外部参考链接（目前只有 M5 的 Kinch 参考榜）：opt-in，只有章节自己声明才渲染 */
    if (s.link) {
      h += '<p class="md-ext"><a href="' + esc(s.link[0]) + '" target="_blank" rel="noopener">' +
        esc(s.link[1]) + ' ↗</a></p>';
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
