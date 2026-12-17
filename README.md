# Cuber Statistics · 魔方历史最伟大选手（GOAT）评分系统

基于 **WCA 官方成绩导出** 的 **六维加权评分模型**，回答一个问题：**谁是魔方历史上最伟大的选手？**

六个维度各回答一个不同的问题，先各自独立算分、按榜首归一，再加权求和：

| 维度 | 名称 | 回答什么 | 权重 |
|---|---|---|---|
| M1 | 纪录持有 | 持有时间（0.84）与突破幅度（0.16）合成（旧 M1 + 旧 M6） | 47% |
| M2 | 赛事成就 | 锦标赛领奖台（2/3）与大赛纪录（1/3）合成（旧 M2 + 旧 M3） | 28% |
| M3 | 稳定性 | 末轮官方平均相对本人近期基线的波动（向总体中位收缩） | 6% |
| M4 | 统治力 | 方案 F：长期占据前列的程度 | 13% |
| M5 | 当前水平 | 严格 Kinch：k = min(100, 100×WR/PB)，17 项一轨 | 6% |
| M6 | 待定 | 预留空槽，权重 0，暂不计分 | 0% |

总分 `t = Σ_d w_d · s_d`，维度分 `s_d` 映射到站点刻度 `FULL = 1000`（其余五维按榜首归一，M5 用当前水平（Kinch）绝对刻度，整维满分同为 1000）。

> **名义权重 ≠ 实际贡献**：M5 几乎全员有分，而 M1 上 98% 的选手是 0 分，
> 因此各维对全站总分的实际贡献与名义权重差别很大（Top100 又与全站不同）。
> 调权重前请先核算各维的实际覆盖率与加权贡献，不要只看名义值。
> 默认权重 2026-11-05 定稿为 **42:20:10:14:6:8**；改权重须同步
> `etl/score/sixdim.js`、`etl/build.js`、`js/params.js` 与各处兜底，并重跑
> `etl/score/rebuild_sixdim.js --track both`，否则榜单与选手页会出现两套分数。

> **旧版七模块模型（M1–M7，含 Elo 对战强度）已整体停用**：不再参与总分、排序、
> 雷达图与任何页面口径，代码里的相关字段仅作历史兼容保留。历史模型文档与归档已清理，
> 如需追溯可查 Git 历史。

> **纪录按「刷新当时所代表的国家」归属**：取 WCA `results.tsv` 每行的
> `person_country_id`（该场比赛登记的代表国），而不是选手今天的国籍。
> 换过代表国的选手，早年 NR 仍留在原国家名下（例：Max Xiong `2015XION03` 现籍加拿大，
> 2018–2022 年的 10 条中国纪录全部保留在中国），国家纪录链、NR 规模系数 ρ、泳道图国旗与
> 选手页纪录明细均按此口径；选手页对与现国籍不同的纪录标注「当时代表」。
> **「现籍」取 `persons.tsv` 里 `sub_id = 1` 的主档案行**（一个人可能有多行：
> 换过代表国或改过姓名，导出会为同一 `wca_id` 保留多条 person 记录，全库 476 人）。
> 早期实现取「sub_id 最大」那行，导致 352 人的现籍取反 —— 例如喻韬 `2012YUTA01`
> （sub1=Ireland, sub2=China）被当成中国、熊锐明 `2015XION03`（sub1=Canada, sub2=China）
> 被当成中国，整份档案的国旗 / 地区排名 / 国家实力榜人数全部挂错国家。
> **国家总分榜同样按历史国籍拆分**（2026-11-02）：六维总分对事实行是线性的，
> 按每条得分「发生年份所代表的国家」分组求和即可精确拆分（Σ 各国 ≡ 个人总分，
> 实测最大相对偏差 0.0000%），不再把换籍选手的全部得分堆到新国家头上。
> 时间线由 `etl/score/nat_seg.js` 扫 `results.tsv` 生成（`etl/score/nat_seg.tsv`，
> 全站 311 位换籍选手 / 399 段），拆分结果落 `etl/score/sixdim_nat.tsv`，
> 经 `build.js` 写进 `cfg.natSplit` 由 `js/calc.js` 组装国家榜。因此
> **一位换过籍的选手会在多个国家的人数里各计一次**（人均分随之略偏低）。
> 数据源不含历史性别字段，故性别无法做同样的时间切分。

