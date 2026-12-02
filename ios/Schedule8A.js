// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-blue; icon-glyph: calendar-alt;

/**
 * Расписание 8А · МАОУ «СОШ № 19» (Краснотурьинск) для Scriptable (iOS)
 *
 * Как настроить на iPhone:
 * 1. Установите приложение Scriptable из App Store.
 * 2. Откройте этот файл (или скопируйте код в новый скрипт в Scriptable).
 * 3. (Необязательно) Вставьте ссылку на ваш GitHub Pages в websiteUrl / remoteJsonUrl.
 *    Даже без ссылки скрипт сам обновляется напрямую с raspisanie.nikasoft.ru
 *    и хранит офлайн-копию в памяти телефона.
 * 4. Добавьте виджет Scriptable на Экран «Домой» или Экран блокировки,
 *    выберите этот скрипт. В поле Parameter можно указать 1 или 2 (номер подгруппы).
 */

const WIDGET_CONFIG = {
  // Ссылка на сайт на GitHub Pages
  websiteUrl: "https://githb12341321.github.io/Schedule/",
  // Оставьте пустым или укажите свой JSON: websiteUrl + "data/8a.json"
  remoteJsonUrl: "",
  // 0 = обе подгруппы, 1 = 1 группа, 2 = 2 группа (перекрывается параметром виджета)
  defaultSubgroup: 0,
  // Цветовой стиль: "indigo" | "emerald" | "sunset" | "mono" (можно также передать в Parameter: "1,sunset")
  defaultVibe: "indigo",
  // Ссылка для прямого обновления с НИКА-Софт
  nikaCheckUrl: "https://raspisanie.nikasoft.ru/check/49813985.html",
  nikaPublicBase: "https://raspisanie.nikasoft.ru/static/public/",
  classId: "023",
  className: "8А"
};

const DAY_NAMES = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
const DAY_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

const SUBJECT_MAP = {
  "алгебра": "Алгебра",
  "англ.": "Английский язык",
  "биол.(У)": "Биология (угл.)",
  "биология": "Биология",
  "вер.и стат.": "Вероятность и статистика",
  "геогр.": "География",
  "геом.": "Геометрия",
  "инф.": "Информатика",
  "история": "История",
  "кл.час": "Классный час",
  "литер.": "Литература",
  "мат.практ.": "Мат. практикум",
  "музыка": "Музыка",
  "обществ.": "Обществознание",
  "практ. по РЯ": "Практикум по рус. яз.",
  "рус. язык": "Русский язык",
  "РоВ": "Разговоры о важном",
  "физ-ра": "Физкультура",
  "физика": "Физика",
  "химия": "Химия",
  "труд": "Труд"
};

