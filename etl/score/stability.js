#!/usr/bin/env node
'use strict';
/* =============================================================================
 * stability.js · M3「稳定性」事实表（2026-12-14 定稿）
 * -----------------------------------------------------------------------------
 * 定义：同一个人，成绩相对**自己近期正常水平**的波动幅度（越小越稳）。
 *   与名次无关（名次对冠军恒为 1，会退化成统治力）；与对手无关；与纪录无关。
 *
 * 口径（七步，全部在这一个文件里）：
 *   ① 取样：每场每项目取**最后一轮**的官方平均（无平均则单次）；
 *      平均为 DNF/DNS 时取单次并记一次「崩」（后续按 +2.5σ* 计入）。
 *   ② 局部基线：本人该项目相邻 ±2 场（共 5 场）的中位数 = 近期正常水平。
 *   ③ 偏离：e_i = ln(t_i) − ln(基线)     （对数差即百分比偏离）
 *   ④ 项目标准化：z_i = e_i / σ*_e，σ*_e = 该项目全体选手波动中位数
 *   ⑤ 个体离散度：σ_z = 10% 截尾 RMS（|z| 截断 4）—— 比 MAD 效率高、抗离群
 *   ⑥ 经验贝叶斯收缩：σ̃ = √((nσ_z² + λσ0²)/(n+λ))，λ=10，σ0=全站中位
 *   ⑦ 快照映射：v = max(0, 1 − σ̃/σ_ref)，σ_ref = 全站 p90
 *      v 为「稳定度」，越大越稳；归一由 sixdim.js 按当期榜首做。
 *
 * 输出 STAB_facts.tsv：(pid, year, n, nev, sigma_z, v)
 *   ★ 每个选手**每个活跃年份一行**，值是从生涯开始累计到该年末的快照 ——
 *     这样 sixdim.js 的 --asof 截取才能拿到「截至当年」的稳定性，
 *     而不是把未来几年才攒出来的稳定度算进 2010 年的排名里。
 *     引擎取 year ≤ asof 的最近一行（位置维语义，与 M5 一致）。
 *
 * 用法：
 *   node --max-old-space-size=8192 etl/score/stability.js
 *   node --max-old-space-size=8192 etl/score/stability.js --zip data/raw/xxx.zip
 * ============================================================================= */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const D = __dirname;
const ROOT = path.resolve(D, '../..');

const argv = process.argv.slice(2);
const argOf = (k, dft) => {
  const i = argv.indexOf('--' + k);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : dft;
};
const ZIP = argOf('zip', (() => {
  const raw = path.join(ROOT, 'data/raw');
  if (!fs.existsSync(raw)) return null;
  const z = fs.readdirSync(raw).filter((f) => f.endsWith('.zip')).sort();
  return z.length ? path.join(raw, z[z.length - 1]) : null;
})());
if (!ZIP || !fs.existsSync(ZIP)) { console.error('找不到 WCA 导出 zip，用 --zip 指定'); process.exit(1); }

const WIN = 2;          // 局部基线半窗（±2 场）
const LAM = 10;         // 收缩强度（等效先验场次）
const TRIM = 0.10;      // 截尾比例
const CLIP = 4;         // |z| 截断
const MIN_N = 5;        // 计分最少场次（5–7 场主要靠收缩，见文档）
const DNF_PEN = 2.5;    // DNF/DNS 按 +2.5σ* 记一次崩

function stream(zip, entry) {
  return new Promise((resolve, reject) => {
    const ps = spawn('unzip', ['-p', zip, entry]);
    ps.on('error', reject);
    const rl = readline.createInterface({ input: ps.stdout });
    const it = rl[Symbol.asyncIterator]();
    resolve({ it, done: new Promise((res, rej) => ps.on('close', (c) => (c === 0 ? res() : rej(new Error('unzip ' + c))))) });
  });
}
const num = (s) => { const v = +s; return v > 0 ? v : 0; };
function mad(v) {
  if (v.length < 2) return null;
  const s = v.slice().sort((a, b) => a - b);
  const m = s[s.length >> 1];
  const d = v.map((x) => Math.abs(x - m)).sort((a, b) => a - b);
  return 1.4826 * d[d.length >> 1];
}
function trimRms(v) {
  if (v.length < 3) return null;
  const s = v.map(Math.abs).sort((a, b) => a - b);
  const k = Math.floor(s.length * TRIM);
  const t = s.length - 2 * k >= 3 ? s.slice(k, s.length - k) : s;
  let q = 0; for (const x of t) q += x * x;
  return Math.sqrt(q / t.length);
}

