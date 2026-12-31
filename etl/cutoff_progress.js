#!/usr/bin/env node
/* ============================================================================
   etl/cutoff_progress.js — 及格线统计「按比赛场次进度」重新统计与统计架构重建

   数据源（用户确认）：cubing.com、WCA 官网、以及内部下载的 WCA 数据模型
   即现有 cutoff/data.js 中已融合的 window.__DATA__ 快照
   （WCA developer dump 的轮次门槛 + WCA 成绩导出的人数 + cubing.com 的赛事别名/中文名）。

   统计口径（2026-12-31 修订 · 单场数据）：
   - 19,083 场比赛按开赛日期升序排列，comp 数组下标 i 即「第 i+1 场」的场次进度序号。
   - **不做中位聚合**：每场比赛直接采用该场首轮原始时限 / 及格线（单场数据），
     前端按 (comp+1, 原始值) 逐场落点，展示真实单场记录。
   - 等场次数量分箱（K 档）只用于「覆盖率」等比例统计：每档记录场次区间、日期区间、
     首轮条数、写了时限 / 及格线的比例、平均参赛人数（不做中位）。
   - 保留全部原始明细 comps/rows/dates/people/quality，供前端按任意筛选动态重算。

   产出：覆盖写回 cutoff/data.js（更新 meta.progress 与 prog 预聚合块，不删除任何原有字段）。
   用法：node etl/cutoff_progress.js
   ============================================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'cutoff', 'data.js');
const NBINS = 48; // 全局进度档数量（等场次数量分箱，仅用于覆盖率等比例统计）

function mean(arr) {
  if (!arr.length) return null;
  let s = 0; for (let i = 0; i < arr.length; i++) s += arr[i];
  return s / arr.length;
}

function loadSnapshot() {
  const s = fs.readFileSync(DATA_PATH, 'utf8');
  const i = s.indexOf('{');
  return JSON.parse(s.slice(i, s.lastIndexOf('}') + 1));
}

function main() {
  const D = loadSnapshot();
  const C = D.comps, DATES = D.dates, EV = D.events, CT = D.countries;
  const N = C.length;

  // 校验 comps 已按开赛日期升序（场次进度序号 = 下标 + 1）
  let monotonic = true;
  for (let i = 1; i < N; i++) if (C[i][3] < C[i - 1][3]) { monotonic = false; break; }
  if (!monotonic) throw new Error('comps 未按开赛日期升序，无法以 comp 下标作为场次进度序号');

  // 解码 rows（di,comp,ei,rcode,cut,tl,flags,fmt,ep；base36，'~'=null）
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

  // 每场 × 每项目 的首轮记录（单场原始值，不做任何中位/平均聚合）
  // firstRound[comp][ei] = { tl, cut, ep, date } | undefined
  const firstRound = new Array(N);
  for (let i = 0; i < N; i++) firstRound[i] = new Array(EV.length);
  for (const r of rows) {
    if (r.rno !== 1) continue;
    const e = EV_BY_IDX[r.ei];
    if (e.cat !== 'official') continue;
    const ce = firstRound[r.comp][r.ei] || { tl: null, cut: null, ep: 0, date: DATES[r.di] };
    if (r.tl !== null) ce.tl = r.tl; // 单场原始值，直接保留（不做中位）
    if (e.cutUnit === 'time' && r.cut !== null) ce.cut = r.cut;
    if (r.ep > ce.ep) ce.ep = r.ep;
    firstRound[r.comp][r.ei] = ce;
  }

  // 等场次数量分箱（与前端 progressBuckets 同一套 bounds，边界与归属严格一致）
  const bounds = [];
  for (let b = 0; b <= NBINS; b++) bounds.push(Math.min(N, Math.round(b * N / NBINS)));

  function bucketAgg(pred) {
    // 仅统计覆盖率等比例指标；不计算中位/平均门槛值
    const out = [];
    for (let b = 0; b < NBINS; b++) {
      const s0 = bounds[b], s1 = bounds[b + 1];
      const comps = s1 - s0;
      let nRows = 0, nTl = 0, nCut = 0;
      const ep = [];
      for (let ci = s0; ci < s1; ci++) {
        for (let ei = 0; ei < EV.length; ei++) {
          if (!pred(ci, ei)) continue;
          const ce = firstRound[ci][ei];
          if (!ce) continue;
          nRows++;
          if (ce.tl !== null) nTl++;
          if (ce.cut !== null) nCut++;
          if (ce.ep) ep.push(ce.ep);
        }
      }
      out.push([
        s0 + 1, s1,                                    // 场次序号区间（1-based，含两端）
        C[s0][3], C[s1 - 1][3],                        // 起止日期
        comps, nRows,                                  // 场次数 / 首轮官方项目条目数
        nTl, nCut,                                     // 有时限 / 有及格线的条数
        nRows ? +(nTl / nRows).toFixed(4) : 0,         // 写了还原时限的比例
        nRows ? +(nCut / nRows).toFixed(4) : 0,        // 写了及格线的比例
        ep.length ? Math.round(mean(ep)) : 0           // 平均参赛人数（非中位）
      ]);
    }
    return out;
  }

  // 全局（所有现行官方项目）与每个项目的进度档（只含覆盖率等比例指标）
  const prog = {
    K: NBINS, N,
    order: 'comps 按开赛日期升序；comp 下标 i = 全局第 i+1 场',
    aggregation: 'single-competition',
    note: '单场数据直接采用首轮原始还原时限 / 及格线（不做中位聚合）；buckets 只存每档覆盖率与平均参赛人数。',
    buckets: {}
  };
  prog.buckets._all = bucketAgg((ci, ei) => EV_BY_IDX[ei].cat === 'official');
  EV_BY_IDX.forEach(e => {
    if (e.cat !== 'official') return;
    prog.buckets[e.id] = bucketAgg((ci, ei) => ei === e.idx);
  });

  D.meta.progress = {
    axis: 'competition-progress',
    aggregation: 'single-competition',
    nbins: NBINS,
    unit: '按比赛场次进度（横轴 = 全局场次序号，第 1 场…第 N 场；分档仅用于覆盖率等比例统计）',
    sources: ['cubing.com', 'WCA 官网', '内部 WCA 数据模型（developer dump + 成绩导出）'],
    note: '每场比赛按开赛日期升序编号第 1 场…第 ' + N + ' 场；每场直接采用首轮原始还原时限与及格线（单场数据，不做中位聚合），按场次序号落点。'
  };
  D.prog = prog;

  fs.writeFileSync(DATA_PATH, 'window.__DATA__ = ' + JSON.stringify(D) + ';\n', 'utf8');

  // 摘要输出
  const b333 = prog.buckets['333'];
  console.log('已写入', DATA_PATH, '(' + (fs.statSync(DATA_PATH).size / 1048576).toFixed(2) + ' MB)');
  console.log('场次', N, '进度档', NBINS, '项目档', Object.keys(prog.buckets).length, '聚合口径', prog.aggregation);
  console.log('三阶首档（前 12 列）', b333[0].slice(0, 12), '末档', b333[NBINS - 1].slice(0, 12));
}

main();
