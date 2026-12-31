/**
 * CatButler.js —「喵咪管家」全局智能对话记账组件（UI 与交互层）
 * 纯文本意图与账务查询解析引擎已抽离至 utils/catButlerParser.js
 */
(function (global) {
  'use strict';

  const P = global.CatButlerParser || (typeof require === 'function' ? require('../utils/catButlerParser.js') : {});
  const {
    ICON_ALIAS,
    EXPENSE_CATEGORIES, INCOME_CATEGORIES, ACCOUNT_TYPE_OPTIONS, DEFAULT_ACCOUNT_ICON_LIST,
    buildParentIdSet, resolveAccountToLeaf, getAccountTypeDisplayLabel, getDefaultIconForType, inferAccountVisual,
    getRecurringPeriodKey, queryRecurringSummary, formatLocalToday, calcLoanInterestHelper,
    queryReimbursementSummary, queryNetWorthOrAccountBalance,
    parseMultiMessage, parseCreateAccountIntent, parseCreateRecurringIntent,
    parseActionShortcutIntent, parseMoyuIntent, parsePhysicalAssetIntent, parseTransferIntent, parseInstallmentIntent,
    parseLocalQueryIntent,
    CAT_HELP_MODULES, parseHelpOrFallbackIntent, buildGuessYouWantIntent
  } = P;


  // ==================== 四、样式注入（全部 cb- 前缀，零污染） ====================
  const CSS = `
  .cb-fab{position:fixed;right:16px;bottom:calc(env(safe-area-inset-bottom, 20px) + 124px);width:56px;height:56px;border-radius:50%;
    z-index:999;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;background:var(--bg-card,#fff);
    box-shadow:0 6px 20px rgba(0,0,0,.28);border:2.5px solid var(--primary,#3b82f6);padding:0;transition:left .25s ease,top .25s ease,transform .15s ease}
  .cb-fab.cb-dragging{transition:none;cursor:grabbing;transform:scale(1.08)}
  .cb-fab img{width:100%;height:100%;border-radius:50%;object-fit:cover;pointer-events:none;-webkit-user-drag:none}
  .cb-fab-badge{position:absolute;top:-6px;right:-10px;background:var(--primary,#3b82f6);color:#fff;font-size:10px;font-weight:800;
    padding:2px 6px;border-radius:10px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.2);pointer-events:none}
  .cb-mask{position:fixed;inset:0;background:rgba(0,0,0,.42);z-index:1050;display:flex;align-items:flex-end;justify-content:center;animation:cbFade .2s ease}
  .cb-sheet{width:100%;max-width:720px;height:83vh;background:var(--bg-card,#fff);
    border-radius:24px 24px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.25);display:flex;flex-direction:column;color:var(--text-main,#111);
    animation:cbUp .28s cubic-bezier(.2,.8,.2,1);padding-bottom:var(--safe-bottom,16px);position:relative;overflow:hidden}
  @keyframes cbUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
  @keyframes cbFade{from{opacity:0}to{opacity:1}}
  .cb-head{display:flex;align-items:center;gap:10px;padding:14px 16px 10px;border-bottom:1px solid var(--border-subtle,#eee)}
  .cb-head img{width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid var(--primary,#3b82f6)}
  .cb-title{font-weight:800;font-size:15px}.cb-sub{font-size:11px;color:var(--text-muted,#888);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .cb-head>div:not(.cb-close){min-width:0;flex:1 1 auto}
  .cb-head select{flex-shrink:0;font-size:10.5px!important;height:24px;padding:0 8px!important;max-width:96px!important;margin-left:0!important;text-overflow:ellipsis}
  .cb-close{margin-left:auto;border:none;background:var(--bg-subtle,#f3f3f3);color:var(--text-main,#111);width:30px;height:30px;border-radius:50%;font-size:16px;cursor:pointer}
  .cb-list{flex:1;overflow-y:auto;padding:14px 14px 6px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}
  .cb-row{display:flex;gap:8px;align-items:flex-start}.cb-row.cb-user{justify-content:flex-end;align-items:flex-end}
  .cb-ava{width:30px;height:30px;border-radius:50%;object-fit:cover;flex-shrink:0}
  .cb-bubble{max-width:78%;padding:9px 12px;border-radius:14px;font-size:13.5px;line-height:1.55;white-space:pre-wrap;word-break:break-word;
    background:var(--bg-subtle,#f3f3f3);border:1px solid var(--border-subtle,#eee);-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
  .cb-copy-btn{border:none;background:transparent;color:var(--text-muted,#9ca3af);padding:4px;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:2px;font-size:10.5px;line-height:1;flex-shrink:0;opacity:.72;touch-action:manipulation}
  .cb-copy-btn:active,.cb-copy-btn.is-copied{opacity:1;color:var(--primary,#3b82f6)}
  .cb-user .cb-bubble{background:var(--primary,#3b82f6);color:#fff;border-color:transparent;border-bottom-right-radius:4px}
  .cb-cat .cb-bubble{border-bottom-left-radius:4px}
  .cb-card{flex:1;max-width:88%;background:var(--bg-card,#fff);border:1px solid var(--border-subtle,#eee);border-radius:16px;
    box-shadow:var(--bg-card-shadow,0 4px 14px rgba(0,0,0,.08));overflow:hidden}
  .cb-card-title{padding:10px 12px;font-size:13px;font-weight:700;border-bottom:1px dashed var(--border-subtle,#eee)}
  .cb-bill{padding:9px 12px;border-bottom:1px solid var(--border-subtle,#f0f0f0);cursor:pointer}
  .cb-bill-main{display:flex;align-items:center;gap:9px}
  .cb-ico{width:34px;height:34px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:20px}
  .cb-ico img{width:34px;height:34px;object-fit:contain}
  .cb-bill-mid{flex:1;min-width:0}.cb-bill-l1{display:flex;align-items:center;gap:5px 6px;font-size:13px;font-weight:700;flex-wrap:wrap;min-width:0}
  .cb-bill-l1>*{flex-shrink:0;white-space:nowrap}
  .cb-bill-l1>span:nth-child(2){flex-shrink:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
  .cb-bill-l1>.cb-tag{display:inline-flex;align-items:center;gap:3px}
  .cb-tag{font-size:10px;font-weight:800;padding:1px 6px;border-radius:6px;color:#fff}
  .cb-tag.cb-exp{background:#ef4444}.cb-tag.cb-inc{background:#10b981}
  .cb-bill-l2{font-size:11px;color:var(--text-muted,#888);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
  .cb-amt{font-weight:800;font-size:14px;white-space:nowrap}.cb-amt.cb-exp{color:#ef4444}.cb-amt.cb-inc{color:#10b981}
  .cb-del{border:none;background:transparent;color:var(--text-muted,#999);font-size:18px;cursor:pointer;padding:0 2px;line-height:1}
  .cb-edit{margin-top:8px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}
  .cb-edit label{font-size:10.5px;color:var(--text-muted,#888);display:flex;flex-direction:column;gap:2px;min-width:0}
  .cb-edit .cb-full{grid-column:1 / -1}
  .cb-edit input,.cb-edit select{width:100%;min-width:0;max-width:100%;height:34px;box-sizing:border-box;padding:0 8px;line-height:normal;border-radius:8px;border:1px solid var(--border-subtle,#ddd);
    background:var(--bg-subtle,#f7f7f7);color:var(--text-main,#111);font-size:13px;touch-action:manipulation}
  @media (max-width:600px){
    .cb-root input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
    .cb-root select,
    .cb-root textarea{font-size:16px !important;touch-action:manipulation}
  }
  .cb-seg{display:flex;gap:4px}.cb-seg button{flex:1;padding:6px 0;border-radius:8px;border:1px solid var(--border-subtle,#ddd);
    background:var(--bg-subtle,#f7f7f7);color:var(--text-main,#111);font-size:12px;font-weight:700;cursor:pointer;touch-action:manipulation}
  .cb-seg button.cb-on-exp{background:#ef4444;color:#fff;border-color:#ef4444}.cb-seg button.cb-on-inc{background:#10b981;color:#fff;border-color:#10b981}
  .cb-card-foot{display:flex;gap:8px;padding:10px 12px}
  .cb-btn{flex:1;border:none;border-radius:10px;padding:9px 10px;font-size:13px;font-weight:800;cursor:pointer}
  .cb-btn-primary{background:linear-gradient(135deg,var(--primary,#3b82f6),var(--primary-hover,var(--primary,#3b82f6)));color:#fff}
  .cb-btn-ghost{flex:0 0 auto;background:var(--bg-subtle,#f3f3f3);color:var(--text-main,#111)}
  .cb-btn:disabled{background:#9ca3af !important;color:#fff;cursor:not-allowed;opacity:.85}
  .cb-chips{display:flex;gap:6px;overflow-x:auto;padding:8px 12px 4px;scrollbar-width:none}.cb-chips::-webkit-scrollbar{display:none}
  .cb-chip{flex-shrink:0;display:flex;align-items:center;gap:4px;padding:5px 11px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;
    border:1.5px solid var(--border-subtle,#ddd);background:var(--bg-subtle,#f5f5f5);color:var(--text-main,#111);max-width:140px}
  .cb-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cb-chip img{width:16px;height:16px;object-fit:contain}
  .cb-chip.cb-active{border-color:var(--primary,#3b82f6);background:var(--primary,#3b82f6);color:#fff}
  .cb-input{display:flex;gap:6px;padding:6px 10px 10px;align-items:flex-end}
  .cb-input textarea{flex:1;min-width:0;resize:none;max-height:90px;min-height:40px;padding:10px 10px;border-radius:14px;border:1.5px solid var(--border-subtle,#ddd);
    background:var(--bg-subtle,#f7f7f7);color:var(--text-main,#111);font-size:13.5px;line-height:1.4;font-family:inherit;box-sizing:border-box}
  .cb-mic{width:38px;height:40px;flex-shrink:0;border:1.5px solid var(--border-subtle,#ddd);border-radius:14px;background:var(--bg-subtle,#f7f7f7);
    color:var(--text-main,#111);font-size:17px;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;transition:all .2s ease}
  .cb-mic.cb-listening{background:#ef4444;border-color:#ef4444;color:#fff;animation:cbMicPulse 1.2s infinite ease-in-out}
  @keyframes cbMicPulse{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.55);transform:scale(1)}50%{box-shadow:0 0 0 8px rgba(239,68,68,0);transform:scale(1.06)}}
  .cb-send{flex-shrink:0;white-space:nowrap;border:none;border-radius:14px;height:40px;padding:0 14px;font-weight:800;font-size:13.5px;color:#fff;cursor:pointer;
    background:linear-gradient(135deg,var(--primary,#3b82f6),var(--primary-hover,var(--primary,#3b82f6)))}
  .cb-send:disabled{opacity:.5;cursor:not-allowed}
  .cb-picker-mask{position:absolute;inset:0;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;z-index:5}
  .cb-picker{width:100%;max-height:70%;overflow-y:auto;background:var(--bg-card,#fff);border-radius:20px 20px 0 0;padding:12px 14px 18px;box-sizing:border-box}
  .cb-picker-title{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:14px;margin-bottom:4px}
  .cb-picker-tip{font-size:11px;color:var(--text-muted,#888);margin-bottom:8px}
  .cb-pick{display:flex;align-items:center;gap:10px;padding:9px 6px;border-radius:10px;cursor:pointer;border:1.5px solid transparent}
  .cb-pick.cb-active{border-color:var(--primary,#3b82f6);background:var(--bg-subtle,#f5f5f5)}
  .cb-pick img{width:28px;height:28px;object-fit:contain}
  .cb-pick-name{flex:1;font-size:13.5px;font-weight:700}.cb-pick-bal{font-size:11px;color:var(--text-muted,#888)}
  .cb-check{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:700;padding:5px 9px;border-radius:8px;cursor:pointer;
    border:1.5px solid var(--border-subtle,#ddd);background:var(--bg-subtle,#f5f5f5);color:var(--text-muted,#666);user-select:none}
  .cb-check.cb-checked{border-color:var(--primary,#3b82f6);background:rgba(59,130,246,.12);color:var(--primary,#3b82f6)}
  .cb-check input{width:15px;height:15px;margin:0;accent-color:var(--primary,#3b82f6);cursor:pointer}
  .cb-acc-modal-mask{position:absolute;inset:0;background:rgba(0,0,0,.48);display:flex;align-items:center;justify-content:center;padding:16px;z-index:12;animation:cbFade .18s ease}
  .cb-acc-modal{width:100%;max-width:420px;max-height:85vh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--bg-card,#fff);color:var(--text-main,#111);border-radius:20px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,.28);box-sizing:border-box;border:1px solid var(--border-subtle,#eee)}
  .cb-fund-box{background:var(--bg-subtle,#f7f7f7);border:1px solid var(--border-subtle,#e5e7eb);border-radius:11px;padding:9px 10px;display:flex;flex-direction:column;gap:7px}
  .cb-fund-opt{display:flex;align-items:flex-start;gap:7px;padding:7px 8px;border-radius:9px;border:1.5px solid var(--border-subtle,#ddd);background:var(--bg-card,#fff);cursor:pointer;font-size:12px;transition:all .15s ease}
  .cb-fund-opt.cb-fund-active{border-color:var(--primary,#3b82f6);background:rgba(59,130,246,.07)}
  .cb-fund-opt input[type="radio"]{width:16px!important;height:16px!important;margin:1px 0 0!important;padding:0!important;accent-color:var(--primary,#3b82f6);flex-shrink:0}
  .cb-fund-opt>div>div:first-child{line-height:18px}
  .cb-fund-warn{font-size:11.5px;font-weight:700;color:#dc2626;background:rgba(239,68,68,.09);padding:5px 8px;border-radius:7px;margin-top:4px}
  .cb-acc-modal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
  .cb-acc-modal-title{font-size:15px;font-weight:800}
  .cb-acc-warn{background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.4);color:#b45309;font-size:12px;font-weight:700;padding:8px 10px;border-radius:10px;margin-bottom:12px;display:flex;align-items:center;gap:6px}
  .cb-acc-field{margin-bottom:10px}
  .cb-acc-field label{display:block;font-size:11.5px;font-weight:700;color:var(--text-muted,#666);margin-bottom:4px}
  .cb-acc-field input,.cb-acc-field select{width:100%;height:38px;box-sizing:border-box;padding:0 10px;line-height:normal;border-radius:10px;border:1px solid var(--border-subtle,#ddd);background:var(--bg-subtle,#f7f7f7);color:var(--text-main,#111);font-size:13.5px}
  .cb-type-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
  .cb-type-btn{display:flex;align-items:center;gap:7px;padding:10px 10px;border-radius:12px;border:1.5px solid var(--border-subtle,#ddd);background:var(--bg-subtle,#f7f7f7);color:var(--text-main,#111);font-size:13px;font-weight:700;cursor:pointer;text-align:left;transition:all .15s ease}
  .cb-type-btn.cb-selected{border-color:var(--primary,#3b82f6);background:rgba(59,130,246,.12);color:var(--primary,#3b82f6);box-shadow:0 2px 8px rgba(59,130,246,.15)}
  .cb-acc-migrate{margin:10px 0 4px;padding:8px 10px;border-radius:10px;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.3);font-size:12px;display:flex;align-items:flex-start;gap:7px;cursor:pointer}
  .cb-acc-migrate input{margin-top:2px;accent-color:#10b981}
  .cb-acc-created-body{padding:11px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px}
  .cb-acc-created-badge{display:inline-block;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(16,185,129,.14);color:#059669}
  .cb-acc-form{padding:11px 12px;display:flex;flex-direction:column;gap:9px}
  .cb-acc-label-row{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;font-size:11.5px;font-weight:700;color:var(--text-muted,#666)}
  .cb-acc-tip-orange{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:800;background:rgba(249,115,22,.14);color:#ea580c;border:1px solid rgba(249,115,22,.35)}
  .cb-type-pills{display:flex;flex-wrap:wrap;gap:6px}
  .cb-type-pill{display:inline-flex;align-items:center;gap:4px;padding:6px 9px;border-radius:10px;border:1.5px solid var(--border-subtle,#ddd);background:var(--bg-subtle,#f7f7f7);color:var(--text-main,#111);font-size:12px;font-weight:700;cursor:pointer;transition:all .15s ease}
  .cb-type-pill.cb-selected{border-color:var(--primary,#3b82f6);background:rgba(59,130,246,.14);color:var(--primary,#3b82f6)}
  .cb-acc-form input,.cb-acc-form select{width:100%;min-width:0;max-width:100%;height:38px;box-sizing:border-box;padding:0 9px;line-height:normal;border-radius:9px;border:1px solid var(--border-subtle,#ddd);background:var(--bg-subtle,#f7f7f7);color:var(--text-main,#111);font-size:13px;font-family:inherit;cursor:pointer;touch-action:manipulation;-webkit-user-select:auto;user-select:auto}
  .cb-acc-form select,.cb-edit select{padding-right:22px;text-overflow:ellipsis}
  .cb-card input[type="date"],.cb-acc-form input[type="date"],.cb-radio-subform input[type="date"]{display:flex;align-items:center;justify-content:flex-start;width:100%;min-width:0;max-width:100%;text-align:left;-webkit-appearance:none;appearance:none;box-sizing:border-box;touch-action:manipulation;-webkit-user-select:auto;user-select:auto}
  .cb-card input[type="date"]::-webkit-date-and-time-value,.cb-acc-form input[type="date"]::-webkit-date-and-time-value,.cb-radio-subform input[type="date"]::-webkit-date-and-time-value{text-align:left;margin:0}
  .cb-acc-form input.cb-input-err{border-color:#ea580c}
  .cb-acc-err{font-size:11.5px;font-weight:700;color:#ea580c;padding:4px 8px;border-radius:8px;background:rgba(249,115,22,.1)}
  .cb-radio-card{border:1.5px solid var(--border-subtle,#ddd);background:var(--bg-subtle,#f7f7f7);border-radius:12px;padding:10px 12px;cursor:pointer;transition:all .15s ease;margin-bottom:9px}
  .cb-radio-card.cb-radio-active{border-color:var(--primary,#3b82f6);background:rgba(59,130,246,.07)}
  .cb-radio-head{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:800;color:var(--text-main,#111)}
  .cb-radio-desc{font-size:11.5px;line-height:1.5;color:var(--text-muted,#666);margin-top:4px;padding-left:21px}
  .cb-radio-subform{margin-top:8px;padding-left:21px;display:grid;grid-template-columns:1fr 1fr;gap:7px}
  .cb-radio-subform label{font-size:11px;font-weight:700;color:var(--text-muted,#666);display:flex;flex-direction:column;gap:3px}
  .cb-radio-subform input,.cb-radio-subform select{width:100%;height:36px;box-sizing:border-box;padding:0 8px;line-height:normal;border-radius:8px;border:1px solid var(--border-subtle,#ddd);background:var(--bg-card,#fff);color:var(--text-main,#111);font-size:12.5px}
  .cb-icon-strip{display:flex;gap:6px;overflow-x:auto;padding:3px 2px 6px;scrollbar-width:none}.cb-icon-strip::-webkit-scrollbar{display:none}
  .cb-icon-btn{flex-shrink:0;width:36px;height:36px;border-radius:10px;border:1.5px solid var(--border-subtle,#ddd);background:var(--bg-subtle,#f7f7f7);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:4px;transition:all .15s ease}
  .cb-icon-btn img{width:24px;height:24px;object-fit:contain;pointer-events:none}
  .cb-icon-btn span{font-size:18px;line-height:1;pointer-events:none}
  .cb-icon-btn.cb-selected{border-color:var(--primary,#3b82f6);background:rgba(59,130,246,.14);box-shadow:0 0 0 2px rgba(59,130,246,.18)}
  .cb-acc-created-iconbox{width:38px;height:38px;border-radius:11px;background:var(--bg-subtle,#f5f5f5);border:1px solid var(--border-subtle,#eee);display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .cb-acc-created-iconbox img{width:26px;height:26px;object-fit:contain}
  .cb-q-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px 6px;border-bottom:1px solid var(--border-subtle,#f0f0f0)}
  .cb-q-badge{font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(59,130,246,.12);color:var(--primary,#3b82f6);flex-shrink:0}
  .cb-q-body{padding:8px 12px 12px}
  .cb-q-main-row{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;margin:0 0 4px}
  .cb-q-main{font-size:22px;font-weight:900;color:var(--text-main,#111);letter-spacing:-0.4px;margin:0}
  .cb-eye-btn{display:inline-flex;align-items:center;gap:3px;height:22px;padding:0 7px;border-radius:999px;border:1px solid var(--border-subtle,#e2e8f0);background:var(--bg-subtle,#f8fafc);color:var(--text-muted,#64748b);font-size:10.5px;font-weight:600;cursor:pointer;flex-shrink:0;white-space:nowrap;transition:all .15s}
  .cb-eye-btn:active{transform:scale(.96)}
  .cb-eye-btn.revealed{background:rgba(249,115,22,.08);border-color:rgba(249,115,22,.28);color:#ea580c}
  .cb-q-sub{font-size:11.5px;color:var(--text-muted,#666);line-height:1.45}
  .cb-q-list{margin-top:8px;padding-top:8px;border-top:1px dashed var(--border-subtle,#ececec);display:flex;flex-direction:column;gap:5px}
  .cb-q-item{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--text-secondary,#444)}
  .cb-q-item-left{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cb-q-item-amt{font-weight:700;flex-shrink:0}
  .cb-help-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:2px}
  .cb-help-item{display:flex;align-items:center;gap:5px;padding:7px 7px;min-width:0;border-radius:10px;border:1px solid var(--border-subtle,#e5e7eb);background:var(--bg-subtle,#f8fafc);cursor:pointer;text-align:left;box-sizing:border-box;transition:all .15s ease}
  .cb-help-item:active{transform:scale(.99);background:rgba(59,130,246,.08);border-color:var(--primary,#3b82f6)}
  .cb-help-num{flex-shrink:0;width:18px;height:18px;border-radius:6px;background:rgba(59,130,246,.12);color:var(--primary,#3b82f6);font-size:10.5px;font-weight:800;display:flex;align-items:center;justify-content:center}
  .cb-help-meta{min-width:0;flex:1;display:flex;align-items:center;gap:4px}
  .cb-help-title{font-size:11.5px;font-weight:700;color:var(--text-main,#1e293b);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
  .cb-help-sub{font-size:11px;color:var(--text-muted,#64748b);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
  .cb-help-arrow{flex-shrink:0;font-size:13px;color:var(--text-muted,#94a3b8);line-height:1}
  .cb-help-desc{font-size:12.5px;line-height:1.55;color:var(--text-main,#1e293b)}
  .cb-help-hint{font-size:11px;color:var(--text-muted,#64748b);margin-top:8px}
  .cb-prompt-wrap{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .cb-prompt-pill{padding:5px 11px;border-radius:999px;border:1px solid rgba(59,130,246,.25);background:rgba(59,130,246,.07);color:var(--primary,#2563eb);font-size:11.5px;font-weight:600;line-height:1.35;cursor:pointer;transition:all .15s ease}
  .cb-prompt-pill:active{transform:scale(.97);background:rgba(59,130,246,.16)}
  `;

  function injectStyle() {
    if (typeof document === 'undefined' || document.getElementById('cat-butler-style')) return;
    const el = document.createElement('style');
    el.id = 'cat-butler-style';
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  // ==================== 五、Vue 组件延迟/即时安全构建 ====================
  const LS_FAV = 'cat_butler_fav_accounts';
  const LS_POS = 'cat_butler_fab_pos';
  const AVATAR = 'icons/app-logo.png';

  function buildCatButlerComponent() {
    if (global.CatButler) return global.CatButler;
    if (typeof global.Vue === 'undefined') return null;
    const { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount } = global.Vue;

    const CatButler = {
    name: 'CatButler',
    props: {
      accounts: { type: Array, default: () => [] },
      transactions: { type: Array, default: () => [] },
      physicalAssets: { type: Array, default: () => [] },
      survivalRunway: { type: Object, default: () => ({}) },
      hourlyWage: { type: Number, default: 0 },
      currentTheme: { type: String, default: 'orange' },
      books: { type: Array, default: () => [] },
      bookKeywords: { type: Object, default: () => ({}) },
      accountIconList: { type: Array, default: () => [] },
      getCategoryImg: { type: Function, default: null },
      getCategoryEmoji: { type: Function, default: null },
      getAccountIconImg: { type: Function, default: null },
      hideAmount: { type: Boolean, default: false },
      monthlyCycleStartDay: { type: Number, default: 1 },
      customTxTags: { type: Array, default: () => [] }
    },
    emits: ['saved', 'action'],
    setup(props, { emit }) {
      try {
        injectStyle();
      } catch (e) {
        console.warn('[CatButler] injectStyle fallback:', e);
      }

      const open = ref(false);
      const input = ref('');
      const listEl = ref(null);
      const fabEl = ref(null);
      const inputEl = ref(null);
      const showPicker = ref(false);
      const isDragging = ref(false);
      const isListening = ref(false);
      const tempRevealAmount = ref(false);
      const effectiveHideAmount = computed(() => Boolean(props.hideAmount) && !tempRevealAmount.value);
      function toggleTempRevealAmount() {
        tempRevealAmount.value = !tempRevealAmount.value;
      }
      watch(() => open.value, (val) => {
        if (!val) tempRevealAmount.value = false;
      });
      watch(() => props.hideAmount, () => {
        tempRevealAmount.value = false;
      });
      const lockedBook = ref(''); // '' = 自动识别, '__daily__' = 锁定日常, 或指定专题账本名
      const pos = reactive({ left: null, top: null });

      function cycleLockedBook() {
        const list = Array.isArray(props.books) ? props.books : [];
        if (!list.length) {
          lockedBook.value = '';
          return;
        }
        const cycle = ['', ...list, '__daily__'];
        const idx = cycle.indexOf(lockedBook.value);
        lockedBook.value = cycle[(idx + 1) % cycle.length];
      }

      function extractExplicitBookIntent(rawText) {
        const s = String(rawText || '').trim();
        if (!s) return null;
        let hasBookSuffix = true;
        let m = s.match(/(?:记入|放入|归入|记到|放到|归到|进|到|入)?([^\s,，。；;、\d]{1,10}?)账本/);
        if (!m) {
          hasBookSuffix = false;
          m = s.match(/(?:记入|放入|归入|记到|放到|归到)\s*([^\s,，。；;、\d]{1,10})/);
        }
        if (!m) return null;
        const candidate = (m[1] || '').replace(/^(?:记入|放入|归入|记到|放到|归到|进|到|入)/, '').trim();
        if (!candidate) return null;
        if (/^(?:常付|物记|固定支出|订阅|报销|待报销|借出|欠款)$/.test(candidate)) return null;
        if (!hasBookSuffix) {
          if (/(?:微信|支付宝|余额宝|花呗|借呗|白条|京东|现金|钱包|零钱|银行|储蓄卡|信用卡|借记卡|招行|工行|建行|农行|中行|交行|邮储|中信|浦发|民生|兴业|广发|平安|光大|华夏|卡|账户)$/.test(candidate)) {
            return null;
          }
          const lowerCand = candidate.toLowerCase();
          const accs = Array.isArray(props.accounts) ? props.accounts : [];
          if (accs.some((a) => {
            const n = String((a && a.name) || '').trim().toLowerCase();
            return n && (n === lowerCand || n.includes(lowerCand) || lowerCand.includes(n));
          })) {
            return null;
          }
        }
        const hasVerbPrefix = /^(?:记入|放入|归入|记到|放到|归到)/.test(m[0]);
        const stationeryRe = /(?:手|记|日记|流水|电子|纸质|练习|草稿|错题|作业|买|买个|买了|一本)$/;
        if (hasBookSuffix && !hasVerbPrefix && stationeryRe.test(candidate)) return null;
        if (/^(?:日常|全部|默认|新|我的|这个|那个)$/.test(candidate)) return null;
        const idx = m.index || 0;
        const before = s.slice(Math.max(0, idx - 3), idx);
        if (hasBookSuffix && !hasVerbPrefix && /(?:买|买了|买个|卖|送|一本)$/.test(before)) return null;
        return { book: candidate, matchedPhrase: m[0] };
      }

      function resolveBookForBill(bill, rawFallback) {
        const list = Array.isArray(props.books) ? props.books : [];
        const src = String((bill && bill.notes) || rawFallback || '').trim();
        const explicit = extractExplicitBookIntent(src);
        if (explicit && explicit.book) {
          if (bill && bill.notes) {
            const stripped = bill.notes.replace(explicit.matchedPhrase, ' ').replace(/\s+/g, ' ').trim();
            bill.notes = stripped || bill.category || '';
          }
          return { book: explicit.book, isNewBook: !list.includes(explicit.book) };
        }
        if (lockedBook.value === '__daily__') return { book: '', isNewBook: false };
        if (lockedBook.value) return { book: lockedBook.value, isNewBook: false };
        if (!src) return { book: '', isNewBook: false };
        const kwMap = props.bookKeywords || {};
        for (const [bookName, kws] of Object.entries(kwMap)) {
          if (!Array.isArray(kws)) continue;
          for (const kw of kws) {
            if (kw && src.includes(kw)) return { book: bookName, isNewBook: false };
          }
        }
        for (const b of list) {
          if (b && src.includes(b)) return { book: b, isNewBook: false };
        }
        return { book: '', isNewBook: false };
      }

      function clearBillBook(bill) {
        if (!bill) return;
        bill.book = '';
        bill.isNewBook = false;
      }
      const EXP = EXPENSE_CATEGORIES;
      const INC = INCOME_CATEGORIES;

      const messages = ref([{
        role: 'cat',
        type: 'welcome_card',
        groups: [
          { label: '记账与资产', items: ['午饭 25', '打车 85 #出差', '7人聚餐700 AA', '微信转账招行 500', '中信信用卡分6期 6000 利息240', '每月15日房租 2500 记入常付'] },
          { label: '查账与预测', items: ['本月花了多少', '本月 #出差 花了多少', '总资产多少', '谁欠我钱', '余粮还能吃几天'] },
          { label: '快捷控制', items: ['设置预算 3000', '设置月度起始日为15号', '开始摸鱼', '关闭震动', '打开设置'] }
        ]
      }]);

      // ---------- 账户快捷栏（仅展示与选中叶子账户，严格隔离母账户） ----------
      const sameId = (a, b) => a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
      const loadFav = () => { try { return JSON.parse(localStorage.getItem(LS_FAV) || 'null'); } catch (e) { return null; } };
      const favIds = ref(loadFav());

      const parentIdSet = computed(() => buildParentIdSet(props.accounts || []));
      const leafAccounts = computed(() => {
        const accs = Array.isArray(props.accounts) ? props.accounts : [];
        return accs.filter((a) => a && !parentIdSet.value.has(String(a.id)));
      });
      const groupedAccountSections = computed(() => {
        const accs = Array.isArray(props.accounts) ? props.accounts : [];
        const primaries = accs.filter((a) => a && !a.parentId);
        const sections = [];
        for (const parent of primaries) {
          const children = accs.filter((a) => a && sameId(a.parentId, parent.id));
          if (children.length > 0) {
            sections.push({
              key: parent.id,
              isGroup: true,
              label: parent.name,
              items: children.map((c) => ({
                id: c.id,
                label: `${parent.name} - ${c.name}`,
                account: c
              }))
            });
          } else {
            sections.push({
              key: parent.id,
              isGroup: false,
              items: [{
                id: parent.id,
                label: parent.name,
                account: parent
              }]
            });
          }
        }
        return sections;
      });

      const favAccounts = computed(() => {
        try {
          const accs = Array.isArray(props.accounts) ? props.accounts : [];
          const leaves = leafAccounts.value;
          if (Array.isArray(favIds.value)) {
            const seen = new Set();
            const valid = [];
            for (const rawId of favIds.value) {
              const resolved = resolveAccountToLeaf(rawId, accs);
              if (resolved.id === undefined || seen.has(String(resolved.id))) continue;
              const hit = leaves.find((a) => sameId(a.id, resolved.id));
              if (hit) {
                seen.add(String(hit.id));
                valid.push(hit);
              }
            }
            if (valid.length || favIds.value.length === 0) return valid.slice(0, 3);
          }
          return leaves.slice(0, 3);
        } catch (_) {
          return [];
        }
      });

      const activeAccountId = ref(null); // null=纯流水（空账本默认可用）
      watch(() => props.accounts, (accs) => {
        try {
          const list = Array.isArray(accs) ? accs : [];
          const pSet = buildParentIdSet(list);
          const leaves = list.filter((a) => a && !pSet.has(String(a.id)));

          // 迁移缓存中的旧母账户收藏为对应子账户
          const rawFav = loadFav();
          if (Array.isArray(rawFav) && rawFav.length > 0 && list.length > 0) {
            const migrated = [];
            let changed = false;
            for (const id of rawFav) {
              if (pSet.has(String(id))) changed = true;
              const resolved = resolveAccountToLeaf(id, list);
              if (resolved.id !== undefined && !migrated.some((m) => sameId(m, resolved.id))) {
                migrated.push(resolved.id);
              }
            }
            if (changed) {
              favIds.value = migrated.slice(0, 3);
              try { localStorage.setItem(LS_FAV, JSON.stringify(favIds.value)); } catch (_) {}
            } else {
              favIds.value = rawFav;
            }
          } else {
            favIds.value = rawFav;
          }

          if (!leaves.length) {
            activeAccountId.value = null;
            return;
          }
          if (activeAccountId.value === undefined || activeAccountId.value === null) {
            activeAccountId.value = favAccounts.value[0]?.id ?? leaves[0]?.id ?? null;
          } else if (pSet.has(String(activeAccountId.value))) {
            const resolved = resolveAccountToLeaf(activeAccountId.value, list);
            activeAccountId.value = resolved.id ?? favAccounts.value[0]?.id ?? leaves[0]?.id ?? null;
          } else if (!leaves.some((a) => sameId(a.id, activeAccountId.value))) {
            activeAccountId.value = favAccounts.value[0]?.id ?? leaves[0]?.id ?? null;
          }
        } catch (e) {
          console.warn('[CatButler] watch accounts fallback:', e);
          activeAccountId.value = null;
        }
      }, { immediate: true });

      const otherActive = computed(() => {
        const id = activeAccountId.value;
        if (id === null || id === undefined) return null;
        if (favAccounts.value.some((a) => sameId(a.id, id))) return null;
        return leafAccounts.value.find((a) => sameId(a.id, id)) || null;
      });
      const isFav = (id) => favAccounts.value.some((a) => sameId(a.id, id));
      function toggleFav(acc) {
        if (!acc || parentIdSet.value.has(String(acc.id))) return;
        let ids = favAccounts.value.map((a) => a.id);
        if (ids.some((id) => sameId(id, acc.id))) {
          ids = ids.filter((id) => !sameId(id, acc.id));
        } else {
          if (ids.length >= 3) ids.shift();
          ids.push(acc.id);
        }
        favIds.value = ids;
        try { localStorage.setItem(LS_FAV, JSON.stringify(ids)); } catch (e) { /* ignore */ }
      }
      function pickAccount(id) {
        if (id === null || id === undefined || id === '') {
          activeAccountId.value = null;
        } else {
          const resolved = resolveAccountToLeaf(id, props.accounts || []);
          activeAccountId.value = resolved.id !== undefined ? resolved.id : id;
        }
        showPicker.value = false;
      }

      const accountHierarchyName = (acc) => {
        if (!acc) return '未知账户';
        if (acc.parentId) {
          const parent = (props.accounts || []).find((a) => sameId(a.id, acc.parentId));
          if (parent) return `${parent.name} - ${acc.name}`;
        }
        return acc.name;
      };
      const accountName = (id) => {
        if (id === null || id === undefined || id === '') return '纯流水';
        const acc = (props.accounts || []).find((a) => sameId(a.id, id));
        return acc ? accountHierarchyName(acc) : '未知账户';
      };
      const accIcon = (acc) => (props.getAccountIconImg ? props.getAccountIconImg(acc) : '') || '';
      const catImg = (cat) => (props.getCategoryImg ? (props.getCategoryImg(ICON_ALIAS[cat] || cat) || '') : '');
      const catEmoji = (cat) => (props.getCategoryEmoji ? props.getCategoryEmoji(ICON_ALIAS[cat] || cat) : '') || '';
      const fmtMoney = (v) => (Number(v) || 0).toFixed(2);

      // ---------- 账户创建待确认、图标选择、同名防重与母账户余额迁移确认 ----------
      const primaryAccounts = computed(() => (Array.isArray(props.accounts) ? props.accounts : []).filter((a) => a && !a.parentId));
      const resolvedIconOptions = computed(() => (Array.isArray(props.accountIconList) && props.accountIconList.length > 0) ? props.accountIconList : DEFAULT_ACCOUNT_ICON_LIST);
      const iconOptImg = (item) => {
        if (!item) return '';
        return (props.getCategoryImg && (props.getCategoryImg(item.label) || props.getCategoryImg(item.icon)))
          || (props.getAccountIconImg && props.getAccountIconImg(item.icon))
          || '';
      };

      const duplicateConfirmModal = reactive({
        visible: false,
        kind: '', // 'A1' | 'A2' | 'B'
        msgRef: null,
        targetAccount: null, // A1/A2 primary or B targetSub
        parentAccount: null,
        children: [],
        newSubName: '存款',
        selectedChildId: '',
        fullDisplayName: '',
        oldBalance: 0,
        addBalance: 0,
        mergedBalance: 0,
        subValidationError: '',
        saving: false
      });

      const migrationConfirmModal = reactive({
        visible: false,
        msgRef: null,
        parentId: '',
        parentName: '',
        oldBalance: 0,
        newChildName: '',
        newBalance: 0,
        mode: 'split', // 'split' (选项A) | 'merge' (选项B)
        legacyName: '存款',
        legacyType: 'bank',
        validationError: '',
        saving: false
      });

      function getAccountTypeLabel(type) {
        return getAccountTypeDisplayLabel(type);
      }

      function getParentNameById(parentId) {
        if (!parentId) return '';
        const p = (props.accounts || []).find((a) => a && sameId(a.id, parentId));
        return p ? p.name : '';
      }

      function getPositiveChildAccounts(parentId) {
        if (!parentId) return [];
        return (props.accounts || [])
          .filter((a) => a && a.parentId && sameId(a.parentId, parentId) && Number(a.balance || 0) > 0)
          .sort((a, b) => {
            const aDep = String(a.name || '').trim() === '存款' ? 0 : 1;
            const bDep = String(b.name || '').trim() === '存款' ? 0 : 1;
            if (aDep !== bDep) return aDep - bDep;
            return Number(b.balance || 0) - Number(a.balance || 0);
          });
      }

      function pickPreferredSourceChildId(children) {
        if (!Array.isArray(children) || children.length === 0) return '';
        const deposit = children.find((c) => c && String(c.name || '').trim() === '存款');
        if (deposit) return String(deposit.id);
        const sorted = [...children].sort((a, b) => Number(b.balance || 0) - Number(a.balance || 0));
        return sorted[0] ? String(sorted[0].id) : '';
      }

      function getSelectedDeductChild(msg) {
        if (!msg || !msg.draftAccount || !msg.draftAccount.parentId) return null;
        const list = getPositiveChildAccounts(msg.draftAccount.parentId);
        return list.find((c) => sameId(c.id, msg.draftAccount.deductFromChildId)) || list[0] || null;
      }

      function onDraftParentChange(msg) {
        if (!msg || !msg.draftAccount) return;
        const posChildren = getPositiveChildAccounts(msg.draftAccount.parentId);
        if (posChildren.length > 0) {
          if (!msg.draftAccount.deductFromChildId || !posChildren.some((c) => sameId(c.id, msg.draftAccount.deductFromChildId))) {
            msg.draftAccount.deductFromChildId = pickPreferredSourceChildId(posChildren);
          }
          if (!msg.draftAccount.fundingSource) {
            msg.draftAccount.fundingSource = 'external';
          }
        } else {
          msg.draftAccount.fundingSource = 'external';
          msg.draftAccount.deductFromChildId = '';
        }
        msg.validationError = '';
      }

      function canCarveMigration(modal) {
        if (!modal) return false;
        const oldBal = Number(modal.oldBalance || 0);
        const newBal = Number(modal.newBalance || 0);
        return oldBal > 0 && newBal >= 0 && oldBal >= newBal;
      }

      function migrationCarveRemainder(modal) {
        if (!modal) return 0;
        return Math.max(0, +(Number(modal.oldBalance || 0) - Number(modal.newBalance || 0)).toFixed(2));
      }

      function detectAccountConflict(trimmedName, parentIdVal) {
        const DB = (typeof AssetDB !== 'undefined') ? AssetDB : global.AssetDB; // eslint-disable-line no-undef
        const list = Array.isArray(props.accounts) ? props.accounts : [];
        if (DB && typeof DB.detectAccountCreationConflict === 'function') {
          return DB.detectAccountCreationConflict({ name: trimmedName, parentId: parentIdVal, accounts: list });
        }
        const pid = parentIdVal ? String(parentIdVal) : '';
        if (!pid) {
          const targetAcc = list.find((a) => a && !a.parentId && String(a.name || '').trim() === trimmedName);
          if (!targetAcc) return null;
          const children = list.filter((a) => a && a.parentId && sameId(a.parentId, targetAcc.id));
          return children.length > 0 ? { kind: 'A1', targetAcc, children } : { kind: 'A2', targetAcc, children: [] };
        }
        const parentAcc = list.find((a) => a && sameId(a.id, pid)) || null;
        const targetSub = list.find((a) => a && a.parentId && sameId(a.parentId, pid) && String(a.name || '').trim() === trimmedName);
        return targetSub ? { kind: 'B', parentAcc, targetSub } : null;
      }

      function focusConfirmCardNameInput(msg) {
        nextTick(() => {
          try {
            if (typeof document !== 'undefined' && msg && msg.cardUid) {
              const el = document.querySelector(`[data-cb-acc-name="${msg.cardUid}"]`);
              if (el && typeof el.focus === 'function') el.focus();
            }
          } catch (_) {}
        });
      }

      async function finalizeCreateAccountCard(msg, migrationOpts = null) {
        const DB = (typeof AssetDB !== 'undefined') ? AssetDB : global.AssetDB; // eslint-disable-line no-undef
        if (!DB || typeof DB.addAccount !== 'function') {
          msg.validationError = '账户数据库尚未就绪，请稍后再试喵~';
          return;
        }
        const draft = msg.draftAccount;
        const finalType = draft.type;
        const finalName = String(draft.name || '').trim();
        const finalNotes = String(draft.notes || '').trim();
        const inferredVisual = inferAccountVisual(finalType, finalName);
        const finalIcon = draft.icon || inferredVisual.icon;
        const finalColor = draft.color || inferredVisual.color;
        const rawDraftBal = Number(draft.balance) || 0;
        const newChildBalance = finalType === 'credit'
          ? (draft.creditInitMode === 'zero'
            ? 0
            : (draft.creditBalanceMode === 'overpay' ? Math.abs(rawDraftBal) : (Math.abs(rawDraftBal) > 0 ? -Math.abs(rawDraftBal) : 0)))
          : rawDraftBal;
        const parentId = draft.parentId ? String(draft.parentId) : null;
        let finalDisplayedBalance = newChildBalance;
        let splitInfoText = '';
        let parentName = '';

        msg.saving = true;
        try {
          let createdIds = [];
          let mainCreatedId = '';

          if (parentId && migrationOpts) {
            const parentAcc = (props.accounts || []).find((a) => sameId(a.id, parentId));
            parentName = parentAcc ? parentAcc.name : '';
            const legacyVisual = inferAccountVisual(migrationOpts.legacyType || (parentAcc && parentAcc.type) || 'bank', migrationOpts.legacyName || '存款');
            const childPayload = {
              name: finalName,
              type: finalType,
              balance: newChildBalance,
              icon: finalIcon,
              color: finalColor,
              notes: finalNotes
            };
            const legacyPayload = {
              name: String(migrationOpts.legacyName || '').trim() || '存款',
              type: migrationOpts.legacyType || (parentAcc && parentAcc.type) || 'bank',
              icon: legacyVisual.icon,
              color: legacyVisual.color,
              notes: ''
            };

            let res;
            if (typeof DB.createFirstSubAccountWithOldBalance === 'function') {
              res = await DB.createFirstSubAccountWithOldBalance({
                parentId,
                newChildPayload: childPayload,
                mode: migrationOpts.mode,
                legacyChildPayload: legacyPayload
              });
            } else {
              const oldBal = +(Number(parentAcc ? parentAcc.balance : 0)).toFixed(2);
              await DB.updateAccount({ id: parentId, balance: 0 });
              if (migrationOpts.mode === 'carve') {
                const remBal = +(oldBal - newChildBalance).toFixed(2);
                const newAcc = await DB.addAccount({ ...childPayload, balance: newChildBalance, parentId });
                const legacyAcc = remBal > 0 ? await DB.addAccount({ ...legacyPayload, balance: remBal, parentId }) : null;
                res = { mode: 'carve', oldBalance: oldBal, newBalance: newChildBalance, remainderBalance: Math.max(0, remBal), totalBalance: oldBal, legacyAccount: legacyAcc, newAccount: newAcc };
              } else if (migrationOpts.mode === 'split') {
                const legacyAcc = await DB.addAccount({ ...legacyPayload, balance: oldBal, parentId });
                const newAcc = await DB.addAccount({ ...childPayload, balance: newChildBalance, parentId });
                res = { mode: 'split', oldBalance: oldBal, newBalance: newChildBalance, totalBalance: +(oldBal + newChildBalance).toFixed(2), legacyAccount: legacyAcc, newAccount: newAcc };
              } else {
                const mergedBal = +(oldBal + newChildBalance).toFixed(2);
                const mergedAcc = await DB.addAccount({ ...childPayload, balance: mergedBal, parentId });
                res = { mode: 'merge', oldBalance: oldBal, newBalance: newChildBalance, totalBalance: mergedBal, legacyAccount: null, newAccount: mergedAcc };
              }
            }

            if (res.legacyAccount && res.legacyAccount.id) createdIds.push(res.legacyAccount.id);
            if (res.newAccount && res.newAccount.id) {
              createdIds.push(res.newAccount.id);
              mainCreatedId = res.newAccount.id;
            }
            if (res.mode === 'carve') {
              finalDisplayedBalance = res.newBalance;
              splitInfoText = res.legacyAccount
                ? `已从原余额拆出，剩余 ¥${fmtMoney(res.remainderBalance)} 保留为「${legacyPayload.name}」，${parentName}总额保持 ¥${fmtMoney(res.oldBalance)}`
                : `原余额已全额划入「${finalName}」，${parentName}总额保持 ¥${fmtMoney(res.oldBalance)}`;
            } else if (res.mode === 'split') {
              finalDisplayedBalance = res.newBalance;
              splitInfoText = `原余额已保留为「${legacyPayload.name}」(¥${fmtMoney(res.oldBalance)})，${parentName}总额 ¥${fmtMoney(res.totalBalance)}`;
            } else {
              finalDisplayedBalance = res.totalBalance;
              splitInfoText = `已合并原余额 ¥${fmtMoney(res.oldBalance)}`;
            }
          } else if (parentId && draft.fundingSource === 'carve' && draft.deductFromChildId && getPositiveChildAccounts(parentId).length > 0) {
            const parentAcc = (props.accounts || []).find((a) => sameId(a.id, parentId));
            if (parentAcc) parentName = parentAcc.name;
            const childPayload = {
              name: finalName,
              type: finalType,
              balance: newChildBalance,
              icon: finalIcon,
              color: finalColor,
              notes: finalNotes
            };
            const res = await DB.createSubAccountFromExistingChild({
              parentId,
              sourceChildId: draft.deductFromChildId,
              newChildPayload: childPayload
            });
            if (res.newAccount && res.newAccount.id) {
              createdIds.push(res.newAccount.id);
              mainCreatedId = res.newAccount.id;
            }
            finalDisplayedBalance = res.deductedAmount;
            splitInfoText = `从「${res.sourceAccount.name}」划出 ¥${fmtMoney(res.deductedAmount)}，剩余 ¥${fmtMoney(res.sourceAccount.balance)}`;
          } else {
            if (parentId) {
              const parentAcc = (props.accounts || []).find((a) => sameId(a.id, parentId));
              if (parentAcc) parentName = parentAcc.name;
            }
            const isLoanType = finalType === 'receivable' || finalType === 'payable';
            const newAcc = await DB.addAccount({
              name: finalName,
              type: finalType,
              balance: newChildBalance,
              parentId,
              creditLimit: finalType === 'credit' ? (Number(draft.creditLimit) || 0) : 0,
              billingDay: finalType === 'credit' && draft.billingDay ? Math.min(31, Math.max(1, parseInt(draft.billingDay, 10) || 0)) : 0,
              repaymentDay: finalType === 'credit' && draft.repaymentDay ? Math.min(31, Math.max(1, parseInt(draft.repaymentDay, 10) || 0)) : 0,
              isOverpay: finalType === 'credit' && draft.creditBalanceMode === 'overpay' && newChildBalance > 0,
              icon: finalIcon,
              color: finalColor,
              notes: finalNotes,
              counterparty: isLoanType ? String(draft.counterparty || '').trim() : '',
              lendDate: isLoanType ? String(draft.lendDate || '').trim() : '',
              dueDate: (isLoanType && draft.dueDateMode === 'date') ? String(draft.dueDate || '').trim() : '',
              annualRate: isLoanType ? Math.max(0, Number(draft.annualRate) || 0) : 0
            });
            if (newAcc && newAcc.id) {
              createdIds.push(newAcc.id);
              mainCreatedId = newAcc.id;
            }
          }

          try {
            const order = JSON.parse(localStorage.getItem('cat_account_order') || '[]');
            if (Array.isArray(order)) {
              for (const cid of createdIds) {
                if (cid && !order.includes(cid)) order.push(cid);
              }
              localStorage.setItem('cat_account_order', JSON.stringify(order));
            }
          } catch (_) {}

          msg.resultAccount = {
            accountId: mainCreatedId,
            name: finalName,
            accountType: finalType,
            typeLabel: getAccountTypeDisplayLabel(finalType),
            icon: finalIcon,
            balance: finalDisplayedBalance,
            parentName,
            notes: finalNotes,
            splitInfoText
          };
          msg.status = 'confirmed';
          msg.validationError = '';
          msg.nameError = '';
          emit('saved', 1);
          scrollBottom();
        } catch (err) {
          msg.validationError = `创建账户失败了喵：${err && err.message ? err.message : err}`;
        } finally {
          msg.saving = false;
        }
      }

      function selectDraftAccountType(msg, typeVal) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        msg.draftAccount.type = typeVal;
        if (!msg.draftAccount.iconManuallySelected) {
          msg.draftAccount.icon = getDefaultIconForType(typeVal);
        }
        msg.validationError = '';
      }

      function selectDraftAccountIcon(msg, iconStr) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        msg.draftAccount.icon = iconStr;
        msg.draftAccount.iconManuallySelected = true;
      }

      function switchDraftCreditToOverpay(msg) {
        if (!msg || !msg.draftAccount) return;
        if (confirm('「溢缴（多还）」是指：实际还款超过了欠款（例如欠 200 却还了 210，多出的 10 元存进了信用卡里），后续刷卡消费会先扣除这笔多还的钱。\n\n请问你确定这张卡目前是「还多了有余钱」而不是「待还欠款」吗？')) {
          msg.draftAccount.creditBalanceMode = 'overpay';
        }
      }

      async function confirmAccountCard(msg) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        const draft = msg.draftAccount;
        const trimmedName = String(draft.name || '').trim();
        if (!trimmedName) {
          msg.nameError = '请输入账户名称后再确认创建';
          msg.validationError = '请输入账户名称后再确认创建';
          return;
        }
        if (!draft.type) {
          msg.validationError = '请选择账户类型后再确认创建';
          return;
        }
        if (['bank', 'cash', 'investment'].includes(draft.type) && Number(draft.balance || 0) < 0) {
          msg.validationError = '储蓄卡/活期零钱/投资理财账户余额不能为负数，如需记录欠款请改为信用卡/负债';
          return;
        }
        if ((draft.type === 'receivable' || draft.type === 'payable') && draft.dueDateMode === 'date' && draft.dueDate && draft.lendDate && draft.dueDate < draft.lendDate) {
          msg.validationError = '约定还款日不能早于借贷日期';
          return;
        }
        msg.nameError = '';
        msg.validationError = '';

        // 1. 重名冲突检测与分流引导（A1 已有子账户母账户 / A2 独立同名账户 / B 同母账户同名子账户）
        const conflict = detectAccountConflict(trimmedName, draft.parentId);
        if (conflict) {
          const addBal = +(Number(draft.balance || 0)).toFixed(2);
          duplicateConfirmModal.msgRef = msg;
          duplicateConfirmModal.kind = conflict.kind;
          duplicateConfirmModal.addBalance = addBal;
          duplicateConfirmModal.subValidationError = '';
          duplicateConfirmModal.saving = false;

          if (conflict.kind === 'A1') {
            duplicateConfirmModal.targetAccount = conflict.targetAcc;
            duplicateConfirmModal.parentAccount = conflict.targetAcc;
            duplicateConfirmModal.children = conflict.children;
            duplicateConfirmModal.newSubName = '存款';
            duplicateConfirmModal.selectedChildId = conflict.children[0] ? conflict.children[0].id : '';
            duplicateConfirmModal.fullDisplayName = conflict.targetAcc.name;
            duplicateConfirmModal.oldBalance = 0;
            duplicateConfirmModal.mergedBalance = addBal;
          } else if (conflict.kind === 'A2') {
            const oldBal = +(Number(conflict.targetAcc.balance || 0)).toFixed(2);
            duplicateConfirmModal.targetAccount = conflict.targetAcc;
            duplicateConfirmModal.parentAccount = null;
            duplicateConfirmModal.children = [];
            duplicateConfirmModal.fullDisplayName = conflict.targetAcc.name;
            duplicateConfirmModal.oldBalance = oldBal;
            duplicateConfirmModal.mergedBalance = +(oldBal + addBal).toFixed(2);
          } else {
            const pName = conflict.parentAcc ? conflict.parentAcc.name : '';
            const oldBal = +(Number(conflict.targetSub.balance || 0)).toFixed(2);
            duplicateConfirmModal.targetAccount = conflict.targetSub;
            duplicateConfirmModal.parentAccount = conflict.parentAcc;
            duplicateConfirmModal.children = [];
            duplicateConfirmModal.fullDisplayName = pName ? `${pName} - ${conflict.targetSub.name}` : conflict.targetSub.name;
            duplicateConfirmModal.oldBalance = oldBal;
            duplicateConfirmModal.mergedBalance = +(oldBal + addBal).toFixed(2);
          }
          duplicateConfirmModal.visible = true;
          return;
        }

        // 2. 从已有子账户划出时的资金来源校验
        if (draft.parentId && draft.fundingSource === 'carve' && getPositiveChildAccounts(draft.parentId).length > 0) {
          const newBal = +(Number(draft.balance || 0)).toFixed(2);
          if (newBal < 0) {
            msg.validationError = '从已有子账户划出时，初始余额不能为负数';
            return;
          }
          const srcChild = getSelectedDeductChild(msg);
          if (!srcChild) {
            msg.validationError = '请选择要划出余额的子账户';
            return;
          }
          if (+(Number(srcChild.balance || 0)).toFixed(2) < newBal) {
            msg.validationError = `「${srcChild.name}」当前余额 ¥${fmtMoney(srcChild.balance)} 不足 ¥${fmtMoney(newBal)}，请调小金额或改用新增外部资金`;
            return;
          }
        }

        // 3. 首次为仍有非零余额的独立母账户添加子账户时，弹出原余额处理确认弹窗
        if (draft.parentId) {
          const parentAcc = (props.accounts || []).find((a) => sameId(a.id, draft.parentId));
          const hasChildren = parentAcc && (props.accounts || []).some((a) => a && sameId(a.parentId, parentAcc.id));
          const oldBal = parentAcc ? +(Number(parentAcc.balance || 0)).toFixed(2) : 0;
          const newBal = +(Number(draft.balance || 0)).toFixed(2);
          if (parentAcc && !hasChildren && oldBal !== 0) {
            const canCarve = oldBal > 0 && newBal >= 0 && oldBal >= newBal;
            migrationConfirmModal.msgRef = msg;
            migrationConfirmModal.parentId = parentAcc.id;
            migrationConfirmModal.parentName = parentAcc.name;
            migrationConfirmModal.oldBalance = oldBal;
            migrationConfirmModal.newChildName = trimmedName;
            migrationConfirmModal.newBalance = newBal;
            migrationConfirmModal.mode = canCarve ? 'carve' : 'split';
            migrationConfirmModal.legacyName = '存款';
            migrationConfirmModal.legacyType = parentAcc.type || 'bank';
            migrationConfirmModal.validationError = '';
            migrationConfirmModal.saving = false;
            migrationConfirmModal.visible = true;
            return;
          }
        }

        await finalizeCreateAccountCard(msg, null);
      }

      async function mergeIntoTargetAccount(msg, targetAcc, addBal, fullDisplayName) {
        const DB = (typeof AssetDB !== 'undefined') ? AssetDB : global.AssetDB; // eslint-disable-line no-undef
        if (!DB || typeof DB.updateAccount !== 'function') {
          msg.validationError = '账户数据库尚未就绪，请稍后再试喵~';
          return;
        }
        const oldBal = +(Number(targetAcc.balance || 0)).toFixed(2);
        const mergedBal = +(oldBal + addBal).toFixed(2);
        await DB.updateAccount({ id: targetAcc.id, balance: mergedBal });

        const parentAcc = targetAcc.parentId ? (props.accounts || []).find((a) => sameId(a.id, targetAcc.parentId)) : null;
        msg.resultAccount = {
          accountId: targetAcc.id,
          name: targetAcc.name,
          accountType: targetAcc.type,
          typeLabel: getAccountTypeDisplayLabel(targetAcc.type),
          icon: targetAcc.icon || getDefaultIconForType(targetAcc.type),
          balance: mergedBal,
          parentName: parentAcc ? parentAcc.name : '',
          notes: targetAcc.notes || '',
          splitInfoText: `已合并入同名账户（本次 +¥${fmtMoney(addBal)}）`
        };
        msg.status = 'confirmed';
        msg.nameError = '';
        msg.validationError = '';
        duplicateConfirmModal.visible = false;
        duplicateConfirmModal.msgRef = null;
        duplicateConfirmModal.targetAccount = null;
        emit('saved', 1);
        messages.value.push({
          role: 'cat',
          type: 'text',
          badge: 'success',
          text: `已将 ¥${fmtMoney(addBal)} 合并入「${fullDisplayName}」，当前余额 ¥${fmtMoney(mergedBal)}`
        });
        scrollBottom();
      }

      async function resolveDuplicateMerge() {
        const msg = duplicateConfirmModal.msgRef;
        const target = duplicateConfirmModal.targetAccount;
        if (!msg || !target || duplicateConfirmModal.saving) return;
        duplicateConfirmModal.saving = true;
        try {
          await mergeIntoTargetAccount(msg, target, duplicateConfirmModal.addBalance, duplicateConfirmModal.fullDisplayName);
        } catch (err) {
          duplicateConfirmModal.subValidationError = `合并金额失败：${err && err.message ? err.message : err}`;
        } finally {
          duplicateConfirmModal.saving = false;
        }
      }

      async function resolveA1CreateSubAccount() {
        const msg = duplicateConfirmModal.msgRef;
        const parent = duplicateConfirmModal.parentAccount;
        if (!msg || !parent || duplicateConfirmModal.saving) return;
        const subName = String(duplicateConfirmModal.newSubName || '').trim();
        if (!subName) {
          duplicateConfirmModal.subValidationError = '请输入子账户名称';
          return;
        }
        // 若 parent 下已存在同名子账户，切换至 B 流程提示并入该子账户
        const existingSub = duplicateConfirmModal.children.find((c) => c && String(c.name || '').trim() === subName);
        if (existingSub) {
          const oldBal = +(Number(existingSub.balance || 0)).toFixed(2);
          const addBal = duplicateConfirmModal.addBalance;
          duplicateConfirmModal.kind = 'B';
          duplicateConfirmModal.targetAccount = existingSub;
          duplicateConfirmModal.fullDisplayName = `${parent.name} - ${existingSub.name}`;
          duplicateConfirmModal.oldBalance = oldBal;
          duplicateConfirmModal.mergedBalance = +(oldBal + addBal).toFixed(2);
          duplicateConfirmModal.subValidationError = `「${parent.name}」下已存在同名子账户「${existingSub.name}」，请确认是否直接并入或修改名称`;
          return;
        }
        duplicateConfirmModal.subValidationError = '';
        duplicateConfirmModal.saving = true;
        try {
          msg.draftAccount.parentId = String(parent.id);
          msg.draftAccount.name = subName;
          onDraftParentChange(msg);
          duplicateConfirmModal.visible = false;
          duplicateConfirmModal.msgRef = null;
          await finalizeCreateAccountCard(msg, null);
        } finally {
          duplicateConfirmModal.saving = false;
        }
      }

      async function resolveA1MergeExistingChild() {
        const msg = duplicateConfirmModal.msgRef;
        const parent = duplicateConfirmModal.parentAccount;
        const targetChild = duplicateConfirmModal.children.find((c) => c && sameId(c.id, duplicateConfirmModal.selectedChildId));
        if (!msg || !parent || !targetChild || duplicateConfirmModal.saving) return;
        duplicateConfirmModal.saving = true;
        try {
          await mergeIntoTargetAccount(msg, targetChild, duplicateConfirmModal.addBalance, `${parent.name} - ${targetChild.name}`);
        } catch (err) {
          duplicateConfirmModal.subValidationError = `合并失败：${err && err.message ? err.message : err}`;
        } finally {
          duplicateConfirmModal.saving = false;
        }
      }

      function resolveA2ConvertToSubAccount() {
        const msg = duplicateConfirmModal.msgRef;
        const target = duplicateConfirmModal.targetAccount;
        duplicateConfirmModal.visible = false;
        duplicateConfirmModal.msgRef = null;
        if (msg && target) {
          msg.draftAccount.parentId = String(target.id);
          msg.draftAccount.name = '';
          onDraftParentChange(msg);
          msg.nameError = `请输入归属于「${target.name}」的子账户名称（如：存款 / 理财）`;
          msg.validationError = '';
          focusConfirmCardNameInput(msg);
        }
      }

      function dismissDuplicateModalForRename() {
        const msg = duplicateConfirmModal.msgRef;
        const kind = duplicateConfirmModal.kind;
        duplicateConfirmModal.visible = false;
        duplicateConfirmModal.msgRef = null;
        duplicateConfirmModal.targetAccount = null;
        if (msg) {
          msg.nameError = kind === 'B' ? '请修改为不同子账户名称' : '请修改为不同名称';
          focusConfirmCardNameInput(msg);
        }
      }

      function cancelAccountCard(msg) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        msg.status = 'cancelled';
        msg.nameError = '';
        msg.validationError = '';
        catSay('已取消创建账户');
      }

      async function confirmRecurringCard(msg) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        const d = msg.draftRecurring || {};
        const name = String(d.name || '').trim();
        const amount = Number(d.amount);
        const day = Math.max(1, Math.min(31, parseInt(d.day, 10) || 15));
        if (!name) {
          msg.validationError = '请输入常付项目名称';
          return;
        }
        if (!Number.isFinite(amount) || amount <= 0) {
          msg.validationError = '请输入大于 0 的每月金额';
          return;
        }
        msg.validationError = '';
        msg.saving = true;
        try {
          let list = [];
          try {
            const raw = JSON.parse(localStorage.getItem('cat_recurring_bills') || '[]');
            if (Array.isArray(raw)) list = raw;
          } catch (_) {}
          const cycle = d.cycle === 'quarterly' || d.cycle === 'yearly' ? d.cycle : 'monthly';
          const month = Math.max(1, Math.min(12, parseInt(d.month, 10) || (new Date().getMonth() + 1)));
          const newItem = {
            id: 'rec_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            name,
            amount: Math.round(amount * 100) / 100,
            cycle,
            month,
            day,
            kind: d.kind === 'fixed' ? 'fixed' : 'soft',
            category: d.category || (d.kind === 'fixed' ? '住房物业' : '休闲娱乐'),
            accountId: d.accountId || '',
            note: '喵管家记录',
            status: 'active',
            lastLoggedPeriod: d.recordToTx ? getRecurringPeriodKey(cycle) : '',
            createdAt: Date.now()
          };
          list.unshift(newItem);
          localStorage.setItem('cat_recurring_bills', JSON.stringify(list));
          if (d.recordToTx) {
            await executeRecurringTransaction(newItem);
          }
          msg.resultRecurring = newItem;
          msg.status = 'confirmed';
          emit('saved');
          scrollBottom();
        } catch (err) {
          msg.validationError = '保存失败：' + ((err && err.message) || '未知错误');
        } finally {
          msg.saving = false;
        }
      }

      function cancelRecurringCard(msg) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        msg.status = 'cancelled';
        msg.validationError = '';
        catSay('已取消添加常付项目');
      }

      async function executeRecurringTransaction(item) {
        const db = global.AssetDB;
        if (!db || typeof db.recordTransaction !== 'function') {
          throw new Error('数据模块未就绪');
        }
        const leaves = leafAccounts.value || [];
        const matchedAcc = item.accountId && leaves.find(a => sameId(a.id, item.accountId));
        const accId = matchedAcc ? matchedAcc.id : (leaves[0] ? leaves[0].id : '');
        if (!accId) {
          throw new Error('请先添加一个可用账户');
        }
        await db.recordTransaction({
          type: 'expense',
          amount: Number(item.amount),
          category: item.category || '其他支出',
          accountId: accId,
          date: typeof db.formatDate === 'function' ? db.formatDate() : new Date().toISOString().slice(0, 10),
          notes: `[常付] ${item.name}`,
          syncAccountBalance: true
        });
        let list = [];
        try {
          const raw = JSON.parse(localStorage.getItem('cat_recurring_bills') || '[]');
          if (Array.isArray(raw)) list = raw;
        } catch (_) {}
        const target = list.find(b => b && b.id === item.id);
        if (target) {
          target.lastLoggedPeriod = getRecurringPeriodKey(target.cycle || 'monthly');
          localStorage.setItem('cat_recurring_bills', JSON.stringify(list));
        }
        emit('saved');
      }

      async function logRecurringFromButler(msg) {
        if (!msg || !msg.resultRecurring || msg.logging || msg.loggedThisPeriod) return;
        msg.logging = true;
        try {
          await executeRecurringTransaction(msg.resultRecurring);
          msg.loggedThisPeriod = true;
          catSay(`已记入流水：${msg.resultRecurring.name} -¥${fmtMoney(msg.resultRecurring.amount)}`);
        } catch (err) {
          catSay('入账失败：' + ((err && err.message) || '未知错误'));
        } finally {
          msg.logging = false;
        }
      }

      async function logQueryRecurringItem(msg, item) {
        if (!item || item.logging || item.loggedThisPeriod) return;
        item.logging = true;
        try {
          await executeRecurringTransaction(item);
          item.loggedThisPeriod = true;
          catSay(`已记入流水：${item.name} -¥${fmtMoney(item.amount)}`);
        } catch (err) {
          catSay('入账失败：' + ((err && err.message) || '未知错误'));
        } finally {
          item.logging = false;
        }
      }

      async function confirmPhysicalCard(msg) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        const d = msg.draftPhysical || {};
        const name = String(d.name || '').trim();
        const price = Number(d.price);
        if (!name) { msg.validationError = '请输入物品名称'; return; }
        if (!Number.isFinite(price) || price <= 0) { msg.validationError = '请输入大于 0 的购入价格'; return; }
        const db = global.AssetDB;
        if (!db || typeof db.addPhysicalAsset !== 'function') {
          msg.validationError = '物记数据模块未就绪';
          return;
        }
        msg.validationError = '';
        msg.saving = true;
        try {
          const pDate = d.purchaseDate || (typeof db.formatDate === 'function' ? db.formatDate() : formatLocalToday());
          const cleanPrice = Math.round(price * 100) / 100;
          await db.addPhysicalAsset({
            name,
            category: d.category || '其他物品',
            price: cleanPrice,
            purchaseDate: pDate,
            note: '喵管家记录'
          });
          if (d.recordAsTx) {
            const leaves = leafAccounts.value || [];
            const accId = d.accountId && leaves.some(a => sameId(a.id, d.accountId))
              ? d.accountId
              : (leaves[0] ? leaves[0].id : '');
            if (accId && typeof db.recordTransaction === 'function') {
              const catMap = {
                '电子设备': '电子设备',
                '交通工具': '交通出行',
                '家居生活': '日用百货',
                '穿戴饰品': '服装服饰',
                '兴趣爱好': '休闲娱乐'
              };
              await db.recordTransaction({
                type: 'expense',
                amount: cleanPrice,
                category: catMap[d.category] || '其他支出',
                accountId: accId,
                date: pDate,
                notes: `[物记] ${name}`,
                syncAccountBalance: true
              });
            }
          }
          msg.resultPhysical = { ...d, name, price: cleanPrice, purchaseDate: pDate };
          msg.status = 'confirmed';
          emit('saved');
          scrollBottom();
        } catch (err) {
          msg.validationError = '保存失败：' + ((err && err.message) || '未知错误');
        } finally {
          msg.saving = false;
        }
      }

      function cancelPhysicalCard(msg) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        msg.status = 'cancelled';
        msg.validationError = '';
        catSay('已取消记录物记');
      }

      async function confirmTransferCard(msg) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        const d = msg.draftTransfer || {};
        const amount = Number(d.amount);
        if (!d.fromAccountId || !d.toAccountId) {
          msg.validationError = '请选择转出账户和转入账户';
          return;
        }
        if (String(d.fromAccountId) === String(d.toAccountId)) {
          msg.validationError = '转出与转入账户不能相同';
          return;
        }
        if (!Number.isFinite(amount) || amount <= 0) {
          msg.validationError = '请输入大于 0 的转账金额';
          return;
        }
        const db = global.AssetDB;
        if (!db || typeof db.recordTransaction !== 'function') {
          msg.validationError = '数据模块未就绪';
          return;
        }
        msg.validationError = '';
        msg.saving = true;
        try {
          await db.recordTransaction({
            type: 'transfer',
            amount: Math.round(amount * 100) / 100,
            category: '内部转账',
            accountId: d.fromAccountId,
            toAccountId: d.toAccountId,
            date: d.date || (typeof db.formatDate === 'function' ? db.formatDate() : new Date().toISOString().slice(0, 10)),
            notes: (d.notes || '').trim() || '[喵管家] 内部转账',
            book: (d.book || '').trim(),
            receiptImage: d.receiptImage || null,
            syncAccountBalance: true
          });
          msg.status = 'confirmed';
          emit('saved');
          scrollBottom();
        } catch (err) {
          msg.validationError = '转账失败：' + ((err && err.message) || '未知错误');
        } finally {
          msg.saving = false;
        }
      }

      function cancelTransferCard(msg) {
        if (!msg || msg.status !== 'pending' || msg.saving) return;
        msg.status = 'cancelled';
        msg.validationError = '';
        catSay('已取消内部转账');
      }

      async function settleReimbursementFromButler(msg, item) {
        if (!item || item.settling || item.settled) return;
        const db = global.AssetDB;
        if (!db || typeof db.settleReimbursement !== 'function') {
          catSay('核销接口未就绪');
          return;
        }
        item.settling = true;
        try {
          await db.settleReimbursement(item.id, item.accountId || null);
          item.settled = true;
          emit('saved');
          catSay(`已核销待报销款 ¥${fmtMoney(item.amount)}，对应账户余额已恢复`);
        } catch (err) {
          catSay('核销失败：' + ((err && err.message) || '未知错误'));
        } finally {
          item.settling = false;
        }
      }

      function triggerButlerAction(type, extra = {}) {
        if (type === 'open_guide' || type === 'open_settings' || type === 'open_tab') {
          open.value = false;
        }
        emit('action', { type, ...extra });
      }

      function runQuickExample(cmd) {
        if (!cmd) return;
        send(cmd);
      }

      function selectMoyuTagInButler(msg, tag) {
        if (!msg || msg.status !== 'running') return;
        msg.selectedTag = tag;
        try {
          const raw = localStorage.getItem('cat_moyu_active');
          if (raw) {
            const active = JSON.parse(raw);
            active.tag = tag;
            localStorage.setItem('cat_moyu_active', JSON.stringify(active));
            emit('saved');
          }
        } catch (_) {}
      }

      function applyCustomMoyuTagInControl(msg, persist) {
        if (!msg || msg.status !== 'running') return;
        const tag = String(msg.customTagInput || '').trim();
        if (!tag) return;
        if (!Array.isArray(msg.tags)) msg.tags = [];
        if (!msg.tags.includes(tag)) msg.tags.push(tag);
        if (persist) {
          try {
            const raw = JSON.parse(localStorage.getItem('cat_moyu_custom_tags') || '[]');
            const list = Array.isArray(raw) ? raw.filter(t => typeof t === 'string' && t.trim()) : [];
            if (!list.includes(tag)) {
              if (list.length < 8) {
                list.push(tag);
                localStorage.setItem('cat_moyu_custom_tags', JSON.stringify(list));
              }
              msg.customCount = list.length;
            }
          } catch (_) {}
        }
        msg.customTagInput = '';
        msg.showCustomInput = false;
        selectMoyuTagInButler(msg, tag);
      }

      function formatMoyuDurLabel(rec) {
        if (!rec) return '';
        const sec = Number(rec.seconds || 0);
        if (sec > 0) {
          if (sec < 60) return `${sec} 秒`;
          const m = Math.floor(sec / 60);
          const s = sec % 60;
          return s > 0 ? `${m} 分 ${s} 秒` : `${m} 分钟`;
        }
        return `${Math.round(Number(rec.minutes || 0))} 分钟`;
      }

      function pushSettledMoyuResult(fallbackTag = '') {
        let latest = null;
        try {
          const parsed = JSON.parse(localStorage.getItem('cat_moyu_records') || '[]');
          if (Array.isArray(parsed) && parsed.length > 0) latest = parsed[0];
        } catch (_) {}
        if (latest) {
          const dur = formatMoyuDurLabel(latest);
          const amt = Number(latest.amount || 0);
          messages.value.push({
            role: 'cat',
            type: 'query_result_card',
            isQuery: true,
            queryType: 'moyu',
            title: `本次摸鱼已结算 · ${latest.tag || fallbackTag || '摸鱼'}`,
            badge: dur,
            mainValue: `+¥${amt.toFixed(2)}`,
            subLabel: `本次摸鱼时长 ${dur} · 按时薪 ¥${Number(latest.hourlyWage || props.hourlyWage || 0).toFixed(2)} 结算`,
            items: []
          });
          scrollBottom();
        } else {
          catSay('已为你结算本次带薪摸鱼，回本金额已入账！');
        }
      }

      function stopMoyuFromButler(msg) {
        if (!msg || msg.status !== 'running') return;
        let hasActive = false;
        try { hasActive = Boolean(localStorage.getItem('cat_moyu_active')); } catch (_) {}
        if (!hasActive) {
          msg.status = 'stopped';
          catSay('当前摸鱼计时已结算或未开启。');
          return;
        }
        emit('action', { type: 'stop_moyu' });
        msg.status = 'stopped';
        nextTick(() => pushSettledMoyuResult(msg.selectedTag));
      }

      const sharePreview = reactive({
        visible: false,
        msgRef: null,
        hideAmount: true,
        dataUrl: '',
        canNativeShare: typeof navigator !== 'undefined' && typeof navigator.share === 'function'
      });

      let cachedShareLogoImg = null;
      if (typeof Image !== 'undefined') {
        cachedShareLogoImg = new Image();
        cachedShareLogoImg.onload = () => {
          if (sharePreview.visible) redrawShareCard();
        };
        cachedShareLogoImg.src = AVATAR;
      }

      function renderQueryShareCanvas(msg, hideAmt) {
        if (typeof document === 'undefined' || !msg) return '';
        const canvas = document.createElement('canvas');
        const W = 750;
        const items = Array.isArray(msg.items) ? msg.items.slice(0, 3) : [];
        const H = items.length > 0 ? 840 : 620;
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return '';

        const rRect = (x, y, w, h, r) => {
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + w, y, x + w, y + h, r);
          ctx.arcTo(x + w, y + h, x, y + h, r);
          ctx.arcTo(x, y + h, x, y, r);
          ctx.arcTo(x, y, x + w, y, r);
          ctx.closePath();
        };

        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#fff1f2');
        grad.addColorStop(1, '#fff7ed');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        const pad = 38;
        const cw = W - pad * 2;
        const ch = H - pad * 2;
        ctx.save();
        ctx.shadowColor = 'rgba(31,27,24,0.10)';
        ctx.shadowBlur = 30;
        ctx.shadowOffsetY = 10;
        rRect(pad, pad, cw, ch, 30);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();

        // 顶部品牌主图标
        ctx.save();
        rRect(pad + 30, pad + 30, 52, 52, 14);
        ctx.clip();
        if (cachedShareLogoImg && cachedShareLogoImg.complete && cachedShareLogoImg.naturalWidth > 0) {
          ctx.drawImage(cachedShareLogoImg, pad + 30, pad + 30, 52, 52);
        } else {
          ctx.fillStyle = '#eff6ff';
          ctx.fillRect(pad + 30, pad + 30, 52, 52);
        }
        ctx.restore();
        ctx.textBaseline = 'middle';

        ctx.textAlign = 'left';
        ctx.fillStyle = '#1f1b18';
        ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText('喵的粮仓', pad + 96, pad + 46);
        ctx.fillStyle = '#8b7e75';
        ctx.font = '18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText('喵管家 · 账单战报', pad + 96, pad + 74);

        if (msg.badge) {
          ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          const bw = ctx.measureText(msg.badge).width + 28;
          rRect(pad + cw - 30 - bw, pad + 38, bw, 36, 18);
          ctx.fillStyle = '#fff1f2';
          ctx.fill();
          ctx.fillStyle = '#e11d48';
          ctx.textAlign = 'center';
          ctx.fillText(msg.badge, pad + cw - 30 - bw / 2, pad + 57);
        }

        ctx.strokeStyle = '#f2ece6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pad + 30, pad + 104);
        ctx.lineTo(pad + cw - 30, pad + 104);
        ctx.stroke();

        // 标题与主数值
        ctx.textAlign = 'left';
        ctx.fillStyle = '#7a6f68';
        ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(String(msg.title || '账单统计').slice(0, 26), pad + 30, pad + 152);

        const rawMain = String(msg.mainValue || '¥0.00');
        const displayMain = hideAmt ? rawMain.replace(/[0-9.,]+/g, '•••') : rawMain;
        ctx.fillStyle = '#1f1b18';
        ctx.font = '900 66px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(displayMain, pad + 30, pad + 228);

        const rawSub = String(msg.subLabel || '');
        const displaySub = hideAmt ? rawSub.replace(/¥[0-9.,]+/g, '¥•••') : rawSub;
        ctx.fillStyle = '#7a6f68';
        ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(displaySub.slice(0, 36), pad + 30, pad + 284);

        // 工时换算条
        const numMatch = rawMain.match(/[\d,.]+/);
        const numVal = numMatch ? parseFloat(numMatch[0].replace(/,/g, '')) : 0;
        const wh = (rawMain.includes('¥') && numVal > 0 && props.hourlyWage > 0) ? workHoursHint(numVal) : '';
        let curY = pad + 322;
        if (wh) {
          const whText = `相当于 ${wh}`;
          ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          const ww = ctx.measureText(whText).width + 30;
          rRect(pad + 30, curY, ww, 44, 14);
          ctx.fillStyle = '#fff7ed';
          ctx.fill();
          ctx.fillStyle = '#b45309';
          ctx.textAlign = 'center';
          ctx.fillText(whText, pad + 30 + ww / 2, curY + 23);
          curY += 66;
        }

        // 脱敏明细
        if (items.length > 0) {
          ctx.textAlign = 'left';
          ctx.fillStyle = '#8b7e75';
          ctx.font = 'bold 19px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText('精选记录（已隐藏账户隐私）', pad + 30, curY + 14);
          let iy = curY + 38;
          for (const it of items) {
            rRect(pad + 30, iy, cw - 60, 56, 12);
            ctx.fillStyle = '#faf7f5';
            ctx.fill();
            ctx.textAlign = 'left';
            ctx.fillStyle = '#4a413b';
            ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            const leftTxt = `${it.scheduleText || (it.date ? String(it.date).slice(5) : '')} ${it.name || it.category || ''}${it.notes ? ' · ' + it.notes : ''}`.trim();
            ctx.fillText(leftTxt.slice(0, 22), pad + 48, iy + 29);
            ctx.textAlign = 'right';
            ctx.fillStyle = it.type === 'income' ? '#059669' : '#e11d48';
            ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            const amtTxt = hideAmt ? '¥•••' : `${it.type === 'income' ? '+' : '-'}¥${Number(it.amount || 0).toFixed(2)}`;
            ctx.fillText(amtTxt, pad + cw - 48, iy + 29);
            iy += 66;
          }
        }

        ctx.textAlign = 'left';
        ctx.fillStyle = '#a3978e';
        ctx.font = '18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText('纯本地记账 · 不上传云端', pad + 30, pad + ch - 32);
        ctx.textAlign = 'right';
        ctx.fillText('生成于 喵的粮仓', pad + cw - 30, pad + ch - 32);

        return canvas.toDataURL('image/png');
      }

      function saveMoyuLogRecord(tag, minutes, wage) {
        const mins = Math.max(1, Math.min(1440, Math.round(Number(minutes) || 15)));
        const seconds = mins * 60;
        const amount = +((seconds / 3600) * wage).toFixed(2);
        const now = new Date();
        const newRec = {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
          time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
          tag: tag || '闲聊摸鱼',
          seconds,
          minutes: mins,
          hourlyWage: +wage.toFixed(2),
          amount
        };
        let list = [];
        try {
          const parsed = JSON.parse(localStorage.getItem('cat_moyu_records') || '[]');
          if (Array.isArray(parsed)) list = parsed;
        } catch (_) {}
        list.unshift(newRec);
        if (list.length > 500) list = list.slice(0, 500);
        localStorage.setItem('cat_moyu_records', JSON.stringify(list));
        emit('saved');
        messages.value.push({
          role: 'cat',
          type: 'query_result_card',
          isQuery: true,
          queryType: 'moyu',
          title: `摸鱼回血记录 · ${newRec.tag}`,
          badge: `${mins} 分钟`,
          mainValue: `+¥${amount.toFixed(2)}`,
          subLabel: `按时薪 ¥${wage.toFixed(2)} 结算（仅供娱乐统计，不影响真实余额）`,
          items: []
        });
        scrollBottom();
        return amount;
      }

      function confirmMoyuQuickCard(msg) {
        if (!msg || msg.status !== 'pending') return;
        const wage = Number(msg.hourlyWage || props.hourlyWage || 0);
        const mins = Math.max(1, Math.min(1440, Math.round(Number(msg.minutes) || 15)));
        if (msg.saveAsCustom && msg.candidateTag) {
          const DEFAULT_MOYU = ['蹲坑放空', '续命发呆', '刷刷手机', '闲聊摸鱼', '零食补给', '活动活动'];
          try {
            const raw = JSON.parse(localStorage.getItem('cat_moyu_custom_tags') || '[]');
            const list = Array.isArray(raw) ? raw.filter(t => typeof t === 'string' && t.trim() && !DEFAULT_MOYU.includes(t.trim())) : [];
            if (!list.includes(msg.candidateTag) && list.length < 8) {
              list.push(msg.candidateTag);
              localStorage.setItem('cat_moyu_custom_tags', JSON.stringify(list));
            }
          } catch (_) {}
        }
        const amount = saveMoyuLogRecord(msg.selectedTag, mins, wage);
        msg.minutes = mins;
        msg.earnedAmount = amount;
        msg.status = 'confirmed';
      }

      function maskMoneyStr(val) {
        if (!effectiveHideAmount.value) return val;
        return String(val ?? '').replace(/¥\s*[\d,]+(?:\.\d+)?/g, '¥••••');
      }

      function ignoreMissingTransferTarget(msg) {
        if (!msg) return;
        msg.type = 'transfer_confirm_card';
        msg.status = 'pending';
        msg.saving = false;
        msg.validationError = '';
      }

      function createMissingTransferTarget(msg) {
        if (!msg) return;
        const name = msg.missingTargetName || '';
        open.value = false;
        emit('action', {
          type: 'open_new_account',
          name,
          accountType: /花呗|白条|信用卡|信用|月付/.test(name) ? 'credit' : 'bank'
        });
      }

      function openQueryDetail(msg) {
        if (!msg) return;
        emit('action', {
          type: 'open_query_detail',
          queryType: msg.queryType || 'summary',
          querySubType: msg.querySubType || '',
          filterType: msg.filterType || '',
          filterTag: msg.filterTag || '',
          filterKeyword: msg.filterKeyword || '',
          filterDateStart: msg.filterDateStart || '',
          filterDateEnd: msg.filterDateEnd || '',
          filterDateLabel: msg.filterDateLabel || '',
          filterMonth: msg.filterMonth || '',
          isPeriodSummary: !!msg.isPeriodSummary,
          filterAccountGroup: msg.filterAccountGroup || '',
          tempRevealAmount: !!tempRevealAmount.value,
          lendAccountCount: msg.lendAccountCount || 0,
          reimburseCount: msg.reimburseCount || 0,
          personFilter: msg.personFilter || ''
        });
        open.value = false;
      }

      function compressButlerReceiptFile(file) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('读取图片失败'));
          reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('图片格式不支持'));
            img.onload = () => {
              const maxSide = 1080;
              let w = img.width || 1;
              let h = img.height || 1;
              if (w > maxSide || h > maxSide) {
                const ratio = Math.min(maxSide / w, maxSide / h);
                w = Math.max(1, Math.round(w * ratio));
                h = Math.max(1, Math.round(h * ratio));
              }
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, w, h);
              resolve(canvas.toDataURL('image/jpeg', 0.72));
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(file);
        });
      }

      async function onButlerReceiptSelected(event, targetObj) {
        const inputEl = event && event.target;
        const file = inputEl && inputEl.files && inputEl.files[0];
        if (!file || !targetObj) return;
        try {
          targetObj.receiptImage = await compressButlerReceiptFile(file);
        } catch (err) {
          catSay('凭证图片读取失败，请换一张图片试试喵~');
        } finally {
          if (inputEl) inputEl.value = '';
        }
      }

      function clearButlerReceipt(targetObj) {
        if (targetObj) targetObj.receiptImage = '';
      }

      function openShareCardPreview(msg) {
        sharePreview.msgRef = msg;
        sharePreview.hideAmount = true; // 分享图发给他人，默认脱敏，用户可手动取消勾选
        sharePreview.dataUrl = renderQueryShareCanvas(msg, sharePreview.hideAmount);
        sharePreview.visible = true;
      }

      function redrawShareCard() {
        if (sharePreview.msgRef) {
          sharePreview.dataUrl = renderQueryShareCanvas(sharePreview.msgRef, sharePreview.hideAmount);
        }
      }

      function closeShareCard() {
        sharePreview.visible = false;
        sharePreview.msgRef = null;
      }

      function downloadShareCard() {
        if (!sharePreview.dataUrl) return;
        const a = document.createElement('a');
        a.href = sharePreview.dataUrl;
        a.download = `miaowu-share-${Date.now()}.png`;
        a.click();
      }

      async function shareCardToSystem() {
        if (!sharePreview.dataUrl) return;
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            const resp = await fetch(sharePreview.dataUrl);
            const blob = await resp.blob();
            const file = new File([blob], 'miaowu-bill.png', { type: 'image/png' });
            if (!navigator.canShare || navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file], title: '喵的粮仓 · 账单战报' });
              return;
            }
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
        downloadShareCard();
        catSay('图片已保存，打开微信选择相册即可发给好友');
      }

      async function resolveMigrationConfirm() {
        const msg = migrationConfirmModal.msgRef;
        if (!msg || migrationConfirmModal.saving) return;
        const needLegacyName = migrationConfirmModal.mode === 'split'
          || (migrationConfirmModal.mode === 'carve' && migrationCarveRemainder(migrationConfirmModal) > 0);
        if (needLegacyName) {
          const legacyTrimmed = String(migrationConfirmModal.legacyName || '').trim();
          if (!legacyTrimmed) {
            migrationConfirmModal.validationError = migrationConfirmModal.mode === 'carve' ? '请输入剩余余额子账户名称' : '请输入原余额子账户名称';
            return;
          }
          if (legacyTrimmed === String(msg.draftAccount.name || '').trim()) {
            migrationConfirmModal.validationError = '保留/剩余子账户名称不能与新建子账户同名，请修改';
            return;
          }
        }
        migrationConfirmModal.validationError = '';
        migrationConfirmModal.saving = true;
        try {
          await finalizeCreateAccountCard(msg, {
            mode: migrationConfirmModal.mode,
            legacyName: String(migrationConfirmModal.legacyName || '').trim() || '存款',
            legacyType: migrationConfirmModal.legacyType || 'bank'
          });
          migrationConfirmModal.visible = false;
          migrationConfirmModal.msgRef = null;
        } finally {
          migrationConfirmModal.saving = false;
        }
      }

      function dismissMigrationModal() {
        migrationConfirmModal.visible = false;
        migrationConfirmModal.msgRef = null;
        migrationConfirmModal.validationError = '';
      }

      // ---------- 消息与解析 ----------
      function scrollBottom() {
        nextTick(() => { if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight; });
      }
      function catSay(text) { messages.value.push({ role: 'cat', type: 'text', text }); scrollBottom(); }

      function openHelpMenu() {
        messages.value.push({
          role: 'cat',
          type: 'help_menu_card',
          modules: CAT_HELP_MODULES
        });
        scrollBottom();
      }

      function openHelpDetail(moduleId) {
        const mod = CAT_HELP_MODULES.find((m) => m.id === Number(moduleId));
        if (!mod) {
          catSay('没找到这个编号的功能模块哦~ 请回复 1~10 的数字，或发送「帮助」「菜单」查看全部能力');
          return;
        }
        messages.value.push({
          role: 'cat',
          type: 'help_detail_card',
          module: mod
        });
        scrollBottom();
      }

      function trySamplePrompt(promptText) {
        if (!promptText) return;
        send(promptText);
      }

      function dismissGuessCard(msg) {
        if (!msg || msg.dismissed) return;
        msg.dismissed = true;
        catSay('好哒，看来这次没猜中你的心思~ 当前管家全部内置能力都是本地解析的；如果你需要新功能，欢迎前往「设置 → 隐私 → 问题反馈」告诉我哦');
      }

      function send(presetText) {
        const isPreset = typeof presetText === 'string';
        const text = (isPreset ? presetText : input.value).trim();
        if (!text) return;
        if (!isPreset && inputEl.value && typeof inputEl.value.blur === 'function') {
          inputEl.value.blur();
        }
        const lastCatMsg = [...messages.value].reverse().find((m) => m.role === 'cat');
        const inHelpContext = !!(lastCatMsg && (lastCatMsg.type === 'help_menu_card' || lastCatMsg.type === 'help_detail_card' || lastCatMsg.type === 'guess_card'));
        messages.value.push({ role: 'user', type: 'text', text });
        if (!isPreset) input.value = '';

        const helpIntent = parseHelpOrFallbackIntent(text, inHelpContext);
        if (helpIntent) {
          if (helpIntent.mode === 'menu') {
            openHelpMenu();
          } else if (helpIntent.mode === 'detail') {
            openHelpDetail(helpIntent.moduleId);
          }
          return;
        }

        try {
        // 1. 优先检测是否为“自然语言创建账户”指令（严禁直接写入 DB，统一推入可编辑待确认卡片）
        const accIntent = parseCreateAccountIntent(text, props.accounts || []);
        if (accIntent && accIntent.isCreateAccount) {
          const initParentId = accIntent.parentId ? String(accIntent.parentId) : '';
          const posChildren = initParentId ? getPositiveChildAccounts(initParentId) : [];
          messages.value.push({
            role: 'cat',
            type: 'account_confirm_card',
            cardUid: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            status: 'pending',
            saving: false,
            nameError: '',
            validationError: '',
            draftAccount: {
              name: accIntent.name || '',
              type: accIntent.type || '',
              icon: accIntent.icon || getDefaultIconForType(accIntent.type || 'bank'),
              color: accIntent.color || '#2563eb',
              iconManuallySelected: false,
              parentId: initParentId,
              balance: accIntent.type === 'credit' ? Math.abs(Number.isFinite(Number(accIntent.balance)) ? Number(accIntent.balance) : 0) : (Number.isFinite(Number(accIntent.balance)) ? Number(accIntent.balance) : 0),
              creditLimit: '',
              billingDay: '',
              repaymentDay: '',
              creditBalanceMode: 'debt',
              creditInitMode: (accIntent.type === 'credit' && Number(accIntent.balance || 0) === 0) ? 'zero' : 'custom',
              fundingSource: 'external',
              deductFromChildId: pickPreferredSourceChildId(posChildren),
              notes: accIntent.notes || '',
              counterparty: '',
              lendDate: formatLocalToday(),
              dueDate: '',
              dueDateMode: 'pending',
              annualRate: ''
            },
            resultAccount: null
          });
          scrollBottom();
          return;
        }

        // 1.1 检测是否为“快捷功能跳转/皮肤/密码/指南”指令
        const shortcut = parseActionShortcutIntent(text);
        if (shortcut && shortcut.isShortcut) {
          if (shortcut.actionType === 'set_cycle_start_day') {
            emit('action', { type: 'set_cycle_start_day', day: shortcut.day });
            catSay(`已将月度账期起始日设为每月 ${shortcut.day} 号，总览、统计与查账均已按新账期生效~`);
            scrollBottom();
            return;
          } else if (shortcut.actionType === 'theme' && shortcut.targetTheme) {
            emit('action', { type: 'set_theme', theme: shortcut.targetTheme });
          } else if (shortcut.actionType === 'minimal_mode') {
            emit('action', { type: 'set_minimal_mode', minimal: shortcut.minimal });
          } else if (shortcut.actionType === 'haptics') {
            emit('action', { type: 'set_haptics', enabled: shortcut.enabled });
          } else if (shortcut.actionType === 'hide_amount') {
            emit('action', { type: 'set_hide_amount', hide: shortcut.hide });
          } else if (shortcut.actionType === 'budget') {
            if (shortcut.subMode === 'visibility') {
              emit('action', { type: 'set_budget_visibility', show: shortcut.showBudget });
            } else if (shortcut.subMode === 'set_total') {
              emit('action', { type: 'set_budget_total', amount: shortcut.budgetAmount });
            }
          } else if (shortcut.actionType === 'due_reminder') {
            if (shortcut.subMode === 'lead_days') {
              emit('action', { type: 'set_reminder_lead_days', days: shortcut.leadDays });
            } else if (shortcut.subMode === 'display_mode') {
              emit('action', { type: 'set_due_reminder_mode', mode: shortcut.displayMode });
            }
          }
          messages.value.push({
            role: 'cat',
            type: 'action_card',
            actionType: shortcut.actionType,
            targetTheme: shortcut.targetTheme || '',
            subMode: shortcut.subMode || '',
            budgetAmount: shortcut.budgetAmount,
            showBudget: shortcut.showBudget,
            leadDays: shortcut.leadDays,
            displayMode: shortcut.displayMode || '',
            minimal: !!shortcut.minimal,
            enabled: shortcut.enabled,
            hide: shortcut.hide,
            targetTab: shortcut.targetTab || '',
            subView: shortcut.subView || ''
          });
          scrollBottom();
          return;
        }

        // 1.15 检测是否为“摸鱼回本”指令或查询
        const moyuIntent = parseMoyuIntent(text, props.hourlyWage || 0, new Date());
        if (moyuIntent && moyuIntent.isMoyu) {
          if (moyuIntent.mode === 'start') {
            const wage = Number(props.hourlyWage || 0);
            if (!wage || wage <= 0) {
              messages.value.push({ role: 'cat', type: 'action_card', actionType: 'work_hours_tip' });
              scrollBottom();
              return;
            }
            const MOYU_TAGS = ['蹲坑放空', '续命发呆', '刷刷手机', '闲聊摸鱼', '零食补给', '活动活动'];
            let customTags = [];
            try {
              const rawCustom = JSON.parse(localStorage.getItem('cat_moyu_custom_tags') || '[]');
              if (Array.isArray(rawCustom)) customTags = rawCustom.filter(t => typeof t === 'string' && t.trim() && !MOYU_TAGS.includes(t.trim()));
            } catch (_) {}
            const allTags = [...MOYU_TAGS, ...customTags];
            const matchedTag = allTags.find(t => text.includes(t)) || '闲聊摸鱼';
            emit('action', { type: 'start_moyu', tag: matchedTag });
            messages.value.push({
              role: 'cat',
              type: 'moyu_control_card',
              tags: allTags,
              selectedTag: matchedTag,
              status: 'running',
              showCustomInput: false,
              customTagInput: '',
              customCount: customTags.length
            });
            scrollBottom();
            return;
          }
          if (moyuIntent.mode === 'stop') {
            let hasActive = false;
            try { hasActive = Boolean(localStorage.getItem('cat_moyu_active')); } catch (_) {}
            if (!hasActive) {
              catSay('当前没有正在进行的摸鱼计时哦~ 可以说「开始摸鱼」或「摸鱼15分钟」。');
            } else {
              emit('action', { type: 'stop_moyu' });
              nextTick(() => pushSettledMoyuResult());
            }
            return;
          }
          if (moyuIntent.mode === 'log') {
            const wage = Number(props.hourlyWage || 0);
            if (!wage || wage <= 0) {
              messages.value.push({
                role: 'cat',
                type: 'action_card',
                actionType: 'work_hours_tip'
              });
              scrollBottom();
              return;
            }
            if (!moyuIntent.hasExplicitTag) {
              const DEFAULT_MOYU = ['蹲坑放空', '续命发呆', '刷刷手机', '闲聊摸鱼', '零食补给', '活动活动'];
              let customTags = [];
              try {
                const rawCustom = JSON.parse(localStorage.getItem('cat_moyu_custom_tags') || '[]');
                if (Array.isArray(rawCustom)) customTags = rawCustom.filter(t => typeof t === 'string' && t.trim() && !DEFAULT_MOYU.includes(t.trim()));
              } catch (_) {}
              const cand = moyuIntent.candidateTag || '';
              const baseTags = cand && !DEFAULT_MOYU.includes(cand) && !customTags.includes(cand)
                ? [cand, ...DEFAULT_MOYU, ...customTags]
                : [...DEFAULT_MOYU, ...customTags];
              messages.value.push({
                role: 'cat',
                type: 'moyu_confirm_card',
                status: 'pending',
                tags: baseTags,
                selectedTag: cand || DEFAULT_MOYU[0],
                candidateTag: cand,
                saveAsCustom: false,
                customCount: customTags.length,
                minutes: moyuIntent.minutes,
                hourlyWage: +wage.toFixed(2),
                earnedAmount: 0
              });
              scrollBottom();
              return;
            }
            saveMoyuLogRecord(moyuIntent.tag || '闲聊摸鱼', moyuIntent.minutes, wage);
            return;
          }
          if (moyuIntent.mode === 'query' && moyuIntent.queryResult) {
            messages.value.push({
              role: 'cat',
              type: 'query_result_card',
              ...moyuIntent.queryResult
            });
            scrollBottom();
            return;
          }
        }

        // 1.2 检测是否为“一句话记常付”指令
        const defaultIdForRec = activeAccountId.value === undefined ? null : activeAccountId.value;
        const recIntent = parseCreateRecurringIntent(text, props.accounts || [], defaultIdForRec, new Date());
        if (recIntent && recIntent.isCreateRecurring) {
          messages.value.push({
            role: 'cat',
            type: 'recurring_confirm_card',
            status: 'pending',
            saving: false,
            validationError: '',
            draftRecurring: {
              name: recIntent.name,
              amount: recIntent.amount > 0 ? recIntent.amount : '',
              cycle: recIntent.cycle || 'monthly',
              month: recIntent.month || (new Date().getMonth() + 1),
              day: recIntent.day,
              kind: recIntent.kind,
              category: recIntent.category,
              accountId: recIntent.accountId || ''
            },
            resultRecurring: null
          });
          scrollBottom();
          return;
        }

        // 1.25 检测是否为“物记新增/查询”指令
        const physicalIntent = parsePhysicalAssetIntent(text, props.physicalAssets || [], new Date());
        if (physicalIntent && physicalIntent.isPhysicalCreate) {
          messages.value.push({
            role: 'cat',
            type: 'physical_confirm_card',
            status: 'pending',
            saving: false,
            validationError: '',
            categories: physicalIntent.categories,
            draftPhysical: {
              name: physicalIntent.name,
              price: physicalIntent.price,
              category: physicalIntent.category,
              purchaseDate: physicalIntent.purchaseDate,
              recordAsTx: false,
              accountId: defaultIdForRec || ''
            },
            resultPhysical: null
          });
          scrollBottom();
          return;
        }
        if (physicalIntent && physicalIntent.isQuery) {
          messages.value.push({
            role: 'cat',
            type: 'query_result_card',
            ...physicalIntent
          });
          scrollBottom();
          return;
        }

        // 1.3 检测是否为“一句话内部转账”指令
        const transferIntent = parseTransferIntent(text, props.accounts || [], defaultIdForRec, new Date());
        if (transferIntent && transferIntent.isTransfer) {
          const draftTransfer = {
            fromAccountId: transferIntent.fromAccountId,
            toAccountId: transferIntent.toAccountId,
            amount: transferIntent.amount,
            date: transferIntent.date,
            notes: transferIntent.notes || '',
            book: lockedBook.value || '',
            receiptImage: ''
          };
          if (transferIntent.missingTargetAccountName) {
            messages.value.push({
              role: 'cat',
              type: 'missing_account_prompt_card',
              missingTargetName: transferIntent.missingTargetAccountName,
              rawText: text,
              draftTransfer
            });
          } else {
            messages.value.push({
              role: 'cat',
              type: 'transfer_confirm_card',
              status: 'pending',
              saving: false,
              validationError: '',
              draftTransfer
            });
          }
          scrollBottom();
          return;
        }

        // 1.3.5 检测是否为“信用卡/借贷分期计划”指令
        const instIntent = typeof parseInstallmentIntent === 'function'
          ? parseInstallmentIntent(text, props.accounts || [], defaultIdForRec)
          : null;
        if (instIntent && instIntent.isInstallment) {
          if (instIntent.needsAccountPick) {
            messages.value.push({
              role: 'cat',
              type: 'installment_account_pick_card',
              status: 'pending',
              pickedName: '',
              instIntent
            });
            scrollBottom();
            return;
          }
          open.value = false;
          emit('action', { type: 'open_installment_modal', ...instIntent });
          return;
        }

        // 1.5 检测是否为“本地自然语言查账/生存跑道/常付/待报销/净资产查询”只读提问
        const recQuery = queryRecurringSummary(text);
        if (recQuery && recQuery.isQuery) {
          messages.value.push({ role: 'cat', type: 'query_result_card', ...recQuery });
          scrollBottom();
          return;
        }
        const reimbQuery = queryReimbursementSummary(text, props.transactions || [], props.accounts || []);
        if (reimbQuery && reimbQuery.isQuery) {
          messages.value.push({ role: 'cat', type: 'query_result_card', ...reimbQuery });
          scrollBottom();
          return;
        }
        const nwQuery = queryNetWorthOrAccountBalance(text, props.accounts || []);
        if (nwQuery && nwQuery.isQuery) {
          messages.value.push({ role: 'cat', type: 'query_result_card', ...nwQuery });
          scrollBottom();
          return;
        }
        const queryResult = parseLocalQueryIntent(text, props.transactions || [], props.accounts || [], props.survivalRunway || null, new Date(), { cycleStartDay: props.monthlyCycleStartDay || 1 });
        if (queryResult && queryResult.isQuery) {
          messages.value.push({
            role: 'cat',
            type: 'query_result_card',
            ...queryResult
          });
          scrollBottom();
          return;
        }

        // 2. 常规对话拆账记账流程
        const defaultId = activeAccountId.value === undefined ? null : activeAccountId.value;
        const preferredIds = [defaultId, ...favAccounts.value.map((a) => a.id)].filter((id) => id !== null && id !== undefined);
        const bills = parseMultiMessage(text, defaultId, props.accounts || [], new Date(), preferredIds);
        if (!bills.length) {
          const guess = buildGuessYouWantIntent(text);
          messages.value.push({
            role: 'cat',
            type: 'guess_card',
            headline: guess.headline,
            prompts: guess.prompts,
            moduleIds: guess.moduleIds,
            matchedFuzzy: guess.matchedFuzzy,
            dismissed: false
          });
          scrollBottom();
          return;
        }
        for (const b of bills) {
          const res = resolveBookForBill(b, text);
          b.book = res.book;
          b.isNewBook = res.isNewBook;
        }
        const firstAa = bills[0] && bills[0].aaSplit ? { ...bills[0].aaSplit, mode: 'merged', book: bills[0].book || '', isNewBook: !!bills[0].isNewBook } : null;
        messages.value.push({
          role: 'cat', type: 'confirm_card',
          text: firstAa
            ? `AA 账单已自动拆分（共 ¥${fmtMoney(firstAa.total)}），可切换合并或按人拆账：`
            : `喵~ 帮你拆出 ${bills.length} 笔账单，点击任意一行可修改：`,
          aaSplitMeta: firstAa,
          draftBills: bills, status: 'pending', editingIndex: -1, saving: false, savedCount: 0
        });
        scrollBottom();
        } catch (err) {
          console.error('[CatButler] send error:', err);
          catSay('喵呜，刚才解析指令时出了点小状况，请换个说法再试试~');
        }
      }
      function onKeydown(e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
      }

      // ---------- 语音识别与口语金额规范化 ----------
      const CN_DIGITS = { '零': 0, '〇': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
      const CN_UNITS = { '十': 10, '百': 100, '千': 1000, '万': 10000 };
      function cnToInt(str) {
        if (!str) return NaN;
        if (/^\d+$/.test(str)) return Number(str);
        // 支持口语简写如“两百五”=250、“一千二”=1200、“一万五”=15000
        const shortMatch = str.match(/^([一二两三四五六七八九])(百|千|万)([一二三四五六七八九])$/);
        if (shortMatch) {
          const lead = CN_DIGITS[shortMatch[1]];
          const unit = CN_UNITS[shortMatch[2]];
          const tail = CN_DIGITS[shortMatch[3]];
          return lead * unit + tail * (unit / 10);
        }
        let total = 0, section = 0, num = 0, hasNum = false;
        for (let i = 0; i < str.length; i++) {
          const ch = str[i];
          if (ch in CN_DIGITS) {
            num = CN_DIGITS[ch];
            hasNum = true;
          } else if (ch in CN_UNITS) {
            const u = CN_UNITS[ch];
            if (u === 10000) {
              section = (section + (hasNum ? num : 1)) * u;
              total += section;
              section = 0;
            } else {
              section += (hasNum ? num : 1) * u;
            }
            num = 0;
            hasNum = false;
          } else {
            return NaN;
          }
        }
        return total + section + num;
      }

      function normalizeVoiceText(raw) {
        if (!raw) return '';
        let s = String(raw).replace(/[。？?！!]+$/g, '').trim();
        // 1. “八块五(毛)”、“二十五块八” -> “8.5元”、“25.8元”
        s = s.replace(/([零〇一二两三四五六七八九十百千万\d]+)(?:块|元)([一二三四五六七八九])(?:毛|角)?/g, (_, a, b) => {
          const intVal = cnToInt(a);
          const decVal = CN_DIGITS[b];
          return (!isNaN(intVal) && decVal !== undefined) ? `${intVal}.${decVal}元` : _;
        });
        // 2. “八块半” -> “8.5元”
        s = s.replace(/([零〇一二两三四五六七八九十百千万\d]+)(?:块|元)半/g, (_, a) => {
          const intVal = cnToInt(a);
          return !isNaN(intVal) ? `${intVal}.5元` : _;
        });
        // 3. “八点五(块/元)” -> “8.5元”
        s = s.replace(/([零〇一二两三四五六七八九十百千万\d]+)点([零〇一二三四五六七八九\d]+)(块|元)?/g, (_, a, b, u) => {
          const intVal = cnToInt(a);
          const decStr = String(b).split('').map((c) => (c in CN_DIGITS ? CN_DIGITS[c] : c)).join('');
          return !isNaN(intVal) ? `${intVal}.${decStr}${u ? '元' : ''}` : _;
        });
        // 4. “二十五块(钱)”、“两百元” -> “25元”、“200元”
        s = s.replace(/([零〇一二两三四五六七八九十百千万]+)(?:块钱|块|元)/g, (_, a) => {
          const intVal = cnToInt(a);
          return !isNaN(intVal) ? `${intVal}元` : _;
        });
        // 5. 独立或末尾的口语整百/整十/多位中文数字（如“两百”、“三千”、“二十五”），避开星期/日期/三餐
        s = s.replace(/(^|[^星期周第初])([零〇一二两三四五六七八九十百千万]{2,}|[两三四五六七八九])(?![餐天日月年号点次个只条张])/g, (full, prefix, m) => {
          const intVal = cnToInt(m);
          return (!isNaN(intVal) && intVal > 0) ? (prefix + String(intVal)) : full;
        });
        return s;
      }

      let recognition = null;
      function stopVoiceRecognition() {
        isListening.value = false;
        if (recognition) {
          try { recognition.abort(); } catch (_) {}
          recognition = null;
        }
      }
      function fallbackToKeyboard() {
        stopVoiceRecognition();
        nextTick(() => {
          if (inputEl.value && typeof inputEl.value.focus === 'function') inputEl.value.focus();
        });
        catSay('当前浏览器语音服务受限，已为您弹起键盘，直接点输入法上的「话筒」说话就能秒转文字喵~');
      }
      function toggleVoice() {
        if (isListening.value && recognition) {
          try { recognition.stop(); } catch (_) { isListening.value = false; }
          return;
        }
        stopVoiceRecognition();
        const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
        if (!SR) {
          fallbackToKeyboard();
          return;
        }
        let hadFallbackError = false;
        try {
          const rec = new SR();
          recognition = rec;
          rec.lang = 'zh-CN';
          rec.continuous = false;
          rec.interimResults = true;
          rec.onresult = (event) => {
            let transcript = '';
            for (let i = 0; i < event.results.length; i++) {
              transcript += event.results[i][0].transcript;
            }
            input.value = normalizeVoiceText(transcript);
          };
          rec.onerror = (event) => {
            const err = event && event.error;
            if (err === 'network' || err === 'not-allowed' || err === 'service-not-allowed') {
              hadFallbackError = true;
              fallbackToKeyboard();
            } else {
              isListening.value = false;
            }
          };
          rec.onend = () => {
            isListening.value = false;
            recognition = null;
            if (!hadFallbackError && input.value.trim()) {
              send();
            }
          };
          isListening.value = true;
          rec.start();
        } catch (_) {
          fallbackToKeyboard();
        }
      }

      // ---------- 卡片编辑 ----------
      function toggleEdit(msg, idx) {
        if (msg.status !== 'pending') return;
        if (inputEl.value && typeof inputEl.value.blur === 'function') {
          inputEl.value.blur();
        }
        msg.editingIndex = msg.editingIndex === idx ? -1 : idx;
      }
      function createMissingInstallmentAccount(msg) {
        if (!msg || !msg.instIntent) return;
        const name = msg.instIntent.missingAccountName || '';
        open.value = false;
        emit('action', {
          type: 'open_new_account',
          name,
          accountType: /借|欠|贷/.test(name) ? 'payable' : 'credit'
        });
      }

      function pickInstallmentAccount(msg, acc) {
        if (!msg || !acc || !msg.instIntent) return;
        const intent = msg.instIntent;
        msg.status = 'picked';
        msg.pickedName = acc.name;
        const principal = intent.hasExplicitPrincipal
          ? intent.principal
          : Math.round(Math.abs(Number(acc.balance || 0)) * 100) / 100;
        const day = intent.hasExplicitDay ? intent.day : (Number(acc.repaymentDay) || 10);
        open.value = false;
        emit('action', {
          type: 'open_installment_modal',
          targetAccountId: acc.id,
          targetAccountName: acc.name,
          principal,
          totalPeriods: intent.totalPeriods,
          totalInterest: intent.totalInterest,
          interestMode: intent.interestMode,
          day,
          sourceAccountId: intent.sourceAccountId
        });
      }

      function switchAaSplitMode(msg, mode) {
        if (!msg || !msg.aaSplitMeta || msg.status !== 'pending' || msg.saving) return;
        if (msg.aaSplitMeta.mode === mode) return;
        const m = msg.aaSplitMeta;
        const n = m.count || 0;
        const otherCount = Math.max(1, n - 1);
        const curBook = (msg.draftBills[0] && msg.draftBills[0].book) || m.book || '';
        const curIsNewBook = msg.draftBills[0] ? !!msg.draftBills[0].isNewBook : !!m.isNewBook;
        const curAccId = msg.draftBills[0] ? msg.draftBills[0].accountId : m.accountId;
        const curDate = (msg.draftBills[0] && msg.draftBills[0].date) || m.date;
        const curCat = (msg.draftBills[0] && msg.draftBills[0].category) || m.category;
        const baseUid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const nextBills = [{
          uid: baseUid + '_s',
          type: 'expense',
          category: curCat,
          amount: m.selfAmount,
          accountId: curAccId,
          routedFromParent: m.routedFromParent || '',
          date: curDate,
          notes: `${m.eventName}AA自付（${n}人共${m.total}）`,
          book: curBook,
          isNewBook: curIsNewBook,
          isReimbursement: false,
          reimbursementTarget: ''
        }];
        if (mode === 'per_person' && otherCount >= 2) {
          const perAmt = Math.round((m.advanceAmount / otherCount) * 100) / 100;
          let accSum = 0;
          for (let i = 1; i <= otherCount; i++) {
            const amt = i === otherCount
              ? Math.round((m.advanceAmount - accSum) * 100) / 100
              : perAmt;
            accSum = Math.round((accSum + amt) * 100) / 100;
            nextBills.push({
              uid: `${baseUid}_p${i}`,
              type: 'expense',
              category: curCat,
              amount: amt,
              accountId: curAccId,
              routedFromParent: m.routedFromParent || '',
              date: curDate,
              notes: `${m.eventName}AA垫付（第${i}人）`,
              book: curBook,
              isNewBook: curIsNewBook,
              isReimbursement: true,
              reimbursementTarget: `${m.eventName}AA · 第${i}人`
            });
          }
        } else {
          nextBills.push({
            uid: baseUid + '_a',
            type: 'expense',
            category: curCat,
            amount: m.advanceAmount,
            accountId: curAccId,
            routedFromParent: m.routedFromParent || '',
            date: curDate,
            notes: `${m.eventName}AA垫付（${otherCount}人待收）`,
            book: curBook,
            isNewBook: curIsNewBook,
            isReimbursement: true,
            reimbursementTarget: `${m.eventName}AA（${otherCount}人）`
          });
        }
        msg.aaSplitMeta.mode = mode;
        msg.editingIndex = -1;
        msg.draftBills = nextBills;
      }

      function setType(bill, type) {
        if (bill.type === type) return;
        bill.type = type;
        const list = type === 'income' ? INC : EXP;
        if (!list.includes(bill.category)) bill.category = type === 'income' ? '其他收入' : '其他支出';
      }
      function removeBill(msg, idx) {
        if (msg.status !== 'pending') return;
        msg.draftBills.splice(idx, 1);
        msg.editingIndex = -1;
      }
      function cancelCard(msg) {
        if (msg.status !== 'pending' || msg.saving) return;
        msg.status = 'cancelled';
        msg.editingIndex = -1;
        catSay('好的喵，这几笔先不记啦~');
      }

      // ---------- 确认入账（复用原有 recordTransaction / addTransaction，并触发主应用刷新） ----------
      async function confirmCard(msg) {
        if (msg.status !== 'pending' || msg.saving) return;
        if (!msg.draftBills.length) { catSay('卡片里没有账单了喵~'); return; }
        for (let i = 0; i < msg.draftBills.length; i++) {
          const b = msg.draftBills[i];
          if (!(Number(b.amount) > 0)) { catSay(`第 ${i + 1} 笔金额无效，请修改后再确认喵~`); return; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) { catSay(`第 ${i + 1} 笔日期格式不对喵~`); return; }
        }
        const DB = (typeof AssetDB !== 'undefined') ? AssetDB : global.AssetDB; // eslint-disable-line no-undef
        msg.saving = true;
        msg.editingIndex = -1;
        let saved = 0;
        try {
          for (const b of msg.draftBills) {
            const isReimb = b.type === 'expense' && !!b.isReimbursement;
            const payload = {
              type: b.type,
              amount: Math.round(Number(b.amount) * 100) / 100,
              accountId: (b.accountId === undefined || b.accountId === '') ? null : b.accountId,
              toAccountId: null,
              category: b.category,
              date: b.date,
              notes: b.notes ? `[喵咪管家] ${b.notes}` : '[喵咪管家] 对话记账',
              book: (b.book || '').trim(),
              tags: Array.isArray(b.tags) ? [...b.tags] : [],
              receiptImage: b.receiptImage || msg.receiptImage || null,
              reimbursementStatus: isReimb ? 'pending' : '',
              reimbursementTarget: isReimb ? (b.reimbursementTarget || '').trim() : ''
            };
            if (global.assetDB && typeof global.assetDB.recordTransaction === 'function') await global.assetDB.recordTransaction(payload);
            else await DB.addTransaction(payload);
            saved++;
          }
          msg.savedCount = saved;
          msg.status = 'confirmed';
          emit('saved', saved);
          catSay(`喵呜~ 已成功入账 ${saved} 笔，账户余额已同步`);
        } catch (err) {
          if (saved > 0) {
            msg.draftBills.splice(0, saved); // 已入账部分移出卡片，杜绝重复扣款
            emit('saved', saved);
          }
          catSay(`入账出错了喵：${err && err.message ? err.message : err}${saved ? `\n（已成功入账 ${saved} 笔，剩余可重试）` : ''}`);
        } finally {
          msg.saving = false;
        }
      }

      // ---------- 悬浮球拖拽与贴边（10px 阈值 + 400ms 关闭保护锁 + Pointer 强捕获） ----------
      let startX = 0, startY = 0, origLeft = 0, origTop = 0, fabW = 56, fabH = 56;
      const fabStyle = computed(() => {
        if (pos.left === null || pos.top === null || !Number.isFinite(pos.left) || !Number.isFinite(pos.top)) {
          return {};
        }
        return { left: pos.left + 'px', top: pos.top + 'px', right: 'auto', bottom: 'auto' };
      });
      const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
      function snap(left, top, w, h) {
        try {
          const vw = global.innerWidth, vh = global.innerHeight;
          if (!vw || !vh || vw < 200 || vh < 200) {
            pos.left = null;
            pos.top = null;
            return;
          }
          pos.left = (left + w / 2 < vw / 2) ? 12 : vw - w - 12;
          pos.top = clamp(top, 70, Math.max(70, vh - h - 80));
          try { localStorage.setItem(LS_POS, JSON.stringify({ side: pos.left === 12 ? 'l' : 'r', topRatio: pos.top / vh })); } catch (e) { /* ignore */ }
        } catch (e) {
          pos.left = null;
          pos.top = null;
        }
      }
      function restorePos() {
        try {
          const saved = JSON.parse(localStorage.getItem(LS_POS) || 'null');
          if (!saved || typeof saved !== 'object' || !Number.isFinite(saved.topRatio)) return;
          const vw = global.innerWidth, vh = global.innerHeight, size = 56;
          if (!vw || !vh || vw < 200 || vh < 200) {
            pos.left = null;
            pos.top = null;
            return;
          }
          const nextLeft = saved.side === 'l' ? 12 : vw - size - 12;
          const nextTop = clamp(saved.topRatio * vh, 70, Math.max(70, vh - size - 80));
          if (!Number.isFinite(nextLeft) || !Number.isFinite(nextTop) || nextLeft < 0 || nextTop < 0) {
            pos.left = null;
            pos.top = null;
            return;
          }
          pos.left = nextLeft;
          pos.top = nextTop;
        } catch (e) {
          pos.left = null;
          pos.top = null;
        }
      }
      const vpMaskStyle = ref({});
      function updateViewportLayout() {
        try {
          const vv = global.visualViewport;
          if (!vv) {
            vpMaskStyle.value = {};
            return;
          }
          vpMaskStyle.value = {
            top: `${Math.max(0, vv.offsetTop)}px`,
            height: `${Math.max(260, vv.height)}px`,
            bottom: 'auto'
          };
        } catch (_) {}
      }
      function onInputFocus() {
        updateViewportLayout();
        setTimeout(() => {
          updateViewportLayout();
          scrollBottom();
          try {
            if (inputEl.value && typeof inputEl.value.scrollIntoView === 'function') {
              inputEl.value.scrollIntoView({ block: 'nearest' });
            }
          } catch (_) {}
        }, 120);
      }

      function onResize() {
        updateViewportLayout();
        try {
          if (pos.left === null || !fabEl.value) return;
          const r = fabEl.value.getBoundingClientRect();
          snap(r.left, r.top, r.width, r.height);
        } catch (_) {}
      }

      let _lastOpenTime = 0;
      let _fabCaptureHandled = false;
      function openSheet() {
        try {
          if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          }
          _lastOpenTime = Date.now();
          open.value = true;
          updateViewportLayout();
          scrollBottom();
        } catch (err) {
          console.warn('[CatButler] openSheet fallback:', err);
          try {
            open.value = true;
            messages.value.push({
              role: 'cat',
              type: 'text',
              text: '喵~ 管家刚刚初始化完毕，直接输入一句话就能记账、查账或查余粮天数啦'
            });
          } catch (_) {}
        }
      }
      function closeSheet() {
        try {
          if (_lastOpenTime && (Date.now() - _lastOpenTime < 400)) {
            return; // 抽屉刚打开 400ms 内，严禁任何合成 click 或遮罩层事件将其关闭！
          }
          open.value = false;
          showPicker.value = false;
        } catch (_) {
          open.value = false;
        }
      }
      function onFabDirectClick() {
        try {
          if (_fabCaptureHandled) {
            _fabCaptureHandled = false;
            return;
          }
          if (isDragging.value) return;
          openSheet();
        } catch (err) {
          console.warn('[CatButler] direct click fallback:', err);
          openSheet();
        }
      }

      function bindFabEvents(fab) {
        if (!fab) return;
        try {
          // 1. 样式与子元素穿透设置
          fab.style.touchAction = 'none';
          fab.style.userSelect = 'none';
          fab.style.webkitUserSelect = 'none';
          fab.style.webkitTouchCallout = 'none';
          fab.querySelectorAll('*').forEach(el => {
            el.style.pointerEvents = 'none';
            el.style.userSelect = 'none';
            if (el.tagName === 'IMG') el.draggable = false;
          });

          // 2. 状态变量（绝不在 pointerdown 记录防抖时间！）
          let isPointerDown = false;
          let dragging = false;
          let lastWasDrag = false;
          let activePointerId = null;

          fab.addEventListener('contextmenu', e => {
            e.preventDefault();
            e.stopPropagation();
          });

          fab.addEventListener('pointerdown', e => {
            try {
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              e.stopPropagation(); // 阻止冒泡
              isPointerDown = true;
              dragging = false;
              isDragging.value = false;
              activePointerId = e.pointerId;
              startX = e.clientX;
              startY = e.clientY;
              const r = fab.getBoundingClientRect();
              origLeft = r.left;
              origTop = r.top;
              fabW = r.width || 56;
              fabH = r.height || 56;
            } catch (_) {}
          });

          fab.addEventListener('pointermove', e => {
            try {
              if (!isPointerDown || e.pointerId !== activePointerId) return;
              const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
              if (!dragging && dist > 10) {
                dragging = true;
                isDragging.value = true;
                try { fab.setPointerCapture(e.pointerId); } catch (_) {}
              }
              if (dragging) {
                e.preventDefault();
                e.stopPropagation();
                pos.left = clamp(origLeft + (e.clientX - startX), 0, global.innerWidth - fabW);
                pos.top = clamp(origTop + (e.clientY - startY), 0, global.innerHeight - fabH);
              }
            } catch (_) {}
          });

          fab.addEventListener('pointerup', e => {
            try {
              if (!isPointerDown || e.pointerId !== activePointerId) return;
              e.stopPropagation();
              isPointerDown = false;
              const wasDragging = dragging;
              lastWasDrag = wasDragging;
              dragging = false;
              isDragging.value = false;
              activePointerId = null;
              try {
                if (fab.hasPointerCapture(e.pointerId)) fab.releasePointerCapture(e.pointerId);
              } catch (_) {}

              if (wasDragging) {
                // 仅执行贴边吸附保存位置，不打开抽屉
                if (pos.left !== null) snap(pos.left, pos.top, fabW, fabH);
              } else {
                // 无任何时间门槛！只要没拖拽，无论按下 10ms 还是 500ms，松手立刻强制打开抽屉！
                _lastOpenTime = Date.now();
                openSheet();
              }
            } catch (_) {
              openSheet();
            }
          });

          fab.addEventListener('pointercancel', () => {
            isPointerDown = false;
            dragging = false;
            isDragging.value = false;
            activePointerId = null;
          });

          // 捕获并拦截合成的 click 事件，防止冒泡到遮罩层或 document 把刚打开的抽屉关掉
          fab.addEventListener('click', e => {
            try {
              e.preventDefault();
              e.stopPropagation();
              _fabCaptureHandled = true;
              if (!lastWasDrag) {
                _lastOpenTime = Date.now();
                openSheet();
              }
              lastWasDrag = false;
            } catch (_) {
              openSheet();
            }
          }, true);
        } catch (err) {
          console.warn('[CatButler] bindFabEvents fallback:', err);
        }
      }

      onMounted(() => {
        try {
          restorePos();
          bindFabEvents(fabEl.value);
          global.addEventListener('resize', onResize);
          if (global.visualViewport) {
            global.visualViewport.addEventListener('resize', updateViewportLayout);
            global.visualViewport.addEventListener('scroll', updateViewportLayout);
          }
        } catch (err) {
          console.warn('[CatButler] onMounted fallback:', err);
        }
      });
      onBeforeUnmount(() => {
        try {
          stopVoiceRecognition();
          global.removeEventListener('resize', onResize);
          if (global.visualViewport) {
            global.visualViewport.removeEventListener('resize', updateViewportLayout);
            global.visualViewport.removeEventListener('scroll', updateViewportLayout);
          }
        } catch (_) {}
      });

      function workHoursHint(amount) {
        const wage = Number(props.hourlyWage);
        const amt = Number(amount);
        if (!wage || wage <= 0 || !amt || amt <= 0) return '';
        const totalMinutes = (amt / wage) * 60;
        if (totalMinutes < 60) {
          return Math.max(1, Math.round(totalMinutes)) + ' 分钟工资';
        }
        const hours = amt / wage;
        if (hours < 8) {
          return hours.toFixed(1) + ' 小时工资';
        }
        return (hours / 8).toFixed(1) + ' 天工资';
      }

      const showButlerTagBar = ref(false);
      function insertButlerTag(tg) {
        const clean = String(tg || '').trim().replace(/^#+/, '');
        if (!clean) return;
        const cur = String(input.value || '');
        if (cur.endsWith('#')) {
          input.value = cur + clean + ' ';
        } else {
          const sep = cur && !/\s$/.test(cur) ? ' ' : '';
          input.value = cur + sep + '#' + clean + ' ';
        }
        showButlerTagBar.value = false;
        nextTick(() => { try { inputEl.value && inputEl.value.focus(); } catch (_) {} });
      }
      const copiedMsgIdx = ref(-1);
      let _copyTimer = null;
      async function copyBubbleText(text, idx) {
        const str = String(text || '').trim();
        if (!str) return;
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(str);
          } else {
            throw new Error('no-clipboard-api');
          }
        } catch (_) {
          const ta = document.createElement('textarea');
          ta.value = str;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
          document.body.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, str.length);
          try { document.execCommand('copy'); } catch (_e) {}
          document.body.removeChild(ta);
        }
        copiedMsgIdx.value = idx;
        if (_copyTimer) clearTimeout(_copyTimer);
        _copyTimer = setTimeout(() => { copiedMsgIdx.value = -1; }, 1500);
      }

      return {
        AVATAR, EXP, INC, ACCOUNT_TYPE_OPTIONS, calcLoanInterestHelper,
        vpMaskStyle, onInputFocus,
        showButlerTagBar, insertButlerTag,
        copiedMsgIdx, copyBubbleText,
        open, input, listEl, fabEl, inputEl, showPicker, isDragging, isListening, fabStyle, messages,
        favAccounts, activeAccountId, otherActive, isFav, toggleFav, pickAccount, sameId,
        leafAccounts, groupedAccountSections,
        primaryAccounts, resolvedIconOptions, iconOptImg, duplicateConfirmModal, migrationConfirmModal, getAccountTypeLabel,
        getParentNameById, getPositiveChildAccounts, getSelectedDeductChild, onDraftParentChange,
        canCarveMigration, migrationCarveRemainder,
        selectDraftAccountType, selectDraftAccountIcon, switchDraftCreditToOverpay, confirmAccountCard, cancelAccountCard,
        confirmRecurringCard, cancelRecurringCard, logRecurringFromButler, logQueryRecurringItem,
        confirmPhysicalCard, cancelPhysicalCard, confirmTransferCard, cancelTransferCard,
        onButlerReceiptSelected, clearButlerReceipt,
        settleReimbursementFromButler, triggerButlerAction, runQuickExample, selectMoyuTagInButler, applyCustomMoyuTagInControl, stopMoyuFromButler,
        sharePreview, openQueryDetail, confirmMoyuQuickCard, ignoreMissingTransferTarget, createMissingTransferTarget, openShareCardPreview, redrawShareCard, closeShareCard, downloadShareCard, shareCardToSystem,
        resolveDuplicateMerge, resolveA1CreateSubAccount, resolveA1MergeExistingChild, resolveA2ConvertToSubAccount,
        dismissDuplicateModalForRename, resolveMigrationConfirm, dismissMigrationModal,
        accountHierarchyName, accountName, accIcon, catImg, catEmoji, fmtMoney, maskMoneyStr, workHoursHint,
        tempRevealAmount, effectiveHideAmount, toggleTempRevealAmount,
        lockedBook, cycleLockedBook, clearBillBook,
        send, onKeydown, toggleVoice, normalizeVoiceText, toggleEdit, setType, switchAaSplitMode, pickInstallmentAccount, createMissingInstallmentAccount, removeBill, cancelCard, confirmCard,
        openHelpMenu, openHelpDetail, trySamplePrompt, dismissGuessCard,
        openSheet, closeSheet, onFabDirectClick
      };
    },
    template: `
<div class="cb-root">
  <button v-show="!open" ref="fabEl" type="button" class="cb-fab" :class="{ 'cb-dragging': isDragging }" :style="fabStyle" @click="onFabDirectClick" title="喵管家 · 智能记账与创建账户">
    <img :src="AVATAR" alt="喵管家" draggable="false">
    <span class="cb-fab-badge">喵管家</span>
  </button>

  <div v-if="open" class="cb-mask" :style="vpMaskStyle" @click.self="closeSheet">
    <div class="cb-sheet" :style="vpMaskStyle.height ? { maxHeight: '96%', height: 'min(83vh, 94%)' } : {}">
      <div class="cb-head">
        <img :src="AVATAR" alt="">
        <div><div class="cb-title">喵管家</div><div class="cb-sub">记账 · 查账 · 发「帮助」看功能</div></div>
        <div
          v-if="books && books.length"
          style="position:relative;margin-left:auto;margin-right:6px;display:inline-flex;align-items:center;height:28px;padding:0 10px;border-radius:999px;border:1px solid var(--border-subtle);background:var(--bg-subtle);color:var(--text-main);font-size:12px;font-weight:600;white-space:nowrap;flex-shrink:0;gap:4px;"
          title="选择默认入账账本"
        >
          <span>{{ lockedBook === '__daily__' ? '日常' : (lockedBook || '自动账本') }}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text-muted);flex-shrink:0;" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
          <select
            v-model="lockedBook"
            aria-label="选择默认入账账本"
            style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:12px;"
          >
            <option value="">自动账本</option>
            <option value="__daily__">日常</option>
            <option v-for="bk in books" :key="'hd-' + bk" :value="bk">{{ bk }}</option>
          </select>
        </div>
        <button class="cb-close" @click="closeSheet">×</button>
      </div>

      <div ref="listEl" class="cb-list">
        <template v-for="(msg, mi) in messages" :key="mi">
          <div v-if="msg.type === 'text'" class="cb-row" :class="msg.role === 'user' ? 'cb-user' : 'cb-cat'">
            <img v-if="msg.role === 'cat'" class="cb-ava" :src="AVATAR" alt="">
            <button
              v-if="msg.role === 'user' && msg.text"
              type="button"
              class="cb-copy-btn"
              :class="{ 'is-copied': copiedMsgIdx === mi }"
              title="复制"
              @click="copyBubbleText(msg.text, mi)"
            >
              <svg v-if="copiedMsgIdx !== mi" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
              <span v-else style="font-weight:700;">已复制</span>
            </button>
            <div class="cb-bubble" :style="msg.badge === 'success' ? 'display:inline-flex;align-items:flex-start;gap:6px' : ''">
              <svg v-if="msg.badge === 'success'" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.6" style="flex-shrink:0;margin-top:3px" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/>
              </svg>
              <span>{{ msg.text }}</span>
            </div>
            <button
              v-if="msg.role === 'cat' && msg.text"
              type="button"
              class="cb-copy-btn"
              :class="{ 'is-copied': copiedMsgIdx === mi }"
              style="align-self:flex-end"
              title="复制"
              @click="copyBubbleText(msg.text, mi)"
            >
              <svg v-if="copiedMsgIdx !== mi" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
              <span v-else style="font-weight:700;">已复制</span>
            </button>
          </div>

          <div v-else-if="msg.type === 'welcome_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card" style="padding:12px 14px;">
              <div style="font-size:13px;font-weight:700;color:var(--text-main);margin-bottom:10px;">
                我是喵管家，发一句话或点下方示例即可开始：
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div v-for="grp in msg.groups" :key="grp.label">
                  <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:6px;">{{ grp.label }}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    <button
                      v-for="item in grp.items"
                      :key="item"
                      type="button"
                      @click="runQuickExample(item)"
                      style="height:28px;padding:0 10px;border-radius:999px;border:1px solid var(--border-subtle);background:var(--bg-subtle);color:var(--text-main);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;"
                    >
                      {{ item }}
                    </button>
                  </div>
                </div>
              </div>
              <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--text-muted);">
                <span>支持自然语言记账、查账与全部设置</span>
                <button type="button" @click="runQuickExample('帮助')" style="border:none;background:transparent;color:var(--primary);font-size:12px;font-weight:700;cursor:pointer;padding:0;white-space:nowrap;">
                  查看全部能力
                </button>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'query_result_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-q-head">
                <div class="cb-card-title" style="padding:0;border:0;margin:0;display:inline-flex;align-items:center;gap:5px"><img v-if="msg.iconImg" :src="msg.iconImg" style="width:16px;height:16px;object-fit:contain;" alt="">{{ msg.title }}</div>
                <span v-if="msg.badge" class="cb-q-badge">{{ msg.badge }}</span>
              </div>
              <div class="cb-q-body">
                <div class="cb-q-main-row">
                  <div class="cb-q-main">{{ maskMoneyStr(msg.mainValue) }}</div>
                  <button
                    v-if="hideAmount"
                    type="button"
                    class="cb-eye-btn"
                    :class="{ revealed: tempRevealAmount }"
                    @click="toggleTempRevealAmount"
                    :title="tempRevealAmount ? '恢复隐藏金额' : '本次对话临时查看金额'"
                  >
                    <svg v-if="!tempRevealAmount" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    <svg v-else width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    <span>{{ tempRevealAmount ? '隐藏' : '临时查看' }}</span>
                  </button>
                </div>
                <div class="cb-q-sub">{{ maskMoneyStr(msg.subLabel) }}</div>
                <div v-if="msg.items && msg.items.length" class="cb-q-list">
                  <template v-if="msg.querySubType === 'recurring_list'">
                    <div v-for="it in msg.items" :key="it.id" class="cb-q-item" style="gap:6px">
                      <span class="cb-q-item-left" style="flex:1">{{ it.kindLabel }} {{ it.name }} · {{ it.scheduleText }}</span>
                      <span class="cb-q-item-amt" style="color:#ef4444">{{ effectiveHideAmount ? '-¥••••' : '-¥' + Number(it.amount).toFixed(2) }}</span>
                      <button
                        type="button"
                        class="cb-btn"
                        :disabled="it.logging || it.loggedThisPeriod"
                        style="flex:none;padding:2px 8px;font-size:10.5px;border-radius:7px;background:rgba(59,130,246,.12);color:var(--primary,#3b82f6);border:1px solid rgba(59,130,246,.25)"
                        @click="logQueryRecurringItem(msg, it)"
                      >
                        {{ it.loggedThisPeriod ? '已记' : (it.logging ? '…' : '入账') }}
                      </button>
                    </div>
                  </template>
                  <template v-else-if="msg.querySubType === 'reimbursement_list'">
                    <div v-for="it in msg.items" :key="it.id" class="cb-q-item" style="gap:6px">
                      <span class="cb-q-item-left" style="flex:1">{{ it.isLendAccount ? (it.notes ? it.notes + ' · ' + it.category : it.category) : (it.date.slice(5) + ' ' + it.category + (it.notes ? ' · ' + it.notes : '')) }}</span>
                      <span class="cb-q-item-amt" style="color:#d97706">{{ effectiveHideAmount ? '¥••••' : '¥' + Number(it.amount).toFixed(2) }}</span>
                      <button
                        v-if="!it.isLendAccount"
                        type="button"
                        class="cb-btn"
                        :disabled="it.settling || it.settled"
                        style="flex:none;padding:2px 8px;font-size:10.5px;border-radius:7px;background:rgba(245,158,11,.14);color:#b45309;border:1px solid rgba(245,158,11,.3)"
                        @click="settleReimbursementFromButler(msg, it)"
                      >
                        {{ it.settled ? '已核销' : (it.settling ? '…' : '核销') }}
                      </button>
                    </div>
                  </template>
                  <template v-else>
                    <div
                      v-for="it in msg.items"
                      :key="it.id"
                      class="cb-q-item"
                      style="cursor:pointer"
                      @click="openQueryDetail(msg)"
                    >
                      <span class="cb-q-item-left">{{ it.date.slice(5) }} {{ it.category }}{{ it.notes ? ' · ' + maskMoneyStr(it.notes) : '' }}</span>
                      <span class="cb-q-item-amt" :style="{ color: it.type === 'income' ? '#10b981' : '#ef4444' }">
                        {{ it.type === 'income' ? '+' : '-' }}{{ effectiveHideAmount ? '¥••••' : '¥' + Number(it.amount).toFixed(2) }}
                      </span>
                    </div>
                  </template>
                </div>
                <div style="margin-top:9px;padding-top:8px;border-top:1px dashed var(--border-subtle,#ececec);display:flex;justify-content:space-between;gap:8px">
                  <button
                    type="button"
                    class="cb-btn"
                    style="flex:1;padding:4px 10px;font-size:11px;border-radius:8px;background:rgba(59,130,246,.09);color:#2563eb;border:1px solid rgba(59,130,246,.24)"
                    @click="openQueryDetail(msg)"
                  >
                    {{ msg.isPeriodSummary && msg.filterMonth ? '查看统计图表 ›' : (msg.queryType === 'networth' ? '查看账户详情 ›' : '查看完整明细 ›') }}
                  </button>
                  <button
                    type="button"
                    class="cb-btn"
                    style="flex:1;padding:4px 10px;font-size:11px;border-radius:8px;background:rgba(225,29,72,.1);color:#e11d48;border:1px solid rgba(225,29,72,.24)"
                    @click="openShareCardPreview(msg)"
                  >
                    <app-icon name="camera" :size="13" /> 生成分享图
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'action_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-card-title">
                <span v-if="msg.actionType === 'guide'"><app-icon name="book" :size="13" /> 新手图文指南</span>
                <span v-else-if="msg.actionType === 'security'"><app-icon name="lock" :size="13"></app-icon> 隐私暗号与锁屏设置</span>
                <span v-else-if="msg.actionType === 'theme'"><app-icon name="sparkles" :size="13"></app-icon> 切换软件皮肤主题</span>
                <span v-else-if="msg.actionType === 'budget'" style="display:inline-flex;align-items:center;gap:5px;"><img src="icons/category/月度预算.png" style="width:15px;height:15px;object-fit:contain;" alt=""> 月度预算管理</span>
                <span v-else-if="msg.actionType === 'due_reminder'" style="display:inline-flex;align-items:center;gap:5px;"><img src="icons/category/还款与借贷到期提醒.png" style="width:15px;height:15px;object-fit:contain;" alt=""> 还款与借贷到期提醒</span>
                <span v-else-if="msg.actionType === 'data_manage'"><app-icon name="download" :size="13"></app-icon> 数据导入与备份管理</span>
                <span v-else-if="msg.actionType === 'minimal_mode'"><app-icon name="tag" :size="13"></app-icon> 总览视图模式已切换</span>
                <span v-else-if="msg.actionType === 'haptics'"><app-icon name="settings" :size="13"></app-icon> 触觉震动反馈</span>
                <span v-else-if="msg.actionType === 'hide_amount'"><app-icon name="lock" :size="13"></app-icon> 金额隐私显示</span>
                <span v-else-if="msg.actionType === 'settings_market'"><app-icon name="settings" :size="13"></app-icon> 功能与账本设置</span>
                <span v-else-if="msg.actionType === 'settings_version'"><app-icon name="book" :size="13"></app-icon> 版本与更新日志</span>
                <span v-else-if="msg.actionType === 'open_tab'"><app-icon name="trending-up" :size="13"></app-icon> 前往对应功能页</span>
                <span v-else-if="msg.actionType === 'open_settings'"><app-icon name="settings" :size="13"></app-icon> 粮仓应用设置</span>
                <span v-else style="display:inline-flex;align-items:center;gap:5px;"><img src="icons/category/带薪摸鱼.png" style="width:15px;height:15px;object-fit:contain;" alt=""> 需要先设置生命工时</span>
              </div>
              <div class="cb-q-body" style="padding-top:10px">
                <div v-if="msg.actionType === 'budget'">
                  <div v-if="msg.subMode === 'visibility'" class="cb-q-sub">
                    {{ msg.showBudget ? '已开启首页月度预算进度条展示，可在总览随时查看剩余额度。' : '已在首页隐藏月度预算进度条，随时可说「显示预算」或前往设置恢复。' }}
                  </div>
                  <div v-else-if="msg.subMode === 'set_total'" class="cb-q-sub">
                    已将本月总支出预算设为 ¥{{ msg.budgetAmount }}，并同步在首页展示。如需细分餐饮/购物等分类预算，可点下方精细配置。
                  </div>
                  <div v-else class="cb-q-sub">设置本月总预算与分类预算后，总览会实时计算剩余额度与日均还能花多少钱，也支持自由隐藏或展示。</div>
                  <div style="display:flex;gap:8px;margin-top:10px">
                    <button type="button" class="cb-btn cb-btn-primary" style="flex:1" @click="triggerButlerAction('open_budget')">
                      <img src="icons/category/月度预算.png" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;" alt=""> 打开预算设置
                    </button>
                    <button type="button" class="cb-btn" style="flex:1" @click="triggerButlerAction('set_budget_visibility', { show: msg.subMode === 'visibility' ? !msg.showBudget : false })">
                      {{ msg.subMode === 'visibility' && !msg.showBudget ? '恢复首页展示' : '首页隐藏' }}
                    </button>
                  </div>
                </div>
                <div v-else-if="msg.actionType === 'due_reminder'">
                  <div v-if="msg.subMode === 'lead_days'" class="cb-q-sub">
                    已将信用卡、借贷与常付到期提醒设为「{{ msg.leadDays === 0 ? '仅当天提醒' : '提前 ' + msg.leadDays + ' 天提醒' }}」。
                  </div>
                  <div v-else-if="msg.subMode === 'display_mode'" class="cb-q-sub">
                    {{ msg.displayMode === 'card' ? '已切换为「首页直接展开」待办卡片，一进总览就能看到红/橙/蓝分级待办。' : '已切换为「净资产角标收起」模式，首页更简洁，有待办时右上角会亮起角标。' }}
                  </div>
                  <div v-else class="cb-q-sub">统一收纳信用卡还款日、借出款收回日、私借归还日与常付账单，支持切换「角标收起 / 首页展开」及提前天数。</div>
                  <div style="display:flex;gap:8px;margin-top:10px">
                    <button type="button" class="cb-btn cb-btn-primary" style="flex:1" @click="triggerButlerAction('open_due_todo')">
                      <img src="icons/category/还款与借贷到期提醒.png" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;" alt=""> 查看待办事项
                    </button>
                    <button type="button" class="cb-btn" style="flex:1" @click="triggerButlerAction('open_settings', { tab: 'market' })">
                      <app-icon name="settings" :size="13"></app-icon> 总览设置
                    </button>
                  </div>
                </div>
                <div v-else-if="msg.actionType === 'data_manage'">
                  <div class="cb-q-sub">支持微信 (.xlsx / .csv)、支付宝回单直接导入，以及分账本导出与全量备份恢复。</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('open_settings', { tab: 'reset' })">
                    <app-icon name="download" :size="13"></app-icon> 前往数据管理面板
                  </button>
                </div>
                <div v-else-if="msg.actionType === 'minimal_mode'">
                  <div class="cb-q-sub">
                    {{ msg.minimal ? '已为你开启「极简模式」，仅保留首屏净资产与核心流水。' : '已为你切回「全能模式」，首页全部统计与卡片已恢复展示。' }}
                  </div>
                  <div style="display:flex;gap:8px;margin-top:10px">
                    <button
                      type="button"
                      class="cb-btn cb-btn-primary"
                      style="flex:1"
                      @click="triggerButlerAction('set_minimal_mode', { minimal: !msg.minimal }); msg.minimal = !msg.minimal"
                    >
                      {{ msg.minimal ? '切回全能模式' : '切换为极简模式' }}
                    </button>
                  </div>
                </div>
                <div v-else-if="msg.actionType === 'guide'">
                  <div class="cb-q-sub">包含 10 页全功能实景图文说明：余粮测算、喵管家、物记、待报销、摸鱼回本、常付、专题账本与备份迁移。</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('open_guide')">
                    <app-icon name="book" :size="13" /> 打开新手图文指南
                  </button>
                </div>
                <div v-else-if="msg.actionType === 'security'">
                  <div class="cb-q-sub">为保护隐私安全，密码与密保问题需在加密设置面板中配置或修改。</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('open_settings', { tab: 'security' })">
                    <app-icon name="lock" :size="13"></app-icon> 前往暗号与锁屏设置
                  </button>
                </div>
                <div v-else-if="msg.actionType === 'theme'">
                  <div class="cb-q-sub" style="margin-bottom:8px">点击下方按钮即可秒切当前主题皮肤：</div>
                  <div class="cb-type-pills">
                    <button type="button" class="cb-type-pill" :class="{ 'cb-selected': currentTheme === 'orange' }" @click="triggerButlerAction('set_theme', { theme: 'orange' })">大橘为重</button>
                    <button type="button" class="cb-type-pill" :class="{ 'cb-selected': currentTheme === 'cow' }" @click="triggerButlerAction('set_theme', { theme: 'cow' })">小小神金</button>
                    <button type="button" class="cb-type-pill" :class="{ 'cb-selected': currentTheme === 'business' }" @click="triggerButlerAction('set_theme', { theme: 'business' })">我很成熟</button>
                  </div>
                </div>
                <div v-else-if="msg.actionType === 'haptics'">
                  <div class="cb-q-sub">{{ msg.enabled ? '已开启触觉震动反馈，按键与保存记账时会有轻触提示。' : '已关闭触觉震动反馈，可随时在设置或对我说开启震动恢复。' }}</div>
                  <div style="display:flex;gap:8px;margin-top:10px">
                    <button type="button" class="cb-btn cb-btn-primary" style="flex:1" @click="triggerButlerAction('set_haptics', { enabled: !msg.enabled }); msg.enabled = !msg.enabled">
                      {{ msg.enabled ? '关闭震动' : '开启震动' }}
                    </button>
                    <button type="button" class="cb-btn" style="flex:1" @click="triggerButlerAction('open_settings', { tab: 'theme' })">
                      打开设置
                    </button>
                  </div>
                </div>
                <div v-else-if="msg.actionType === 'hide_amount'">
                  <div class="cb-q-sub">{{ msg.hide ? '已隐藏敏感金额，页面与对话数字将显示为星号。' : '已恢复显示真实金额。' }}</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('set_hide_amount', { hide: !msg.hide }); msg.hide = !msg.hide">
                    {{ msg.hide ? '恢复显示金额' : '隐藏金额' }}
                  </button>
                </div>
                <div v-else-if="msg.actionType === 'settings_market'">
                  <div class="cb-q-sub">可在功能设置中管理专题账本、工作时薪、汇率看板、预算与提醒显示。</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('open_settings', { tab: 'market' })">
                    打开功能与账本设置
                  </button>
                </div>
                <div v-else-if="msg.actionType === 'open_tag_manage'">
                  <div class="cb-q-sub">可在「功能设置 ➔ 流水自定义标签」中新增或管理常用标签。</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('open_settings', { tab: 'market', expandKey: 'mkt_tags' })">
                    打开标签管理
                  </button>
                </div>
                <div v-else-if="msg.actionType === 'settings_version'">
                  <div class="cb-q-sub">可查看当前版本号与近期功能更新记录。</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('open_settings', { tab: 'version' })">
                    查看更新日志
                  </button>
                </div>
                <div v-else-if="msg.actionType === 'open_tab'">
                  <div class="cb-q-sub">点击下方按钮即可直接前往对应页面：</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('open_tab', { targetTab: msg.targetTab, subView: msg.subView })">
                    {{ msg.subView === 'calendar' ? '前往账单日历' : (msg.targetTab === 'analytics' ? '前往统计分析' : (msg.targetTab === 'transactions' ? '前往收支流水' : (msg.targetTab === 'accounts' ? '前往账户管理' : '回到资产总览'))) }}
                  </button>
                </div>
                <div v-else-if="msg.actionType === 'open_settings'">
                  <div class="cb-q-sub" style="margin-bottom:8px">可按需要直接进入对应设置分组：</div>
                  <div class="cb-type-pills" style="margin-bottom:10px">
                    <button type="button" class="cb-type-pill" @click="triggerButlerAction('open_settings', { tab: 'theme' })">外观与震动</button>
                    <button type="button" class="cb-type-pill" @click="triggerButlerAction('open_settings', { tab: 'security' })">隐私暗号</button>
                    <button type="button" class="cb-type-pill" @click="triggerButlerAction('open_settings', { tab: 'reset' })">备份与导出</button>
                    <button type="button" class="cb-type-pill" @click="triggerButlerAction('open_settings', { tab: 'market' })">功能与账本</button>
                  </div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%" @click="triggerButlerAction('open_settings', { tab: 'theme' })">
                    <app-icon name="settings" :size="13"></app-icon> 打开应用设置
                  </button>
                </div>
                <div v-else>
                  <div class="cb-q-sub">摸鱼回本与生命工时折算需要先填入「月到手收入」和「月工作时长」哦~</div>
                  <button type="button" class="cb-btn cb-btn-primary" style="width:100%;margin-top:10px" @click="triggerButlerAction('open_settings', { tab: 'market' })">
                    <img src="icons/category/带薪摸鱼.png" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;" alt=""> 去设置工作时薪
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'missing_account_prompt_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-q-head">
                <div class="cb-card-title" style="padding:0;border:0;margin:0">未找到「{{ msg.missingTargetName }}」账户</div>
                <span class="cb-q-badge">需确认</span>
              </div>
              <div class="cb-q-body" style="padding-top:10px">
                <div class="cb-q-sub">当前账户列表中还没有「{{ msg.missingTargetName }}」账户，是否先新建后再继续转账？</div>
                <div style="display:flex;gap:8px;margin-top:10px">
                  <button type="button" class="cb-btn cb-btn-primary" style="flex:1" @click="createMissingTransferTarget(msg)">
                    新建{{ msg.missingTargetName }}账户
                  </button>
                  <button type="button" class="cb-btn" style="flex:1" @click="ignoreMissingTransferTarget(msg)">
                    忽略并继续转账
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'moyu_confirm_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-q-head">
                <div class="cb-card-title" style="padding:0;border:0;margin:0;display:inline-flex;align-items:center;gap:5px"><img src="icons/category/带薪摸鱼.png" style="width:15px;height:15px;object-fit:contain;" alt=""> 请确认摸鱼分类与时长</div>
                <span class="cb-q-badge">+¥{{ (((Math.max(1, Number(msg.minutes) || 15)) / 60) * Number(msg.hourlyWage || 0)).toFixed(2) }}</span>
              </div>
              <div class="cb-q-body" style="padding-top:10px">
                <div v-if="msg.candidateTag" style="font-size:11.5px;color:#2563eb;background:rgba(59,130,246,.08);padding:6px 9px;border-radius:8px;margin-bottom:8px">
                  识别到新分类「<b>{{ msg.candidateTag }}</b>」，本次可直接使用；勾选下方可存入常用（最多 8 个自定义）。
                </div>
                <div v-else class="cb-q-sub" style="margin-bottom:8px">你未指定具体摸鱼类型，请点选分类后确认记入：</div>
                <div class="cb-type-pills" style="margin-bottom:10px">
                  <button
                    v-for="tg in msg.tags"
                    :key="tg"
                    type="button"
                    class="cb-type-pill"
                    style="padding:5px 9px;font-size:11.5px"
                    :class="{ 'cb-selected': msg.selectedTag === tg }"
                    :disabled="msg.status !== 'pending'"
                    @click="msg.selectedTag = tg"
                  >
                    {{ tg }}
                  </button>
                </div>
                <label
                  v-if="msg.candidateTag && msg.status === 'pending' && msg.customCount < 8"
                  style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:8px;background:var(--bg-subtle,#f8fafc);border:1px solid var(--border-subtle,#e5e7eb);font-size:11.5px;margin-bottom:10px;cursor:pointer"
                >
                  <span>将「{{ msg.candidateTag }}」保存为常用摸鱼分类 ({{ msg.customCount }}/8)</span>
                  <input type="checkbox" v-model="msg.saveAsCustom" style="width:15px;height:15px;accent-color:var(--primary,#e11d48)" />
                </label>
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
                  <span style="font-size:11.5px;color:var(--text-muted,#64748b);white-space:nowrap">时长(分钟)</span>
                  <input type="number" min="1" max="1440" v-model.number="msg.minutes" :disabled="msg.status !== 'pending'" style="width:88px;height:32px;border-radius:8px;border:1px solid var(--border-subtle,#ddd);padding:0 8px;font-size:12.5px" />
                </div>
                <div v-if="msg.status === 'pending'" style="display:flex;gap:8px">
                  <button type="button" class="cb-btn" style="flex:1" @click="msg.status = 'cancelled'">取消</button>
                  <button type="button" class="cb-btn cb-btn-primary" style="flex:1.4" @click="confirmMoyuQuickCard(msg)">确认记入</button>
                </div>
                <div v-else class="cb-q-sub" style="font-weight:700;color:#059669">
                  {{ msg.status === 'confirmed' ? ('已记入「' + msg.selectedTag + '」' + msg.minutes + ' 分钟（+¥' + Number(msg.earnedAmount || 0).toFixed(2) + '）') : '已取消本次摸鱼记录' }}
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'moyu_control_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-card-title">
                <span style="display:inline-flex;align-items:center;gap:5px;"><img src="icons/category/带薪摸鱼.png" style="width:15px;height:15px;object-fit:contain;" alt=""> {{ msg.status === 'running' ? '正在带薪摸鱼计时中…' : '本次摸鱼已结算' }}</span>
              </div>
              <div class="cb-q-body" style="padding-top:10px">
                <div class="cb-acc-label-row"><span>选择摸鱼类型</span></div>
                <div class="cb-type-pills" style="margin-bottom:10px">
                  <button
                    v-for="tg in msg.tags"
                    :key="tg"
                    type="button"
                    class="cb-type-pill"
                    style="padding:5px 9px;font-size:11.5px"
                    :class="{ 'cb-selected': msg.selectedTag === tg }"
                    :disabled="msg.status !== 'running'"
                    @click="selectMoyuTagInButler(msg, tg)"
                  >
                    {{ tg }}
                  </button>
                  <button
                    v-if="msg.status === 'running'"
                    type="button"
                    class="cb-type-pill"
                    style="padding:5px 9px;font-size:11.5px;border-style:dashed;"
                    :class="{ 'cb-selected': msg.showCustomInput }"
                    @click="msg.showCustomInput = !msg.showCustomInput"
                  >
                    + 自定义
                  </button>
                </div>
                <div v-if="msg.showCustomInput && msg.status === 'running'" style="margin-bottom:10px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
                  <input
                    v-model="msg.customTagInput"
                    type="text"
                    maxlength="12"
                    placeholder="输入自定义类型（如：带薪学习）"
                    style="width:100%;height:34px;padding:0 10px;border-radius:8px;border:1px solid var(--border-subtle);background:var(--input-bg,var(--bg-card));color:var(--text-main);font-size:12px;box-sizing:border-box;"
                  />
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <span style="font-size:11px;color:var(--text-muted);">已存 {{ msg.customCount || 0 }}/8 个词条</span>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="cb-btn" style="height:28px;padding:0 10px;font-size:11.5px;border-radius:8px;" @click="applyCustomMoyuTagInControl(msg, false)">仅本次临时</button>
                      <button type="button" class="cb-btn cb-btn-primary" style="height:28px;padding:0 10px;font-size:11.5px;border-radius:8px;" @click="applyCustomMoyuTagInControl(msg, true)">添加到词条</button>
                    </div>
                  </div>
                </div>
                <button
                  v-if="msg.status === 'running'"
                  type="button"
                  class="cb-btn cb-btn-primary"
                  style="width:100%"
                  @click="stopMoyuFromButler(msg)"
                >
                  <app-icon name="square" :size="12"></app-icon> 结束摸鱼并结算回本
                </button>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'physical_confirm_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-card-title">
                <span style="display:inline-flex;align-items:center;gap:5px;"><img src="icons/category/物记实体资产.png" style="width:15px;height:15px;object-fit:contain;" alt=""> {{ msg.status === 'confirmed' ? '已存入「统计 → 物记」' : (msg.status === 'cancelled' ? '已取消记录物记' : '确认加入物记资产') }}</span>
              </div>
              <template v-if="msg.status === 'pending'">
                <div class="cb-acc-form" @click.stop>
                  <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px">
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>物品名称</span></div>
                      <input type="text" v-model="msg.draftPhysical.name" placeholder="如：Switch / 笔记本电脑" />
                    </div>
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>物品分类</span></div>
                      <select v-model="msg.draftPhysical.category">
                        <option v-for="c in msg.categories" :key="c" :value="c">{{ c }}</option>
                      </select>
                    </div>
                  </div>
                  <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px">
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>购入总价 (¥)</span></div>
                      <input type="number" step="0.01" inputmode="decimal" v-model.number="msg.draftPhysical.price" />
                    </div>
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>购买日期</span></div>
                      <input type="date" v-model="msg.draftPhysical.purchaseDate" />
                    </div>
                  </div>
                  <div style="padding:7px 9px;border-radius:8px;background:rgba(249,115,22,.07);border:1px solid rgba(249,115,22,.22);display:flex;flex-direction:column;gap:6px">
                    <label style="display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;font-size:11.5px;font-weight:700;color:var(--text-main,#111)">
                      <input type="checkbox" v-model="msg.draftPhysical.recordAsTx" style="width:14px;height:14px;accent-color:#ea580c;margin:0" />
                      <span>同时记入支出流水（扣减账户余额）</span>
                    </label>
                    <select v-if="msg.draftPhysical.recordAsTx" v-model="msg.draftPhysical.accountId">
                      <option value="">默认账户</option>
                      <template v-for="sec in groupedAccountSections" :key="sec.key">
                        <optgroup v-if="sec.isGroup" :label="sec.label">
                          <option v-for="item in sec.items" :key="item.id" :value="item.id">{{ item.label }}</option>
                        </optgroup>
                        <option v-else :value="sec.items[0].id">{{ sec.items[0].label }}</option>
                      </template>
                    </select>
                  </div>
                  <div v-if="msg.validationError" class="cb-acc-err"><app-icon name="alert" :size="12"></app-icon> {{ msg.validationError }}</div>
                </div>
                <div class="cb-card-foot">
                  <button type="button" class="cb-btn cb-btn-ghost" :disabled="msg.saving" @click="cancelPhysicalCard(msg)">取消</button>
                  <button type="button" class="cb-btn cb-btn-primary" :disabled="msg.saving" @click="confirmPhysicalCard(msg)">
                    {{ msg.saving ? '保存中…' : '确认存入物记' }}
                  </button>
                </div>
              </template>
              <template v-else-if="msg.status === 'confirmed' && msg.resultPhysical">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px 10px">
                  <div>
                    <div style="font-size:14px;font-weight:800">{{ msg.resultPhysical.name }}</div>
                    <div style="font-size:11.5px;color:var(--text-muted,#888);margin-top:2px">{{ msg.resultPhysical.category }} · {{ msg.resultPhysical.purchaseDate }}</div>
                  </div>
                  <div style="font-size:15px;font-weight:800;color:var(--primary,#3b82f6)">¥{{ fmtMoney(msg.resultPhysical.price) }}</div>
                </div>
              </template>
              <div v-else class="cb-card-foot">
                <button type="button" class="cb-btn" disabled>已取消</button>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'installment_account_pick_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-card-title">
                {{ msg.instIntent.missingAccountName ? ('未找到「' + msg.instIntent.missingAccountName + '」账户') : '请选择要分期的账户' }}
              </div>
              <div class="cb-q-body" style="display:flex;flex-direction:column;gap:8px;">
                <div style="font-size:12px;color:var(--text-muted,#64748b);line-height:1.45;">
                  <template v-if="msg.status === 'picked'">已选择「{{ msg.pickedName }}」设置分期</template>
                  <template v-else-if="msg.instIntent.missingAccountName">
                    目前没有「{{ msg.instIntent.missingAccountName }}」账户，你可以先新建该账户，{{ msg.instIntent.candidateAccounts.length > 0 ? '或从下方已有账户中选择：' : '创建后再回来设置分期：' }}
                  </template>
                  <template v-else>你有多个信用卡/借入账户，请点选需要分期的账户：</template>
                </div>
                <div v-if="msg.instIntent.missingAccountName && msg.status === 'pending'">
                  <button
                    type="button"
                    class="cb-btn cb-btn-primary"
                    style="width:100%;padding:7px 12px;font-size:12px;border-radius:9px;"
                    @click="createMissingInstallmentAccount(msg)"
                  >
                    + 新建「{{ msg.instIntent.missingAccountName }}」账户
                  </button>
                </div>
                <div v-if="msg.instIntent.candidateAccounts && msg.instIntent.candidateAccounts.length > 0" style="display:flex;flex-wrap:wrap;gap:6px;">
                  <button
                    v-for="acc in msg.instIntent.candidateAccounts"
                    :key="'inst-pick-' + acc.id"
                    type="button"
                    @click="pickInstallmentAccount(msg, acc)"
                    style="height:32px;padding:0 11px;border-radius:9px;border:1px solid var(--border-subtle,#cbd5e1);background:var(--bg-subtle,#f8fafc);color:var(--text-main,#1e293b);font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;"
                    :style="msg.pickedName === acc.name ? 'border-color:var(--primary,#ea580c);background:rgba(234,88,12,0.1);color:var(--primary,#ea580c);' : ''"
                  >
                    <span>{{ acc.name }}</span>
                    <span style="font-size:11px;font-weight:600;color:var(--text-muted,#64748b);">
                      {{ effectiveHideAmount ? '¥•••' : ('¥' + fmtMoney(Math.abs(acc.balance))) }}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'transfer_confirm_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-card-title">
                <span>{{ msg.status === 'confirmed' ? '内部转账已入账' : (msg.status === 'cancelled' ? '已取消内部转账' : '确认内部转账') }}</span>
              </div>
              <template v-if="msg.status === 'pending'">
                <div class="cb-acc-form" @click.stop>
                  <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px">
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>转出账户</span></div>
                      <select v-model="msg.draftTransfer.fromAccountId">
                        <template v-for="sec in groupedAccountSections" :key="sec.key">
                          <optgroup v-if="sec.isGroup" :label="sec.label">
                            <option v-for="item in sec.items" :key="item.id" :value="item.id">{{ item.label }}</option>
                          </optgroup>
                          <option v-else :value="sec.items[0].id">{{ sec.items[0].label }}</option>
                        </template>
                      </select>
                    </div>
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>转入账户</span></div>
                      <select v-model="msg.draftTransfer.toAccountId">
                        <option value="">请选择账户</option>
                        <template v-for="sec in groupedAccountSections" :key="sec.key">
                          <optgroup v-if="sec.isGroup" :label="sec.label">
                            <option v-for="item in sec.items" :key="item.id" :value="item.id">{{ item.label }}</option>
                          </optgroup>
                          <option v-else :value="sec.items[0].id">{{ sec.items[0].label }}</option>
                        </template>
                      </select>
                    </div>
                  </div>
                  <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px">
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>转账金额 (¥)</span></div>
                      <input type="number" step="0.01" inputmode="decimal" v-model.number="msg.draftTransfer.amount" />
                    </div>
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>日期</span></div>
                      <input type="date" v-model="msg.draftTransfer.date" />
                    </div>
                  </div>
                  <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px">
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>账本</span></div>
                      <input type="text" v-model="msg.draftTransfer.book" list="cb-book-datalist" placeholder="留空为日常" />
                    </div>
                    <div style="min-width:0">
                      <div class="cb-acc-label-row"><span>备注</span></div>
                      <input type="text" v-model="msg.draftTransfer.notes" placeholder="转账备注（可选）" />
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;margin-top:2px;">
                    <label style="display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 10px;border-radius:8px;border:1px dashed var(--border-subtle,#cbd5e1);background:var(--bg-subtle,#f8fafc);color:var(--text-secondary,#475569);font-size:11.5px;font-weight:700;cursor:pointer;margin:0;">
                      <app-icon name="receipt" :size="13"></app-icon>
                      <span>{{ msg.draftTransfer.receiptImage ? '重选凭证' : '+ 凭证' }}</span>
                      <input type="file" accept="image/*" style="display:none;" @change="onButlerReceiptSelected($event, msg.draftTransfer)" />
                    </label>
                    <div v-if="msg.draftTransfer.receiptImage" style="display:inline-flex;align-items:center;gap:6px;">
                      <img :src="msg.draftTransfer.receiptImage" style="width:28px;height:28px;border-radius:6px;object-fit:cover;border:1px solid var(--border-subtle,#cbd5e1);" alt="转账凭证" />
                      <button type="button" @click="clearButlerReceipt(msg.draftTransfer)" style="border:none;background:none;color:#ef4444;font-size:12px;font-weight:700;cursor:pointer;padding:0 4px;" title="移除凭证">移除</button>
                    </div>
                  </div>
                  <div v-if="msg.validationError" class="cb-acc-err"><app-icon name="alert" :size="12"></app-icon> {{ msg.validationError }}</div>
                </div>
                <div class="cb-card-foot">
                  <button type="button" class="cb-btn cb-btn-ghost" :disabled="msg.saving" @click="cancelTransferCard(msg)">取消</button>
                  <button type="button" class="cb-btn cb-btn-primary" :disabled="msg.saving" @click="confirmTransferCard(msg)">
                    {{ msg.saving ? '转账中…' : '确认转账' }}
                  </button>
                </div>
              </template>
              <template v-else-if="msg.status === 'confirmed'">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px 10px">
                  <div style="font-size:13px;font-weight:700">{{ accountName(msg.draftTransfer.fromAccountId) }} ➔ {{ accountName(msg.draftTransfer.toAccountId) }}</div>
                  <div style="font-size:15px;font-weight:800;color:var(--primary,#3b82f6)">¥{{ fmtMoney(msg.draftTransfer.amount) }}</div>
                </div>
              </template>
              <div v-else class="cb-card-foot">
                <button type="button" class="cb-btn" disabled>已取消</button>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'account_confirm_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-card-title" style="display:flex;align-items:center;gap:6px">
                <svg v-if="msg.status === 'confirmed'" width="15" height="15" fill="none" stroke="#10b981" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/>
                </svg>
                <svg v-else-if="msg.status === 'pending'" width="15" height="15" fill="none" stroke="var(--primary,#3b82f6)" stroke-width="2.4" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>
                </svg>
                <span>{{ msg.status === 'confirmed' ? '账户已创建' : (msg.status === 'cancelled' ? '已取消创建账户' : '确认创建账户') }}</span>
              </div>

              <!-- 待确认：完整可编辑表单 -->
              <template v-if="msg.status === 'pending'">
                <div class="cb-acc-form">
                  <div>
                    <div class="cb-acc-label-row"><span>账户名称</span></div>
                    <input
                      type="text"
                      :data-cb-acc-name="msg.cardUid"
                      v-model="msg.draftAccount.name"
                      @input="msg.nameError = ''; msg.validationError = '';"
                      :class="{ 'cb-input-err': msg.nameError || (msg.validationError && !msg.draftAccount.name.trim()) }"
                      placeholder="请输入账户名称，如：工行储蓄卡"
                    />
                    <div v-if="msg.nameError" class="cb-acc-err" style="margin-top:4px">
                      <app-icon name="alert" :size="12"></app-icon> {{ msg.nameError }}
                    </div>
                  </div>

                  <div>
                    <div class="cb-acc-label-row">
                      <span>账户类型</span>
                      <span v-if="!msg.draftAccount.type" class="cb-acc-tip-orange"><app-icon name="alert" :size="11"></app-icon> 请选择账户类型</span>
                    </div>
                    <div class="cb-type-pills">
                      <button
                        v-for="opt in ACCOUNT_TYPE_OPTIONS"
                        :key="opt.value"
                        type="button"
                        class="cb-type-pill"
                        :class="{ 'cb-selected': msg.draftAccount.type === opt.value }"
                        @click="selectDraftAccountType(msg, opt.value)"
                      >
                        <img v-if="accIcon({ icon: opt.icon })" :src="accIcon({ icon: opt.icon })" style="width:15px;height:15px;object-fit:contain" alt="">
                        <span v-else>{{ opt.icon }}</span>
                        <span>{{ opt.label }}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div class="cb-acc-label-row"><span>账户图标</span></div>
                    <div class="cb-icon-strip">
                      <button
                        v-for="item in resolvedIconOptions"
                        :key="item.icon"
                        type="button"
                        class="cb-icon-btn"
                        :class="{ 'cb-selected': msg.draftAccount.icon === item.icon }"
                        :title="item.label"
                        @click="selectDraftAccountIcon(msg, item.icon)"
                      >
                        <img v-if="iconOptImg(item)" :src="iconOptImg(item)" :alt="item.label" />
                        <span v-else>{{ item.icon }}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div class="cb-acc-label-row"><span>归属母账户</span></div>
                    <select v-model="msg.draftAccount.parentId" @change="onDraftParentChange(msg)">
                      <option value="">无（作为独立主账户）</option>
                      <option v-for="p in primaryAccounts" :key="p.id" :value="p.id">{{ p.name }}</option>
                    </select>
                  </div>

                  <template v-if="msg.draftAccount.type === 'credit'">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                      <div>
                        <div class="cb-acc-label-row"><span>总额度 (¥，选填)</span></div>
                        <input
                          type="number"
                          step="100"
                          min="0"
                          inputmode="decimal"
                          v-model.number="msg.draftAccount.creditLimit"
                          placeholder="如：50000"
                        />
                      </div>
                      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
                        <div>
                          <div class="cb-acc-label-row"><span>账单日 (选填)</span></div>
                          <input type="number" min="1" max="31" inputmode="numeric" v-model.number="msg.draftAccount.billingDay" placeholder="5" />
                        </div>
                        <div>
                          <div class="cb-acc-label-row"><span>还款日 (选填)</span></div>
                          <input type="number" min="1" max="31" inputmode="numeric" v-model.number="msg.draftAccount.repaymentDay" placeholder="23" />
                        </div>
                      </div>
                    </div>
                    <div v-if="msg.draftAccount.creditInitMode === 'zero'" style="padding:8px 10px;border-radius:8px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);font-size:11.5px;line-height:1.5">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                        <span style="font-weight:700;color:#059669;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;">
                          <app-icon name="check-circle" :size="12"></app-icon>
                          <span>新卡默认 ¥0 起步</span>
                          <button type="button" @click="msg.draftAccount.showZeroHint = !msg.draftAccount.showZeroHint" style="border:none;background:transparent;padding:0 2px;font-size:10.5px;font-weight:700;color:#64748b;cursor:pointer;">{{ msg.draftAccount.showZeroHint ? '收起 ▴' : '说明 ▾' }}</button>
                        </span>
                        <button type="button" @click="msg.draftAccount.creditInitMode = 'custom'" style="border:none;background:transparent;padding:0;font-size:10.5px;color:#64748b;text-decoration:underline;cursor:pointer;white-space:nowrap;">我有旧账未还？</button>
                      </div>
                      <div v-if="msg.draftAccount.showZeroHint" style="color:#64748b;margin-top:4px;font-size:11px">信用卡初始为 ¥0，还清所有欠款后也会回到 ¥0（还超才会变成多还余钱）。</div>
                    </div>
                    <div v-else>
                      <div class="cb-acc-label-row" style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                        <span>{{ msg.draftAccount.creditBalanceMode === 'overpay' ? '多还余钱 / 溢缴 (¥)' : '当前待还欠款 (¥)' }}</span>
                        <span style="display:inline-flex;gap:8px;align-items:center">
                          <button type="button" @click="msg.draftAccount.creditInitMode = 'zero'; msg.draftAccount.creditBalanceMode = 'debt'; msg.draftAccount.balance = 0;" style="border:none;background:transparent;padding:0;font-size:10.5px;color:#059669;text-decoration:underline;cursor:pointer">改回 ¥0</button>
                          <button v-if="msg.draftAccount.creditBalanceMode === 'debt'" type="button" @click="switchDraftCreditToOverpay(msg)" style="border:none;background:transparent;padding:0;font-size:10.5px;color:#64748b;text-decoration:underline;cursor:pointer">多还了？(溢缴)</button>
                          <button v-else type="button" @click="msg.draftAccount.creditBalanceMode = 'debt'" style="border:none;background:transparent;padding:0;font-size:10.5px;color:#3b82f6;text-decoration:underline;cursor:pointer">切回欠款</button>
                        </span>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        inputmode="decimal"
                        v-model.number="msg.draftAccount.balance"
                        :placeholder="msg.draftAccount.creditBalanceMode === 'overpay' ? '0.00（填多还出来的余钱）' : '0.00（填待还正数，还清或新卡为 0）'"
                      />
                    </div>
                  </template>
                  <div v-else>
                    <div class="cb-acc-label-row"><span>初始余额 (¥)</span></div>
                    <input
                      type="number"
                      step="0.01"
                      inputmode="decimal"
                      v-model.number="msg.draftAccount.balance"
                      placeholder="0.00"
                    />
                  </div>

                  <div v-if="msg.draftAccount.type === 'receivable' || msg.draftAccount.type === 'payable'" style="display:flex;flex-direction:column;gap:8px">
                    <div>
                      <div class="cb-acc-label-row" style="display:flex;align-items:center;justify-content:space-between">
                        <span><img :src="msg.draftAccount.type === 'payable' ? 'icons/category/私借欠款.png' : 'icons/category/借出应收.png'" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;margin-right:3px;" alt="">{{ msg.draftAccount.type === 'payable' ? '债权人 (选填)' : '借款对象 (选填)' }}</span>
                        <span :style="msg.draftAccount.type === 'payable' ? 'padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:700;background:rgba(239,68,68,0.12);color:#dc2626' : 'padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:700;background:rgba(14,165,233,0.12);color:#0284c7'">{{ msg.draftAccount.type === 'payable' ? '计入负债' : '计入资产' }}</span>
                      </div>
                      <input
                        type="text"
                        v-model="msg.draftAccount.counterparty"
                        :placeholder="msg.draftAccount.type === 'payable' ? '如：朋友老张、亲戚' : '如：朋友小王、老李、公司'"
                      />
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:end">
                      <div>
                        <div class="cb-acc-label-row" style="height:22px;display:flex;align-items:center;margin-bottom:4px"><span>{{ msg.draftAccount.type === 'payable' ? '借入日期' : '借出日期' }}</span></div>
                        <input type="date" v-model="msg.draftAccount.lendDate" style="height:36px;box-sizing:border-box" />
                      </div>
                      <div>
                        <div class="cb-acc-label-row" style="height:22px;display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
                          <span>约定还款日</span>
                          <div style="display:inline-flex;background:#f1f5f9;border-radius:6px;padding:1px;gap:2px">
                            <button type="button" @click="msg.draftAccount.dueDateMode = 'pending'; msg.draftAccount.dueDate = ''" :style="msg.draftAccount.dueDateMode === 'pending' ? 'border:none;border-radius:4px;padding:1px 6px;font-size:10px;font-weight:700;cursor:pointer;background:#3b82f6;color:#fff' : 'border:none;border-radius:4px;padding:1px 6px;font-size:10px;font-weight:600;cursor:pointer;background:transparent;color:#64748b'">待定</button>
                            <button type="button" @click="msg.draftAccount.dueDateMode = 'date'" :style="msg.draftAccount.dueDateMode === 'date' ? 'border:none;border-radius:4px;padding:1px 6px;font-size:10px;font-weight:700;cursor:pointer;background:#3b82f6;color:#fff' : 'border:none;border-radius:4px;padding:1px 6px;font-size:10px;font-weight:600;cursor:pointer;background:transparent;color:#64748b'">指定</button>
                          </div>
                        </div>
                        <input v-if="msg.draftAccount.dueDateMode === 'date'" type="date" v-model="msg.draftAccount.dueDate" :min="msg.draftAccount.lendDate || ''" style="height:36px;box-sizing:border-box" />
                        <div v-else @click="msg.draftAccount.dueDateMode = 'date'" style="height:36px;box-sizing:border-box;display:flex;align-items:center;padding:0 10px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;color:#94a3b8;font-size:12px;cursor:pointer">待定（点此指定）</div>
                      </div>
                    </div>
                    <div>
                      <div class="cb-acc-label-row"><span>约定年利率 % (选填，0=无息)</span></div>
                      <input type="number" step="0.01" min="0" max="100" v-model="msg.draftAccount.annualRate" placeholder="如：6（代表年利率 6%）" />
                    </div>
                    <div v-if="Number(msg.draftAccount.annualRate) > 0 && Math.abs(Number(msg.draftAccount.balance) || 0) > 0" style="font-size:11px;color:#475569;background:#f8fafc;padding:6px 8px;border-radius:8px;line-height:1.5">
                      <template v-for="info in [calcLoanInterestHelper(msg.draftAccount.balance, msg.draftAccount.annualRate, msg.draftAccount.lendDate, msg.draftAccount.dueDateMode === 'date' ? msg.draftAccount.dueDate : '')]" :key="1">
                        <div>已借 {{ info.elapsedDays }} 天，已计息 ¥{{ info.accruedInterest.toFixed(2) }}（约 ¥{{ info.dailyInterest.toFixed(2) }}/天）</div>
                        <div v-if="info.termDays !== null && msg.draftAccount.dueDateMode === 'date' && msg.draftAccount.dueDate"><app-icon name="calendar" :size="11"></app-icon> 借期 {{ info.termDays }} 天：到期预计利息 ¥{{ info.expectedInterest.toFixed(2) }} · 本息合计 ¥{{ info.expectedTotal.toFixed(2) }}</div>
                      </template>
                    </div>
                  </div>

                  <!-- 动态资金来源切换：当母账户已有正余额子账户时展示 -->
                  <div v-if="msg.draftAccount.parentId && getPositiveChildAccounts(msg.draftAccount.parentId).length > 0" class="cb-fund-box">
                    <div class="cb-acc-label-row" style="margin-bottom:0">
                      <span>资金来源</span>
                      <span style="font-size:10.5px;color:var(--primary,#3b82f6)">母账户已有子账户</span>
                    </div>
                    <label
                      class="cb-fund-opt"
                      :class="{ 'cb-fund-active': (msg.draftAccount.fundingSource || 'external') === 'external' }"
                    >
                      <input
                        type="radio"
                        :name="'cbFund_' + msg.cardUid"
                        value="external"
                        v-model="msg.draftAccount.fundingSource"
                        style="width:auto;margin:2px 0 0;padding:0"
                      />
                      <div style="flex:1;min-width:0">
                        <div style="font-weight:800;color:var(--text-main,#111)">新增外部资金</div>
                        <div style="font-size:11px;color:var(--text-muted,#666);margin-top:2px">
                          直接新增入账，{{ getParentNameById(msg.draftAccount.parentId) }}总额增加 ¥{{ fmtMoney(msg.draftAccount.balance || 0) }}
                        </div>
                      </div>
                    </label>

                    <label
                      class="cb-fund-opt"
                      :class="{ 'cb-fund-active': msg.draftAccount.fundingSource === 'carve' }"
                    >
                      <input
                        type="radio"
                        :name="'cbFund_' + msg.cardUid"
                        value="carve"
                        v-model="msg.draftAccount.fundingSource"
                        style="width:auto;margin:2px 0 0;padding:0"
                      />
                      <div style="flex:1;min-width:0">
                        <div style="font-weight:800;color:var(--text-main,#111)">从已有子账户划出</div>
                        <div v-if="msg.draftAccount.fundingSource === 'carve'" style="margin-top:6px" @click.stop>
                          <select v-model="msg.draftAccount.deductFromChildId" style="width:100%;height:36px;line-height:normal;font-size:12px;padding:0 8px;background:var(--bg-subtle,#f7f7f7)">
                            <option
                              v-for="sub in getPositiveChildAccounts(msg.draftAccount.parentId)"
                              :key="sub.id"
                              :value="sub.id"
                            >{{ sub.name }} (¥{{ fmtMoney(sub.balance) }})</option>
                          </select>
                          <template v-if="getSelectedDeductChild(msg)">
                            <div
                              v-if="Number(msg.draftAccount.balance || 0) < 0"
                              class="cb-fund-warn"
                            >划出金额不能为负数</div>
                            <div
                              v-else-if="Number(getSelectedDeductChild(msg).balance || 0) < Number(msg.draftAccount.balance || 0)"
                              class="cb-fund-warn"
                            >「{{ getSelectedDeductChild(msg).name }}」余额不足（当前 ¥{{ fmtMoney(getSelectedDeductChild(msg).balance) }}，无法划出 ¥{{ fmtMoney(msg.draftAccount.balance || 0) }}）</div>
                            <div v-else style="font-size:11px;color:#059669;margin-top:4px;line-height:1.45;font-weight:600">
                              将从「{{ getSelectedDeductChild(msg).name }}」扣除 ¥{{ fmtMoney(msg.draftAccount.balance || 0) }}，扣减后剩余 ¥{{ fmtMoney(Number(getSelectedDeductChild(msg).balance || 0) - Number(msg.draftAccount.balance || 0)) }}，{{ getParentNameById(msg.draftAccount.parentId) }}总额保持不变
                            </div>
                          </template>
                        </div>
                      </div>
                    </label>
                  </div>

                  <div>
                    <div class="cb-acc-label-row"><span>卡号尾号 / 备注（选填）</span></div>
                    <input
                      type="text"
                      v-model="msg.draftAccount.notes"
                      placeholder="如：尾号 8888 / 工资卡说明"
                    />
                  </div>

                  <div v-if="msg.validationError && !msg.nameError" class="cb-acc-err">
                    <app-icon name="alert" :size="12" /> {{ msg.validationError }}
                  </div>
                </div>

                <div class="cb-card-foot">
                  <button type="button" class="cb-btn cb-btn-ghost" :disabled="msg.saving" @click="cancelAccountCard(msg)">取消</button>
                  <button type="button" class="cb-btn cb-btn-primary" :disabled="msg.saving" @click="confirmAccountCard(msg)">
                    {{ msg.saving ? '创建中…' : '确认创建' }}
                  </button>
                </div>
              </template>

              <!-- 已确认：锁定为不可编辑的创建成功结果卡片（使用系统 PNG 图标库消除乱码） -->
              <template v-else-if="msg.status === 'confirmed' && msg.resultAccount">
                <div class="cb-acc-created-body">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
                    <div class="cb-acc-created-iconbox">
                      <img v-if="accIcon({ icon: msg.resultAccount.icon, type: msg.resultAccount.accountType, name: msg.resultAccount.name })" :src="accIcon({ icon: msg.resultAccount.icon, type: msg.resultAccount.accountType, name: msg.resultAccount.name })" alt="">
                      <span v-else style="font-size:20px">{{ msg.resultAccount.icon }}</span>
                    </div>
                    <div style="min-width:0;flex:1">
                      <div style="font-size:14px;font-weight:800;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span>{{ msg.resultAccount.parentName ? (msg.resultAccount.parentName + ' - ' + msg.resultAccount.name) : msg.resultAccount.name }}</span>
                        <span class="cb-acc-created-badge">{{ msg.resultAccount.typeLabel }}</span>
                      </div>
                      <div style="font-size:11.5px;color:var(--text-muted,#888);margin-top:3px">
                        <template v-if="msg.resultAccount.parentName">归属母账户：{{ msg.resultAccount.parentName }}</template>
                        <template v-else>独立主账户</template>
                        <template v-if="msg.resultAccount.notes"> · {{ msg.resultAccount.notes }}</template>
                        <template v-if="msg.resultAccount.splitInfoText"> · {{ msg.resultAccount.splitInfoText }}</template>
                      </div>
                    </div>
                  </div>
                  <div style="font-size:15px;font-weight:800;color:var(--primary,#3b82f6);white-space:nowrap">
                    ¥{{ fmtMoney(msg.resultAccount.balance) }}
                  </div>
                </div>
              </template>

              <!-- 已取消 -->
              <div v-else class="cb-card-foot">
                <button type="button" class="cb-btn" disabled>已取消</button>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'recurring_confirm_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-card-title" style="display:flex;align-items:center;gap:6px">
                <span style="display:inline-flex;align-items:center;gap:5px;"><img src="icons/category/常付订阅.png" style="width:15px;height:15px;object-fit:contain;" alt=""> {{ msg.status === 'confirmed' ? '已加入「统计 → 常付」' : (msg.status === 'cancelled' ? '已取消添加常付' : '确认记录常付项目') }}</span>
              </div>

              <template v-if="msg.status === 'pending'">
                <div class="cb-acc-form" @click.stop>
                  <div>
                    <div class="cb-acc-label-row"><span>项目名称</span></div>
                    <input type="text" v-model="msg.draftRecurring.name" placeholder="如：某视频VIP / 房租 / 88VIP年卡" />
                  </div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                    <div>
                      <div class="cb-acc-label-row"><span>扣款周期</span></div>
                      <select v-model="msg.draftRecurring.cycle" @change="msg.draftRecurring.month = msg.draftRecurring.cycle === 'quarterly' ? (((Number(msg.draftRecurring.month) - 1 + 12) % 3) + 1) : msg.draftRecurring.month">
                        <option value="monthly">每月</option>
                        <option value="quarterly">每季</option>
                        <option value="yearly">每年</option>
                      </select>
                    </div>
                    <div>
                      <div class="cb-acc-label-row"><span>支出类型</span></div>
                      <select v-model="msg.draftRecurring.kind">
                        <option value="soft">会员订阅</option>
                        <option value="fixed">刚性开支</option>
                      </select>
                    </div>
                  </div>
                  <div style="display:grid;gap:8px" :style="{ gridTemplateColumns: (msg.draftRecurring.cycle === 'yearly' || msg.draftRecurring.cycle === 'quarterly') ? '1fr 1fr 0.8fr' : '1fr 1fr' }">
                    <div>
                      <div class="cb-acc-label-row"><span>{{ msg.draftRecurring.cycle === 'yearly' ? '每年金额 (¥)' : (msg.draftRecurring.cycle === 'quarterly' ? '每季金额 (¥)' : '每月金额 (¥)') }}</span></div>
                      <input type="number" step="0.01" inputmode="decimal" v-model.number="msg.draftRecurring.amount" placeholder="25.00" />
                    </div>
                    <div v-if="msg.draftRecurring.cycle === 'yearly'">
                      <div class="cb-acc-label-row"><span>月份</span></div>
                      <input type="number" min="1" max="12" v-model.number="msg.draftRecurring.month" placeholder="6" />
                    </div>
                    <div v-else-if="msg.draftRecurring.cycle === 'quarterly'">
                      <div class="cb-acc-label-row"><span>季度月份</span></div>
                      <select v-model.number="msg.draftRecurring.month">
                        <option :value="1">第1月 (1/4/7/10)</option>
                        <option :value="2">第2月 (2/5/8/11)</option>
                        <option :value="3">第3月 (3/6/9/12)</option>
                      </select>
                    </div>
                    <div>
                      <div class="cb-acc-label-row"><span>扣费日</span></div>
                      <input type="number" min="1" max="31" v-model.number="msg.draftRecurring.day" placeholder="15" />
                    </div>
                  </div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                    <div>
                      <div class="cb-acc-label-row"><span>入账分类</span></div>
                      <select v-model="msg.draftRecurring.category">
                        <option v-for="c in EXP" :key="c" :value="c">{{ c }}</option>
                      </select>
                    </div>
                    <div>
                      <div class="cb-acc-label-row"><span>扣款账户</span></div>
                      <select v-model="msg.draftRecurring.accountId">
                        <option value="">默认账户</option>
                        <template v-for="sec in groupedAccountSections" :key="sec.key">
                          <optgroup v-if="sec.isGroup" :label="sec.label">
                            <option v-for="item in sec.items" :key="item.id" :value="item.id">{{ item.label }}</option>
                          </optgroup>
                          <option v-else :value="sec.items[0].id">{{ sec.items[0].label }}</option>
                        </template>
                      </select>
                    </div>
                  </div>
                  <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:8px;background:var(--bg-subtle,#f8fafc);border:1px solid var(--border-subtle,#e5e7eb);font-size:11.5px;cursor:pointer">
                    <span style="font-weight:700;color:var(--text-main,#1e293b)">同时计入本期支出流水</span>
                    <input type="checkbox" v-model="msg.draftRecurring.recordToTx" style="width:15px;height:15px;accent-color:var(--primary,#e11d48)" />
                  </label>
                  <div v-if="msg.validationError" class="cb-acc-err"><app-icon name="alert" :size="12"></app-icon> {{ msg.validationError }}</div>
                </div>
                <div class="cb-card-foot">
                  <button type="button" class="cb-btn cb-btn-ghost" :disabled="msg.saving" @click="cancelRecurringCard(msg)">取消</button>
                  <button type="button" class="cb-btn cb-btn-primary" :disabled="msg.saving" @click="confirmRecurringCard(msg)">
                    {{ msg.saving ? '保存中…' : '确认加入常付' }}
                  </button>
                </div>
              </template>

              <template v-else-if="msg.status === 'confirmed' && msg.resultRecurring">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px 4px">
                  <div>
                    <div style="font-size:14px;font-weight:800">{{ msg.resultRecurring.name }}</div>
                    <div style="font-size:11.5px;color:var(--text-muted,#888);margin-top:2px">
                      {{ msg.resultRecurring.cycle === 'yearly' ? ('每年 ' + (msg.resultRecurring.month || 1) + ' 月 ' + msg.resultRecurring.day + ' 日') : (msg.resultRecurring.cycle === 'quarterly' ? ('每季第' + (((Math.max(1, Number(msg.resultRecurring.month) || 1) - 1) % 3) + 1) + '个月 ' + msg.resultRecurring.day + ' 日') : ('每月 ' + msg.resultRecurring.day + ' 日')) }} · {{ msg.resultRecurring.category }} · {{ msg.resultRecurring.kind === 'fixed' ? '刚性开支' : '会员订阅' }}
                    </div>
                  </div>
                  <div style="font-size:15px;font-weight:800;color:var(--primary,#3b82f6)">¥{{ fmtMoney(msg.resultRecurring.amount) }}{{ msg.resultRecurring.cycle === 'yearly' ? '/年' : (msg.resultRecurring.cycle === 'quarterly' ? '/季' : '/月') }}</div>
                </div>
                <div class="cb-card-foot">
                  <button
                    type="button"
                    class="cb-btn"
                    :class="msg.loggedThisPeriod ? 'cb-btn-ghost' : 'cb-btn-primary'"
                    :disabled="msg.logging || msg.loggedThisPeriod"
                    @click="logRecurringFromButler(msg)"
                  >
                    {{ msg.loggedThisPeriod ? '本期已记入流水' : (msg.logging ? '入账中…' : '一键记入流水') }}
                  </button>
                </div>
              </template>

              <div v-else class="cb-card-foot">
                <button type="button" class="cb-btn" disabled>已取消</button>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'confirm_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-card-title">{{ msg.text }}</div>
              <div
                v-if="msg.status === 'pending' && msg.aaSplitMeta && msg.aaSplitMeta.canSplitByPerson"
                style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px;border-bottom:1px solid var(--border-subtle,#eee);background:var(--bg-subtle,#f8fafc);"
                @click.stop
              >
                <span style="font-size:11px;font-weight:700;color:var(--text-muted,#64748b);white-space:nowrap;">垫付记录方式</span>
                <div style="display:flex;gap:6px;">
                  <button
                    type="button"
                    @click="switchAaSplitMode(msg, 'merged')"
                    style="height:26px;padding:0 9px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid;white-space:nowrap;"
                    :style="msg.aaSplitMeta.mode !== 'per_person' ? 'background:var(--primary,#ea580c);color:#fff;border-color:var(--primary,#ea580c);' : 'background:var(--bg-card,#fff);color:var(--text-secondary,#475569);border-color:var(--border-subtle,#cbd5e1);'"
                  >
                    合并1笔 (¥{{ fmtMoney(msg.aaSplitMeta.advanceAmount) }})
                  </button>
                  <button
                    type="button"
                    @click="switchAaSplitMode(msg, 'per_person')"
                    style="height:26px;padding:0 9px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid;white-space:nowrap;"
                    :style="msg.aaSplitMeta.mode === 'per_person' ? 'background:var(--primary,#ea580c);color:#fff;border-color:var(--primary,#ea580c);' : 'background:var(--bg-card,#fff);color:var(--text-secondary,#475569);border-color:var(--border-subtle,#cbd5e1);'"
                  >
                    按人拆 {{ msg.aaSplitMeta.count - 1 }} 笔
                  </button>
                </div>
              </div>
              <div v-for="(bill, bi) in msg.draftBills" :key="bill.uid" class="cb-bill">
                <div class="cb-bill-main" @click="toggleEdit(msg, bi)">
                  <div class="cb-ico">
                    <img v-if="catImg(bill.category)" :src="catImg(bill.category)" alt="">
                    <span v-else>{{ catEmoji(bill.category) }}</span>
                  </div>
                  <div class="cb-bill-mid">
                    <div class="cb-bill-l1">
                      <span class="cb-tag" :class="bill.type === 'income' ? 'cb-inc' : 'cb-exp'">{{ bill.type === 'income' ? '收入' : '支出' }}</span>
                      <span>{{ bill.category }}</span>
                      <span v-if="bill.type === 'expense' && bill.isReimbursement" class="cb-tag" style="background:rgba(245,158,11,.16);color:#b45309"><img src="icons/category/待报销小账本.png" style="width:11px;height:11px;object-fit:contain;vertical-align:-1px;margin-right:2px;" alt="">待报销</span>
                      <span
                        v-if="bill.book"
                        class="cb-tag"
                        :style="bill.isNewBook ? 'background:rgba(16,185,129,.14);color:#059669;cursor:pointer;' : 'background:rgba(99,102,241,.14);color:#4f46e5;cursor:pointer;'"
                        @click.stop="msg.status === 'pending' && clearBillBook(bill)"
                        :title="msg.status === 'pending' ? '点击取消归入该账本（退回日常）' : ''"
                      ><app-icon name="book" :size="11" /> {{ bill.isNewBook ? '新建:' + bill.book : bill.book }}</span>
                      <span
                        v-for="tg in (bill.tags || [])"
                        :key="'b-tg-' + bill.uid + '-' + tg"
                        class="cb-tag"
                        style="background:rgba(225,29,72,.12);color:var(--primary,#e11d48)"
                      >#{{ tg }}</span>
                      <span v-if="msg.status === 'pending' && bill.routedFromParent" style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:6px;background:rgba(59,130,246,.12);color:var(--primary,#3b82f6)">已自动落至子账户 · 点击切换</span>
                    </div>
                    <div class="cb-bill-l2">{{ accountName(bill.accountId) }} · {{ bill.date }}<template v-if="bill.notes"> · {{ bill.notes }}</template></div>
                    <div v-if="bill.type === 'expense' && workHoursHint(bill.amount)" style="font-size:10.5px;color:#b45309;margin-top:2px;font-weight:600"><img src="icons/category/带薪摸鱼.png" style="width:11px;height:11px;object-fit:contain;vertical-align:-2px;margin-right:2px;" alt="">这笔支出 ≈ {{ workHoursHint(bill.amount) }}</div>
                  </div>
                  <div class="cb-amt" :class="bill.type === 'income' ? 'cb-inc' : 'cb-exp'">{{ bill.type === 'income' ? '+' : '-' }}¥{{ fmtMoney(bill.amount) }}</div>
                  <button v-if="msg.status === 'pending'" class="cb-del" title="删除" @click.stop="removeBill(msg, bi)">×</button>
                </div>

                <div v-if="msg.status === 'pending' && msg.editingIndex === bi" class="cb-edit" @click.stop>
                  <div class="cb-seg cb-full">
                    <button type="button" :class="{ 'cb-on-exp': bill.type === 'expense' }" @click="setType(bill, 'expense')">支出</button>
                    <button type="button" :class="{ 'cb-on-inc': bill.type === 'income' }" @click="setType(bill, 'income')">收入</button>
                  </div>
                  <label>分类
                    <select v-model="bill.category">
                      <option v-for="c in (bill.type === 'income' ? INC : EXP)" :key="c" :value="c">{{ c }}</option>
                    </select>
                  </label>
                  <label>账户
                    <select v-model="bill.accountId" @change="bill.routedFromParent = ''">
                      <option :value="null">纯流水 (不计入资产)</option>
                      <template v-for="sec in groupedAccountSections" :key="sec.key">
                        <optgroup v-if="sec.isGroup" :label="sec.label">
                          <option v-for="item in sec.items" :key="item.id" :value="item.id">{{ item.label }}</option>
                        </optgroup>
                        <option v-else :value="sec.items[0].id">{{ sec.items[0].label }}</option>
                      </template>
                    </select>
                  </label>
                  <label>金额 (¥)<input type="number" step="0.01" min="0" inputmode="decimal" v-model.number="bill.amount"></label>
                  <label>日期<input type="date" v-model="bill.date"></label>
                  <label class="cb-full">备注<input type="text" v-model="bill.notes" placeholder="备注（可选）"></label>
                  <label class="cb-full">专题账本
                    <input type="text" v-model="bill.book" list="cb-book-datalist" placeholder="留空为日常账本，或输入专题账本名" @input="bill.isNewBook = !!(bill.book && !(books || []).includes(bill.book.trim()))">
                    <datalist id="cb-book-datalist">
                      <option v-for="bk in books" :key="'cbk-' + bk" :value="bk"></option>
                    </datalist>
                  </label>
                  <div v-if="(customTxTags && customTxTags.length) || (bill.tags && bill.tags.length)" class="cb-full" style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
                    <span style="font-size:10.5px;color:var(--text-muted,#888);margin-right:2px;">标签:</span>
                    <button
                      v-for="tg in [...new Set([...(customTxTags || []), ...(bill.tags || [])])]"
                      :key="'cb-ed-tg-' + bill.uid + '-' + tg"
                      type="button"
                      class="cb-type-pill"
                      style="padding:2px 8px;font-size:10.5px;"
                      :class="{ 'cb-selected': Array.isArray(bill.tags) && bill.tags.includes(tg) }"
                      @click="bill.tags = Array.isArray(bill.tags) && bill.tags.includes(tg) ? bill.tags.filter(x => x !== tg) : [...(bill.tags || []), tg]"
                    >
                      #{{ tg }}
                    </button>
                  </div>
                  <div v-if="bill.type === 'expense'" class="cb-full" style="display:flex;flex-direction:column;gap:6px;padding:7px 9px;border-radius:8px;background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.24);">
                    <label style="display:flex;flex-direction:row;align-items:center;gap:6px;margin:0;cursor:pointer;font-size:11.5px;font-weight:700;color:#b45309;">
                      <input type="checkbox" v-model="bill.isReimbursement" style="width:14px;height:14px;accent-color:#d97706;margin:0;">
                      <span><img src="icons/category/待报销小账本.png" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;" alt=""> 标记为待报销 / 借出（不计入消费统计）</span>
                    </label>
                    <input v-if="bill.isReimbursement" type="text" v-model="bill.reimbursementTarget" placeholder="对象（如：公司、小王、老李）" style="font-size:11.5px;">
                  </div>
                </div>
              </div>

              <div v-if="msg.status === 'pending'" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px 2px;" @click.stop>
                <label style="display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 10px;border-radius:8px;border:1px dashed var(--border-subtle,#cbd5e1);background:var(--bg-subtle,#f8fafc);color:var(--text-secondary,#475569);font-size:11.5px;font-weight:700;cursor:pointer;margin:0;">
                  <app-icon name="receipt" :size="13"></app-icon>
                  <span>{{ msg.receiptImage ? '重选凭证' : '+ 凭证' }}</span>
                  <input type="file" accept="image/*" style="display:none;" @change="onButlerReceiptSelected($event, msg)" />
                </label>
                <div v-if="msg.receiptImage" style="display:inline-flex;align-items:center;gap:6px;">
                  <img :src="msg.receiptImage" style="width:28px;height:28px;border-radius:6px;object-fit:cover;border:1px solid var(--border-subtle,#cbd5e1);" alt="账单凭证" />
                  <button type="button" @click="clearButlerReceipt(msg)" style="border:none;background:none;color:#ef4444;font-size:12px;font-weight:700;cursor:pointer;padding:0 4px;" title="移除凭证">移除</button>
                </div>
              </div>

              <div class="cb-card-foot">
                <template v-if="msg.status === 'pending'">
                  <button class="cb-btn cb-btn-ghost" :disabled="msg.saving" @click="cancelCard(msg)">取消</button>
                  <button class="cb-btn cb-btn-primary" :disabled="msg.saving || !msg.draftBills.length" @click="confirmCard(msg)">
                    {{ msg.saving ? '入账中…' : '确认入账 (共 ' + msg.draftBills.length + ' 笔)' }}
                  </button>
                </template>
                <button v-else-if="msg.status === 'confirmed'" class="cb-btn" disabled>已成功入账 {{ msg.savedCount }} 笔，账户余额已同步</button>
                <button v-else class="cb-btn" disabled>已取消</button>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'help_menu_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-q-head">
                <div class="cb-card-title" style="padding:0;border:0;margin:0">喵管家 · 你的私人财务管家</div>
                <span class="cb-q-badge">回复 1~10</span>
              </div>
              <div class="cb-q-body">
                <div class="cb-help-desc" style="margin-bottom:8px">你好呀~ 我是你的私人财务管家，记账、查账、管预算和预测未来现金流都可以直接交给我。以下是我能为你做的事情，点选或回复对应数字即可查看详细用法：</div>
                <div class="cb-help-grid">
                  <button v-for="m in msg.modules" :key="m.id" type="button" class="cb-help-item" @click="openHelpDetail(m.id)">
                    <span class="cb-help-num">{{ m.id }}</span>
                    <div class="cb-help-meta">
                      <span class="cb-help-title">{{ m.title }}</span>
                    </div>
                    <span class="cb-help-arrow">›</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'help_detail_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-q-head">
                <div class="cb-card-title" style="padding:0;border:0;margin:0">{{ msg.module.id }}. {{ msg.module.title }}</div>
                <span class="cb-q-badge">功能详情</span>
              </div>
              <div class="cb-q-body">
                <div class="cb-help-desc">{{ msg.module.detailDesc }}</div>
                <div class="cb-help-hint">点击下方示例词条可直接试一试：</div>
                <div class="cb-prompt-wrap">
                  <button v-for="p in msg.module.prompts" :key="p" type="button" class="cb-prompt-pill" @click="trySamplePrompt(p)">{{ p }}</button>
                </div>
              </div>
              <div class="cb-card-foot" style="border-top:1px solid var(--border-subtle,#f0f0f0)">
                <button type="button" class="cb-btn cb-btn-ghost" @click="openHelpMenu">返回 10 项能力目录</button>
              </div>
            </div>
          </div>

          <div v-else-if="msg.type === 'guess_card'" class="cb-row cb-cat">
            <img class="cb-ava" :src="AVATAR" alt="">
            <div class="cb-card">
              <div class="cb-q-head">
                <div class="cb-card-title" style="padding:0;border:0;margin:0">{{ msg.headline }}</div>
              </div>
              <div class="cb-q-body">
                <div class="cb-help-hint" style="margin-top:0">点击下方示例可直接发送，或查看全部功能：</div>
                <div class="cb-prompt-wrap">
                  <button v-for="p in msg.prompts" :key="p" type="button" class="cb-prompt-pill" @click="trySamplePrompt(p)">{{ p }}</button>
                </div>
              </div>
              <div class="cb-card-foot" style="border-top:1px solid var(--border-subtle,#f0f0f0)">
                <button type="button" class="cb-btn cb-btn-primary" @click="openHelpMenu">查看全部 10 项能力</button>
                <button type="button" class="cb-btn cb-btn-ghost" style="flex:1" :disabled="msg.dismissed" @click="dismissGuessCard(msg)">
                  {{ msg.dismissed ? '已记录反馈' : '都不是我想要的' }}
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>

      <div class="cb-chips">
        <button v-for="acc in favAccounts" :key="acc.id" class="cb-chip" :class="{ 'cb-active': sameId(activeAccountId, acc.id) }" @click="pickAccount(acc.id)">
          <img v-if="accIcon(acc)" :src="accIcon(acc)" alt=""><span>{{ accountHierarchyName(acc) }}</span>
        </button>
        <button class="cb-chip" :class="{ 'cb-active': activeAccountId === null }" @click="pickAccount(null)"><span><app-icon name="zap" :size="12" /> 纯流水</span></button>
        <button class="cb-chip" :class="{ 'cb-active': !!otherActive }" @click.stop="showPicker = true">
          <template v-if="otherActive"><img v-if="accIcon(otherActive)" :src="accIcon(otherActive)" alt=""><span>{{ accountHierarchyName(otherActive) }} ▾</span></template>
          <span v-else>+ 其他账户</span>
        </button>
      </div>

      <div v-if="(showButlerTagBar || (input && input.includes('#'))) && customTxTags && customTxTags.length" class="cb-quick" style="padding-top:4px;padding-bottom:4px;border-top:1px dashed var(--border-subtle,#eee);">
        <span style="font-size:10.5px;color:var(--text-muted,#888);white-space:nowrap;flex-shrink:0;">插入标签:</span>
        <button
          v-for="tg in customTxTags"
          :key="'cb-q-tg-' + tg"
          type="button"
          class="cb-chip"
          style="padding:3px 9px;font-size:11px;"
          @click="insertButlerTag(tg)"
        >
          #{{ tg }}
        </button>
      </div>

      <div class="cb-input">
        <button type="button" class="cb-mic" :class="{ 'cb-listening': isListening }" :title="isListening ? '正在听喵...' : '语音记账'" @click="toggleVoice"><app-icon name="mic" :size="17" /></button>
        <button type="button" class="cb-mic" :style="showButlerTagBar ? 'color:var(--primary,#e11d48)' : ''" title="插入 #标签" @click="showButlerTagBar = !showButlerTagBar"><app-icon name="tag" :size="16" /></button>
        <textarea ref="inputEl" v-model="input" rows="1" placeholder="" @focus="onInputFocus" @keydown="onKeydown"></textarea>
        <button class="cb-send" :disabled="!input.trim()" @click="send">发送</button>
      </div>

      <div v-if="showPicker" class="cb-picker-mask" @click.stop.self="showPicker = false">
        <div class="cb-picker">
          <div class="cb-picker-title"><span>选择账户 · 自定义常用 ({{ favAccounts.length }}/3)</span><button class="cb-close" @click="showPicker = false">×</button></div>
          <div class="cb-picker-tip">点击左侧切换当前入账账户；右侧勾选「常用」自定义输入框上方前 3 个常用账户（母账户仅作归类不可直接入账）</div>
          <div class="cb-pick" :class="{ 'cb-active': activeAccountId === null }" @click="pickAccount(null)">
            <span style="width:28px;display:inline-flex;align-items:center;justify-content:center;color:var(--primary,#3b82f6)"><app-icon name="zap" :size="20" /></span>
            <div class="cb-pick-name">纯流水 (不计入资产)</div>
          </div>
          <div v-for="acc in leafAccounts" :key="acc.id" class="cb-pick" :class="{ 'cb-active': sameId(activeAccountId, acc.id) }" @click="pickAccount(acc.id)">
            <img v-if="accIcon(acc)" :src="accIcon(acc)" alt="">
            <div style="flex:1;min-width:0">
              <div class="cb-pick-name">{{ accountHierarchyName(acc) }}</div>
              <div class="cb-pick-bal">余额 ¥{{ fmtMoney(acc.balance) }}</div>
            </div>
            <label class="cb-check" :class="{ 'cb-checked': isFav(acc.id) }" @click.stop>
              <input type="checkbox" :checked="isFav(acc.id)" @change="toggleFav(acc)">
              <span>常用</span>
            </label>
          </div>
          <div v-if="!leafAccounts.length" class="cb-picker-tip">还没有可用子账户或独立账户喵，可先用「纯流水」记账~</div>
        </div>
      </div>

      <!-- 全场景重名冲突防重与分流引导弹窗（A1 已有子账户母账户 / A2 独立同名账户 / B 同名子账户） -->
      <div v-if="duplicateConfirmModal.visible" class="cb-acc-modal-mask" @click.self="dismissDuplicateModalForRename">
        <div class="cb-acc-modal">
          <div class="cb-acc-modal-head">
            <div class="cb-acc-modal-title">
              <template v-if="duplicateConfirmModal.kind === 'A1'">「{{ duplicateConfirmModal.fullDisplayName }}」已包含子账户</template>
              <template v-else-if="duplicateConfirmModal.kind === 'A2'">已存在独立账户「{{ duplicateConfirmModal.fullDisplayName }}」</template>
              <template v-else>已存在同名子账户「{{ duplicateConfirmModal.fullDisplayName }}」</template>
            </div>
            <button type="button" class="cb-close" @click="dismissDuplicateModalForRename">×</button>
          </div>

          <div style="font-size:12.5px;line-height:1.6;background:var(--bg-subtle,#f7f7f7);padding:10px 12px;border-radius:12px;margin-bottom:12px">
            <template v-if="duplicateConfirmModal.kind === 'A1'">
              「<strong>{{ duplicateConfirmModal.fullDisplayName }}</strong>」下已有子账户，金额由子账户自动汇总。本次
              <strong style="color:var(--primary,#3b82f6)">¥{{ fmtMoney(duplicateConfirmModal.addBalance) }}</strong>
              只能作为子账户存入，请选择：
            </template>
            <template v-else>
              当前「<strong>{{ duplicateConfirmModal.fullDisplayName }}</strong>」余额为
              <strong style="color:var(--primary,#3b82f6)">¥{{ fmtMoney(duplicateConfirmModal.oldBalance) }}</strong>。
              请选择本次 <strong style="color:var(--primary,#3b82f6)">¥{{ fmtMoney(duplicateConfirmModal.addBalance) }}</strong> 的处理方式：
            </template>
          </div>

          <div v-if="duplicateConfirmModal.subValidationError" class="cb-acc-err" style="margin-bottom:10px">
            {{ duplicateConfirmModal.subValidationError }}
          </div>

          <!-- 分支 A1 -->
          <template v-if="duplicateConfirmModal.kind === 'A1'">
            <div class="cb-radio-card cb-radio-active" style="cursor:default">
              <div style="font-size:13px;font-weight:800;margin-bottom:6px">1. 作为「{{ duplicateConfirmModal.fullDisplayName }}」的新子账户存入（推荐）</div>
              <div style="display:flex;gap:6px;align-items:center">
                <input type="text" v-model="duplicateConfirmModal.newSubName" placeholder="子账户名称，如：存款" style="flex:1;height:36px;box-sizing:border-box;line-height:normal;padding:0 9px;border-radius:8px;border:1px solid var(--border-subtle,#ddd);background:var(--bg-card,#fff);font-size:13px" />
                <button type="button" class="cb-btn cb-btn-primary" style="flex:0 0 auto;padding:8px 12px" :disabled="duplicateConfirmModal.saving" @click="resolveA1CreateSubAccount">
                  确认存入
                </button>
              </div>
            </div>

            <div class="cb-radio-card" style="cursor:default">
              <div style="font-size:13px;font-weight:800;margin-bottom:6px">2. 并入已有子账户</div>
              <div style="display:flex;gap:6px;align-items:center">
                <select v-model="duplicateConfirmModal.selectedChildId" style="flex:1;height:36px;box-sizing:border-box;line-height:normal;padding:0 9px;border-radius:8px;border:1px solid var(--border-subtle,#ddd);background:var(--bg-card,#fff);font-size:13px">
                  <option v-for="c in duplicateConfirmModal.children" :key="c.id" :value="c.id">{{ c.name }} (¥{{ fmtMoney(c.balance) }})</option>
                </select>
                <button type="button" class="cb-btn cb-btn-primary" style="flex:0 0 auto;padding:8px 12px" :disabled="duplicateConfirmModal.saving || !duplicateConfirmModal.selectedChildId" @click="resolveA1MergeExistingChild">
                  确认并入
                </button>
              </div>
            </div>

            <button type="button" class="cb-btn cb-btn-ghost" style="width:100%" :disabled="duplicateConfirmModal.saving" @click="dismissDuplicateModalForRename">
              3. 改名新建独立账户
            </button>
          </template>

          <!-- 分支 A2 -->
          <template v-else-if="duplicateConfirmModal.kind === 'A2'">
            <div style="display:flex;flex-direction:column;gap:8px">
              <button type="button" class="cb-btn cb-btn-primary" :disabled="duplicateConfirmModal.saving" @click="resolveDuplicateMerge">
                {{ duplicateConfirmModal.saving ? '合并中…' : '直接合并余额（合并后 ¥' + fmtMoney(duplicateConfirmModal.mergedBalance) + '）' }}
              </button>
              <button type="button" class="cb-btn cb-btn-ghost" style="background:rgba(59,130,246,.1);color:var(--primary,#3b82f6)" :disabled="duplicateConfirmModal.saving" @click="resolveA2ConvertToSubAccount">
                转为子账户归入「{{ duplicateConfirmModal.fullDisplayName }}」名下
              </button>
              <button type="button" class="cb-btn cb-btn-ghost" :disabled="duplicateConfirmModal.saving" @click="dismissDuplicateModalForRename">
                改名新建独立账户
              </button>
            </div>
          </template>

          <!-- 分支 B -->
          <template v-else>
            <div style="display:flex;flex-direction:column;gap:8px">
              <button type="button" class="cb-btn cb-btn-primary" :disabled="duplicateConfirmModal.saving" @click="resolveDuplicateMerge">
                {{ duplicateConfirmModal.saving ? '合并中…' : '直接合并余额（合并后 ¥' + fmtMoney(duplicateConfirmModal.mergedBalance) + '）' }}
              </button>
              <button type="button" class="cb-btn cb-btn-ghost" :disabled="duplicateConfirmModal.saving" @click="dismissDuplicateModalForRename">
                修改名称新建
              </button>
            </div>
          </template>
        </div>
      </div>

      <!-- 首次添加子账户时，原余额处理确认弹窗（选项1 从原余额拆出 / 选项2 新增保留 / 选项3 全部并入） -->
      <div v-if="migrationConfirmModal.visible" class="cb-acc-modal-mask" @click.self="dismissMigrationModal">
        <div class="cb-acc-modal" style="max-height:85vh;overflow-y:auto">
          <div class="cb-acc-modal-head">
            <div class="cb-acc-modal-title">如何处理「{{ migrationConfirmModal.parentName }}」原有的 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }}？</div>
            <button type="button" class="cb-close" @click="dismissMigrationModal">×</button>
          </div>
          <div style="font-size:12.5px;line-height:1.55;color:var(--text-muted,#666);margin-bottom:10px">
            添加子账户后，「{{ migrationConfirmModal.parentName }}」将自动统计所有子账户总额。请选择原有金额的记录方式：
          </div>

          <!-- 选项 1（当 oldBalance > 0 且 oldBalance >= newBalance 时展示并默认选中）：从原余额中拆出（推荐） -->
          <div
            v-if="canCarveMigration(migrationConfirmModal)"
            class="cb-radio-card"
            :class="{ 'cb-radio-active': migrationConfirmModal.mode === 'carve' }"
            @click="migrationConfirmModal.mode = 'carve'"
          >
            <div class="cb-radio-head">
              <input type="radio" name="cbMigrateMode" value="carve" v-model="migrationConfirmModal.mode" />
              <span>从原 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }} 中拆出（推荐）</span>
            </div>
            <div class="cb-radio-desc">
              <template v-if="migrationCarveRemainder(migrationConfirmModal) > 0">
                从原有的 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }} 中划出 ¥{{ fmtMoney(migrationConfirmModal.newBalance) }} 给「{{ migrationConfirmModal.newChildName }}」，剩余 ¥{{ fmtMoney(migrationCarveRemainder(migrationConfirmModal)) }} 保留为独立子账户，{{ migrationConfirmModal.parentName }}总额保持 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }} 不变。
              </template>
              <template v-else>
                从原有的 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }} 中划出全部给「{{ migrationConfirmModal.newChildName }}」，剩余 ¥0.00，确认后将仅创建「{{ migrationConfirmModal.newChildName }}」，{{ migrationConfirmModal.parentName }}总额保持 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }} 不变。
              </template>
            </div>
            <div v-if="migrationConfirmModal.mode === 'carve' && migrationCarveRemainder(migrationConfirmModal) > 0" class="cb-radio-subform" @click.stop>
              <label>剩余余额子账户名称
                <input type="text" v-model="migrationConfirmModal.legacyName" placeholder="存款" />
              </label>
              <label>账户类型
                <select v-model="migrationConfirmModal.legacyType">
                  <option v-for="opt in ACCOUNT_TYPE_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                </select>
              </label>
            </div>
          </div>

          <!-- 选项 2：作为新增资金，原余额单独保留 -->
          <div
            class="cb-radio-card"
            :class="{ 'cb-radio-active': migrationConfirmModal.mode === 'split' }"
            @click="migrationConfirmModal.mode = 'split'"
          >
            <div class="cb-radio-head">
              <input type="radio" name="cbMigrateMode" value="split" v-model="migrationConfirmModal.mode" />
              <span>作为新增资金，原 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }} 单独保留</span>
            </div>
            <div class="cb-radio-desc">
              原有的 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }} 单独算作一个子账户，与新建的「{{ migrationConfirmModal.newChildName }} (¥{{ fmtMoney(migrationConfirmModal.newBalance) }})」分开记录，{{ migrationConfirmModal.parentName }}总额变为 ¥{{ fmtMoney(migrationConfirmModal.oldBalance + migrationConfirmModal.newBalance) }}。
            </div>
            <div v-if="migrationConfirmModal.mode === 'split'" class="cb-radio-subform" @click.stop>
              <label>原余额子账户名称
                <input type="text" v-model="migrationConfirmModal.legacyName" placeholder="存款" />
              </label>
              <label>账户类型
                <select v-model="migrationConfirmModal.legacyType">
                  <option v-for="opt in ACCOUNT_TYPE_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                </select>
              </label>
            </div>
          </div>

          <!-- 选项 3：全部并入新建子账户 -->
          <div
            class="cb-radio-card"
            :class="{ 'cb-radio-active': migrationConfirmModal.mode === 'merge' }"
            @click="migrationConfirmModal.mode = 'merge'"
          >
            <div class="cb-radio-head">
              <input type="radio" name="cbMigrateMode" value="merge" v-model="migrationConfirmModal.mode" />
              <span>全部并入新建的「{{ migrationConfirmModal.newChildName }}」</span>
            </div>
            <div class="cb-radio-desc">
              原有的 ¥{{ fmtMoney(migrationConfirmModal.oldBalance) }} 直接加进「{{ migrationConfirmModal.newChildName }}」里，合并后「{{ migrationConfirmModal.newChildName }}」余额为 ¥{{ fmtMoney(migrationConfirmModal.oldBalance + migrationConfirmModal.newBalance) }}。
            </div>
          </div>

          <div v-if="migrationConfirmModal.validationError" class="cb-acc-err" style="margin-bottom:8px">
            {{ migrationConfirmModal.validationError }}
          </div>

          <div style="display:flex;gap:8px;margin-top:12px">
            <button type="button" class="cb-btn cb-btn-ghost" :disabled="migrationConfirmModal.saving" @click="dismissMigrationModal">取消</button>
            <button type="button" class="cb-btn cb-btn-primary" :disabled="migrationConfirmModal.saving" @click="resolveMigrationConfirm">
              {{ migrationConfirmModal.saving ? '处理中…' : '确认' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 查账分享图生成预览浮层 -->
      <div v-if="sharePreview.visible" class="cb-acc-modal-mask" @click.self="closeShareCard">
        <div class="cb-acc-modal" style="max-width:360px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <div style="font-size:14px;font-weight:800"><app-icon name="camera" :size="15" /> 分享账单战报</div>
            <button type="button" @click="closeShareCard" style="border:none;background:none;font-size:17px;cursor:pointer;color:var(--text-muted,#888)">✕</button>
          </div>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;margin-bottom:8px;cursor:pointer">
            <input type="checkbox" v-model="sharePreview.hideAmount" @change="redrawShareCard" style="accent-color:#e11d48" />
            <span><app-icon name="lock" :size="13"></app-icon> 脱敏隐藏具体金额</span>
          </label>
          <img :src="sharePreview.dataUrl" alt="分享战报" style="width:100%;border-radius:12px;border:1px solid var(--border-subtle,#eee);display:block" />
          <div style="font-size:11px;color:var(--text-muted,#888);text-align:center;margin:6px 0 8px">手机端可直接长按图片保存，或点击下方分享</div>
          <div style="display:flex;gap:8px">
            <button type="button" class="cb-btn cb-btn-ghost" @click="downloadShareCard"><app-icon name="download" :size="13"></app-icon> 保存图片</button>
            <button type="button" class="cb-btn cb-btn-primary" @click="shareCardToSystem"><app-icon name="upload" :size="13"></app-icon> 分享给好友</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`
  };

    global.CatButler = CatButler;
    return CatButler;
  }

  global.initCatButler = buildCatButlerComponent;
  buildCatButlerComponent();
})(typeof window !== 'undefined' ? window : globalThis);
