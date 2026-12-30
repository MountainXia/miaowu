(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.FinanceCalc = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  function formatNumber(num) {
    if (num === undefined || num === null || isNaN(num)) return '0.00';
    return Number(num).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function formatTime(isoStr) {
    if (!isoStr) return '刚刚';
    const d = new Date(isoStr);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function getNextDayDistance(dayOfMonth, now = new Date()) {
    const d = parseInt(dayOfMonth, 10);
    if (!d || d < 1 || d > 31) return 999;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysInCurMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const curTarget = new Date(now.getFullYear(), now.getMonth(), Math.min(d, daysInCurMonth));
    if (curTarget.getTime() >= today.getTime()) {
      return Math.round((curTarget.getTime() - today.getTime()) / 86400000);
    }
    const nextMonth = now.getMonth() + 1;
    const daysInNextMonth = new Date(now.getFullYear(), nextMonth + 1, 0).getDate();
    const nextTarget = new Date(now.getFullYear(), nextMonth, Math.min(d, daysInNextMonth));
    return Math.round((nextTarget.getTime() - today.getTime()) / 86400000);
  }

  function isLoanAccountType(type) {
    return type === 'receivable' || type === 'payable';
  }

  function getAccountTypeLabel(type) {
    switch (type) {
      case 'bank': return '储蓄卡';
      case 'cash': return '零钱活期';
      case 'investment': return '投资理财';
      case 'credit': return '信用卡/借贷';
      case 'receivable': return '借出应收';
      case 'payable': return '借入欠款';
      default: return '其他资产';
    }
  }

  function calcLoanInterest(principal, annualRate, lendDate, dueDate, now = new Date()) {
    const p = Math.abs(Number(principal) || 0);
    const r = Math.max(0, Number(annualRate) || 0);
    const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let elapsedDays = 0;
    let ldMs = NaN;
    if (lendDate) {
      ldMs = new Date(lendDate + 'T00:00:00').getTime();
      if (!isNaN(ldMs)) {
        elapsedDays = Math.max(0, Math.floor((todayMs - ldMs) / 86400000));
      }
    }
    const dailyInterest = +(p * (r / 100) / 365).toFixed(2);
    const accruedInterest = +(p * (r / 100) * (elapsedDays / 365)).toFixed(2);
    let termDays = null;
    let expectedInterest = null;
    let expectedTotal = null;
    if (dueDate && !isNaN(ldMs)) {
      const ddMs = new Date(dueDate + 'T00:00:00').getTime();
      if (!isNaN(ddMs)) {
        termDays = Math.max(0, Math.round((ddMs - ldMs) / 86400000));
        expectedInterest = +(p * (r / 100) * (termDays / 365)).toFixed(2);
        expectedTotal = +(p + expectedInterest).toFixed(2);
      }
    }
    return {
      principal: p,
      annualRate: r,
      elapsedDays,
      dailyInterest,
      accruedInterest,
      termDays,
      expectedInterest,
      expectedTotal
    };
  }

  function getLoanMetaLabel(acc, now = new Date()) {
    if (!acc || !isLoanAccountType(acc.type)) return '';
    const isPayable = acc.type === 'payable';
    const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const parts = [];
    if (acc.lendDate) {
      const ld = new Date(acc.lendDate + 'T00:00:00').getTime();
      if (!isNaN(ld)) {
        const days = Math.max(0, Math.floor((todayMs - ld) / 86400000));
        parts.push(days === 0 ? (isPayable ? '今日借入' : '今日借出') : (isPayable ? `已借入 ${days} 天` : `已借出 ${days} 天`));
      }
    }
    if (acc.dueDate) {
      const dd = new Date(acc.dueDate + 'T00:00:00').getTime();
      if (!isNaN(dd)) {
        const diff = Math.round((dd - todayMs) / 86400000);
        if (diff < 0) parts.push(`已逾期 ${Math.abs(diff)} 天`);
        else if (diff === 0) parts.push('今日到期');
        else parts.push(`距约定还剩 ${diff} 天`);
      }
    } else if (acc.lendDate) {
      parts.push('还款日待定');
    }
    const rate = Number(acc.annualRate) || 0;
    if (rate > 0) {
      const info = calcLoanInterest(acc.balance, rate, acc.lendDate, acc.dueDate, now);
      parts.push(`年利率 ${rate}% · 已计息 ¥${formatNumber(info.accruedInterest)}`);
    }
    return parts.join(' · ');
  }

  function estimateSalaryBaseline(transactions = [], now = new Date()) {
    const monthTotals = new Map();
    const cutoff = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}`;
    for (const t of (Array.isArray(transactions) ? transactions : [])) {
      if (!t || t.type !== 'income' || t.category !== '工资薪酬' || t.isAdjustment || t.refundForTxId || !t.date) continue;
      const ym = String(t.date).slice(0, 7);
      if (ym < cutoffStr) continue;
      const amt = Number(t.amount || 0);
      if (amt > 0) {
        monthTotals.set(ym, +((monthTotals.get(ym) || 0) + amt).toFixed(2));
      }
    }
    const vals = Array.from(monthTotals.values());
    if (vals.length === 0) return { minMonthly: 0, avgMonthly: 0, monthCount: 0 };
    const minMonthly = +Math.min(...vals).toFixed(2);
    const avgMonthly = +(vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(2);
    return { minMonthly, avgMonthly, monthCount: vals.length };
  }

  function clampMonthDay(year, monthIndex, day) {
    const dim = new Date(year, monthIndex + 1, 0).getDate();
    return new Date(year, monthIndex, Math.min(Math.max(1, day), dim));
  }

  function formatYmdLocal(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * 区分信用卡「本期已出账待还」与「下期未出账消费」
   */
  function calcCreditCardCycleBreakdown(card, transactions = [], now = new Date(), overrideAccountIds = null) {
    const bal = Number((card && card.balance) || 0);
    const totalDebt = bal < 0 ? Math.abs(+bal.toFixed(2)) : 0;
    const bDay = parseInt((card && card.billingDay) || 0, 10) || 0;
    const rDay = parseInt((card && card.repaymentDay) || 0, 10) || 0;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayMs = today.getTime();
    const todayStr = formatYmdLocal(today);

    const fallbackDaysLeft = rDay >= 1 && rDay <= 31 ? getNextDayDistance(rDay, today) : null;
    if (totalDebt <= 0.005 || bDay < 1 || bDay > 31 || rDay < 1 || rDay > 31) {
      return {
        hasCycleSplit: false,
        totalDebt,
        currentDue: totalDebt,
        nextUnbilled: 0,
        isCurrentSettled: totalDebt <= 0.005,
        currentRepaymentOffset: fallbackDaysLeft,
        nextRepaymentOffset: null,
        effectiveDaysLeft: fallbackDaysLeft,
        effectiveRepayMonthLabel: ''
      };
    }

    const curMonthStmt = clampMonthDay(today.getFullYear(), today.getMonth(), bDay);
    const lastStmtDate = curMonthStmt.getTime() <= todayMs
      ? curMonthStmt
      : clampMonthDay(today.getFullYear(), today.getMonth() - 1, bDay);
    const lastStmtStr = formatYmdLocal(lastStmtDate);

    const stmtY = lastStmtDate.getFullYear();
    const stmtM = lastStmtDate.getMonth();
    const activeRepayDate = rDay > bDay
      ? clampMonthDay(stmtY, stmtM, rDay)
      : clampMonthDay(stmtY, stmtM + 1, rDay);
    const activeRepayOffset = Math.round((activeRepayDate.getTime() - todayMs) / 86400000);

    const nextRepayDate = rDay > bDay
      ? clampMonthDay(stmtY, stmtM + 1, rDay)
      : clampMonthDay(stmtY, stmtM + 2, rDay);
    const nextRepayOffset = Math.round((nextRepayDate.getTime() - todayMs) / 86400000);

    if (activeRepayOffset < 0) {
      return {
        hasCycleSplit: true,
        totalDebt,
        currentDue: 0,
        nextUnbilled: totalDebt,
        isCurrentSettled: true,
        currentRepaymentOffset: null,
        nextRepaymentOffset: nextRepayOffset,
        effectiveDaysLeft: nextRepayOffset,
        effectiveRepayMonthLabel: `${nextRepayDate.getMonth() + 1}月${nextRepayDate.getDate()}日`
      };
    }

    const targetIds = Array.isArray(overrideAccountIds) && overrideAccountIds.length > 0
      ? new Set(overrideAccountIds)
      : new Set(card && card.id ? [card.id] : []);
    let unbilledNet = 0;
    for (const tx of (Array.isArray(transactions) ? transactions : [])) {
      if (!tx || tx.isAdjustment) continue;
      const dStr = String(tx.date || '');
      if (!dStr || dStr <= lastStmtStr || dStr > todayStr) continue;
      const amt = Number(tx.amount) || 0;
      if (amt <= 0) continue;
      if (tx.type === 'expense' && targetIds.has(tx.accountId)) {
        unbilledNet += amt;
      } else if (tx.type === 'transfer' && targetIds.has(tx.accountId) && !targetIds.has(tx.toAccountId)) {
        unbilledNet += amt;
      } else if (tx.type === 'income' && targetIds.has(tx.accountId)) {
        unbilledNet -= amt;
      }
    }

    const nextUnbilled = Math.min(totalDebt, Math.max(0, +unbilledNet.toFixed(2)));
    const currentDue = Math.max(0, +(totalDebt - nextUnbilled).toFixed(2));
    const isCurrentSettled = currentDue <= 0.005;
    const effectiveDate = isCurrentSettled ? nextRepayDate : activeRepayDate;
    const effectiveDaysLeft = isCurrentSettled ? nextRepayOffset : activeRepayOffset;

    return {
      hasCycleSplit: true,
      totalDebt,
      currentDue,
      nextUnbilled,
      isCurrentSettled,
      currentRepaymentOffset: isCurrentSettled ? null : activeRepayOffset,
      nextRepaymentOffset: nextUnbilled > 0.005 ? nextRepayOffset : null,
      effectiveDaysLeft,
      effectiveRepayMonthLabel: `${effectiveDate.getMonth() + 1}月${effectiveDate.getDate()}日`
    };
  }

  function calcCashflowRadar({
    accounts = [],
    recurringBills = [],
    transactions = [],
    horizonDays = 30,
    paydayDay = 0,
    paydayAmount = 0,
    now = new Date()
  } = {}) {
    const days = Math.max(7, Math.min(90, parseInt(horizonDays, 10) || 30));
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayMs = today.getTime();
    const allAccs = Array.isArray(accounts) ? accounts : [];
    const parentIds = new Set(allAccs.filter(a => a && a.parentId).map(a => a.parentId));
    const leafAccs = allAccs.filter(a => a && !parentIds.has(a.id));

    let startingCash = 0;
    for (const a of leafAccs) {
      if (a.type === 'cash' || a.type === 'bank') {
        startingCash += Number(a.balance || 0);
      }
    }
    startingCash = +startingCash.toFixed(2);

    const eventsByDay = new Map();
    const addEvent = (offset, evt) => {
      if (offset < 0 || offset > days) return;
      if (!eventsByDay.has(offset)) eventsByDay.set(offset, []);
      eventsByDay.get(offset).push(evt);
    };

    // 1. 信用卡最后还款日（区分本期已出账待还与下期未出账消费）
    for (const a of leafAccs) {
      if (a.type !== 'credit' || a.isOverpay) continue;
      const bal = Number(a.balance || 0);
      const rDay = parseInt(a.repaymentDay, 10);
      if (bal < 0 && rDay >= 1 && rDay <= 31) {
        const cycle = calcCreditCardCycleBreakdown(a, transactions, today);
        if (cycle.currentDue > 0.005 && cycle.currentRepaymentOffset !== null && cycle.currentRepaymentOffset >= 0 && cycle.currentRepaymentOffset <= days) {
          addEvent(cycle.currentRepaymentOffset, {
            kind: 'credit',
            iconImg: 'icons/category/信用卡.png',
            label: cycle.hasCycleSplit ? `${a.name} 本期账单还款` : `${a.name} 还款`,
            amount: -(+cycle.currentDue.toFixed(2))
          });
        }
        if (cycle.nextUnbilled > 0.005 && cycle.nextRepaymentOffset !== null && cycle.nextRepaymentOffset >= 0 && cycle.nextRepaymentOffset <= days) {
          addEvent(cycle.nextRepaymentOffset, {
            kind: 'credit',
            iconImg: 'icons/category/信用卡.png',
            label: `${a.name} 下期账单还款`,
            amount: -(+cycle.nextUnbilled.toFixed(2))
          });
        }
      }
    }

    // 2. 借出款收回 & 私借归还
    for (const a of leafAccs) {
      if (!isLoanAccountType(a.type) || !a.dueDate) continue;
      const amt = Math.abs(Number(a.balance || 0));
      if (amt <= 0.005) continue;
      const ddMs = new Date(a.dueDate + 'T00:00:00').getTime();
      if (isNaN(ddMs)) continue;
      const offset = Math.round((ddMs - todayMs) / 86400000);
      const who = a.counterparty || a.name;
      if (a.type === 'payable') {
        if (offset < 0) {
          addEvent(0, {
            kind: 'loan',
            iconImg: 'icons/category/私借欠款.png',
            label: `已逾期私借 · ${who}`,
            amount: -(+amt.toFixed(2))
          });
        } else if (offset <= days) {
          addEvent(offset, {
            kind: 'loan',
            iconImg: 'icons/category/私借欠款.png',
            label: `私借归还 · ${who}`,
            amount: -(+amt.toFixed(2))
          });
        }
      } else if (a.type === 'receivable' && offset >= 0 && offset <= days) {
        addEvent(offset, {
          kind: 'loan',
          iconImg: 'icons/category/借出应收.png',
          label: `借出收回 · ${who}`,
          amount: +amt.toFixed(2) * 1
        });
      }
    }

    // 3. 常付周期固定支出
    for (const b of (Array.isArray(recurringBills) ? recurringBills : [])) {
      if (!b || b.status === 'paused') continue;
      const amt = Math.abs(Number(b.amount || 0));
      if (amt <= 0) continue;
      const cycle = b.cycle === 'quarterly' || b.cycle === 'yearly' ? b.cycle : 'monthly';
      if (cycle === 'monthly') {
        const payDay = Math.max(1, Math.min(31, parseInt(b.day, 10) || 1));
        for (let mOff = 0; mOff <= 3; mOff++) {
          if (mOff === 0 && b.loggedThisPeriod) continue;
          const dim = new Date(today.getFullYear(), today.getMonth() + mOff + 1, 0).getDate();
          const dt = new Date(today.getFullYear(), today.getMonth() + mOff, Math.min(payDay, dim));
          const offset = Math.round((dt.getTime() - todayMs) / 86400000);
          if (offset >= 0 && offset <= days) {
            addEvent(offset, {
              kind: 'recurring',
              iconImg: b.kind === 'fixed' ? 'icons/category/刚性支出.png' : 'icons/category/会员订阅.png',
              label: `${b.name}`,
              amount: -(+amt.toFixed(2))
            });
          }
        }
      } else if (!b.loggedThisPeriod && typeof b.dueDaysLeft === 'number' && b.dueDaysLeft >= 0 && b.dueDaysLeft <= days) {
        addEvent(b.dueDaysLeft, {
          kind: 'recurring',
          iconImg: b.kind === 'fixed' ? 'icons/category/刚性支出.png' : 'icons/category/会员订阅.png',
          label: `${b.name}`,
          amount: -(+amt.toFixed(2))
        });
      }
    }

    // 4. 可选预计发薪日（仅用户设置时计入；本月若已记过「工资薪酬」真实流水则自动跳过本月预测）
    const pDay = parseInt(paydayDay, 10) || 0;
    const pAmt = Number(paydayAmount) || 0;
    if (pDay >= 1 && pDay <= 31 && pAmt > 0) {
      const curYm = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
      const hasSalaryThisMonth = (Array.isArray(transactions) ? transactions : []).some(
        t => t && t.type === 'income' && t.category === '工资薪酬' && !t.isAdjustment && !t.refundForTxId && String(t.date || '').startsWith(curYm)
      );
      for (let mOff = 0; mOff <= 3; mOff++) {
        if (mOff === 0 && hasSalaryThisMonth) continue;
        const dim = new Date(today.getFullYear(), today.getMonth() + mOff + 1, 0).getDate();
        const dt = new Date(today.getFullYear(), today.getMonth() + mOff, Math.min(pDay, dim));
        const offset = Math.round((dt.getTime() - todayMs) / 86400000);
        if (offset >= 1 && offset <= days) {
          addEvent(offset, {
            kind: 'payday',
            iconImg: 'icons/category/工资薪酬.png',
            label: '预计发薪(保底参考)',
            amount: +pAmt.toFixed(2)
          });
        }
      }
    }

    // 5. 按日推演现金流曲线
    let running = startingCash;
    let totalInflow = 0;
    let totalOutflow = 0;
    const dailySeries = [];
    const timelineNodes = [];
    let minPoint = null;
    let firstDeficitDay = null;

    for (let d = 0; d <= days; d++) {
      const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const dayStr = String(dt.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${dayStr}`;
      const shortLabel = `${dt.getMonth() + 1}/${dt.getDate()}`;
      const dayEvents = eventsByDay.get(d) || [];
      let dayDelta = 0;
      for (const ev of dayEvents) {
        dayDelta += ev.amount;
        if (ev.amount > 0) totalInflow += ev.amount;
        else totalOutflow += Math.abs(ev.amount);
      }
      running = +(running + dayDelta).toFixed(2);
      const pt = {
        dayOffset: d,
        dateStr,
        shortLabel,
        delta: +dayDelta.toFixed(2),
        balance: running,
        events: dayEvents
      };
      dailySeries.push(pt);
      if (dayEvents.length > 0) {
        timelineNodes.push(pt);
      }
      if (!minPoint || running < minPoint.balance) {
        minPoint = pt;
      }
      if (!firstDeficitDay && running < 0) {
        firstDeficitDay = pt;
      }
    }

    const lowThreshold = Math.max(500, +(startingCash * 0.15).toFixed(2));
    let status = 'safe';
    if (minPoint && minPoint.balance < 0) status = 'danger';
    else if (minPoint && minPoint.balance < lowThreshold && totalOutflow > 0) status = 'warning';

    return {
      horizonDays: days,
      startingCash,
      totalInflow: +totalInflow.toFixed(2),
      totalOutflow: +totalOutflow.toFixed(2),
      endBalance: running,
      minPoint,
      firstDeficitDay,
      status,
      dailySeries,
      timelineNodes
    };
  }

  function calcInstallmentPeriodBreakdown(plan, periodIndex = 1) {
    const p = Math.max(0, Number(plan && plan.principal) || 0);
    const n = Math.max(1, Math.round(Number(plan && plan.totalPeriods) || 1));
    const ti = Math.max(0, Number(plan && plan.totalInterest) || 0);
    const mode = (plan && (plan.interestMode === 'once' || plan.interestMode === 'last')) ? plan.interestMode : 'even';
    const idx = Math.max(1, Math.min(n, Math.round(Number(periodIndex) || 1)));

    let principalDue = 0;
    let interestDue = 0;
    if (mode === 'once') {
      const baseP = Math.round((p / n) * 100) / 100;
      principalDue = idx === n ? Math.round((p - baseP * (n - 1)) * 100) / 100 : baseP;
      interestDue = idx === 1 ? Math.round(ti * 100) / 100 : 0;
    } else if (mode === 'last') {
      principalDue = idx === n ? Math.round(p * 100) / 100 : 0;
      const baseI = Math.round((ti / n) * 100) / 100;
      interestDue = idx === n ? Math.round((ti - baseI * (n - 1)) * 100) / 100 : baseI;
    } else {
      const baseP = Math.round((p / n) * 100) / 100;
      const baseI = Math.round((ti / n) * 100) / 100;
      principalDue = idx === n ? Math.round((p - baseP * (n - 1)) * 100) / 100 : baseP;
      interestDue = idx === n ? Math.round((ti - baseI * (n - 1)) * 100) / 100 : baseI;
    }
    return {
      periodIndex: idx,
      principalDue: Math.max(0, principalDue),
      interestDue: Math.max(0, interestDue),
      totalDue: +Math.max(0, principalDue + interestDue).toFixed(2)
    };
  }

  function calcInstallmentPlanSummary(plan) {
    const n = Math.max(1, Math.round(Number(plan && plan.totalPeriods) || 1));
    const paid = Math.max(0, Math.round(Number(plan && plan.paidPeriods) || 0));
    const isCompleted = paid >= n;
    const nextPeriodIndex = isCompleted ? n : paid + 1;
    const nextBreakdown = calcInstallmentPeriodBreakdown(plan, nextPeriodIndex);
    const remainingPeriods = Math.max(0, n - paid);
    const mode = (plan && (plan.interestMode === 'once' || plan.interestMode === 'last')) ? plan.interestMode : 'even';
    const b1 = calcInstallmentPeriodBreakdown(plan, 1);
    const b2 = n > 1 ? calcInstallmentPeriodBreakdown(plan, 2) : b1;
    const bN = calcInstallmentPeriodBreakdown(plan, n);
    let summaryLine1 = '';
    let summaryLine2 = '';
    if (mode === 'even') {
      summaryLine1 = `每期应还 ¥${formatNumber(b1.totalDue)}（共 ${n} 期）`;
      summaryLine2 = `每期：本金 ¥${formatNumber(b1.principalDue)}（内部转账）+ 利息 ¥${formatNumber(b1.interestDue)}（计入消费）`;
    } else if (mode === 'once') {
      summaryLine1 = n > 1 ? `首期 ¥${formatNumber(b1.totalDue)} · 第 2~${n} 期 ¥${formatNumber(b2.totalDue)}` : `本期应还 ¥${formatNumber(b1.totalDue)}`;
      summaryLine2 = `第 1 期扣全额利息 ¥${formatNumber(b1.interestDue)}，后续每期仅转账还本金 ¥${formatNumber(b2.principalDue)}`;
    } else {
      summaryLine1 = n > 1 ? `前 ${n - 1} 期 ¥${formatNumber(b1.totalDue)} · 第 ${n} 期 ¥${formatNumber(bN.totalDue)}` : `到期还本付息 ¥${formatNumber(bN.totalDue)}`;
      summaryLine2 = `先息后本：前 ${Math.max(0, n - 1)} 期只付利息 ¥${formatNumber(b1.interestDue)}，末期还本金 ¥${formatNumber(bN.principalDue)} + 利息 ¥${formatNumber(bN.interestDue)}`;
    }
    return {
      totalPeriods: n,
      paidPeriods: paid,
      remainingPeriods,
      isCompleted,
      nextPeriodIndex,
      nextBreakdown,
      summaryLine1,
      summaryLine2
    };
  }

  function normalizeCycleStartDay(day) {
    const n = parseInt(day, 10);
    if (isNaN(n) || n < 1) return 1;
    if (n > 28) return 28;
    return n;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getCycleDateRange(yearMonth, startDay = 1) {
    const d = normalizeCycleStartDay(startDay);
    const parts = String(yearMonth || '').split('-');
    const now = new Date();
    const y = parseInt(parts[0], 10) || now.getFullYear();
    const m = parseInt(parts[1], 10) || (now.getMonth() + 1);
    if (d === 1) {
      const lastDay = new Date(y, m, 0).getDate();
      const startDate = `${y}-${pad2(m)}-01`;
      const endDate = `${y}-${pad2(m)}-${pad2(lastDay)}`;
      return {
        startDay: 1,
        startDate,
        endDate,
        shortLabel: `${pad2(m)}.01-${pad2(m)}.${pad2(lastDay)}`,
        yearMonth: `${y}-${pad2(m)}`
      };
    }
    const startDate = `${y}-${pad2(m)}-${pad2(d)}`;
    const nextY = m === 12 ? y + 1 : y;
    const nextM = m === 12 ? 1 : m + 1;
    const endD = d - 1;
    const endDate = `${nextY}-${pad2(nextM)}-${pad2(endD)}`;
    return {
      startDay: d,
      startDate,
      endDate,
      shortLabel: `${pad2(m)}.${pad2(d)}-${pad2(nextM)}.${pad2(endD)}`,
      yearMonth: `${y}-${pad2(m)}`
    };
  }

  function getCurrentCycleYearMonth(todayStr, startDay = 1) {
    const d = normalizeCycleStartDay(startDay);
    const s = String(todayStr || '').slice(0, 10);
    const parts = s.split('-');
    const now = new Date();
    const y = parseInt(parts[0], 10) || now.getFullYear();
    const m = parseInt(parts[1], 10) || (now.getMonth() + 1);
    const day = parseInt(parts[2], 10) || now.getDate();
    if (d === 1 || day >= d) {
      return `${y}-${pad2(m)}`;
    }
    const prevY = m === 1 ? y - 1 : y;
    const prevM = m === 1 ? 12 : m - 1;
    return `${prevY}-${pad2(prevM)}`;
  }

  return {
    formatNumber,
    formatTime,
    getNextDayDistance,
    isLoanAccountType,
    getAccountTypeLabel,
    calcLoanInterest,
    getLoanMetaLabel,
    estimateSalaryBaseline,
    calcCreditCardCycleBreakdown,
    calcCashflowRadar,
    calcInstallmentPeriodBreakdown,
    calcInstallmentPlanSummary,
    normalizeCycleStartDay,
    getCycleDateRange,
    getCurrentCycleYearMonth
  };
});
