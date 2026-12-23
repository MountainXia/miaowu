# 喵的粮仓 · 架构与接手指南（ARCHITECTURE）

本文档面向新加入的开发者或 AI 编程工具，帮助在几分钟内理解项目主体边界、关键账务不变量与发版规范。

---

## 1. 整体架构（零构建原生 PWA）

本项目刻意采用 **无打包工具（No-Build）** 模式：浏览器直接加载 `index.html` 与本地 `<script>` 脚本，通过 `sw.js` 实现离线缓存与快速迭代。

```text
index.html (Vue 3 CDN + 主界面模板 + CSS + setup() 状态协调)
  ├── db.js                   -> 全局 window.AssetDB（IndexedDB + LocalStorage 备份/清理）
  ├── components/CatButler.js -> 全局 CatButlerParser 与 Vue 聊天组件，通过 emit('action') 联动主应用
  ├── biometricLock.js        -> 本地生物识别解锁能力
  ├── icloudSync.js           -> 云端/文件备份同步辅助
  └── sw.js                   -> 预缓存本地核心资源（修改上述文件时需同步升级 CACHE_NAME）
```

---

## 2. 新工具接手阅读顺序（建议按需 `grep` 定位，不要全文通读）

1. **先读 `db.js` 导出接口与核心模型**
   - 关注账户类型：`cash` / `bank` / `invest` / `credit` / `loan`（借出）/ `payable`（私借）及父子账户折叠规则。
   - 关注备份键集合：`BACKUP_LS_KEYS`（全量 JSON 导入导出）与 `BUSINESS_LS_KEYS`（清空重置）。
2. **再读 `components/CatButler.js` 的意图入口与事件协议**
   - 解析层：`parseActionShortcutIntent`、`parseMoyuIntent`、`parseQueryIntent` 等。
   - 联动协议：组件内通过 `emit('action', { type, ... })` 通知 `index.html` 中的 `onCatButlerAction(payload)` 执行弹窗打开或状态写入。
3. **最后按注释区块定位 `index.html`**
   - 模板区：`TAB 1: 资产总览`、`TAB 2: 账户管理`、`TAB 3: 收支流水`、`TAB 4: 统计分析`、`弹窗 0: 粮仓应用设置`。
   - 逻辑区：常付（`enrichedRecurringBills`）、待办（`unifiedDueTodos`）、预算（`monthlyBudgetConfig`）、CSV 导入（`MERCHANT_CAT_MAP_KEY`）、管家联动（`onCatButlerAction`）。

---

## 3. 不可破坏的核心账务不变量

1. **信用卡 `¥0` 语义与 `isOverpay` 双向切换**：
   - 信用卡初始与还清语义均为 `¥0`；消费支出使余额为负（计入负债，`isOverpay = false`）；超额还款使余额为正时自动置 `isOverpay = true`（计入溢缴资产），后续消费扣减至 `<= 0` 时自动切回欠款态。
2. **内部转账不计入收支统计**：
   - `type === 'transfer'` 只调整转出/转入账户余额，不计入月度/年度支出与收入流水。
3. **退款抵扣关联（`refundForTxId`）**：
   - 标记为退款抵扣的收入不计入常规收入，而是按 `refundForTxId` 抵扣对应支出的月度统计、预算消耗与余粮测算；删除原支出流水时，`db.js` 会自动清除关联收入的 `refundForTxId`。
4. **LocalStorage 配置与全量备份一致性**：
   - 任何新增持久化的业务配置键，必须同步纳入 `db.js` 的 `BACKUP_LS_KEYS`；属于业务数据而非全局偏好的键，需同步纳入 `BUSINESS_LS_KEYS`。

---

## 4. 发版与校验检查清单

每次发布新版本前必须依次核对：
1. [index.html](index.html)：更新 `currentVersion` 与 `versionHistoryList` 顶部条目；若修改了 `CatButler.js` 或 `db.js`，同步更新 `<script src="...?v=...">`。
2. [sw.js](sw.js)：递增 `CACHE_NAME`（如 `personal-asset-pwa-v140`）并确保预缓存数组包含所有新增或带 `?v=` 的资源路径。
3. [test_suite.js](test_suite.js)：同步更新版本断言（`expectedVersions` 与 `currentVersion`），并确保新增逻辑具备回归测试用例。
4. 运行校验：`npm test` 全部通过后，提交 `dev` 并合并推送到 `main`。

---

## 5. 重构与代码优化铁律（4 层保险 + 2 级回退方案）

