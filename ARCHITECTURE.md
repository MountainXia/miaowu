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

1. **全链路零 Emoji 硬门禁（全面清除且不得再出现，自动拦截）**：
   - 任何面向用户的输出均**严禁出现 Emoji**（包括但不限于 `index.html`、`components/*.js` 模板、`showToast` / `alert` / `confirm` 提示语、喵管家回复与卡片、`<optgroup>` / `<option>` 分组标签、`data/changelog.js` 版本说明与新手指南），必须统一使用定制 `.png` 图标或 `<app-icon>` SVG；
   - 历史遗留字段（如 `icon` / `emoji`）仅允许作为内部图标映射字典（`emojiToIcon` / `ACCOUNT_ICON_PRESETS` / `getDefaultIconForType`）的查找键使用，**严禁直接作为文本渲染或通过 JS 模板字符串拼接**（如 `${parent.icon}`、`getAccountEmoji`）；
   - `test_suite.js` 内置全量模板 + JS 运行时提示语（`showToast`、`components/*.js`、`data/changelog.js`）Emoji 码位与拼接扫描断言，覆盖 `[\u{1F300}-\u{1FAFF}]` 及 `✨⚠️✅❌⭐⏰⏳` 等彩色 Emoji 变体，新增即直接 fail。
2. **改布局/交互必跑「全链路可交互实测」，严禁只截图看外观**：
   - 凡修改折叠面板、弹窗、表单、导航跳转或组件通信，浏览器验证必须逐一真实点击「展开 ➔ 切换/输入 ➔ 提交/跳转 ➔ 检查控制台 0 Error」全链路闭环（如 `settingsExpanded` 键值、组件状态变量名 `open`、`switchTab` 联动）。
3. **跨页面数据口径单一来源（Single Source of Truth）**：
   - 待报销+借出款汇总、信用卡账期拆分、管家查询统计与跳转目标页面展示，必须共用同一个计算/筛选口径，严禁管家与主界面各算一套导致「卡片显示有钱、点进详情显示 0」。
4. **界面改版同步核对新手指南映射表（按需精准重拍）**：
   - 每次涉及 UI 交互或布局变更，先核对下方「指南截图 ⇄ 代码模块」映射表；仅当命中模块的**视觉结构或核心交互流程**发生实质变化时，重拍对应截图，未命中或仅微调文案则无需重拍：
     - `guide-1.jpg`：总览全景 & 粮仓余粮（`index.html` TAB 1 总览净资产/预算/余粮）
     - `guide-2.jpg`：喵管家（`components/CatButler.js`）
     - `guide-3.jpg`：账户树 & 拆分（`index.html` TAB 2 账户、`components/AccountModals.js`）
     - `guide-4.jpg`：流水 & 离线 OCR（`index.html` TAB 3 流水、`components/TxModals.js` 批量核对弹窗）
     - `guide-5.jpg`：统计图表 · 日历 · 物记（`components/AnalyticsTab.js` `chart`/`calendar`/`things`）
     - `guide-11.jpg`：常付订阅（`components/AnalyticsTab.js` `recurring`）
     - `guide-7.jpg`：待报销 / 借出闭环（`index.html` 待报销小账本弹窗）
     - `guide-8.jpg`：生命工时 & 带薪摸鱼（`index.html` 总览摸鱼卡片、`components/SettingsModal.js` 工时设置）
     - `guide-9.jpg`：专题账本 & 关键词归类（`components/SettingsModal.js` 专题账本区、流水/统计账本筛选）
     - `guide-10.jpg`：隐私暗号 · CSV & JSON 备份（`components/SettingsModal.js` `security`/`reset`、`components/CsvImportModal.js`）
5. **视觉克制与排版美观铁律（整洁、聚焦、和谐）**：
   - **突出重点、拒绝平铺堆叠**：同一卡片或弹窗只突出 1~2 个核心主信息，次要指标降级为辅助小字或收进下一层面板，避免大量等大灰框铺成表格；
   - **单行优先、放不下就收起**：手机端（`390px`）筛选栏、标签组与操作区非必要不换行挤压；横向控件超过 3~4 项时，必须收进紧凑下拉框（`<select>`）或折叠面板；
   - **控件对齐与边框和谐**：同一行内的按钮、输入框、下拉框必须等高对齐（消除高低错位与原生/CSS 双重箭头），圆角、边框粗细与色彩和周围内容保持统一，非高优警示不滥用粗边框或高饱和胶囊；
   - **轻重得当、不喧宾夺主**：说明文案、免责声明与辅助操作区精简克制，不占用过量篇幅挤占核心业务视口。