// __EMBEDDED_8A_START__
const EMBEDDED_FALLBACK_DATA = {"schemaVersion":1,"meta":{"schoolId":"49813985","schoolName":"МАОУ \"СОШ № 19\"","cityName":"Краснотурьинск","exportDate":"01.12.2026","exportTime":"14:59:19","scheduleId":"49813985_20261201125925.js","sourcePageUrl":"https://raspisanie.nikasoft.ru/49813985.html","defaultClassId":"023","defaultClassName":"8а","weekdayCount":5,"firstLessonNum":1,"lessonsInDay":12,"dualWeek":false,"strikeoutFreeLesson":true,"syncedAt":"2026-12-02T17:49:20.273Z"},"bells":{"default":{"1":["08:00","08:40"],"2":["08:55","09:35"],"3":["09:55","10:35"],"4":["10:55","11:35"],"5":["11:55","12:35"],"6":["12:50","13:30"],"7":["13:40","14:20"],"8":["14:30","15:10"],"9":["15:20","16:00"],"10":["16:10","16:50"],"11":["17:00","17:40"],"12":["17:50","18:30"]},"byDay":{"3":{"1":["08:00","08:20"],"2":["08:25","09:05"],"3":["09:25","10:05"],"4":["10:25","11:05"],"5":["11:25","12:05"],"6":["12:20","13:00"],"7":["13:10","13:50"],"8":["14:00","14:40"],"9":["14:50","15:30"],"10":["15:40","16:20"],"11":["16:30","17:10"],"12":["17:20","18:00"]}},"rules":{"wednesday":{"firstLessonMinutes":20,"firstBreakMinutes":5,"otherLessonMinutes":40}}},"periods":{"1":{"b":"28.11.2026","e":"04.12.2026","name":"28.11.2026 - 04.12.2026"}},"classes":{"023":"8а"},"subjects":{"000":"Алгебра","001":"Английский язык","002":"Биология (угл.)","003":"Биология","004":"В мире инф.","005":"Вероятность и статистика","006":"ВиС/мат.практ.","007":"География","008":"Геогр./биол.","009":"Геометрия","010":"Грамматика","011":"Графика","012":"ДНКР","013":"ИЗО","014":"Инд.проект","015":"Информатика","016":"Информатика (угл.)","017":"История (угл.)","018":"История","019":"Классный час","020":"Корр. Д","021":"Корр. Л","022":"Корр. П","023":"Корр. С","024":"Лаб.практ.","059":"Лит.чтение","025":"Литература","026":"Литер./труд","027":"Мат.(У)","028":"Мат. практикум","029":"Математика","061":"Мир прир.","054":"Муз./изо","030":"Музыка","031":"МХК","057":"Нитка-иголка","032":"ОБЗР","033":"Общ.(у)","034":"Обществознание","035":"Окр.мир","055":"Оригами","036":"ОРКиСЭ","056":"Пласт.","037":"Практикум по рус. яз.","038":"Природ.","060":"Реч.практ.","039":"Ритмика","040":"РМГ","041":"Разговоры о важном","063":"РоВ/инд.пр.","062":"РоВ/смысл.чт.","042":"Русский язык","043":"Смысл.чт.","044":"Спорт","045":"Труд","058":"Труд/ОРКиСЭ","053":"Труд/ф-ра","046":"Учись уч.","047":"Физ.(у)","048":"Физ.вокруг нас","049":"Физика","050":"Физкультура","051":"Фин.грам.","052":"Химия","u00":"Смысловое чтение","u01":"Читательская грамотность","u02":"Реальная математика","u03":"Уроки безопасности","u04":"Математическая грамотность","u05":"Профессиональное самоопределение"},"subjectsRaw":{"000":"алгебра","001":"англ.","002":"биол.(У)","003":"биология","004":"в мире инф.","005":"вер.и стат.","006":"ВиС/мат.практ.","007":"геогр.","008":"геогр./биол.","009":"геом.","010":"грамматика","011":"графика","012":"ДНКР","013":"ИЗО","014":"инд.проект","015":"инф.","016":"инф.(У)","017":"ист.(У)","018":"история","019":"кл.час","020":"корр. Д","021":"корр. Л","022":"корр. П","023":"корр. С","024":"лаб.практ.","059":"лит.чтение","025":"литер.","026":"литер./труд","027":"мат.(У)","028":"мат.практ.","029":"математика","061":"мир прир.","054":"муз./изо","030":"музыка","031":"МХК","057":"нитка-иголка","032":"ОБЗР","033":"общ.(у)","034":"обществ.","035":"окр.мир","055":"оригами","036":"ОРКиСЭ","056":"пласт.","037":"практ. по РЯ","038":"природ.","060":"реч.практ.","039":"ритмика","040":"РМГ","041":"РоВ","063":"РоВ/инд.пр.","062":"РоВ/смысл.чт.","042":"рус. язык","043":"смысл.чт.","044":"спорт","045":"труд","058":"труд/ОРКиСЭ","053":"труд/ф-ра","046":"учись уч.","047":"физ.(у)","048":"физ.вокруг нас","049":"физика","050":"физ-ра","051":"фин.грам.","052":"химия","u00":"Смысловое чтение","u01":"Читательская грамотность","u02":"Реальная математика","u03":"Уроки безопасности","u04":"Математическая грамотность","u05":"Профессиональное самоопределение"},"teachers":{"005":"Аброськина Р. А.","031":"Агафонова А. В.","043":"Андреева Е. Е.","014":"Астахова Л. В.","040":"Баатырова Т. Ж.","012":"Вернер Л. К.","023":"Выжнайкина Г. Е.","002":"Гейс С. В.","049":"Головко Л. В.","039":"Голодова Е.В.","024":"Голубев В. А.","025":"Голубев Е. В.","045":"Голубева Я. И.","028":"Горбунов А. В.","035":"Гранкин Д. И.","029":"Ерышова О. В.","046":"Зайцева Г. Н.","036":"Зубова С. Н.","007":"Иванютина Ю. Б.","000":"Карпова Л. Е.","027":"Катаев Ф. М.","048":"Кауфман Я. А.","026":"Корепанов В. А.","009":"Корепанова И. И.","037":"Котряхова С. Н.","034":"Красилова А. С.","015":"Кручинина С. Е.","020":"Лобаева И. А.","033":"Ложкина Т. В.","013":"Матайс А. Д.","016":"Миронова Н. А.","018":"Митрофанов И. В.","030":"Митрофанова С. В.","032":"Назаркова Д. Д.","038":"Некрасова Д. Л.","021":"Охотников В. Е.","010":"Пестова Ю. Н.","004":"Починина А. И.","001":"Редькова Т. В.","050":"Рудый А. А.","019":"Сарафанова Л. И.","044":"Синаева Р. И.","051":"Тугульская Е. А.","008":"Филимонова Л. Д.","042":"Холопова И. А.","017":"Целищева Т. В.","022":"Чередилина Т. В.","047":"Чернова Н. Н.","006":"Чернявская Е. С.","041":"Ширяева А. А.","011":"Ширяева Ф. В.","003":"Штеркель Т. В."},"rooms":{"000":"1","009":"10","010":"11","011":"12","012":"13","013":"14","014":"15","015":"16","016":"17","017":"18","018":"19","001":"2","019":"20","020":"21","021":"22","022":"23","044":"24","023":"25","024":"26","025":"29","002":"3","026":"31","027":"32","028":"33","029":"34","030":"35","031":"36","032":"37","033":"38","034":"39","003":"4","004":"5","005":"6","006":"7","007":"8","008":"9","042":"Акт.з.","043":"библ.","036":"В","041":"ДО","035":"Е","040":"М","038":"маст.","039":"тех.","037":"Я"},"classGroups":{"0":"неч.неделя","1":"чет.неделя","2":"нечет.неделя","3":"1 группа","4":"2 группа","5":"3 группа","6":"4 группа","7":"девушки","8":"юноши","9":"нечетная неделя","10":"четная неделя","11":"неч.нед.","12":"чет.нед."},"classSchedule":{"1":{"023":{"101":{"s":["041"],"t":["031"],"r":["029"]},"102":{"s":["037"],"t":["011"],"r":["031"]},"103":{"s":["042"],"t":["011"],"r":["031"]},"104":{"s":["001","001"],"t":["028","027"],"g":["3","4"],"r":["028","034"]},"105":{"s":["000"],"t":["030"],"r":["015"]},"106":{"s":["005"],"t":["030"],"r":["015"]},"107":{"s":["018"],"t":["033"],"r":["022"]},"201":{"s":["025"],"t":["011"],"r":["031"]},"202":{"s":["042"],"t":["011"],"r":["031"]},"203":{"s":["009"],"t":["030"],"r":["015"]},"204":{"s":["049"],"t":["017"],"r":["027"]},"205":{"s":["028"],"t":["030"],"r":["015"]},"206":{"s":["015","001"],"t":["031","027"],"g":["3","4"],"r":["029","034"]},"303":{"s":["000"],"t":["030"],"r":["015"]},"304":{"s":["019"],"t":["031"],"r":["029"]},"305":{"s":["001","015"],"t":["028","031"],"g":["3","4"],"r":["028","029"]},"306":{"s":["030"],"t":["020"],"r":["019"]},"307":{"s":["050"],"t":["025"],"r":["035"]},"308":{"s":["018"],"t":["033"],"r":["022"]},"401":{"s":["003"],"t":["013"],"r":["020"]},"402":{"s":["049"],"t":["017"],"r":["027"]},"403":{"s":["040"],"t":["031"],"r":["029"]},"404":{"s":["009"],"t":["030"],"r":["015"]},"405":{"s":["032"],"t":["023"],"r":["026"]},"406":{"s":["007"],"t":["014"],"r":["023"]},"407":{"s":["001","001"],"t":["028","027"],"g":["3","4"],"r":["028","034"]},"503":{"s":["000"],"t":["030"],"r":["015"]},"504":{"s":["018"],"t":["033"],"r":["022"]},"505":{"s":["050"],"t":["025"],"r":["035"]},"506":{"s":["052"],"t":["013"],"r":["020"]},"507":{"s":["045",""],"t":["022",""],"g":["3","4"],"r":["039",""]}}}},"classExchange":{},"holidayTransfer":{}};
// __EMBEDDED_8A_END__

