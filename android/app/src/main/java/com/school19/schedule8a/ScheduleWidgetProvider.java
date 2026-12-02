package com.school19.schedule8a;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;

public class ScheduleWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_WIDGET_REFRESH = "com.school19.schedule8a.ACTION_WIDGET_REFRESH";
    public static final String ACTION_WIDGET_TICK = "com.school19.schedule8a.ACTION_WIDGET_TICK";

    private static final String[] DAY_SHORT = {"Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"};
    private static final String[] DAY_NAMES = {"Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"};

    private static final int[] ROW_IDS = {
            R.id.row_0, R.id.row_1, R.id.row_2, R.id.row_3, R.id.row_4, R.id.row_5
    };
    private static final int[] ROW_TIME_IDS = {
            R.id.row_0_time, R.id.row_1_time, R.id.row_2_time, R.id.row_3_time, R.id.row_4_time, R.id.row_5_time
    };
    private static final int[] ROW_SUBJ_IDS = {
            R.id.row_0_subj, R.id.row_1_subj, R.id.row_2_subj, R.id.row_3_subj, R.id.row_4_subj, R.id.row_5_subj
    };
    private static final int[] ROW_ROOM_IDS = {
            R.id.row_0_room, R.id.row_1_room, R.id.row_2_room, R.id.row_3_room, R.id.row_4_room, R.id.row_5_room
    };

    private static class LessonRow {
        int num;
        String start;
        String end;
        int startMin;
        int endMin;
        String title;
        String room;
    }

    public static void refreshAllWidgets(Context context) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, ScheduleWidgetProvider.class));
        if (ids != null && ids.length > 0) {
            updateWidgets(context, mgr, ids, null);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds, null);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        updateWidgets(context, appWidgetManager, new int[]{appWidgetId}, null);
    }

    @Override
    public void onDisabled(Context context) {
        super.onDisabled(context);
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            am.cancel(buildTickPendingIntent(context));
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_WIDGET_TICK.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || Intent.ACTION_DATE_CHANGED.equals(action)) {
            refreshAllWidgets(context);
        } else if (ACTION_WIDGET_REFRESH.equals(action)) {
            if (!NikaSync.isOnline(context)) {
                AppWidgetManager mgr = AppWidgetManager.getInstance(context);
                int[] ids = mgr.getAppWidgetIds(new ComponentName(context, ScheduleWidgetProvider.class));
                if (ids != null && ids.length > 0) {
                    updateWidgets(context, mgr, ids, "Офлайн · кэш");
                }
                return;
            }
            PendingResult pr = goAsync();
            new Thread(() -> {
                String overrideStatus = null;
                try {
                    NikaSync.SyncResult res = NikaSync.syncFromNikaSoft(context, true);
                    overrideStatus = res.updated ? "Обновлено" : null;
                } catch (Exception e) {
                    overrideStatus = "Офлайн · кэш";
                } finally {
                    AppWidgetManager mgr = AppWidgetManager.getInstance(context);
                    int[] ids = mgr.getAppWidgetIds(new ComponentName(context, ScheduleWidgetProvider.class));
                    if (ids != null && ids.length > 0) {
                        updateWidgets(context, mgr, ids, overrideStatus);
                    }
                    pr.finish();
                }
            }).start();
        }
    }

    private static PendingIntent buildTickPendingIntent(Context context) {
        Intent tickIntent = new Intent(context, ScheduleWidgetProvider.class);
        tickIntent.setAction(ACTION_WIDGET_TICK);
        return PendingIntent.getBroadcast(
                context, 2, tickIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void scheduleNextTick(Context context, List<LessonRow> today, Calendar now) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        int nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        int nextChangeMin = -1;
        if (today != null) {
            for (LessonRow l : today) {
                if (l.startMin > nowMin) {
                    nextChangeMin = l.startMin;
                    break;
                }
                if (l.endMin > nowMin) {
                    nextChangeMin = l.endMin;
                    break;
                }
            }
        }

        Calendar trigger = (Calendar) now.clone();
        trigger.set(Calendar.SECOND, 2);
        trigger.set(Calendar.MILLISECOND, 0);

        if (nextChangeMin != -1) {
            trigger.set(Calendar.HOUR_OF_DAY, nextChangeMin / 60);
            trigger.set(Calendar.MINUTE, nextChangeMin % 60);
        } else {
            trigger.add(Calendar.DAY_OF_MONTH, 1);
            trigger.set(Calendar.HOUR_OF_DAY, 0);
            trigger.set(Calendar.MINUTE, 1);
        }

        long maxIntervalMs = (nextChangeMin != -1) ? 10 * 60 * 1000L : 6 * 60 * 60 * 1000L;
        long targetAt = Math.min(trigger.getTimeInMillis(), System.currentTimeMillis() + maxIntervalMs);

        PendingIntent pi = buildTickPendingIntent(context);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setAndAllowWhileIdle(AlarmManager.RTC, targetAt, pi);
        } else {
            am.set(AlarmManager.RTC, targetAt, pi);
        }
    }

    private static int resolveMaxRowsForWidget(AppWidgetManager mgr, int appWidgetId) {
        Bundle opts = mgr.getAppWidgetOptions(appWidgetId);
        int maxH = opts != null ? opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 140) : 140;
        if (maxH >= 220) return 6;
        if (maxH >= 150) return 5;
        if (maxH >= 110) return 4;
        return 3;
    }

    private static String getSubjectIcon(String subject) {
        String s = subject == null ? "" : subject.toLowerCase(Locale.ROOT);
        if (s.contains("алгебра")) return "∑";
        if (s.contains("геометр") || s.contains("матем") || s.contains("мат.") || s.contains("рмг") || s.contains("вероят")) return "📐";
        if (s.contains("информ")) return "💻";
        if (s.contains("англ")) return "🌐";
        if (s.contains("рус") || s.contains("практ. по р")) return "✍️";
        if (s.contains("литер")) return "📖";
        if (s.contains("физик")) return "⚛️";
        if (s.contains("хими")) return "🧪";
        if (s.contains("биолог")) return "🧬";
        if (s.contains("геогр")) return "🌍";
        if (s.contains("истор") || s.contains("обществ")) return "🏛️";
        if (s.contains("физк") || s.contains("спорт")) return "⚡";
        if (s.contains("музык")) return "🎧";
        if (s.contains("обзр")) return "🛡️";
        if (s.contains("труд")) return "🛠️";
        if (s.contains("класс") || s.contains("разговор")) return "💬";
        return "📘";
    }

    private static int getVibePillRes(String vibe) {
        if ("emerald".equals(vibe)) return R.drawable.widget_pill_emerald;
        if ("sunset".equals(vibe)) return R.drawable.widget_pill_sunset;
        if ("mono".equals(vibe)) return R.drawable.widget_pill_mono;
        return R.drawable.widget_pill_indigo;
    }

    private static int getVibeAccentColor(Context context, String vibe, boolean forceDark, boolean forceLight) {
        if ("emerald".equals(vibe)) return Color.parseColor(forceLight ? "#059669" : "#34D399");
        if ("sunset".equals(vibe)) return Color.parseColor(forceLight ? "#E11D48" : "#FB7185");
        if ("mono".equals(vibe)) return Color.parseColor(forceLight ? "#2563EB" : "#60A5FA");
        if (forceDark) return Color.parseColor("#818CF8");
        if (forceLight) return Color.parseColor("#6366F1");
        return context.getColor(R.color.widget_accent);
    }

    private static void updateWidgets(Context context, AppWidgetManager mgr, int[] ids, String statusOverride) {
        String raw = NikaSync.readBestScheduleJson(context, false);
        SharedPreferences sp = NikaSync.prefs(context);
        String classId = sp.getString(NikaSync.KEY_CLASS_ID, "023");
        int subgroup = sp.getInt(NikaSync.KEY_SUBGROUP, 0);
        String theme = sp.getString(NikaSync.KEY_THEME, "auto");
        String vibe = sp.getString(NikaSync.KEY_VIBE, "indigo");
        boolean online = NikaSync.isOnline(context);

        String className = "8А";
        String dayHeader = "";
        String status = online ? "" : "Офлайн";
        boolean isLiveNow = false;
        List<LessonRow> displayList = null;
        List<LessonRow> todayLessons = null;
        int highlightNum = -1;

        if (raw != null) {
            try {
                JSONObject data = new JSONObject(raw);
                JSONObject classes = data.optJSONObject("classes");
                className = (classes != null ? classes.optString(classId, "8а") : "8а").toUpperCase(Locale.ROOT);
                Calendar now = Calendar.getInstance();
                todayLessons = getDayLessons(data, classId, now, subgroup);
                int nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
                int wd = getWeekday1to7(now);
                int displayWd = wd;

                if (!todayLessons.isEmpty()) {
                    LessonRow first = todayLessons.get(0);
                    LessonRow last = todayLessons.get(todayLessons.size() - 1);
                    if (nowMin < first.startMin) {
                        status = "Через " + (first.startMin - nowMin) + " мин";
                        highlightNum = first.num;
                        displayList = todayLessons;
                    } else if (nowMin < last.endMin) {
                        displayList = todayLessons;
                        for (int i = 0; i < todayLessons.size(); i++) {
                            LessonRow l = todayLessons.get(i);
                            if (nowMin >= l.startMin && nowMin < l.endMin) {
                                status = l.num + " ур. · " + (l.endMin - nowMin) + " мин";
                                highlightNum = l.num;
                                isLiveNow = true;
                                break;
                            }
                            if (i + 1 < todayLessons.size() && nowMin >= l.endMin && nowMin < todayLessons.get(i + 1).startMin) {
                                LessonRow nx = todayLessons.get(i + 1);
                                status = "Пер. · " + (nx.startMin - nowMin) + " мин";
                                highlightNum = nx.num;
                                break;
                            }
                        }
                    }
                }

                if (displayList == null) {
                    Calendar probe = (Calendar) now.clone();
                    for (int offset = 1; offset <= 10; offset++) {
                        probe.add(Calendar.DAY_OF_MONTH, 1);
                        List<LessonRow> cand = getDayLessons(data, classId, probe, subgroup);
                        if (!cand.isEmpty()) {
                            displayList = cand;
                            displayWd = getWeekday1to7(probe);
                            status = (offset == 1 ? "Завтра · " : DAY_SHORT[displayWd - 1] + " · ") + cand.get(0).start;
                            break;
                        }
                    }
                }

                String grpSuffix = subgroup > 0 ? (" · " + subgroup + " гр.") : "";
                dayHeader = DAY_SHORT[displayWd - 1] + grpSuffix;
                if (statusOverride != null) {
                    status = statusOverride;
                } else if (!online) {
                    status = status.isEmpty() ? "Офлайн" : (status + " · офлайн");
                }
                scheduleNextTick(context, todayLessons, now);
            } catch (Exception ignored) {}
        }

        Intent openIntent = new Intent(context, MainActivity.class);
        PendingIntent openPi = PendingIntent.getActivity(
                context, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent refreshIntent = new Intent(context, ScheduleWidgetProvider.class);
        refreshIntent.setAction(ACTION_WIDGET_REFRESH);
        PendingIntent refreshPi = PendingIntent.getBroadcast(
                context, 1, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        boolean forceDark = "dark".equals(theme);
        boolean forceLight = "light".equals(theme);

        int bgRes = forceDark ? R.drawable.widget_bg_dark : (forceLight ? R.drawable.widget_bg_light : R.drawable.widget_bg);
        int cardRes = forceDark ? R.drawable.widget_row_card_dark : (forceLight ? R.drawable.widget_row_card_light : R.drawable.widget_row_card_bg);
        int roomPillRes = forceDark ? R.drawable.widget_room_pill_dark : (forceLight ? R.drawable.widget_room_pill_light : R.drawable.widget_room_pill);
        int pillRes = getVibePillRes(vibe);

        int accentCol = getVibeAccentColor(context, vibe, forceDark, forceLight);
        int liveCol = forceDark ? Color.parseColor("#34D399") : (forceLight ? Color.parseColor("#10B981") : context.getColor(R.color.widget_live));
        int mutedCol = forceDark ? Color.parseColor("#94A3B8") : (forceLight ? Color.parseColor("#64748B") : context.getColor(R.color.widget_muted));
        int textCol = forceDark ? Color.parseColor("#F8FAFC") : (forceLight ? Color.parseColor("#0F172A") : context.getColor(R.color.widget_text));

        int startIdx = 0;
        if (displayList != null && highlightNum != -1) {
            for (int i = 0; i < displayList.size(); i++) {
                if (displayList.get(i).num >= highlightNum) {
                    startIdx = i;
                    break;
                }
            }
        }

        for (int appWidgetId : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_schedule);
            views.setInt(R.id.widget_root, "setBackgroundResource", bgRes);
            views.setInt(R.id.widget_class_badge, "setBackgroundResource", pillRes);
            views.setTextViewText(R.id.widget_class_badge, className);
            views.setTextViewText(R.id.widget_title, dayHeader);
            views.setTextColor(R.id.widget_title, textCol);
            views.setTextViewText(R.id.widget_status, status);
            views.setTextColor(R.id.widget_status, isLiveNow ? liveCol : accentCol);
            views.setTextColor(R.id.widget_refresh, mutedCol);
            views.setOnClickPendingIntent(R.id.widget_root, openPi);
            views.setOnClickPendingIntent(R.id.widget_refresh, refreshPi);

            int maxRows = resolveMaxRowsForWidget(mgr, appWidgetId);
            if (displayList == null || displayList.isEmpty()) {
                views.setViewVisibility(R.id.widget_empty, View.VISIBLE);
                views.setTextColor(R.id.widget_empty, mutedCol);
                for (int rowId : ROW_IDS) {
                    views.setViewVisibility(rowId, View.GONE);
                }
            } else {
                views.setViewVisibility(R.id.widget_empty, View.GONE);
                int available = displayList.size() - startIdx;
                int visibleCount = Math.min(maxRows, Math.min(ROW_IDS.length, available));

                for (int r = 0; r < ROW_IDS.length; r++) {
                    if (r < visibleCount) {
                        LessonRow l = displayList.get(startIdx + r);
                        boolean activeRow = (l.num == highlightNum);
                        views.setViewVisibility(ROW_IDS[r], View.VISIBLE);
                        views.setInt(ROW_IDS[r], "setBackgroundResource", activeRow ? R.drawable.widget_row_active_bg : cardRes);
                        views.setTextViewText(ROW_TIME_IDS[r], l.start);
                        views.setTextColor(ROW_TIME_IDS[r], activeRow ? (isLiveNow ? liveCol : accentCol) : mutedCol);
                        views.setTextViewText(ROW_SUBJ_IDS[r], l.title);
                        views.setTextColor(ROW_SUBJ_IDS[r], textCol);
                        views.setTextViewTextSize(ROW_SUBJ_IDS[r], TypedValue.COMPLEX_UNIT_SP, maxRows <= 3 ? 12f : 12.5f);
                        if (l.room.isEmpty()) {
                            views.setViewVisibility(ROW_ROOM_IDS[r], View.GONE);
                        } else {
                            views.setViewVisibility(ROW_ROOM_IDS[r], View.VISIBLE);
                            views.setInt(ROW_ROOM_IDS[r], "setBackgroundResource", roomPillRes);
                            views.setTextColor(ROW_ROOM_IDS[r], textCol);
                            views.setTextViewText(ROW_ROOM_IDS[r], "к. " + l.room);
                        }
                    } else {
                        views.setViewVisibility(ROW_IDS[r], View.GONE);
                    }
                }
            }

            mgr.updateAppWidget(appWidgetId, views);
        }
    }

    private static List<LessonRow> getDayLessons(JSONObject data, String classId, Calendar cal, int subgroup) throws Exception {
        List<LessonRow> out = new ArrayList<>();
        SimpleDateFormat dmyFmt = new SimpleDateFormat("dd.MM.yyyy", Locale.US);
        String dateStr = dmyFmt.format(cal.getTime());
        int realWd = getWeekday1to7(cal);

        JSONObject holidays = data.optJSONObject("holidayTransfer");
        JSONObject holiday = holidays != null ? holidays.optJSONObject(dateStr) : null;
        if (holiday != null && "vacation".equals(holiday.optString("type"))) {
            return out;
        }

        String periodId = resolvePeriodId(data, cal);
        int effWd = realWd;
        int weekNum = resolveWeekNum(data, periodId, cal);
        if (holiday != null && "transfer".equals(holiday.optString("type"))) {
            effWd = holiday.optInt("daynum", effWd);
            if (holiday.has("weeknum")) weekNum = holiday.optInt("weeknum", weekNum);
            if (holiday.has("period")) periodId = holiday.optString("period", periodId);
        }

        JSONObject meta = data.optJSONObject("meta");
        int maxDays = meta != null ? meta.optInt("weekdayCount", 5) : 5;
        if (effWd > maxDays) return out;

        JSONObject classSched = data.optJSONObject("classSchedule");
        JSONObject periodObj = classSched != null ? classSched.optJSONObject(periodId) : null;
        JSONObject clsObj = periodObj != null ? periodObj.optJSONObject(classId) : null;

        JSONObject allExch = data.optJSONObject("classExchange");
        JSONObject clsExch = allExch != null ? allExch.optJSONObject(classId) : null;
        JSONObject exchDay = clsExch != null ? clsExch.optJSONObject(dateStr) : null;

        JSONObject bellsObj = data.optJSONObject("bells");
        JSONObject byDay = bellsObj != null ? bellsObj.optJSONObject("byDay") : null;
        JSONObject bells = (byDay != null && byDay.has(String.valueOf(realWd)))
                ? byDay.optJSONObject(String.valueOf(realWd))
                : (bellsObj != null ? bellsObj.optJSONObject("default") : null);

        JSONObject subjects = data.optJSONObject("subjects");
        JSONObject rooms = data.optJSONObject("rooms");
        JSONObject groups = data.optJSONObject("classGroups");

        for (int num = 1; num <= 12; num++) {
            String slotBase = effWd + String.format(Locale.US, "%02d", num);
            String slotDual = weekNum > 0 ? (weekNum + slotBase) : slotBase;
            JSONObject exchEntry = exchDay != null ? exchDay.optJSONObject(String.valueOf(num)) : null;
            JSONObject baseEntry = clsObj != null ? (clsObj.has(slotDual) ? clsObj.optJSONObject(slotDual) : clsObj.optJSONObject(slotBase)) : null;
            JSONObject entry = exchEntry != null ? exchEntry : baseEntry;
            if (entry == null) continue;

            JSONArray sArr = entry.optJSONArray("s");
            if (sArr == null || sArr.length() == 0) continue;
            if (exchEntry != null && "F".equals(sArr.optString(0))) continue;

            JSONArray rArr = entry.optJSONArray("r");
            JSONArray gArr = entry.optJSONArray("g");

            List<String> titles = new ArrayList<>();
            List<String> roomNames = new ArrayList<>();
            for (int i = 0; i < sArr.length(); i++) {
                String sid = sArr.optString(i);
                if (sid == null || sid.isEmpty()) continue;

                String gid = gArr != null ? gArr.optString(i, "") : "";
                String gName = (groups != null && !gid.isEmpty()) ? groups.optString(gid, "").toLowerCase(Locale.ROOT) : "";
                if (subgroup > 0 && gName.contains("груп")) {
                    if (!gName.startsWith(subgroup + " ")) continue;
                }
                if (weekNum > 0 && gName.contains("неч") && weekNum != 1) continue;
                if (weekNum > 0 && gName.contains("чет") && !gName.contains("неч") && weekNum != 2) continue;

                String sName = subjects != null ? subjects.optString(sid, sid) : sid;
                String rid = rArr != null ? rArr.optString(i, "") : "";
                String rName = (rooms != null && !rid.isEmpty()) ? rooms.optString(rid, "") : "";
                titles.add(getSubjectIcon(sName) + " " + sName);
                if (!rName.isEmpty()) roomNames.add(rName);
            }
            if (titles.isEmpty()) continue;

            JSONArray pair = bells != null ? bells.optJSONArray(String.valueOf(num)) : null;
            String start = pair != null ? pair.optString(0, "00:00") : "00:00";
            String end = pair != null ? pair.optString(1, "00:00") : "00:00";

            LessonRow row = new LessonRow();
            row.num = num;
            row.start = start;
            row.end = end;
            row.startMin = NikaSync.parseMinutes(start);
            row.endMin = NikaSync.parseMinutes(end);
            row.title = android.text.TextUtils.join(" / ", titles);
            row.room = android.text.TextUtils.join("/", roomNames);
            out.add(row);
        }
        return out;
    }

    private static String resolvePeriodId(JSONObject data, Calendar target) {
        JSONObject periods = data.optJSONObject("periods");
        if (periods == null) return "1";
        SimpleDateFormat fmt = new SimpleDateFormat("dd.MM.yyyy", Locale.US);
        String latestId = "1";
        long latestEnd = Long.MIN_VALUE;
        long targetMs = target.getTimeInMillis();

        Iterator<String> it = periods.keys();
        while (it.hasNext()) {
            String id = it.next();
            JSONObject p = periods.optJSONObject(id);
            if (p == null) continue;
            try {
                long b = fmt.parse(p.getString("b")).getTime();
                long e = fmt.parse(p.getString("e")).getTime() + 86399000L;
                if (targetMs >= b && targetMs <= e) return id;
                if (e > latestEnd) {
                    latestEnd = e;
                    latestId = id;
                }
            } catch (Exception ignored) {}
        }
        return latestId;
    }

    private static int resolveWeekNum(JSONObject data, String periodId, Calendar target) {
        JSONObject meta = data.optJSONObject("meta");
        if (meta == null || !meta.optBoolean("dualWeek", false)) return 0;
        JSONObject periods = data.optJSONObject("periods");
        JSONObject p = periods != null ? periods.optJSONObject(periodId) : null;
        if (p == null || !p.has("fw")) return 0;
        int fw = p.optInt("fw", 1);
        try {
            SimpleDateFormat fmt = new SimpleDateFormat("dd.MM.yyyy", Locale.US);
            Calendar b = Calendar.getInstance();
            b.setTime(fmt.parse(p.getString("b")));
            int bDow = getWeekday1to7(b);
            b.add(Calendar.DAY_OF_MONTH, -(bDow - 1));
            Calendar t = (Calendar) target.clone();
            int tDow = getWeekday1to7(t);
            t.add(Calendar.DAY_OF_MONTH, -(tDow - 1));
            long weeks = Math.round((t.getTimeInMillis() - b.getTimeInMillis()) / (7.0 * 86400000.0));
            return (Math.abs(weeks) % 2 == 0) ? fw : (fw == 1 ? 2 : 1);
        } catch (Exception e) {
            return fw;
        }
    }

    private static int getWeekday1to7(Calendar cal) {
        int dow = cal.get(Calendar.DAY_OF_WEEK);
        return dow == Calendar.SUNDAY ? 7 : (dow - 1);
    }
}
