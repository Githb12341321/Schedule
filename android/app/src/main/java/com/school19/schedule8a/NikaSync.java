package com.school19.schedule8a;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;

public final class NikaSync {
    public static final String PREFS_NAME = "schedule_8a_prefs";
    public static final String KEY_CLASS_ID = "class_id";
    public static final String KEY_SUBGROUP = "subgroup";
    public static final String KEY_THEME = "theme";
    public static final String KEY_VIBE = "vibe";
    public static final String KEY_SCHEDULE_ID = "schedule_id";

    private static final String CHECK_URL = "https://raspisanie.nikasoft.ru/check/49813985.html";
    private static final String STATIC_BASE = "https://raspisanie.nikasoft.ru/static/public/";
    private static final String LIVE_ALL_FILE = "live_schedule.json";
    private static final String LIVE_8A_FILE = "live_8a.json";

    private static final Map<String, String> SUBJECT_MAP = new HashMap<>();
    static {
        SUBJECT_MAP.put("алгебра", "Алгебра");
        SUBJECT_MAP.put("англ.", "Английский язык");
        SUBJECT_MAP.put("биол.(У)", "Биология (угл.)");
        SUBJECT_MAP.put("биология", "Биология");
        SUBJECT_MAP.put("вер.и стат.", "Вероятность и статистика");
        SUBJECT_MAP.put("геогр.", "География");
        SUBJECT_MAP.put("геом.", "Геометрия");
        SUBJECT_MAP.put("инф.", "Информатика");
        SUBJECT_MAP.put("инф.(У)", "Информатика (угл.)");
        SUBJECT_MAP.put("ист.(У)", "История (угл.)");
        SUBJECT_MAP.put("история", "История");
        SUBJECT_MAP.put("кл.час", "Классный час");
        SUBJECT_MAP.put("литер.", "Литература");
        SUBJECT_MAP.put("мат.практ.", "Мат. практикум");
        SUBJECT_MAP.put("математика", "Математика");
        SUBJECT_MAP.put("музыка", "Музыка");
        SUBJECT_MAP.put("обществ.", "Обществознание");
        SUBJECT_MAP.put("практ. по РЯ", "Практикум по рус. яз.");
        SUBJECT_MAP.put("рус. язык", "Русский язык");
        SUBJECT_MAP.put("РоВ", "Разговоры о важном");
        SUBJECT_MAP.put("физ-ра", "Физкультура");
        SUBJECT_MAP.put("физика", "Физика");
        SUBJECT_MAP.put("химия", "Химия");
        SUBJECT_MAP.put("труд", "Труд");
    }

    private NikaSync() {}

    public static class SyncResult {
        public final boolean updated;
        public final String json;
        public final String statusLabel;

        public SyncResult(boolean updated, String json, String statusLabel) {
            this.updated = updated;
            this.json = json;
            this.statusLabel = statusLabel;
        }
    }

