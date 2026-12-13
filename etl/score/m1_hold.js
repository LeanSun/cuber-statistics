'use strict';
/* =============================================================================
 * M1-F2 · 纪录持有价值（纯持有版 · r 分量已剥离）
 * -----------------------------------------------------------------------------
 * 2026-10-25 解封改造（M1-F1 → M1-F2）：
 *
 *   用户拍板：六维引入 M6-F2「领先幅度」（gain=ln(前值/现值) 单独成维）后，
 *   M1 里的 r 分量（min(G/G_ref,3)）与 M6-F2 是同一份数学，必须剥离避免双计。
 *
 *   M1-F2 = Σ_段 [ min(T,30年)/365 × V_L × ρ_s × f_L × w_e ]      ← r ≡ 1
 *     T   = 本人持有到被别人打破的天数（CAP_DAYS_V2=30 年封顶）
 *     V_L = WR 1.0 / CR 0.4 / NR 0.15
 *     ρ_s = 级别属地竞争密度（★ 2026-10-26 方案 B：按年，见 §ρ 口径）
 *     f_L = 持有区间时代折算均值（沿用 M1-F1 的 2026-10-24 保留决定）
 *     w_e = EV_WEIGHT_V2
 *
 *   ★ 2026-10-26 用户拍板（方案 B）：ρ 从「当期快照比」改为「按年竞争密度」。
 *     理由：数据每周从 WCA 官网更新，全站人数只增不减 —— 旧口径的分母 R.total
 *     每期都变，会让**所有历史 CR/NR 分数**整体等比漂移（一次重建就漂 1.88 倍）。
 *     新口径分子分母同年取自同一池子，历史年份的 ρ 只受「该年之前注册的新增」影响，
 *     每周刷新几乎不动。详见 §ρ 口径 与 M1_封存_2026-10-24.md §F2c。
 *
 *   ★ 副作用（语义改善）：M1-F1 的「阶梯首段 r=0 不计分」边界随之消失 ——
 *     首段没有前值可比但持有是真实事件，纯持有口径下 Minh Thai 守 7,749 天正常得分。
 *
 *   r 分量（领先幅度）的归宿：M6-F2，见 m6_lead.js / M6_封存_2026-10-25.md
 *
 * 运行：node --max-old-space-size=8192 etl/score/m1_hold.js
 * 产出：etl/score/纪录分_纯持有.md / M1_hold_full.tsv
 * ============================================================================= */
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
global.window = {};
/* 数据包可换：js/data.js 是 CI 的「首屏精简包」（records 已下沉到 data_detail.js），
   本地重算 M1 必须用全量包（data/data.js，含 5,800+ 位选手的完整 records）。
   M1_DATA=data/data.js 指定即可，默认仍读站点包。 */
require(path.join(ROOT, process.env.M1_DATA || 'js/data.js'));
require(path.join(ROOT, 'js/roster.js'));
const CL = require(path.join(ROOT, 'js/calc.js'));
const M1 = require(path.join(ROOT, 'etl/score/m1.js'));
const RN = require(path.join(ROOT, 'etl/score/runs.js'));

const P = global.window.MOCK.players;
const R = global.window.WCA_ROSTER;
const F = (v, n) => RN.F4(v, n == null ? RN.DEC : n);
const num = (v) => Number(v).toLocaleString('en-US');

/* ── 池子（时代折算用）——与 M1-F1 完全一致 ── */
const cc = {}, nc = {}, people = [];
for (const ln of R.rows.split('\n')) {
  if (!ln) continue;
  const f = ln.split('~');
  if (f.length < 4) continue;
  /* ★ 2026-11-02 键空间统一：roster 里是 ISO2（"IE"），data.js 里是国家全名（"Ireland"），
     两边混用会让 ρ/f 的分子只命中一部分人。全部归一成 ISO2 后再建池，
     与 bucket scope、who.nat 三处对齐 —— 否则「原本不在明细里的国家」（如爱尔兰）
     会查到 0 人、ρ=0，整条 NR 链直接归零。 */
  const isoR = CL.isoNorm(f[2]) || f[2];
  nc[isoR] = (nc[isoR] || 0) + 1;
  const c = CL.contOfIso(isoR) || '??';
  cc[c] = (cc[c] || 0) + 1;
  if (+f[5]) people.push({ y: +f[5], cont: c, nat: isoR });
}
for (const p of P) {
  const iso = CL.isoNorm(p.country) || p.country;
  nc[iso] = (nc[iso] || 0) + 1;
  const c = CL.contOfIso(iso) || '??';
  cc[c] = (cc[c] || 0) + 1;
  if (p.start) people.push({ y: p.start, cont: c, nat: iso });
}
const ctx = M1.makeContext({ contCount: cc, natCount: nc, total: R.total });
const pool = M1.makeScopePool(people);