(async () => {
  /* ── 赛事年份 ── */
  const yearOf = new Map();
  {
    const { it, done } = await stream(ZIP, 'WCA_export_competitions.tsv');
    let hdr = true;
    for (;;) {
      const { value, done: e } = await it.next();
      if (e) break;
      if (hdr) { hdr = false; continue; }
      const c = value.split('\t');
      yearOf.set(c[0], +c[14]);
    }
    await done;
  }
  console.log(`赛事 ${yearOf.size} 场`);

  /* ── 每场每项目最后一轮 ── */
  const S = new Map();   // pid → ev → { t:[], y:[], dnf:[] }
  const push = (pid, ev, ys, t, dnf) => {
    let a = S.get(pid); if (!a) { a = new Map(); S.set(pid, a); }
    let b = a.get(ev); if (!b) { b = { t: [], y: [], dnf: [] }; a.set(ev, b); }
    b.t.push(t); b.y.push(ys); b.dnf.push(dnf);
  };
  {
    /* ★ 导出表**不是**按赛事连续排列的（抽查 40 万行有 242 次同日回跳），
       所以不能「换场即结算」。改为哈希去重：每个 (赛事,项目,人) 只保留轮次最高的一行。 */
    const RANK = { 1: 1, 2: 2, 3: 3, 4: 4, c: 8, f: 9 };
    const best = new Map();          // comp|ev|pid → {ri,fmt,best,avg}
    const { it, done } = await stream(ZIP, 'WCA_export_results.tsv');
    let hdr = true, read = 0;
    for (;;) {
      const { value, done: e } = await it.next();
      if (e) break;
      if (hdr) { hdr = false; continue; }
      const c = value.split('\t');
      const ri = RANK[c[5]];
      if (!ri || !num(c[1])) continue;
      const k = c[4] + '|' + c[6] + '|' + c[8];
      const prev = best.get(k);
      if (prev && prev.ri > ri) continue;
      best.set(k, { ri, ev: c[6], pid: c[8], comp: c[4], fmt: c[9], best: c[2], avg: c[3] });
      read++;
    }
    await done;
    console.log(`末轮候选 ${best.size}（读到 ${read} 行）`);
    for (const [, r] of best) {
      const av = num(r.avg), bs = num(r.best);
      let val = 0, dnf = false;
      if (r.fmt === 'a' || r.fmt === 'm') {
        if (av) val = av;
        else if (bs) { val = bs; dnf = true; }
      } else if (bs) val = bs;
      if (!val) continue;
      push(r.pid, r.ev, yearOf.get(r.comp) || 0, Math.log(val), dnf);
    }
  }
  console.log(`选手 ${S.size}`);

  /* ── 残差 + 项目典型波动 σ*_e ── */
  const resid = new Map();   // pid → ev → { e:[], y:[], dnf:[] }
  const poolByEv = new Map();
  for (const [pid, evs] of S) {
    const out = new Map();
    for (const [ev, b] of evs) {
      const n = b.t.length;
      if (n < 2) continue;
      const e = new Array(n);
      for (let i = 0; i < n; i++) {
        const lo = Math.max(0, i - WIN), hi = Math.min(n, i + WIN + 1);
        const w = b.t.slice(lo, hi).sort((x, y) => x - y);
        e[i] = b.t[i] - w[w.length >> 1];
      }
      out.set(ev, { e, y: b.y, dnf: b.dnf });
      if (n >= 5) {
        const s = mad(e);
        if (s) { if (!poolByEv.has(ev)) poolByEv.set(ev, []); poolByEv.get(ev).push(s); }
      }
    }
    if (out.size) resid.set(pid, out);
  }
  const starOf = new Map();
  for (const [ev, v] of poolByEv) if (v.length >= 30) starOf.set(ev, v.sort((a, b) => a - b)[v.length >> 1]);
  const globStar = (() => {
    const a = [...starOf.values()].sort((x, y) => x - y);
    return a[a.length >> 1];
  })();
  console.log(`σ* 项目 ${starOf.size} 个，全局 ${globStar.toFixed(4)}`);

  /* ── 每人逐年累计 σ_z ── */
  const career = [];   // {pid, sigma, n, nev}
  const rowsPer = new Map();  // pid → [{year,n,nev,sigma}]
  for (const [pid, evs] of resid) {
    const items = [];   // (year, z)
    for (const [ev, b] of evs) {
      const st = starOf.get(ev) || globStar;
      for (let i = 0; i < b.e.length; i++) {
        let r = b.e[i];
        if (b.dnf[i]) r = Math.max(r, DNF_PEN * st);
        let z = r / st;
        if (z > CLIP) z = CLIP; else if (z < -CLIP) z = -CLIP;
        items.push([b.y[i], z]);
      }
    }
    if (items.length < MIN_N) continue;
    items.sort((a, b) => a[0] - b[0]);
    const tmp = [];
    for (let i = 0; i < items.length;) {
      const y = items[i][0];
      const zs = [];
      while (i < items.length && items[i][0] === y) zs.push(items[i++][1]);
      tmp.push([y, zs]);
    }
    /* 累计快照：先算出整段 σ 供收缩先验，再逐年前缀 */
    const all = items.map((x) => x[1]);
    const sig = trimRms(all);
    if (!sig) continue;
    career.push({ pid, sigma: sig, n: all.length, nev: evs.size });
    const acc = [];
    const rows = [];
    for (let y = 0; y < tmp.length; y++) {
      for (const z of tmp[y][1]) acc.push(z);
      const s = trimRms(acc);
      if (!s) continue;
      rows.push({ year: tmp[y][0], n: acc.length, nev: evs.size, sigma: s });
    }
    rowsPer.set(pid, rows);
  }
  career.sort((a, b) => a.sigma - b.sigma);
  const SIG0 = career[career.length >> 1].sigma;
  const SIG_REF = career[Math.min(career.length - 1, Math.floor(career.length * 0.9))].sigma;
  console.log(`计分选手 ${career.length}｜σ0=${SIG0.toFixed(4)} σ_ref(p90)=${SIG_REF.toFixed(4)}`);

  const out = ['pid\tyear\tn\tnev\tsigma_z\tv'];
  let zero = 0;
  for (const [pid, rows] of rowsPer) {
    for (const r of rows) {
      const sh = Math.sqrt((r.n * r.sigma * r.sigma + LAM * SIG0 * SIG0) / (r.n + LAM));
      const v = Math.max(0, 1 - sh / SIG_REF);
      if (!(v > 0)) zero++;
      out.push(`${pid}\t${r.year}\t${r.n}\t${r.nev}\t${r.sigma.toFixed(5)}\t${v.toFixed(6)}`);
    }
  }
  fs.writeFileSync(path.join(D, 'STAB_facts.tsv'), out.join('\n') + '\n', 'utf8');
  console.log(`→ STAB_facts.tsv ${out.length - 1} 行（v=0 ${zero} 行）`);

  /* ── 自检：与 Python 基线对照 ── */
  const FEL = '2009ZEMD01';
  const fr = rowsPer.get(FEL);
  if (fr) console.log(`Feliks 末年：${JSON.stringify(fr[fr.length - 1])}`);
  const pool = new Set();
  try {
    const t = fs.readFileSync(path.join(D, 'sixdim_site.tsv'), 'utf8').split('\n');
    for (let i = 1; i < t.length; i++) { const p = t[i].split('\t')[0]; if (p) pool.add(p); }
  } catch (e) { }
  let hit = 0; for (const c of career) if (pool.has(c.pid)) hit++;
  console.log(`六维池覆盖 ${hit} / ${pool.size} = ${(100 * hit / (pool.size || 1)).toFixed(1)}%`);
  console.log('σ_z 分位 p10/p50/p90 = ' + [0.1, 0.5, 0.9].map((p) => career[Math.floor(career.length * p)].sigma.toFixed(3)).join(' / '));
})();