后续任何模块拆分或代码优化任务，**必须严格遵守**以下安全准则，不允许出现代码改崩或应用完整度受损的情况：

### 四层防改崩保险
1. **`main` 永久作为稳定锚点**：所有拆分与重构只在 `dev` 或独立重构分支上进行；未全量验证通过前严禁合并到 `main`。
2. **一小步一提交（1 Step = 1 Commit）**：每次只拆 **1 个独立模块**（例如先只拆 CSS、再只拆纯函数工具），严禁多模块混改；每完成 1 小步必须立即运行 `npm test` + 浏览器实测无报错并提交 Git，再进入下一步。
3. **只搬运、不顺手改逻辑**：拆分模块期间严禁“顺手重写”或修改既有业务规则，保持对外函数名、状态字段与 `window.*` 挂载 100% 等价。
4. **SW 预缓存强同步**：每新增一个 `.css` 或 `.js` 文件，必须同步加入 `sw.js` 预缓存列表并递增 `CACHE_NAME`，防止离线 PWA 出现白屏或加载失败。

### 两级秒级回退方案
- **一级回退（开发 / 测试阶段发现异常，未合并 `main`）**：
  - 未提交改动：执行 `git checkout -- .` 立即恢复到上一步干净状态。
  - 已提交在 `dev`：执行 `git revert <异常提交>` 或 `git reset --hard <上一稳定提交>` 秒级退回。
- **二级回退（合并发布后真机发现异常，PWA 已被客户端缓存）**：
  - 在 `main` 执行 `git revert <发布提交>` 还原稳定代码，**同时递增 `sw.js` 的 `CACHE_NAME` 版本号** 并推送；客户端下次打开应用时，Service Worker 会检测到新版本号并自动覆盖回退后的稳定代码。

---

## 6. 防回归硬性门禁（改 A 不坏 B 铁律）

为杜绝「修复一处引发新 Bug / 漏查模板 / 前后数据口径不一致」反复出现，**所有功能与 UI 调整必须严格执行以下 4 条硬性规则**：

1. **模板零 `.emoji` 静态门禁（自动拦截）**：
   - 任何面向用户的 HTML 与 Vue 组件模板（`index.html`、`components/*.js`）严禁直接插值或硬编码 `.emoji`（如 `{{ cat.emoji }}`、`{{ c.emoji }}`），必须统一使用定制 `.png` 图标或 `<app-icon>` SVG；
   - `test_suite.js` 内置全量模板扫描断言，只要检测到新增 `.emoji` 模板渲染即直接 fail。
2. **改布局/交互必跑「全链路可交互实测」，严禁只截图看外观**：
   - 凡修改折叠面板、弹窗、表单、导航跳转或组件通信，浏览器验证必须逐一真实点击「展开 ➔ 切换/输入 ➔ 提交/跳转 ➔ 检查控制台 0 Error」全链路闭环（如 `settingsExpanded` 键值、组件状态变量名 `open`、`switchTab` 联动）。
3. **跨页面数据口径单一来源（Single Source of Truth）**：
   - 待报销+借出款汇总、信用卡账期拆分、管家查询统计与跳转目标页面展示，必须共用同一个计算/筛选口径，严禁管家与主界面各算一套导致「卡片显示有钱、点进详情显示 0」。
4. **界面重大改版同步更新新手指南截图**：
   - 涉及总览、喵管家、常付、物记、账本等界面交互变化时，发版前同步核对并重拍对应的 `assets/guide/guide-*.jpg`，确保新手指南与真实界面一致。
5. **视觉克制与排版美观铁律（整洁、聚焦、和谐）**：
   - **突出重点、拒绝平铺堆叠**：同一卡片或弹窗只突出 1~2 个核心主信息，次要指标降级为辅助小字或收进下一层面板，避免大量等大灰框铺成表格；
   - **单行优先、放不下就收起**：手机端（`390px`）筛选栏、标签组与操作区非必要不换行挤压；横向控件超过 3~4 项时，必须收进紧凑下拉框（`<select>`）或折叠面板；
   - **控件对齐与边框和谐**：同一行内的按钮、输入框、下拉框必须等高对齐（消除高低错位与原生/CSS 双重箭头），圆角、边框粗细与色彩和周围内容保持统一，非高优警示不滥用粗边框或高饱和胶囊；
   - **轻重得当、不喧宾夺主**：说明文案、免责声明与辅助操作区精简克制，不占用过量篇幅挤占核心业务视口。


