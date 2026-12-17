#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建期生成「无 JS 可读」的静态摘要页 + sitemap + favicon.ico。

站点是 hash 路由 SPA：不执行 JS 的爬虫 / 微信内置抓取只能看到「页面加载中…」。
这里从当周 ETL 产出的 js/data.js 里读出真实 Top 20 与模型口径，生成 4 张纯 HTML
摘要页（canonical 指回对应的 SPA 路由），让站点主题、榜单、模型说明可被索引，
用户点进来也能一键跳到完整交互版。

由 .github/workflows/update-data.yml 在每次数据重建后调用，无需手工维护。
用法：python3 etl/build_seo.py
"""
import os
import json
import html
import struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'js', 'data.js')
SEO_DIR = os.path.join(ROOT, 'seo')
SITE = 'https://leansun.github.io/cuber-statistics/'
SIX_LABEL = [('m1', '纪录持有', 'Record holding'), ('m2', '赛事成就', 'Achievements'),
             ('m3', '稳定性', 'Stability'), ('m4', '统治力', 'Dominance'),
             ('m5', '当前水平', 'Kinch'), ('m6', '待定', 'Reserved')]


def read_data():
    with open(DATA, encoding='utf-8') as f:
        s = f.read()
    dec = json.JSONDecoder()
    i = s.find('var CFG = ')
    if i < 0:
        raise SystemExit('build_seo: 找不到 var CFG，data.js 不是本项目的产物')
    cfg, _ = dec.raw_decode(s, i + len('var CFG = '))
    meta = cfg.get('meta', {})

    def first_array(marker, n=20):
        j = s.find(marker)
        if j < 0:
            return []
        pos = j + len(marker)
        while pos < len(s) and s[pos] != '[':
            pos += 1
        pos += 1
        out = []
        for _ in range(n):
            while pos < len(s) and s[pos] in ' \t\r\n,':
                pos += 1
            if pos >= len(s) or s[pos] == ']':
                break
            obj, pos = dec.raw_decode(s, pos)
            out.append(obj)
        return out

    rows = []
    if 'var COLS = ' in s:
        # WCP1 列式核（2026-11-12 起）：
        #   var COLS = [[列0 的 N 个值], …];
        #   (__wcpExpand)(PLAYERS, COLS, KEYS, N, DETAIL_N);
        # 行序即总分降序（与旧 SLIM 一致），取前 20 行；six 列已定点化 ×100，
        # 下标 6 是六维小计 t，除以 100 还原。
        j = s.find('var COLS = ')
        cols, _ = dec.raw_decode(s, j + len('var COLS = '))
        k = s.rfind(')(PLAYERS, COLS, ')
        keys, _ = dec.raw_decode(s, s.find('[', k))
        ni, ci, si = keys.index('name'), keys.index('country'), keys.index('six')
        n = len(cols[0]) if cols else 0
        for r in range(min(n, 20)):
            six = cols[si][r]
            score = (six[6] / 100.0) if isinstance(six, list) and len(six) > 6 else 0
            rows.append((cols[ni][r], cols[ci][r], score))
    elif '__WCA_DETAIL_PENDING' in s:
        # 新格式：主包是全量紧凑档 SLIM = [[...], ...]
        j = s.find('var SLIM_KEYS = ')
        keys, _ = dec.raw_decode(s, j + len('var SLIM_KEYS = '))
        ni, ci, si = keys.index('name'), keys.index('country'), keys.index('six')
        for row in first_array('var SLIM = '):
            six = row[si] if si < len(row) else None
            score = six[6] if isinstance(six, list) and len(six) > 6 else 0
            rows.append((row[ni], row[ci], score))
    else:
        # 旧格式：PLAYERS 是完整对象数组
        for p in first_array('var PLAYERS = '):
            six = p.get('six') or {}
            rows.append((p.get('name', ''), p.get('country', ''),
                         six.get('t') or p.get('overall') or 0))
    return meta, rows


def esc(x):
    return html.escape(str(x if x is not None else ''), quote=True)


def page(slug, title, desc, body, spa_hash):
    canonical = SITE + spa_hash
    return f'''<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} · Cube GOAT</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="{esc(canonical)}">
<link rel="alternate" hreflang="zh-CN" href="{esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Cube GOAT">
<meta property="og:title" content="{esc(title)} · Cube GOAT">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(canonical)}">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../css/style.css">
<style>
.seo{{max-width:860px;margin:0 auto;padding:44px 20px 64px;line-height:1.8;color:var(--text)}}
.seo h1{{font-size:30px;margin:18px 0 8px;letter-spacing:.3px}}
.seo h2{{font-size:19px;margin:30px 0 10px}}
.seo p{{color:var(--text-2);margin:0 0 14px}}
.seo a{{color:var(--accent)}}
.seo .back{{font-size:13px;text-decoration:none}}
.seo .lead{{font-size:15px;color:var(--text)}}
.seo .notice{{padding:12px 16px;border:1px solid var(--border);border-radius:10px;background:var(--bg-elev);font-size:13px}}
.seo table{{width:100%;border-collapse:collapse;margin:14px 0 24px;font-size:14px}}
.seo th,.seo td{{padding:9px 12px;border-bottom:1px solid var(--border);text-align:left}}
.seo th{{color:var(--text-3);font-size:12px;font-weight:600}}
.seo td.num,.seo th.num{{text-align:right;font-variant-numeric:tabular-nums}}
.seo ul{{color:var(--text-2);padding-left:22px}}
.seo li{{margin:6px 0}}
.seo .foot{{margin-top:38px;padding-top:16px;border-top:1px solid var(--border);font-size:12px;color:var(--text-3)}}
.seo .cta{{display:inline-block;margin:6px 0 22px;padding:9px 18px;border-radius:9px;background:var(--accent);color:#fff;text-decoration:none;font-weight:600}}
</style>
</head>
<body>
<main class="seo">
  <a class="back" href="../">← Cube GOAT 首页</a>
  <h1>{esc(title)}</h1>
  <p class="lead">{esc(desc)}</p>
  <p class="notice">本页是为搜索引擎与未启用 JavaScript 的环境生成的静态摘要，内容随每周 WCA 数据导出更新。<a href="../{esc(spa_hash)}">打开完整交互版 →</a></p>
  <a class="cta" href="../{esc(spa_hash)}">进入交互版</a>
{body}
  <p class="foot">数据来源：World Cube Association 官方成绩导出 · 模型版本 v1.0 ·
    <a href="../#/model">评分原理</a> · <a href="../">首页</a></p>
</main>
</body>
</html>
'''


def make_ico(path):
    """不依赖 Pillow：直接写 32x32 / 32bpp 的 ICO（BMP DIB + AND mask）。"""
    w = h = 32
    palette = [(0x7b, 0x7b, 0xff), (0x93, 0xcb, 0xff), (0x79, 0xcc, 0x4a),
               (0x6a, 0x67, 0xfe), (0xf5, 0xa7, 0x00), (0xff, 0x85, 0xb5),
               (0xc3, 0xc3, 0x00), (0x66, 0xd1, 0xff), (0xff, 0x9c, 0x8b)]
    xor = bytearray()
    for y in range(h - 1, -1, -1):          # BMP 是自下而上
        for x in range(w):
            cx, cy = x // 11, y // 11
            if cx < 3 and cy < 3 and (x % 11) < 9 and (y % 11) < 9:
                r, g, b = palette[cy * 3 + cx]
                xor += bytes((b, g, r, 255))
            else:
                xor += bytes((17, 17, 13, 255))
    and_mask = bytearray((w // 8) * h)
    dib = struct.pack('<IiiHHIIiiII', 40, w, h * 2, 1, 32, 0,
                      len(xor) + len(and_mask), 0, 0, 0, 0) + xor + and_mask
    ico = struct.pack('<HHH', 0, 1, 1) + struct.pack(
        '<BBBBHHII', w, h, 0, 0, 1, 32, len(dib), 22) + dib
    with open(path, 'wb') as f:
        f.write(ico)


def read_cfg():
    with open(DATA, encoding='utf-8') as f:
        txt = f.read()
    i = txt.find('var CFG = ')
    return json.JSONDecoder().raw_decode(txt, i + len('var CFG = '))[0]


def api_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


def read_all_top(n=500):
    """从 data.js 读出前 n 名（id / name / country / score），供静态页与 API 用。"""
    with open(DATA, encoding='utf-8') as f:
        s = f.read()
    dec = json.JSONDecoder()
    out = []
    j = s.find('var COLS = ')
    if j >= 0:
        cols, _ = dec.raw_decode(s, j + len('var COLS = '))
        k = s.rfind(')(PLAYERS, COLS, ')
        keys, _ = dec.raw_decode(s, s.find('[', k))
        ii, ni, ci, si = keys.index('id'), keys.index('name'), keys.index('country'), keys.index('six')
        for r in range(min(len(cols[0]), n)):
            six = cols[si][r]
            score = (six[6] / 100.0) if isinstance(six, list) and len(six) > 6 else 0
            out.append((cols[ii][r], cols[ni][r], cols[ci][r], score))
    else:
        j = s.find('var SLIM = ')
        if j >= 0:
            keys, _ = dec.raw_decode(s, s.find('[', s.find('var SLIM_KEYS = ')))
            ii, ni, ci, si = keys.index('id'), keys.index('name'), keys.index('country'), keys.index('six')
            for row in first_array('var SLIM = ', n):
                six = row[si] if si < len(row) else None
                score = six[6] if isinstance(six, list) and len(six) > 6 else 0
                out.append((row[ii], row[ni], row[ci], score))
    return out


def vig(netloc_path, title, desc, body, spa_hash):
    """与 page() 同款外壳，层级深两级（seo/xxx/）时把 ../ 换成 ../../。"""
    return page(None, title, desc, body, spa_hash).replace('href="../', 'href="../../')


def main():
    meta, rows = read_data()
    updated = meta.get('updated', '')
    version = meta.get('exportVersion', '')
    players = meta.get('players', 0)
    weights = meta.get('sixWeights', {})
    os.makedirs(SEO_DIR, exist_ok=True)

    top_rows = '\n'.join(
        '<tr><td class="num">%d</td><td>%s</td><td>%s</td><td class="num">%s</td></tr>' % (
            i + 1, esc(name), esc(country), ('%.2f' % float(score)) if score else '—')
        for i, (name, country, score) in enumerate(rows[:20]))
    top_table = ('<h2>综合总榜前 20 名（六维加权总分）</h2>'
                 '<table><thead><tr><th scope="col" class="num">#</th>'
                 '<th scope="col">选手</th><th scope="col">国家/地区</th>'
                 '<th scope="col" class="num">总分</th></tr></thead><tbody>'
                 + top_rows + '</tbody></table>')

    rank_body = top_table + (
        '<h2>排名口径</h2><p>总分 = Σ(维度分 × 维度权重)，六个维度分别是纪录持有、赛事成就、'
        '稳定性、统治力、当前水平（Kinch）与待定（预留空槽，权重 0）。各维度在筛选范围内按榜首归一，'
        '维度内部先按项目小计 × 项目系数累加，项目系数采用与参赛人数无关的 rank 比例档。</p>'
        '<p>榜单收录全部 %s 位 WCA 注册选手中的可排名部分，搜索可查到全部注册者。'
        '可按地区、性别、项目、成绩口径（单次/平均）与年份区间筛选，并支持选手 PK。</p>' % f'{players:,}')

    weight_list = ''.join(
        '<li><b>%s %s（%s）</b> × %.2f</li>' % (k, zh, en, weights.get(k, 0))
        for k, zh, en in SIX_LABEL)
    model_body = (
        '<h2>六维加权模型</h2><ul>' + weight_list + '</ul>'
        '<p>M5 当前水平（Kinch）采用严格 Kinch 公式：k = min(100, 100 × WR / PB)，17 个现役项目一轨计算，'
        '缺项记 0；参考站 <a href="https://wca.cuber.pro/" rel="noopener">wca.cuber.pro</a>。</p>'
        '<p>M1 纪录持有 = 持有时间（0.84）与突破幅度（0.16）合成；M2 赛事成就 = 锦标赛领奖台（2/3）与大赛纪录（1/3）合成；'
        'M3 稳定性 = 末轮官方平均相对本人近期基线的波动（向总体中位收缩）；M4 统治力为方案 F；M6 待定为预留空槽。六维分数细则页提供逐人、逐维的分数查询。</p>'
        '<p>数据来源：WCA 官方导出 %s（%s）。</p>' % (esc(updated), esc(version)))

    timeline_body = (
        '<h2>图表可视化</h2><ul>'
        '<li><b>分数演进曲线</b>：按年度采样并在年内匀速插值，可切换维度、项目与地区。</li>'
        '<li><b>纪录演变时间轴</b>：世界/洲际/国家纪录链，单次与平均双轨，点选里程碑可跳转日期。</li>'
        '<li><b>登顶徽标</b>：显示当前榜首及其连续占据天数，支持按天/月/年切换。</li>'
        '<li><b>竞速图</b>：逐维追踪历史分数变化，播放/暂停/单步与全局方向键控制。</li></ul>'
        '<p>成绩数据截至 %s。</p>' % esc(updated))

    topics_body = (
        '<h2>趣味统计</h2><ul>'
        '<li>纪录保持类：世界纪录数、最长保持、当前仍在保持等，可按单次/平均口径切换。</li>'
        '<li>国家与洲际榜：按「当时所代表的国家」拆分总分，覆盖换籍选手。</li>'
        '<li>反事实统计：假定某类纪录/成绩为零后的排名变化。</li>'
        '<li>年度前十 / 前百、最佳年份、单场多项目等趣味指标。</li></ul>'
        '<p>全部指标与历史地位排名、图表可视化共用同一套筛选面板：预设项目组、项目图标多选、'
        '地区、性别、成绩口径、时间区间、停办项目与一键重置。</p>')

    pages = [
        ('rank', '魔方历史地位排名 · 综合总榜',
         '基于 WCA 官方成绩，用六维加权模型给全部注册选手评分的历史 GOAT 总榜，可筛选、可 PK。',
         rank_body, '#/rank'),
        ('timeline', '纪录演变与分数曲线',
         'WCA 世界纪录演变时间轴、六维分数演进曲线、逐维竞速图与登顶徽标。',
         timeline_body, '#/timeline'),
        ('topics', '趣味统计 · 纪录、参赛与奖牌榜单',
         '纪录保持、国家榜、反事实统计、年度前十等基于 WCA 官方成绩的趣味统计榜单。',
         topics_body, '#/topics'),
        ('model', '六维评分模型与参数设置',
         'Cube GOAT 六维加权评分模型 M1–M6 的定义、权重与计算口径说明。',
         model_body, '#/model'),
    ]
    for slug, title, desc, body, spa in pages:
        with open(os.path.join(SEO_DIR, slug + '.html'), 'w', encoding='utf-8') as f:
            f.write(page(slug, title, desc, body, spa))

    # ---- 静态 JSON API（无 JS 也能读：Top100 / meta / 项目榜） ----
    full = read_all_top(500)
    api_json(os.path.join(ROOT, 'api', 'top100.json'), {
        'updated': updated, 'version': version,
        'items': [{'rank': i + 1, 'id': pid, 'name': n, 'country': c, 'score': round(sc, 2)}
                  for i, (pid, n, c, sc) in enumerate(full[:100])]})
    api_json(os.path.join(ROOT, 'api', 'meta.json'), {
        'updated': updated, 'version': version, 'players': players,
        'events': meta.get('events'), 'comps': meta.get('comps'),
        'weights': weights, 'names': meta.get('sixNames', {})})

    # ---- 选手静态页（前 200 名） ----
    player_dir = os.path.join(SEO_DIR, 'player')
    os.makedirs(player_dir, exist_ok=True)
    for i, (pid, n, c, sc) in enumerate(full[:200]):
        body = ('<h2>历史地位</h2><table><thead><tr><th scope="col">指标</th><th scope="col">数值</th></tr></thead><tbody>'
                '<tr><td>世界排名</td><td class="num">%d</td></tr>'
                '<tr><td>国家 / 地区</td><td>%s</td></tr>'
                '<tr><td>六维加权总分</td><td class="num">%s</td></tr></tbody></table>'
                '<p>该选手的逐维分数、纪录链、领奖台与项目分布在交互版中查看。</p>' % (i + 1, esc(c), '%.2f' % sc))
        with open(os.path.join(player_dir, pid + '.html'), 'w', encoding='utf-8') as f:
            f.write(vig(None, '%s · 魔方历史地位' % n,
                        '%s（%s）六维加权总分 %.2f，世界第 %d。' % (n, c, sc, i + 1),
                        body, '#/player/' + pid))

    # ---- 国家落地页（榜首所在国家，按 Top500 出现频次取前 40） ----
    by_country = {}
    for pid, n, c, sc in full:
        by_country.setdefault(c, []).append((n, sc, pid))
    country_dir = os.path.join(SEO_DIR, 'country')
    os.makedirs(country_dir, exist_ok=True)
    country_codes = []
    cfg_countries = cfg.get('countries', {}) if 'cfg' in dir() else read_cfg().get('countries', {})
    def iso2_of(name):
        # countries 表双向都映射到「国家全名」：'AU'→'Australia'、'Australia'→'Australia'
        # 所以只取长度为 2 的那一侧键作为 ISO2
        if len(name) == 2 and name.upper() == name: return name
        for k, val in cfg_countries.items():
            if len(k) == 2 and k.upper() == k and val == name: return k
        return None
    for c, arr in sorted(by_country.items(), key=lambda kv: -len(kv[1]))[:40]:
        iso = iso2_of(c)
        if not iso: continue
        code = iso
        country_codes.append(code)
        rows_c = '\n'.join('<tr><td class="num">%d</td><td>%s</td><td class="num">%.2f</td></tr>' % (j + 1, esc(nn), ss)
                           for j, (nn, ss, _) in enumerate(arr[:20]))
        body = ('<h2>该国历史前 20</h2><table><thead><tr><th scope="col" class="num">#</th>'
                '<th scope="col">选手</th><th scope="col" class="num">总分</th></tr></thead><tbody>'
                + rows_c + '</tbody></table><p>共 %d 位选手进入本站前 500。</p>' % len(arr))
        with open(os.path.join(country_dir, code + '.html'), 'w', encoding='utf-8') as f:
            f.write(vig(None, '%s · 魔方选手榜' % c,
                        '%s 选手在 Cube GOAT 历史地位排名中的表现与国家榜摘要。' % c,
                        body, '#/rank?country=' + code))

    # ---- 项目落地页（CFG.eventBoards 里有交付的项目榜） ----
    cfg = read_cfg()
    event_boards = cfg.get('eventBoards', {})
    event_dir = os.path.join(SEO_DIR, 'event')
    os.makedirs(event_dir, exist_ok=True)
    event_codes = []
    for ev, board in sorted(event_boards.items()):
        if not ev or not board:
            continue
        event_codes.append(ev)
        items = board if isinstance(board, list) else (board.get('rows') or [])
        rows_e = '\n'.join('<tr><td class="num">%d</td><td>%s</td><td class="num">%.2f</td></tr>' % (
            j + 1, esc(str(x[0] if isinstance(x, (list, tuple)) else x.get('name', ''))),
            float(x[1] if isinstance(x, (list, tuple)) else x.get('score', 0)) or 0)
            for j, x in enumerate(items[:20]))
        body = ('<h2>项目历史榜</h2><table><thead><tr><th scope="col" class="num">#</th>'
                '<th scope="col">选手</th><th scope="col" class="num">总分</th></tr></thead><tbody>'
                + rows_e + '</tbody></table>')
        with open(os.path.join(event_dir, ev + '.html'), 'w', encoding='utf-8') as f:
            f.write(vig(None, '%s · 项目历史榜' % ev,
                        '%s 项目的历史最强选手与六维评分口径。' % ev,
                        body, '#/rank?g=' + ev))

    # ---- 变更日志 + RSS（每周数据更新的机器可读入口） ----
    changelog_body = ('<h2>最近一次数据更新</h2><p>快照日期：%s · WCA 导出版本：%s · '
                      '可排名选手 %s 人。</p><p>本站每周一自动从 WCA 官方导出重建全部评分与榜单；'
                      '机器可读入口见 <a href="../api/top100.json">api/top100.json</a>。</p>' % (
                          esc(updated), esc(version), f'{players:,}'))
    with open(os.path.join(SEO_DIR, 'changelog.html'), 'w', encoding='utf-8') as f:
        f.write(page('changelog', '数据更新日志', 'Cube GOAT 每周数据快照与评分重建的更新记录。',
                     changelog_body, '#/rank'))
    rss = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<rss version="2.0"><channel>',
           '<title>Cube GOAT 数据更新</title>',
           '<link>%s</link>' % SITE,
           '<description>每周一从 WCA 官方导出重建的历史地位评分与榜单。</description>',
           '<item><title>数据快照 %s</title>' % esc(updated),
           '<link>%sseo/changelog.html</link>' % SITE,
           '<guid isPermaLink="false">goat-%s</guid>' % esc(updated),
           '<description>WCA 导出 %s，可排名选手 %s 人。</description>' % (esc(version), players),
           '</item></channel></rss>']
    with open(os.path.join(ROOT, 'feed.xml'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(rss) + '\n')

    urls = [(SITE, 'weekly', '1.0')] + [
        (SITE + 'seo/' + slug + '.html', 'weekly', '0.8') for slug, *_ in pages]
    urls += [(SITE + 'seo/changelog.html', 'weekly', '0.6')]
    urls += [(SITE + 'seo/player/' + pid + '.html', 'weekly', '0.5')
             for pid, *_ in full[:200]]
    urls += [(SITE + 'seo/country/' + c + '.html', 'weekly', '0.5')
             for c in country_codes]
    urls += [(SITE + 'seo/event/' + ev + '.html', 'weekly', '0.6')
             for ev in event_codes]
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, freq, pri in urls:
        sitemap.append('  <url><loc>%s</loc><lastmod>%s</lastmod>'
                       '<changefreq>%s</changefreq><priority>%s</priority></url>'
                       % (loc, updated or '2026-11-07', freq, pri))
    sitemap.append('</urlset>')
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(sitemap) + '\n')

    make_ico(os.path.join(ROOT, 'favicon.ico'))
    print('build_seo: 生成 %d 主静态页 + %d 选手页 + %d 国家页 + %d 项目页 + API + RSS | 数据 %s' %
          (len(pages), len(full[:200]), len(country_codes), len(event_codes), updated))


if __name__ == '__main__':
    main()
