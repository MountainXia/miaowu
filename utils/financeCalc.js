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

    // 1. 信用卡最后还款日（仅对当前有欠款且未溢缴的信用卡，扣减一次当前欠款）
    for (const a of leafAccs) {
      if (a.type !== 'credit' || a.isOverpay) continue;
      const bal = Number(a.balance || 0);
      const rDay = parseInt(a.repaymentDay, 10);
      if (bal < 0 && rDay >= 1 && rDay <= 31) {
        const offset = getNextDayDistance(rDay, today);
        if (offset >= 0 && offset <= days) {
          addEvent(offset, {
            kind: 'credit',
            iconImg: 'icons/category/信用卡.png',
            label: `${a.name} 还款`,
            amount: -Math.abs(+bal.toFixed(2))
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

  return {
    formatNumber,
    formatTime,
    getNextDayDistance,
    isLoanAccountType,
    getAccountTypeLabel,
    calcLoanInterest,
    getLoanMetaLabel,
    estimateSalaryBaseline,
    calcCashflowRadar
  };
});