function pad2(n) { return String(n).padStart(2, "0"); }
function cleanText(s) { return s == null ? "" : String(s).replace(/\s+/g, " ").trim(); }
function parseMinutes(hhmm) {
  const parts = cleanText(hhmm).split(":");
  if (parts.length < 2) return null;
  return Number(parts[0]) * 60 + Number(parts[1]);
}
function formatMinutes(m) { return pad2(Math.floor(m / 60)) + ":" + pad2(m % 60); }
function normalizeTime(hhmm) {
  const m = parseMinutes(hhmm);
  return m === null ? cleanText(hhmm) : formatMinutes(m);
}
function formatSubject(raw) {
  const s = cleanText(raw);
  if (!s) return "";
  return SUBJECT_MAP[s] || (s.charAt(0).toUpperCase() + s.slice(1));
}
function parseDateDMY(s) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(cleanText(s));
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}
function formatDateDMY(d) { return pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + "." + d.getFullYear(); }
function formatDateHuman(d) { return d.getDate() + " " + MONTHS_GEN[d.getMonth()]; }
function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays(d, n) { const r = startOfDay(d); r.setDate(r.getDate() + n); return r; }
function weekday1to7(d) { return d.getDay() || 7; }

function buildBellSchedule(rawLessonTimes) {
  const def = {};
  const keys = Object.keys(rawLessonTimes || {}).map(Number).filter(n => n > 0).sort((a, b) => a - b);
  for (const k of keys) {
    const p = rawLessonTimes[String(k)] || rawLessonTimes[k];
    if (Array.isArray(p) && p.length >= 2) def[String(k)] = [normalizeTime(p[0]), normalizeTime(p[1])];
  }
  const wed = {};
  if (keys.length > 0 && def[String(keys[0])]) {
    const start1 = parseMinutes(def[String(keys[0])][0]);
    const end1 = start1 + 20;
    wed[String(keys[0])] = [formatMinutes(start1), formatMinutes(end1)];
    let prevWedEnd = end1;
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      const prevK = keys[i - 1];
      const sDef = parseMinutes(def[String(k)][0]);
      const eDef = parseMinutes(def[String(k)][1]);
      const prevEDef = parseMinutes(def[String(prevK)][1]);
      const brk = i === 1 ? 5 : Math.max(0, sDef - prevEDef);
      const sWed = prevWedEnd + brk;
      const eWed = sWed + (eDef - sDef);
      wed[String(k)] = [formatMinutes(sWed), formatMinutes(eWed)];
      prevWedEnd = eWed;
    }
  }
  return { default: def, byDay: { "3": wed } };
}

