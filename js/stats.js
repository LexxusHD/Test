(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.TreguaStats = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const MONTH_SHORT_ES = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic'
  ];

  const MONTH_FULL_ES = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre'
  ];

  const INTENSITY_LABELS = {
    leve: 'Leve',
    media: 'Media',
    fuerte: 'Fuerte'
  };

  function parseLocalDateTime(str) {
    if (typeof str !== 'string') return null;
    const trimmed = str.trim();
    if (!trimmed) return null;

    const dtMatch = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(trimmed);
    if (dtMatch) {
      const year = Number(dtMatch[1]);
      const month = Number(dtMatch[2]);
      const day = Number(dtMatch[3]);
      const hours = dtMatch[4] !== undefined ? Number(dtMatch[4]) : 0;
      const minutes = dtMatch[5] !== undefined ? Number(dtMatch[5]) : 0;
      const seconds = dtMatch[6] !== undefined ? Number(dtMatch[6]) : 0;

      if (
        month < 1 ||
        month > 12 ||
        day < 1 ||
        day > 31 ||
        hours < 0 ||
        hours > 23 ||
        minutes < 0 ||
        minutes > 59 ||
        seconds < 0 ||
        seconds > 59
      ) {
        return null;
      }

      const d = new Date(year, month - 1, day, hours, minutes, seconds, 0);
      if (
        d.getFullYear() !== year ||
        d.getMonth() !== month - 1 ||
        d.getDate() !== day
      ) {
        return null;
      }
      return d;
    }

    const fallback = new Date(trimmed);
    if (Number.isNaN(fallback.getTime())) return null;
    return fallback;
  }

  function toCalendarDayNumber(date) {
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  }

  function daysBetweenCalendarDates(dateA, dateB) {
    if (!(dateA instanceof Date) || !(dateB instanceof Date)) return 0;
    return Math.max(0, toCalendarDayNumber(dateB) - toCalendarDayNumber(dateA));
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function computeMetrics(state, now = new Date()) {
    const safeNow = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
    const fights = Array.isArray(state && state.fights) ? state.fights : [];
    const couple = (state && state.couple) || {};

    const nowYear = safeNow.getFullYear();
    const nowMonth = safeNow.getMonth();
    const lastMonthDate = new Date(nowYear, nowMonth - 1, 1);
    const lastYear = lastMonthDate.getFullYear();
    const lastMonth = lastMonthDate.getMonth();

    let fightsThisMonth = 0;
    let fightsLastMonth = 0;
    let resolvedCount = 0;
    const parsedDates = [];

    for (let i = 0; i < fights.length; i += 1) {
      const f = fights[i];
      if (f && f.resolved) resolvedCount += 1;

      const parsed = parseLocalDateTime(f && f.date);
      if (!parsed) continue;
      parsedDates.push(parsed);

      const y = parsed.getFullYear();
      const m = parsed.getMonth();
      if (y === nowYear && m === nowMonth) {
        fightsThisMonth += 1;
      } else if (y === lastYear && m === lastMonth) {
        fightsLastMonth += 1;
      }
    }

    const totalFights = fights.length;
    const pendingCount = totalFights - resolvedCount;
    const resolvedPercent =
      totalFights === 0 ? 100 : Math.round((resolvedCount / totalFights) * 100);

    const parsedStartDate = parseLocalDateTime(couple.startDate);
    const nowDay = toCalendarDayNumber(safeNow);
    const startDay = parsedStartDate ? toCalendarDayNumber(parsedStartDate) : null;
    const hasValidStart = startDay !== null && startDay <= nowDay;

    let currentPeaceDays = null;
    let bestPeaceStreakDays = null;

    if (parsedDates.length === 0) {
      if (hasValidStart) {
        currentPeaceDays = Math.max(0, nowDay - startDay);
        bestPeaceStreakDays = currentPeaceDays;
      }
    } else {
      const sortedDays = parsedDates
        .map((d) => toCalendarDayNumber(d))
        .sort((a, b) => a - b);

      const latestDay = sortedDays[sortedDays.length - 1];
      const earliestDay = sortedDays[0];

      currentPeaceDays = Math.max(0, nowDay - latestDay);
      let maxStreak = currentPeaceDays;

      for (let i = 1; i < sortedDays.length; i += 1) {
        const gap = Math.max(0, sortedDays[i] - sortedDays[i - 1]);
        if (gap > maxStreak) maxStreak = gap;
      }

      if (hasValidStart && startDay <= earliestDay) {
        const initialGap = earliestDay - startDay;
        if (initialGap > maxStreak) maxStreak = initialGap;
      }

      bestPeaceStreakDays = maxStreak;
    }

    return {
      totalFights,
      fightsThisMonth,
      fightsLastMonth,
      resolvedCount,
      pendingCount,
      resolvedPercent,
      currentPeaceDays,
      bestPeaceStreakDays
    };
  }

  function computeMonthlySeries(fights, monthsCount = 6, now = new Date()) {
    const safeNow = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
    const list = Array.isArray(fights) ? fights : [];
    const count = Math.max(1, Number(monthsCount) || 6);

    const buckets = [];
    const indexByKey = new Map();

    for (let offset = count - 1; offset >= 0; offset -= 1) {
      const d = new Date(safeNow.getFullYear(), safeNow.getMonth() - offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const bucket = {
        key,
        label: MONTH_SHORT_ES[m],
        fullLabel: `${MONTH_FULL_ES[m]} ${y}`,
        count: 0
      };
      indexByKey.set(key, buckets.length);
      buckets.push(bucket);
    }

    for (let i = 0; i < list.length; i += 1) {
      const parsed = parseLocalDateTime(list[i] && list[i].date);
      if (!parsed) continue;
      const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
      const idx = indexByKey.get(key);
      if (idx !== undefined) {
        buckets[idx].count += 1;
      }
    }

    return buckets;
  }

  function computeCategoryBreakdown(fights) {
    const list = Array.isArray(fights) ? fights : [];
    const total = list.length;
    if (total === 0) return [];

    const counts = new Map();
    for (let i = 0; i < list.length; i += 1) {
      const cat = list[i] && list[i].category ? list[i].category : 'Otro';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }

    return Array.from(counts.entries())
      .map(([category, count]) => ({
        category,
        count,
        percent: Math.round((count / total) * 100)
      }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.category.localeCompare(b.category, 'es');
      });
  }

  function computeIntensityBreakdown(fights) {
    const list = Array.isArray(fights) ? fights : [];
    const total = list.length;
    const counts = { leve: 0, media: 0, fuerte: 0 };

    for (let i = 0; i < list.length; i += 1) {
      const key = list[i] && list[i].intensity;
      if (Object.prototype.hasOwnProperty.call(counts, key)) {
        counts[key] += 1;
      } else {
        counts.leve += 1;
      }
    }

    return ['leve', 'media', 'fuerte'].map((key) => ({
      key,
      label: INTENSITY_LABELS[key],
      count: counts[key],
      percent: total === 0 ? 0 : Math.round((counts[key] / total) * 100)
    }));
  }

  function computePeacemakerBreakdown(fights, couple) {
    const list = Array.isArray(fights) ? fights : [];
    const partnerA = (couple && couple.partnerA) || 'Persona 1';
    const partnerB = (couple && couple.partnerB) || 'Persona 2';

    const resolvedFights = list.filter((f) => Boolean(f && f.resolved));
    const totalResolved = resolvedFights.length;

    const counts = {
      both: 0,
      a: 0,
      b: 0,
      '': 0
    };

    for (let i = 0; i < resolvedFights.length; i += 1) {
      const pm = resolvedFights[i].peacemaker;
      if (pm === 'both' || pm === 'a' || pm === 'b') {
        counts[pm] += 1;
      } else {
        counts[''] += 1;
      }
    }

    const items = [
      { key: 'both', label: 'Ambos', count: counts.both },
      { key: 'a', label: partnerA, count: counts.a },
      { key: 'b', label: partnerB, count: counts.b },
      { key: '', label: 'Sin especificar', count: counts[''] }
    ].map((item) => ({
      ...item,
      percent: totalResolved === 0 ? 0 : Math.round((item.count / totalResolved) * 100)
    }));

    return {
      totalResolved,
      items
    };
  }

  function filterFights(fights, options = {}) {
    const list = Array.isArray(fights) ? fights : [];
    const query = normalizeText((options && options.query) || '').trim();
    const category = (options && options.category) || 'all';
    const status = (options && options.status) || 'all';

    return list
      .filter((fight) => {
        if (!fight) return false;

        if (category && category !== 'all' && fight.category !== category) {
          return false;
        }

        if (status === 'resolved' && !fight.resolved) return false;
        if (status === 'pending' && fight.resolved) return false;

        if (query) {
          const haystack = normalizeText(
            `${fight.title || ''} ${fight.category || ''} ${fight.resolutionNote || ''}`
          );
          if (!haystack.includes(query)) return false;
        }

        return true;
      })
      .slice()
      .sort((a, b) => {
        const da = parseLocalDateTime(a.date);
        const db = parseLocalDateTime(b.date);
        const ta = da ? da.getTime() : 0;
        const tb = db ? db.getTime() : 0;
        if (tb !== ta) return tb - ta;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }

  return {
    MONTH_SHORT_ES,
    MONTH_FULL_ES,
    INTENSITY_LABELS,
    parseLocalDateTime,
    toCalendarDayNumber,
    daysBetweenCalendarDates,
    normalizeText,
    computeMetrics,
    computeMonthlySeries,
    computeCategoryBreakdown,
    computeIntensityBreakdown,
    computePeacemakerBreakdown,
    filterFights
  };
});