/* =============================================================================
 * §ρ 口径（★ 2026-10-26 方案 B）
 * -----------------------------------------------------------------------------
 *  A（旧，已停用）：ρ_s = 属地全量人数 ÷ R.total
 *      一个标量，取「当前快照」；分母 R.total 每期随数据刷新而变
 *      → 所有历史 CR/NR 分数按同一比例整体漂移（非平稳）。
 *
 *  B（今，默认）：ρ_s(t) = 属地当年累计人数 ÷ 全球当年累计人数
 *      时间函数，与 f_L 一起在持有区间上积分：
 *          score = min(T,30y)/365 × V_L × w_e × ⟨ f_L(t) · ρ_s(t) ⟩_区间
 *      性质：
 *        · ρ_WR(t) ≡ 1（分子分母同池）→ **WR 段数值与旧口径逐位相同**
 *        · 无基准年归一，天然尺度无关：分子分母同年取自同一池子
 *        · 历史年份的 ρ 只受「首次参赛年 ≤ 该年」的新增影响，每周刷新几乎不动
 *        · 语义 = 「当年这条纪录在多大池子里稀缺」，而非「相对今天多稀缺」
 *
 *  切换：M1_RHO=snapshot 可退回旧口径（仅供对比，不作为生产口径）。
 * ========================================================================== */
const RHO_MODE = process.env.M1_RHO === 'snapshot' ? 'snapshot' : 'time';
/* NR 的时代折算必须用「该国池」；旧代码把 who 直接传进 pool.valueOf，
 * 而 valueOf 读的是 w.nat（who 里只有 country）→ 静默落到全球池，
 * 导致 f_NR ≡ f_WR（CN/AU/US/JP/IN 在 2010 年全是 0.7340）。
 * M1_NR_F=world 可退回该 bug 行为，仅供对比。 */
const NR_F_MODE = process.env.M1_NR_F === 'world' ? 'world' : 'country';
/* 追平口径：'share'（默认，2026-12-13 口径 A：并列纪录并行计时）
   / 'close'（旧行为：追平即封口，仅供 A/B 对比与回归校验） */
const TIE = process.env.M1_TIE === 'close' ? 'close' : 'share';

const rhoYear = new Map();   // level|scope|year → ρ
function rhoAt(level, scope, y) {
  if (level === 'WR') return 1;
  if (RHO_MODE === 'snapshot') return level === 'CR' ? ctx.rhoC(scope) : ctx.rhoN(scope);
  const k = level + '|' + scope + '|' + y;
  let v = rhoYear.get(k);
  if (v == null) {
    const den = pool.globalAt(y);
    const num = level === 'CR' ? pool.contAt(scope, y) : pool.natAt(scope, y);
    v = den > 0 ? num / den : 0;
    rhoYear.set(k, v);
  }
  return v;
}
/* f_L 按「日历年份」缓存：mid() 内部 floor，f 是年阶梯函数，故按年缓存无损 */
const fYear = new Map();
function fAt(who, level, y) {
  const who2 = NR_F_MODE === 'world' ? who : { cont: who.cont, nat: who.country };
  const k = (who2.cont || '') + '|' + (who2.nat || '') + '|' + level + '|' + y;
  let v = fYear.get(k);
  if (v == null) {
    v = pool.valueOf ? pool.valueOf(level, who2, y) : pool.yearValue(y);
    fYear.set(k, v);
  }
  return v;
}
const yOfDay = (d) => new Date(d * 86400000).getUTCFullYear();
/**
 * ⟨f_L · ρ_s⟩：持有区间上「时代折算 × 竞争密度」的乘积均值。
 *
 * 为什么这样算：f 与 ρ 都是**按日历年分段的常数**（m1.js 的 mid() 内部 floor），
 * 所以区间积分 = Σ_y 天数_y × f_y × ρ_y —— 精确，不是采样近似。
 * 同一切片同时用于「段合计」与「facts 年度行」，拆分恒等在浮点级闭合。
 */
