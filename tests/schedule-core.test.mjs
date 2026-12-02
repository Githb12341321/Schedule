import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const Core = require(path.join(ROOT, 'web', 'schedule-core.js'));
const data8a = JSON.parse(fs.readFileSync(path.join(ROOT, 'web', 'data', '8a.json'), 'utf8'));

test('Wednesday bell schedule applies 20m first lesson + 5m break and preserves 40m + standard breaks', () => {
  assert.deepEqual(data8a.bells.default['1'], ['08:00', '08:40']);
  assert.deepEqual(data8a.bells.default['2'], ['08:55', '09:35']);
  assert.deepEqual(data8a.bells.default['3'], ['09:55', '10:35']);
  assert.deepEqual(data8a.bells.default['8'], ['14:30', '15:10']);

  const wed = data8a.bells.byDay['3'];
  assert.deepEqual(wed['1'], ['08:00', '08:20']);
  assert.deepEqual(wed['2'], ['08:25', '09:05']);
  assert.deepEqual(wed['3'], ['09:25', '10:05']);
  assert.deepEqual(wed['4'], ['10:25', '11:05']);
  assert.deepEqual(wed['5'], ['11:25', '12:05']);
  assert.deepEqual(wed['6'], ['12:20', '13:00']);
  assert.deepEqual(wed['7'], ['13:10', '13:50']);
  assert.deepEqual(wed['8'], ['14:00', '14:40']);
});

test('Class 8A Monday and Wednesday lessons and subgroups resolve properly', () => {
  // 2026-11-30 is Monday, 2026-12-02 is Wednesday
  const monAll = Core.getDaySchedule(data8a, '023', new Date(2026, 10, 30), 0);
  assert.equal(monAll.lessons.length, 7);
  assert.equal(monAll.lessons[0].num, 1);
  assert.equal(monAll.lessons[0].start, '08:00');
  assert.equal(monAll.lessons[0].end, '08:40');
  assert.equal(monAll.lessons[0].items[0].subject, 'Разговоры о важном');
  assert.equal(monAll.lessons[0].items[0].room, '34');

  const wedAll = Core.getDaySchedule(data8a, '023', new Date(2026, 11, 2), 0);
  assert.equal(wedAll.isWednesdayBells, true);
  assert.equal(wedAll.lessons.length, 6);
  assert.equal(wedAll.lessons[0].num, 3);
  assert.equal(wedAll.lessons[0].start, '09:25');
  assert.equal(wedAll.lessons[0].end, '10:05');
  assert.equal(wedAll.lessons[0].items[0].subject, 'Алгебра');
  assert.equal(wedAll.lessons[1].num, 4);
  assert.equal(wedAll.lessons[1].items[0].subject, 'Классный час');
  assert.equal(wedAll.lessons[2].items.length, 2);

  const wedGrp1 = Core.getDaySchedule(data8a, '023', new Date(2026, 11, 2), 1);
  assert.equal(wedGrp1.lessons[2].items.length, 1);
  assert.equal(wedGrp1.lessons[2].items[0].subject, 'Английский язык');
  assert.equal(wedGrp1.lessons[2].items[0].room, '33');

  const wedGrp2 = Core.getDaySchedule(data8a, '023', new Date(2026, 11, 2), 2);
  assert.equal(wedGrp2.lessons[2].items.length, 1);
  assert.equal(wedGrp2.lessons[2].items[0].subject, 'Информатика');
  assert.equal(wedGrp2.lessons[2].items[0].room, '34');
});

test('Class 8A Friday lesson 7 (only group 1 has труд) omits empty slot for group 2', () => {
  // 2026-12-04 is Friday
  const friGrp1 = Core.getDaySchedule(data8a, '023', new Date(2026, 11, 4), 1);
  assert.equal(friGrp1.lessons.length, 5);
  assert.equal(friGrp1.lessons[4].num, 7);
  assert.equal(friGrp1.lessons[4].items[0].subject, 'Труд');

  const friGrp2 = Core.getDaySchedule(data8a, '023', new Date(2026, 11, 4), 2);
  assert.equal(friGrp2.lessons.length, 4);
  assert.equal(friGrp2.lessons[3].num, 6);
  assert.equal(friGrp2.lessons[3].items[0].subject, 'Химия');
});