本仓库包含两套数据：

- **演示模式**：默认加载真实 WCA 数据（`js/data.js`，由本仓库的 GitHub Action 每周自动生成）。仅当网址显式带 `?demo=1` 时才故意使用 `js/mock.js` 程序生成的虚构样本（顶部显示「演示数据」横幅）。真实数据加载失败时显示明确报错，**不再静默回退到虚构样本**。
- **真实模式**：存在 `js/data.js`（由本仓库的 GitHub Action 每周从 WCA 官方导出自动生成）时，整站切换为真实数据，横幅自动隐藏，页脚更新为 WCA 版权声明与导出日期。

页面代码（`js/pages-*.js` / `js/app.js`）对数据来源**无感知**：两种模式都经由 `js/calc.js` 的
`Calc.assemble()` 产出完全兼容的 `window.MOCK`，页面渲染逻辑零改动。

## 目录结构

```
cuber-statistics/
├─ index.html            外壳：导航 / 筛选条 / 首屏骨架 / 页脚 / SEO meta（GitHub Pages 直接托管）
├─ css/style.css         主题变量（深浅双主题）+ 组件 + 响应式 + 动效
├─ vendor/echarts.min.js 本地 ECharts（离线可用）
├─ sw.js                 Service Worker：代码壳 network-first、数据 stale-while-revalidate
├─ robots.txt / sitemap.xml / 404.html / manifest.json / favicon.svg / favicon.ico
├─ seo/                  构建期生成的无 JS 静态摘要页（rank / timeline / topics / model）
├─ js/
│  ├─ boot.js            非阻塞启动器：流式取数 → 按序挂载 → 后台补明细 → 注册 SW
│  ├─ calc.js            共享评分/聚合层（浏览器与 ETL 共用）：Calc.assemble → window.MOCK
│  ├─ i18n.js            中英文语言包
│  ├─ params.js          可配置参数（六维权重）
│  ├─ groups.js          自定义项目分组（localStorage 持久化）
│  ├─ mock.js            演示数据生成器（仅 ?demo=1 时加载，绝不静默覆盖真实数据）
│  ├─ data.js            主包：全部可排名选手的紧凑档 + CFG（由 etl/build.js 生成）
│  ├─ data_detail.js     明细分片：顶尖选手的纪录 / 领奖台明细（首屏后后台补入）
│  ├─ roster.js          长尾名册（输入搜索时才懒加载）
│  ├─ sixdim_data.js     六维分数细则数据（子页面按需懒加载）
│  ├─ icons.js           内联 SVG 图标（WCA 项目图标 + 界面图标）
│  ├─ charts.js          ECharts 封装（主题取色 / 自适应 / 动画）
│  ├─ pages-core.js      首页 · 综合总榜
│  ├─ pages-player.js    选手主页 · 选手 PK
│  ├─ pages-extra.js     动态可视化 · 趣味统计 · 评分原理说明
│  ├─ pages-sixdim.js    六维分数细则（参数设置子页面；数据表按需懒加载）
│  └─ app.js             路由 / 状态 / 主题 / 语言 / 事件 / 数据模式切换
├─ etl/                  WCA 导出 → 清洗 → js/data.js + js/data_detail.js
│  ├─ build.js           数据主构建（样本/诊断构建 --no-roster 自动回退单文件）
│  ├─ build_seo.py       由当周数据生成 seo/*.html + sitemap.xml + favicon.ico
│  ├─ check_static.js    静态体检：i18n 对齐 / 体积预算 / 表头语义 / SEO 产物
│  └─ score/             六维模型交付链：脚本 + 交付表 + 各维当前定稿文档
└─ .github/workflows/    CI 冒烟 + 每周 WCA 数据重建
```

## 本地预览

直接双击 `index.html` 即可（无需构建、无需联网）。`file://` 下 `boot.js` 自动改用
`<script src>` 读取数据，并跳过 Service Worker / MathJax CDN / PWA manifest；
公式与国旗走离线降级，浏览器控制台保持干净。