function frAvg(who, level, scope, t0, t1) {
  const end = t1 == null ? RN.SNAPSHOT_DAY : t1;
  if (!(end > t0)) { const y = yOfDay(t0); return fAt(who, level, y) * rhoAt(level, scope, y); }
  let s = 0;
  for (const p of frYears(who, level, scope, t0, end)) s += p.days * p.fr;
  return s / (end - t0);
}
/**
 * 把持有区间按日历年切片，给出每年的天数与 f·ρ。
 * @returns {Array<{y:number, days:number, fr:number}>}
 */
const yStartCache = new Map();
function yStart(y) {
  let v = yStartCache.get(y);
  if (v == null) { v = RN.dayOf(y + '-01-01'); yStartCache.set(y, v); }
  return v;
}
function frYears(who, level, scope, t0, end) {
  const out = [];
  const yA = yOfDay(t0), yB = yOfDay(end);
  for (let y = yA; y <= yB; y++) {
    const s0 = Math.max(t0, yStart(y));
    const s1 = Math.min(end, yStart(y + 1));
    const days = s1 - s0;
    if (days <= 0) continue;
    out.push({ y, days, fr: fAt(who, level, y) * rhoAt(level, scope, y) });
  }
  return out;
}

/* ── 导出日 ── */
let EXPORT = 0;
for (const p of P) for (const x of p.records || []) {
  const e = RN.dayOf(x.date) + (x.held || 0);
  if (e > EXPORT) EXPORT = e;
}

/* ── 1. 分桶 ── */
const buckets = {};
let totalRec = 0;
let nCrossNat = 0;      // 纪录归属国 ≠ 当前国籍的记录条数（诊断用）
for (const p of P) {
  const natNow = CL.isoNorm(p.country) || p.country;
  const contNow = CL.contOfIso(natNow) || '??';
  for (const x of p.records || []) {
    if (!x.date || !x.ev || !x.type || !x.level) continue;
    totalRec++;
    /* 该条纪录发生时的代表国（build.js 从 results.person_country_id 写入）；
       老数据没有 cty 字段时退回当前国籍。 */
    const cty = CL.isoNorm(x.cty || p.country) || p.country;   // 统一 ISO2，与池子键空间一致
    if (cty !== natNow) nCrossNat++;
    const cont = x.cty ? (CL.contOfIso(cty) || contNow) : contNow;
    const scope = x.level === 'WR' ? 'WW' : (x.level === 'CR' ? cont : cty);
    const k = x.ev + '|' + x.type + '|' + x.level + '|' + scope;
    (buckets[k] = buckets[k] || { ev: x.ev, type: x.type, level: x.level, scope, subs: [] })
      .subs.push({ pid: p.id, name: p.name, day: RN.dayOf(x.date), date: x.date, value: x.value, held: x.held || 0, cty, cont });
  }
}

/* ── 2. 建阶梯 ── */
const LAD = {};
for (const k of Object.keys(buckets)) {
  const b = buckets[k];
  /* ★ 2026-10-31 修：allowTie —— 「追平纪录」(cost 完全相同) 旧逻辑被当噪声丢弃，
     导致追平者拿不到持有段（董百强 333fm 平均 24.33 / 单次 19 步两条 WR 都被吞掉）。
     M1 语义是「占有纪录位多久」，追平者同样是纪录持有者，必须成段。
     M4/M6 不传该参数，行为不变。
     ★ 2026-12-13 用户拍板口径 A（tieMode:'share'）：追平**不封口**，并列者并行计时。
     旧行为（追平当天前任计时停止）与 WCA「并列纪录」语义相反，会把长命纪录拦腰砍断
     （刘伊玮 333fm 单次 AsR 只算 984 天，实际 2,002 天）。 */
  const lad = RN.buildLadder(b.subs, { ev: b.ev, type: b.type },
    { mode: 'level', endFromHeld: true, exportDay: EXPORT, allowTie: true, tieMode: TIE });
  LAD[k] = { ev: b.ev, type: b.type, level: b.level, scope: b.scope, runs: lad.runs };
}