function convertNikaTo8A(nika, scheduleId) {
  const classes = nika.CLASSES || {};
  let classId = WIDGET_CONFIG.classId;
  for (const [id, name] of Object.entries(classes)) {
    if (cleanText(name).toLowerCase() === "8а") { classId = id; break; }
  }
  const subjects = {};
  for (const [k, v] of Object.entries(nika.SUBJECTS || {})) subjects[k] = formatSubject(v);
  const teachers = {};
  for (const [k, v] of Object.entries(nika.TEACHERS || {})) teachers[k] = cleanText(v);
  const rooms = {};
  for (const [k, v] of Object.entries(nika.ROOMS || {})) rooms[k] = cleanText(v);
  const classGroups = {};
  for (const [k, v] of Object.entries(nika.CLASSGROUPS || {})) classGroups[k] = cleanText(v);

  const classSchedule = {};
  for (const [pid, byCls] of Object.entries(nika.CLASS_SCHEDULE || {})) {
    if (byCls && byCls[classId]) classSchedule[pid] = { [classId]: byCls[classId] };
  }
  const classExchange = nika.CLASS_EXCHANGE && nika.CLASS_EXCHANGE[classId]
    ? { [classId]: nika.CLASS_EXCHANGE[classId] }
    : {};

  return {
    schemaVersion: 1,
    meta: {
      schoolId: "49813985",
      schoolName: cleanText(nika.SCHOOL_NAME),
      cityName: cleanText(nika.CITY_NAME),
      exportDate: cleanText(nika.EXPORT_DATE),
      exportTime: cleanText(nika.EXPORT_TIME),
      scheduleId: cleanText(scheduleId),
      defaultClassId: classId,
      defaultClassName: cleanText(classes[classId] || "8а"),
      weekdayCount: Number(nika.WEEKDAYNUM) || 5,
      firstLessonNum: Number(nika.FIRSTLESSONNUM) || 1,
      lessonsInDay: Number(nika.LESSONSINDAY) || 12,
      dualWeek: Boolean(nika.DUALWEEK),
      strikeoutFreeLesson: Boolean(nika.STRIKEOUT_FREE_LSN)
    },
    bells: buildBellSchedule(nika.LESSON_TIMES),
    periods: nika.PERIODS || {},
    classes: { [classId]: cleanText(classes[classId] || "8а") },
    subjects,
    teachers,
    rooms,
    classGroups,
    classSchedule,
    classExchange,
    holidayTransfer: nika.HOLIDAY_TRANSFER || {}
  };
}

function getCachePaths() {
  const fm = FileManager.local();
  const dir = fm.documentsDirectory();
  return { fm, cacheFile: fm.joinPath(dir, "schedule_8a_cache.json") };
}

function readCachedData() {
  const { fm, cacheFile } = getCachePaths();
  if (!fm.fileExists(cacheFile)) return null;
  try { return JSON.parse(fm.readString(cacheFile)); } catch (_) { return null; }
}

function writeCachedData(data) {
  const { fm, cacheFile } = getCachePaths();
  try { fm.writeString(cacheFile, JSON.stringify(data)); } catch (_) {}
}

async function fetchLive8AData(cached) {
  const remoteUrl = WIDGET_CONFIG.remoteJsonUrl || (WIDGET_CONFIG.websiteUrl ? WIDGET_CONFIG.websiteUrl.replace(/\/+$/, "") + "/data/8a.json" : "");
  if (remoteUrl) {
    try {
      const req = new Request(remoteUrl);
      req.timeoutInterval = 6;
      const json = await req.loadJSON();
      if (json && json.meta && json.classSchedule) {
        writeCachedData(json);
        return { data: json, source: "github" };
      }
    } catch (_) {}
  }

  try {
    const checkReq = new Request(WIDGET_CONFIG.nikaCheckUrl);
    checkReq.timeoutInterval = 6;
    const latestId = cleanText(await checkReq.loadString());
    if (latestId && (!cached || !cached.meta || cached.meta.scheduleId !== latestId)) {
      const dataReq = new Request(WIDGET_CONFIG.nikaPublicBase + latestId);
      dataReq.timeoutInterval = 8;
      const jsText = await dataReq.loadString();
      const sIdx = jsText.indexOf("{");
      const eIdx = jsText.lastIndexOf("}");
      if (sIdx !== -1 && eIdx > sIdx) {
        const nika = JSON.parse(jsText.slice(sIdx, eIdx + 1));
        const converted = convertNikaTo8A(nika, latestId);
        writeCachedData(converted);
        return { data: converted, source: "nikasoft" };
      }
    } else if (cached) {
      return { data: cached, source: "cache" };
    }
  } catch (_) {}

  if (cached) return { data: cached, source: "cache" };
  return { data: EMBEDDED_FALLBACK_DATA, source: "embedded" };
}

