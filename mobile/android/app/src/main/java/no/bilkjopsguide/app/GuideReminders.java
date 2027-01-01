package no.bilkjopsguide.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;

import org.json.JSONException;
import org.json.JSONObject;

public final class GuideReminders extends BroadcastReceiver {
    private static final String CHANNEL = "purchase-reminders";
    private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

    static SharedPreferences store(Context context) {
        return context.getSharedPreferences("reminders", Context.MODE_PRIVATE);
    }

    private static PendingIntent alarm(Context context, String key) {
        Intent intent = new Intent(context, GuideReminders.class)
                .setData(Uri.fromParts("bilguide-reminder", key, null));
        return PendingIntent.getBroadcast(context, 0, intent, FLAGS);
    }

    private static NotificationManager notifications(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(
                CHANNEL, "Prøvekjøring og tilbud", NotificationManager.IMPORTANCE_DEFAULT));
        return manager;
    }

    static boolean enabled(Context context) {
        NotificationManager manager = notifications(context);
        return manager.areNotificationsEnabled() &&
                manager.getNotificationChannel(CHANNEL).getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    static void schedule(Context context, JSONObject entry) throws JSONException {
        String key = entry.getString("key");
        long at = entry.getLong("at");
        if (!store(context).edit().putString(key, entry.toString()).commit()) {
            throw new IllegalStateException("Could not persist reminder");
        }
        alarmAt(context, key, at);
    }

    private static void alarmAt(Context context, String key, long at) {
        context.getSystemService(AlarmManager.class).setAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP, at, alarm(context, key));
    }

    static void cancel(Context context, String key) {
        store(context).edit().remove(key).apply();
        context.getSystemService(AlarmManager.class).cancel(alarm(context, key));
        notifications(context).cancel(key, 1);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        SharedPreferences saved = store(context);
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            saved.getAll().forEach((key, value) -> {
                try {
                    long at = new JSONObject((String) value).getLong("at");
                    alarmAt(context, key, Math.max(at, System.currentTimeMillis()));
                } catch (JSONException ignored) {
                    saved.edit().remove(key).apply();
                }
            });
            return;
        }
        if (intent.getData() == null) return;
        String key = intent.getData().getSchemeSpecificPart();
        String raw = saved.getString(key, "");
        if (raw.isEmpty()) return;
        try {
            JSONObject entry = new JSONObject(raw);
            long at = entry.getLong("at");
            if (at > System.currentTimeMillis()) {
                alarmAt(context, key, at);
                return;
            }
            saved.edit().remove(key).apply();
            if (!enabled(context)) return;
            Intent target = new Intent(context, MainActivity.class)
                    .setAction("no.bilkjopsguide.app.REMINDER")
                    .setData(Uri.fromParts("bilguide-reminder", key, null))
                    .putExtra("reminderRoute", entry.getString("route"))
                    .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent open = PendingIntent.getActivity(context, 0, target, FLAGS);
            Notification notification = new Notification.Builder(context, CHANNEL)
                    .setSmallIcon(R.drawable.guide_mark)
                    .setContentTitle(entry.getString("title"))
                    .setContentText("Åpne Bilkjøpsguiden")
                    .setContentIntent(open)
                    .setAutoCancel(true)
                    .build();
            notifications(context).notify(key, 1, notification);
        } catch (JSONException | SecurityException ignored) {
            saved.edit().remove(key).apply();
        }
    }
}
