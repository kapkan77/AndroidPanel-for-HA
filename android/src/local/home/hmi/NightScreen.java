package local.home.hmi;

import android.app.AlarmManager;
import android.app.KeyguardManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;

/** The Portworld firmware wakes on touch even with the display powered off.
 * Never request system sleep on a tablet without that hardware capability. */
public final class NightScreen extends BroadcastReceiver {
    static final String ENABLED="night_screen_off";
    private static final String WAKE="local.home.hmi.END_NIGHT";
    private static PendingIntent morning(Context context){
        Intent i=new Intent(context,NightScreen.class).setAction(WAKE);
        return PendingIntent.getBroadcast(context,0,i,PendingIntent.FLAG_IMMUTABLE);
    }

    static boolean supported(Context context){
        return Build.VERSION.SDK_INT==30 && "rk3566_r".equals(Build.MODEL)
            && Build.DISPLAY.startsWith("Portworld-P6601_")
            && !context.getSystemService(KeyguardManager.class).isDeviceSecure();
    }

    static boolean sleep(Context context,long deadline){
        long remaining=deadline-System.currentTimeMillis();
        if(remaining<2000 || remaining>26L*3600000 || !supported(context)
                || !context.getSystemService(PowerManager.class).isInteractive())return false;
        try {
            // Schedule recovery before requesting sleep. No running WebView, HA
            // connection, persistent CPU wake lock or ADB session is required.
            context.getSystemService(AlarmManager.class).setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,deadline,morning(context));
            context.sendBroadcast(new Intent("rk.android.gotosleep.action").setPackage("android"));
            return true;
        } catch(RuntimeException ignored){
            cancel(context);
            return false;
        }
    }

    static void cancel(Context context){
        context.getSystemService(AlarmManager.class).cancel(morning(context));
    }

    @Override public void onReceive(Context context,Intent intent) {
        if(!WAKE.equals(intent.getAction()))return;
        PowerManager power=context.getSystemService(PowerManager.class);
        if(power.isInteractive())return;
        // This receiver is private and only runs on the supported Android 11
        // firmware. The short lock hands the display back to the kiosk window.
        power.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK|PowerManager.ACQUIRE_CAUSES_WAKEUP,
            "HomePanel:Morning").acquire(4000);
    }
}