也可用静态服务预览（推荐，能看到真实的流式加载进度与缓存效果）：

```bash
python3 -m http.server 8751 --bind 127.0.0.1
# 打开 http://127.0.0.1:8751/
```

要以**真实数据**本地预览，先按下方「接入真实 WCA 数据」生成 `js/data.js`。

## 首屏加载架构

历史版本把数十 MB 的 `js/data.js` 放在一串同步 `<script>` 中间，HTML 解析被卡住，
用户只能看到一个转圈。现在：

1. `index.html` 静态渲染首屏骨架与进度条，浏览器立刻可见；
2. 小体积依赖用 `defer` 加载，`js/boot.js` 用 `fetch` **流式**取 `js/data.js` 并显示已接收字节；
3. 数据就绪后按序挂载 `pages-*.js` 与 `app.js`，骨架被 `render()` 替换；
4. 体积最大的选手明细分片 `js/data_detail.js` 在后台补入并原地合并，不阻塞任何交互；
5. `sw.js` 把代码壳（network-first）与数据（stale-while-revalidate）分开缓存，二次访问秒开。

`file://` 双击预览走 `<script src>` 回退；旧格式的 `data.js`（没有
`__WCA_DETAIL_PENDING`）同样兼容，便于回滚。每周 CI 重建数据时会一并产出明细分片、
静态摘要页与站点地图。

## 接入真实 WCA 数据

数据管道全部在 `etl/` 目录，详见 [`etl/README.md`](etl/README.md)。要点：

```bash
# 1. 六维分数（需要先跑一次；产出 etl/score/sixdim_site.tsv，已随仓库入库）
node etl/score/sixdim.js --out etl/score/sixdim_site.tsv

# 2. 用官方 v2 导出构建站点数据（约 364MB tsv.zip，或在已解压目录上运行）
node etl/build.js --zip WCA_export_v2_*.tsv.zip \
  --out js/data.js --detail-max 2500 --slim-max 60000

# 3. 打开 index.html —— 横幅消失、页脚变为 WCA 真实版权声明即表示已切换
```

- 评分/聚合逻辑在 `js/calc.js`，浏览器与 ETL 共用，保证两套数据形状一致。
- 六维分由 `etl/score/` 下的各维脚本离线算出，`build.js` 读取 `sixdim_site.tsv` 注入 `p.six`；
  **缺失该文件时全站总分为 0**（不会静默回退旧模型）。
- `--detail-max 2500`：带逐条纪录 / 领奖台明细的选手数；`--slim-max 60000`：写进
  `js/data.js` 的选手数（其余进 `js/roster.js` 懒加载）。
- 多盲按 WCA 新编码 `0DDTTTTTMM` 解码；最少步单次为原始步数、平均为 100×均值。

## 数据来源与授权

数据来自 World Cube Association 官方数据库导出：<https://www.worldcubeassociation.org/export/results>
（导出格式 v2.0.2，全表 snake_case；`results` 以 `regional_single_record` /
`regional_average_record` 记录 WR/CR/NR，并新增 `results.id`，旧 `value1-5` 移至 `result_attempts`）。

按 WCA 授权要求，页面需标注：

> This information is based on competition results owned and maintained by the World Cube Association, published at https://worldcubeassociation.org/results as of `<date>`.

（真实模式下该声明由页面自动生成，日期取导出日期。）

## 部署到 GitHub Pages

1. 将本目录推送到 GitHub 仓库（如 `cuber-statistics`）
2. 仓库 Settings → Pages → Build and deployment → Source 选 **Deploy from a branch**
   → Branch 选 **main** → 目录选 **/(root)** → Save（约 1 分钟生效）
3. 站点地址：`https://<用户名>.github.io/<仓库名>/`
4. 每周自动更新由 `.github/workflows/update-data.yml` 完成：请求
   `https://www.worldcubeassociation.org/api/v0/export/public` 取最新 `tsv_url`，
   下载后重跑 `etl/build.js`，仅将聚合后的 `js/data.js` 提交回仓库。也可在
   Actions 页面手动 `Run workflow` 并指定 `--detail-max` / `--slim-max`。
5. CI（`.github/workflows/ci.yml`）会校验六维交付表存在、总分自洽且无旧模型回退。
