# ETL · WCA 官方导出 → `js/data.js`

本目录把 **WCA 官方成绩导出（v2.0.2，snake_case）** 解析、注入六维分数，
并产出与 `js/mock.js` 完全兼容的 `window.MOCK` 对象，写入 `js/data.js`。

六维分数由 `etl/score/` 下的各维脚本离线算出，统一引擎为 `etl/score/sixdim.js`，
最终交付表是 `etl/score/sixdim_site.tsv`（已随仓库入库）：
`pid / s1…s6 / t`，`build.js` 直接读取并写入每位选手的 `p.six`。
**该文件缺失时全站总分为 0，不会静默回退旧模型。**

页面代码（`js/pages-*.js` / `js/app.js`）完全不感知数据来源：
存在 `js/data.js` 则用真实数据（隐藏演示横幅），否则回退到 `js/mock.js` 演示数据。

## 用法

```bash
# 从已解压目录（含 WCA_*.tsv）生成
node etl/build.js --dir /path/to/extracted --out js/data.js

# 从官方 tsv.zip 生成（脚本内部用 unzip -p 流式读取，无需解压）
node etl/build.js --zip WCA_export_v2_*.tsv.zip --out js/data.js

# 六维分数（产出 etl/score/sixdim_site.tsv，build.js 依赖）
node etl/score/sixdim.js --out etl/score/sixdim_site.tsv

# 控制 data.js 体积：带明细的选手数 / 写进 data.js 的选手数
node etl/build.js --zip WCA_export_v2_*.tsv.zip --out js/data.js --detail-max 2500 --slim-max 60000

# 自定义导出日期 / 版本号（写入 meta，用于页面版权声明）
node etl/build.js --dir ./sample --out /tmp/data.js --date 2026-10-18 --ver v2.0.2
```

零依赖（仅用 Node 内置 + 系统 `unzip`）。`js/calc.js` 是被浏览器与 ETL 共享的评分/聚合层。

## 六维数据流（当前模型）

0. `etl/score/`（离线，模型真源）：
   `m1_hold.js` + `m6_lead.js` 合成 纪录持有 · `m2m3_balance.js` + `m3_record_bonus.js` 合成 赛事成就 ·
   `stability.js` 稳定性 · `m4_dominance.js` 统治力 · `m5_facts.js` 当前水平（Kinch） · M6 待定（预留空槽，权重 0）；
   `sixdim.js` 统一查询引擎负责轨道 / 项目 / as-of / 性别筛选与加权合成，
   产出 `sixdim_site.tsv`（站点用）与 `js/sixdim_data.js`（六维分数细则子页面用）。
   各维当前口径定稿见 `etl/score/` 下保留的 8 份文档；历史方案、封存记录与诊断文档
   已清理，需要追溯推导链时查 Git 历史。

## 站点数据流（build.js）

1. `loadDimensions`：解析 persons / competitions / championships / countries /
   continents / events / ranks_single / ranks_average，建立国家名、洲际简码、
   每位选手各项目的**最佳世界排名**与参赛人数（用于 M4 统治力、M7 对战强度）。
2. `processResults`（流式扫描最大的 results 表）：填选手的参赛项目、年份跨度、
   纪录（WR/CR/NR）与领奖台（决赛 pos 1–3，按赛事类型分 WC/CC/NC/OP 等级），
   同时维护全局 WR 演变（`wrSingleG`/`wrAvgG`）与单项目里程碑（`msGlobal`）。
3. `computeModules`：历史遗留的七模块字段 `p.m` / `p.pk` 仍会写出（仅存档兼容，
   **不参与任何评分**）；总分 `p.overall` 一律取 `p.six.t`，没有六维分的选手记 0。
   补领奖台的 `field/factors/R`、records **全量保留** / podiums≤10、mainEvent、
   wcGold/ccGold/ncGold、events 排序、hue。
4. `buildLanes` / `buildEventMilestones`：输出 WR 泳道与单项目里程碑映射。
5. `main`：调用 `Calc.assemble(PLAYERS, CFG)` 产出 `window.MOCK`，写入 `js/data.js`。

结果格式（time / number / multi）按 `js/calc.js` 的 EVENTS 表 `format` 字段解码；
多盲采用 WCA 新编码 `0DDTTTTTMM` 规范解析（solved / attempted / 秒数）。

## 主包编码：WCP1 列式定点字面量（`etl/wcp.js`）

`js/data.js` 主包不再写行式 `var SLIM = [[…],[…]]`，而是：

```js
var COLS = [[列0 的 N 个值], [列1 的 N 个值], …];   // 同类值相邻
(function __wcpExpand(PLAYERS, COLS, KEYS, N, DETAIL_N){ … })(PLAYERS, COLS, KEYS, N, D);
```