6. **UI 规范表为统一标准**：新增或修改页面必须对照根目录 [UI_SPEC.md](UI_SPEC.md)（字号 5 档、间距 4 的倍数、圆角 8/12/16、控件高度 22/28/36/44、颜色语义、组件规则、文案语气、图标规范、深色皮肤对比度），不得凭感觉自定义字号、圆角、高度；
7. **金额显示点必须遵守「隐藏金额」**：用户可见页面新增任何金额展示（含管家回复、弹窗摘要、统计），必须用 `hideAmount` 判断；仅「用户正在输入/编辑金额」的表单预览可显示明文；
8. **用户可见区域禁止 Emoji**：除模板 `.emoji` 外，Toast、管家文案、版本说明、皮肤预览也不得出现 Emoji，统一用定制 PNG 或 `<app-icon>`。
9. **操作步数简洁铁律**：高频核心操作（记账、查账、看余额、核销待办）控制在 **≤ 2 步直达**；低频管理操作（新建账户、配置预算、备份导入、改密码）控制在 **≤ 3 步完成**，新增流程超过 3 步必须合并精简。
10. **最小变更集与零回归影响铁律（Surgical Scope & Zero-Regression Mandate）**：
    - **增量隔离原则**：每次修改严格限定在「新发现问题或明确需求」对应的最小作用域内，严禁顺手重构或改动无关模块的既定逻辑；
    - **核心链路关联回归**：凡触及核心共享模块（`db.js`、`utils/catButlerParser.js`、`utils/financeCalc.js`、`CatButler.js` 记账/查账/转账主流程、`TxModals.js`），修改后必须同步核验上下游依赖与原有已闭环功能，确保核心业务零破坏（Zero-Regression），并通过 `npm test` 及关联链路验证后方可提交。
11. **核心功能与喵管家同步铁律**：
    - 凡新增或升级用户核心业务功能（记账、账户、分期、常付、预算、待办等），必须同步检查并更新「喵管家」的对话指令解析（`catButlerParser.js`）、欢迎页快捷词条（`CatButler.js`）与 10 项能力目录（`CAT_HELP_MODULES`），确保所有新能力均可从管家唤醒与使用。
12. **精简文本防截断「展开 / 收起」兜底铁律**：
    - 凡已精简到极限、仍需保留完整信息但受限于单行宽度而触发省略号截断（`ellipsis`）或被迫换行的说明文案，一律保持默认单行整洁展示，并在末尾附加轻量的 **`展开 ▾ / 收起 ▴`** 切换控件，既不破坏默认排版美观，又确保用户随时可查看全部内容。
13. **多机型与旧版 iOS Safari 兼容铁律（防特定机型整页失效）**：
    - **严禁使用正则后行断言（`(?<!...)` / `(?<=...)`）**：iOS 15 / iOS 16.3 及更早版本的 Safari（如未升级系统的 iPhone 13 等）不支持正则后行断言，一旦写入会在脚本解析期直接报错导致整个组件（如喵管家）静默瘫痪；必须改用标准正则或前置字符判断，并在 `test_suite.js` 固化扫描门禁；
    - **浮层菜单严禁嵌套在 `overflow-x: auto` 容器内**：横向滚动容器会自动裁剪 `position: absolute` 下拉菜单导致按钮看似“点不动”，所有自定义下拉菜单必须挂载至外层或 `position: fixed` 独立浮层；
    - **移动端弹窗与输入框收起规范**：数字金额输入框统一使用简洁 `placeholder="0.00"`（严禁塞入长文案），配置 `inputmode="decimal"` 与 `enterkeyhint="done"`，并在弹窗空白区支持点击自动 `blur` 收起软键盘。