    public static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static boolean isOnline(Context context) {
        try {
            ConnectivityManager cm = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            Network active = cm.getActiveNetwork();
            if (active == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(active);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) {
            return false;
        }
    }

    public static String getLiveFileName(boolean fullAll) {
        return fullAll ? LIVE_ALL_FILE : LIVE_8A_FILE;
    }

    public static String readBestScheduleJson(Context context, boolean preferFull) {
        File primary = new File(context.getFilesDir(), preferFull ? LIVE_ALL_FILE : LIVE_8A_FILE);
        if (primary.exists()) {
            String s = readFileUtf8(primary);
            if (s != null && !s.isEmpty()) return s;
        }
        File fallbackLive = new File(context.getFilesDir(), LIVE_ALL_FILE);
        if (fallbackLive.exists()) {
            String s = readFileUtf8(fallbackLive);
            if (s != null && !s.isEmpty()) return s;
        }
        String assetPath = preferFull ? "web/data/schedule.json" : "web/data/8a.json";
        String assetContent = readAssetUtf8(context.getAssets(), assetPath);
        if (assetContent != null) return assetContent;
        return readAssetUtf8(context.getAssets(), "web/data/8a.json");
    }

    public static SyncResult syncFromNikaSoft(Context context, boolean force) throws Exception {
        String latestId = cleanText(httpGet(CHECK_URL));
        if (latestId.isEmpty()) {
            throw new IllegalStateException("Empty NikaSoft check response");
        }

        SharedPreferences sp = prefs(context);
        String cachedId = sp.getString(KEY_SCHEDULE_ID, "");
        File liveAll = new File(context.getFilesDir(), LIVE_ALL_FILE);
        if (!force && latestId.equals(cachedId) && liveAll.exists()) {
            return new SyncResult(false, readFileUtf8(liveAll), "Актуально");
        }

        String rawJs = httpGet(STATIC_BASE + latestId);
        int start = rawJs.indexOf('{');
        int end = rawJs.lastIndexOf('}');
        if (start == -1 || end <= start) {
            throw new IllegalStateException("Invalid NikaSoft JS payload");
        }

        JSONObject nika = new JSONObject(rawJs.substring(start, end + 1));
        JSONObject compactAll = convertNikaToCompact(nika, latestId);
        JSONObject compact8a = extractClassSubset(compactAll, compactAll.getJSONObject("meta").getString("defaultClassId"));

        String allStr = compactAll.toString();
        String subStr = compact8a.toString();
        writeFileUtf8(new File(context.getFilesDir(), LIVE_ALL_FILE), allStr);
        writeFileUtf8(new File(context.getFilesDir(), LIVE_8A_FILE), subStr);
        sp.edit().putString(KEY_SCHEDULE_ID, latestId).apply();

        return new SyncResult(true, allStr, "Обновлено с НИКА");
    }

    private static JSONObject convertNikaToCompact(JSONObject nika, String scheduleId) throws Exception {
        JSONObject classes = trimMapValues(nika.optJSONObject("CLASSES"));
        String defaultClassId = findClassId(classes, "8а");

        JSONObject subjectsRaw = trimMapValues(nika.optJSONObject("SUBJECTS"));
        JSONObject subjects = new JSONObject();
        Iterator<String> sKeys = subjectsRaw.keys();
        while (sKeys.hasNext()) {
            String k = sKeys.next();
            subjects.put(k, formatSubject(subjectsRaw.getString(k)));
        }

        SimpleDateFormat isoFmt = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
        isoFmt.setTimeZone(TimeZone.getTimeZone("UTC"));

        JSONObject meta = new JSONObject();
        meta.put("schoolId", "49813985");
        meta.put("schoolName", cleanText(nika.optString("SCHOOL_NAME")));
        meta.put("cityName", cleanText(nika.optString("CITY_NAME")));
        meta.put("exportDate", cleanText(nika.optString("EXPORT_DATE")));
        meta.put("exportTime", cleanText(nika.optString("EXPORT_TIME")));
        meta.put("scheduleId", cleanText(scheduleId));
        meta.put("sourcePageUrl", "https://raspisanie.nikasoft.ru/49813985.html");
        meta.put("defaultClassId", defaultClassId);
        meta.put("defaultClassName", classes.optString(defaultClassId, "8а"));
        meta.put("weekdayCount", nika.optInt("WEEKDAYNUM", 5));
        meta.put("firstLessonNum", nika.optInt("FIRSTLESSONNUM", 1));
        meta.put("lessonsInDay", nika.optInt("LESSONSINDAY", 12));
        meta.put("dualWeek", nika.optBoolean("DUALWEEK", false));
        meta.put("strikeoutFreeLesson", nika.optBoolean("STRIKEOUT_FREE_LSN", true));
        meta.put("syncedAt", isoFmt.format(new Date()));

        JSONObject out = new JSONObject();
        out.put("schemaVersion", 1);
        out.put("meta", meta);
        out.put("bells", buildBellSchedule(nika.optJSONObject("LESSON_TIMES")));
        out.put("periods", nika.optJSONObject("PERIODS") != null ? nika.optJSONObject("PERIODS") : new JSONObject());
        out.put("classes", classes);
        out.put("subjects", subjects);
        out.put("subjectsRaw", subjectsRaw);
        out.put("teachers", trimMapValues(nika.optJSONObject("TEACHERS")));
        out.put("rooms", trimMapValues(nika.optJSONObject("ROOMS")));
        out.put("classGroups", trimMapValues(nika.optJSONObject("CLASSGROUPS")));
        out.put("classSchedule", nika.optJSONObject("CLASS_SCHEDULE") != null ? nika.optJSONObject("CLASS_SCHEDULE") : new JSONObject());
        out.put("classExchange", nika.optJSONObject("CLASS_EXCHANGE") != null ? nika.optJSONObject("CLASS_EXCHANGE") : new JSONObject());
        out.put("holidayTransfer", nika.optJSONObject("HOLIDAY_TRANSFER") != null ? nika.optJSONObject("HOLIDAY_TRANSFER") : new JSONObject());
        return out;
    }

    private static JSONObject extractClassSubset(JSONObject all, String classId) throws Exception {
        JSONObject out = new JSONObject(all.toString());
        JSONObject clsMap = new JSONObject();
        clsMap.put(classId, all.getJSONObject("classes").optString(classId, "8а"));
        out.put("classes", clsMap);

        JSONObject sched = new JSONObject();
        JSONObject allSched = all.optJSONObject("classSchedule");
        if (allSched != null) {
            Iterator<String> pKeys = allSched.keys();
            while (pKeys.hasNext()) {
                String pid = pKeys.next();
                JSONObject byCls = allSched.optJSONObject(pid);
                if (byCls != null && byCls.has(classId)) {
                    JSONObject single = new JSONObject();
                    single.put(classId, byCls.getJSONObject(classId));
                    sched.put(pid, single);
                }
            }
        }
        out.put("classSchedule", sched);

        JSONObject exch = new JSONObject();
        JSONObject allExch = all.optJSONObject("classExchange");
        if (allExch != null && allExch.has(classId)) {
            exch.put(classId, allExch.getJSONObject(classId));
        }
        out.put("classExchange", exch);
        return out;
    }

    private static JSONObject buildBellSchedule(JSONObject rawLessonTimes) throws Exception {
        JSONObject def = new JSONObject();
        List<Integer> keys = new ArrayList<>();
        if (rawLessonTimes != null) {
            Iterator<String> it = rawLessonTimes.keys();
            while (it.hasNext()) {
                try {
                    int n = Integer.parseInt(it.next());
                    if (n > 0) keys.add(n);
                } catch (NumberFormatException ignored) {}
            }
        }
        Collections.sort(keys);
        for (int k : keys) {
            JSONArray pair = rawLessonTimes.optJSONArray(String.valueOf(k));
            if (pair != null && pair.length() >= 2) {
                JSONArray norm = new JSONArray();
                norm.put(normalizeTime(pair.getString(0)));
                norm.put(normalizeTime(pair.getString(1)));
                def.put(String.valueOf(k), norm);
            }
        }

        JSONObject wed = new JSONObject();
        if (!keys.isEmpty() && def.has(String.valueOf(keys.get(0)))) {
            int firstStart = parseMinutes(def.getJSONArray(String.valueOf(keys.get(0))).getString(0));
            int firstWedEnd = firstStart + 20;
            JSONArray w1 = new JSONArray();
            w1.put(formatMinutes(firstStart));
            w1.put(formatMinutes(firstWedEnd));
            wed.put(String.valueOf(keys.get(0)), w1);

            int prevWedEnd = firstWedEnd;
            for (int i = 1; i < keys.size(); i++) {
                String ck = String.valueOf(keys.get(i));
                String pk = String.valueOf(keys.get(i - 1));
                int sDef = parseMinutes(def.getJSONArray(ck).getString(0));
                int eDef = parseMinutes(def.getJSONArray(ck).getString(1));
                int pEndDef = parseMinutes(def.getJSONArray(pk).getString(1));
                int brk = (i == 1) ? 5 : Math.max(0, sDef - pEndDef);
                int wStart = prevWedEnd + brk;
                int wEnd = wStart + (eDef - sDef);
                JSONArray pair = new JSONArray();
                pair.put(formatMinutes(wStart));
                pair.put(formatMinutes(wEnd));
                wed.put(ck, pair);
                prevWedEnd = wEnd;
            }
        }

        JSONObject byDay = new JSONObject();
        byDay.put("3", wed);
        JSONObject bells = new JSONObject();
        bells.put("default", def);
        bells.put("byDay", byDay);
        return bells;
    }

    private static String findClassId(JSONObject classes, String preferred) {
        Iterator<String> it = classes.keys();
        while (it.hasNext()) {
            String k = it.next();
            if (cleanText(classes.optString(k)).equalsIgnoreCase(preferred)) {
                return k;
            }
        }
        return "023";
    }

    private static JSONObject trimMapValues(JSONObject src) throws Exception {
        JSONObject out = new JSONObject();
        if (src == null) return out;
        Iterator<String> it = src.keys();
        while (it.hasNext()) {
            String k = it.next();
            out.put(k, cleanText(src.optString(k)));
        }
        return out;
    }

    public static String formatSubject(String raw) {
        String s = cleanText(raw);
        if (s.isEmpty()) return "";
        String mapped = SUBJECT_MAP.get(s);
        if (mapped != null) return mapped;
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    public static String cleanText(String s) {
        return s == null ? "" : s.replaceAll("\\s+", " ").trim();
    }

    public static int parseMinutes(String hhmm) {
        String[] p = cleanText(hhmm).split(":");
        if (p.length < 2) return 0;
        return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
    }

    public static String formatMinutes(int mins) {
        return String.format(Locale.US, "%02d:%02d", mins / 60, mins % 60);
    }

    public static String normalizeTime(String hhmm) {
        return formatMinutes(parseMinutes(hhmm));
    }

    private static String httpGet(String urlStr) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setConnectTimeout(8000);
        conn.setReadTimeout(10000);
        conn.setRequestProperty("User-Agent", "Schedule8A-Android/1.0");
        int code = conn.getResponseCode();
        if (code < 200 || code >= 300) {
            throw new IllegalStateException("HTTP " + code + " for " + urlStr);
        }
        try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) {
                if (sb.length() > 0) sb.append('\n');
                sb.append(line);
            }
            return sb.toString();
        } finally {
            conn.disconnect();
        }
    }

    public static String readAssetUtf8(AssetManager assets, String path) {
        try (InputStream is = assets.open(path)) {
            byte[] buf = new byte[is.available()];
            int total = 0;
            while (total < buf.length) {
                int r = is.read(buf, total, buf.length - total);
                if (r <= 0) break;
                total += r;
            }
            return new String(buf, 0, total, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }

    private static String readFileUtf8(File file) {
        try (FileInputStream fis = new FileInputStream(file)) {
            byte[] buf = new byte[(int) file.length()];
            int total = 0;
            while (total < buf.length) {
                int r = fis.read(buf, total, buf.length - total);
                if (r <= 0) break;
                total += r;
            }
            return new String(buf, 0, total, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }

    private static void writeFileUtf8(File file, String content) throws Exception {
        try (FileOutputStream fos = new FileOutputStream(file)) {
            fos.write(content.getBytes(StandardCharsets.UTF_8));
        }
    }
}
