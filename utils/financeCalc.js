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

  return {
    formatNumber,
    formatTime,
    getNextDayDistance,
    isLoanAccountType,
    getAccountTypeLabel,
    calcLoanInterest,
    getLoanMetaLabel
  };
});
