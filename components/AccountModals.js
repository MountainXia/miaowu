(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root.Vue);
  } else {
    root.AccountModals = factory(root.Vue);
  }
})(typeof self !== "undefined" ? self : this, function (Vue) {
  const { ref, toRef } = Vue || {};

  return {
    name: "AccountModals",
    props: {
      ctx: { type: Object, required: true }
    },
    setup(props) {
      const accountNameInputRef = ref(null);
      const showCreditZeroHint = ref(false);
      const blurModalInput = () => {
        try {
          if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          }
        } catch (_) {}
      };
      const onModalBlankTap = (e) => {
        const tag = e && e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
        if (!['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'LABEL', 'A'].includes(tag)) {
          blurModalInput();
        }
      };
      const bindings = { accountNameInputRef, showCreditZeroHint, blurModalInput, onModalBlankTap };
      for (const k of Object.keys(props.ctx || {})) {
        if (k === "accountNameInputRef" || k === "showCreditZeroHint") continue;
        bindings[k] = typeof props.ctx[k] === "function" ? props.ctx[k] : toRef(props.ctx, k);
      }
      return bindings;
    },
    template: `
    <!-- ============================================== -->
    <!-- 弹窗 2: 直接调整余额弹窗                         -->
    <!-- ============================================== -->
    <div v-if="showAdjustModal" class="modal-backdrop" @click.self="blurModalInput(); showAdjustModal = false">
      <div class="modal-box" @click="onModalBlankTap">
        <div class="modal-header">
          <div class="modal-title">
            <span><app-icon name="balance" :size="15" /> 调整账户金额</span>
          </div>
          <button class="btn-close" @click="showAdjustModal = false">✕</button>
        </div>

        <div style="background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.25); border-radius: 12px; padding: 12px; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 13px; color: var(--text-secondary);">目标账户: <strong>{{ targetAdjustAccount?.icon }} {{ targetAdjustAccount?.name }}</strong></div>
            <span v-if="targetAdjustAccount?.type === 'credit'" class="pill" style="font-size: 10.5px; padding: 2px 6px; margin: 0; background: rgba(239, 68, 68, 0.15); color: #ef4444; font-weight: 700;">信用卡/负债</span>
          </div>
          <div style="font-size: 12px; color: var(--text-muted); margin-top: 3px;">
            当前原余额: <strong style="color: var(--text-main); font-weight: 700;">¥{{ formatNumber(targetAdjustAccount?.balance || 0) }}</strong>
            <span v-if="targetAdjustAccount?.type === 'credit' && targetAdjustAccount?.creditLimit > 0" style="margin-left: 6px; color: #10b981;">
              (额度剩余: ¥{{ formatNumber(getCreditCardRemainingLimit(targetAdjustAccount)) }})
            </span>
          </div>
        </div>

        <!-- 模式切换：直接填写总金额 VS 按增减变动金额 -->
        <div style="display: flex; gap: 8px; margin-bottom: 14px; background: var(--bg-subtle); padding: 4px; border-radius: 10px; border: 1px solid var(--border-subtle);">
          <button
            type="button"
            class="pill"
            style="flex: 1; text-align: center; border-radius: 7px; margin: 0; padding: 7px 0; font-size: 13px; font-weight: 700;"
            :class="{ active: adjustForm.mode === 'direct' }"
            @click="adjustForm.mode = 'direct'"
          >
            直接填写总金额
          </button>
          <button
            type="button"
            class="pill"
            style="flex: 1; text-align: center; border-radius: 7px; margin: 0; padding: 7px 0; font-size: 13px; font-weight: 700;"
            :class="{ active: adjustForm.mode === 'delta' }"
            @click="adjustForm.mode = 'delta'"
          >
            按增减变动金额
          </button>
        </div>

        <!-- 模式 A: 直接填写总金额 -->
        <div v-if="adjustForm.mode === 'direct'" class="form-group">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; gap: 8px;">
            <label class="form-label" style="margin-bottom: 0;">
              <template v-if="targetAdjustAccount?.type === 'credit'">
                {{ adjustForm.creditBalanceMode === 'overpay' ? '调整后多还余钱 / 溢缴 (¥)' : '调整后待还欠款 (¥)' }}
              </template>
              <template v-else>
                最新真实总金额 (¥)
              </template>
            </label>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button
                v-if="targetAdjustAccount?.type === 'credit' && adjustForm.creditBalanceMode === 'debt'"
                type="button"
                @click="switchAdjustCreditToOverpay"
                style="border: none; background: transparent; padding: 0; font-size: 11px; color: var(--text-muted); text-decoration: underline; cursor: pointer; opacity: 0.75;"
              >
                多还了？(溢缴)
              </button>
              <button
                v-else-if="targetAdjustAccount?.type === 'credit' && adjustForm.creditBalanceMode === 'overpay'"
                type="button"
                @click="adjustForm.creditBalanceMode = 'debt'"
                style="border: none; background: transparent; padding: 0; font-size: 11px; color: var(--primary); text-decoration: underline; cursor: pointer;"
              >
                切回「待还欠款」
              </button>
              <span style="font-size: 11px; color: var(--text-muted);">
                原{{ targetAdjustAccount?.type === 'credit' ? (targetAdjustAccount?.balance > 0 && targetAdjustAccount?.isOverpay ? '多还: +¥' : '欠款: ¥') : '金额: ¥' }}{{ formatNumber(targetAdjustAccount?.type === 'credit' ? Math.abs(targetAdjustAccount?.balance || 0) : (targetAdjustAccount?.balance || 0)) }}
              </span>
            </div>
          </div>
          <div class="input-amount-wrapper">
            <span class="input-amount-symbol">¥</span>
            <input
              type="number"
              inputmode="decimal"
              enterkeyhint="done"
              step="0.01"
              :min="targetAdjustAccount?.type === 'credit' ? 0 : undefined"
              v-model.number="adjustForm.newBalance"
              class="form-input amount-input"
              placeholder="0.00"
              @keydown.enter.prevent="blurModalInput"
            />
          </div>
          <div v-if="targetAdjustAccount" style="font-size: 11px; color: var(--text-muted); margin-top: 4px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px;">
            <span>
              较原金额变动:
              <strong :style="{ color: adjustDiff >= 0 ? '#10b981' : '#ef4444' }">
                {{ adjustDiff >= 0 ? '+' : '' }}¥{{ formatNumber(adjustDiff) }}
              </strong>
            </span>
            <span v-if="targetAdjustAccount.type === 'credit'" style="color: var(--text-muted);">
              {{ adjustForm.creditBalanceMode === 'overpay' ? '填多还出来的余钱' : '填待还欠款正数；还清填 0' }}
            </span>
          </div>
        </div>

        <!-- 模式 B: 按增减变动金额 -->
        <div v-else class="form-group">
          <label class="form-label">选择变动方向</label>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
            <button
              type="button"
              class="pill"
              style="margin: 0; padding: 9px 8px; font-weight: 700; font-size: 12.5px; border-radius: 8px; border: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: center; gap: 4px;"
              :style="adjustForm.deltaDirection === 'add' ? 'background: rgba(16, 185, 129, 0.15); border-color: #10b981; color: #10b981;' : 'background: var(--bg-subtle); color: var(--text-main);'"
              @click="adjustForm.deltaDirection = 'add'"
            >
              <app-icon name="plus" :size="14"></app-icon>
              <span>{{ targetAdjustAccount?.type === 'credit' ? '存入还款 / 增加' : '新增 / 增加金额' }}</span>
            </button>
            <button
              type="button"
              class="pill"
              style="margin: 0; padding: 9px 8px; font-weight: 700; font-size: 12.5px; border-radius: 8px; border: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: center; gap: 4px;"
              :style="adjustForm.deltaDirection === 'sub' ? 'background: rgba(239, 68, 68, 0.15); border-color: #ef4444; color: #ef4444;' : 'background: var(--bg-subtle); color: var(--text-main);'"
              @click="adjustForm.deltaDirection = 'sub'"
            >
              <span>−</span>
              <span>{{ targetAdjustAccount?.type === 'credit' ? '消费支出 / 减少' : '扣减 / 减少金额' }}</span>
            </button>
          </div>

          <label class="form-label">本次变动金额 (¥)</label>
          <div class="input-amount-wrapper">
            <span class="input-amount-symbol">¥</span>
            <input
              type="number"
              step="0.01"
              min="0"
              v-model.number="adjustForm.deltaAmount"
              class="form-input amount-input"
              placeholder="请输入变动的具体数值"
              autofocus
            />
          </div>

          <!-- 动态实时计算预览卡片 -->
          <div style="background: var(--bg-subtle); border: 1px solid var(--border-subtle); border-radius: 10px; padding: 10px 12px; margin-top: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--text-muted); margin-bottom: 4px;">
              <span>当前原金额:</span>
              <strong style="color: var(--text-main);">¥{{ formatNumber(targetAdjustAccount?.balance || 0) }}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--text-muted); margin-bottom: 4px;">
              <span>本次变动:</span>
              <strong :style="{ color: adjustForm.deltaDirection === 'add' ? '#10b981' : '#ef4444' }">
                {{ adjustForm.deltaDirection === 'add' ? '+' : '-' }} ¥{{ formatNumber(adjustForm.deltaAmount || 0) }}
              </strong>
            </div>
            <div style="border-top: 1px dashed var(--border-subtle); margin: 6px 0; padding-top: 6px; display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 13px; font-weight: 700; color: var(--text-main);">
                {{ targetAdjustAccount?.type === 'credit' ? (previewCalculatedBalance > 0 ? '调整后多还余钱(溢缴):' : (previewCalculatedBalance < 0 ? '调整后待还欠款:' : '调整后状态:')) : '预计调整后总金额:' }}
              </span>
              <strong style="font-size: 15.5px; font-weight: 800;" :style="{ color: targetAdjustAccount?.type === 'credit' ? (previewCalculatedBalance > 0 ? '#10b981' : (previewCalculatedBalance < 0 ? '#dc2626' : 'var(--text-main)')) : 'var(--primary)' }">
                {{ targetAdjustAccount?.type === 'credit' ? (previewCalculatedBalance > 0 ? '+¥' + formatNumber(previewCalculatedBalance) : (previewCalculatedBalance < 0 ? '¥' + formatNumber(Math.abs(previewCalculatedBalance)) : '已还清 ¥0.00')) : ('¥' + formatNumber(previewCalculatedBalance)) }}
              </strong>
            </div>
            <div v-if="targetAdjustAccount?.type === 'credit' && previewCalculatedBalance > 0" style="font-size: 11px; color: #059669; margin-top: 3px;">
              <app-icon name="info" :size="12"></app-icon> 已超过当前欠款，多出的 ¥{{ formatNumber(previewCalculatedBalance) }} 将作为溢缴余钱，下次刷卡优先扣除。
            </div>
            <div v-if="targetAdjustAccount?.type === 'credit' && targetAdjustAccount?.creditLimit > 0" style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #10b981; margin-top: 4px;">
              <span>预计调整后额度剩余:</span>
              <strong>¥{{ formatNumber(targetAdjustAccount.creditLimit + previewCalculatedBalance) }}</strong>
            </div>
          </div>
        </div>

        <!-- 调整记账处理模式选择 (纯更正数额 vs 记入收支流水) -->
        <div class="form-group" style="margin-top: 14px;">
          <label class="form-label" style="margin-bottom: 6px;">记账处理模式</label>
          <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; width: 100%; box-sizing: border-box;">
            <!-- 模式 A: 纯更正数额 -->
            <div
              @click="adjustForm.recordAsTransaction = false"
              style="padding: 10px 10px; border-radius: 12px; border: 1.5px solid var(--border-subtle); cursor: pointer; display: flex; flex-direction: column; justify-content: flex-start; gap: 4px; box-sizing: border-box; transition: all 0.2s ease; min-height: 66px;"
              :style="!adjustForm.recordAsTransaction ? 'background: rgba(16, 185, 129, 0.12); border-color: #10b981; color: var(--text-main);' : 'background: var(--bg-subtle); color: var(--text-muted);'"
            >
              <div style="display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 700; line-height: 1.4;">
                <span><app-icon name="sparkles" :size="13"></app-icon> 纯更正数额</span>
                <span v-if="!adjustForm.recordAsTransaction" style="color: #10b981; font-weight: 900;">✓</span>
              </div>
              <div style="font-size: 11px; line-height: 1.35; opacity: 0.85; word-break: break-word;">
                仅校准余额，<strong>不产生流水</strong>，不影响收支
              </div>
            </div>

            <!-- 模式 B: 记入收支流水 -->
            <div
              @click="adjustForm.recordAsTransaction = true; syncAdjustCategory();"
              style="padding: 10px 10px; border-radius: 12px; border: 1.5px solid var(--border-subtle); cursor: pointer; display: flex; flex-direction: column; justify-content: flex-start; gap: 4px; box-sizing: border-box; transition: all 0.2s ease; min-height: 66px;"
              :style="adjustForm.recordAsTransaction ? 'background: rgba(59, 130, 246, 0.12); border-color: #3b82f6; color: var(--text-main);' : 'background: var(--bg-subtle); color: var(--text-muted);'"
            >
              <div style="display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 700; line-height: 1.4;">
                <span><app-icon name="receipt" :size="13"></app-icon> 记入收支流水</span>
                <span v-if="adjustForm.recordAsTransaction" style="color: #3b82f6; font-weight: 900;">✓</span>
              </div>
              <div style="font-size: 11px; line-height: 1.35; opacity: 0.85; word-break: break-word;">
                <template v-if="adjustDiff > 0">差额 +¥{{ formatNumber(adjustDiff) }} 自动记为<strong>收入</strong>，计入统计</template>
                <template v-else-if="adjustDiff < 0">差额 -¥{{ formatNumber(Math.abs(adjustDiff)) }} 自动记为<strong>支出</strong>，计入统计</template>
                <template v-else>金额无变化，不会生成收支流水</template>
              </div>
            </div>
          </div>
        </div>

        <!-- 流水分类选择 (根据余额增减方向自动确定收入/支出，不再手动反向选择) -->
        <div v-if="adjustForm.recordAsTransaction" class="form-group" style="margin-top: 14px;">
          <div v-if="adjustDiff === 0" style="font-size: 12px; color: var(--text-muted); background: var(--bg-subtle); border: 1px dashed var(--border-subtle); border-radius: 10px; padding: 10px 12px;">
            <app-icon name="info" :size="12"></app-icon> 目标金额与原金额相同（差额 ¥0.00），请调整金额后再生成对应收入或支出流水。
          </div>
          <template v-else>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; gap: 6px; flex-wrap: wrap;">
              <label class="form-label" style="margin-bottom: 0; display: inline-flex; align-items: center; gap: 6px;">
                <span>{{ effectiveAdjustTxType === 'income' ? '收入分类选择' : '支出分类选择' }}</span>
                <span
                  style="font-size: 10.5px; font-weight: 800; padding: 2px 7px; border-radius: 999px;"
                  :style="effectiveAdjustTxType === 'income' ? 'background: rgba(16,185,129,0.14); color: #059669;' : 'background: rgba(239,68,68,0.12); color: #dc2626;'"
                >
                  {{ effectiveAdjustTxType === 'income' ? '余额增加 · 自动记为收入' : '余额减少 · 自动记为支出' }}
                </span>
              </label>
              <span style="font-size: 11px; color: var(--text-muted);">已选: <b style="color: var(--primary);">{{ adjustForm.category }}</b></span>
            </div>
            <div class="cat-grid" style="max-height: 160px; overflow-y: auto;">
              <button
                v-for="cat in adjustCategoryList"
                :key="cat.name"
                type="button"
                class="cat-btn"
                :class="{ active: adjustForm.category === cat.name }"
                @click="adjustForm.category = cat.name"
              >
                <img v-if="getCategoryImg(cat.name)" :src="getCategoryImg(cat.name)" class="w-10 h-10 object-contain" :alt="cat.name" />
                <app-icon v-else name="tag" :size="18"></app-icon>
                <span class="cat-title">{{ cat.name }}</span>
              </button>
            </div>
          </template>
        </div>

        <div class="form-group" style="margin-top: 12px;">
          <label class="form-label">调整原因 / 备注 (可选)</label>
          <input
            type="text"
            v-model="adjustForm.reason"
            class="form-input"
            :placeholder="adjustForm.recordAsTransaction ? (effectiveAdjustTxType === 'income' ? '如：额外入账、未记收入、投资收益等' : '如：未记支出、手续费、资金扣减等') : '如：对账更正、初始录入笔误修改等'"
          />
        </div>

        <button class="btn-primary" style="width: 100%; justify-content: center; padding: 12px; font-size: 15px; margin-top: 14px;" @click="submitAdjustBalance">
          {{ (adjustForm.recordAsTransaction && adjustDiff !== 0) ? \`确认调\${effectiveAdjustTxType === 'income' ? '增' : '减'}并记一笔\${effectiveAdjustTxType === 'income' ? '收入' : '支出'}\` : '确认更正金额 (不记流水)' }}
        </button>
      </div>
    </div>

    <!-- ============================================== -->
    <!-- 弹窗 3: 添加/编辑账户弹窗 (包含 20 种图标选择)    -->
    <!-- ============================================== -->
    <div v-if="showAccountModal" class="modal-backdrop" @click.self="showAccountModal = false">
      <div class="modal-box">
        <div class="modal-header">
          <div class="modal-title">
            <span><app-icon :name="isEditAccount ? 'edit' : 'plus'" :size="14"></app-icon> {{ isEditAccount ? '编辑账户' : '快速添加新账户' }}</span>
          </div>
          <button class="btn-close" @click="showAccountModal = false">✕</button>
        </div>

        <div class="form-group">
          <label class="form-label">账户名称</label>
          <input
            id="account-name-input" ref="accountNameInputRef"
            type="text"
            v-model="accountForm.name"
            @input="accountNameError = ''"
            class="form-input"
            :style="accountNameError ? 'border-color: #ea580c;' : ''"
            placeholder="例如：招商银行工资卡、微信零钱"
          />
          <div v-if="accountNameError" style="font-size: 11.5px; font-weight: 700; color: #ea580c; margin-top: 5px;">
            <app-icon name="alert" :size="12" /> {{ accountNameError }}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">归属母账户 (可选)</label>
          <select
            v-model="accountForm.parentId"
            @change="onAccountFormParentChange"
            class="form-select"
            :disabled="isEditAccount && hasChildAccounts(accountForm.id)"
          >
            <option value="">无（作为独立主账户）</option>
            <option
              v-for="p in availableParentAccounts"
              :key="p.id"
              :value="p.id"
            >
              {{ p.icon || getAccountEmoji(p.type) }} {{ p.name }} (¥{{ formatNumber(getAccountDisplayBalance(p)) }})
            </option>
          </select>
          <div v-if="isEditAccount && hasChildAccounts(accountForm.id)" style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">
            <app-icon name="info" :size="12"></app-icon> 该账户名下已挂载子账户，暂不可再设为其他账户的子账户。
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">账户类型</label>
          <select v-model="accountForm.type" class="form-select">
            <option value="bank">储蓄卡 / 银行存折</option>
            <option value="cash">活期零钱 / 电子钱包</option>
            <option value="investment">基金 / 股票 / 理财投资</option>
            <option value="credit">信用卡 / 消费贷</option>
            <option value="receivable">借出款（应收）</option>
            <option value="payable">借入款（欠款）</option>
            <option value="other">其他资产</option>
          </select>
        </div>

        <!-- 借出应收 / 借入欠款专属：对象、借贷日期、还款约定与利率利息 -->
        <div v-if="isLoanAccountType(accountForm.type)" class="form-group" :style="accountForm.type === 'payable' ? 'background: rgba(239, 68, 68, 0.05); border: 1px solid rgba(239, 68, 68, 0.22); border-radius: 10px; padding: 10px 12px; margin-bottom: 12px;' : 'background: rgba(14, 165, 233, 0.05); border: 1px solid rgba(14, 165, 233, 0.22); border-radius: 10px; padding: 10px 12px; margin-bottom: 12px;'">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <label class="form-label" style="margin-bottom: 0; color: var(--text-main); font-weight: 700; display:inline-flex; align-items:center; gap:5px;">
              <img :src="accountForm.type === 'payable' ? 'icons/category/私借欠款.png' : 'icons/category/借出应收.png'" style="width:15px;height:15px;object-fit:contain;" alt="">
              {{ accountForm.type === 'payable' ? '债权人 (选填)' : '借款对象 (选填)' }}
            </label>
            <span :style="accountForm.type === 'payable' ? 'font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: rgba(239, 68, 68, 0.12); color: #dc2626;' : 'font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: rgba(14, 165, 233, 0.12); color: #0284c7;'">{{ accountForm.type === 'payable' ? '计入负债' : '计入资产' }}</span>
          </div>
          <input
            type="text"
            v-model="accountForm.counterparty"
            class="form-input"
            :placeholder="accountForm.type === 'payable' ? '如：朋友老张、亲戚' : '如：朋友小王、老李、公司'"
            maxlength="24"
          />
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; align-items: end;">
            <div>
              <div style="display: flex; align-items: center; height: 22px; margin-bottom: 6px;">
                <label class="form-label" style="margin-bottom: 0;">{{ accountForm.type === 'payable' ? '借入日期' : '借出日期' }}</label>
              </div>
              <input type="date" v-model="accountForm.lendDate" class="form-input" style="height: 40px; box-sizing: border-box;" />
            </div>
            <div>
              <div style="display: flex; align-items: center; justify-content: space-between; height: 22px; margin-bottom: 6px;">
                <label class="form-label" style="margin-bottom: 0;">约定还款日</label>
                <div style="display: inline-flex; background: var(--bg-subtle); border: 1px solid var(--border-subtle); border-radius: 6px; padding: 1px; gap: 2px;">
                  <button type="button" @click="accountForm.dueDateMode = 'pending'; accountForm.dueDate = ''" :style="accountForm.dueDateMode === 'pending' ? 'border: none; border-radius: 4px; padding: 1px 7px; font-size: 10.5px; font-weight: 700; cursor: pointer; background: var(--accent); color: #fff;' : 'border: none; border-radius: 4px; padding: 1px 7px; font-size: 10.5px; font-weight: 600; cursor: pointer; background: transparent; color: var(--text-muted);'">待定</button>
                  <button type="button" @click="accountForm.dueDateMode = 'date'" :style="accountForm.dueDateMode === 'date' ? 'border: none; border-radius: 4px; padding: 1px 7px; font-size: 10.5px; font-weight: 700; cursor: pointer; background: var(--accent); color: #fff;' : 'border: none; border-radius: 4px; padding: 1px 7px; font-size: 10.5px; font-weight: 600; cursor: pointer; background: transparent; color: var(--text-muted);'">指定</button>
                </div>
              </div>
              <input v-if="accountForm.dueDateMode === 'date'" type="date" v-model="accountForm.dueDate" :min="accountForm.lendDate || ''" class="form-input" style="height: 40px; box-sizing: border-box;" />
              <div v-else @click="accountForm.dueDateMode = 'date'" class="form-input" style="height: 40px; box-sizing: border-box; display: flex; align-items: center; color: var(--text-muted); font-size: 13px; cursor: pointer; background: var(--bg-subtle);">待定（点此指定）</div>
            </div>
          </div>
          <div style="margin-top: 10px;">
            <label class="form-label">约定年利率 % (选填，0 = 无息)</label>
            <input type="number" step="0.01" min="0" max="100" v-model="accountForm.annualRate" class="form-input" placeholder="如：6（代表年利率 6%）" />
          </div>
          <div v-if="Number(accountForm.annualRate) > 0 && Math.abs(Number(accountForm.balance) || 0) > 0" style="margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: var(--bg-subtle); font-size: 11.5px; color: var(--text-main); line-height: 1.55;">
            <template v-for="info in [calcLoanInterest(accountForm.balance, accountForm.annualRate, accountForm.lendDate, accountForm.dueDateMode === 'date' ? accountForm.dueDate : '')]" :key="1">
              <div><app-icon name="info" :size="12"></app-icon> 按单利计息：当前已借 {{ info.elapsedDays }} 天，已计利息 <strong>¥{{ formatNumber(info.accruedInterest) }}</strong>（约 ¥{{ formatNumber(info.dailyInterest) }}/天）</div>
              <div v-if="info.termDays !== null && accountForm.dueDateMode === 'date' && accountForm.dueDate">
                <app-icon name="calendar" :size="12"></app-icon> 约定借期 {{ info.termDays }} 天：到期预计总利息 <strong>¥{{ formatNumber(info.expectedInterest) }}</strong> · 本息合计 <strong>¥{{ formatNumber(info.expectedTotal) }}</strong>
              </div>
            </template>
          </div>
          <div style="font-size: 11px; color: var(--text-muted); margin-top: 6px;">
            不计入「活期可用」，利息仅作参考展示，不自动改写本金，不构成借贷建议。
          </div>
        </div>

        <!-- 信用卡专属：设置信用总额度 (创建或编辑时均可设置与修改) -->
        <div v-if="accountForm.type === 'credit'" class="form-group" style="background: rgba(239, 68, 68, 0.05); border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 10px; padding: 10px 12px; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <label class="form-label" style="margin-bottom: 0; color: var(--text-main); font-weight: 700; display:inline-flex; align-items:center; gap:5px;">
              <img src="icons/category/信用卡.png" style="width:15px;height:15px;object-fit:contain;" alt=""> 信用总额度 (¥)
            </label>
            <span style="font-size: 11px; color: var(--text-muted);">用于计算额度剩余</span>
          </div>
          <div class="input-amount-wrapper">
            <span class="input-amount-symbol">¥</span>
            <input
              type="number"
              step="100"
              v-model.number="accountForm.creditLimit"
              class="form-input amount-input"
              placeholder="例如：50000"
              style="font-size: 16px; font-weight: 700;"
            />
          </div>
          <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px; line-height: 1.4;">
            <app-icon name="info" :size="12"></app-icon> 提示：支出记账后信用卡余额为负数（欠款），系统自动计算：<strong style="color: var(--primary);">额度剩余 = 信用总额度 + 余额</strong>。
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px;">
            <div>
              <label class="form-label">账单日 (选填，1-31号)</label>
              <input type="number" min="1" max="31" v-model.number="accountForm.billingDay" class="form-input" placeholder="如：5" />
            </div>
            <div>
              <label class="form-label">还款日 (选填，1-31号)</label>
              <input type="number" min="1" max="31" v-model.number="accountForm.repaymentDay" class="form-input" placeholder="如：23" />
            </div>
          </div>
        </div>

        <!-- 账户余额更正与初始化输入框 (创建或编辑均支持直接修正，更正不计入流水) -->
        <div v-if="!isEditAccount && accountForm.type === 'credit' && accountForm.creditInitMode === 'zero'" class="form-group" style="background: rgba(16, 185, 129, 0.06); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 10px; padding: 10px 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; white-space: nowrap;">
            <span style="display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 700; color: #059669;"><app-icon name="check-circle" :size="13"></app-icon> 新卡默认 ¥0 起步</span>
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <button
                type="button"
                @click="showCreditZeroHint = !showCreditZeroHint"
                style="border: none; background: transparent; padding: 0; font-size: 11px; color: #059669; font-weight: 600; cursor: pointer;"
              >
                {{ showCreditZeroHint ? '收起 ▴' : '展开 ▾' }}
              </button>
              <button
                type="button"
                @click="accountForm.creditInitMode = 'custom'"
                style="border: none; background: transparent; padding: 0; font-size: 11px; color: var(--text-muted); text-decoration: underline; cursor: pointer;"
              >
                填当前欠款
              </button>
            </div>
          </div>
          <div v-if="showCreditZeroHint" style="font-size: 11.5px; color: var(--text-muted); margin-top: 6px; line-height: 1.5;">
            信用卡初始为 <b>¥0</b>，还清所有欠款后也会回到 <b>¥0</b>（¥0 代表无欠款；只有还超了才会变成多还余钱）。
          </div>
        </div>

        <div v-else class="form-group">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; gap: 8px;">
            <label class="form-label" style="margin-bottom: 0;">
              <template v-if="accountForm.type === 'credit'">
                {{ accountForm.creditBalanceMode === 'overpay' ? '多还余钱 / 溢缴 (¥)' : '当前待还欠款 (¥)' }}
              </template>
              <template v-else>
                {{ isEditAccount ? '账户实时余额 (¥)' : (accountForm.type === 'payable' ? '初始借入本金 / 欠款 (¥)' : '初始余额 (¥)') }}
              </template>
            </label>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button
                v-if="!isEditAccount && accountForm.type === 'credit' && accountForm.creditInitMode === 'custom'"
                type="button"
                @click="accountForm.creditInitMode = 'zero'; accountForm.creditBalanceMode = 'debt'; accountForm.balance = 0;"
                style="border: none; background: transparent; padding: 0; font-size: 11px; color: #059669; text-decoration: underline; cursor: pointer;"
              >
                改回 ¥0 起步
              </button>
              <button
                v-if="accountForm.type === 'credit' && accountForm.creditBalanceMode === 'debt'"
                type="button"
                @click="switchCreditToOverpay"
                style="border: none; background: transparent; padding: 0; font-size: 11px; color: var(--text-muted); text-decoration: underline; cursor: pointer; opacity: 0.75;"
              >
                多还了？(溢缴)
              </button>
              <button
                v-else-if="accountForm.type === 'credit' && accountForm.creditBalanceMode === 'overpay'"
                type="button"
                @click="accountForm.creditBalanceMode = 'debt'"
                style="border: none; background: transparent; padding: 0; font-size: 11px; color: var(--primary); text-decoration: underline; cursor: pointer;"
              >
                切回「待还欠款」
              </button>
              <span v-if="isEditAccount" style="font-size: 11px; color: #10b981; font-weight: 700;">更正不计入流水</span>
            </div>
          </div>
          <input
            type="number"
            step="0.01"
            :min="accountForm.type === 'credit' ? 0 : undefined"
            v-model.number="accountForm.balance"
            class="form-input"
            :placeholder="accountForm.type === 'credit' ? (accountForm.creditBalanceMode === 'overpay' ? '0.00（填多还出来的余钱，如 10）' : '0.00（填待还正数，还清或新卡为 0）') : (accountForm.type === 'payable' ? '0.00 (如借入 5000 可填 -5000 或 5000，均计入负债)' : '0.00')"
          />
          <div v-if="accountForm.type === 'credit'" style="font-size: 11px; margin-top: 4px; line-height: 1.45;" :style="{ color: accountForm.creditBalanceMode === 'overpay' ? '#059669' : 'var(--text-muted)' }">
            <template v-if="accountForm.creditBalanceMode === 'overpay'">
              <app-icon name="info" :size="12"></app-icon> 溢缴余钱 +¥{{ formatNumber(Math.abs(Number(accountForm.balance) || 0)) }}：不计入负债，后续刷卡消费先扣这笔钱，超出后自动转回待还欠款。
            </template>
            <template v-else-if="Number(accountForm.creditLimit) > 0">
              授信 ¥{{ formatNumber(accountForm.creditLimit) }} - 待还 ¥{{ formatNumber(Math.abs(Number(accountForm.balance) || 0)) }} = <strong style="color: #10b981;">剩余可用 ¥{{ formatNumber(Math.max(0, Number(accountForm.creditLimit) - Math.abs(Number(accountForm.balance) || 0))) }}</strong>（还清后欠款回到 ¥0）
            </template>
            <template v-else>
              <app-icon name="info" :size="12"></app-icon> 直接填写当前待还金额即可（如欠 200 就填 200），新卡与还清后均为 ¥0。
            </template>
          </div>
          <div v-if="isEditAccount" style="font-size: 11px; color: var(--text-muted); margin-top: 4px; line-height: 1.5;">
            <app-icon name="info" :size="12"></app-icon> 提示：此处仅用于修正录入错误，不会产生日常流水。
            <button
              type="button"
              @click="switchEditToAdjustModal"
              style="border: none; background: transparent; padding: 0; font-size: 11px; color: var(--primary); font-weight: 700; text-decoration: underline; cursor: pointer;"
            >
              需要把本次余额变动记入流水？前往「直接调额」›
            </button>
          </div>
        </div>

        <!-- 动态资金来源选择：创建子账户且选定母账户已有正余额子账户时显示 -->
        <div v-if="!isEditAccount && accountForm.parentId && accountFormPositiveChildren.length > 0" class="fund-source-box">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span class="form-label" style="margin-bottom: 0; font-weight: 700;">资金来源</span>
            <span style="font-size: 11px; color: var(--primary); font-weight: 700;">母账户已有子账户</span>
          </div>

          <label class="fund-source-opt" :class="{ active: accountForm.fundingSource === 'external' }">
            <input type="radio" name="idxFundSource" value="external" v-model="accountForm.fundingSource" style="margin-top: 3px; accent-color: var(--primary);" />
            <div style="flex: 1; min-width: 0;">
              <div style="font-size: 13px; font-weight: 800; color: var(--text-main);">新增外部资金</div>
              <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 2px;">
                直接新增入账，{{ getAccountFormParentName() }}总额增加 ¥{{ formatNumber(Number(accountForm.balance) || 0) }}
              </div>
            </div>
          </label>

          <label class="fund-source-opt" :class="{ active: accountForm.fundingSource === 'carve' }">
            <input type="radio" name="idxFundSource" value="carve" v-model="accountForm.fundingSource" style="margin-top: 3px; accent-color: var(--primary);" />
            <div style="flex: 1; min-width: 0;">
              <div style="font-size: 13px; font-weight: 800; color: var(--text-main);">从已有子账户划出</div>
              <div v-if="accountForm.fundingSource === 'carve'" style="margin-top: 6px;" @click.stop>
                <select v-model="accountForm.deductFromChildId" class="form-select" style="height: 38px; min-height: 38px; max-height: 38px; line-height: normal; padding: 0 28px 0 10px; font-size: 12.5px;">
                  <option v-for="sub in accountFormPositiveChildren" :key="sub.id" :value="sub.id">
                    {{ sub.name }} (¥{{ formatNumber(sub.balance) }})
                  </option>
                </select>
                <template v-if="accountFormSelectedDeductChild">
                  <div v-if="Number(accountForm.balance || 0) < 0" style="font-size: 11.5px; color: var(--danger); font-weight: 700; margin-top: 5px;">
                    划出金额不能为负数
                  </div>
                  <div v-else-if="Number(accountFormSelectedDeductChild.balance || 0) < Number(accountForm.balance || 0)" style="font-size: 11.5px; color: var(--danger); font-weight: 700; margin-top: 5px;">
                    「{{ accountFormSelectedDeductChild.name }}」当前余额 ¥{{ formatNumber(accountFormSelectedDeductChild.balance) }} 不足 ¥{{ formatNumber(Number(accountForm.balance) || 0) }}
                  </div>
                  <div v-else style="font-size: 11.5px; color: #059669; font-weight: 600; margin-top: 5px; line-height: 1.45;">
                    将从「{{ accountFormSelectedDeductChild.name }}」扣除 ¥{{ formatNumber(Number(accountForm.balance) || 0) }}，扣减后剩余 ¥{{ formatNumber(Number(accountFormSelectedDeductChild.balance || 0) - (Number(accountForm.balance) || 0)) }}，{{ getAccountFormParentName() }}总额保持不变
                  </div>
                </template>
              </div>
            </div>
          </label>
        </div>

        <!-- 20+ 款精选标识图标选择器 -->
        <div class="form-group">
          <label class="form-label">选择账户标识图标 ({{ accountIconList.length }}种精选图标)</label>
          <div class="account-icon-grid">
            <button
              v-for="item in accountIconList"
              :key="item.icon"
              type="button"
              class="acc-icon-btn"
              :class="{ active: accountForm.icon === item.icon }"
              @click="accountForm.icon = item.icon"
            >
              <img v-if="getCategoryImg(item.label) || getCategoryImg(item.icon)" :src="getCategoryImg(item.label) || getCategoryImg(item.icon)" class="w-10 h-10 object-contain" :alt="item.label" />
              <span v-else class="icon-emoji">{{ item.icon }}</span>
              <span class="icon-name">{{ item.label }}</span>
            </button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">备注说明 (可选)</label>
          <input type="text" v-model="accountForm.notes" class="form-input" placeholder="使用说明或账号尾号" />
        </div>

        <div style="display: flex; gap: 10px; margin-top: 12px;">
          <button
            v-if="isEditAccount"
            type="button"
            class="btn-sm danger"
            style="height: 44px; padding: 0 14px; border-radius: 12px; font-size: 13.5px; font-weight: 700; flex-shrink: 0;"
            @click="deleteEditingAccount"
          >
            删除账户
          </button>
          <button class="btn-primary" style="flex: 1; height: 44px; justify-content: center; font-size: 15px; border-radius: 12px;" @click="submitAccountForm">
            {{ isEditAccount ? '保存修改' : '立即创建账户' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ============================================== -->
    <!-- 弹窗 3.5: 首次添加子账户原余额处理确认弹窗            -->
    <!-- ============================================== -->
    <div v-if="balanceMigrateModal.visible" class="modal-backdrop" @click.self="cancelBalanceMigrationModal">
      <div class="modal-box" style="max-width: 440px; max-height: 85vh; overflow-y: auto;">
        <div class="modal-header">
          <div class="modal-title" style="font-size: 15.5px;">
            <span>如何处理「{{ balanceMigrateModal.parentName }}」原有的 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }}？</span>
          </div>
          <button class="btn-close" @click="cancelBalanceMigrationModal">✕</button>
        </div>

        <div style="font-size: 12.5px; line-height: 1.55; color: var(--text-muted); margin-bottom: 12px;">
          添加子账户后，「{{ balanceMigrateModal.parentName }}」将自动统计所有子账户总额。请选择原有金额的记录方式：
        </div>

        <!-- 选项 1（当 oldBalance > 0 且 oldBalance >= newBalance 时显示并默认选中）：从原余额中拆出（推荐） -->
        <div
          v-if="canCarveBalanceMigration()"
          class="migrate-radio-card"
          :class="{ active: balanceMigrateModal.mode === 'carve' }"
          @click="balanceMigrateModal.mode = 'carve'"
        >
          <div class="migrate-radio-head">
            <input type="radio" name="idxMigrateMode" value="carve" v-model="balanceMigrateModal.mode" />
            <span>从原 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }} 中拆出（推荐）</span>
          </div>
          <div class="migrate-radio-desc">
            <template v-if="getBalanceMigrationRemainder() > 0">
              从原有的 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }} 中划出 ¥{{ formatNumber(balanceMigrateModal.newBalance) }} 给「{{ balanceMigrateModal.newChildName }}」，剩余 ¥{{ formatNumber(getBalanceMigrationRemainder()) }} 保留为独立子账户，{{ balanceMigrateModal.parentName }}总额保持 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }} 不变。
            </template>
            <template v-else>
              从原有的 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }} 中划出全部给「{{ balanceMigrateModal.newChildName }}」，剩余 ¥0.00，确认后将仅创建「{{ balanceMigrateModal.newChildName }}」，{{ balanceMigrateModal.parentName }}总额保持 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }} 不变。
            </template>
          </div>
          <div v-if="balanceMigrateModal.mode === 'carve' && getBalanceMigrationRemainder() > 0" class="migrate-radio-subform" @click.stop>
            <label>剩余余额子账户名称
              <input type="text" class="form-input" v-model="balanceMigrateModal.legacyName" placeholder="存款" style="height: 38px; min-height: 38px; max-height: 38px; line-height: normal; padding: 0 10px; font-size: 12.5px;" />
            </label>
            <label>账户类型
              <select class="form-select" v-model="balanceMigrateModal.legacyType" style="height: 38px; min-height: 38px; max-height: 38px; line-height: normal; padding: 0 28px 0 10px; font-size: 12.5px;">
                <option value="bank">储蓄/银行卡</option>
                <option value="cash">活期/零钱</option>
                <option value="investment">投资理财</option>
                <option value="credit">信用/负债</option>
                <option value="other">其他资产</option>
              </select>
            </label>
          </div>
        </div>

        <!-- 选项 2：作为新增资金，原余额单独保留 -->
        <div
          class="migrate-radio-card"
          :class="{ active: balanceMigrateModal.mode === 'split' }"
          @click="balanceMigrateModal.mode = 'split'"
        >
          <div class="migrate-radio-head">
            <input type="radio" name="idxMigrateMode" value="split" v-model="balanceMigrateModal.mode" />
            <span>作为新增资金，原 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }} 单独保留</span>
          </div>
          <div class="migrate-radio-desc">
            原有的 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }} 单独算作一个子账户，与新建的「{{ balanceMigrateModal.newChildName }} (¥{{ formatNumber(balanceMigrateModal.newBalance) }})」分开记录，{{ balanceMigrateModal.parentName }}总额变为 ¥{{ formatNumber(balanceMigrateModal.oldBalance + balanceMigrateModal.newBalance) }}。
          </div>
          <div v-if="balanceMigrateModal.mode === 'split'" class="migrate-radio-subform" @click.stop>
            <label>原余额子账户名称
              <input type="text" class="form-input" v-model="balanceMigrateModal.legacyName" placeholder="存款" style="height: 38px; min-height: 38px; max-height: 38px; line-height: normal; padding: 0 10px; font-size: 12.5px;" />
            </label>
            <label>账户类型
              <select class="form-select" v-model="balanceMigrateModal.legacyType" style="height: 38px; min-height: 38px; max-height: 38px; line-height: normal; padding: 0 28px 0 10px; font-size: 12.5px;">
                <option value="bank">储蓄/银行卡</option>
                <option value="cash">活期/零钱</option>
                <option value="investment">投资理财</option>
                <option value="credit">信用/负债</option>
                <option value="other">其他资产</option>
              </select>
            </label>
          </div>
        </div>

        <!-- 选项 3：全部并入新建子账户 -->
        <div
          class="migrate-radio-card"
          :class="{ active: balanceMigrateModal.mode === 'merge' }"
          @click="balanceMigrateModal.mode = 'merge'"
        >
          <div class="migrate-radio-head">
            <input type="radio" name="idxMigrateMode" value="merge" v-model="balanceMigrateModal.mode" />
            <span>全部并入新建的「{{ balanceMigrateModal.newChildName }}」</span>
          </div>
          <div class="migrate-radio-desc">
            原有的 ¥{{ formatNumber(balanceMigrateModal.oldBalance) }} 直接加进「{{ balanceMigrateModal.newChildName }}」里，合并后「{{ balanceMigrateModal.newChildName }}」余额为 ¥{{ formatNumber(balanceMigrateModal.oldBalance + balanceMigrateModal.newBalance) }}。
          </div>
        </div>

        <div v-if="balanceMigrateModal.errorMsg" style="font-size: 12px; font-weight: 700; color: #ea580c; background: rgba(249,115,22,0.1); padding: 7px 10px; border-radius: 8px; margin-top: 8px;">
          <app-icon name="alert" :size="13" /> {{ balanceMigrateModal.errorMsg }}
        </div>

        <div style="display: flex; gap: 8px; margin-top: 14px;">
          <button type="button" class="btn-secondary" style="flex: 1; justify-content: center; padding: 10px;" @click="cancelBalanceMigrationModal">
            取消
          </button>
          <button type="button" class="btn-primary" style="flex: 1.4; justify-content: center; padding: 10px;" @click="confirmBalanceMigration">
            确认
          </button>
        </div>
      </div>
    </div>

    <!-- ============================================== -->
    <!-- 弹窗 3.6: 全场景重名账户防重与分流引导弹窗           -->
    <!-- ============================================== -->
    <div v-if="duplicateAccountModal.visible" class="modal-backdrop" @click.self="cancelDuplicateRename">
      <div class="modal-box" style="max-width: 440px;">
        <div class="modal-header">
          <div class="modal-title" style="font-size: 15.5px;">
            <span v-if="duplicateAccountModal.kind === 'A1'">「{{ duplicateAccountModal.fullDisplayName }}」已包含子账户</span>
            <span v-else-if="duplicateAccountModal.kind === 'A2'">已存在独立账户「{{ duplicateAccountModal.fullDisplayName }}」</span>
            <span v-else>已存在同名子账户「{{ duplicateAccountModal.fullDisplayName }}」</span>
          </div>
          <button class="btn-close" @click="cancelDuplicateRename">✕</button>
        </div>

        <div style="font-size: 13px; line-height: 1.6; color: var(--text-main); background: var(--bg-subtle); padding: 11px 13px; border-radius: 12px; border: 1px solid var(--border-subtle); margin-bottom: 12px;">
          <template v-if="duplicateAccountModal.kind === 'A1'">
            「<strong>{{ duplicateAccountModal.fullDisplayName }}</strong>」下已有子账户，金额由子账户自动汇总。本次
            <strong style="color: var(--primary);">¥{{ formatNumber(duplicateAccountModal.addBalance) }}</strong>
            只能作为子账户存入，请选择：
          </template>
          <template v-else>
            当前「<strong>{{ duplicateAccountModal.fullDisplayName }}</strong>」余额为
            <strong style="color: var(--primary);">¥{{ formatNumber(duplicateAccountModal.oldBalance) }}</strong>。
            请选择本次 <strong style="color: var(--primary);">¥{{ formatNumber(duplicateAccountModal.addBalance) }}</strong> 的处理方式：
          </template>
        </div>

        <div v-if="duplicateAccountModal.subError" style="font-size: 12px; font-weight: 700; color: #ea580c; background: rgba(249,115,22,0.1); padding: 6px 10px; border-radius: 8px; margin-bottom: 10px;">
          {{ duplicateAccountModal.subError }}
        </div>

        <!-- 分支 A1：母账户已有子账户 -->
        <template v-if="duplicateAccountModal.kind === 'A1'">
          <div class="migrate-radio-card active" style="cursor: default;">
            <div style="font-size: 13.5px; font-weight: 800; color: var(--text-main); margin-bottom: 8px;">
              1. 作为「{{ duplicateAccountModal.fullDisplayName }}」的新子账户存入（推荐）
            </div>
            <div style="display: flex; gap: 8px; align-items: center;">
              <input type="text" v-model="duplicateAccountModal.newSubName" class="form-input" placeholder="子账户名称，如：存款" style="flex: 1; height: 38px; min-height: 38px; max-height: 38px; line-height: normal; padding: 0 10px; font-size: 13px;" />
              <button type="button" class="btn-primary" style="padding: 8px 14px; font-size: 13px; white-space: nowrap;" @click="confirmA1CreateSubAccount">
                确认存入
              </button>
            </div>
          </div>

          <div class="migrate-radio-card" style="cursor: default;">
            <div style="font-size: 13.5px; font-weight: 800; color: var(--text-main); margin-bottom: 8px;">
              2. 并入已有子账户
            </div>
            <div style="display: flex; gap: 8px; align-items: center;">
              <select v-model="duplicateAccountModal.selectedChildId" class="form-select" style="flex: 1; height: 38px; min-height: 38px; max-height: 38px; line-height: normal; padding: 0 28px 0 10px; font-size: 13px;">
                <option v-for="c in duplicateAccountModal.children" :key="c.id" :value="c.id">{{ c.name }} (¥{{ formatNumber(c.balance) }})</option>
              </select>
              <button type="button" class="btn-primary" style="padding: 8px 14px; font-size: 13px; white-space: nowrap;" :disabled="!duplicateAccountModal.selectedChildId" @click="confirmA1MergeExistingChild">
                确认并入
              </button>
            </div>
          </div>

          <button type="button" class="btn-secondary" style="width: 100%; justify-content: center; padding: 10px;" @click="cancelDuplicateRename">
            3. 改名新建独立账户
          </button>
        </template>

        <!-- 分支 A2：独立同名主账户 -->
        <template v-else-if="duplicateAccountModal.kind === 'A2'">
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <button type="button" class="btn-primary" style="width: 100%; justify-content: center; padding: 11px;" @click="confirmDuplicateMerge">
              直接合并余额（合并后 ¥{{ formatNumber(duplicateAccountModal.mergedBalance) }}）
            </button>
            <button type="button" class="btn-secondary" style="width: 100%; justify-content: center; padding: 10px; color: var(--primary); border-color: rgba(59,130,246,0.35);" @click="confirmA2ConvertToSubAccount">
              转为子账户归入「{{ duplicateAccountModal.fullDisplayName }}」名下
            </button>
            <button type="button" class="btn-secondary" style="width: 100%; justify-content: center; padding: 10px;" @click="cancelDuplicateRename">
              改名新建独立账户
            </button>
          </div>
        </template>

        <!-- 分支 B：同母账户下已存在同名子账户 -->
        <template v-else>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <button type="button" class="btn-primary" style="width: 100%; justify-content: center; padding: 11px;" @click="confirmDuplicateMerge">
              直接合并余额（合并后 ¥{{ formatNumber(duplicateAccountModal.mergedBalance) }}）
            </button>
            <button type="button" class="btn-secondary" style="width: 100%; justify-content: center; padding: 10px;" @click="cancelDuplicateRename">
              修改名称新建
            </button>
          </div>
        </template>
      </div>
    </div>

    <!-- ============================================== -->
    <!-- 弹窗 3.7: 一键多笔余额拆分器                       -->
    <!-- ============================================== -->
    <div v-if="batchSplitModal.visible" class="modal-backdrop" @click.self="closeBatchSplitModal">
      <div class="modal-box" style="max-width: 520px; max-height: 85vh; overflow-y: auto;">
        <div class="modal-header">
          <div class="modal-title" style="font-size: 15.5px;">
            <span><app-icon name="balance" :size="15" /> 拆分「{{ batchSplitModal.parentName }}」余额（总额 ¥{{ formatNumber(batchSplitModal.totalBalance) }}）</span>
          </div>
          <button class="btn-close" @click="closeBatchSplitModal">✕</button>
        </div>

        <div style="font-size: 12px; color: var(--text-muted); line-height: 1.5; margin-bottom: 12px;">
          将总额分配到不同子账户（已分配 ¥{{ formatNumber(batchSplitRowsSum) }}，未分配的剩余金额将自动保留在下方指定子账户中；同名子账户将保留原有流水记录）。
        </div>

        <div v-for="(row, rIdx) in batchSplitModal.rows" :key="row.uid" class="split-row-item">
          <div class="split-row-line" style="display: flex; align-items: center; gap: 8px;">
            <button
              type="button"
              class="split-icon-btn split-ctrl"
              :class="{ active: batchSplitModal.activeIconPickerTarget === row.uid }"
              @click="toggleSplitIconPicker(row.uid)"
              title="选择子账户图标"
              style="width: 40px; height: 40px; box-sizing: border-box; margin: 0; vertical-align: middle; border-radius: 10px;"
            >
              <img v-if="getAccountIconImg({ icon: row.icon, name: row.name, type: row.type })" :src="getAccountIconImg({ icon: row.icon, name: row.name, type: row.type })" style="width: 22px; height: 22px; object-fit: contain;" alt="" />
              <span v-else>{{ row.icon || inferSubAccountIcon(row.name, row.type) }}</span>
            </button>
            <input
              type="text"
              v-model="row.name"
              @input="onSplitRowNameInput(row)"
              class="form-input split-ctrl"
              placeholder="子账户名称"
              style="flex: 1.25; min-width: 0; height: 40px; box-sizing: border-box; margin: 0; vertical-align: middle; font-size: 13px; border-radius: 10px; padding: 0 9px;"
            />
            <select
              v-model="row.type"
              @change="onSplitRowTypeChange(row)"
              class="form-select split-ctrl"
              style="flex: 1; min-width: 0; height: 40px; box-sizing: border-box; margin: 0; vertical-align: middle; font-size: 13px; border-radius: 10px; padding: 0 6px;"
            >
              <option value="bank">储蓄/银行卡</option>
              <option value="cash">活期/零钱</option>
              <option value="investment">投资理财</option>
              <option value="other">其他资产</option>
            </select>
            <input
              type="number"
              step="0.01"
              min="0"
              v-model.number="row.amount"
              class="form-input split-ctrl"
              placeholder="金额 ¥"
              style="flex: 0.85; min-width: 68px; height: 40px; box-sizing: border-box; margin: 0; vertical-align: middle; font-size: 13px; font-weight: 700; border-radius: 10px; padding: 0 8px;"
            />
            <button
              type="button"
              class="btn-sm danger split-ctrl"
              style="width: 38px; flex-shrink: 0; height: 40px; box-sizing: border-box; margin: 0; vertical-align: middle; font-size: 13px; border-radius: 10px; padding: 0; display: inline-flex; align-items: center; justify-content: center;"
              @click="removeBatchSplitRow(rIdx)"
              title="删除此项"
            >✕</button>
          </div>

          <div v-if="batchSplitModal.activeIconPickerTarget === row.uid" class="split-icon-popover">
            <div class="split-icon-grid">
              <button
                v-for="item in accountIconList"
                :key="item.icon"
                type="button"
                class="split-icon-opt"
                :class="{ active: row.icon === item.icon }"
                :title="item.label"
                @click="selectSplitRowIcon(row, item.icon)"
              >
                <img v-if="getCategoryImg(item.label) || getCategoryImg(item.icon)" :src="getCategoryImg(item.label) || getCategoryImg(item.icon)" style="width: 22px; height: 22px; object-fit: contain;" :alt="item.label" />
                <span v-else>{{ item.icon }}</span>
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="btn-secondary"
          style="width: 100%; height: 40px; justify-content: center; box-sizing: border-box; padding: 0 12px; font-size: 13px; border-radius: 10px; margin: 0 0 12px 0; border-style: dashed; display: inline-flex; align-items: center;"
          @click="addBatchSplitRow"
        >+ 添加一项</button>

        <!-- 剩余归属子账户高亮计算栏 -->
        <div
          style="border-radius: 12px; padding: 12px; border: 1.5px solid; margin-bottom: 12px;"
          :style="isBatchSplitOverBudget || batchSplitHasNegative
            ? 'background: rgba(239,68,68,0.08); border-color: rgba(239,68,68,0.45);'
            : (batchSplitRemainder === 0
              ? 'background: rgba(16,185,129,0.08); border-color: rgba(16,185,129,0.35);'
              : 'background: rgba(59,130,246,0.07); border-color: rgba(59,130,246,0.35);')"
        >
          <div v-if="batchSplitHasNegative" style="font-size: 13px; font-weight: 800; color: #dc2626;">
            <app-icon name="alert" :size="13"></app-icon> 拆分辨目金额不能为负数，请修正后保存
          </div>
          <div v-else-if="isBatchSplitOverBudget" style="font-size: 13px; font-weight: 800; color: #dc2626;">
            <app-icon name="alert" :size="13"></app-icon> 拆分辨目总额（¥{{ formatNumber(batchSplitRowsSum) }}）已超出账户总额 ¥{{ formatNumber(batchSplitModal.totalBalance) }}，超额 ¥{{ formatNumber(Math.abs(batchSplitRemainder)) }}，请调小各行金额
          </div>
          <template v-else>
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span style="font-size: 13px; font-weight: 800; color: var(--text-main);">
                剩余自动归入「{{ batchSplitModal.fallbackName || '存款' }}」的金额：
              </span>
              <span style="font-size: 16px; font-weight: 800;" :style="{ color: batchSplitRemainder > 0 ? 'var(--primary)' : '#059669' }">
                ¥{{ formatNumber(batchSplitRemainder) }}
              </span>
            </div>

            <template v-if="batchSplitRemainder > 0">
              <div class="split-fallback-grid">
                <div style="flex: 1.35; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
                  <span style="display: block; font-size: 11px; font-weight: 700; line-height: 16px; margin: 0; color: var(--text-muted);">剩余归属子账户</span>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <button
                      type="button"
                      class="split-icon-btn split-ctrl"
                      :class="{ active: batchSplitModal.activeIconPickerTarget === 'fallback' }"
                      @click="toggleSplitIconPicker('fallback')"
                      title="选择剩余归属子账户图标"
                      style="width: 40px; height: 40px; box-sizing: border-box; margin: 0; vertical-align: middle; border-radius: 10px;"
                    >
                      <img v-if="getAccountIconImg({ icon: batchSplitModal.fallbackIcon, name: batchSplitModal.fallbackName, type: batchSplitModal.fallbackType })" :src="getAccountIconImg({ icon: batchSplitModal.fallbackIcon, name: batchSplitModal.fallbackName, type: batchSplitModal.fallbackType })" style="width: 22px; height: 22px; object-fit: contain;" alt="" />
                      <span v-else>{{ batchSplitModal.fallbackIcon || inferSubAccountIcon(batchSplitModal.fallbackName, batchSplitModal.fallbackType) }}</span>
                    </button>
                    <input
                      type="text"
                      class="form-input split-ctrl"
                      v-model="batchSplitModal.fallbackName"
                      @input="onSplitFallbackNameInput"
                      placeholder="存款"
                      style="flex: 1; min-width: 0; height: 40px; box-sizing: border-box; margin: 0; vertical-align: middle; font-size: 13px; border-radius: 10px; padding: 0 9px;"
                    />
                  </div>
                </div>
                <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
                  <span style="display: block; font-size: 11px; font-weight: 700; line-height: 16px; margin: 0; color: var(--text-muted);">账户类型</span>
                  <select
                    class="form-select split-ctrl"
                    v-model="batchSplitModal.fallbackType"
                    @change="onSplitFallbackTypeChange"
                    style="width: 100%; height: 40px; box-sizing: border-box; margin: 0; vertical-align: middle; font-size: 13px; border-radius: 10px; padding: 0 8px;"
                  >
                    <option value="bank">储蓄/银行卡</option>
                    <option value="cash">活期/零钱</option>
                    <option value="investment">投资理财</option>
                    <option value="other">其他资产</option>
                  </select>
                </div>
              </div>

              <div v-if="batchSplitModal.activeIconPickerTarget === 'fallback'" class="split-icon-popover">
                <div class="split-icon-grid">
                  <button
                    v-for="item in accountIconList"
                    :key="item.icon"
                    type="button"
                    class="split-icon-opt"
                    :class="{ active: batchSplitModal.fallbackIcon === item.icon }"
                    :title="item.label"
                    @click="selectSplitFallbackIcon(item.icon)"
                  >
                    <img v-if="getCategoryImg(item.label) || getCategoryImg(item.icon)" :src="getCategoryImg(item.label) || getCategoryImg(item.icon)" style="width: 22px; height: 22px; object-fit: contain;" :alt="item.label" />
                    <span v-else>{{ item.icon }}</span>
                  </button>
                </div>
              </div>
            </template>

            <div v-else style="font-size: 11.5px; color: #059669; font-weight: 700; margin-top: 4px;">
              ✓ 总额已全部分配到以上各项
            </div>
          </template>
        </div>

        <div v-if="batchSplitModal.errorMsg" style="font-size: 12px; font-weight: 700; color: #dc2626; background: rgba(239,68,68,0.09); padding: 7px 10px; border-radius: 8px; margin-bottom: 10px;">
          <app-icon name="alert" :size="13" /> {{ batchSplitModal.errorMsg }}
        </div>

        <div style="display: flex; align-items: center; gap: 8px;">
          <button
            type="button"
            class="btn-secondary split-modal-btn"
            style="flex: 1; height: 44px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;"
            :disabled="batchSplitModal.saving"
            @click="closeBatchSplitModal"
          >
            取消
          </button>
          <button
            type="button"
            class="btn-primary split-modal-btn"
            style="flex: 1.5; height: 44px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;"
            :disabled="batchSplitModal.saving || isBatchSplitOverBudget || batchSplitHasNegative"
            @click="confirmBatchSplit"
          >
            {{ batchSplitModal.saving ? '拆分中...' : '确认拆分' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ============================================== -->
    <!-- 弹窗 4: 账户展示顺序自定义调整弹窗                -->
    <!-- ============================================== -->
    <div v-if="showReorderModal" class="modal-backdrop" @click.self="showReorderModal = false">
      <div class="modal-box" style="max-width: 480px;">
        <div class="modal-header">
          <div class="modal-title" style="display: flex; align-items: center; gap: 6px;">
            <app-icon name="sort" :size="15" />
            <span>调整账户展示顺序</span>
          </div>
          <button class="btn-close" @click="showReorderModal = false">✕</button>
        </div>

        <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 12px;">
          点击按钮可快速调整账户在列表和总览页面的展示顺序，即时生效并持久化保存：
        </div>

        <div style="display: flex; flex-direction: column; gap: 8px; max-height: 58vh; overflow-y: auto; padding-right: 2px;">
          <div
            v-for="(acc, index) in accounts"
            :key="acc.id"
            style="display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; background: var(--bg-subtle); border: 1px solid var(--border-subtle); border-radius: 10px;"
          >
            <div style="display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1;">
              <span style="font-size: 11px; font-weight: 800; color: var(--text-muted); width: 18px; text-align: center;">{{ index + 1 }}</span>
              <img v-if="getAccountIconImg(acc)" :src="getAccountIconImg(acc)" class="w-10 h-10 object-contain" style="width: 24px; height: 24px;" :alt="acc.name" />
              <span v-else style="font-size: 20px;">{{ acc.icon || getAccountEmoji(acc.type) }}</span>
              <div style="min-width: 0; flex: 1;">
                <div style="font-weight: 700; font-size: 13.5px; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  {{ getAccountHierarchyLabel(acc) }}
                </div>
                <div style="font-size: 11px; color: var(--text-muted);">
                  {{ getAccountTypeLabel(acc.type) }} · ¥{{ formatNumber(getAccountDisplayBalance(acc)) }}
                </div>
              </div>
            </div>

            <!-- 操作按钮组: 置顶 / 上移 / 下移 / 置底 -->
            <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
              <button class="btn-sm" :disabled="index === 0" @click="moveAccount(acc.id, 'top')" title="置顶" style="padding: 4px 7px; font-size: 11px;"><app-icon name="chevrons-up" :size="12" /></button>
              <button class="btn-sm" :disabled="index === 0" @click="moveAccount(acc.id, -1)" title="上移" style="padding: 4px 7px; font-size: 11px;"><app-icon name="arrow-up" :size="12" /></button>
              <button class="btn-sm" :disabled="index === accounts.length - 1" @click="moveAccount(acc.id, 1)" title="下移" style="padding: 4px 7px; font-size: 11px;"><app-icon name="arrow-down" :size="12" /></button>
              <button class="btn-sm" :disabled="index === accounts.length - 1" @click="moveAccount(acc.id, 'bottom')" title="置底" style="padding: 4px 7px; font-size: 11px;"><app-icon name="chevrons-down" :size="12" /></button>
            </div>
          </div>
        </div>

        <button class="btn-primary" style="width: 100%; justify-content: center; padding: 11px; font-size: 14px; margin-top: 14px;" @click="showReorderModal = false">
          完成排序
        </button>
      </div>
    </div>

    `
  };
});