function resolvePeriod(data, date) {
  const target = startOfDay(date);
  const periods = data.periods || {};
  let latestId = null;
  let latestEnd = null;
  for (const [id, p] of Object.entries(periods)) {
    const b = parseDateDMY(p.b);
    const e = parseDateDMY(p.e);
    if (b && e) {
      if (target >= b && target <= e) return { periodId: id, period: p };
      if (!latestEnd || e > latestEnd) { latestEnd = e; latestId = id; }
    }
  }
  const fallbackId = latestId || Object.keys(periods)[0] || "1";
  return { periodId: fallbackId, period: periods[fallbackId] || null };
}

function getDayLessons(data, date, subgroup) {
  const d = startOfDay(date);
  const dateStr = formatDateDMY(d);
  const realWd = weekday1to7(d);
  const holiday = (data.holidayTransfer || {})[dateStr];
  if (holiday && holiday.type === "vacation") return { date: d, weekday: realWd, dayName: DAY_NAMES[realWd - 1], lessons: [] };

  let { periodId, period } = resolvePeriod(data, d);
  let effWd = realWd;
  let weekNum = 0;
  if (data.meta && data.meta.dualWeek && period && period.fw) {
    const b = parseDateDMY(period.b);
    if (b) {
      const mStart = addDays(b, -(weekday1to7(b) - 1));
      const mTarget = addDays(d, -(weekday1to7(d) - 1));
      const diff = Math.round((mTarget - mStart) / (7 * 86400000));
      const fw = Number(period.fw) || 1;
      weekNum = Math.abs(diff) % 2 === 0 ? fw : (fw === 1 ? 2 : 1);
    }
  }
  if (holiday && holiday.type === "transfer") {
    effWd = Number(holiday.daynum) || effWd;
    if (holiday.weeknum) weekNum = Number(holiday.weeknum);
    if (holiday.period) periodId = String(holiday.period);
  }

  if (effWd > ((data.meta && data.meta.weekdayCount) || 5)) {
    return { date: d, weekday: realWd, dayName: DAY_NAMES[realWd - 1], lessons: [] };
  }

  const classId = (data.meta && data.meta.defaultClassId) || "023";
  const schedMap = (((data.classSchedule || {})[periodId] || {})[classId]) || {};
  const exchMap = (((data.classExchange || {})[classId] || {})[dateStr]) || {};
  const bells = ((data.bells && data.bells.byDay && data.bells.byDay[String(realWd)]) || (data.bells && data.bells.default)) || {};
  const lessons = [];

  for (let num = 1; num <= 12; num++) {
    const kBase = String(effWd) + pad2(num);
    const kDual = weekNum > 0 ? String(weekNum) + kBase : kBase;
    const baseEntry = schedMap[kDual] || schedMap[kBase];
    const exchEntry = exchMap[String(num)];
    const entry = exchEntry || baseEntry;
    if (!entry || !Array.isArray(entry.s)) continue;
    if (exchEntry && exchEntry.s[0] === "F") continue;

    const items = [];
    for (let i = 0; i < entry.s.length; i++) {
      const sid = entry.s[i];
      if (!sid) continue;
      const gid = entry.g && entry.g[i] ? entry.g[i] : "";
      const gName = gid ? cleanText((data.classGroups || {})[gid]) : "";
      const grpMatch = /^(\d+)\s*груп/i.exec(gName);
      const grpNum = grpMatch ? Number(grpMatch[1]) : null;
      if (subgroup && grpNum !== null && grpNum !== Number(subgroup)) continue;
      if (weekNum && /неч/i.test(gName) && weekNum !== 1) continue;
      if (weekNum && /(^|\s)чет/i.test(gName) && weekNum !== 2) continue;

      items.push({
        subject: (data.subjects || {})[sid] || formatSubject(sid),
        teacher: entry.t && entry.t[i] ? cleanText((data.teachers || {})[entry.t[i]]) : "",
        room: entry.r && entry.r[i] ? cleanText((data.rooms || {})[entry.r[i]]) : "",
        group: grpNum ? `${grpNum} гр.` : gName
      });
    }
    if (items.length === 0) continue;
    const pair = bells[String(num)] || ["00:00", "00:00"];
    lessons.push({
      num,
      start: pair[0],
      end: pair[1],
      startMin: parseMinutes(pair[0]),
      endMin: parseMinutes(pair[1]),
      isExchange: Boolean(exchEntry),
      items
    });
  }
  return { date: d, weekday: realWd, dayName: DAY_NAMES[realWd - 1], lessons };
}