/* ── 3. 打分 ──
 * ★ 2026-10-31 M1-F3（用户改口径）：「破了多少次」升为主轴，「守得多久」降为辅助乘子。
 *
 *   段分 = (Σ_次 λ^(n−1)) × V_L × w_e × ⟨f_L·ρ_s⟩ × (1 + κ · min(T,30y)/30y)
 *     n  = 该选手在该条纪录线（ev|type|level|scope）上第 n 次刷新
 *     λ  = 同一线重复刷新的衰减（<1 → 自刷递减，防「刷同一条线」）
 *     κ  = 持有奖励上限（守满 30 年把该段放大到 1+κ 倍，故时长只是辅助）
 *   其余乘子全部沿用 M1-F2：V_L 1/0.4/0.15、ρ 属地竞争密度、f 时代折算、w_e 项目权重。
 *   → 小国 NR = 0.15 × ρ(≈0.001~0.02)，几百条也压不过 1 条 WR（V=1, ρ≡1）。 */
const MODE = process.env.M1_MODE === 'hold' ? 'hold' : 'count';
const KAPPA = process.env.M1_KAPPA != null ? Number(process.env.M1_KAPPA) : 0.50;
const LAMBDA = process.env.M1_LAMBDA != null ? Number(process.env.M1_LAMBDA) : 0.90;
const CAP_Y = 30;
/* 供挑选的 (κ, λ) 网格：一次跑完，报表里对比 */
const GRID = [];
for (const kap of [0.40, 0.50, 0.60]) for (const lam of [0.85, 0.90, 0.95]) GRID.push({ kap, lam });
const SEL0 = GRID.findIndex((g) => Math.abs(g.kap - KAPPA) < 1e-9 && Math.abs(g.lam - LAMBDA) < 1e-9);
const SEL = SEL0 < 0 ? 4 : SEL0;   // 不在网格里就退回 (0.50, 0.90)
const byWho = new Map();
const whoOf = new Map();
/* ★ 2026-11-02 修：纪录按「发生当时代表国」归属。
   records[].cty 由 build.js 从 results.person_country_id 写入，是那场比赛的登记国家；
   p.country 只是当前国籍。换籍选手（如 2012YUTA01 喻韬 爱尔兰↔中国）的 NR/CR
   必须挂到当时的国家阶梯上，否则一条 NR 链会整体漂移到另一个国家。 */