两件事，都无损（或只在展示精度以下）：

| 手段 | 覆盖列 | 效果 |
|---|---|---|
| 列式排布 | 全部 core 列 | 同类值相邻，gzip 窗口命中率大幅上升 |
| 定点化 ×100 | `m` `pk` `six` `sixS` `sixA` `yearly` | 去掉小数点与浮点尾数，token 变短 |
| 定点化 ×1000 | `sixEv` 每个分量 | 三位小数原样保留 |

实测真核（21235 行 × 19 列）：`raw -8.9%`、`gzip -21.7%`（主包字面量 3.53MB → 2.76MB），
解析只快不慢 —— 展开仍在同一个 IIFE 内完成，V8 对纯数组字面量走常量快路径，
没有引入任何额外的解码循环（这正是放弃 base64 + 二进制方案的原因：它 gzip 只省
19.3%，解析却慢 2.56x）。

自测（编码→展开→逐值比对，含 null / 浮点尾数 / 六维分）：

```bash
node etl/wcp.js etl/wcp_fixture.json    # 期望 mismatch=0，yearly 最大偏差 ≤1e-9
```

`--no-detail` / `--no-roster` 的样本构建仍走旧行式路径，CI 冒烟基线不受影响。

## 数据完整性约束（勿再截断）

M1 占有段口径按**整条阶梯**切段（见 `etl/score/M1_占有段口径.md`），因此：

| 约束 | 原因 | 违反后果 |
|---|---|---|
| `records` 必须全量，不得按 R 截断 | 缺一条就等于「前一位留下的值」错位 | G 被高估、段长被低估，静默失真 |
| 拿过纪录的选手必须进明细层 | 阶梯按级别/属地切分，少一个人就断一截 | 该级别整段消失（如五阶 WR 停在 2012） |
| `held` 必须在截断前算 | 保持天数依赖完整的 `recSeq` 序列 | 段尾时间错位 |

`main()` 里对「有纪录但综合分不在前 `--detail-max` 名」的选手会自动补入明细层，
并在日志里打印补入人数；`--detail-max` 只控制**无纪录**选手的明细覆盖范围。

## 样例数据（schema 校验 / 本地测试）

`etl/sample/` 下是由 `make_sample.py` 生成的 **schema 准确** 的小型 TSV 样例
（5 名选手、4 场赛事、覆盖 time/number/multi 三种格式与 WR/CR/NR、WC/CC/NC/OP
各等级）。它用于 CI 冒烟测试与本地验证，不进 GitHub Pages。

```bash
python3 etl/make_sample.py        # 重新生成样例
node etl/build.js --dir etl/sample --out /tmp/data.js   # 跑通完整管道
```

## 自动化

- `.github/workflows/update-data.yml`：每周一从 WCA 官方拉取最新 v2 导出，
  重跑本脚本并将 `js/data.js` 提交回仓库（站点随之更新）。
- `.github/workflows/ci.yml`：每次 push/PR 用样例数据跑 ETL 冒烟测试。

## 产出的四个数据文件（首屏分级加载）

`build.js` 一次构建写出四份，浏览器按「先能用、再完整」的顺序取：

| 文件 | 内容 | 何时取 | 真核 gzip |
|---|---|---|---|
| `js/data.js` | 首屏必需列（id/name/country/events/six/m/pk/wr/cr/nr/yearly…） | HTML 解析阶段就发请求 | 3.31 MB |
| `js/data_cols.js` | 次级页面专用 10 列（sy/evRk/resultRows/…） | 首屏渲染后 0.4s | 1.77 MB |
| `js/data_sixev.js` | 逐项目六维分解（按项目筛选才用） | 首屏后 2.2s 预取 / 点项目图标时立即 | 1.61 MB |
| `js/data_detail.js` | 5830 位顶尖选手的纪录 / 领奖台明细 | 选手页、趣味统计立即，其余空闲 | 5.20 MB |

约定：

- 每片都带 `id`，前端按 id 合并（不靠行序对齐），到位后 `render(true)` 保留滚动位置。
- core 为下沉字段预置合法默认值 + `__WCA_COLS_PENDING` / `__WCA_SIXEV_PENDING` /
  `__WCA_DETAIL_PENDING` 标志；旧核无标志时前端直接跳过，回滚安全。
- `data_sixev.js` 的 `vals` 是 ×1000 定点串，`scale` 字段写明倍率，合并时统一除回。
- 新增分片记得同步三处：`sw.js` 的 `DATA_RE`、`update-data.yml` 的 `git add`、
  `etl/_ghpush_sync.py` 的 `KEEP_REMOTE_ONLY`（否则 CI 生成后会被下次推送删掉）。
