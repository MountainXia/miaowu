(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CsvImportModal = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    name: 'CsvImportModal',
    props: {
      visible: { type: Boolean, default: false },
      csvImportState: { type: Object, required: true },
      csvImportPreview: { type: Object, required: true },
      csvPendingGroups: { type: Array, default: () => [] },
      selectedPendingGroupKeys: { type: Array, default: () => [] },
      expenseCategories: { type: Array, default: () => [] },
      incomeCategories: { type: Array, default: () => [] },
      groupedTxAccountSections: { type: Array, default: () => [] },
      formatNumber: { type: Function, required: true }
    },
    emits: [
      'close',
      'execute',
      'select-unassigned',
      'select-all',
      'clear-selection',
      'batch-apply',
      'toggle-selection',
      'set-group-cat',
      'set-all-pure'
    ],
    template: `
      <div v-if="visible" class="modal-backdrop" @click.self="!csvImportState.importing && $emit('close')">
        <div class="modal-box" style="max-width: 520px; max-height: 88vh; display: flex; flex-direction: column;">
          <div class="modal-header" style="margin-bottom: 10px;">
            <div class="modal-title" style="display: flex; align-items: center; gap: 6px;">
              <app-icon name="download" :size="16" />
              <span>{{ csvImportState.sourceType === 'wechat' ? '导入微信支付账单 (CSV)' : (csvImportState.sourceType === 'alipay' ? '导入支付宝回单 (CSV)' : '导入第三方账单 (CSV)') }}</span>
            </div>
            <button class="btn-close" :disabled="csvImportState.importing" @click="$emit('close')">✕</button>
          </div>

          <div style="flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding-right: 2px;">
            <!-- 1. 文件汇总概览 -->
            <div style="padding: 11px 13px; border-radius: 12px; background: var(--bg-subtle); border: 1px solid var(--border-subtle);">
              <div style="font-size: 12.5px; font-weight: 700; color: var(--text-main); display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"><app-icon name="file" :size="13" /> {{ csvImportState.fileName }}</span>
                <span style="font-size: 11px; color: var(--primary); flex-shrink: 0;">{{ csvImportState.dateRange }}</span>
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; font-size: 12px;">
                <span>有效流水：<b>{{ csvImportPreview.newCount }} 笔</b></span>
                <span v-if="csvImportPreview.dupCount > 0" style="color: var(--text-muted);">跳过重复：<b>{{ csvImportPreview.dupCount }} 笔</b></span>
                <span v-if="csvImportPreview.transferCount > 0" style="color: #6366f1;">还款/内部转账：<b>{{ csvImportPreview.transferCount }} 笔</b> (¥{{ formatNumber(csvImportPreview.transferSum) }})</span>
                <span v-if="csvImportState.neutralSkippedCount > 0" style="color: var(--text-muted);">过滤中性：<b>{{ csvImportState.neutralSkippedCount }} 笔</b></span>
                <span style="color: #ef4444;">支出 ¥{{ formatNumber(csvImportPreview.expenseSum) }}</span>
                <span style="color: #10b981;">收入 ¥{{ formatNumber(csvImportPreview.incomeSum) }}</span>
              </div>
              <div v-if="csvImportState.uniqueBooks && csvImportState.uniqueBooks.length > 0" style="margin-top: 6px; font-size: 11px; color: #4f46e5; font-weight: 600;">
                <app-icon name="book" :size="12"></app-icon> 识别到账本：{{ csvImportState.uniqueBooks.join('、') }}（将自动写入「所属账本」，可在流水/统计独立筛选与导出）
              </div>
            </div>

            <!-- 1.5 低置信度待确认聚合区 -->
            <div v-if="csvPendingGroups.length > 0" style="padding: 10px 12px; border-radius: 12px; background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.35);">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap;">
                <span style="font-size: 12px; font-weight: 800; color: #b45309;"><app-icon name="alert" :size="13" /> 待确认商户/好友 ({{ csvPendingGroups.length }} 项)</span>
                <div style="display: flex; align-items: center; gap: 5px;">
                  <button type="button" class="btn-sm" style="padding: 2px 7px; font-size: 10.5px; border-radius: 6px;" @click="$emit('select-unassigned')">选未归类</button>
                  <button type="button" class="btn-sm" style="padding: 2px 7px; font-size: 10.5px; border-radius: 6px;" @click="$emit('select-all')">全选</button>
                  <button v-if="selectedPendingGroupKeys.length > 0" type="button" class="btn-sm" style="padding: 2px 7px; font-size: 10.5px; border-radius: 6px;" @click="$emit('clear-selection')">清空</button>
                </div>
              </div>
              <div v-if="selectedPendingGroupKeys.length > 0" style="margin-bottom: 8px; padding: 7px 9px; border-radius: 9px; background: rgba(249, 115, 22, 0.12); border: 1px solid rgba(249, 115, 22, 0.3); display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11.5px;">
                  <span style="font-weight: 800; color: var(--primary);">已勾 {{ selectedPendingGroupKeys.length }} 项 ➔ 统一设为：</span>
                  <select class="form-select" style="width: 126px; height: 28px; min-height: 28px; font-size: 11px; padding: 0 20px 0 7px;" @change="$event.target.value && $emit('batch-apply', $event.target.value); $event.target.value = ''">
                    <option value="">选择分类批量应用…</option>
                    <option v-for="cat in expenseCategories" :key="cat.name" :value="cat.name">{{ cat.emoji }} {{ cat.name }}</option>
                    <option v-for="cat in incomeCategories" :key="'inc_' + cat.name" :value="cat.name">[收] {{ cat.emoji }} {{ cat.name }}</option>
                  </select>
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 5px;">
                  <button v-for="bcat in ['餐饮美食', '日用百货', '购物消费', '交通出行', '礼金人情']" :key="bcat" type="button" class="btn-sm" style="padding: 2px 8px; font-size: 11px; border-radius: 999px; background: var(--bg-card); font-weight: 600;" @click="$emit('batch-apply', bcat)">
                    {{ bcat }}
                  </button>
                </div>
              </div>
              <div style="display: flex; flex-direction: column; gap: 9px; max-height: 220px; overflow-y: auto;">
                <div v-for="grp in csvPendingGroups" :key="grp.groupKey" style="padding: 8px 10px; border-radius: 10px; background: var(--bg-card); border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 6px;">
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                    <input type="checkbox" :checked="selectedPendingGroupKeys.includes(grp.groupKey)" @change="$emit('toggle-selection', grp.groupKey)" style="width: 16px; height: 16px; accent-color: var(--primary); flex-shrink: 0; cursor: pointer;" />
                    <div style="min-width: 0; flex: 1; cursor: pointer;" @click="$emit('toggle-selection', grp.groupKey)">
                      <div style="font-size: 12px; font-weight: 700; color: var(--text-main); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 4px;">
                        <span style="font-size: 10.5px; padding: 1px 5px; border-radius: 4px; flex-shrink: 0;" :style="{ background: grp.type === 'income' ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.12)', color: grp.type === 'income' ? '#059669' : '#dc2626' }">{{ grp.type === 'income' ? '收' : '支' }}</span>
                        <span style="overflow: hidden; text-overflow: ellipsis;">{{ grp.label }}</span>
                        <span style="font-size: 10px; padding: 1px 6px; border-radius: 999px; flex-shrink: 0; font-weight: 600;" :style="grp.isFriendAction ? 'background: rgba(148,163,184,0.18); color: #475569;' : 'background: rgba(14,165,233,0.12); color: #0284c7;'">
                          {{ grp.isFriendAction ? '仅本次' : '记住商铺' }}
                        </span>
                      </div>
                      <div style="font-size: 10.5px; color: var(--text-muted); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        {{ grp.count }} 笔 · 合计 ¥{{ formatNumber(grp.totalAmount) }}{{ grp.sampleNote ? ' · ' + grp.sampleNote : '' }}
                      </div>
                    </div>
                    <select
                      :value="grp.selectedCat"
                      @change="$emit('set-group-cat', grp.groupKey, $event.target.value)"
                      class="form-select"
                      style="width: 112px; height: 30px; min-height: 30px; font-size: 11.5px; padding: 0 22px 0 7px; flex-shrink: 0;"
                    >
                      <option value="">待确认(默认其他)</option>
                      <option v-for="cat in (grp.type === 'income' ? incomeCategories : expenseCategories)" :key="cat.name" :value="cat.name">{{ cat.emoji }} {{ cat.name }}</option>
                    </select>
                  </div>
                  <div style="display: flex; flex-wrap: wrap; gap: 5px;">
                    <button
                      v-for="sug in grp.suggestions"
                      :key="sug"
                      type="button"
                      class="btn-sm"
                      :style="grp.selectedCat === sug ? 'padding: 2px 8px; font-size: 11px; border-radius: 999px; background: var(--primary); color: #fff; border-color: var(--primary); font-weight: 700;' : 'padding: 2px 8px; font-size: 11px; border-radius: 999px;'"
                      @click="$emit('set-group-cat', grp.groupKey, sug)"
                    >
                      {{ sug }}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. 余额处理模式 -->
            <div style="padding: 10px 12px; border-radius: 12px; background: rgba(59, 130, 246, 0.06); border: 1px solid rgba(59, 130, 246, 0.22);">
              <div style="font-size: 12px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;"><app-icon name="balance" :size="13" /> 余额处理方式</div>
              <label style="display: flex; align-items: flex-start; gap: 8px; cursor: pointer; font-size: 12px; margin-bottom: 6px;">
                <input type="radio" value="skip" v-model="csvImportState.balanceMode" style="margin-top: 2px; accent-color: var(--primary);" />
                <span>
                  <b style="color: var(--primary);">仅补录历史流水，不改动现有账户余额（推荐）</b>
                  <span style="display: block; font-size: 11px; color: var(--text-muted);">适合已填好当前真实余额、只想补齐历史统计/查询的用户</span>
                </span>
              </label>
              <label style="display: flex; align-items: flex-start; gap: 8px; cursor: pointer; font-size: 12px;">
                <input type="radio" value="sync" v-model="csvImportState.balanceMode" style="margin-top: 2px; accent-color: var(--primary);" />
                <span>
                  <b>同步联动账户余额</b>
                  <span style="display: block; font-size: 11px; color: var(--text-muted);">适合全新空账本，导入后按流水自动累加/扣减账户余额</span>
                </span>
              </label>
            </div>

            <!-- 3. 账户映射 -->
            <div v-if="csvImportState.uniqueAccounts.length > 0" style="padding: 10px 12px; border-radius: 12px; background: var(--bg-subtle); border: 1px solid var(--border-subtle);">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap;">
                <span style="font-size: 12px; font-weight: 700; color: var(--text-main);"><app-icon name="bank" :size="13"></app-icon> 账户映射 ({{ csvImportState.uniqueAccounts.length }} 个)</span>
                <button type="button" class="btn-sm" style="padding: 2px 8px; font-size: 11px; border-radius: 999px; color: var(--primary); border-color: var(--primary); font-weight: 700;" @click="$emit('set-all-pure')">
                  <app-icon name="zap" :size="12" /> 全部只记纯流水（不改任何账户）
                </button>
              </div>
              <div style="display: flex; flex-direction: column; gap: 7px;">
                <div v-for="extAcc in csvImportState.uniqueAccounts" :key="extAcc" style="display: flex; align-items: center; gap: 8px;">
                  <span style="flex: 1; min-width: 0; font-size: 12px; color: var(--text-main); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" :title="extAcc">{{ extAcc }}</span>
                  <span style="font-size: 11px; color: var(--text-muted);">➔</span>
                  <select v-model="csvImportState.accountMap[extAcc]" class="form-select" style="width: 54%; height: 32px; min-height: 32px; font-size: 11.5px; padding: 0 24px 0 8px;">
                    <option value="__create__">自动新建「{{ extAcc }}」</option>
                    <option value="__pure__">导入为纯流水（不绑账户）</option>
                    <template v-for="sec in groupedTxAccountSections" :key="sec.key">
                      <optgroup v-if="sec.isGroup" :label="sec.label">
                        <option v-for="acc in sec.items" :key="acc.id" :value="acc.id">归入：{{ acc.label }}</option>
                      </optgroup>
                      <option v-else :value="sec.items[0].id">归入：{{ sec.items[0].label }}</option>
                    </template>
                  </select>
                </div>
              </div>
            </div>

            <!-- 4. 分类映射与备注智能修正 -->
            <div v-if="csvImportState.uniqueCatKeys.length > 0" style="padding: 10px 12px; border-radius: 12px; background: var(--bg-subtle); border: 1px solid var(--border-subtle);">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap;">
                <span style="font-size: 12px; font-weight: 700; color: var(--text-main);"><app-icon name="tag" :size="13"></app-icon> 分类映射 ({{ csvImportState.uniqueCatKeys.length }} 项)</span>
                <label style="display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: var(--primary); font-weight: 600; cursor: pointer;">
                  <input type="checkbox" v-model="csvImportState.smartRefineByNotes" style="accent-color: var(--primary);" />
                  <span>按备注智能修正（如打车➔交通出行、猫粮➔日用百货）</span>
                </label>
              </div>
              <div style="display: flex; flex-direction: column; gap: 7px;">
                <div v-for="ck in csvImportState.uniqueCatKeys" :key="ck.key" style="display: flex; align-items: center; gap: 8px;">
                  <span style="flex: 1; min-width: 0; font-size: 12px; color: var(--text-main); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    <span style="font-size: 10.5px; padding: 1px 5px; border-radius: 4px; margin-right: 4px;" :style="{ background: ck.type === 'income' ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.12)', color: ck.type === 'income' ? '#059669' : '#dc2626' }">
                      {{ ck.type === 'income' ? '收' : '支' }}
                    </span>
                    {{ ck.extCat }}
                  </span>
                  <span style="font-size: 11px; color: var(--text-muted);">➔</span>
                  <select v-model="csvImportState.categoryMap[ck.key]" class="form-select" style="width: 54%; height: 32px; min-height: 32px; font-size: 11.5px; padding: 0 24px 0 8px;">
                    <option v-for="cat in (ck.type === 'income' ? incomeCategories : expenseCategories)" :key="cat.name" :value="cat.name">
                      {{ cat.name }}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <!-- 5. 抽样预览前 5 笔 -->
            <div v-if="csvImportPreview.sampleRows.length > 0" style="padding: 10px 12px; border-radius: 12px; background: var(--bg-card); border: 1px solid var(--border-subtle);">
              <div style="font-size: 11.5px; font-weight: 700; color: var(--text-muted); margin-bottom: 6px;"><app-icon name="eye" :size="12"></app-icon> 预览前 {{ csvImportPreview.sampleRows.length }} 笔解析结果</div>
              <div v-for="(r, idx) in csvImportPreview.sampleRows" :key="idx" style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 5px 0; border-bottom: 1px dashed var(--border-subtle); font-size: 11.5px;">
                <div style="min-width: 0;">
                  <div style="font-weight: 700; color: var(--text-main);">
                    {{ r.targetCat }}
                    <span v-if="r.isDup" style="font-size: 10px; color: var(--text-muted); font-weight: 600;">(重复跳过)</span>
                  </div>
                  <div style="font-size: 10.5px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    {{ r.date }} · {{ r.extAccount || '纯流水' }} · {{ r.finalNotes }}
                  </div>
                </div>
                <div :style="{ color: r.type === 'income' ? '#059669' : '#dc2626', fontWeight: 700, whiteSpace: 'nowrap' }">
                  {{ r.type === 'income' ? '+' : '-' }}¥{{ formatNumber(r.amount) }}
                </div>
              </div>
            </div>

            <!-- 6. 简明导入规则说明 -->
            <div style="padding: 9px 11px; border-radius: 10px; background: var(--bg-subtle); border: 1px dashed var(--border-subtle); font-size: 11px; color: var(--text-muted); line-height: 1.55;">
              <div style="font-weight: 700; color: var(--text-main); margin-bottom: 3px;"><app-icon name="info" :size="12"></app-icon> 导入后说明</div>
              <div>1. <b>防重与余额</b>：按官方单号及流水指纹自动去重；默认「仅补录历史流水」不改现有账户余额，也可点「全部只记纯流水」。</div>
              <div>2. <b>智能归类</b>：商铺选一次分类会永久记住；好友转账/群收款仅本次生效（≤¥30 默认餐饮）；还款自动转为「内部转账」不重复计支出。</div>
              <div>3. <b>随时可撤</b>：24 小时内可在「流水顶部」或「设置 → 数据管理」按批次一键撤销删除本次导入。</div>
            </div>
          </div>

          <div style="display: flex; gap: 10px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border-subtle);">
            <button type="button" class="btn-secondary" style="flex: 1; height: 40px; justify-content: center;" :disabled="csvImportState.importing" @click="$emit('close')">取消</button>
            <button type="button" class="btn-primary" style="flex: 1.5; height: 40px; justify-content: center;" :disabled="csvImportState.importing || csvImportPreview.newCount === 0" @click="$emit('execute')">
              {{ csvImportState.importing ? '正在导入...' : ('确认导入 (' + csvImportPreview.newCount + ' 笔)') }}
            </button>
          </div>
        </div>
      </div>
    `
  };
});
