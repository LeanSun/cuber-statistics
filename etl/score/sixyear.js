#!/usr/bin/env node
/* ============================================================================
   sixyear.js —— 六维「年度曲线」（每维自己的时间演进）

   问题（2026-11-02 用户反馈）：图表可视化页的「维度」筛选选中某一维后，
   竞速图里的人员与起始时间不对：
     · 统治力（M4）：有人在自己的首次参赛年之前就已经出现；
     · Kinch（M5）：2003 年就有一整屏「纪录比」高分选手（其实那批人 2020 年代才出道）；
     · 根因是旧实现拿**通用年度曲线**（p.yearly＝领奖台 + 纪录次数）当所有维度的进度，
       并且在这条曲线为空时直接把 ratio 记成 1 —— 于是「快照型 / 席位型」维度
       从 2003 年起就顶着最终分站在原地。

   本脚本为每个维度单独算一条曲线：直接读六维引擎的**事实现表**（M1/M2/M3/M4/M5/M6），
   按 (pid, dim, year) 汇总，再折算成「占本人该维最终值的千分比」：
       ratio(pid, dim, y) = 1000 × cum(y) / cum(最后一年)      （M1/M2/M3/M4/M6，累计型）
       ratio(pid, dim, y) = 1000 × lvl(y) / lvl(最后一年)      （M5，快照型；缺失年份沿用上一年的读数）
   前端用 `p.six[dim] × ratio/1000` 还原分数，因此**最后一年恒等于该维的真实分**，
   历史形状则由维度自己的事实决定 —— 起始时间、人员构成、增长节奏全部随之纠正。

   输出 sixyear.tsv：  pid \t m1..m6 \t m2s \t m2a    （ratio 为 0..1000 的整数，定长 9 列）
   只保留 sixdim_site.tsv 里那批人（其余选手没有 p.six，单维竞速图本来就不展示他们）。
   最后两列是 M2 领奖台在「单次 / 平均」口径下**各自的**年度曲线（m2_tracks.js 产物）：
   切了成绩口径后，M2 的基准分换成该轨的分，进度曲线也必须换成该轨的，
   否则「统治力式」的老毛病会换到 M2 上 —— 某人明明 2015 年才有第一个单次领奖台，
   却按合并档曲线从 2007 年就开始涨分。缺这两张表时列留空，前端退回 m2 合并曲线。

   用法：node etl/score/sixyear.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const D = __dirname;
const SITE = path.join(D, 'sixdim_site.tsv');
const OUT = path.join(D, 'sixyear.tsv');

/* 每行事实 → 该行对本维的贡献（与 sixdim.js 逐字节同源，别在这里改魔法数） */
const BETA = 0.2241;                 // M2 普通赛折算（M2-F1 冻结常量）

function log(...a) { console.log('[sixyear]', ...a); }

/* ── 1 白名单：站点主表里的选手 ── */
if (!fs.existsSync(SITE)) {
  console.error('[sixyear] 缺少 ' + SITE + ' —— 先跑 etl/score/rebuild_sixdim.js');
  process.exit(1);
}
const keep = new Set();
for (const ln of fs.readFileSync(SITE, 'utf8').trim().split('\n').slice(1)) {
  const pid = ln.slice(0, ln.indexOf('\t'));
  if (pid) keep.add(pid);
}
log('站点主表选手:', keep.size);

/* ── 2 累计容器：dim → pid → Map(year → raw) ── */
const DIMS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
/* M2 单轨曲线（2026-11-04）：键名故意带 s/a 后缀，前端 dimCurve 直接按字符串取 p.sy[key] */
const ALL = DIMS.concat(['m2s', 'm2a']);
const acc = {};
ALL.forEach((d) => { acc[d] = new Map(); });
acc.stab = new Map();      // 稳定性（新维），只用于合成 m3 曲线，不单独出列
function put(dim, pid, year, v) {
  if (!pid || !year || !(v > 0)) return;
  if (!keep.has(pid)) return;
  let m = acc[dim].get(pid);
  if (!m) { m = new Map(); acc[dim].set(pid, m); }
  m.set(year, (m.get(year) || 0) + v);
}

