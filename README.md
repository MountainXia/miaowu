# 🐱 喵的粮仓（Personal Asset PWA）

纯本地离线优先的个人资产与对话记账 PWA 应用（零构建架构：Vue 3 CDN + IndexedDB + Vanilla JS + Service Worker）。

## 核心特性

- **多维资产与负债管理**：支持现金、银行卡、理财、信用卡（含 `¥0` 零起点语义、账单日/还款日提醒、`debt` / `isOverpay` 溢缴自动双向切换）、借出款（`loan`）与私借（`payable`，含约定日期与年利率计息）、父子账户聚合。
- **记账与数据流闭环**：支持快捷收支与内部转账、待报销/借出核销、退款抵扣原支出（`refundForTxId`）、物记（实体资产日均成本追踪）、常付（周期固定支出与订阅管理）、微信（`.xlsx`/`.csv`）与支付宝（`.csv`）官方账单导入及 24 小时按批次撤销。
- **总览与效率工具**：净资产趋势、月度总预算与分类预算、资金待办分级提醒（角标收起 / 首页直接展开双模式，默认提前 2 天）、粮仓余粮跑道、带薪摸鱼回本测算、极简/全能视图切换。
- **喵管家自然语言助手（CatButler）**：支持对话记账、多维度查账、信用卡/借贷建卡、分享账单长图生成，以及预算、提醒天数、皮肤主题、极简模式等全线语音/文字设置唤醒。
- **隐私与离线保障**：全本地 IndexedDB 存储、隐私暗号锁与生物识别解锁（`biometricLock.js`）、全量 JSON 备份导入导出、iCloud/本地文件迁移与 PWA 离线运行（`sw.js`）。

## 环境要求与常用命令

- **运行环境**：Node.js >= 18.0.0（无需 Webpack/Vite 构建步骤）

```bash
# 启动本地静态预览服务（默认 http://localhost:8080）
npm start
# 或
node server.js

# 运行自动化校验套件（当前共 11 项校验）
npm test
```

## 目录导航

| 文件 / 目录 | 职责说明 |
| :--- | :--- |
| [index.html](index.html) | 主应用入口（HTML 模板、CSS 样式与 Vue 3 `setup()` 主控逻辑） |
| [db.js](db.js) | IndexedDB 数据底座（`AssetDB`）、账务平衡/溢缴逻辑、全量 JSON 备份与清理 |
| [components/CatButler.js](components/CatButler.js) | 喵管家自然语言解析引擎（`CatButlerParser`）、聊天组件与 Canvas 分享图 |
| [sw.js](sw.js) | PWA Service Worker 离线预缓存与版本更新控制 |
| [test_suite.js](test_suite.js) | 自动化完整性与回归测试套件（`npm test`） |
| [server.js](server.js) | 本地开发/局域网测试 HTTP 服务（对 `.html`/`.json`/`sw.js` 禁用强缓存） |
| [biometricLock.js](biometricLock.js) | 本地生物识别锁屏辅助模块 |
| [icloudSync.js](icloudSync.js) | 备份同步辅助模块 |
| [manifest.json](manifest.json) | PWA 应用清单（图标、名称、主题色与展示模式） |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 架构设计、账务不变量与接手指南 |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | 已知缺陷与技术待办（跨机型系统限制与原生化排期） |