test('Live status detects before_school, in_lesson, in_break, and after_school on Wednesday', () => {
  const wed = Core.getDaySchedule(data8a, '023', new Date(2026, 11, 2), 1);
  const before = Core.getLiveStatus(wed, new Date(2026, 11, 2, 9, 10, 0));
  assert.equal(before.state, 'before_school');
  assert.equal(before.minutesLeft, 15);

  const during = Core.getLiveStatus(wed, new Date(2026, 11, 2, 9, 45, 0));
  assert.equal(during.state, 'in_lesson');
  assert.equal(during.currentLesson.num, 3);
  assert.equal(during.minutesLeft, 20);

  const brk = Core.getLiveStatus(wed, new Date(2026, 11, 2, 10, 10, 0));
  assert.equal(brk.state, 'in_break');
  assert.equal(brk.nextLesson.num, 4);
  assert.equal(brk.minutesLeft, 15);

  const after = Core.getLiveStatus(wed, new Date(2026, 11, 2, 15, 0, 0));
  assert.equal(after.state, 'after_school');
});

test('Future date outside exported period falls back cleanly to weekly schedule', () => {
  const nextWed = Core.getDaySchedule(data8a, '023', new Date(2026, 11, 9), 0);
  assert.equal(nextWed.isFallbackPeriod, true);
  assert.equal(nextWed.lessons.length, 6);
});

test('CLASS_EXCHANGE replacements and cancellations and HOLIDAY_TRANSFER work accurately', () => {
  const cloned = JSON.parse(JSON.stringify(data8a));
  cloned.classExchange = {
    '023': {
      '02.12.2026': {
        '3': { s: ['052'], t: ['013'], r: ['020'] },
        '4': { s: ['F'] }
      }
    }
  };
  cloned.holidayTransfer = {
    '05.12.2026': { type: 'transfer', daynum: 1, period: '1' },
    '06.12.2026': { type: 'vacation' }
  };

  const wed = Core.getDaySchedule(cloned, '023', new Date(2026, 11, 2), 0);
  assert.equal(wed.lessons[0].isExchange, true);
  assert.equal(wed.lessons[0].items[0].subject, 'Химия');
  assert.equal(wed.lessons[1].isCanceled, true);
  assert.equal(wed.lessons[1].items[0].canceled, true);

  const satTransfer = Core.getDaySchedule(cloned, '023', new Date(2026, 11, 5), 0);
  assert.equal(satTransfer.lessons.length, 7);
  assert.equal(satTransfer.lessons[0].items[0].subject, 'Разговоры о важном');

  const sunVacation = Core.getDaySchedule(cloned, '023', new Date(2026, 11, 6), 0);
  assert.equal(sunVacation.isHoliday, true);
  assert.equal(sunVacation.lessons.length, 0);
});

test('Wednesday breaks between lessons match exact specification', () => {
  const wed = Core.getDaySchedule(data8a, '023', new Date(2026, 11, 2), 0);
  // Lessons 3..8 on Wednesday: 3->4 (20m), 4->5 (20m), 5->6 (15m), 6->7 (10m), 7->8 (10m)
  assert.equal(wed.lessons[0].breakAfterMin, 20);
  assert.equal(wed.lessons[1].breakAfterMin, 20);
  assert.equal(wed.lessons[2].breakAfterMin, 15);
  assert.equal(wed.lessons[3].breakAfterMin, 10);
  assert.equal(wed.lessons[4].breakAfterMin, 10);
});

test('Offline fallback JS bundle matches 8a.json and works without network', () => {
  const fbPath = path.join(ROOT, 'web', 'data', 'fallback-8a.js');
  const fbRaw = fs.readFileSync(fbPath, 'utf8');
  const fakeWindow = {};
  const fn = new Function('window', fbRaw);
  fn(fakeWindow);
  assert.deepEqual(fakeWindow.__OFFLINE_8A_DATA__, data8a);
});

