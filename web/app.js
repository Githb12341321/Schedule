(function () {
  'use strict';

  const Core = window.ScheduleCore;
  const STORAGE_KEYS = {
    subgroup: 'sched8a_subgroup',
    theme: 'sched8a_theme',
    vibe: 'sched8a_vibe',
    classId: 'sched8a_class_id',
    cachedAll: 'sched8a_cached_all_v1',
    cached8a: 'sched8a_cached_8a_v1'
  };

  const state = {
    data: null,
    fullData: null,
    classId: Core.NIKA_SOURCE.defaultClassId,
    subgroup: Number(localStorage.getItem(STORAGE_KEYS.subgroup) || '0'),
    theme: localStorage.getItem(STORAGE_KEYS.theme) || 'auto',
    vibe: localStorage.getItem(STORAGE_KEYS.vibe) || 'indigo',
    activeTab: null, // 'day:1'..'day:5' | 'week' | 'bells'
    weekMonday: null,
    syncLabel: 'Локально'
  };

  const SUBJECT_VISUALS = [
    { match: /алгебра/i, icon: '∑', bg: 'rgba(99, 102, 241, 0.16)' },
    { match: /геометр|матем|мат\.|рмг|вероят/i, icon: '📐', bg: 'rgba(139, 92, 246, 0.16)' },
    { match: /информ/i, icon: '💻', bg: 'rgba(6, 182, 212, 0.16)' },
    { match: /англ/i, icon: '🌐', bg: 'rgba(59, 130, 246, 0.16)' },
    { match: /рус|практ\. по р/i, icon: '✍️', bg: 'rgba(236, 72, 153, 0.15)' },
    { match: /литер/i, icon: '📖', bg: 'rgba(244, 63, 94, 0.15)' },
    { match: /физик/i, icon: '⚛️', bg: 'rgba(14, 165, 233, 0.16)' },
    { match: /хими/i, icon: '🧪', bg: 'rgba(168, 85, 247, 0.16)' },
    { match: /биолог/i, icon: '🧬', bg: 'rgba(16, 185, 129, 0.16)' },
    { match: /геогр/i, icon: '🌍', bg: 'rgba(20, 184, 166, 0.16)' },
    { match: /истор|обществ/i, icon: '🏛️', bg: 'rgba(245, 158, 11, 0.16)' },
    { match: /физк|спорт/i, icon: '⚡', bg: 'rgba(34, 197, 94, 0.16)' },
    { match: /музык/i, icon: '🎧', bg: 'rgba(217, 70, 239, 0.16)' },
    { match: /обзр/i, icon: '🛡️', bg: 'rgba(249, 115, 22, 0.16)' },
    { match: /труд/i, icon: '🛠️', bg: 'rgba(234, 179, 8, 0.16)' },
    { match: /класс|разговор/i, icon: '💬', bg: 'rgba(99, 102, 241, 0.14)' }
  ];

  function getSubjectVisual(name) {
    const s = String(name || '');
    for (let i = 0; i < SUBJECT_VISUALS.length; i++) {
      if (SUBJECT_VISUALS[i].match.test(s)) return SUBJECT_VISUALS[i];
    }
    return { icon: '📘', bg: 'rgba(148, 163, 184, 0.16)' };
  }

  const els = {
    classBtn: document.getElementById('classBtn'),
    schoolTitle: document.getElementById('schoolTitle'),
    schoolSub: document.getElementById('schoolSub'),
    refreshBtn: document.getElementById('refreshBtn'),
    themeBtn: document.getElementById('themeBtn'),
    settingsBtn: document.getElementById('settingsBtn'),
    syncBadge: document.getElementById('syncBadge'),
    statusCard: document.getElementById('statusCard'),
    statusDate: document.getElementById('statusDate'),
    statusTag: document.getElementById('statusTag'),
    statusHeadline: document.getElementById('statusHeadline'),
    statusSubline: document.getElementById('statusSubline'),
    statusChips: document.getElementById('statusChips'),
    statusProgressFill: document.getElementById('statusProgressFill'),
    dayTabs: document.getElementById('dayTabs'),
    contentArea: document.getElementById('contentArea'),
    exportMeta: document.getElementById('exportMeta'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    classSelect: document.getElementById('classSelect'),
    themeSelect: document.getElementById('themeSelect'),
    vibePicker: document.getElementById('vibePicker'),
    widgetSettingRow: document.getElementById('widgetSettingRow'),
    pinWidgetBtn: document.getElementById('pinWidgetBtn'),
    widgetHelpBox: document.getElementById('widgetHelpBox'),
    widgetHelpText: document.getElementById('widgetHelpText'),
    openAppSettingsBtn: document.getElementById('openAppSettingsBtn')
  };

  function applyVibe(vibe) {
    const valid = ['indigo', 'emerald', 'sunset', 'mono'].indexOf(vibe) !== -1 ? vibe : 'indigo';
    state.vibe = valid;
    localStorage.setItem(STORAGE_KEYS.vibe, valid);
    document.documentElement.setAttribute('data-vibe', valid);
    if (els.vibePicker) {
      els.vibePicker.querySelectorAll('[data-vibe]').forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.vibe === valid);
      });
    }
    notifyAndroidPrefs();
  }

  function isDeviceOnline() {
    if (hasAndroidBridge() && typeof window.AndroidBridge.isOnline === 'function') {
      try {
        return Boolean(window.AndroidBridge.isOnline());
      } catch (_) {}
    }
    return navigator.onLine !== false;
  }

  function getSavedClassId() {
    const saved = localStorage.getItem(STORAGE_KEYS.classId);
    return saved || Core.NIKA_SOURCE.defaultClassId;
  }

  function applyTheme(theme) {
    state.theme = theme;
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    if (theme === 'auto') {
      document.documentElement.removeAttribute('data-theme');
      els.themeBtn.textContent = '◐';
    } else if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      els.themeBtn.textContent = '☾';
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      els.themeBtn.textContent = '☀';
    }
    if (els.themeSelect) els.themeSelect.value = theme;
    notifyAndroidPrefs();
  }

  function applySubgroup(subgroup) {
    state.subgroup = Number(subgroup) || 0;
    localStorage.setItem(STORAGE_KEYS.subgroup, String(state.subgroup));
    document.querySelectorAll('[data-subgroup]').forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.subgroup) === state.subgroup);
    });
    notifyAndroidPrefs();
    renderAll();
  }

  function notifyAndroidPrefs() {
    if (!window.AndroidBridge) return;
    try {
      if (typeof window.AndroidBridge.savePreferencesWithVibe === 'function') {
        window.AndroidBridge.savePreferencesWithVibe(state.classId, state.subgroup, state.theme, state.vibe);
      } else if (typeof window.AndroidBridge.savePreferences === 'function') {
        window.AndroidBridge.savePreferences(state.classId, state.subgroup, state.theme);
      }
    } catch (_) {}
  }

  function hasAndroidBridge() {
    return Boolean(window.AndroidBridge && typeof window.AndroidBridge.getInitialPayload === 'function');
  }

  function loadInitialFromStorage() {
    try {
      const fullRaw = localStorage.getItem(STORAGE_KEYS.cachedAll);
      if (fullRaw) {
        state.fullData = JSON.parse(fullRaw);
        state.data = state.fullData;
        return true;
      }
      const raw8a = localStorage.getItem(STORAGE_KEYS.cached8a);
      if (raw8a) {
        state.data = JSON.parse(raw8a);
        return true;
      }
    } catch (_) {}
    return false;
  }

  async function fetchJsonNoStore(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const fromCache = res.headers.get('X-Offline-Cache') === '1';
    const data = await res.json();
    return { data: data, fromCache: fromCache };
  }

  function loadOfflineBundleFallback() {
    if (loadInitialFromStorage()) return true;
    if (window.__OFFLINE_8A_DATA__ && window.__OFFLINE_8A_DATA__.meta) {
      state.data = window.__OFFLINE_8A_DATA__;
      return true;
    }
    return false;
  }

  async function loadScheduleData(forceNetwork) {
    state.classId = getSavedClassId();
    const online = isDeviceOnline();

    if (hasAndroidBridge()) {
      try {
        const nativeRaw = window.AndroidBridge.getInitialPayload();
        if (nativeRaw) {
          const parsed = JSON.parse(nativeRaw);
          applyDataObject(parsed, online ? 'Офлайн-кэш' : 'Офлайн (нет сети)');
        }
      } catch (_) {}

      if (!online) {
        setSyncLabel(forceNetwork ? 'Нет сети · офлайн' : 'Офлайн (нет сети)', true);
        return;
      }

      if (forceNetwork && typeof window.AndroidBridge.syncNow === 'function') {
        try {
          window.AndroidBridge.syncNow();
        } catch (_) {}
      }
      return;
    }

    if (!state.data && loadOfflineBundleFallback()) {
      applyDataObject(state.data, online ? 'Кэш' : 'Офлайн (нет сети)');
    }

    if (!online && !forceNetwork) {
      setSyncLabel('Офлайн (нет сети)', true);
      return;
    }

    try {
      const targetUrl = state.classId === Core.NIKA_SOURCE.defaultClassId && !forceNetwork
        ? './data/8a.json'
        : './data/schedule.json';
      const result = await fetchJsonNoStore(targetUrl + (forceNetwork ? ('?t=' + Date.now()) : ''));
      const json = result.data;
      if (result.fromCache || !isDeviceOnline()) {
        applyDataObject(json, forceNetwork ? 'Нет сети · кэш' : 'Офлайн (кэш)');
      } else {
        applyDataObject(json, forceNetwork ? 'Обновлено сейчас' : 'Актуально');
        if (targetUrl.indexOf('schedule.json') !== -1) {
          state.fullData = json;
          localStorage.setItem(STORAGE_KEYS.cachedAll, JSON.stringify(json));
        } else {
          localStorage.setItem(STORAGE_KEYS.cached8a, JSON.stringify(json));
        }
      }
    } catch (_) {
      if (!state.data && loadOfflineBundleFallback()) {
        applyDataObject(state.data, 'Офлайн (встроенные данные)');
      } else if (!state.data) {
        els.statusHeadline.textContent = 'Не удалось загрузить данные';
        els.statusSubline.textContent = 'Проверьте подключение к интернету.';
      } else {
        setSyncLabel(online ? 'Локальная копия' : 'Нет сети · офлайн', !online);
      }
    }
  }

  function applyDataObject(json, label) {
    if (!json || !json.meta) return;
    if (json.classes && Object.keys(json.classes).length > 1) {
      state.fullData = json;
    }
    state.data = json;
    if (!state.data.classes || !state.data.classes[state.classId]) {
      state.classId = state.data.meta.defaultClassId || Core.NIKA_SOURCE.defaultClassId;
    }
    const offlineFlag = !isDeviceOnline() || (label && label.toLowerCase().indexOf('офлайн') !== -1) || (label && label.toLowerCase().indexOf('нет сети') !== -1);
    setSyncLabel(label || 'Актуально', offlineFlag);
    chooseDefaultTab();
    populateClassSelect();
    renderAll();
  }

  function setSyncLabel(label, isOffline) {
    state.syncLabel = label;
    els.syncBadge.textContent = label;
    const offlineState = typeof isOffline === 'boolean' ? isOffline : !isDeviceOnline();
    els.syncBadge.classList.toggle('warn', offlineState);
  }

  function chooseDefaultTab() {
    if (state.activeTab) return;
    const now = new Date();
    const todaySched = Core.getDaySchedule(state.data, state.classId, now, state.subgroup);
    const live = Core.getLiveStatus(todaySched, now);
    state.weekMonday = Core.getMondayOfWeek(now);

    if (live.state === 'before_school' || live.state === 'in_lesson' || live.state === 'in_break') {
      state.activeTab = 'day:' + todaySched.weekday;
      return;
    }

    const nextDay = Core.findNextSchoolDay(state.data, state.classId, now, state.subgroup);
    if (nextDay) {
      state.weekMonday = Core.getMondayOfWeek(nextDay.date);
      state.activeTab = 'day:' + nextDay.weekday;
    } else {
      state.activeTab = 'day:1';
    }
  }

  async function ensureFullDataLoaded() {
    if (state.fullData) return state.fullData;
    try {
      const res = await fetchJsonNoStore('./data/schedule.json');
      const json = res.data;
      state.fullData = json;
      state.data = json;
      if (!res.fromCache) {
        localStorage.setItem(STORAGE_KEYS.cachedAll, JSON.stringify(json));
      }
      return json;
    } catch (_) {
      return state.data;
    }
  }

  function populateClassSelect() {
    const source = state.fullData || state.data;
    if (!source || !source.classes) return;
    const entries = Object.entries(source.classes).sort(function (a, b) {
      return a[1].localeCompare(b[1], 'ru', { numeric: true });
    });
    els.classSelect.innerHTML = entries.map(function (pair) {
      const selected = pair[0] === state.classId ? ' selected' : '';
      return '<option value="' + escapeHtml(pair[0]) + '"' + selected + '>' + escapeHtml(pair[1].toUpperCase()) + '</option>';
    }).join('');
  }

  function renderHeader() {
    if (!state.data) return;
    const className = (state.data.classes && state.data.classes[state.classId]) || state.data.meta.defaultClassName || '8А';
    els.classBtn.textContent = className.toUpperCase();
    els.schoolTitle.textContent = state.data.meta.schoolName || 'МАОУ «СОШ № 19»';
    const periodValues = Object.values(state.data.periods || {});
    const periodText = periodValues[0]
      ? (periodValues[0].b && periodValues[0].e
          ? (periodValues[0].b.slice(0, 5) + '–' + periodValues[0].e.slice(0, 5))
          : periodValues[0].name)
      : '';
    els.schoolSub.textContent = (state.data.meta.cityName || 'Краснотурьинск') + (periodText ? (' · ' + periodText) : '');
    els.exportMeta.textContent = 'НИКА-Софт: ' + (state.data.meta.exportDate || '') + ' ' + (state.data.meta.exportTime || '');
  }

  function renderStatusCard() {
    if (!state.data) return;
    const now = new Date();
    const todaySched = Core.getDaySchedule(state.data, state.classId, now, state.subgroup);
    const live = Core.getLiveStatus(todaySched, now);

    els.statusDate.textContent = todaySched.dayName + ', ' + Core.formatDateHuman(now);
    els.statusHeadline.textContent = live.headline;
    els.statusSubline.textContent = live.subline;

    els.statusCard.classList.toggle('is-live', live.state === 'in_lesson');
    els.statusProgressFill.style.width = Math.round((live.progress || 0) * 100) + '%';

    if (live.state === 'in_lesson') {
      els.statusTag.style.display = 'inline-flex';
      els.statusTag.className = 'badge live';
      els.statusTag.innerHTML = '<span class="dot"></span>Идёт урок';
    } else if (live.state === 'in_break') {
      els.statusTag.style.display = 'inline-flex';
      els.statusTag.className = 'badge accent';
      els.statusTag.innerHTML = '<span class="dot"></span>Перемена';
    } else if (todaySched.isWednesdayBells && todaySched.lessons.length > 0) {
      els.statusTag.style.display = 'inline-flex';
      els.statusTag.className = 'badge warn';
      els.statusTag.textContent = '⚡ Среда: -30 мин';
    } else {
      els.statusTag.style.display = 'none';
    }

    let chipSource = todaySched;
    let chipDayLabel = 'Сегодня';
    if (live.state === 'after_school' || live.state === 'no_lessons') {
      const nextDay = Core.findNextSchoolDay(state.data, state.classId, now, state.subgroup);
      if (nextDay && nextDay.lessons.length > 0) {
        const firstNext = nextDay.lessons[0];
        if (!live.subline.includes('Завтра')) {
          els.statusSubline.textContent = 'Следующий учебный день — ' + nextDay.dayName.toLowerCase() +
            ' (' + Core.formatDateHuman(nextDay.date) + '), начало в ' + firstNext.start + '.';
        }
        chipSource = nextDay;
        chipDayLabel = nextDay.dayShort;
      }
    }

    if (els.statusChips) {
      const chips = [];
      if (chipSource && chipSource.lessons && chipSource.lessons.length > 0) {
        const activeCount = chipSource.lessons.filter(function (l) { return !l.isCanceled; }).length;
        const first = chipSource.lessons[0];
        const last = chipSource.lessons[chipSource.lessons.length - 1];
        chips.push('<span class="mini-chip">📅 ' + escapeHtml(chipDayLabel) + ' · ' + activeCount + ' ур.</span>');
        chips.push('<span class="mini-chip">⏰ ' + escapeHtml(first.start + ' – ' + last.end) + '</span>');
        if (chipSource.isWednesdayBells) {
          chips.push('<span class="mini-chip">⚡ 1 ур. 20 мин</span>');
        }
      }
      els.statusChips.innerHTML = chips.join('');
    }
  }

  function renderTabs() {
    const todayWd = Core.getWeekday1to7(new Date());
    const tabs = [];
    for (let d = 1; d <= 5; d++) {
      tabs.push({ id: 'day:' + d, label: Core.DAY_SHORT[d - 1], isToday: d === todayWd });
    }
    tabs.push({ id: 'week', label: 'Неделя', isToday: false });
    tabs.push({ id: 'bells', label: 'Звонки', isToday: false });

    els.dayTabs.innerHTML = tabs.map(function (t) {
      const active = state.activeTab === t.id ? ' active' : '';
      const dot = t.isToday ? '<span class="today-dot"></span>' : '';
      return '<button class="tab-btn' + active + '" data-tab="' + t.id + '" type="button">' + dot + escapeHtml(t.label) + '</button>';
    }).join('');
  }

  function renderLessonRow(lesson, liveState, isViewingToday, compactMode) {
    const isCurrent = isViewingToday && liveState && liveState.currentLesson && liveState.currentLesson.num === lesson.num;
    const isNext = isViewingToday && liveState && liveState.state === 'in_break' && liveState.nextLesson && liveState.nextLesson.num === lesson.num;
    const rowClasses = [compactMode ? 'week-row' : 'lesson-card'];
    if (isCurrent) rowClasses.push('is-current');
    if (isNext) rowClasses.push('is-next');
    if (lesson.isCanceled) rowClasses.push('is-canceled');

    const subjectsHtml = lesson.items.map(function (it) {
      const vis = getSubjectVisual(it.subject);
      const grp = it.group ? '<span class="group-tag">' + escapeHtml(it.group) + '</span>' : '';
      const exch = lesson.isExchange ? '<span class="badge warn">Замена</span>' : '';
      const iconHtml = compactMode ? '' : ('<span class="subj-icon" style="--subj-bg:' + vis.bg + '">' + vis.icon + '</span>');
      const grpInline = it.teacher
        ? (grp ? ('<span class="group-tag" style="margin-right:6px">' + escapeHtml(it.group) + '</span>') : '')
        : '';
      const grpTop = !it.teacher ? grp : '';
      const teacher = it.teacher
        ? '<div class="teacher-name"' + (compactMode ? ' style="padding-left:0"' : '') + '>' + grpInline + escapeHtml(it.teacher) + '</div>'
        : '';
      return (
        '<div class="subject-item">' +
          '<div class="subject-line">' + iconHtml + '<span class="subject-name">' + escapeHtml(it.subject) + '</span>' + grpTop + exch + '</div>' +
          teacher +
        '</div>'
      );
    }).join('');

    const roomsHtml = lesson.items.map(function (it) {
      if (!it.room) return '';
      return '<span class="room-pill">к. ' + escapeHtml(it.room) + '</span>';
    }).join('');

    return (
      '<div class="' + rowClasses.join(' ') + '">' +
        '<div class="time-col">' +
          '<span class="lesson-num">' + lesson.num + '</span>' +
          '<div class="lesson-times">' +
            '<span class="time-start">' + escapeHtml(lesson.start) + '</span>' +
            '<span class="time-end">' + escapeHtml(lesson.end) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="subject-col">' + subjectsHtml + '</div>' +
        '<div class="room-col">' + roomsHtml + '</div>' +
      '</div>'
    );
  }

  function renderSingleDay(weekday) {
    const monday = state.weekMonday || Core.getMondayOfWeek(new Date());
    const targetDate = Core.addDays(monday, weekday - 1);
    const daySched = Core.getDaySchedule(state.data, state.classId, targetDate, state.subgroup);
    const now = new Date();
    const isToday = Core.formatDateDDMMYYYY(now) === daySched.dateStr;
    const live = isToday ? Core.getLiveStatus(daySched, now) : null;

    const firstStartNote = daySched.lessons.length > 0
      ? ('Начало в ' + daySched.lessons[0].start + (daySched.firstLessonNum > 1 ? (' · с ' + daySched.firstLessonNum + '-го урока') : ''))
      : 'Нет уроков';

    const wedNote = daySched.isWednesdayBells ? ' · звонки среды' : '';

    let bodyHtml = '';
    if (daySched.lessons.length === 0) {
      bodyHtml = '<div class="card"><div class="empty-state">' + (daySched.isHoliday ? 'Каникулы ✨' : 'На этот день уроков нет.') + '</div></div>';
    } else {
      bodyHtml = '<div class="lessons-stack">' + daySched.lessons.map(function (lsn, idx) {
        let html = renderLessonRow(lsn, live, isToday, false);
        if (idx < daySched.lessons.length - 1 && typeof lsn.breakAfterMin === 'number') {
          const isShort = lsn.breakAfterMin <= 5;
          const label = lsn.hasWindowAfter
            ? ('Окно ' + lsn.breakAfterMin + ' мин')
            : ((isShort ? '⚡ быстрая перемена ' : 'перемена ') + lsn.breakAfterMin + ' мин');
          html += '<div class="break-chip-row' + (isShort ? ' is-short' : '') + '"><span>' + label + '</span></div>';
        }
        return html;
      }).join('') + '</div>';
    }

    els.contentArea.innerHTML =
      '<div class="day-header">' +
        '<h2 class="day-title">' + escapeHtml(daySched.dayName) + ', ' + escapeHtml(Core.formatDateHuman(daySched.date)) + (isToday ? ' (сегодня)' : '') + '</h2>' +
        '<span class="day-meta">' + escapeHtml(firstStartNote + wedNote) + '</span>' +
      '</div>' +
      bodyHtml;
  }

  function renderWeekView() {
    const monday = state.weekMonday || Core.getMondayOfWeek(new Date());
    const todayStr = Core.formatDateDDMMYYYY(new Date());
    const now = new Date();
    const cards = [];

    for (let d = 1; d <= 5; d++) {
      const date = Core.addDays(monday, d - 1);
      const daySched = Core.getDaySchedule(state.data, state.classId, date, state.subgroup);
      const isToday = daySched.dateStr === todayStr;
      const live = isToday ? Core.getLiveStatus(daySched, now) : null;
      const rows = daySched.lessons.length > 0
        ? daySched.lessons.map(function (lsn) { return renderLessonRow(lsn, live, isToday, true); }).join('')
        : '<div class="empty-state">Нет уроков</div>';

      const subtitle = daySched.lessons.length > 0
        ? (daySched.lessons[0].start + ' – ' + daySched.lessons[daySched.lessons.length - 1].end)
        : '—';

      cards.push(
        '<article class="week-day-card">' +
          '<div class="week-day-head">' +
            '<strong>' + escapeHtml(daySched.dayName) + (isToday ? ' · сегодня' : '') + '</strong>' +
            '<span>' + escapeHtml(subtitle) + '</span>' +
          '</div>' +
          rows +
        '</article>'
      );
    }

    els.contentArea.innerHTML = '<div class="week-grid">' + cards.join('') + '</div>';
  }

  function renderBellsView() {
    const defBells = state.data.bells.default || {};
    const wedBells = (state.data.bells.byDay && state.data.bells.byDay['3']) || {};
    const slots = [1, 2, 3, 4, 5, 6, 7, 8];

    function buildRows(bellsObj, isWed) {
      return slots.map(function (n) {
        const pair = bellsObj[String(n)];
        if (!pair) return '';
        const nextPair = bellsObj[String(n + 1)];
        const dur = Core.parseMinutes(pair[1]) - Core.parseMinutes(pair[0]);
        const brk = nextPair ? (Core.parseMinutes(nextPair[0]) - Core.parseMinutes(pair[1])) : null;
        const note = dur + ' мин' + (brk !== null ? (' · пер. ' + brk + ' мин') : '');
        const highlight = isWed && n === 1 ? ' highlight' : '';
        return (
          '<div class="bell-row' + highlight + '">' +
            '<div class="bell-left"><span class="bell-num">' + n + '</span><span class="bell-range">' + pair[0] + ' – ' + pair[1] + '</span></div>' +
            '<span class="bell-note">' + note + '</span>' +
          '</div>'
        );
      }).join('');
    }

    els.contentArea.innerHTML =
      '<div class="bells-grid">' +
        '<div class="card">' +
          '<div class="week-day-head"><strong>Пн, Вт, Чт, Пт</strong><span>Стандартные (40 мин)</span></div>' +
          buildRows(defBells, false) +
        '</div>' +
        '<div class="card">' +
          '<div class="week-day-head"><strong>Среда</strong><span>1 ур. 20 мин + пер. 5 мин</span></div>' +
          buildRows(wedBells, true) +
        '</div>' +
      '</div>';
  }

  function renderContent() {
    if (!state.data || !state.activeTab) return;
    if (state.activeTab === 'week') {
      renderWeekView();
    } else if (state.activeTab === 'bells') {
      renderBellsView();
    } else if (state.activeTab.indexOf('day:') === 0) {
      const wd = Number(state.activeTab.split(':')[1]) || 1;
      renderSingleDay(wd);
    }
  }

  function renderAll() {
    renderHeader();
    renderStatusCard();
    renderTabs();
    renderContent();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Event listeners
  document.querySelectorAll('[data-subgroup]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applySubgroup(Number(btn.dataset.subgroup));
    });
  });

  els.dayTabs.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    state.activeTab = btn.dataset.tab;
    renderTabs();
    renderContent();
  });

  els.refreshBtn.addEventListener('click', async function () {
    els.refreshBtn.classList.add('spinning');
    try {
      await loadScheduleData(true);
    } finally {
      setTimeout(function () { els.refreshBtn.classList.remove('spinning'); }, 450);
    }
  });

  els.themeBtn.addEventListener('click', function () {
    const order = ['auto', 'light', 'dark'];
    const next = order[(order.indexOf(state.theme) + 1) % order.length];
    applyTheme(next);
  });

  async function openSettings() {
    await ensureFullDataLoaded();
    populateClassSelect();
    if (els.widgetSettingRow && hasAndroidBridge() && typeof window.AndroidBridge.canPinWidget === 'function') {
      try {
        els.widgetSettingRow.style.display = window.AndroidBridge.canPinWidget() ? 'block' : 'none';
      } catch (_) {}
    }
    els.settingsModal.classList.add('open');
  }

  if (els.pinWidgetBtn) {
    els.pinWidgetBtn.addEventListener('click', function () {
      if (window.AndroidBridge && typeof window.AndroidBridge.pinWidget === 'function') {
        try {
          window.AndroidBridge.pinWidget();
        } catch (_) {}
      }
    });
  }

  if (els.openAppSettingsBtn) {
    els.openAppSettingsBtn.addEventListener('click', function () {
      if (window.AndroidBridge && typeof window.AndroidBridge.openAppSettings === 'function') {
        try {
          window.AndroidBridge.openAppSettings();
        } catch (_) {}
      }
    });
  }

  window.onWidgetPinResult = function (ok, isOriginOrFuntouch) {
    if (!els.widgetHelpBox || !els.widgetHelpText) return;
    els.widgetHelpBox.style.display = 'flex';
    if (els.openAppSettingsBtn) {
      els.openAppSettingsBtn.style.display = 'block';
    }
    if (isOriginOrFuntouch || !ok) {
      els.widgetHelpText.innerHTML =
        '<b>На iQOO / vivo (OriginOS)</b> система блокирует автодобавление виджета из кнопки.<br><br>' +
        '<b>Как добавить вручную за 10 секунд:</b><br>' +
        '1. На рабочем столе зажмите пустое место (или сведите два пальца) → <b>Виджеты</b>.<br>' +
        '2. Пролистайте вниз до раздела <b>«Виджеты приложений»</b> (Классические виджеты Android, не Атомные компоненты).<br>' +
        '3. Найдите <b>«Расписание 8А»</b> и <b>перетащите</b> на рабочий стол.<br>' +
        '<i>Либо зажмите иконку приложения → Виджеты.</i>';
    } else {
      els.widgetHelpText.innerHTML =
        'Запрос на добавление отправлен системе. Если окно не появилось, добавьте виджет вручную через рабочий стол → <b>Виджеты</b> → <b>Расписание 8А</b>.';
    }
  };

  els.settingsBtn.addEventListener('click', openSettings);
  els.classBtn.addEventListener('click', openSettings);
  els.closeSettingsBtn.addEventListener('click', function () {
    els.settingsModal.classList.remove('open');
  });
  els.settingsModal.addEventListener('click', function (e) {
    if (e.target === els.settingsModal) els.settingsModal.classList.remove('open');
  });

  els.classSelect.addEventListener('change', async function () {
    state.classId = els.classSelect.value;
    localStorage.setItem(STORAGE_KEYS.classId, state.classId);
    await ensureFullDataLoaded();
    notifyAndroidPrefs();
    renderAll();
  });

  els.themeSelect.addEventListener('change', function () {
    applyTheme(els.themeSelect.value);
  });

  if (els.vibePicker) {
    els.vibePicker.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-vibe]');
      if (!btn) return;
      applyVibe(btn.dataset.vibe);
    });
  }

  // Callback invoked by Android APK native sync when NikaSoft payload updates
  window.onNativeScheduleUpdated = function (jsonString, label) {
    try {
      const parsed = typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
      applyDataObject(parsed, label || 'Синхронизировано с НИКА');
    } catch (_) {}
  };

  window.onNativeSyncStatus = function (ok, label) {
    setSyncLabel(label || (ok ? 'Актуально' : 'Офлайн (нет сети)'), !ok);
  };

  window.addEventListener('online', function () {
    loadScheduleData(false);
  });

  window.addEventListener('offline', function () {
    setSyncLabel('Офлайн (нет сети)', true);
  });

  // Register Service Worker for PWA offline support (skip in file:// or android_asset)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || swReloading) return;
      swReloading = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
      reg.update().catch(function () {});
    }).catch(function () {});
  }

  // Initialize
  applyVibe(state.vibe);
  applyTheme(state.theme);
  applySubgroup(state.subgroup);
  loadScheduleData(false);

  // Live 20s tick for bell countdown & progress bar
  setInterval(function () {
    if (state.data) {
      renderStatusCard();
      renderContent();
    }
  }, 20000);
}());