const whoCty = new Map();      // pid|cty → who（按国家分身的时代折算身份）
function whoAt(pid, cty) {
  const base = whoOf.get(pid);
  if (!cty || (base && cty === base.country)) return base;
  const k = pid + '|' + cty;
  let w = whoCty.get(k);
  if (!w) {
    w = { id: pid, name: base ? base.name : pid, country: cty, cont: CL.contOfIso(cty) || '??' };
    whoCty.set(k, w);
  }
  return w;
}
for (const p of P) {
  if (!(p.records || []).length) continue;
  whoOf.set(p.id, { id: p.id, name: p.name, country: p.country, cont: CL.contOfIso(p.country) || '??' });
  byWho.set(p.id, {
    total: 0, hold: 0, n: 0, nsub: 0, wr: 0, cr: 0, nr: 0,
    swr: 0, scr: 0, snr: 0, rows: [], fsum: 0, ysum: 0,
    grid: new Array(GRID.length).fill(0),
  });
}
let nFirst = 0, sFirst = 0;   // 首段统计（M1-F1 边界消失的量化）
let segMismatch = 0;          // 年度分解恒等校验计数
const facts1 = [];            // sixdim 事实表：年度分解
const lineCnt = new Map();    // bucketKey|pid → 该选手在该条纪录线上已刷新次数
const Y0 = (d) => new Date(d * 86400000).getUTCFullYear();
for (const k of Object.keys(LAD)) {
  const b = LAD[k];
  const w = RN.EV_WEIGHT_V2[b.ev] == null ? 1 : RN.EV_WEIGHT_V2[b.ev];
  const gL = M1.G[b.level] == null ? 1 : M1.G[b.level];
  for (const r of b.runs) {
    const who = whoAt(r.pid, r.cty);
    const acc = byWho.get(r.pid);
    if (!who || !acc) continue;
    const c = RN.runCredit(r, { capDays: RN.CAP_DAYS_V2, snapshotDay: RN.SNAPSHOT_DAY });
    const years = c.years;                       // ★ r ≡ 1：credit = years
    const t1d = r.tEnd == null ? RN.SNAPSHOT_DAY : r.tEnd;
    /* ★ 方案 B：把区间按年切片，f 与 ρ 都是年阶梯常数 → 切片即精确积分。
     *   同一切片同时用于「段合计」与「facts 年度行」，因此拆分恒等在浮点级闭合。 */
    const parts = frYears(who, b.level, b.scope, r.tStart, t1d);
    /* 30 年封顶：若段长超过 cap，按比例缩放切片天数，使 Σdays/365 ≡ years */
    const rawDays = parts.reduce((s, p) => s + p.days, 0);
    const scale = rawDays > 0 && years * 365 < rawDays ? (years * 365) / rawDays : 1;
    let fw = 0, fsum = 0, frsum = 0;
    for (const p of parts) {
      const frac = (p.days * scale) / 365;
      fw += frac;
      frsum += frac * p.fr;
    }
    /* ★ M1-F3：段内「刷新次数」权重。同一选手在同一条纪录线上第 n 次刷新记 λ^(n−1)，
     *   故重复刷同一条线的边际贡献递减；n 与 λ 无关，先记指数再对各 λ 求值。 */
    const ck = k + '|' + r.pid;
    const n0 = lineCnt.get(ck) || 0;
    const exps = [];
    for (let i = 0; i < r.subs.length; i++) exps.push(n0 + i);
    lineCnt.set(ck, n0 + r.subs.length);
    const dNorm = Math.min(years, CAP_Y) / CAP_Y;   // 0..1，守满 30 年 = 1
    const holdScore = years * gL * (fw > 0 ? frsum / fw : 0) * w;
    let cntScore = 0;
    for (let gi = 0; gi < GRID.length; gi++) {
      let cw = 0;
      for (const e of exps) cw += Math.pow(GRID[gi].lam, e);
      const sv = cw * gL * (fw > 0 ? frsum / fw : 0) * w * (1 + GRID[gi].kap * dNorm);
      acc.grid[gi] += sv;
      if (gi === SEL) cntScore = sv;
    }
    const score = MODE === 'hold' ? holdScore : cntScore;
    const fr = fw > 0 ? frsum / fw : 0;           // ⟨f·ρ⟩：段内加权均值（进 score）
    /* 纯 f 的段内均值（不含 ρ），仅用于报表/诊断展示；ρ̄ 由 fr/̄f 反解 */
    let fp = 0;
    for (const p of parts) { const frac = (p.days * scale) / 365; fp += frac * fAt(who, b.level, p.y); }
    const f = fw > 0 ? fp / fw : 0;
    const rhoBar = f > 0 ? fr / f : 0;
    acc.total += score;
    acc.hold += holdScore;
    acc.fsum += fr;
    acc.ysum += years;
    acc.n++;
    acc.nsub += r.subs.length;
    acc[b.level.toLowerCase()]++;
    if (b.level === 'WR') acc.swr += r.subs.length;
    else if (b.level === 'CR') acc.scr += r.subs.length;
    else acc.snr += r.subs.length;
    if (r.gain === 0) { nFirst++; sFirst += score; }
    acc.rows.push({ ev: b.ev, type: b.type, level: b.level, days: c.days, credit: years, f, fr, rho: rhoBar, w, gL, score, t0: r.tStart, t1: r.tEnd, vOut: r.vOut.value });
    /* ── 年度分解（sixdim as-of 用）：与上面同一切片、同一乘子 → 恒等可拆 ── */
    if (MODE === 'hold') {
      for (const p of parts) {
        const frac = (p.days * scale) / 365;
        facts1.push({ pid: r.pid, ev: b.ev, type: b.type, level: b.level, scope: b.scope, y: p.y, frac, score: frac * gL * p.fr * w });
      }
    } else {
      /* 次数口径：段内总分按「年 × f·ρ」占比摊到各年，Σ_y = score 恒等 */
      const den = frsum > 0 ? frsum : 1;
      for (const p of parts) {
        const frac = (p.days * scale) / 365;
        facts1.push({ pid: r.pid, ev: b.ev, type: b.type, level: b.level, scope: b.scope, y: p.y, frac, score: score * (frac * p.fr) / den });
      }
    }
    if (Math.abs(fw - years) > 1e-9) segMismatch++;
  }
}

