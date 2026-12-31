#!/usr/bin/env node
/* ============================================================================
   etl/cutoff_progress.js — 及格线统计「按比赛场次进度」重新统计与统计架构重建

   数据源（用户确认）：cubing.com、WCA 官网、以及内部下载的 WCA 数据模型
   即现有 cutoff/data.js 中已融合的 window.__DATA__ 快照
   （WCA developer dump 的轮次门槛 + WCA 成绩导出的人数 + cubing.com 的赛事别名/中文名）。

   统计口径（2026-12-31 定稿）：
   - 19,083 场比赛按开赛日期升序排列，comp 数组下标 i 即「第 i+1 场」的场次进度序号。
   - 横轴由「年份」改为「比赛场次进度」（等场次数量分箱，K 档，每档连续场次），
     每档标注场次序号区间、日期区间、累计场次占比。
   - 每场先按项目/轮次取代表值（有时限/及格线的轮次中位），再按进度分箱聚合
     （时限中位、及格线中位、设门槛比例、及格线÷时限中位）。
   - 保留全部原始明细 comps/rows/dates/people/quality，供前端按任意筛选动态重算分箱。

   产出：覆盖写回 cutoff/data.js（新增 meta.progress 与 prog 预聚合块，不删除任何原有字段）。
   用法：node etl/cutoff_progress.js
   ============================================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'cutoff', 'data.js');
const NBINS = 48; // 全局进度档数量（等场次数量分箱）

function median(arr) {
  if (!arr.length) return null;
  const a = arr.slice().sort((x, y) => x - y);
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

function loadSnapshot() {
  const s = fs.readFileSync(DATA_PATH, 'utf8');
  const i = s.indexOf('{');
  return JSON.parse(s.slice(i, s.lastIndexOf('}') + 1));
}

function main() {
  const D = loadSnapshot();
  const C = D.comps, DATES = D.dates, EV = D.events, CT = D.countries;
  const FMT = D.formats;
  const N = C.length;

  // 校验 comps 已按开赛日期升序（场次进度序号 = 下标 + 1）
  let monotonic = true;
  for (let i = 1; i < N; i++) if (C[i][3] < C[i - 1][3]) { monotonic = false; break; }
  if (!monotonic) throw new Error('comps 未按开赛日期升序，无法以 comp 下标作为场次进度序号');

  // 解码 rows（di,ci,ei,rcode,cut,tl,flags,fmt,ep；base36，'~'=null）
  const rows = D.rows.split(';').map(s => {
    const a = s.split(',');
    const g = k => a[k] === '~' ? null : parseInt(a[k], 36);
    const rc = parseInt(a[3], 36);
    return {
      di: g(0), comp: g(1), ei: g(2), rno: Math.floor(rc / 10), tot: rc % 10,
      cut: g(4), tl: g(5), flags: parseInt(a[6], 36), fmt: parseInt(a[7], 36), ep: parseInt(a[8], 36) || 0
    };
  });

  const EV_BY_IDX = EV.map((e, i) => ({ idx: i, id: e[0], zh: e[1], cat: e[3], cutUnit: e[5] }));

  // 每场 × 每项目 的代表值（只取首轮 official）：用于「每场取代表值」口径
  // compOf[comp][ei] = { tl:[], cut:[], ep, n }
  const byCompEv = new Array(N);
  for (let i = 0; i < N; i++) byCompEv[i] = new Array(EV.length);
  for (const r of rows) {
    if (r.rno !== 1) continue;
    const e = EV_BY_IDX[r.ei];
    if (e.cat !== 'official') continue;
    let ce = byCompEv[r.comp][r.ei];
    if (!ce) { ce = { tl: [], cut: [], ep: 0, n: 0, date: DATES[r.di] }; byCompEv[r.comp][r.ei] = ce; }
    ce.n++; if (r.ep > ce.ep) ce.ep = r.ep;
    if (r.tl !== null) ce.tl.push(r.tl);
    if (e.cutUnit === 'time' && r.cut !== null) ce.cut.push(r.cut);
  }

  // 等场次数量分箱：把 [0, N) 均分成 NBINS 档
  const bounds = [];
  for (let k = 0; k <= NBINS; k++) bounds.push(Math.min(N, Math.round(k * N / NBINS)));

  function bucketAgg(pred, pick) {
    // pred(compIdx, ei) -> 是否纳入该场该项目；pick(ce) -> {tl,cut,ep}
    const out = [];
    for (let k = 0; k < NBINS; k++) {
      const s0 = bounds[k], s1 = bounds[k + 1];
      const comps = s1 - s0;
      let nRows = 0, nTl = 0, nCut = 0;
      const tl = [], cut = [], ratio = [], ep = [];
      for (let ci = s0; ci < s1; ci++) {
        for (let ei = 0; ei < EV.length; ei++) {
          if (!pred(ci, ei)) continue;
          const ce = byCompEv[ci][ei];
          if (!ce) continue;
          nRows += ce.n;
          const p = pick(ce);
          if (p.tl !== null) { nTl++; tl.push(p.tl); }
          if (p.cut !== null) { nCut++; cut.push(p.cut); }
          if (p.tl !== null && p.cut !== null && p.tl > 0) ratio.push(p.cut / p.tl);
          if (p.ep) ep.push(p.ep);
        }
      }
      const tlMed = median(tl), cutMed = median(cut);
      out.push([
        s0 + 1, s1,                                   // 场次序号区间（1-based，含两端）
        C[s0][3], C[s1 - 1][3],                        // 起止日期
        comps, nRows,                                  // 场次数 / 首轮官方项目条目数
        tlMed === null ? null : Math.round(tlMed),     // 时限中位（厘秒）
        cutMed === null ? null : Math.round(cutMed),   // 及格线中位（厘秒）
        comps ? +(nTl / comps).toFixed(4) : 0,         // 有时限的场次比例（按每场每项目代表值计）
        comps ? +(nCut / comps).toFixed(4) : 0,        // 有及格线的场次比例
        ratio.length ? +median(ratio).toFixed(4) : null, // 及格线÷时限 中位
        ep.length ? Math.round(median(ep)) : 0         // 参赛人数中位
      ]);
    }
    return out;
  }

  // 全局（所有现行官方项目）与每个项目的进度档
  const prog = { K: NBINS, N, order: 'comps 按开赛日期升序，comp 下标 i = 第 i+1 场', buckets: {} };
  prog.buckets._all = bucketAgg((ci, ei) => EV_BY_IDX[ei].cat === 'official', ce => ({
    tl: ce.tl.length ? median(ce.tl) : null,
    cut: ce.cut.length ? median(ce.cut) : null,
    ep: ce.ep
  }));
  EV_BY_IDX.forEach(e => {
    if (e.cat !== 'official') return;
    prog.buckets[e.id] = bucketAgg((ci, ei) => ei === e.idx, ce => ({
      tl: ce.tl.length ? median(ce.tl) : null,
      cut: ce.cut.length ? median(ce.cut) : null,
      ep: ce.ep
    }));
  });

  D.meta.progress = {
    axis: 'competition-progress',
    nbins: NBINS,
    unit: '按比赛场次进度（等场次数量分箱，每档连续场次）',
    sources: ['cubing.com', 'WCA 官网', '内部 WCA 数据模型（developer dump + 成绩导出）'],
    note: '每场比赛按开赛日期升序编号第 1 场…第 ' + N + ' 场；每场每项目取首轮时限/及格线中位作代表值，再按进度分箱聚合。'
  };
  D.prog = prog;

  fs.writeFileSync(DATA_PATH, 'window.__DATA__ = ' + JSON.stringify(D) + ';\n', 'utf8');

  // 摘要输出
  const b333 = prog.buckets['333'];
  console.log('已写入', DATA_PATH, '(' + (fs.statSync(DATA_PATH).size / 1048576).toFixed(2) + ' MB)');
  console.log('场次', N, '进度档', NBINS, '项目档', Object.keys(prog.buckets).length);
  console.log('三阶首档', b333[0].slice(0, 10), '末档', b333[NBINS - 1].slice(0, 10));
}

main();
