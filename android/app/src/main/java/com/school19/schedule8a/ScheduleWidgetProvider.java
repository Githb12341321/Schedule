package com.school19.schedule8a;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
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

    private static final String[] DAY_SHORT = {"Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"};
    private static final String[] DAY_NAMES = {"Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"};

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
            updateWidgets(context, mgr, ids);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_WIDGET_REFRESH.equals(intent.getAction())) {
            PendingResult pr = goAsync();
            new Thread(() -> {
                try {
                    NikaSync.syncFromNikaSoft(context, true);
                } catch (Exception ignored) {
                } finally {
                    refreshAllWidgets(context);
                    pr.finish();
                }
            }).start();
        }
    }

    private static void updateWidgets(Context context, AppWidgetManager mgr, int[] ids) {
        String raw = NikaSync.readBestScheduleJson(context, false);
        SharedPreferences sp = NikaSync.prefs(context);
        String classId = sp.getString(NikaSync.KEY_CLASS_ID, "023");
        int subgroup = sp.getInt(NikaSync.KEY_SUBGROUP, 0);

        String title = "8А";
        String status = "";
        String body = "Откройте приложение для загрузки";

        if (raw != null) {
            try {
                JSONObject data = new JSONObject(raw);
                JSONObject classes = data.optJSONObject("classes");
                String className = (classes != null ? classes.optString(classId, "8а") : "8а").toUpperCase(Locale.ROOT);
                Calendar now = Calendar.getInstance();
                List<LessonRow> today = getDayLessons(data, classId, now, subgroup);
                int nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
                int wd = getWeekday1to7(now);

                List<LessonRow> displayList = today;
                int displayWd = wd;
                int highlightNum = -1;

                if (!today.isEmpty()) {
                    LessonRow first = today.get(0);
                    LessonRow last = today.get(today.size() - 1);
                    if (nowMin < first.startMin) {
                        status = "Через " + (first.startMin - nowMin) + " мин";
                        highlightNum = first.num;
                    } else if (nowMin < last.endMin) {
                        for (int i = 0; i < today.size(); i++) {
                            LessonRow l = today.get(i);
                            if (nowMin >= l.startMin && nowMin < l.endMin) {
                                status = l.num + " ур. · " + (l.endMin - nowMin) + " мин";
                                highlightNum = l.num;
                                break;
                            }
                            if (i + 1 < today.size() && nowMin >= l.endMin && nowMin < today.get(i + 1).startMin) {
                                LessonRow nx = today.get(i + 1);
                                status = "Пер. · " + (nx.startMin - nowMin) + " мин";
                                highlightNum = nx.num;
                                break;
                            }
                        }
                    } else {
                        displayList = null;
                    }
                } else {
                    displayList = null;
                }

                if (displayList == null) {
                    Calendar probe = (Calendar) now.clone();
                    for (int offset = 1; offset <= 10; offset++) {
                        probe.add(Calendar.DAY_OF_MONTH, 1);
                        List<LessonRow> cand = getDayLessons(data, classId, probe, subgroup);
                        if (!cand.isEmpty()) {
                            displayList = cand;
                            displayWd = getWeekday1to7(probe);
                            status = (offset == 1 ? "Завтра · " : DAY_NAMES[displayWd - 1] + " · ") + cand.get(0).start;
                            break;
                        }
                    }
                }

                title = className + " · " + DAY_SHORT[displayWd - 1];
                if (displayList == null || displayList.isEmpty()) {
                    body = "Уроков нет";
                } else {
                    int startIdx = 0;
                    if (highlightNum != -1) {
                        for (int i = 0; i < displayList.size(); i++) {
                            if (displayList.get(i).num >= highlightNum) {
                                startIdx = i;
                                break;
                            }
                        }
                    }
                    StringBuilder sb = new StringBuilder();
                    int limit = Math.min(displayList.size(), startIdx + 5);
                    for (int i = startIdx; i < limit; i++) {
                        LessonRow l = displayList.get(i);
                        if (sb.length() > 0) sb.append('\n');
                        String prefix = (l.num == highlightNum) ? "▶ " : "";
                        sb.append(prefix)
                          .append(l.start)
                          .append("  ")
                          .append(l.title);
                        if (!l.room.isEmpty()) {
                            sb.append(" · к.").append(l.room);
                        }
                    }
                    body = sb.toString();
                }
            } catch (Exception ignored) {}
        }

        Intent openIntent = new Intent(context, MainActivity.class);
        PendingIntent openPi = PendingIntent.getActivity(
                context, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent refreshIntent = new Intent(context, ScheduleWidgetProvider.class);
        refreshIntent.setAction(ACTION_WIDGET_REFRESH);
        PendingIntent refreshPi = PendingIntent.getBroadcast(
                context, 1, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        for (int appWidgetId : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_schedule);
            views.setTextViewText(R.id.widget_title, title);
            views.setTextViewText(R.id.widget_status, status);
            views.setTextViewText(R.id.widget_body, body);
            views.setOnClickPendingIntent(R.id.widget_root, openPi);
            views.setOnClickPendingIntent(R.id.widget_refresh, refreshPi);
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
                titles.add(sName);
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