/* ── 4. 排行 ── */
/* ── 3.5 事实表导出（sixdim 查询引擎用）：as-of 截取 = Σ_{y ≤ asOf} ── */
fs.writeFileSync(path.join(__dirname, 'M1_facts.tsv'),
  'pid\tev\ttype\tlevel\tscope\tyear\tfrac\tscore\n' +
  facts1.map((x) => [x.pid, x.ev, x.type, x.level, x.scope, x.y, x.frac.toFixed(6), x.score.toFixed(6)].join('\t')).join('\n') + '\n', 'utf8');
console.log('已写 M1_facts.tsv（', facts1.length, '行）| 年度分解失配段数', segMismatch);
const LIST = [];
for (const [pid, a] of byWho) LIST.push({ ...whoOf.get(pid), ...a });
LIST.sort((x, y) => y.total - x.total);
const rankOf = (pid) => LIST.findIndex((x) => x.id === pid) + 1;

/* ── 5. 导出全量 TSV ── */
fs.writeFileSync(path.join(__dirname, 'M1_hold_full.tsv'),
  'pid\tname\tm1_hold\tn_segs\n' +
  LIST.map((x) => `${x.id}\t${x.name.replace(/\t/g, ' ')}\t${F(x.total)}\t${x.n}`).join('\n') + '\n', 'utf8');

/* ── 6. 报告 ── */
const TARGETS = ['2009ZEMD01', '2012PARK03'];
const EVZ = { '333': '三阶', '222': '二阶', '444': '四阶', '333oh': '三阶单手', pyram: '金字塔', '555': '五阶', skewb: '斜转', minx: '五魔', sq1: 'SQ1', clock: '魔表', '333bf': '三阶盲拧', '666': '六阶', '777': '七阶', '333fm': '最少步', '444bf': '四阶盲拧', '333mbf': '多盲', '333ft': '脚拧', '555bf': '五阶盲拧', magic: '八板', mmagic: '十二板', '333mbo': '旧多盲' };
const L = [];
L.push(`# M1-F3 · 纪录持有价值（次数为主 · ${MODE === 'hold' ? '持有口径（对比）' : `κ=${KAPPA} λ=${LAMBDA}`}）`);
L.push('');
L.push('> 由 `etl/score/m1_hold.js` 生成。2026-10-31 用户改口径：');
L.push('> **「破了多少次」是主轴，「守得多久」降为辅助乘子**；小国狂刷 NR 由 V_L×ρ 双重压制。');
L.push('');
L.push('## 口径');
L.push('');
L.push('```');
L.push('M1 = Σ_段 [ (Σ_次 λ^(n−1)) × V_L × w_e × ⟨f_L·ρ_s⟩ × (1 + κ·min(T,30年)/30年) ]');
L.push('  n   = 该选手在该条纪录线（ev|type|level|scope）上第 n 次刷新');
L.push('  λ   = 同一线重复刷新衰减（默认 0.90 → 同一条线自刷收益递减）');
L.push('  κ   = 持有奖励上限（默认 0.50 → 守满 30 年把该段放大到 1.5 倍）');
L.push('  T   = 持有天数（被打破即止，未破按快照日）');
L.push('  V_L = WR 1.0 / CR 0.4 / NR 0.15');
L.push('  ρ_s = 竞争密度：WR ≡ 1；CR/NR = 属地当年累计 ÷ 全球当年累计（方案 B，按年）');
L.push('  f_L = 时代折算：ln(1+属地当年累计) / ln(1+属地基准年累计)');
L.push('  ⟨·⟩ = 持有区间上的乘积均值（按月中点采样）');
L.push('  w_e = EV_WEIGHT_V2');
L.push('```');
L.push('');
L.push(`> 防刷分：1 条 WR = 1.0 × 1.0 = **1.0**；NR = 0.15 × ρ（小国 ρ 约 0.001~0.02）`);
L.push(`> → 一条 NR 线刷到底（λ 衰减合计 ≤ 10）也仅 ${F(0.15 * 0.02 * 10)} ~ ${F(0.15 * 0.001 * 10)}，`);
L.push('> 远小于 1 条 WR。');
L.push('');
L.push(`> ρ 口径：**${RHO_MODE === 'time' ? 'B · 按年（生产）' : 'A · 当期快照（对比用）'}**｜` +
  `NR 时代池：**${NR_F_MODE === 'country' ? '国家池（已修）' : '全球池（旧 bug）'}**`);
