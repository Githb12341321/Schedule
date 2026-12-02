(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ScheduleCore = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const NIKA_SOURCE = {
    schoolId: '49813985',
    pageUrl: 'https://raspisanie.nikasoft.ru/49813985.html',
    checkUrl: 'https://raspisanie.nikasoft.ru/check/49813985.html',
    staticPublicBase: 'https://raspisanie.nikasoft.ru/static/public/',
    defaultClassId: '023',
    defaultClassName: '8а'
  };

  const DAY_NAMES = [
    'Понедельник',
    'Вторник',
    'Среда',
    'Четверг',
    'Пятница',
    'Суббота',
    'Воскресенье'
  ];

  const DAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  const MONTHS_GENITIVE = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
  ];

  const SUBJECT_DISPLAY_MAP = {
    'алгебра': 'Алгебра',
    'англ.': 'Английский язык',
    'биол.(У)': 'Биология (угл.)',
    'биология': 'Биология',
    'вер.и стат.': 'Вероятность и статистика',
    'геогр.': 'География',
    'геом.': 'Геометрия',
    'инф.': 'Информатика',
    'инф.(У)': 'Информатика (угл.)',
    'ист.(У)': 'История (угл.)',
    'история': 'История',
    'кл.час': 'Классный час',
    'литер.': 'Литература',
    'мат.практ.': 'Мат. практикум',
    'математика': 'Математика',
    'музыка': 'Музыка',
    'обществ.': 'Обществознание',
    'практ. по РЯ': 'Практикум по рус. яз.',
    'рус. язык': 'Русский язык',
    'РоВ': 'Разговоры о важном',
    'физ-ра': 'Физкультура',
    'физика': 'Физика',
    'химия': 'Химия',
    'труд': 'Труд'
  };

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function cleanText(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/\s+/g, ' ').trim();
  }

  function formatSubjectName(rawName) {
    const cleaned = cleanText(rawName);
    if (!cleaned) return '';
    if (Object.prototype.hasOwnProperty.call(SUBJECT_DISPLAY_MAP, cleaned)) {
      return SUBJECT_DISPLAY_MAP[cleaned];
    }
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  function parseMinutes(hhmm) {
    const cleaned = cleanText(hhmm);
    if (!cleaned || cleaned.indexOf(':') === -1) return null;
    const parts = cleaned.split(':');
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    return h * 60 + m;
  }

  function formatMinutes(totalMinutes) {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return pad2(h) + ':' + pad2(m);
  }

  function normalizeTime(hhmm) {
    const mins = parseMinutes(hhmm);
    return mins === null ? cleanText(hhmm) : formatMinutes(mins);
  }

  function parseDateDDMMYYYY(str) {
    const cleaned = cleanText(str);
    const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(cleaned);
    if (!m) return null;
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }

  function formatDateDDMMYYYY(date) {
    return pad2(date.getDate()) + '.' + pad2(date.getMonth() + 1) + '.' + date.getFullYear();
  }

  function formatDateHuman(date) {
    return date.getDate() + ' ' + MONTHS_GENITIVE[date.getMonth()];
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, days) {
    const d = startOfDay(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  function getWeekday1to7(date) {
    return date.getDay() || 7;
  }

  function getMondayOfWeek(date) {
    const d = startOfDay(date);
    const wd = getWeekday1to7(d);
    d.setDate(d.getDate() - (wd - 1));
    return d;
  }

  /**
   * Builds normal bells from NikaSoft LESSON_TIMES and derives Wednesday bells:
   * - Lesson 1: 20 minutes (08:00-08:20)
   * - Break after Lesson 1: 5 minutes (08:20-08:25)
   * - Lesson 2+: standard 40 minutes with standard break lengths from LESSON_TIMES (all shifted 30 min earlier)
   */
  function buildBellSchedule(rawLessonTimes) {
    const defaultBells = {};
    const keys = Object.keys(rawLessonTimes || {})
      .map(Number)
      .filter(function (n) { return Number.isFinite(n) && n > 0; })
      .sort(function (a, b) { return a - b; });

    for (let i = 0; i < keys.length; i++) {
      const k = String(keys[i]);
      const pair = rawLessonTimes[k] || rawLessonTimes[keys[i]];
      if (Array.isArray(pair) && pair.length >= 2) {
        defaultBells[k] = [normalizeTime(pair[0]), normalizeTime(pair[1])];
      }
    }

    const wednesdayBells = {};
    if (keys.length > 0 && defaultBells[String(keys[0])]) {
      const firstNum = keys[0];
      const firstStart = parseMinutes(defaultBells[String(firstNum)][0]);
      const wedFirstEnd = firstStart + 20;
      wednesdayBells[String(firstNum)] = [formatMinutes(firstStart), formatMinutes(wedFirstEnd)];

      let prevWedEnd = wedFirstEnd;
      for (let i = 1; i < keys.length; i++) {
        const currNum = keys[i];
        const prevNum = keys[i - 1];
        const currDef = defaultBells[String(currNum)];
        const prevDef = defaultBells[String(prevNum)];
        const currStartDef = parseMinutes(currDef[0]);
        const currEndDef = parseMinutes(currDef[1]);
        const prevEndDef = parseMinutes(prevDef[1]);
        const duration = currEndDef - currStartDef;
        const breakBefore = i === 1 ? 5 : Math.max(0, currStartDef - prevEndDef);
        const wedStart = prevWedEnd + breakBefore;
        const wedEnd = wedStart + duration;
        wednesdayBells[String(currNum)] = [formatMinutes(wedStart), formatMinutes(wedEnd)];
        prevWedEnd = wedEnd;
      }
    }

    return {
      default: defaultBells,
      byDay: {
        '3': wednesdayBells
      },
      rules: {
        wednesday: {
          firstLessonMinutes: 20,
          firstBreakMinutes: 5,
          otherLessonMinutes: 40
        }
      }
    };
  }

  function getBellsForWeekday(bells, weekday1to7) {
    if (!bells) return {};
    const dayKey = String(weekday1to7);
    if (bells.byDay && bells.byDay[dayKey]) {
      return bells.byDay[dayKey];
    }
    return bells.default || {};
  }

  function parseGroupMeta(groupName) {
    const lower = cleanText(groupName).toLowerCase();
    if (!lower) return { label: '', subgroup: null, weekParity: null };
    const grpMatch = /^(\d+)\s*груп/i.exec(lower);
    if (grpMatch) {
      return { label: grpMatch[1] + ' гр.', subgroup: Number(grpMatch[1]), weekParity: null };
    }
    if (lower.indexOf('девуш') !== -1) {
      return { label: 'девушки', subgroup: null, weekParity: null };
    }
    if (lower.indexOf('юнош') !== -1) {
      return { label: 'юноши', subgroup: null, weekParity: null };
    }
    if (lower.indexOf('неч') !== -1) {
      return { label: 'нечет. нед.', subgroup: null, weekParity: 1 };
    }
    if (lower.indexOf('чет') !== -1) {
      return { label: 'чет. нед.', subgroup: null, weekParity: 2 };
    }
    return { label: cleanText(groupName), subgroup: null, weekParity: null };
  }

  function parseNikaJsContent(jsText) {
    const startIdx = jsText.indexOf('{');
    const endIdx = jsText.lastIndexOf('}');
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      throw new Error('Could not locate JSON object in NikaSoft JS payload');
    }
    return JSON.parse(jsText.slice(startIdx, endIdx + 1));
  }

  function trimMapValues(obj) {
    const out = {};
    if (!obj) return out;
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      out[keys[i]] = cleanText(obj[keys[i]]);
    }
    return out;
  }

  function findDefaultClassId(classesMap, preferredName) {
    const targetLower = cleanText(preferredName || NIKA_SOURCE.defaultClassName).toLowerCase();
    const keys = Object.keys(classesMap || {});
    for (let i = 0; i < keys.length; i++) {
      if (cleanText(classesMap[keys[i]]).toLowerCase() === targetLower) {
        return keys[i];
      }
    }
    return keys[0] || NIKA_SOURCE.defaultClassId;
  }

  function convertNikaToCompact(nika, scheduleId) {
    const classes = trimMapValues(nika.CLASSES);
    const defaultClassId = findDefaultClassId(classes, NIKA_SOURCE.defaultClassName);
    const subjectsRaw = trimMapValues(nika.SUBJECTS);
    const subjects = {};
    const subjKeys = Object.keys(subjectsRaw);
    for (let i = 0; i < subjKeys.length; i++) {
      const k = subjKeys[i];
      subjects[k] = formatSubjectName(subjectsRaw[k]);
    }

    return {
      schemaVersion: 1,
      meta: {
        schoolId: NIKA_SOURCE.schoolId,
        schoolName: cleanText(nika.SCHOOL_NAME),
        cityName: cleanText(nika.CITY_NAME),
        exportDate: cleanText(nika.EXPORT_DATE),
        exportTime: cleanText(nika.EXPORT_TIME),
        scheduleId: cleanText(scheduleId),
        sourcePageUrl: NIKA_SOURCE.pageUrl,
        defaultClassId: defaultClassId,
        defaultClassName: classes[defaultClassId] || NIKA_SOURCE.defaultClassName,
        weekdayCount: Number(nika.WEEKDAYNUM) || 5,
        firstLessonNum: Number(nika.FIRSTLESSONNUM) || 1,
        lessonsInDay: Number(nika.LESSONSINDAY) || 12,
        dualWeek: Boolean(nika.DUALWEEK),
        strikeoutFreeLesson: Boolean(nika.STRIKEOUT_FREE_LSN),
        syncedAt: new Date().toISOString()
      },
      bells: buildBellSchedule(nika.LESSON_TIMES),
      periods: nika.PERIODS || {},
      classes: classes,
      subjects: subjects,
      subjectsRaw: subjectsRaw,
      teachers: trimMapValues(nika.TEACHERS),
      rooms: trimMapValues(nika.ROOMS),
      classGroups: trimMapValues(nika.CLASSGROUPS),
      classSchedule: nika.CLASS_SCHEDULE || {},
      classExchange: nika.CLASS_EXCHANGE || {},
      holidayTransfer: nika.HOLIDAY_TRANSFER || {}
    };
  }

  function extractClassSubset(compactData, classId) {
    const targetId = classId || compactData.meta.defaultClassId;
    const filteredSchedule = {};
    const periodIds = Object.keys(compactData.classSchedule || {});
    for (let i = 0; i < periodIds.length; i++) {
      const pid = periodIds[i];
      if (compactData.classSchedule[pid] && compactData.classSchedule[pid][targetId]) {
        filteredSchedule[pid] = {};
        filteredSchedule[pid][targetId] = compactData.classSchedule[pid][targetId];
      }
    }

    const filteredExchange = {};
    if (compactData.classExchange && compactData.classExchange[targetId]) {
      filteredExchange[targetId] = compactData.classExchange[targetId];
    }

    return {
      schemaVersion: compactData.schemaVersion,
      meta: Object.assign({}, compactData.meta, {
        defaultClassId: targetId,
        defaultClassName: (compactData.classes && compactData.classes[targetId]) || compactData.meta.defaultClassName
      }),
      bells: compactData.bells,
      periods: compactData.periods,
      classes: targetId && compactData.classes && compactData.classes[targetId]
        ? { [targetId]: compactData.classes[targetId] }
        : compactData.classes,
      subjects: compactData.subjects,
      subjectsRaw: compactData.subjectsRaw,
      teachers: compactData.teachers,
      rooms: compactData.rooms,
      classGroups: compactData.classGroups,
      classSchedule: filteredSchedule,
      classExchange: filteredExchange,
      holidayTransfer: compactData.holidayTransfer || {}
    };
  }

  function resolvePeriod(data, date) {
    const target = startOfDay(date);
    const periods = data.periods || {};
    const ids = Object.keys(periods);
    let latestId = null;
    let latestEnd = null;

    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const p = periods[id];
      const b = parseDateDDMMYYYY(p.b);
      const e = parseDateDDMMYYYY(p.e);
      if (b && e) {
        if (target >= b && target <= e) {
          return { periodId: id, period: p, isFallback: false };
        }
        if (!latestEnd || e > latestEnd) {
          latestEnd = e;
          latestId = id;
        }
      }
    }

    if (latestId !== null) {
      return { periodId: latestId, period: periods[latestId], isFallback: true };
    }
    return { periodId: ids[0] || '1', period: periods[ids[0]] || null, isFallback: true };
  }

  function resolveWeekNum(data, periodObj, date) {
    if (!data.meta || !data.meta.dualWeek || !periodObj || !periodObj.fw) {
      return 0;
    }
    const b = parseDateDDMMYYYY(periodObj.b);
    if (!b) return Number(periodObj.fw) || 0;
    const mondayStart = getMondayOfWeek(b);
    const mondayTarget = getMondayOfWeek(date);
    const weeksDiff = Math.round((mondayTarget.getTime() - mondayStart.getTime()) / (7 * 86400000));
    const fw = Number(periodObj.fw) || 1;
    const parity = Math.abs(weeksDiff) % 2;
    return parity === 0 ? fw : (fw === 1 ? 2 : 1);
  }

  function buildLessonItems(data, entry, subgroupFilter, weekNum) {
    if (!entry || !Array.isArray(entry.s)) return [];
    const items = [];
    for (let i = 0; i < entry.s.length; i++) {
      const sid = entry.s[i];
      if (!sid) continue;
      if (sid === 'F') {
        return [{ canceled: true, subject: 'Урок отменён', subjectRaw: 'F', teacher: '', room: '', group: '', subgroup: null }];
      }
      const tid = entry.t && entry.t[i] ? entry.t[i] : '';
      const rid = entry.r && entry.r[i] ? entry.r[i] : '';
      const gid = entry.g && entry.g[i] ? entry.g[i] : '';
      const groupName = gid && data.classGroups ? (data.classGroups[gid] || '') : '';
      const groupMeta = parseGroupMeta(groupName);

      if (subgroupFilter && groupMeta.subgroup !== null && groupMeta.subgroup !== Number(subgroupFilter)) {
        continue;
      }
      if (weekNum && groupMeta.weekParity !== null && groupMeta.weekParity !== weekNum) {
        continue;
      }

      const subject = (data.subjects && data.subjects[sid]) || formatSubjectName(sid);
      const subjectRaw = (data.subjectsRaw && data.subjectsRaw[sid]) || sid;
      const teacher = tid && data.teachers ? (data.teachers[tid] || '') : '';
      const room = rid && data.rooms ? (data.rooms[rid] || '') : '';

      items.push({
        canceled: false,
        subject: subject,
        subjectRaw: subjectRaw,
        teacher: teacher,
        room: room,
        group: groupMeta.label,
        subgroup: groupMeta.subgroup
      });
    }
    return items;
  }

  function getDaySchedule(data, classId, date, subgroupFilter) {
    const resolvedClassId = classId || (data.meta && data.meta.defaultClassId) || NIKA_SOURCE.defaultClassId;
    const dateObj = startOfDay(date || new Date());
    const dateStr = formatDateDDMMYYYY(dateObj);
    const holiday = data.holidayTransfer ? data.holidayTransfer[dateStr] : null;
    const realWeekday = getWeekday1to7(dateObj);

    if (holiday && holiday.type === 'vacation') {
      return {
        date: dateObj,
        dateStr: dateStr,
        weekday: realWeekday,
        effectiveWeekday: realWeekday,
        dayName: DAY_NAMES[realWeekday - 1],
        dayShort: DAY_SHORT[realWeekday - 1],
        isHoliday: true,
        isFallbackPeriod: false,
        periodName: '',
        isWednesdayBells: realWeekday === 3,
        lessons: [],
        firstLessonNum: null,
        lastLessonNum: null
      };
    }

    const periodInfo = resolvePeriod(data, dateObj);
    let periodId = periodInfo.periodId;
    let effectiveWeekday = realWeekday;
    let weekNum = resolveWeekNum(data, periodInfo.period, dateObj);
    let isFallbackPeriod = periodInfo.isFallback;

    if (holiday && holiday.type === 'transfer') {
      effectiveWeekday = Number(holiday.daynum) || effectiveWeekday;
      if (holiday.weeknum) weekNum = Number(holiday.weeknum);
      if (holiday.period) {
        periodId = String(holiday.period);
        isFallbackPeriod = false;
      }
    }

    const maxWeekdays = (data.meta && data.meta.weekdayCount) || 5;
    if (effectiveWeekday > maxWeekdays) {
      return {
        date: dateObj,
        dateStr: dateStr,
        weekday: realWeekday,
        effectiveWeekday: effectiveWeekday,
        dayName: DAY_NAMES[realWeekday - 1],
        dayShort: DAY_SHORT[realWeekday - 1],
        isHoliday: false,
        isWeekend: true,
        isFallbackPeriod: isFallbackPeriod,
        periodName: periodInfo.period ? periodInfo.period.name : '',
        isWednesdayBells: realWeekday === 3,
        lessons: [],
        firstLessonNum: null,
        lastLessonNum: null
      };
    }

    const firstNum = (data.meta && data.meta.firstLessonNum) || 1;
    const maxNum = (data.meta && data.meta.lessonsInDay) || 12;
    const bellsForDay = getBellsForWeekday(data.bells, realWeekday);
    const classSched = (data.classSchedule && data.classSchedule[periodId] && data.classSchedule[periodId][resolvedClassId]) || {};
    const exchangeDay = (data.classExchange && data.classExchange[resolvedClassId] && data.classExchange[resolvedClassId][dateStr]) || null;

    const lessons = [];
    for (let num = firstNum; num <= maxNum; num++) {
      const slotKeyBase = String(effectiveWeekday) + pad2(num);
      const slotKeyDual = weekNum > 0 ? String(weekNum) + slotKeyBase : slotKeyBase;
      const baseEntry = classSched[slotKeyDual] || classSched[slotKeyBase] || null;
      const exchEntry = exchangeDay ? (exchangeDay[String(num)] || exchangeDay[num] || null) : null;

      let items = [];
      let isExchange = false;
      let isCanceled = false;

      if (exchEntry) {
        isExchange = true;
        if (Array.isArray(exchEntry.s) && exchEntry.s[0] === 'F') {
          isCanceled = true;
          if (data.meta && data.meta.strikeoutFreeLesson && baseEntry) {
            items = buildLessonItems(data, baseEntry, subgroupFilter, weekNum).map(function (item) {
              return Object.assign({}, item, { canceled: true });
            });
          } else {
            items = [{ canceled: true, subject: 'Урок отменён', subjectRaw: 'F', teacher: '', room: '', group: '', subgroup: null }];
          }
        } else {
          items = buildLessonItems(data, exchEntry, subgroupFilter, weekNum);
        }
      } else if (baseEntry) {
        items = buildLessonItems(data, baseEntry, subgroupFilter, weekNum);
      }

      if (items.length === 0) continue;

      const bellPair = bellsForDay[String(num)] || ['00:00', '00:00'];
      lessons.push({
        num: num,
        start: bellPair[0],
        end: bellPair[1],
        startMin: parseMinutes(bellPair[0]),
        endMin: parseMinutes(bellPair[1]),
        isExchange: isExchange,
        isCanceled: isCanceled,
        items: items
      });
    }

    for (let i = 0; i < lessons.length - 1; i++) {
      const curr = lessons[i];
      const next = lessons[i + 1];
      if (curr.endMin !== null && next.startMin !== null) {
        curr.breakAfterMin = Math.max(0, next.startMin - curr.endMin);
        curr.hasWindowAfter = next.num - curr.num > 1;
      }
    }

    return {
      date: dateObj,
      dateStr: dateStr,
      weekday: realWeekday,
      effectiveWeekday: effectiveWeekday,
      dayName: DAY_NAMES[realWeekday - 1],
      dayShort: DAY_SHORT[realWeekday - 1],
      isHoliday: false,
      isWeekend: false,
      isFallbackPeriod: isFallbackPeriod,
      periodName: periodInfo.period ? periodInfo.period.name : '',
      isWednesdayBells: realWeekday === 3,
      lessons: lessons,
      firstLessonNum: lessons.length > 0 ? lessons[0].num : null,
      lastLessonNum: lessons.length > 0 ? lessons[lessons.length - 1].num : null
    };
  }

  function formatDurationRu(totalMins) {
    const mins = Math.max(0, Math.round(totalMins));
    if (mins < 60) {
      return mins + ' мин';
    }
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? (h + ' ч') : (h + ' ч ' + m + ' мин');
  }

  function getLiveStatus(daySchedule, nowDate) {
    const now = nowDate || new Date();
    const lessons = (daySchedule && daySchedule.lessons) || [];
    const activeLessons = lessons.filter(function (l) { return !l.isCanceled; });

    if (activeLessons.length === 0) {
      return {
        state: 'no_lessons',
        headline: daySchedule && daySchedule.isHoliday ? 'Каникулы' : 'Сегодня уроков нет',
        subline: 'Можно отдохнуть и посмотреть расписание на следующий учебный день.',
        currentLesson: null,
        nextLesson: null,
        progress: 0,
        minutesLeft: null
      };
    }

    const nowMin = now.getHours() * 60 + now.getMinutes();
    const nowSec = nowMin * 60 + now.getSeconds();
    const first = activeLessons[0];
    const last = activeLessons[activeLessons.length - 1];

    if (nowMin < first.startMin) {
      const diff = first.startMin - nowMin;
      return {
        state: 'before_school',
        headline: 'До ' + first.num + '-го урока · ' + formatDurationRu(diff),
        subline: 'Начало в ' + first.start + ' · ' + summarizeItems(first.items),
        currentLesson: null,
        nextLesson: first,
        progress: 0,
        minutesLeft: diff
      };
    }

    for (let i = 0; i < activeLessons.length; i++) {
      const lsn = activeLessons[i];
      if (nowMin >= lsn.startMin && nowMin < lsn.endMin) {
        const totalSec = Math.max(1, (lsn.endMin - lsn.startMin) * 60);
        const elapsedSec = Math.max(0, nowSec - lsn.startMin * 60);
        const progress = Math.min(1, Math.max(0, elapsedSec / totalSec));
        const minsLeft = lsn.endMin - nowMin;
        const nextLsn = i + 1 < activeLessons.length ? activeLessons[i + 1] : null;
        return {
          state: 'in_lesson',
          headline: 'Идёт ' + lsn.num + '-й урок · осталось ' + formatDurationRu(minsLeft),
          subline: summarizeItems(lsn.items) + (nextLsn ? (' · далее ' + summarizeItemsShort(nextLsn.items) + ' в ' + nextLsn.start) : ' · последний урок'),
          currentLesson: lsn,
          nextLesson: nextLsn,
          progress: progress,
          minutesLeft: minsLeft
        };
      }
      if (i + 1 < activeLessons.length) {
        const next = activeLessons[i + 1];
        if (nowMin >= lsn.endMin && nowMin < next.startMin) {
          const totalBreakSec = Math.max(1, (next.startMin - lsn.endMin) * 60);
          const elapsedBreakSec = Math.max(0, nowSec - lsn.endMin * 60);
          const minsLeft = next.startMin - nowMin;
          return {
            state: 'in_break',
            headline: 'Перемена · до ' + next.num + '-го урока ' + formatDurationRu(minsLeft),
            subline: 'В ' + next.start + ' · ' + summarizeItems(next.items),
            currentLesson: null,
            nextLesson: next,
            progress: Math.min(1, Math.max(0, elapsedBreakSec / totalBreakSec)),
            minutesLeft: minsLeft
          };
        }
      }
    }

    return {
      state: 'after_school',
      headline: 'Уроки на сегодня закончились',
      subline: 'Последний урок завершился в ' + last.end,
      currentLesson: null,
      nextLesson: null,
      progress: 1,
      minutesLeft: 0
    };
  }

  function summarizeItems(items) {
    return items.map(function (it) {
      let s = it.subject;
      if (it.group) s += ' (' + it.group + ')';
      if (it.room) s += ', каб. ' + it.room;
      return s;
    }).join(' / ');
  }

  function summarizeItemsShort(items) {
    return items.map(function (it) {
      return it.subject + (it.room ? ' (к.' + it.room + ')' : '');
    }).join(' / ');
  }

  function findNextSchoolDay(data, classId, fromDate, subgroupFilter) {
    const base = startOfDay(fromDate || new Date());
    for (let offset = 1; offset <= 14; offset++) {
      const candidate = addDays(base, offset);
      const sched = getDaySchedule(data, classId, candidate, subgroupFilter);
      if (sched.lessons.some(function (l) { return !l.isCanceled; })) {
        return sched;
      }
    }
    return null;
  }

  return {
    NIKA_SOURCE: NIKA_SOURCE,
    DAY_NAMES: DAY_NAMES,
    DAY_SHORT: DAY_SHORT,
    MONTHS_GENITIVE: MONTHS_GENITIVE,
    pad2: pad2,
    cleanText: cleanText,
    formatSubjectName: formatSubjectName,
    parseMinutes: parseMinutes,
    formatMinutes: formatMinutes,
    normalizeTime: normalizeTime,
    parseDateDDMMYYYY: parseDateDDMMYYYY,
    formatDateDDMMYYYY: formatDateDDMMYYYY,
    formatDateHuman: formatDateHuman,
    startOfDay: startOfDay,
    addDays: addDays,
    getWeekday1to7: getWeekday1to7,
    getMondayOfWeek: getMondayOfWeek,
    buildBellSchedule: buildBellSchedule,
    getBellsForWeekday: getBellsForWeekday,
    parseGroupMeta: parseGroupMeta,
    parseNikaJsContent: parseNikaJsContent,
    convertNikaToCompact: convertNikaToCompact,
    extractClassSubset: extractClassSubset,
    resolvePeriod: resolvePeriod,
    resolveWeekNum: resolveWeekNum,
    getDaySchedule: getDaySchedule,
    getLiveStatus: getLiveStatus,
    findNextSchoolDay: findNextSchoolDay,
    formatDurationRu: formatDurationRu
  };
}));
