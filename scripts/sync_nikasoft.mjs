#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ScheduleCore = require(path.join(ROOT_DIR, 'web', 'schedule-core.js'));

const WEB_DATA_DIR = path.join(ROOT_DIR, 'web', 'data');
const SCHEDULE_JSON_PATH = path.join(WEB_DATA_DIR, 'schedule.json');
const CLASS_8A_JSON_PATH = path.join(WEB_DATA_DIR, '8a.json');
const FALLBACK_8A_JS_PATH = path.join(WEB_DATA_DIR, 'fallback-8a.js');
const IOS_SCRIPT_PATH = path.join(ROOT_DIR, 'ios', 'Schedule8A.js');

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'school-8a-schedule-sync/1.0' }
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return await res.text();
}

function readExistingScheduleId() {
  if (!fs.existsSync(CLASS_8A_JSON_PATH)) return null;
  try {
    const existing = JSON.parse(fs.readFileSync(CLASS_8A_JSON_PATH, 'utf8'));
    return existing?.meta?.scheduleId || null;
  } catch {
    return null;
  }
}

function updateIosFallback(data8a) {
  if (!fs.existsSync(IOS_SCRIPT_PATH)) return false;
  const content = fs.readFileSync(IOS_SCRIPT_PATH, 'utf8');
  const startMarker = '// __EMBEDDED_8A_START__';
  const endMarker = '// __EMBEDDED_8A_END__';
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return false;

  const replacement = `${startMarker}\nconst EMBEDDED_FALLBACK_DATA = ${JSON.stringify(data8a)};\n${endMarker}`;
  const updated = content.slice(0, startIdx) + replacement + content.slice(endIdx + endMarker.length);
  if (updated !== content) {
    fs.writeFileSync(IOS_SCRIPT_PATH, updated, 'utf8');
    return true;
  }
  return false;
}

function parseArgs(argv) {
  const args = { fromFile: null, force: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--from-file' && argv[i + 1]) {
      args.fromFile = argv[++i];
    } else if (argv[i] === '--force') {
      args.force = true;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let scheduleId = '';
  let rawJs = '';

  if (args.fromFile) {
    const resolved = path.resolve(args.fromFile);
    rawJs = fs.readFileSync(resolved, 'utf8');
    scheduleId = path.basename(resolved);
  } else {
    scheduleId = (await fetchText(ScheduleCore.NIKA_SOURCE.checkUrl)).trim();
    if (!scheduleId) {
      throw new Error('Empty response from NikaSoft check endpoint');
    }
    const existingId = readExistingScheduleId();
    if (!args.force && existingId === scheduleId) {
      console.log(`Schedule is already up to date (${scheduleId}).`);
      return;
    }
    const jsUrl = `${ScheduleCore.NIKA_SOURCE.staticPublicBase}${scheduleId}`;
    console.log(`Fetching ${jsUrl}...`);
    rawJs = await fetchText(jsUrl);
  }

  const nikaObj = ScheduleCore.parseNikaJsContent(rawJs);
  const compactAll = ScheduleCore.convertNikaToCompact(nikaObj, scheduleId);
  const compact8a = ScheduleCore.extractClassSubset(compactAll, compactAll.meta.defaultClassId);

  fs.mkdirSync(WEB_DATA_DIR, { recursive: true });
  fs.writeFileSync(SCHEDULE_JSON_PATH, JSON.stringify(compactAll, null, 2) + '\n', 'utf8');
  fs.writeFileSync(CLASS_8A_JSON_PATH, JSON.stringify(compact8a, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    FALLBACK_8A_JS_PATH,
    `window.__OFFLINE_8A_DATA__ = ${JSON.stringify(compact8a)};\n`,
    'utf8'
  );

  const iosUpdated = updateIosFallback(compact8a);
  console.log(
    `Synced ${compact8a.meta.schoolName} | Class ${compact8a.meta.defaultClassName} (${compact8a.meta.defaultClassId}) | ` +
    `Export ${compact8a.meta.exportDate} ${compact8a.meta.exportTime} | ID=${scheduleId} | iOS fallback updated=${iosUpdated}`
  );
}

main().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