function getTargetDayAndStatus(data, subgroup, now) {
  const today = getDayLessons(data, now, subgroup);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  if (today.lessons.length > 0) {
    const first = today.lessons[0];
    const last = today.lessons[today.lessons.length - 1];
    if (nowMin < first.startMin) {
      return {
        mode: "before",
        statusText: `Через ${first.startMin - nowMin} мин · в ${first.start}`,
        highlightNum: first.num,
        day: today,
        isTomorrowPreview: false
      };
    }
    for (let i = 0; i < today.lessons.length; i++) {
      const l = today.lessons[i];
      if (nowMin >= l.startMin && nowMin < l.endMin) {
        return {
          mode: "lesson",
          statusText: `${l.num} ур. · осталось ${l.endMin - nowMin} мин`,
          highlightNum: l.num,
          day: today,
          isTomorrowPreview: false
        };
      }
      if (i + 1 < today.lessons.length && nowMin >= l.endMin && nowMin < today.lessons[i + 1].startMin) {
        const nx = today.lessons[i + 1];
        return {
          mode: "break",
          statusText: `Перемена · ${nx.startMin - nowMin} мин до ${nx.num} ур.`,
          highlightNum: nx.num,
          day: today,
          isTomorrowPreview: false
        };
      }
    }
  }

  // After school or weekend -> show next school day
  for (let offset = 1; offset <= 10; offset++) {
    const candidate = getDayLessons(data, addDays(now, offset), subgroup);
    if (candidate.lessons.length > 0) {
      return {
        mode: "next_day",
        statusText: offset === 1 ? `Завтра · с ${candidate.lessons[0].start}` : `${candidate.dayName} · с ${candidate.lessons[0].start}`,
        highlightNum: null,
        day: candidate,
        isTomorrowPreview: true
      };
    }
  }
  return { mode: "empty", statusText: "Нет уроков", highlightNum: null, day: today, isTomorrowPreview: false };
}

function getSubjectIcon(subject) {
  const s = cleanText(subject).toLowerCase();
  if (s.includes("алгебра")) return "∑";
  if (s.includes("геометр") || s.includes("матем") || s.includes("мат.") || s.includes("рмг") || s.includes("вероят")) return "📐";
  if (s.includes("информ")) return "💻";
  if (s.includes("англ")) return "🌐";
  if (s.includes("рус") || s.includes("практ. по р")) return "✍️";
  if (s.includes("литер")) return "📖";
  if (s.includes("физик")) return "⚛️";
  if (s.includes("хими")) return "🧪";
  if (s.includes("биолог")) return "🧬";
  if (s.includes("геогр")) return "🌍";
  if (s.includes("истор") || s.includes("обществ")) return "🏛️";
  if (s.includes("физк") || s.includes("спорт")) return "⚡";
  if (s.includes("музык")) return "🎧";
  if (s.includes("обзр")) return "🛡️";
  if (s.includes("труд")) return "🛠️";
  if (s.includes("класс") || s.includes("разговор")) return "💬";
  return "📘";
}

function getVibePalette(vibe) {
  const v = ["indigo", "emerald", "sunset", "mono"].includes(vibe) ? vibe : "indigo";
  const map = {
    indigo: {
      accentLight: "#6366F1", accentDark: "#818CF8",
      badgeBg: "#6366F1",
      activeBgLight: "#E0E7FF", activeBgDark: "#1E2547",
      bgEndLight: "#EDF2FF", bgStartDark: "#13182B"
    },
    emerald: {
      accentLight: "#059669", accentDark: "#34D399",
      badgeBg: "#10B981",
      activeBgLight: "#D1FAE5", activeBgDark: "#102C26",
      bgEndLight: "#ECFDF5", bgStartDark: "#0F221E"
    },
    sunset: {
      accentLight: "#E11D48", accentDark: "#FB7185",
      badgeBg: "#F43F5E",
      activeBgLight: "#FFE4E6", activeBgDark: "#311622",
      bgEndLight: "#FFF1F2", bgStartDark: "#211019"
    },
    mono: {
      accentLight: "#2563EB", accentDark: "#60A5FA",
      badgeBg: "#334155",
      activeBgLight: "#E2E8F0", activeBgDark: "#1E2433",
      bgEndLight: "#F1F5F9", bgStartDark: "#12151E"
    }
  };
  return map[v];
}

