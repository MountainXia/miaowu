(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root.Vue);
  } else {
    root.TxModals = factory(root.Vue);
  }
})(typeof self !== "undefined" ? self : this, function (Vue) {
  const { ref, computed, toRef, watch, nextTick } = Vue || {};

  return {
    name: "TxModals",
    props: {
      ctx: { type: Object, required: true }
    },
    setup(props) {
      const showMoreOptions = ref(false);
      const showOcrRawDebug = ref(false);
      const amountInputRef = ref(null);
      const openDatePicker = (e) => {
        try {
          if (e && e.target && typeof e.target.showPicker === 'function') {
            e.target.showPicker();
          }
        } catch (_) {}
      };
      const openCatButlerFromTx = () => {
        try {
          if (props.ctx && 'showTxModal' in props.ctx) {
            props.ctx.showTxModal = false;
          }
          nextTick(() => {
            const fab = document.querySelector('.cb-fab');
            if (fab && !document.querySelector('.cb-sheet')) {
              fab.click();
            }
          });
        } catch (_) {}
      };
      const showTxDetailChange = ref(false);
      const newTxTagInput = ref('');
      const handleAddTxTag = () => {
        if (!bindings.addCustomTxTag || !bindings.toggleTxFormTag) return;
        const created = bindings.addCustomTxTag(newTxTagInput.value);
        if (created) {
          const f = bindings.txForm && bindings.txForm.value;
          if (!f || !Array.isArray(f.tags) || !f.tags.includes(created)) {
            bindings.toggleTxFormTag(created);
          }
          newTxTagInput.value = '';
        }
      };
      const bindings = { openDatePicker, showMoreOptions, showOcrRawDebug, amountInputRef, openCatButlerFromTx, newTxTagInput, handleAddTxTag, showTxDetailChange };
      for (const k of Object.keys(props.ctx || {})) {
        bindings[k] = typeof props.ctx[k] === "function" ? props.ctx[k] : toRef(props.ctx, k);
      }
      const moreOptionsSummary = computed ? computed(() => {
        const f = bindings.txForm && bindings.txForm.value;
        if (!f) return '账本 / 标签 / 报销 / 凭证';
        const tags = [];
        if (f.book && String(f.book).trim()) tags.push(String(f.book).trim());
        if (Array.isArray(f.tags) && f.tags.length > 0) tags.push(...f.tags.slice(0, 2).map(t => '#' + t));
        if (f.type === 'expense' && f.isReimbursement) tags.push('待报销');
        if (f.type === 'income' && f.category === '退款返还' && f.refundForTxId) tags.push('退款冲销');
        if (f.accountId && f.type !== 'transfer' && f.syncAccountBalance === false) tags.push('仅补记');
        if (f.receiptImage) tags.push('凭证');
        return tags.length ? `已设：${tags.join(' · ')}` : '账本 / 标签 / 报销 / 凭证';
      }) : ref('账本 / 标签 / 报销 / 凭证');
      bindings.moreOptionsSummary = moreOptionsSummary;
      if (watch && bindings.showTxModal) {
        watch(bindings.showTxModal, (opened) => {
          if (opened) {
            const f = bindings.txForm && bindings.txForm.value;
            showMoreOptions.value = Boolean(f && (
              (f.book && String(f.book).trim()) ||
              f.isReimbursement ||
              f.refundForTxId ||
              f.syncAccountBalance === false ||
              f.receiptImage
            ));
            nextTick(() => {
              setTimeout(() => {
                try {
                  if (amountInputRef.value && typeof amountInputRef.value.focus === 'function') {
                    amountInputRef.value.focus();
                  }
                } catch (_) {}
              }, 60);
            });
          }
        });
      }
      if (watch && bindings.showTxDetailModal) {
        watch(bindings.showTxDetailModal, (opened) => {
          if (opened) {
            showTxDetailChange.value = Boolean(bindings.txAuditMode && bindings.txAuditMode.value);
          }
        });
      }
      return bindings;
    },
    template: `
    <!-- ============================================== -->
    <!-- 弹窗 1: 点击即开记账弹窗                         -->
    <!-- ============================================== -->
    <div v-if="showTxModal" class="modal-backdrop" @click.self="showTxModal = false">
      <div class="modal-box tx-modal-box">
        <div class="modal-header">
          <div class="modal-title">
            <span style="display: inline-flex; align-items: center; gap: 6px;">
              <svg width="18" height="18" fill="none" stroke="var(--primary)" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
              <span>{{ editingTxId ? '编辑账单流水' : '记一笔' }}</span>
            </span>
          </div>
          <button class="btn-close" @click="showTxModal = false">✕</button>
        </div>

        <div class="tx-modal-body">
          <!-- 🐱 自动识别账单提示条 -->
          <div v-if="txAutoBanner" style="margin-bottom: 10px; padding: 8px 12px; border-radius: 10px; background: rgba(245, 158, 11, 0.14); border: 1px solid rgba(245, 158, 11, 0.35); color: var(--text-main); font-size: 12.5px; font-weight: 700; display: flex; align-items: center; gap: 6px;">
            {{ txAutoBanner }}
          </div>

          <!-- 智能识图票据/长图快捷入口 -->
          <div v-if="!editingTxId" style="margin-bottom: 8px;">
            <label for="ocr-file-input" class="btn-ocr-trigger" @click="ocrFileInputRef && (ocrFileInputRef.value = '')">
              <app-icon name="camera" :size="15" /> 智能识图：票据 / 长图批量入账
            </label>
          </div>

          <!-- 喵管家一句话记账快捷提示（中性灰底，不抢主表单） -->
          <div v-if="!editingTxId" style="margin-bottom: 12px; padding: 6px 10px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--text-muted);">
            <span style="display: inline-flex; align-items: center; gap: 6px; min-width: 0;">
              <img src="icons/app-logo.png" style="width: 16px; height: 16px; border-radius: 4px; object-fit: cover; flex-shrink: 0;" alt="" />
              <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">懒得手动填？试试找喵管家一句话记账</span>
            </span>
            <button type="button" @click="openCatButlerFromTx" style="border: none; background: transparent; color: var(--primary); font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; padding: 0;">去记账</button>
          </div>

          <div class="tx-type-tabs">
            <button
              type="button"
              class="tx-type-btn expense"
              :class="{ active: txForm.type === 'expense' }"
              @click="setTxType('expense')"
            >
              支出
            </button>
            <button
              type="button"
              class="tx-type-btn income"
              :class="{ active: txForm.type === 'income' }"
              @click="setTxType('income')"
            >
              收入
            </button>
            <button
              type="button"
              class="tx-type-btn transfer"
              :class="{ active: txForm.type === 'transfer' }"
              @click="setTxType('transfer')"
            >
              内部转账
            </button>
          </div>

          <div class="form-group">
            <label class="form-label">金额 (¥)</label>
            <div class="input-amount-wrapper">
              <span class="input-amount-symbol">¥</span>
              <input
                ref="amountInputRef"
                type="number"
                inputmode="decimal"
                step="0.01"
                v-model.number="txForm.amount"
                @input="triggerHaptic('light')"
                class="form-input amount-input"
                placeholder="0.00"
                autofocus
              />
            </div>
            <div v-if="txForm.type === 'expense' && Number(txForm.amount) > 0 && formatWorkHours(txForm.amount)" style="margin-top: 6px; font-size: 12px; font-weight: 600; color: var(--badge-amber-text, #b45309); background: var(--badge-amber-bg, rgba(245, 158, 11, 0.12)); padding: 4px 10px; border-radius: 8px; display: inline-flex; align-items: center; gap: 4px;">
              <img src="icons/category/带薪摸鱼.png" style="width:14px;height:14px;object-fit:contain;vertical-align:-2px;margin-right:4px;" alt="">这笔支出 ≈ {{ formatWorkHours(txForm.amount) }}
            </div>
          </div>

          <!-- 支出与收入模式：结算账户 与 记账日期 左右对称并排 (minmax(0,1fr))，严格对齐左右边界 -->
          <div v-if="txForm.type !== 'transfer'" style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; width: 100%; box-sizing: border-box;">
            <div class="form-group" style="min-width: 0; width: 100%; box-sizing: border-box;">
              <label class="form-label">结算账户</label>
              <div style="position: relative; display: flex; align-items: center;">
                <span style="position: absolute; left: 10px; pointer-events: none; display: flex; align-items: center; z-index: 1;">
                  <img v-if="getSelectedAccount(txForm.accountId) && getAccountIconImg(getSelectedAccount(txForm.accountId))" :src="getAccountIconImg(getSelectedAccount(txForm.accountId))" class="w-10 h-10 object-contain" style="width: 20px; height: 20px;" alt="" />
                  <img v-else-if="!getSelectedAccount(txForm.accountId) && getCategoryImg('wallet')" :src="getCategoryImg('wallet')" class="w-10 h-10 object-contain" style="width: 20px; height: 20px;" alt="" />
                  <app-icon v-else name="bank" :size="15"></app-icon>
                </span>
                <select v-model="txForm.accountId" class="form-select" style="min-width: 0; width: 100%; height: 36px; min-height: 36px; font-size: 13px; box-sizing: border-box; padding-left: 36px; padding-right: 28px;">
                  <option value="">纯流水 (不计入账户)</option>
                  <template v-for="sec in groupedTxAccountSections" :key="sec.key">
                    <optgroup v-if="sec.isGroup" :label="sec.label">
                      <option v-for="item in sec.items" :key="item.id" :value="item.id">
                        {{ item.label }}
                      </option>
                    </optgroup>
                    <option v-else :value="sec.items[0].id">
                      {{ sec.items[0].label }}
                    </option>
                  </template>
                </select>
              </div>
              <div v-if="getSelectedAccount(txForm.accountId)" style="margin-top: 3px; font-size: 11px; color: var(--text-muted); white-space: nowrap;">
                当前余额：{{ Number(getSelectedAccount(txForm.accountId).balance) < 0 ? '-' : '' }}¥{{ hideAmount ? '•••' : formatNumber(Math.abs(Number(getSelectedAccount(txForm.accountId).balance || 0))) }}
              </div>
            </div>

            <div class="form-group" style="min-width: 0; width: 100%; box-sizing: border-box;">
              <label class="form-label">记账日期</label>
              <input type="date" v-model="txForm.date" @click="openDatePicker" class="form-input form-date-input" style="min-width: 0; width: 100%; height: 36px; min-height: 36px; font-size: 13px; box-sizing: border-box;" />
            </div>
          </div>

          <!-- 内部转账模式：转出账户 与 转入账户 并排，记账日期居其下方整行 -->
          <div v-else style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; width: 100%; box-sizing: border-box;">
            <div class="form-group" style="min-width: 0; width: 100%; box-sizing: border-box;">
              <label class="form-label">转出账户</label>
              <div style="position: relative; display: flex; align-items: center;">
                <span style="position: absolute; left: 10px; pointer-events: none; display: flex; align-items: center; z-index: 1;">
                  <img v-if="getSelectedAccount(txForm.accountId) && getAccountIconImg(getSelectedAccount(txForm.accountId))" :src="getAccountIconImg(getSelectedAccount(txForm.accountId))" class="w-10 h-10 object-contain" style="width: 20px; height: 20px;" alt="" />
                  <app-icon v-else name="bank" :size="15"></app-icon>
                </span>
                <select v-model="txForm.accountId" class="form-select" style="min-width: 0; width: 100%; height: 36px; min-height: 36px; font-size: 13px; box-sizing: border-box; padding-left: 36px; padding-right: 28px;">
                  <template v-for="sec in groupedTxAccountSections" :key="sec.key">
                    <optgroup v-if="sec.isGroup" :label="sec.label">
                      <option v-for="item in sec.items" :key="item.id" :value="item.id">
                        {{ item.label }}
                      </option>
                    </optgroup>
                    <option v-else :value="sec.items[0].id">
                      {{ sec.items[0].label }}
                    </option>
                  </template>
                </select>
              </div>
            </div>

            <div class="form-group" style="min-width: 0; width: 100%; box-sizing: border-box;">
              <label class="form-label">转入账户</label>
              <div style="position: relative; display: flex; align-items: center;">
                <span style="position: absolute; left: 10px; pointer-events: none; display: flex; align-items: center; z-index: 1;">
                  <img v-if="getSelectedAccount(txForm.toAccountId) && getAccountIconImg(getSelectedAccount(txForm.toAccountId))" :src="getAccountIconImg(getSelectedAccount(txForm.toAccountId))" class="w-10 h-10 object-contain" style="width: 20px; height: 20px;" alt="" />
                  <app-icon v-else name="bank" :size="15"></app-icon>
                </span>
                <select v-model="txForm.toAccountId" class="form-select" style="min-width: 0; width: 100%; height: 36px; min-height: 36px; font-size: 13px; box-sizing: border-box; padding-left: 36px; padding-right: 28px;">
                  <template v-for="sec in groupedTxAccountSections" :key="sec.key">
                    <optgroup v-if="sec.isGroup" :label="sec.label">
                      <option v-for="item in sec.items" :key="item.id" :value="item.id" :disabled="item.id === txForm.accountId">
                        {{ item.label }}
                      </option>
                    </optgroup>
                    <option v-else :value="sec.items[0].id" :disabled="sec.items[0].id === txForm.accountId">
                      {{ sec.items[0].label }}
                    </option>
                  </template>
                </select>
              </div>
            </div>

            <div class="form-group" style="grid-column: span 2; min-width: 0; width: 100%; box-sizing: border-box;">
              <label class="form-label">记账日期</label>
              <input type="date" v-model="txForm.date" @click="openDatePicker" class="form-input form-date-input" style="min-width: 0; width: 100%; box-sizing: border-box;" />
            </div>
          </div>

          <!-- 💡 内部转账不计入收支流水说明提示 -->
          <p v-if="txForm.type === 'transfer'" class="text-xs text-gray-400 mt-2" style="font-size: 11.5px; color: var(--text-muted); line-height: 1.5; margin-top: -4px; margin-bottom: 12px; display: flex; align-items: flex-start; gap: 4px;">
            <app-icon name="info" :size="13"></app-icon>
            <span>提示：内部转账仅调整资金分布，不会计入月度/年度收支流水与统计图表。</span>
          </p>

          <div v-if="txForm.type !== 'transfer'" class="form-group">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
              <label class="form-label" style="margin-bottom: 0;">分类选择</label>
              <span style="font-size: 11px; color: var(--text-muted);">已选: <b style="color: var(--primary);">{{ txForm.category }}</b></span>
            </div>
            <div class="cat-grid">
              <button
                v-for="cat in currentCategoryList"
                :key="cat.name"
                type="button"
                class="cat-btn"
                :class="{ active: txForm.category === cat.name }"
                @click="selectTxCategory(cat.name)"
              >
                <img v-if="getCategoryImg(cat.name)" :src="getCategoryImg(cat.name)" class="w-10 h-10 object-contain" :alt="cat.name" />
                <app-icon v-else name="tag" :size="18"></app-icon>
                <span class="cat-title">{{ cat.name }}</span>
              </button>
            </div>
          </div>

          <div class="form-group" style="margin-bottom: 6px;">
            <label class="form-label">备注 (可选)</label>
            <input type="text" v-model="txForm.notes" class="form-input" placeholder="添加补充说明..." />
          </div>

          <!-- 更多选项：统一收拢底部低频功能（专题账本 / 退款抵扣 / 待报销 / 仅补记流水 / 账单凭据） -->
          <div style="margin: 8px 0 4px;">
            <button
              type="button"
              @click="showMoreOptions = !showMoreOptions"
              style="width: 100%; height: 36px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--border-subtle); background: var(--bg-subtle); display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12.5px; font-weight: 700; color: var(--text-main); cursor: pointer;"
            >
              <span style="flex-shrink: 0;">更多选项</span>
              <span style="font-size: 11.5px; color: var(--text-muted); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                {{ moreOptionsSummary }} {{ showMoreOptions ? '▴' : '▾' }}
              </span>
            </button>

            <div v-if="showMoreOptions" style="margin-top: 8px; padding: 10px 12px; border-radius: 12px; background: var(--bg-subtle); border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;">
              <!-- 专题账本 -->
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label" style="margin-bottom: 6px; font-size: 13px; font-weight: 700; color: var(--text-main); display: inline-flex; align-items: center; gap: 6px;">
                  <app-icon name="book" :size="14" /> <span>专题账本 (可选，留空为日常)</span>
                </label>
                <input type="text" v-model="txForm.book" list="tx-book-options" class="form-input" placeholder="如：装修、旅行、养宠（留空即日常账本）" style="height: 36px; font-size: 12px;" />
                <datalist id="tx-book-options">
                  <option v-for="b in availableBooks" :key="b" :value="b"></option>
                </datalist>
              </div>

              <!-- 自定义多标签（Tags） -->
              <div class="form-group" style="margin-bottom: 0; padding-top: 8px; border-top: 1px dashed var(--border-subtle);">
                <label class="form-label" style="margin-bottom: 6px; font-size: 13px; font-weight: 700; color: var(--text-main); display: inline-flex; align-items: center; gap: 6px;">
                  <app-icon name="tag" :size="14" /> <span>自定义标签 (可多选)</span>
                </label>
                <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                  <button
                    v-for="tg in availableTxTags"
                    :key="'modal-tag-' + tg"
                    type="button"
                    class="pill"
                    :class="{ active: Array.isArray(txForm.tags) && txForm.tags.includes(tg) }"
                    style="height: 28px; padding: 0 10px; font-size: 11.5px; margin: 0;"
                    @click="toggleTxFormTag(tg)"
                  >
                    #{{ tg }}
                  </button>
                </div>
                <div style="display: flex; gap: 6px; margin-top: 8px;">
                  <input
                    type="text"
                    v-model="newTxTagInput"
                    class="form-input"
                    placeholder="新建标签（如：成都游、客户招待）"
                    style="height: 32px; font-size: 12px; flex: 1;"
                    @keyup.enter.prevent="handleAddTxTag"
                  />
                  <button
                    type="button"
                    class="btn-sm"
                    style="height: 32px; padding: 0 10px; font-size: 11.5px; font-weight: 700; flex-shrink: 0;"
                    @click="handleAddTxTag"
                  >
                    + 添加
                  </button>
                </div>
              </div>

              <!-- 退款关联冲销原支出（收入且为退款返还时可选） -->
              <div v-if="txForm.type === 'income' && txForm.category === '退款返还'" style="padding-top: 8px; border-top: 1px dashed var(--border-subtle);">
                <label class="form-label" style="margin-bottom: 6px; font-size: 13px; font-weight: 700; color: var(--text-main); display: inline-flex; align-items: center; gap: 6px;">
                  <app-icon name="link" :size="14" /> <span>关联冲销原支出（可选）</span>
                </label>
                <select v-model="txForm.refundForTxId" class="form-select" style="height: 36px; min-height: 36px; font-size: 12px;">
                  <option value="">不关联（普通退款/返现收入）</option>
                  <option v-for="exp in recentExpensesForRefund" :key="exp.id" :value="exp.id">
                    {{ exp.date }} · {{ exp.category }} ¥{{ formatNumber(exp.amount) }}{{ exp.notes ? ' (' + exp.notes + ')' : '' }}
                  </option>
                </select>
                <div style="font-size: 11px; color: var(--text-muted); margin-top: 5px;">
                  抵扣原支出分类，不计入普通收入。
                </div>
              </div>

              <!-- 待报销 / 借出标记 -->
              <div v-else-if="txForm.type === 'expense'" style="padding-top: 8px; border-top: 1px dashed var(--border-subtle);">
                <label style="display: flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; margin: 0;">
                  <div style="min-width: 0;">
                    <div style="font-size: 13px; font-weight: 700; color: var(--text-main); display: inline-flex; align-items: center; gap: 6px;">
                      <img src="icons/category/待报销小账本.png" style="width:14px;height:14px;object-fit:contain;" alt=""> <span>标记为待报销 / 借出</span>
                    </div>
                    <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                      不计入本月消费，回款后在首页核销
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    v-model="txForm.isReimbursement"
                    style="accent-color: var(--primary); width: 16px; height: 16px; flex-shrink: 0;"
                  />
                </label>
                <div v-if="txForm.isReimbursement" style="margin-top: 8px;">
                  <input
                    type="text"
                    v-model="txForm.reimbursementTarget"
                    class="form-input"
                    placeholder="对象（如：公司、朋友小王、老李）"
                    style="height: 36px; font-size: 12px;"
                  />
                </div>
              </div>

              <!-- 余额联动控制：仅补记/仅改流水，不改动余额 -->
              <div v-if="txForm.accountId && txForm.type !== 'transfer'" style="padding-top: 8px; border-top: 1px dashed var(--border-subtle);">
                <label style="display: flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; margin: 0;">
                  <div style="flex: 1; min-width: 0;">
                    <div style="font-size: 13px; font-weight: 700; color: var(--text-main); display: inline-flex; align-items: center; gap: 6px;">
                      <app-icon name="list" :size="14" />
                      <span>{{ editingTxId ? '仅更正流水（保持账户当前余额不变）' : '仅补记流水（不再增减账户当前余额）' }}</span>
                    </div>
                    <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px; line-height: 1.4;">
                      {{ editingTxId
                        ? '仅修改分类/金额/账户，不重复增减余额'
                        : '适用于已调额对准余额，只想补录流水的场景' }}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    :checked="!txForm.syncAccountBalance"
                    @change="txForm.syncAccountBalance = !$event.target.checked"
                    style="accent-color: var(--primary); width: 16px; height: 16px; flex-shrink: 0;"
                  />
                </label>
              </div>

              <!-- 账单凭据上传与压缩控件 -->
              <div class="form-group" style="margin-bottom: 0; padding-top: 8px; border-top: 1px dashed var(--border-subtle);">
                <label class="form-label" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; font-size: 13px; font-weight: 700; color: var(--text-main);">
                  <span style="display: inline-flex; align-items: center; gap: 6px;"><app-icon name="receipt" :size="14" /> <span>账单凭据 (拍照/相册)</span></span>
                  <span v-if="txForm.receiptImage" style="font-size: 11px; color: var(--primary); font-weight: 700;">{{ receiptCompressInfo }}</span>
                </label>

                <div v-if="!txForm.receiptImage">
                  <label
                    for="receipt-file-input"
                    class="receipt-upload-btn"
                    @click="receiptFileInputRef && (receiptFileInputRef.value = '')"
                    style="width: 100%; padding: 8px 12px; border: 1.5px dashed var(--border-subtle); border-radius: 10px; background: var(--bg-card); color: var(--text-secondary); font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: all 0.2s ease; touch-action: manipulation;"
                  >
                    <app-icon name="camera" :size="15" />
                    <span>拍照 / 从相册选择凭据图片</span>
                  </label>
                </div>

                <div v-else style="display: flex; align-items: center; gap: 10px; background: var(--bg-card); padding: 8px 10px; border-radius: 10px; border: 1px solid var(--border-subtle);">
                  <img
                    :src="txForm.receiptImage"
                    @click="previewReceipt(txForm.receiptImage)"
                    style="width: 44px; height: 44px; object-fit: cover; border-radius: 6px; cursor: pointer; border: 1px solid rgba(0,0,0,0.1);"
                    title="点击全屏查看凭据"
                  />
                  <div style="flex: 1; min-width: 0;">
                    <div style="font-size: 12px; font-weight: 700; color: var(--text-main); display: flex; align-items: center; gap: 4px;">
                      <span>凭据已就绪</span>
                      <span v-if="receiptCompressRatio" style="font-size: 10px; background: #ecfdf5; color: #059669; padding: 1px 6px; border-radius: 999px; font-weight: 700;">{{ receiptCompressRatio }}</span>
                    </div>
                    <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">{{ receiptSizeText || '点击缩略图查看原图' }}</div>
                  </div>
                  <div style="display: flex; gap: 6px;">
                    <label for="receipt-file-input" class="btn-sm" @click="receiptFileInputRef && (receiptFileInputRef.value = '')" style="padding: 4px 8px; font-size: 11px; cursor: pointer; display: inline-flex; align-items: center;">重选</label>
                    <button type="button" class="btn-sm" @click="removeReceiptImage" style="padding: 4px 8px; font-size: 11px; color: #ef4444;">删除</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 吸底固定保存按钮 (首屏 100% 可见) -->
        <div class="tx-modal-sticky-footer">
          <button class="btn-primary" style="width: 100%; justify-content: center; padding: 12px; font-size: 15px;" @click="submitTransaction">
            {{ editingTxId ? '保存修改并重算账户余额' : '保存并自动联动更新账户' }}
          </button>
        </div>
      </div>
    </div>


    <!-- ============================================== -->
    <!-- 弹窗: 单笔流水详情查看 (含凭据图片全屏放大)        -->
    <!-- ============================================== -->
    <div v-if="showTxDetailModal && selectedTx" class="modal-backdrop" @click.self="showTxDetailModal = false">
      <div class="modal-box" style="max-width: 420px;">
        <div class="modal-header">
          <div class="modal-title">
            <span><app-icon name="receipt" :size="15" /> 流水详情</span>
          </div>
          <button class="btn-close" @click="showTxDetailModal = false">✕</button>
        </div>

        <div style="padding: 16px 20px; display: flex; flex-direction: column; gap: 14px;">
          <!-- 金额与类型横幅 -->
          <div style="text-align: center; padding: 12px 0; border-bottom: 1px dashed var(--border-subtle);">
            <div style="font-size: 28px; font-weight: 800; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;" :class="'amt-' + selectedTx.type">
              {{ selectedTx.type === 'income' ? '+' : (selectedTx.type === 'expense' ? '-' : '⇄') }} ¥{{ hideAmount ? '•••' : formatNumber(selectedTx.amount) }}
            </div>
            <div style="font-size: 13px; font-weight: 700; color: var(--text-main); margin-top: 4px; display: flex; align-items: center; justify-content: center; gap: 6px;">
              <img v-if="getCategoryImg(selectedTx.category)" :src="getCategoryImg(selectedTx.category)" class="w-10 h-10 object-contain" style="width: 22px; height: 22px;" :alt="selectedTx.category" />
              <app-icon v-else name="tag" :size="16" />
              <span>{{ selectedTx.category }}</span>
            </div>
          </div>

          <!-- 字段列表 -->
          <div style="display: flex; flex-direction: column; gap: 8px; font-size: 13px;">
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-muted);">记账日期:</span>
              <span style="font-weight: 600; color: var(--text-main);">{{ selectedTx.date }}</span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <span style="color: var(--text-muted); flex-shrink: 0;">结算账户:</span>
              <span style="font-weight: 600; color: var(--text-main); display: flex; align-items: center; gap: 4px; flex-wrap: wrap; justify-content: flex-end;">
                <img v-if="selectedTx.accountId && getSelectedAccount(selectedTx.accountId) && getAccountIconImg(getSelectedAccount(selectedTx.accountId))" :src="getAccountIconImg(getSelectedAccount(selectedTx.accountId))" class="w-10 h-10 object-contain" style="width: 16px; height: 16px;" alt="" />
                <span><img v-if="selectedTx.accountId && getAccountIconById(selectedTx.accountId)" :src="getAccountIconById(selectedTx.accountId)" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;margin-right:3px;" alt="">{{ selectedTx.accountId ? getAccountName(selectedTx.accountId) : '纯流水 (不计入资产)' }}</span>
                <span v-if="selectedTx.toAccountId"> → <img v-if="getAccountIconById(selectedTx.toAccountId)" :src="getAccountIconById(selectedTx.toAccountId)" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;margin-right:3px;" alt="">{{ getAccountName(selectedTx.toAccountId) }}</span>
                <button
                  v-if="formatTxAccountChange && formatTxAccountChange(selectedTx)"
                  type="button"
                  @click="showTxDetailChange = !showTxDetailChange"
                  style="border: none; background: transparent; padding: 0 2px; font-size: 11px; color: var(--text-muted); cursor: pointer; font-weight: 600; margin-left: 2px;"
                >
                  {{ showTxDetailChange ? '收起 ▴' : '变动 ▾' }}
                </button>
              </span>
            </div>
            <div v-if="showTxDetailChange && formatTxAccountChange && formatTxAccountChange(selectedTx)" style="display: flex; justify-content: flex-end; font-size: 11.5px; font-weight: 700; color: var(--primary); margin-top: -4px;">
              {{ hideAmount ? '¥•••• ➔ ¥••••' : formatTxAccountChange(selectedTx) }}
            </div>
            <div v-if="selectedTx.notes" style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-muted);">备注说明:</span>
              <span style="font-weight: 600; color: var(--text-main);">{{ selectedTx.notes }}</span>
            </div>
            <div v-if="selectedTx.book" style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-muted);">所属账本:</span>
              <span style="font-weight: 700; color: #4f46e5;"><app-icon name="book" :size="13" /> {{ selectedTx.book }}</span>
            </div>
            <div v-if="Array.isArray(selectedTx.tags) && selectedTx.tags.length > 0" style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <span style="color: var(--text-muted); flex-shrink: 0;">自定义标签:</span>
              <span style="display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end;">
                <span v-for="tg in selectedTx.tags" :key="'det-tg-' + tg" style="font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 6px; background: rgba(225, 29, 72, 0.1); color: var(--primary);">#{{ tg }}</span>
              </span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <span style="color: var(--text-muted); flex-shrink: 0;">流水编号:</span>
              <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{{ selectedTx.id }}</span>
            </div>
            <div v-if="selectedTx.externalOrderId" style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <span style="color: var(--text-muted); flex-shrink: 0;">官方单号:</span>
              <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{{ selectedTx.externalOrderId }}</span>
            </div>
            <div v-if="selectedTx.importBatchId" style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <span style="color: var(--text-muted); flex-shrink: 0;">导入批次:</span>
              <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{{ selectedTx.importBatchId }}</span>
            </div>
            <div v-if="selectedTx.type === 'expense' && refundOffsetMap.get(selectedTx.id) > 0" style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-muted);">退款冲销:</span>
              <span style="font-weight: 700; color: #059669;">已冲销 ¥{{ formatNumber(refundOffsetMap.get(selectedTx.id)) }}</span>
            </div>
            <div v-if="selectedTx.type === 'income' && selectedTx.refundForTxId" style="display: flex; justify-content: space-between; gap: 8px;">
              <span style="color: var(--text-muted); flex-shrink: 0;">冲销原支出:</span>
              <span style="font-weight: 600; color: #0284c7; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{{ getRefundTargetLabel(selectedTx.refundForTxId) }}</span>
            </div>
          </div>

          <!-- 凭证图片展示区域 -->
          <div v-if="selectedTx.receiptImage" style="margin-top: 4px;">
            <div style="font-size: 12px; font-weight: 700; color: var(--text-main); margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center;">
              <span><app-icon name="image" :size="14" /> 交易凭证图片</span>
              <span style="font-size: 11px; color: var(--text-muted);">点击可全屏缩放</span>
            </div>
            <div
              @click="previewReceipt(selectedTx.receiptImage)"
              style="border-radius: 12px; overflow: hidden; border: 1px solid var(--border-subtle); max-height: 220px; display: flex; align-items: center; justify-content: center; background: #000; cursor: pointer;"
            >
              <img
                :src="selectedTx.receiptImage"
                style="max-width: 100%; max-height: 220px; object-fit: contain;"
                alt="账单凭据"
              />
            </div>
          </div>
          <div v-else style="font-size: 12px; color: var(--text-muted); text-align: center; padding: 6px 0;">
            该笔账单未上传凭据图片
          </div>
        </div>

        <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
          <button class="btn-sm danger" style="height: 36px; padding: 0 12px; border-radius: 8px; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; gap: 4px;" @click="deleteAndCloseTxDetail(selectedTx)">
            <app-icon name="trash" :size="13" /> 删除
          </button>
          <div style="display: flex; align-items: center; gap: 8px;">
            <button v-if="selectedTx.type === 'expense'" class="btn-sm" style="height: 36px; padding: 0 12px; border-radius: 8px; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; color: #0284c7; border-color: rgba(14,165,233,0.4);" @click="openRefundForTx(selectedTx)">
              <app-icon name="undo" :size="13" /> 退款冲销
            </button>
            <button class="btn-primary" style="height: 36px; padding: 0 14px; border-radius: 8px; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; gap: 4px;" @click="openEditTxModal(selectedTx)">
              <app-icon name="edit" :size="13" /> 编辑
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ============================================== -->
    <!-- 弹窗 1.6: 删除流水确认弹窗 (支持保留当前余额)       -->
    <!-- ============================================== -->
    <div v-if="txDeleteModal.visible && txDeleteModal.item" class="modal-backdrop" @click.self="txDeleteModal.visible = false">
      <div class="modal-box" style="max-width: 420px;">
        <div class="modal-header">
          <div class="modal-title" style="font-size: 16px;">
            <span><app-icon name="trash" :size="15" /> 删除该笔流水记录？</span>
          </div>
          <button class="btn-close" @click="txDeleteModal.visible = false">✕</button>
        </div>

        <div style="font-size: 13px; line-height: 1.6; color: var(--text-main); background: var(--bg-subtle); padding: 11px 13px; border-radius: 12px; border: 1px solid var(--border-subtle); margin-bottom: 14px;">
          <div>
            <strong>{{ txDeleteModal.item.category }}</strong>
            <span style="margin-left: 8px; font-weight: 800;" :class="'amt-' + txDeleteModal.item.type">
              {{ txDeleteModal.item.type === 'income' ? '+' : (txDeleteModal.item.type === 'expense' ? '-' : '⇄') }}¥{{ formatNumber(txDeleteModal.item.amount) }}
            </span>
          </div>
          <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 4px;">
            <template v-if="txDeleteModal.item.accountId">
              关联账户：<img v-if="txDeleteModal.item.accountId && getAccountIconById(txDeleteModal.item.accountId)" :src="getAccountIconById(txDeleteModal.item.accountId)" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;margin-right:2px;" alt="">{{ getAccountName(txDeleteModal.item.accountId) }}
              <template v-if="txDeleteModal.item.toAccountId"> → <img v-if="getAccountIconById(txDeleteModal.item.toAccountId)" :src="getAccountIconById(txDeleteModal.item.toAccountId)" style="width:13px;height:13px;object-fit:contain;vertical-align:-2px;margin-right:2px;" alt="">{{ getAccountName(txDeleteModal.item.toAccountId) }}</template>
            </template>
            <template v-else><app-icon name="zap" :size="13" /> 纯流水记录（未关联账户余额）</template>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 8px;">
          <button
            type="button"
            class="btn-primary"
            style="width: 100%; justify-content: center; padding: 11px; background: #ef4444; border-color: #ef4444;"
            @click="executeDeleteTx(true)"
          >
            {{ txDeleteModal.item.accountId ? '删除流水并回滚对应账户余额' : '确认删除该笔纯流水' }}
          </button>
          <button
            v-if="txDeleteModal.item.accountId"
            type="button"
            class="btn-secondary"
            style="width: 100%; justify-content: center; padding: 10px;"
            @click="executeDeleteTx(false)"
          >
            仅删除流水（保持账户当前余额不变）
          </button>
          <button
            type="button"
            class="btn-secondary"
            style="width: 100%; justify-content: center; padding: 9px; color: var(--text-muted);"
            @click="txDeleteModal.visible = false"
          >
            取消
          </button>
        </div>
      </div>
    </div>

    <!-- 全屏凭证大图 Lightbox 浏览器 -->
    <div v-if="showReceiptLightbox" class="receipt-lightbox-backdrop" @click="showReceiptLightbox = false">
      <button class="receipt-lightbox-close" @click.stop="showReceiptLightbox = false">✕</button>
      <img :src="lightboxImage" class="receipt-lightbox-img" @click.stop alt="凭证高清原图" />
    </div>

    <!-- OCR 识别处理与模型加载进度遮罩 -->
    <div v-if="ocrLoading" class="ocr-loading-backdrop">
      <div class="ocr-loading-box">
        <div class="ocr-spinner"></div>
        <div class="ocr-loading-title">智能票据识别处理中</div>
        <div class="ocr-loading-status">{{ ocrStatusText }}</div>
        <div class="ocr-progress-track">
          <div class="ocr-progress-bar" :style="{ width: Math.round((ocrProgress || 0) * 100) + '%' }"></div>
        </div>
        <div class="ocr-progress-text">{{ Math.round((ocrProgress || 0) * 100) }}%</div>
        <div class="ocr-loading-tip">首次运行需从 CDN 按需载入离线字库模型，后续将自动离线秒级运行</div>
      </div>
    </div>

    <!-- ============================================== -->
    <!-- 弹窗: 智能识别票据核对与批量入账                 -->
    <!-- ============================================== -->
    <div v-if="showBatchModal" class="modal-backdrop" @click.self="showBatchModal = false">
      <div class="modal-box batch-modal-box">
        <div class="modal-header">
          <div class="modal-title">
            <span><app-icon name="receipt" :size="15" /> 智能票据识别核对 (共 {{ batchTxList.length }} 笔)</span>
          </div>
          <button class="btn-close" @click="showBatchModal = false">✕</button>
        </div>

        <!-- 全局设置区：统一下扣款结算账户 -->
        <div class="batch-global-account">
          <label class="form-label" style="font-weight: 700; margin-bottom: 6px;"><app-icon name="bank" :size="14"></app-icon> 统一下扣款账户</label>
          <select v-model="batchAccountId" class="form-select" style="font-weight: 600;">
            <option value="">仅记录流水 (不计入资产)</option>
            <template v-for="sec in groupedTxAccountSections" :key="sec.key">
              <optgroup v-if="sec.isGroup" :label="sec.label">
                <option v-for="item in sec.items" :key="item.id" :value="item.id">
                  {{ item.label }} (¥{{ formatNumber(item.balance) }})
                </option>
              </optgroup>
              <option v-else :value="sec.items[0].id">
                {{ sec.items[0].label }} (¥{{ formatNumber(sec.items[0].balance) }})
              </option>
            </template>
          </select>
        </div>

        <!-- 数据核对区：可二次手动修改金额与备注，删除乱码行 -->
        <div class="batch-list-container">
          <div v-for="(item, idx) in batchTxList" :key="item.id" class="batch-item-card">
            <div class="batch-item-header">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="batch-item-idx">第 {{ idx + 1 }} 笔</span>
                <button
                  type="button"
                  class="batch-type-pill"
                  :class="item.type === 'income' ? 'type-income' : 'type-expense'"
                  @click="item.type = (item.type === 'income' ? 'expense' : 'income')"
                  title="点击切换支出/收入"
                >
                  {{ item.type === 'income' ? '收入' : '支出' }}
                </button>
              </div>
              <button type="button" class="btn-delete-row" @click="removeBatchItem(idx)" title="删除此行">
                <app-icon name="trash" :size="12" /> 删除此行
              </button>
            </div>

            <div class="batch-item-fields">
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label" style="font-size: 11px;">商户名 / 消费备注</label>
                <input
                  type="text"
                  v-model="item.note"
                  class="form-input"
                  placeholder="商户名或备注说明..."
                  style="height: 36px; min-height: 36px; border-radius: 8px; box-sizing: border-box;"
                />
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label" style="font-size: 11px;">业务分类</label>
                <select v-model="item.category" class="form-select" style="font-size: 13px; font-weight: 600; height: 36px; min-height: 36px; max-height: 36px; border-radius: 8px; line-height: normal; padding: 0 28px 0 10px; box-sizing: border-box;">
                  <option v-for="c in (item.type === 'income' ? incomeCategories : expenseCategories)" :key="c.name" :value="c.name">
                    {{ c.name }}
                  </option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label" style="font-size: 11px;">金额 (¥)</label>
                <div class="input-amount-wrapper" style="height: 36px; min-height: 36px; border-radius: 8px; box-sizing: border-box;">
                  <span class="input-amount-symbol" style="font-size: 14px;">¥</span>
                  <input
                    type="number"
                    step="0.01"
                    v-model.number="item.amount"
                    class="form-input amount-input"
                    placeholder="0.00"
                    style="font-size: 15px; font-weight: 700; height: 34px; min-height: 34px;"
                  />
                </div>
              </div>
            </div>
          </div>

          <div v-if="batchTxList.length === 0" style="text-align: center; padding: 24px 0; color: var(--text-muted); font-size: 13px;">
            暂无识别流水，点击下方按钮可手动补充
          </div>
        </div>

        <!-- 补充行与统计区 -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 12px 0 8px;">
          <button type="button" class="btn-sm" @click="addEmptyBatchItem" style="border-radius: 8px; font-size: 12px; padding: 7px 14px; background: var(--bg-subtle); border: 1px dashed var(--border-subtle); cursor: pointer; color: var(--text-main);">
            <app-icon name="plus" :size="13" /> 补充一笔流水
          </button>
          <span style="font-size: 12px; color: var(--text-muted);">
            合计金额: <strong style="color: var(--primary); font-size: 14px;">¥{{ formatNumber(batchTotalAmount) }}</strong>
          </span>
        </div>
        <div v-if="batchTotalAmount === 0 && ocrRawDebugText" style="margin-bottom: 12px;">
          <button type="button" @click="showOcrRawDebug = !showOcrRawDebug" style="border: none; background: transparent; color: var(--text-muted); font-size: 11px; padding: 0; cursor: pointer;">
            {{ showOcrRawDebug ? '收起识别原文 ▴' : '未识别到金额？查看识别原文 ▾' }}
          </button>
          <pre v-if="showOcrRawDebug" style="margin: 6px 0 0; padding: 8px 10px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-subtle); font-size: 11px; color: var(--text-muted); white-space: pre-wrap; max-height: 120px; overflow-y: auto;">{{ ocrRawDebugText }}</pre>
        </div>

        <!-- 底部一键保存全部 -->
        <div style="display: flex; gap: 10px;">
          <button class="btn-secondary" style="flex: 1; justify-content: center; padding: 12px;" @click="showBatchModal = false">
            放弃
          </button>
          <button class="btn-primary" style="flex: 2; justify-content: center; padding: 12px; font-size: 15px; font-weight: 700;" @click="saveAllBatchTransactions">
            一键保存全部 ({{ batchTxList.length }} 笔)
          </button>
        </div>
      </div>
    </div>



    `
  };
});