function stream(file, onRow) {
  const f = path.join(D, file);
  if (!fs.existsSync(f)) { console.warn('[sixyear] ⚠ 缺少 ' + file + '，该维曲线留空'); return Promise.resolve(); }
  return new Promise((res, rej) => {
    const r = readline.createInterface({ input: fs.createReadStream(f), crlfDelay: Infinity });
    let first = true;
    r.on('line', (ln) => {
      if (first) { first = false; return; }          // 表头
      if (!ln) return;
      try { onRow(ln.split('\t')); } catch (e) { /* 单行异常不影响整体 */ }
    });
    r.on('close', res);
    r.on('error', rej);
  });
}

(function main() {
  /* M1 纪录持有：pid,ev,type,level,scope,year,frac,score */
  const p1 = stream('M1_facts.tsv', (c) => put('m1', c[0], +c[5], +c[7] || 0))
    /* M2 领奖台：pid,name,ev,tier,pos,year,compId,base,decay */
    .then(() => stream('M2_facts.tsv', (c) => put('m2', c[0], +c[5], (+c[7] || 0) * (+c[8] || 0) * (c[3] === 'OP' ? BETA : 1))))
    /* M2 单轨：与 sixdim.js --track single/avg 同一份事实表，曲线才与基准分同源 */
    .then(() => stream('M2_facts_single.tsv', (c) => put('m2s', c[0], +c[5], (+c[7] || 0) * (+c[8] || 0) * (c[3] === 'OP' ? BETA : 1))))
    .then(() => stream('M2_facts_avg.tsv', (c) => put('m2a', c[0], +c[5], (+c[7] || 0) * (+c[8] || 0) * (c[3] === 'OP' ? BETA : 1))))
    /* M3 大赛表现：pid,ev,type,lvl,tier,year,add,pioneer,f */
    .then(() => stream('M3_facts.tsv', (c) => put('m3', c[0], +c[5], +c[6] || 0)))
    /* M4 统治力：pid,ev,track,year,contrib */
    .then(() => stream('M4_facts.tsv', (c) => put('m4', c[0], +c[3], +c[4] || 0)))
    /* M5 Kinch：year,pid,ev,kind,rank,score —— 快照型，逐 (年, 人) 求和即为当年读数 */
    .then(() => stream('M5_facts.tsv', (c) => put('m5', c[1], +c[0], +c[5] || 0)))
    /* M6 突破幅度：pid,event,kind,date,…,final_norm（第 11 列，别再退回 capped_gain） */
    .then(() => stream('M6_by_record.tsv', (c) => put('m6', c[0], +String(c[3]).slice(0, 4), +c[10] || 0)))
    /* 稳定性：pid,year,n,nev,sigma_z,v —— 本身就是「截至该年末」的累计快照（step 曲线） */
    .then(() => stream('STAB_facts.tsv', (c) => put('stab', c[0], +c[1], +c[5] || 0)));

  p1.then(() => {
    /* ── 2026-12-14 模型重构：槽位 m1/m2 已由两个旧组件合并 ──
       曲线必须按同一套混合权重做，否则「新维度分 × 旧曲线」会把进度算到错误的年份上。
       混合式：mixed(y) = Σ α_c · s_c(末年) · curve_c(y)，再除以末年值折成千分比。
       用 s_c(末年) 加权而不是单用 α：这样末年恒等于槽位真实分，且形状与分量的贡献成正比。
       M5 保留「当年全站最高分归一」的快照处理；稳定性直接用 STAB_facts 的逐年快照。 */
    const S = new Map();          // pid → {m1..m6} 站点主表最终分
    for (const ln of fs.readFileSync(SITE, 'utf8').trim().split('\n').slice(1)) {
      const c = ln.split('\t');
      S.set(c[0], { m1: +c[1], m2: +c[2], m3: +c[3], m4: +c[4], m5: +c[5], m6: +c[6] });
    }
    const m5YearMax = new Map();
    acc.m5.forEach((m) => {
      m.forEach((v, y) => { if (v > (m5YearMax.get(y) || 0)) m5YearMax.set(y, v); });
    });
    const cumCurve = (m) => {         // 累计型：前缀和 / 总和
      if (!m || !m.size) return null;
      const ys = [...m.keys()].sort((a, b) => a - b);
      let total = 0; for (const y of ys) total += m.get(y);
      if (!(total > 0)) return null;
      const out = new Map(); let cum = 0;
      for (const y of ys) { cum += m.get(y); out.set(y, Math.min(1, cum / total)); }
      return out;
    };
    const stepCurve = (m, ymax) => {  // 快照型：缺失年沿用上一年读数
      if (!m || !m.size) return null;
      const ys = [...m.keys()].sort((a, b) => a - b);
      const norm = new Map();
      for (const y of ys) {
        const mx = ymax ? ymax(y) : 0;
        norm.set(y, mx > 0 ? m.get(y) / mx : m.get(y));
      }
      let last = 0; for (const y of ys) if (norm.get(y) > 0) last = norm.get(y);
      if (!(last > 0)) return null;
      const out = new Map(); let carry = 0;
      for (const y of ys) {
        const v = norm.get(y);
        if (v > 0) carry = v;
        out.set(y, Math.min(1, carry / last));
      }
      return out;
    };
    const curveOf = (comp, pid) => {
      const m = acc[comp] && acc[comp].get(pid);
      if (!m || !m.size) return null;
      if (comp === 'm5') return stepCurve(m, (y) => m5YearMax.get(y) || 0);
      if (comp === 'stab') return stepCurve(m, null);
      return cumCurve(m);
    };
    const MIX = {
      m1: [['m1', 0.84], ['m6', 0.16]],
      m2: [['m2', 2 / 3], ['m3', 1 / 3]],
      m3: [['stab', 1]],
      m4: [['m4', 1]],
      m5: [['m5', 1]],
      m6: [],
    };
    const slotCurve = (slot, pid) => {
      const parts = MIX[slot];
      if (!parts || !parts.length) return null;
      const sv = S.get(pid) || {};
      const contrib = [];
      let total = 0;
      for (const [c, a] of parts) {
        const cur = curveOf(c, pid);
        const wgt = a * (sv[c] || 0);
        if (!cur || !(wgt > 0)) continue;
        contrib.push([cur, wgt]);
        total += wgt;
      }
      if (!contrib.length || !(total > 0)) return null;
      const ys = new Set();
      for (const [cur] of contrib) for (const y of cur.keys()) ys.add(y);
      const out = new Map();
      for (const y of [...ys].sort((a, b) => a - b)) {
        let v = 0;
        for (const [cur, wgt] of contrib) {
          let val = 0;
          for (const [yy, r] of cur) if (yy <= y && r > val) val = r;
          v += wgt * val;
        }
        out.set(y, Math.min(1, v / total));
      }
      return out;
    };
    const out = [];
    let pairs = 0, pids = 0;
    for (const pid of keep) {
      const cell = {};
      let any = false;
      for (const dim of ALL) {
        const curve = (dim === 'm2s' || dim === 'm2a')
          ? cumCurve(acc[dim].get(pid))
          : slotCurve(dim, pid);
        if (!curve || !curve.size) continue;
        const ys = [...curve.keys()].sort((a, b) => a - b);
        const parts = ys.map((y) => y + ':' + Math.round(1000 * curve.get(y)));
        if (!parts.length) continue;
        /* 去掉与上一年相同的比率（节省体积）：只留真正增长的点，但必须保留最后一点 */
        const slim = [];
        let prev = -1;
        for (let i = 0; i < parts.length; i++) {
          const r = +parts[i].split(':')[1];
          if (r === prev && i !== parts.length - 1) continue;
          slim.push(parts[i]); prev = r;
        }
        cell[dim] = slim.join(',');
        pairs += slim.length;
        any = true;
      }
      if (any) { out.push([pid].concat(ALL.map((d) => cell[d] || '')).join('\t')); pids++; }
    }
    /* 定长 9 列：pid + m1..m6 + m2s + m2a（该维没有事实就留空），build.js 直接按列取 */
    const head = ['pid'].concat(ALL).join('\t') + '\n';
    fs.writeFileSync(OUT, head + out.join('\n') + '\n', 'utf8');
    log('写出', path.basename(OUT), '|', pids, '人 |', pairs, '个 (年,比率) 点 |',
      (fs.statSync(OUT).size / 1048576).toFixed(2), 'MB');
  }).catch((e) => { console.error(e); process.exit(1); });
})();