function parseWidgetParams(rawParam) {
  const parts = cleanText(rawParam).split(/[\s,;]+/).filter(Boolean);
  let subgroup = WIDGET_CONFIG.defaultSubgroup;
  let vibe = WIDGET_CONFIG.defaultVibe;
  for (const p of parts) {
    if (/^[012]$/.test(p)) subgroup = Number(p);
    else if (/^(indigo|emerald|sunset|mono)$/i.test(p)) vibe = p.toLowerCase();
  }
  return { subgroup, vibe };
}

function formatLessonCompact(l, withIcon) {
  if (l.items.length === 1) {
    const it = l.items[0];
    const icon = withIcon ? `${getSubjectIcon(it.subject)} ` : "";
    return {
      title: `${icon}${it.subject}`,
      room: it.room ? `к.${it.room}` : ""
    };
  }
  const title = l.items.map(it => (withIcon ? `${getSubjectIcon(it.subject)} ` : "") + it.subject).join(" / ");
  const room = l.items.map(it => it.room ? it.room : "—").join("/");
  return { title, room: room ? `к.${room}` : "" };
}

function buildHomeWidget(data, subgroup, family, vibe) {
  const now = new Date();
  const info = getTargetDayAndStatus(data, subgroup, now);
  const w = new ListWidget();
  const pal = getVibePalette(vibe);

  const fg = Color.dynamic(new Color("#0F172A"), new Color("#F8FAFC"));
  const muted = Color.dynamic(new Color("#64748B"), new Color("#94A3B8"));
  const accent = Color.dynamic(new Color(pal.accentLight), new Color(pal.accentDark));
  const liveCol = Color.dynamic(new Color("#10B981"), new Color("#34D399"));
  const cardBg = Color.dynamic(new Color("#FFFFFF", 0.78), new Color("#171C2E", 0.85));
  const activeBg = Color.dynamic(new Color(pal.activeBgLight), new Color(pal.activeBgDark));
  const roomPillBg = Color.dynamic(new Color("#E2E8F0"), new Color("#232A42"));

  const grad = new LinearGradient();
  grad.locations = [0, 1];
  grad.colors = [
    Color.dynamic(new Color("#FFFFFF"), new Color(pal.bgStartDark)),
    Color.dynamic(new Color(pal.bgEndLight), new Color("#080B12"))
  ];
  grad.startPoint = new Point(0, 0);
  grad.endPoint = new Point(1, 1);
  w.backgroundGradient = grad;
  w.setPadding(11, 13, 11, 13);
  if (WIDGET_CONFIG.websiteUrl) w.url = WIDGET_CONFIG.websiteUrl;

  const head = w.addStack();
  head.layoutHorizontally();
  head.centerAlignContent();

  const classBadge = head.addStack();
  classBadge.backgroundColor = new Color(pal.badgeBg);
  classBadge.cornerRadius = 7;
  classBadge.setPadding(2, 7, 2, 7);
  const badgeTxt = classBadge.addText("8А");
  badgeTxt.font = Font.boldSystemFont(family === "small" ? 11 : 12);
  badgeTxt.textColor = Color.white();

  head.addSpacer(6);

  const grpSuffix = subgroup > 0 ? ` · ${subgroup}г` : "";
  const titleTxt = head.addText(`${DAY_SHORT[info.day.weekday - 1]}${grpSuffix}`);
  titleTxt.font = Font.boldSystemFont(family === "small" ? 12 : 13);
  titleTxt.textColor = fg;
  head.addSpacer();

  const statusTxt = head.addText(info.statusText);
  statusTxt.font = Font.semiboldSystemFont(family === "small" ? 10 : 11);
  statusTxt.textColor = info.mode === "lesson" ? liveCol : (info.mode === "break" || info.mode === "before" ? accent : muted);
  statusTxt.lineLimit = 1;

  w.addSpacer(family === "small" ? 6 : 8);

  let list = info.day.lessons;
  if (info.highlightNum !== null && family !== "large") {
    const idx = list.findIndex(l => l.num >= info.highlightNum);
    if (idx > 0) list = list.slice(idx);
  }
  const maxRows = family === "small" ? 3 : (family === "medium" ? 4 : 7);
  const visible = list.slice(0, maxRows);

  if (visible.length === 0) {
    const empty = w.addText("Уроков нет ✨");
    empty.font = Font.systemFont(13);
    empty.textColor = muted;
  } else {
    for (let i = 0; i < visible.length; i++) {
      const l = visible[i];
      const fmt = formatLessonCompact(l, true);
      const isHl = info.highlightNum === l.num;
      const row = w.addStack();
      row.layoutHorizontally();
      row.centerAlignContent();
      row.backgroundColor = isHl ? activeBg : cardBg;
      row.cornerRadius = 9;
      row.setPadding(family === "large" ? 5 : 4, 8, family === "large" ? 5 : 4, 8);

      const timeStr = family === "small" ? `${l.num}` : `${l.start}`;
      const tEl = row.addText(timeStr);
      tEl.font = Font.semiboldMonospacedDigitSystemFont(family === "small" ? 10.5 : 11.5);
      tEl.textColor = isHl ? accent : muted;
      if (family !== "small") tEl.size = new Size(38, 0);

      row.addSpacer(5);

      const subjEl = row.addText(fmt.title);
      subjEl.font = Font.semiboldSystemFont(family === "small" ? 11.5 : 12.5);
      subjEl.textColor = fg;
      subjEl.lineLimit = 1;

      row.addSpacer();

      if (fmt.room) {
        const roomBox = row.addStack();
        roomBox.backgroundColor = roomPillBg;
        roomBox.cornerRadius = 6;
        roomBox.setPadding(1, 5, 1, 5);
        const roomEl = roomBox.addText(fmt.room);
        roomEl.font = Font.boldMonospacedDigitSystemFont(family === "small" ? 10 : 11);
        roomEl.textColor = isHl ? accent : fg;
      }

      if (i < visible.length - 1) w.addSpacer(4);
    }
  }

  w.addSpacer();
  w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);
  return w;
}

