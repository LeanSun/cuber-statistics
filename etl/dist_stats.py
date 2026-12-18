#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
etl/dist_stats.py — WCA 全项目成绩分布直方图（趣味统计「成绩分布」页用）

从 WCA 官方导出 zip 直接统计（全量，不依赖站点 data.js）：
  · results.tsv         → 每轮「单次最好成绩」与「官方平均」（best / avg），以及按选手去重的个人最佳（pb / pavg）
  · result_attempts.tsv → 每一次单独尝试（attempts 口径，经 result_id 关联项目）
输出 api/result_dist.json（体积约百 KB），供前端按项目 / 口径切换绘制柱状图，
并附正态 / 对数正态拟合参数、R²、KS 距离、偏度、峰度等统计量。

用法：
  python3 etl/dist_stats.py --zip data/raw/WCA_export_*.tsv.zip --out api/result_dist.json \
      --ver v2.0.2 --date 2026-10-15
"""
import argparse
import array
import collections
import datetime
import json
import math
import os
import sys
import time
import zipfile

# 事件 → (格式, 统计单位)
# time  : 原始值为百分之一秒（v/100 = 秒）
# fm    : best/attempts 原始值为步数；average 原始值为步数×100
# multi : 原始值是编码，换算成「得分 = 成功数 − 失败数」
EV_FMT = {
    '333': 'time', '222': 'time', '444': 'time', '555': 'time', '666': 'time', '777': 'time',
    '333oh': 'time', '333bf': 'time', '444bf': 'time', '555bf': 'time', '333ft': 'time',
    'clock': 'time', 'minx': 'time', 'pyram': 'time', 'skewb': 'time', 'sq1': 'time',
    'magic': 'time', 'mmagic': 'time',
    '333fm': 'fm', '333mbf': 'multi', '333mbo': 'multi',
}
# 站点事件顺序（与 js/calc.js EVENTS 一致；输出按此排序，缺项自动忽略）
EV_ORDER = ['333', '222', '444', '555', '666', '777', '333oh', '333bf', '444bf', '555bf',
            '333mbf', '333fm', 'clock', 'minx', 'pyram', 'skewb', 'sq1',
            '333ft', 'magic', 'mmagic', '333mbo']

# 直方图：主体（p1–p99）按 CORE_BINS 目标细分，快端只合并真空桶（头部成绩完整保留），
# 慢端人数不足总数 TAIL_SHARE（0.1%）的稀疏桶向内合并成宽桶；覆盖 [min,max] 全量，
# 既不截尾也不丢样本。MAX_BINS 是最终展示桶数上限。
CORE_BINS = 56
TAIL_SHARE = 0.001
MAX_BINS = 80
# 默认展示口径：剔除最慢的 0.1%（尾端），快端极值始终保留。
# 产物同时给出 full 版本，用户可在页面切换为「保留」。
TAIL_TRIM_Q = 99.9
# 最少步专用：横轴从当前 WR 起，80 步以内逐格细分，>=80 统一归入「80+」。
FM_CAP = 80
# 候选步长（显示单位：秒 / 步 / 分）
STEP_CANDS = {
    'sec': [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 15, 20, 30, 60, 120, 300],
    'moves': [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 3, 5, 10, 20, 50],
    'pts': [1, 2, 4, 8, 16],
}


def fmt_multi_points(v):
    """WCA 多盲原始编码 → 得分（成功数 − 失败数）。
    新制 0DDTTTTTMM（数值 <1e9，DD 占前两位）：得分 = 99 − DD；
    旧制 1SSAATTTTT（数值 ≥1e9）：solved = 99 − SS，attempted = AA，得分 = 2·solved − attempted。"""
    if v >= 1000000000:
        s = str(v).zfill(10)
        ss = int(s[1:3])
        aa = int(s[3:5])
        solved = 99 - ss
        return 2 * solved - aa
    s = str(v).zfill(9)
    dd = int(s[0:2])
    return 99 - dd


def to_x(fmt, track, raw):
    """原始值 → 显示单位（秒 / 步 / 分）。"""
    if fmt == 'time':
        return raw / 100.0
    if fmt == 'fm':
        return raw / 100.0 if track == 'avg' else float(raw)
    return float(fmt_multi_points(raw))


def raw_scale(fmt, track):
    """显示单位 × scale = 原始值（用于把步长换算回原始整数）。"""
    if fmt == 'time':
        return 100
    if fmt == 'fm':
        return 100 if track == 'avg' else 1
    return 1


UNIT_OF = {'time': 'sec', 'fm': 'moves', 'multi': 'pts'}


def phi(z):
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def percentile(sorted_keys, cum, n, q):
    """q 为百分位（0~100），取累计计数首次达到 q% 的那个值（最近秩）。"""
    target = n * q / 100.0
    lo, hi = 0, len(sorted_keys) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if cum[mid] >= target:
            hi = mid
        else:
            lo = mid + 1
    return sorted_keys[lo]


def trim_freq(freq, q=TAIL_TRIM_Q):
    """剔除最慢的 q 分以上尾部（默认 99.9 分位），快端极值一律保留。

    返回 (保留的 Counter, 剔除条数, 分界原始值)。分界值用最近秩分位数，
    与 percentile() 同口径；并列值整组保留，避免同一成绩被拆到两个版本。
    """
    keys = sorted(freq.keys())
    n = sum(freq.values())
    cum = []
    acc = 0
    for k in keys:
        acc += freq[k]
        cum.append(acc)
    cut = percentile(keys, cum, n, q)
    kept = collections.Counter({k: c for k, c in freq.items() if k <= cut})
    return kept, n - sum(kept.values()), cut


def fm_bins(keys, freq, scale, wr):
    """最少步专用分桶：[wr, wr+1) … [79, 80) 逐格细分，[80, +∞) 归入 80+。

    wr 取当前世界纪录步数（由 results.tsv 的最小单次推出），所有口径共用同一起点；
    average 口径原始值是「步数×100」，先除以 scale 再向下取整。
    """
    bins = [0] * (FM_CAP - wr + 1)          # 最后一份是 80+
    for k in keys:
        x = k / scale
        if x >= FM_CAP:
            bins[-1] += freq[k]
        elif x <= wr:
            bins[0] += freq[k]              # 快端极值保底，不因浮点/并列越界丢失
        else:
            i = int(math.floor(x)) - wr
            bins[min(i, len(bins) - 1)] += freq[k]
    # 末尾再补一条与 80 相同的边界：counts 最后一个桶是开放的 [80,∞)，
    # 前端仍按「bins+1 条边界」解析；重复边界只出现在开放桶，图表另用 80+ 标签。
    edges = [float(wr + i) for i in range(FM_CAP - wr + 1)] + [float(FM_CAP)]
    return edges, bins, scale, wr * scale, None, True, '80+'


def adaptive_bins(keys, freq, scale, unit):
    """变宽直方图：头部细分、稀疏尾部合并，覆盖 [min,max] 全量。

    返回 (edges, counts, step_raw, x0_raw, thr)：edges 长度 = bins+1，
    每个桶的宽度可以不同；前端按真实数值轴画柱，因此主体形状与截尾版一致，
    但两端极值全部入桶。
    """
    n = sum(freq.values())
    lo_r, hi_r = keys[0], keys[-1]
    cum = []
    acc = 0
    for k in keys:
        acc += freq[k]
        cum.append(acc)

    def praw(q):
        target = n * q / 100.0
        a, b = 0, len(keys) - 1
        while a < b:
            m = (a + b) // 2
            if cum[m] >= target:
                b = m
            else:
                a = m + 1
        return keys[a]

    p1r, p99r = praw(1), praw(99)
    if p99r <= p1r:
        p1r, p99r = lo_r, hi_r
    # 步长只按主体跨度选：让 p1–p99 落在 ~CORE_BINS 个细桶里
    step_raw = max(1, int(round(STEP_CANDS[unit][-1] * scale)))
    for c in STEP_CANDS[unit]:
        s = max(1, int(round(c * scale)))
        if (p99r - p1r) // s <= CORE_BINS:
            step_raw = s
            break
    x0 = (lo_r // step_raw) * step_raw
    x1 = (hi_r // step_raw + 1) * step_raw      # 严格大于 max，保住最大值
    nb = max(1, (x1 - x0) // step_raw)
    fine = [0] * nb
    for k in keys:
        fine[(k - x0) // step_raw] += freq[k]

    thr = max(1, int(math.ceil(n * TAIL_SHARE)))
    bins = [[x0 + i * step_raw, x0 + (i + 1) * step_raw, fine[i]] for i in range(nb)]

    # 快端（头部）：只吞掉真空桶，有人的桶一律保持细分
    while len(bins) > 1 and bins[0][2] == 0:
        bins[1][0] = bins[0][0]
        bins[1][2] += bins[0][2]
        bins.pop(0)
    # 慢端（中位数之后）：把连续稀疏桶（各 <0.1%）攒成人数接近阈值的宽桶。
    # ★ 不并入前一个密集桶：否则宽桶会突然攒到几千人，图上出现虚假的「第二个峰」。
    med_r = praw(50)
    merged = []
    pending = None
    for a, b, c in bins:
        if a < med_r or c >= thr:
            if pending is not None:
                merged.append(pending)
                pending = None
            merged.append([a, b, c])
        else:
            if pending is None:
                pending = [a, b, c]
            else:
                pending[1] = b
                pending[2] += c
            if pending[2] >= thr:
                merged.append(pending)
                pending = None
    if pending is not None:
        merged.append(pending)
    bins = merged
    # 桶数上限：优先合并慢端计数最小的一对（同计数时取更靠尾部）
    while len(bins) > MAX_BINS:
        best_i, best_key = 0, None
        for i in range(len(bins) - 1):
            key = (bins[i][2] + bins[i + 1][2], -i)
            if best_key is None or key < best_key:
                best_key, best_i = key, i
        bins[best_i][1] = bins[best_i + 1][1]
        bins[best_i][2] += bins[best_i + 1][2]
        del bins[best_i + 1]

    edges = [b[0] / scale for b in bins] + [bins[-1][1] / scale]
    return edges, [b[2] for b in bins], step_raw, x0, thr


def analyse(freq, fmt, track, wr=None):
    """由 {raw: count} 计算统计量、拟合曲线与两套直方图。

    顶层为默认口径（剔除最慢 0.1%，快端极值保留），full 为全量口径；
    两者的样本量、统计量与拟合曲线各自独立，前端切换时指标也跟着换。
    """
    if not freq:
        return None
    scale = raw_scale(fmt, track)

    def variant(fr, omitted):
        keys = sorted(fr.keys())
        n = sum(fr.values())
        if n <= 0:
            return None
        mean_r = sum(k * fr[k] for k in keys) / n
        min_r, max_r = keys[0], keys[-1]
        s2 = s3 = s4 = 0.0
        for k in keys:
            d = k - mean_r
            c = fr[k]
            s2 += c * d * d
            s3 += c * d * d * d
            s4 += c * d * d * d * d
        var_r = s2 / n
        sd_r = math.sqrt(var_r) if var_r > 0 else 0.0
        skew = (s3 / n) / (sd_r ** 3) if sd_r > 0 else 0.0
        kurt = ((s4 / n) / (var_r ** 2) - 3.0) if var_r > 0 else 0.0

        log_ok = min_r > 0
        mu_l = sd_l = skew_l = kurt_l = 0.0
        if log_ok:
            sum_l = sum(fr[k] * math.log(k / scale) for k in keys)
            mu_l = sum_l / n
            l2 = l3 = l4 = 0.0
            for k in keys:
                d = math.log(k / scale) - mu_l
                c = fr[k]
                l2 += c * d * d
                l3 += c * d * d * d
                l4 += c * d * d * d * d
            var_l = l2 / n
            sd_l = math.sqrt(var_l)
            if sd_l > 0:
                skew_l = (l3 / n) / (sd_l ** 3)
                kurt_l = (l4 / n) / (var_l ** 2) - 3.0

        cum = []
        acc = 0
        for k in keys:
            acc += fr[k]
            cum.append(acc)

        def pct(q):
            return percentile(keys, cum, n, q) / scale

        p1, p5, p25, p50, p75, p95, p99 = (pct(q) for q in (1, 5, 25, 50, 75, 95, 99))

        is_fm = (fmt == 'fm' and wr is not None)
        if is_fm:
            edges, counts, step_raw, x0_raw, tail_thr, open_end, last_label = fm_bins(keys, fr, scale, wr)
        else:
            edges, counts, step_raw, x0_raw, tail_thr = adaptive_bins(keys, fr, scale, UNIT_OF[fmt])
            open_end, last_label = False, None
        bins = len(counts)
        mu = mean_r / scale
        sigma = sd_r / scale
        vis_n = sum(counts)

        def bin_prob(a, b, log_scale):
            if log_scale:
                a = max(a, 1e-12)
                lo, hi = math.log(a), math.log(b)
                mid, spread = mu_l, sd_l
            else:
                lo, hi = a, b
                mid, spread = mu, sigma
            if spread <= 0:
                return 0.0
            return phi((hi - mid) / spread) - phi((lo - mid) / spread)

        exp_n_raw = []
        for i in range(bins):
            b = float('inf') if (open_end and i == bins - 1) else edges[i + 1]
            exp_n_raw.append(bin_prob(edges[i], b, False))
        tot_n = sum(exp_n_raw) or 1.0
        normal_curve = [round(vis_n * v / tot_n, 3) for v in exp_n_raw]

        log_curve = None
        if log_ok and sd_l > 0:
            exp_l_raw = []
            for i in range(bins):
                b = float('inf') if (open_end and i == bins - 1) else edges[i + 1]
                exp_l_raw.append(bin_prob(edges[i], b, True))
            tot_l = sum(exp_l_raw) or 1.0
            log_curve = [round(vis_n * v / tot_l, 3) for v in exp_l_raw]

        def r2(curve, obs):
            if not curve:
                return None
            ym = sum(obs) / len(obs) if obs else 0.0
            sst = sum((v - ym) ** 2 for v in obs)
            sse = sum((o - e) ** 2 for o, e in zip(obs, curve))
            return round(1.0 - sse / sst, 4) if sst > 0 else None

        ks_n = ks_l = 0.0
        for i, k in enumerate(keys):
            x = k / scale
            emp = cum[i] / n
            if sigma > 0:
                ks_n = max(ks_n, abs(emp - phi((x - mu) / sigma)))
            if log_ok and sd_l > 0:
                ks_l = max(ks_l, abs(emp - phi((math.log(x) - mu_l) / sd_l)))

        fit = {
            'normal': {
                'mu': round(mu, 4), 'sigma': round(sigma, 4),
                'r2': r2(normal_curve, counts), 'ks': round(ks_n, 4),
            },
            'lognormal': ({
                'mu': round(mu_l, 4), 'sigma': round(sd_l, 4),
                'r2': r2(log_curve, counts), 'ks': round(ks_l, 4),
            } if log_curve else None),
        }

        def rnd(x, nd=3):
            return round(x, nd)

        hist = {
            'x0': round(x0_raw / scale, 4),
            'step': round(step_raw / scale, 4),
            'edges': [round(e, 4) for e in edges],
            'variable': not is_fm,
            'tailThreshold': tail_thr,
            'bins': bins,
            'counts': counts,
            'normal': normal_curve,
            'lognormal': log_curve,
            'omitted': omitted,
        }
        if open_end:
            hist['openEnd'] = True
            hist['lastLabel'] = last_label
        return {
            'n': n,
            'stats': {
                'min': rnd(min_r / scale), 'max': rnd(max_r / scale),
                'mean': rnd(mu), 'sd': rnd(sigma),
                'skew': rnd(skew), 'kurt': rnd(kurt),
                'skewLog': rnd(skew_l) if log_ok else None,
                'kurtLog': rnd(kurt_l) if log_ok else None,
                'p1': rnd(p1), 'p5': rnd(p5), 'p25': rnd(p25), 'p50': rnd(p50),
                'p75': rnd(p75), 'p95': rnd(p95), 'p99': rnd(p99),
            },
            'fit': fit, 'hist': hist,
        }

    full = variant(freq, 0)
    if full is None:
        return None
    # 最少步的慢端极值已统一进「80+」桶，不再按 0.1% 剔除；否则 80+ 默认恒空。
    if fmt == 'fm':
        kept, omitted, cut = freq, 0, max(freq)
    else:
        kept, omitted, cut = trim_freq(freq)
    trim = variant(kept, omitted) if omitted else full
    return {
        'n': trim['n'], 'stats': trim['stats'], 'fit': trim['fit'], 'hist': trim['hist'],
        'trim': {
            'q': TAIL_TRIM_Q, 'omitted': omitted, 'kept': trim['n'],
            'threshold': round(cut / scale, 4), 'skipped': fmt == 'fm',
        },
        'full': full,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--zip', required=False, help='WCA 导出 zip 路径')
    ap.add_argument('--dir', required=False, help='已解压的导出目录（可选，与 --zip 二选一）')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'api', 'result_dist.json'))
    ap.add_argument('--ver', default='')
    ap.add_argument('--date', default='')
    args = ap.parse_args()
    if not args.zip and not args.dir:
        ap.error('需要 --zip 或 --dir')

    t0 = time.time()
    zf = zipfile.ZipFile(args.zip) if args.zip else None

    def find_entry(suffix):
        for name in zf.namelist():
            if name.endswith(suffix):
                return name
        raise SystemExit('未找到 zip 内条目：' + suffix)

    def open_tsv(suffix):
        if zf:
            return zf.open(find_entry(suffix))
        for fn in os.listdir(args.dir):
            if fn.endswith(suffix):
                return open(os.path.join(args.dir, fn), 'rb')
        raise SystemExit('目录中未找到：' + suffix)

    # ---------- 1) results.tsv：best / average ----------
    best_freq = collections.defaultdict(collections.Counter)
    avg_freq = collections.defaultdict(collections.Counter)
    # 个人最好成绩：同一位选手在同一项目只保留一次，纵轴才是真正的「人数」。
    pb_best = collections.defaultdict(dict)
    pb_avg = collections.defaultdict(dict)
    rid_ev = array.array('H')
    ev_ix = {}

    with open_tsv('results.tsv') as f:
        head = f.readline().decode('utf-8').rstrip('\r\n').split('\t')
        cix = {k: i for i, k in enumerate(head)}
        ci_id = cix.get('id', 0)
        ci_best = cix['best']
        ci_avg = cix['average']
        ci_ev = cix['event_id']
        ci_person = cix.get('person_id')
        rows = 0
        for line in f:
            p = line.rstrip(b'\r\n').split(b'\t')
            if len(p) <= max(ci_id, ci_best, ci_avg, ci_ev):
                continue
            rows += 1
            ev = p[ci_ev].decode('utf-8')
            if ev not in EV_FMT:
                continue
            fmt = EV_FMT[ev]
            b = int(p[ci_best]) if p[ci_best] else 0
            a = int(p[ci_avg]) if p[ci_avg] else 0
            pid = p[ci_person].decode('utf-8') if ci_person is not None and p[ci_person] else ''
            if b > 0:
                if not (fmt == 'multi'):
                    best_freq[ev][b] += 1
                else:
                    best_freq[ev][fmt_multi_points(b)] += 1
                if pid:
                    old = pb_best[ev].get(pid)
                    if old is None or b < old:
                        pb_best[ev][pid] = b
            if a > 0:
                if fmt == 'multi':
                    # 多盲没有 average 条目（a=0），这里不会进入
                    pass
                else:
                    avg_freq[ev][a] += 1
                    if pid:
                        old = pb_avg[ev].get(pid)
                        if old is None or a < old:
                            pb_avg[ev][pid] = a
            rid = int(p[ci_id]) if p[ci_id] else 0
            if rid > 0:
                ix = ev_ix.setdefault(ev, len(ev_ix) + 1)
                if rid >= len(rid_ev):
                    grow = max(len(rid_ev) * 2, rid + 1, 1 << 20)
                    rid_ev.extend(array.array('H', [0]) * (grow - len(rid_ev)))
                rid_ev[rid] = ix
    print('results rows=%d  elapsed=%.1fs' % (rows, time.time() - t0), file=sys.stderr)

    # ---------- 2) result_attempts.tsv：每一次尝试 ----------
    att_freq = collections.defaultdict(collections.Counter)
    att_rows = 0
    if zf is not None or any(fn.endswith('result_attempts.tsv') for fn in os.listdir(args.dir)):
        try:
            with open_tsv('result_attempts.tsv') as f:
                head = f.readline().decode('utf-8').rstrip('\r\n').split('\t')
                cix = {k: i for i, k in enumerate(head)}
                ci_v = cix['value']
                ci_r = cix['result_id']
                ev_by_ix = {v: k for k, v in ev_ix.items()}
                for line in f:
                    p = line.rstrip(b'\r\n').split(b'\t')
                    if len(p) <= max(ci_v, ci_r):
                        continue
                    att_rows += 1
                    v = int(p[ci_v]) if p[ci_v] else 0
                    if v <= 0:
                        continue
                    rid = int(p[ci_r]) if p[ci_r] else 0
                    if rid <= 0 or rid >= len(rid_ev):
                        continue
                    ev = ev_by_ix.get(rid_ev[rid])
                    if not ev:
                        continue
                    fmt = EV_FMT[ev]
                    if fmt == 'multi':
                        att_freq[ev][fmt_multi_points(v)] += 1
                    else:
                        att_freq[ev][v] += 1
        except Exception as e:
            print('result_attempts 读取失败（跳过 attempts 口径）：%s' % e, file=sys.stderr)
    print('attempts rows=%d  elapsed=%.1fs' % (att_rows, time.time() - t0), file=sys.stderr)

    # ---------- 3) 统计 → JSON ----------
    # 最少步横轴起点 = 当前 WR 单次步数（全部口径共用，不用各轨自己的最小值）
    fm_wr = min((k for k in best_freq.get('333fm', {}) if k > 0), default=None)
    events_out = {}
    order = [e for e in EV_ORDER if e in best_freq or e in avg_freq or e in att_freq or e in pb_best or e in pb_avg]
    for ev in order:
        fmt = EV_FMT[ev]

        def person_freq(src, track):
            fr = collections.Counter()
            for raw in src.get(ev, {}).values():
                fr[fmt_multi_points(raw) if fmt == 'multi' else raw] += 1
            return fr

        tracks = (
            ('pb', person_freq(pb_best, 'best')),
            ('pavg', person_freq(pb_avg, 'avg')),
            ('attempts', att_freq.get(ev)),
            ('best', best_freq.get(ev)),
            ('avg', avg_freq.get(ev)),
        )
        tr = {}
        for track, fr in tracks:
            if not fr:
                continue
            scale_track = 'avg' if track == 'pavg' else 'best' if track == 'pb' else track
            r = analyse(fr, fmt, scale_track, fm_wr if ev == '333fm' else None)
            if r and r['n'] > 0:
                tr[track] = r
        if not tr:
            continue
        events_out[ev] = {'fmt': fmt, 'unit': UNIT_OF[fmt], 'tracks': tr}
        print('  %-8s %s' % (ev, ' '.join('%s n=%d' % (k, v['n']) for k, v in tr.items())), file=sys.stderr)

    out = {
        'generated': args.date or datetime.date.today().isoformat(),
        'ver': args.ver or '',
        'source': 'WCA official export · all official results',
        'events': events_out,
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    sz = os.path.getsize(args.out)
    print(' wrote %s (%.1f KB, %d events) in %.1fs' % (args.out, sz / 1024.0, len(events_out), time.time() - t0), file=sys.stderr)


if __name__ == '__main__':
    main()
