(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root.Vue);
  } else {
    root.AnalyticsTab = factory(root.Vue);
  }
})(typeof self !== "undefined" ? self : this, function (Vue) {
  const { ref, toRef } = Vue || {};

  return {
    name: "AnalyticsTab",
    props: {
      ctx: { type: Object, required: true }
    },
    setup(props) {
      const expandedRecurringIds = ref([]);
      const toggleRecurringExpand = (id) => {
        const key = String(id);
        if (expandedRecurringIds.value.includes(key)) {
          expandedRecurringIds.value = expandedRecurringIds.value.filter(x => x !== key);
        } else {
          expandedRecurringIds.value = [...expandedRecurringIds.value, key];
        }
      };
      const bindings = { expandedRecurringIds, toggleRecurringExpand };
      for (const k of Object.keys(props.ctx || {})) {
        bindings[k] = typeof props.ctx[k] === "function" ? props.ctx[k] : toRef(props.ctx, k);
      }
      return bindings;
    },
    template: `
      <div v-if="currentTab === 'analytics'" style="display: flex; flex-direction: column; gap: 14px;">

        <!-- 子页面切换: 图表分析 / 日历账单 / 物记 / 常付 -->
        <div class="filter-pills" style="margin-bottom: 2px; display: flex; width: 100%; gap: 6px;">
          <button
            class="pill"
            style="flex: 1; min-width: 0; padding: 0 4px; font-size: 12px; text-align: center; font-weight: 700;"
            :class="{ active: analyticsSubView === 'chart' }"
            @click="analyticsSubView = 'chart'"
          >
            <img src="icons/category/图表.png" style="width:15px;height:15px;object-fit:contain;vertical-align:-2px;margin-right:3px;" alt=""> 图表
          </button>
          <button
            class="pill"
            style="flex: 1; min-width: 0; padding: 0 4px; font-size: 12px; text-align: center; font-weight: 700;"
            :class="{ active: analyticsSubView === 'calendar' }"
            @click="analyticsSubView = 'calendar'"
          >
            <img src="icons/category/日历.png" style="width:15px;height:15px;object-fit:contain;vertical-align:-2px;margin-right:3px;" alt=""> 日历
          </button>
          <button
            class="pill"
            style="flex: 1; min-width: 0; padding: 0 4px; font-size: 12px; text-align: center; font-weight: 700;"
            :class="{ active: analyticsSubView === 'things' }"
            @click="analyticsSubView = 'things'"
          >
            <img src="icons/category/物记实体资产.png" style="width:15px;height:15px;object-fit:contain;vertical-align:-2px;margin-right:3px;" alt=""> 物记
          </button>
          <button
            class="pill"
            style="flex: 1; min-width: 0; padding: 0 4px; font-size: 12px; text-align: center; font-weight: 700;"
            :class="{ active: analyticsSubView === 'recurring' }"
            @click="analyticsSubView = 'recurring'"
          >
            <img src="icons/category/常付订阅.png" style="width:15px;height:15px;object-fit:contain;vertical-align:-2px;margin-right:3px;" alt=""> 常付
          </button>
        </div>

        <template v-if="analyticsSubView === 'chart'">
        <!-- 1. 月份/年份筛选与总体收支卡片 -->
        <div class="card">
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                <img src="icons/category/图表.png" style="width:18px;height:18px;object-fit:contain;flex-shrink:0;" alt="">
                <span style="font-weight: 800; font-size: 16px; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">{{ analyticsTimeMode === 'year' ? '年度流水统计分析' : '月度流水统计分析' }}</span>
              </div>
              <select
                v-if="hasMultipleBooks"
                v-model="analyticsFilterBook"
                class="pill pill-select"
                :class="{ active: analyticsFilterBook !== '' }"
                style="height: 28px; min-height: 28px; font-size: 12px; padding: 0 24px 0 10px; flex-shrink: 0;"
              >
                <option value="">全部账本</option>
                <option value="__daily__">日常账本</option>
                <option v-for="b in availableBooks" :key="b" :value="b">{{ b }}</option>
              </select>
            </div>

            <!-- 月度 / 年度 模式切换 Tab 与时间筛选器 -->
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <div class="filter-pills" style="margin: 0; gap: 8px; flex-shrink: 0;">
                <button class="pill" style="height: 28px; padding: 0 12px; font-size: 12px;" :class="{ active: analyticsTimeMode === 'month' }" @click="analyticsTimeMode = 'month'">按月</button>
                <button class="pill" style="height: 28px; padding: 0 12px; font-size: 12px;" :class="{ active: analyticsTimeMode === 'year' }" @click="analyticsTimeMode = 'year'">按年</button>
              </div>

              <!-- 原生月份选择器 (胶囊视觉居中 + 原生月历选择器浮层) -->
              <div v-if="analyticsTimeMode === 'month'" style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                <button class="btn-sm analytics-step-btn" style="width: 28px; height: 28px; padding: 0; justify-content: center;" @click="changeAnalyticsMonth(-1)" title="上个月"><app-icon name="chevron-left" :size="13" /></button>
                <label class="analytics-month-picker-wrap" title="选择统计月份">
                  <span class="analytics-period-pill" style="height: 28px; line-height: 28px; font-size: 12px; padding: 0 12px;">{{ formattedAnalyticsMonth }}</span>
                  <input
                    type="month"
                    v-model="selectedAnalyticsMonth"
                    class="analytics-month-native-overlay"
                    aria-label="选择统计月份"
                    @click="openAnalyticsMonthPicker"
                  />
                </label>
                <button class="btn-sm analytics-step-btn" style="width: 28px; height: 28px; padding: 0; justify-content: center;" @click="changeAnalyticsMonth(1)" title="下个月"><app-icon name="chevron-right" :size="13" /></button>
              </div>

              <!-- 年度快速步进选择器 -->
              <div v-else style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                <button class="btn-sm analytics-step-btn" style="width: 28px; height: 28px; padding: 0; justify-content: center;" @click="changeAnalyticsYear(-1)" title="上一年"><app-icon name="chevron-left" :size="13" /></button>
                <span class="analytics-period-pill" style="height: 28px; line-height: 28px; font-size: 12px; padding: 0 12px;">
                  {{ selectedAnalyticsYear }} 年
                </span>
                <button class="btn-sm analytics-step-btn" style="width: 28px; height: 28px; padding: 0; justify-content: center;" @click="changeAnalyticsYear(1)" title="下一年"><app-icon name="chevron-right" :size="13" /></button>
              </div>
            </div>

            <div v-if="analyticsTimeMode === 'month' && monthlyCycleStartDay > 1" style="font-size: 11px; color: var(--primary); font-weight: 600; background: rgba(225, 29, 72, 0.06); padding: 4px 10px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
              <span>账期口径：每月 {{ monthlyCycleStartDay }} 号起（{{ analyticsCycleRange.startDate }} ~ {{ analyticsCycleRange.endDate }}）</span>
            </div>
          </div>

          <!-- 当期总览三指标卡片 -->
          <div class="analytics-summary-grid">
            <div class="analytics-stat-card">
              <span class="analytics-stat-label">{{ analyticsTimeMode === 'year' ? '全年支出' : '当月支出' }}</span>
              <span class="analytics-stat-val amt-expense">
                ¥ {{ hideAmount ? '•••' : formatNumber(monthlyAnalytics.totalExpense) }}
              </span>
            </div>
            <div class="analytics-stat-card">
              <span class="analytics-stat-label">{{ analyticsTimeMode === 'year' ? '全年收入' : '当月收入' }}</span>
              <span class="analytics-stat-val amt-income">
                ¥ {{ hideAmount ? '•••' : formatNumber(monthlyAnalytics.totalIncome) }}
              </span>
            </div>
            <div class="analytics-stat-card">
              <span class="analytics-stat-label">{{ analyticsTimeMode === 'year' ? '全年结余' : '当月结余' }}</span>
              <span
                class="analytics-stat-val"
                :class="monthlyAnalytics.balance >= 0 ? 'amt-income' : 'amt-expense'"
              >
                {{ monthlyAnalytics.balance >= 0 ? '+' : '' }}¥ {{ hideAmount ? '•••' : formatNumber(monthlyAnalytics.balance) }}
              </span>
            </div>
          </div>

          <div class="analytics-footer-note" style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 10px; font-size: 11px; color: var(--text-muted); white-space: nowrap;">
            <span style="flex-shrink: 0;">统计范围：全部收支</span>
            <span style="overflow: hidden; text-overflow: ellipsis;">共 {{ monthlyAnalytics.totalCount }} 笔<span v-if="monthlyAnalytics.pureCount > 0">（含 {{ monthlyAnalytics.pureCount }} 笔纯流水）</span></span>
          </div>
        </div>

        <!-- 2. 消费支出分类排行榜与扇区直标环形饼图 -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10h-10z"/>
              </svg>
              <span>消费支出分类排行</span>
            </div>
            <span style="font-size: 12px; color: var(--text-muted);">按支出金额降序</span>
          </div>

          <div v-if="monthlyCategoryExpenses.length === 0" class="empty-state">
            <div class="empty-icon"><app-icon name="info" :size="28"></app-icon></div>
            <div>该{{ analyticsTimeMode === 'year' ? '年份' : '月份' }}暂无支出流水记录</div>
          </div>

          <div v-else style="display: flex; flex-direction: column; gap: 12px;">
            <!-- SVG 扇区外部引导线直标纯文字（分类名称 + 百分比，颜色与扇区一一对应）环形饼图 -->
            <div class="pie-chart-wrapper">
              <svg viewBox="0 0 390 240" class="pie-svg-canvas">
                <template v-for="(seg, idx) in expensePieData.slices" :key="seg.category + '-' + idx">
                  <circle
                    v-if="seg.isFull"
                    :cx="expensePieData.cx"
                    :cy="expensePieData.cy"
                    :r="(expensePieData.R + expensePieData.r) / 2"
                    fill="none"
                    :stroke="seg.color"
                    :stroke-width="expensePieData.R - expensePieData.r"
                  />
                  <path
                    v-else
                    :d="seg.path"
                    :fill="seg.color"
                    stroke="var(--bg-subtle)"
                    stroke-width="1.2"
                  />
                </template>
                <!-- 中心圆孔背景 -->
                <circle :cx="expensePieData.cx" :cy="expensePieData.cy" :r="expensePieData.r - 1.5" fill="var(--bg-card)" stroke="var(--border-subtle)" stroke-width="1" />
                <text :x="expensePieData.cx" :y="expensePieData.cy - 7" text-anchor="middle" font-size="10" font-weight="600" fill="var(--text-muted)">
                  {{ analyticsTimeMode === 'year' ? '全年支出' : '月支出' }}
                </text>
                <text :x="expensePieData.cx" :y="expensePieData.cy + 11" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--text-main)">
                  ¥{{ hideAmount ? '•••' : formatNumber(monthlyAnalytics.totalExpense) }}
                </text>
                <!-- 扇区外圆周平滑引导线与对齐列标签 -->
                <g v-for="(lbl, lIdx) in expensePieData.labels" :key="'exp-lbl-' + lIdx">
                  <circle :cx="lbl.dotX" :cy="lbl.dotY" r="2.2" :fill="lbl.color" />
                  <path :d="lbl.path" fill="none" :stroke="lbl.color" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.88" />
                  <text
                    :x="lbl.textX"
                    :y="lbl.textY + 3.6"
                    :text-anchor="lbl.anchor"
                    font-size="10.5"
                    font-weight="700"
                    :fill="lbl.color"
                  >{{ lbl.label }}</text>
                </g>
              </svg>
            </div>

            <!-- 分类进度条排行榜 -->
            <div style="display: flex; flex-direction: column; gap: 8px;">
              <div
                v-for="item in monthlyCategoryExpenses"
                :key="item.category"
                class="analytics-cat-item"
              >
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <img v-if="getCategoryImg(item.category)" :src="getCategoryImg(item.category)" class="w-10 h-10 object-contain" style="width: 20px; height: 20px;" :alt="item.category" />
                    <app-icon v-else name="tag" :size="16"></app-icon>
                    <span style="font-size: 14px; font-weight: 700; color: var(--text-main);">{{ item.category }}</span>
                    <span style="font-size: 11px; color: var(--text-muted);">({{ item.count }} 笔)</span>
                  </div>
                  <div style="text-align: right;">
                    <span style="font-size: 14px; font-weight: 700; color: var(--text-main);">
                      ¥ {{ hideAmount ? '•••' : formatNumber(item.amount) }}
                    </span>
                    <span style="font-size: 12px; font-weight: 600; color: var(--text-muted); margin-left: 6px;">
                      {{ item.percent }}%
                    </span>
                  </div>
                </div>

                <!-- 原生 CSS 进度条 -->
                <div class="analytics-progress-track">
                  <div
                    class="analytics-progress-fill"
                    :style="{ width: item.percent + '%', backgroundColor: item.color }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2.5 按自定义标签统计 -->
        <div v-if="analyticsTagStats && analyticsTagStats.length > 0" class="card">
          <div class="card-header">
            <div class="card-title">
              <span><app-icon name="tag" :size="14"></app-icon> 按自定义标签统计</span>
            </div>
            <span style="font-size: 11.5px; color: var(--text-muted);">点击标签看明细</span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            <div
              v-for="tg in analyticsTagStats"
              :key="'st-tg-' + tg.tag"
              style="cursor: pointer;"
              @click="jumpToTagTransactions(tg.tag)"
            >
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; font-weight: 700; gap: 8px;">
                <span style="color: var(--text-main);">#{{ tg.tag }} <span style="font-size: 11px; font-weight: 500; color: var(--text-muted);">({{ tg.count }} 笔)</span></span>
                <span style="white-space: nowrap;">
                  <span v-if="tg.expense > 0" style="color: var(--text-main);">¥{{ hideAmount ? '•••' : formatNumber(tg.expense) }}</span>
                  <span v-else-if="tg.income > 0" style="color: #10b981;">+¥{{ hideAmount ? '•••' : formatNumber(tg.income) }}</span>
                  <span v-if="tg.percent > 0" style="font-size: 11px; color: var(--text-muted); margin-left: 4px;">({{ tg.percent }}%)</span>
                </span>
              </div>
              <div v-if="tg.percent > 0" style="height: 6px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; margin-top: 5px;">
                <div style="height: 100%; border-radius: 999px; background: var(--primary);" :style="{ width: tg.percent + '%' }"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. 收入分类排行与环形饼图 -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              <span><app-icon name="trending-up" :size="14"></app-icon> 收入分类排行</span>
            </div>
            <span style="font-size: 12px; color: var(--text-muted);">按收入金额降序</span>
          </div>

          <div v-if="monthlyCategoryIncomes.length === 0" class="empty-state">
            <div class="empty-icon"><app-icon name="trending-up" :size="28"></app-icon></div>
            <div>该{{ analyticsTimeMode === 'year' ? '年份' : '月份' }}暂无收入流水记录</div>
          </div>

          <div v-else style="display: flex; flex-direction: column; gap: 12px;">
            <!-- SVG 收入扇区外部引导线直标环形饼图 (严格居中 + 文字与扇区同色) -->
            <div class="pie-chart-wrapper">
              <svg viewBox="0 0 390 240" class="pie-svg-canvas">
                <template v-for="(seg, idx) in incomePieData.slices" :key="seg.category + '-' + idx">
                  <circle
                    v-if="seg.isFull"
                    :cx="incomePieData.cx"
                    :cy="incomePieData.cy"
                    :r="(incomePieData.R + incomePieData.r) / 2"
                    fill="none"
                    :stroke="seg.color"
                    :stroke-width="incomePieData.R - incomePieData.r"
                  />
                  <path
                    v-else
                    :d="seg.path"
                    :fill="seg.color"
                    stroke="var(--bg-subtle)"
                    stroke-width="1.2"
                  />
                </template>
                <circle :cx="incomePieData.cx" :cy="incomePieData.cy" :r="incomePieData.r - 1.5" fill="var(--bg-card)" stroke="var(--border-subtle)" stroke-width="1" />
                <text :x="incomePieData.cx" :y="incomePieData.cy - 7" text-anchor="middle" font-size="10" font-weight="600" fill="var(--text-muted)">
                  {{ analyticsTimeMode === 'year' ? '全年收入' : '月收入' }}
                </text>
                <text :x="incomePieData.cx" :y="incomePieData.cy + 11" text-anchor="middle" font-size="11.5" font-weight="800" fill="#10b981">
                  ¥{{ hideAmount ? '•••' : formatNumber(monthlyAnalytics.totalIncome) }}
                </text>
                <g v-for="(lbl, lIdx) in incomePieData.labels" :key="'inc-lbl-' + lIdx">
                  <circle :cx="lbl.dotX" :cy="lbl.dotY" r="2.2" :fill="lbl.color" />
                  <path :d="lbl.path" fill="none" :stroke="lbl.color" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.88" />
                  <text
                    :x="lbl.textX"
                    :y="lbl.textY + 3.6"
                    :text-anchor="lbl.anchor"
                    font-size="10.5"
                    font-weight="700"
                    :fill="lbl.color"
                  >{{ lbl.label }}</text>
                </g>
              </svg>
            </div>

            <div style="display: flex; flex-direction: column; gap: 8px;">
              <div
                v-for="item in monthlyCategoryIncomes"
                :key="item.category"
                class="analytics-cat-item"
              >
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <img v-if="getCategoryImg(item.category)" :src="getCategoryImg(item.category)" class="w-10 h-10 object-contain" style="width: 20px; height: 20px;" :alt="item.category" />
                    <app-icon v-else name="tag" :size="16"></app-icon>
                    <span style="font-size: 14px; font-weight: 700; color: var(--text-main);">{{ item.category }}</span>
                    <span style="font-size: 11px; color: var(--text-muted);">({{ item.count }} 笔)</span>
                  </div>
                  <div style="text-align: right;">
                    <span style="font-size: 14px; font-weight: 700; color: #10b981;">
                      +¥ {{ hideAmount ? '•••' : formatNumber(item.amount) }}
                    </span>
                    <span style="font-size: 12px; font-weight: 600; color: var(--text-muted); margin-left: 6px;">
                      {{ item.percent }}%
                    </span>
                  </div>
                </div>

                <div class="analytics-progress-track">
                  <div
                    class="analytics-progress-fill"
                    :style="{ width: item.percent + '%', backgroundColor: item.color }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        </template>

        <!-- 日历形式的“日账单”视图 -->
        <div v-if="analyticsSubView === 'calendar'" style="display: flex; flex-direction: column; gap: 14px;">
          <!-- 1. 月份切换与当月日历汇总 -->
          <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <img src="icons/category/日历.png" style="width:18px;height:18px;object-fit:contain;" alt="">
                <span style="font-weight: 800; font-size: 16px; color: var(--text-main);">{{ calendarYear }} 年 {{ calendarMonth }} 月日账单</span>
              </div>
              <div style="display: flex; align-items: center; gap: 6px;">
                <button class="btn-sm" @click="changeCalendarMonth(-1)" title="上个月"><app-icon name="chevron-left" :size="13" /></button>
                <button class="btn-sm" @click="jumpToToday" title="返回今天">今天</button>
                <button class="btn-sm" @click="changeCalendarMonth(1)" title="下个月"><app-icon name="chevron-right" :size="13" /></button>
              </div>
            </div>

            <!-- 当月日历汇总统计 -->
            <div class="analytics-summary-grid" style="margin-top: 10px;">
              <div class="analytics-stat-card">
                <span class="analytics-stat-label">当月总支出</span>
                <span class="analytics-stat-val amt-expense">
                  ¥ {{ hideAmount ? '•••' : formatNumber(calendarMonthSummary.totalExpense) }}
                </span>
              </div>
              <div class="analytics-stat-card">
                <span class="analytics-stat-label">当月总收入</span>
                <span class="analytics-stat-val amt-income">
                  ¥ {{ hideAmount ? '•••' : formatNumber(calendarMonthSummary.totalIncome) }}
                </span>
              </div>
              <div class="analytics-stat-card">
                <span class="analytics-stat-label">记账天数</span>
                <span class="analytics-stat-val nowrap-stat" style="color: var(--primary);">
                  {{ calendarMonthSummary.activeDays }} 天 / {{ calendarMonthSummary.txCount }} 笔
                </span>
              </div>
            </div>
          </div>

          <!-- 2. 月度日历网格 -->
          <div class="calendar-container">
            <!-- 星期标题 -->
            <div class="calendar-grid-header">
              <span v-for="w in ['一', '二', '三', '四', '五', '六', '日']" :key="w">{{ w }}</span>
            </div>

            <!-- 日期网格 -->
            <div class="calendar-grid-body">
              <div
                v-for="(day, idx) in calendarDays"
                :key="idx"
                class="calendar-cell"
                :class="{
                  'other-month': !day.isCurrentMonth,
                  'is-today': day.isToday,
                  'is-selected': selectedCalendarDate === day.dateStr
                }"
                @click="selectCalendarDate(day)"
              >
                <div class="calendar-day-num">{{ day.dayNum }}</div>
                
                <!-- 当日收支简标 -->
                <div v-if="day.expense > 0" class="calendar-day-expense" :title="hideAmount ? '支出: •••' : ('支出: ¥' + formatNumber(day.expense))">
                  -{{ hideAmount ? '•••' : Math.round(day.expense) }}
                </div>
                <div v-if="day.income > 0" class="calendar-day-income" :title="hideAmount ? '收入: •••' : ('收入: ¥' + formatNumber(day.income))">
                  +{{ hideAmount ? '•••' : Math.round(day.income) }}
                </div>

                <!-- 小圆点指示器 (如果空间小或者显示有账单) -->
                <div v-if="day.txCount > 0 && day.expense === 0 && day.income === 0" class="calendar-day-dots">
                  <span class="cal-dot" style="background: var(--primary);"></span>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. 选中日期账单流水明细抽屉卡片 -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">
                <span><app-icon name="list" :size="14" /> {{ selectedCalendarDate }} 账单明细</span>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 11.5px; color: var(--text-muted);">
                  共 {{ selectedDateTransactions.length }} 笔
                </span>
                <button class="btn-sm" @click="openNewTxWithDate(selectedCalendarDate)">
                  + 记一笔
                </button>
              </div>
            </div>

            <!-- 当日汇总小计 -->
            <div v-if="selectedDateTransactions.length > 0" style="display: flex; gap: 12px; font-size: 12px; font-weight: 700; margin-bottom: 10px; padding: 6px 10px; background: var(--bg-subtle); border-radius: 8px;">
              <span class="amt-expense">支出: ¥ {{ hideAmount ? '•••' : formatNumber(selectedDateExpense) }}</span>
              <span class="amt-income">收入: ¥ {{ hideAmount ? '•••' : formatNumber(selectedDateIncome) }}</span>
              <span style="color: var(--text-muted);">结余: {{ hideAmount ? '•••' : ((selectedDateIncome - selectedDateExpense >= 0 ? '+' : '') + '¥ ' + formatNumber(selectedDateIncome - selectedDateExpense)) }}</span>
            </div>

            <div v-if="selectedDateTransactions.length === 0" class="empty-state" style="padding: 16px;">
              <div class="empty-icon"><app-icon name="info" :size="28"></app-icon></div>
              <div style="font-size: 12.5px; color: var(--text-muted);">当日无流水明细</div>
              <button class="btn-primary" style="margin-top: 8px; font-size: 12px; padding: 6px 12px;" @click="openNewTxWithDate(selectedCalendarDate)">
                在该日记一笔
              </button>
            </div>

            <div v-else style="display: flex; flex-direction: column; gap: 8px;">
              <div
                v-for="item in selectedDateTransactions"
                :key="item.id"
                class="tx-item"
                style="cursor: pointer;"
                @click="openTxDetail(item)"
              >
                <div class="tx-left">
                  <div class="tx-icon-badge" :style="{ background: getCategoryColor(item.category, item.type) + '22', color: getCategoryColor(item.category, item.type) }">
                    <img v-if="getCategoryImg(item.category)" :src="getCategoryImg(item.category)" class="w-10 h-10 object-contain" :alt="item.category" />
                    <span v-else>{{ getCategoryEmoji(item.category) }}</span>
                  </div>
                  <div class="tx-details">
                    <div class="tx-category">
                      {{ item.category }}
                      <span v-if="item.receiptImage" class="badge-receipt" @click.stop="previewReceipt(item.receiptImage)"><app-icon name="receipt" :size="11" /> 凭证</span>
                      <span v-if="item.isAdjustment" class="tx-tag">校准</span>
                      <span v-if="item.reimbursementStatus === 'pending'" class="tx-tag" style="background: rgba(245, 158, 11, 0.16); color: #b45309;"><img src="icons/category/待报销小账本.png" style="width:12px;height:12px;object-fit:contain;vertical-align:-2px;" alt=""> 待报销</span>
                      <span v-else-if="item.reimbursementStatus === 'settled'" class="tx-tag" style="background: rgba(16, 185, 129, 0.14); color: #059669;"><app-icon name="check-circle" :size="11" /> 已报销</span>
                      <span v-else-if="item.isReimbursementSettlement" class="tx-tag" style="background: rgba(16, 185, 129, 0.14); color: #059669;"><app-icon name="check-circle" :size="11"></app-icon> 报销回款</span>
                  <span v-if="item.type === 'expense' && refundOffsetMap.get(item.id) > 0" class="tx-tag" style="background: rgba(16, 185, 129, 0.14); color: #059669;"><app-icon name="undo" :size="11" /> 已退款冲销 ¥{{ formatNumber(refundOffsetMap.get(item.id)) }}</span>
                  <span v-if="item.type === 'income' && item.refundForTxId" class="tx-tag" style="background: rgba(14, 165, 233, 0.14); color: #0284c7;"><app-icon name="link" :size="11" /> 冲销原支出</span>
                      <span v-if="item.book" class="tx-tag" style="background: rgba(99, 102, 241, 0.12); color: #4f46e5;"><app-icon name="book" :size="11" /> {{ item.book }}</span>
                    </div>
                    <div class="tx-meta">
                      <img v-if="item.accountId && getAccountIconById(item.accountId)" :src="getAccountIconById(item.accountId)" style="width:12px;height:12px;object-fit:contain;vertical-align:-2px;margin-right:2px;" alt="">{{ item.accountId ? getAccountName(item.accountId) : '纯流水' }}
                      <span v-if="item.toAccountId"> → <img v-if="getAccountIconById(item.toAccountId)" :src="getAccountIconById(item.toAccountId)" style="width:12px;height:12px;object-fit:contain;vertical-align:-2px;margin-right:2px;" alt="">{{ getAccountName(item.toAccountId) }}</span>
                      <span v-if="item.reimbursementTarget"> · 报销方: {{ item.reimbursementTarget }}</span>
                      <span v-if="item.notes"> ({{ item.notes }})</span>
                    </div>
                  </div>
                </div>

                <div class="tx-right">
                  <div class="tx-amount" :class="'amt-' + item.type">
                    {{ item.type === 'income' ? '+' : (item.type === 'expense' ? '-' : '⇄') }}
                    ¥ {{ hideAmount ? '•••' : formatNumber(item.amount) }}
                  </div>
                  <div v-if="!hideAmount && item.type === 'expense' && formatWorkHours(item.amount)" style="font-size: 11px; line-height: 17px; color: var(--text-muted);">
                    <img src="icons/category/带薪摸鱼.png" style="width:12px;height:12px;object-fit:contain;vertical-align:-2px;margin-right:2px;" alt="">抵 {{ formatWorkHours(item.amount) }}
                  </div>
                  <button
                    class="btn-sm danger"
                    style="padding: 2px 6px; font-size: 11px; margin-top: 4px;"
                    @click.stop="confirmDeleteTx(item)"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 物记（实体资产每日费用）子视图 -->
        <div v-if="analyticsSubView === 'things'" style="display: flex; flex-direction: column; gap: 12px;">
          <!-- 汇总卡（仅统计陪伴中） -->
          <div class="card">
            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;">
              <div>
                <div style="font-size: 12px; color: var(--text-muted); font-weight: 600;">
                  陪伴中物品每日总支出 · {{ todayDateStr }}
                </div>
                <div class="things-hero-val">
                  <span>¥{{ hideAmount ? '•••' : formatNumber(thingsSummary.totalDaily) }}</span>
                  <span style="font-size: 13px; font-weight: 700; color: var(--text-secondary);">/ 天</span>
                </div>
              </div>
              <button class="btn-primary" style="height: 32px; padding: 0 12px; border-radius: 9999px; font-size: 12.5px;" @click="openPhysicalAssetModal(null)">
                ＋ 新增
              </button>
            </div>

            <div class="analytics-summary-grid" style="margin-top: 0;">
              <div class="analytics-stat-card">
                <span class="analytics-stat-label">在用总投入</span>
                <span class="analytics-stat-val">¥{{ hideAmount ? '•••' : formatNumber(thingsSummary.totalPrice) }}</span>
              </div>
              <div class="analytics-stat-card">
                <span class="analytics-stat-label">陪伴件数</span>
                <span class="analytics-stat-val nowrap-stat" style="color: var(--primary);">{{ thingsSummary.activeCount }} 件</span>
              </div>
              <div class="analytics-stat-card">
                <span class="analytics-stat-label">平均已用</span>
                <span class="analytics-stat-val nowrap-stat">{{ thingsSummary.avgDays }} 天</span>
              </div>
            </div>
          </div>

          <!-- 分类筛选与排序 -->
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <div class="filter-pills" style="margin: 0;">
              <button
                v-for="cat in ['全部', ...physicalAssetCategories.map(c => c.name)]"
                :key="'things-cat-' + cat"
                class="pill"
                style="height: 30px; font-size: 12px; padding: 0 12px;"
                :class="{ active: thingsCategoryFilter === cat }"
                @click="thingsCategoryFilter = cat"
              >
                {{ cat }}
              </button>
            </div>

            <div style="display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: var(--text-muted); padding: 0 2px;">
              <span>
                {{ thingsCategoryFilter === '全部'
                  ? \`共 \${filteredActivePhysicalAssets.length} 件陪伴中\`
                  : \`\${thingsCategoryFilter} \${filteredActivePhysicalAssets.length} 件 · 小计 ¥\${hideAmount ? '•••' : formatNumber(thingsSummary.filteredDaily)}/天\` }}
              </span>
              <select
                v-model="thingsSortBy"
                class="form-select"
                style="width: auto; height: 30px; min-height: 30px; max-height: 30px; font-size: 12px; font-weight: 700; padding: 0 28px 0 10px; border-radius: 8px; background-position: right 8px center;"
              >
                <option value="dailyDesc">按日均支出：高 → 低</option>
                <option value="dailyAsc">按日均支出：低 → 高</option>
                <option value="priceDesc">按购入价格：高 → 低</option>
                <option value="daysDesc">按使用天数：久 → 新</option>
                <option value="dateDesc">按购买日期：新 → 旧</option>
              </select>
            </div>
          </div>

          <!-- 陪伴中列表 -->
          <div v-if="filteredActivePhysicalAssets.length === 0" class="card empty-state" style="padding: 36px 20px;">
            <div class="empty-icon"><img src="icons/category/物记实体资产.png" style="width:36px;height:36px;object-fit:contain;" alt=""></div>
            <div style="margin-bottom: 12px;">{{ activePhysicalAssets.length === 0 ? '还没有物记记录，先添加第一件实体资产吧' : '该分类下暂无陪伴中物品记录' }}</div>
            <button v-if="activePhysicalAssets.length === 0" type="button" class="btn-primary" style="margin: 0 auto; display: inline-flex; height: 36px;" @click="openPhysicalAssetModal()">
              + 新增物记
            </button>
          </div>

          <div v-else style="display: flex; flex-direction: column; gap: 10px;">
            <div
              v-for="item in filteredActivePhysicalAssets"
              :key="item.id"
              class="things-asset-card"
              @click="openPhysicalAssetModal(item)"
            >
              <div class="tx-icon-badge" :style="{ background: getPhysicalAssetMeta(item.category).color + '1c', color: getPhysicalAssetMeta(item.category).color, width: '42px', height: '42px' }">
                <img v-if="getPhysicalAssetIconImg(item.category)" :src="getPhysicalAssetIconImg(item.category)" class="w-10 h-10 object-contain" :alt="item.category" />
                <app-icon v-else name="tag" :size="18"></app-icon>
              </div>
              <div style="flex: 1; min-width: 0;">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span style="font-size: 14.5px; font-weight: 800; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">{{ item.name }}</span>
                  <span style="font-size: 10.5px; font-weight: 700; padding: 1px 6px; border-radius: 6px; background: var(--bg-subtle); color: var(--text-secondary); flex-shrink: 0;">{{ item.category }}</span>
                </div>
                <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 4px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                  <span>购入 ¥{{ hideAmount ? '•••' : formatNumber(item.price) }}</span>
                  <span>· {{ item.purchaseDate }}</span>
                  <span v-if="item.note">· {{ item.note }}</span>
                </div>
              </div>
              <div style="text-align: right; flex-shrink: 0;">
                <div style="font-size: 15.5px; font-weight: 900; color: var(--primary); letter-spacing: -0.3px;">
                  ¥{{ hideAmount ? '•••' : formatNumber(item.dailyCost) }}<span style="font-size: 10.5px; font-weight: 600; color: var(--text-muted);"> /天</span>
                </div>
                <span style="display: inline-block; margin-top: 4px; padding: 2px 7px; border-radius: 9999px; background: rgba(16, 185, 129, 0.12); color: #059669; font-size: 11px; font-weight: 700;">
                  已用 {{ item.usedDays }} 天
                </span>
                <div v-if="!hideAmount && formatWorkHours(item.price)" style="font-size: 10.5px; color: var(--text-muted); margin-top: 3px;">
                  <img src="icons/category/带薪摸鱼.png" style="width:12px;height:12px;object-fit:contain;vertical-align:-2px;margin-right:2px;" alt="">购入抵 {{ formatWorkHours(item.price) }}
                </div>
              </div>
            </div>
          </div>

          <!-- 历史已告别折叠区 -->
          <div v-if="retiredPhysicalAssets.length > 0" style="margin-top: 4px;">
            <button type="button" class="things-retired-toggle" @click="thingsRetiredExpanded = !thingsRetiredExpanded">
              <span><app-icon name="box" :size="14" /> 历史已告别物品 ({{ retiredPhysicalAssets.length }} 件 · 不计入当前每日支出)</span>
              <span>{{ thingsRetiredExpanded ? '收起 ▴' : '展开 ▾' }}</span>
            </button>
            <div v-if="thingsRetiredExpanded" style="display: flex; flex-direction: column; gap: 10px; margin-top: 10px;">
              <div
                v-for="item in retiredPhysicalAssets"
                :key="item.id"
                class="things-asset-card retired"
                @click="openPhysicalAssetModal(item)"
              >
                <div class="tx-icon-badge" :style="{ background: getPhysicalAssetMeta(item.category).color + '18', color: getPhysicalAssetMeta(item.category).color, width: '42px', height: '42px' }">
                  <img v-if="getPhysicalAssetIconImg(item.category)" :src="getPhysicalAssetIconImg(item.category)" class="w-10 h-10 object-contain" :alt="item.category" />
                  <app-icon v-else name="tag" :size="18"></app-icon>
                </div>
                <div style="flex: 1; min-width: 0;">
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <span style="font-size: 14.5px; font-weight: 800; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">{{ item.name }}</span>
                    <span style="font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 6px; background: rgba(107, 114, 128, 0.14); color: #6b7280; flex-shrink: 0;">已告别</span>
                    <span style="font-size: 10.5px; font-weight: 700; padding: 1px 6px; border-radius: 6px; background: var(--bg-subtle); color: var(--text-secondary); flex-shrink: 0;">{{ item.category }}</span>
                  </div>
                  <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 4px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <span>购入 ¥{{ hideAmount ? '•••' : formatNumber(item.price) }}</span>
                    <span v-if="item.resalePrice > 0">· 回血 ¥{{ hideAmount ? '•••' : formatNumber(item.resalePrice) }}</span>
                    <span>· {{ item.purchaseDate }}</span>
                  </div>
                </div>
                <div style="text-align: right; flex-shrink: 0;">
                  <div style="font-size: 15.5px; font-weight: 900; color: var(--text-secondary); letter-spacing: -0.3px;">
                    ¥{{ hideAmount ? '•••' : formatNumber(item.dailyCost) }}<span style="font-size: 10.5px; font-weight: 600; color: var(--text-muted);"> /天</span>
                  </div>
                  <span style="display: inline-block; margin-top: 4px; padding: 2px 7px; border-radius: 9999px; background: rgba(107, 114, 128, 0.14); color: #6b7280; font-size: 11px; font-weight: 700;">
                    持有 {{ item.usedDays }} 天
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 4.4 常付：固定支出与周期账单管理 -->
        <div v-if="analyticsSubView === 'recurring'" style="display: flex; flex-direction: column; gap: 12px;">
          <!-- 顶部汇总卡 -->
          <div class="card">
            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;">
              <div>
                <div style="font-size: 12px; color: var(--text-muted); font-weight: 600;">
                  月均固定支出（折合每月保底成本）
                </div>
                <div class="things-hero-val">
                  <span>¥{{ hideAmount ? '•••' : formatNumber(recurringSummary.totalMonthly) }}</span>
                  <span style="font-size: 13px; font-weight: 700; color: var(--text-secondary);">/ 月</span>
                </div>
              </div>
              <button class="btn-primary" style="height: 32px; padding: 0 12px; border-radius: 9999px; font-size: 12.5px;" @click="openRecurringModal(null)">
                ＋ 新增一项
              </button>
            </div>

            <div class="analytics-summary-grid" style="margin-top: 0;">
              <div class="analytics-stat-card">
                <span class="analytics-stat-label" style="display:inline-flex;align-items:center;gap:4px;"><img src="icons/category/刚性支出.png" style="width:14px;height:14px;object-fit:contain;" alt=""> 刚性开支</span>
                <span class="analytics-stat-val">¥{{ hideAmount ? '•••' : formatNumber(recurringSummary.fixedSum) }}</span>
              </div>
              <div class="analytics-stat-card">
                <span class="analytics-stat-label" style="display:inline-flex;align-items:center;gap:4px;"><img src="icons/category/会员订阅.png" style="width:14px;height:14px;object-fit:contain;" alt=""> 会员订阅</span>
                <span class="analytics-stat-val">¥{{ hideAmount ? '•••' : formatNumber(recurringSummary.softSum) }}</span>
              </div>
              <div class="analytics-stat-card">
                <span class="analytics-stat-label" style="display:inline-flex;align-items:center;gap:4px;"><img src="icons/category/临近扣费.png" style="width:14px;height:14px;object-fit:contain;" alt=""> 临近扣费</span>
                <span class="analytics-stat-val nowrap-stat" :style="{ color: recurringSummary.dueSoonCount > 0 ? '#d97706' : 'var(--text-main)' }">
                  {{ recurringSummary.dueSoonCount }} 项
                </span>
              </div>
            </div>
          </div>

          <!-- 历史流水自动发现 -->
          <div v-if="detectedRecurringBills.length > 0" class="card" style="background: linear-gradient(135deg, rgba(239, 246, 255, 0.9), rgba(245, 243, 255, 0.9)); border: 1px solid rgba(59, 130, 246, 0.22);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <span style="font-size: 12.5px; font-weight: 800; color: #1d4ed8;"><app-icon name="search" :size="13" /> 检测到周期重复扣款</span>
              <span style="font-size: 11px; color: var(--text-muted);">可一键纳入常付</span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 7px;">
              <div
                v-for="d in detectedRecurringBills"
                :key="d.key"
                style="display: flex; justify-content: space-between; align-items: center; gap: 8px; background: var(--bg-card); padding: 9px 10px; border-radius: 12px; border: 1px solid var(--border-subtle);"
              >
                <div style="min-width: 0; flex: 1;">
                  <div style="font-size: 13px; font-weight: 700; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    {{ d.name }} · ¥{{ hideAmount ? '•••' : formatNumber(d.amount) }}/月
                  </div>
                  <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                    已连续 {{ d.monthsCount }} 个月出现 · 每月 {{ d.day }} 日
                  </div>
                </div>
                <div style="display: flex; gap: 6px; flex-shrink: 0;">
                  <button type="button" class="btn-primary" style="height: 28px; padding: 0 10px; font-size: 11.5px; border-radius: 8px;" @click="adoptDetectedRecurring(d)">加入</button>
                  <button type="button" class="btn-secondary" style="height: 28px; padding: 0 9px; font-size: 11.5px; border-radius: 8px;" @click="ignoreDetectedRecurring(d)">忽略</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-if="activeSoftRecurring.length === 0 && activeFixedRecurring.length === 0 && pausedRecurringBills.length === 0" class="card" style="text-align: center; padding: 28px 16px;">
            <div style="margin-bottom: 8px;"><img src="icons/category/常付订阅.png" style="width:34px;height:34px;object-fit:contain;" alt=""></div>
            <div style="font-size: 14px; font-weight: 700; color: var(--text-main);">还没有添加常付项目</div>
            <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px; line-height: 1.5;">
              支持按月、按季、按年登记房租、话费、年卡/月卡会员等固定支出；也可以直接对「喵管家」说「常付 视频VIP 25 每月17号」。
            </div>
            <button class="btn-primary" style="margin-top: 12px; height: 34px; padding: 0 16px; border-radius: 9999px; font-size: 12.5px;" @click="openRecurringModal(null)">
              ＋ 添加第一项常付
            </button>
          </div>

          <!-- 会员与软件订阅 + 刚性固定开支（统一对称卡片结构） -->
          <template v-for="sec in [
            { key: 'soft', title: '会员与软件订阅（防忘退订）', pngIcon: 'icons/category/会员订阅.png', items: activeSoftRecurring },
            { key: 'fixed', title: '刚性固定开支（到期一键入账）', pngIcon: 'icons/category/刚性支出.png', items: activeFixedRecurring }
          ]" :key="sec.key">
            <template v-if="sec.items.length > 0">
              <div style="display: flex; justify-content: space-between; align-items: center; padding: 0 2px; font-size: 12px; font-weight: 700; color: var(--text-muted);">
                <span style="display:inline-flex;align-items:center;gap:5px;"><img :src="sec.pngIcon" style="width:15px;height:15px;object-fit:contain;" alt=""> {{ sec.title }}</span>
                <span>{{ sec.items.length }} 项</span>
              </div>
              <div style="display: flex; flex-direction: column; gap: 9px;">
                <div
                  v-for="item in sec.items"
                  :key="item.id"
                  class="card"
                  style="padding: 12px 13px;"
                >
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                    <div style="display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1;">
                      <div class="tx-icon-badge" style="width: 38px; height: 38px; flex-shrink: 0;">
                        <img :src="getCategoryImg(item.category) || sec.pngIcon" class="w-10 h-10 object-contain" :alt="item.category || sec.title" />
                      </div>
                      <div style="min-width: 0;">
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; min-width: 0;">
                          <span style="font-size: 14px; font-weight: 800; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">{{ item.name }}</span>
                          <span v-if="item.installmentBadge" style="font-size: 10.5px; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: rgba(59, 130, 246, 0.14); color: #2563eb; flex-shrink: 0;">{{ item.installmentBadge }}</span>
                          <span v-if="item.status === 'pending_cancel'" style="font-size: 10.5px; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: rgba(245, 158, 11, 0.16); color: #b45309; flex-shrink: 0;">待退订</span>
                          <span v-else-if="item.loggedThisPeriod" style="font-size: 10.5px; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: rgba(16, 185, 129, 0.14); color: #059669; flex-shrink: 0;">{{ item.loggedBadgeText }}</span>
                          <span v-else-if="item.isDueSoon" style="font-size: 10.5px; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: rgba(245, 158, 11, 0.16); color: #b45309; flex-shrink: 0;">{{ item.dueDaysLeft === 0 ? '今日扣费' : item.dueDaysLeft + '天后扣费' }}</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 6px; margin-top: 2px; min-width: 0;">
                          <div style="font-size: 11.5px; color: var(--text-muted); flex: 1; min-width: 0;" :style="{ whiteSpace: expandedRecurringIds.includes(item.id) ? 'normal' : 'nowrap', overflow: expandedRecurringIds.includes(item.id) ? 'visible' : 'hidden', textOverflow: 'ellipsis' }">
                            {{ item.scheduleText }} · {{ item.category || '其他支出' }} · <img v-if="item.accountId && getAccountIconById(item.accountId)" :src="getAccountIconById(item.accountId)" style="width:12px;height:12px;object-fit:contain;vertical-align:-2px;margin-right:2px;" alt="">{{ getAccountLabelById(item.accountId) }}<template v-if="expandedRecurringIds.includes(item.id) && item.note"> · {{ item.note }}</template>
                          </div>
                          <button
                            v-if="item.isInstallment || (item.note && item.note.length > 0)"
                            type="button"
                            @click.stop="toggleRecurringExpand(item.id)"
                            style="border: none; background: transparent; padding: 0; font-size: 10.5px; font-weight: 700; color: var(--primary); cursor: pointer; flex-shrink: 0; white-space: nowrap;"
                          >
                            {{ expandedRecurringIds.includes(item.id) ? '收起 ▴' : '展开 ▾' }}
                          </button>
                        </div>
                      </div>
                    </div>
                    <div style="text-align: right; flex-shrink: 0;">
                      <div style="font-size: 15.5px; font-weight: 900; color: var(--text-main);">
                        ¥{{ hideAmount ? '•••' : formatNumber(item.amount) }}<span style="font-size: 10.5px; font-weight: 600; color: var(--text-muted);"> {{ item.unitLabel }}</span>
                      </div>
                      <div v-if="item.cycle !== 'monthly'" style="font-size: 10.5px; color: var(--text-muted); margin-top: 1px;">
                        折合 ¥{{ hideAmount ? '•••' : formatNumber(item.monthlyEq) }}/月
                      </div>
                    </div>
                  </div>
                  <div style="display: flex; gap: 8px; margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--border-subtle);">
                    <button type="button" class="btn-secondary" style="flex: 1; height: 32px; justify-content: center; font-size: 12px; border-radius: 8px; color: var(--primary); font-weight: 700;" @click="logRecurringBillNow(item)">
                      {{ item.loggedThisPeriod ? (item.isInstallment ? '提前还下期' : '再记一笔') : (item.isInstallment ? '一键还本期' : '一键记入流水') }}
                    </button>
                    <button type="button" class="btn-secondary" style="width: 72px; height: 32px; padding: 0; justify-content: center; font-size: 12px; border-radius: 8px;" @click="openRecurringModal(item)">
                      编辑
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </template>

          <!-- 已停用 / 已退订折叠收纳区 -->
          <div v-if="pausedRecurringBills.length > 0" style="margin-top: 2px;">
            <button
              type="button"
              class="btn-secondary"
              style="width: 100%; height: 36px; justify-content: space-between; padding: 0 12px; border-radius: 12px; font-size: 12px;"
              @click="showArchivedRecurring = !showArchivedRecurring"
            >
              <span><app-icon name="box" :size="14" /> 已停用 / 已退订（{{ pausedRecurringBills.length }} 项）</span>
              <span>{{ showArchivedRecurring ? '收起 ▴' : '展开 ▾' }}</span>
            </button>
            <div v-if="showArchivedRecurring" style="display: flex; flex-direction: column; gap: 8px; margin-top: 8px;">
              <div
                v-for="item in pausedRecurringBills"
                :key="item.id"
                class="card"
                style="padding: 11px 12px; opacity: 0.72;"
              >
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                  <div style="min-width: 0;">
                    <div style="font-size: 13.5px; font-weight: 700; color: var(--text-main);">
                      {{ item.name }}
                      <span style="font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 6px; background: rgba(107, 114, 128, 0.16); color: #6b7280; margin-left: 4px;">已停用</span>
                    </div>
                    <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">{{ item.scheduleText }} · ¥{{ formatNumber(item.amount) }} {{ item.unitLabel }}</div>
                  </div>
                  <div style="display: flex; gap: 6px; flex-shrink: 0;">
                    <button type="button" class="btn-secondary" style="height: 28px; padding: 0 10px; font-size: 11.5px; border-radius: 8px;" @click="restoreRecurringBill(item)">恢复</button>
                    <button type="button" class="btn-sm danger" style="height: 28px; padding: 0 10px; font-size: 11.5px; border-radius: 8px;" @click="deleteRecurringBillById(item.id)">删除</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    `
  };
});