function buildLockScreenWidget(data, subgroup, family) {
  const now = new Date();
  const info = getTargetDayAndStatus(data, subgroup, now);
  const w = new ListWidget();
  if (WIDGET_CONFIG.websiteUrl) w.url = WIDGET_CONFIG.websiteUrl;

  const targetLesson = (info.highlightNum !== null
    ? info.day.lessons.find(l => l.num === info.highlightNum)
    : info.day.lessons[0]) || null;

  if (family === "accessoryInline") {
    if (!targetLesson) {
      w.addText(`8А · ${DAY_SHORT[info.day.weekday - 1]} без уроков`);
    } else {
      const fmt = formatLessonCompact(targetLesson, false);
      w.addText(`${targetLesson.num} ${fmt.title} ${targetLesson.start} ${fmt.room}`);
    }
    return w;
  }

  if (family === "accessoryCircular") {
    const stack = w.addStack();
    stack.layoutVertically();
    stack.centerAlignContent();
    const top = stack.addText(targetLesson ? `${targetLesson.num} ур` : "8А");
    top.font = Font.boldSystemFont(12);
    const bot = stack.addText(targetLesson ? targetLesson.start : "—");
    bot.font = Font.mediumMonospacedDigitSystemFont(10);
    return w;
  }

  // accessoryRectangular
  const head = w.addText(`8А · ${DAY_SHORT[info.day.weekday - 1]} · ${info.statusText}`);
  head.font = Font.boldSystemFont(11);
  head.lineLimit = 1;

  const preview = (info.highlightNum !== null
    ? info.day.lessons.filter(l => l.num >= info.highlightNum)
    : info.day.lessons).slice(0, 2);

  for (const l of preview) {
    const fmt = formatLessonCompact(l, true);
    const line = w.addText(`${l.start} ${fmt.title} ${fmt.room}`);
    line.font = Font.mediumMonospacedDigitSystemFont(11);
    line.lineLimit = 1;
  }
  w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);
  return w;
}

async function presentInApp(data, subgroup) {
  const table = new UITable();
  table.showSeparators = true;
  const now = new Date();
  const info = getTargetDayAndStatus(data, subgroup, now);

  const hRow = new UITableRow();
  hRow.isHeader = true;
  hRow.height = 54;
  hRow.addText(`8А · ${info.day.dayName} (${formatDateHuman(info.day.date)})`, info.statusText);
  table.addRow(hRow);

  if (info.day.lessons.length === 0) {
    const r = new UITableRow();
    r.addText("Уроков нет ✨");
    table.addRow(r);
  } else {
    for (const l of info.day.lessons) {
      const r = new UITableRow();
      r.height = 56;
      const fmt = formatLessonCompact(l, true);
      const left = r.addText(`${l.num}. ${l.start}–${l.end}`);
      left.widthWeight = 34;
      const mid = r.addText(fmt.title, l.items.map(i => i.teacher).filter(Boolean).join(" / "));
      mid.widthWeight = 48;
      const right = r.addText(fmt.room);
      right.widthWeight = 18;
      right.rightAligned();
      table.addRow(r);
    }
  }

  if (WIDGET_CONFIG.websiteUrl) {
    const openRow = new UITableRow();
    openRow.onSelect = () => Safari.openInApp(WIDGET_CONFIG.websiteUrl, false);
    const btn = openRow.addText("Открыть веб-версию расписания");
    btn.titleColor = Color.blue();
    table.addRow(openRow);
  }

  await table.present(false);
}

async function main() {
  const { subgroup, vibe } = parseWidgetParams(args.widgetParameter);
  const cached = readCachedData();
  const { data } = await fetchLive8AData(cached);

  if (config.runsInWidget) {
    const family = config.widgetFamily || "medium";
    const widget = family.startsWith("accessory")
      ? buildLockScreenWidget(data, subgroup, family)
      : buildHomeWidget(data, subgroup, family, vibe);
    Script.setWidget(widget);
  } else {
    await presentInApp(data, subgroup);
  }
  Script.complete();
}

await main();