L.push('');
L.push(`数据：${num(R.total)} 选手｜有分 ${num(LIST.length)} 人｜records ${num(totalRec)} 条｜阶梯 ${num(Object.keys(LAD).length)}｜段 ${num([...Object.values(LAD)].reduce((a, b) => a + b.runs.length, 0))}`);
L.push('');
L.push(`★ M1-F1 的「首段 r=0 不计分」边界已消失：${num(nFirst)} 个首段共得分 ${F(sFirst)}（Minh Thai 守 7,749 天正常计分）。`);
L.push('');
L.push('## 总分排行（前 30）');
L.push('');
L.push('| # | 选手 | 国家 | 刷新次数 | WR | CR | NR | 段数 | 平均 f×ρ | M1-F3 | 旧持有口径 |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|');
for (let i = 0; i < Math.min(30, LIST.length); i++) {
  const x = LIST[i];
  L.push(`| ${i + 1} | ${x.name} | ${x.country} | **${x.nsub}** | ${x.swr} | ${x.scr} | ${x.snr} | ${x.n} | ${F(x.fsum / x.n)} | **${F(x.total)}** | ${F(x.hold)} |`);
}
L.push('');
for (const tid of TARGETS) {
  const x = LIST.find((y) => y.id === tid);
  if (!x) continue;
  L.push(`## ${x.name}`);
  L.push('');
  L.push(`**M1-F3 = ${F(x.total)}　全站第 ${rankOf(tid)} 名 / ${num(LIST.length)}**　（刷新 ${x.nsub} 次：WR ${x.swr} / CR ${x.scr} / NR ${x.snr}；${x.n} 段）`);
  L.push('');
  L.push('| 项目 | 轨道 | 得分 | 占比 |');
  L.push('|---|---|---|---|');
  const per = Object.keys(x.per || {}).length ? null : null;
  const byPk = {};
  for (const r of x.rows) {
    const pk = r.ev + '|' + r.type;
    byPk[pk] = (byPk[pk] || 0) + r.score;
  }
  for (const pk of Object.keys(byPk).sort((a, b2) => byPk[b2] - byPk[a])) {
    const [ev, type] = pk.split('|');
    L.push(`| ${EVZ[ev] || ev} | ${type === 'avg' ? '平均' : '单次'} | ${F(byPk[pk])} | ${(byPk[pk] / x.total * 100).toFixed(2)}% |`);
  }
  L.push(`| **合计** | | **${F(x.total)}** | 100.00% |`);
  L.push('');
}
L.push('## 与 M1-F1 的关系');
L.push('');
L.push('- M1-F1 = (领先幅度 r) × (持有年数) × 其它乘数；M1-F2 去掉 r，M6-F2 接管 r。');
L.push('- 两维理论上正交（「打得狠」vs「守得稳」），实测见 M6-F2 封存文件的正交性矩阵。');
L.push('- M1-F1 的基线数字（Max 83.7131 / Feliks 71.2782）因站点 data.js 重建已漂移，');
L.push('  且口径已被 M1-F2 取代 —— M1-F1 数字仅作历史存档，不再作为回归基准。');
L.push('');
fs.writeFileSync(path.join(__dirname, '纪录分_纯持有.md'), L.join('\n') + '\n', 'utf8');

console.log('records', totalRec, '| 阶梯', Object.keys(LAD).length, '| 段', [...Object.values(LAD)].reduce((a, b) => a + b.runs.length, 0), '| 有分人数', LIST.length);
console.log('首段', nFirst, '个 共得分', F(sFirst));
for (const t of TARGETS) {
  const x = LIST.find((y) => y.id === t);
  if (x) console.log(x.name, F(x.total), 'rank', rankOf(t), '| WR', x.wr, 'CR', x.cr, 'NR', x.nr, '| 段', x.n);
}
console.log('top5:', LIST.slice(0, 5).map((x) => `${x.name} ${F(x.total)}`).join(' | '));
/* ── (κ,λ) 网格对比：同一份段数据，9 个变体的前 5 名 ── */
for (let gi = 0; gi < GRID.length; gi++) {
  const g = GRID[gi];
  const top = [...LIST].sort((a, b) => b.grid[gi] - a.grid[gi]).slice(0, 5)
    .map((x) => `${x.name} ${F(x.grid[gi])}`).join(' | ');
  console.log(`κ=${g.kap.toFixed(2)} λ=${g.lam.toFixed(2)}  top5: ${top}`);
}
console.log('写出 纪录分_纯持有.md / M1_hold_full.tsv');
