# 喵的粮仓 · 已知缺陷与技术待办（KNOWN_ISSUES）

本文档专门记录**当前已知但受限于浏览器/操作系统底层权限或暂未排期改造的问题**。当排查跨机型差异或询问「还有哪些缺陷/待办未解决」时，直接读取本文件即可。

---

## 一、 受系统/浏览器底层限制（纯网页端无法彻底根治）

| 编号 | 问题描述 | 影响范围 | 当前兜底方案 | 彻底解决路径 | 状态 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **KI-001** | **安卓定制浏览器 / 旧版 WebView 禁用生物识别（`WebAuthn`）** | 部分国产安卓自带浏览器（华为/小米/OPPO/vivo/微信内置浏览器等）无法拉起指纹或面容解锁 | 检测不支持时自动降级，隐藏或提示使用本地「隐私暗号」密码解锁 | 打包 Capacitor 原生 App 时接入 `capacitor-native-biometric` 调用系统级生物识别 | `待原生化解决` |
| **KI-002** | **部分安卓浏览器 / 旧系统未开放异步剪贴板读图 API（`navigator.clipboard.read`）** | 部分安卓浏览器与早期系统无法通过快捷指令或切回前台直接读取剪贴板截图 | `checkClipboardAutoBill` 捕获异常后静默跳过，用户可在「记一笔 → 智能识别票据/长图」手动从相册选图 | 打包 Capacitor 原生 App 时接入原生剪贴板插件 | `待原生化解决` |

---

## 二、 原生 App（路线一 Plus）待办清单

*(以下均为向 Apple App Store / Google Play 正式上架时的专项改造待办，不影响当前 PWA 网页版日常使用)*

| 编号 | 待办事项 | 具体说明 | 状态 |
| :--- | :--- | :--- | :--- |
| **KI-003** | **替换全仓浏览器原生 `alert()` / `confirm()`** | `index.html` 中约 31 处原生 `alert/confirm` 需替换为应用内自定义美化确认弹窗，消除苹果 4.2 审核「网页套壳感」风险 | `待排期` |
| **KI-004** | **自选行情接口去 `<script>` 化** | `fetchMarketQuotesJSONP` 当前通过动态 `<script>` 请求 `qt.gtimg.cn`；提审 App Store 时需改用原生 HTTP（`@capacitor-community/http`）请求或提审默认关闭 | `待排期` |
| **KI-005** | **弹窗滚动穿透锁死、跟手右滑返回与系统本地推送** | 接入 `body` 滚动锁、边缘右滑/下拉跟手关闭手势、`visualViewport` 软键盘适配、长流水增量渲染，以及 `@capacitor/local-notifications` 还款/借贷到期系统推送 | `待排期` |

---

## 三、 已解决并关闭的历史跨机型问题（归档参考）

- ✅ **iPhone 13 记一笔日期不可修改 & 按钮点不动**（`v6.3.3`）：修复 `.form-date-input` 在旧 WebKit 下因 `display: block` 与固定 `line-height` 导致的阴影 DOM 热区塌陷，增加 `showPicker()` 与全局 `touch-action: manipulation`。
- ✅ **iOS < 16.4 无法导入微信 `.xlsx` 账单**（`v6.3.3`）：在 `utils/csvImporter.js` 内置纯 JS RFC 1951 `inflateRaw` 解压兜底，不再强依赖系统 `DecompressionStream`。
