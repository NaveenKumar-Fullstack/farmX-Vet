package com.farmxlabs.vet;

import android.animation.ValueAnimator;
import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.DecelerateInterpolator;

/**
 * The opening screen. Its first frame is Android's own splash (same colour, logo and glow); from there the Ember
 * light opens up behind the logo. It covers the web page until the page has something to show.
 */
@SuppressLint("ViewConstructor")
class SplashView extends View {

    private static final long LEAST = 1600; // time for the opening to play
    private static final long MOST = 9000; // never keep the vet out if the page does not answer
    private static final int GOLD = 0x00FF9A1F;
    private static final int EMBERS = 16;

    private final float dp = getResources().getDisplayMetrics().density;
    private final Bitmap ember = picture(R.drawable.splash_ember);
    private final Bitmap mark = picture(R.drawable.splash_mark);
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Paint glow = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint ring = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint shine = new Paint();
    private final RectF box = new RectF();
    private final DecelerateInterpolator ease = new DecelerateInterpolator(1.8f);
    private final boolean moves = ValueAnimator.areAnimatorsEnabled();

    private long start;
    private boolean ready;
    private long left;
    private Runnable gone;

    SplashView(Context context) {
        super(context);
        setBackgroundColor(context.getColor(R.color.splash_background));
        setClickable(true); // taps must not reach the page behind
        setContentDescription(context.getString(R.string.app_name));
        ring.setStyle(Paint.Style.STROKE);
        glow.setShader(new RadialGradient(0, 0, 1, new int[] { 0x99000000 | GOLD, 0x38000000 | GOLD, GOLD }, new float[] { 0, 0.55f, 1 }, Shader.TileMode.CLAMP));
        shine.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP));
    }

    private Bitmap picture(int id) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        return BitmapFactory.decodeResource(getResources(), id, o);
    }

    /** Android's splash is off the screen: start moving. */
    void play() {
        if (start != 0) return;
        start = SystemClock.uptimeMillis();
        postDelayed(this::ready, MOST);
        invalidate();
    }

    /** The page can be shown. */
    void ready() {
        if (ready) return;
        ready = true;
        play();
        postDelayed(this::leave, Math.max(0, start + (moves ? LEAST : 600) - SystemClock.uptimeMillis()));
    }

    /** The logo goes first, then the light, so the logo never lies over the page's own buttons. */
    private void leave() {
        left = SystemClock.uptimeMillis();
        invalidate();
        animate().alpha(0).setStartDelay(moves ? 200 : 0).setDuration(moves ? 380 : 0).withEndAction(this::remove).start();
    }

    private void remove() {
        if (getParent() instanceof ViewGroup) ((ViewGroup) getParent()).removeView(this);
        if (gone != null) gone.run();
        gone = null;
    }

    /** Runs the task once this screen has left. */
    void then(Runnable task) {
        gone = task;
    }

    private static float part(float t, float from, float length) {
        return Math.min(1, Math.max(0, (t - from) / length));
    }

    @Override
    protected void onDraw(Canvas c) {
        float w = getWidth(), h = getHeight(), x = w / 2, y = h / 2;
        float t = start == 0 ? 0 : moves ? SystemClock.uptimeMillis() - start : 1000;
        float open = ease.getInterpolation(part(t, 0, 900));

        float out = left == 0 || !moves ? 0 : part(SystemClock.uptimeMillis() - left, 0, 260);

        paint.setAlpha((int) (255 * ease.getInterpolation(part(t, 0, 650))));
        box.set(0, 0, w, h);
        c.drawBitmap(ember, null, box, paint);

        float breath = moves ? (float) Math.sin(Math.max(0, t - 900) / 1000) * 0.05f : 0;
        float r = (96 + 150 * open) * dp * (1 + breath);
        c.save();
        c.translate(x, y);
        c.scale(r, r);
        glow.setAlpha((int) (255 * (1 - out)));
        c.drawCircle(0, 0, 1, glow);
        c.restore();

        if (moves && t > 0) {
            for (int i = 0; i < 2; i++) {
                float p = part(t, 200 + i * 420, 1500);
                if (p <= 0 || p >= 1) continue;
                ring.setStrokeWidth((1 - p) * 2 * dp + 0.5f * dp);
                ring.setColor(((int) (70 * (1 - p)) << 24) | 0xFFFFFF);
                c.drawCircle(x, y, (90 + 190 * ease.getInterpolation(p)) * dp, ring);
            }
            embers(c, t, w, h);
        }

        float mw = Math.min(176 + 60 * open, w / dp * 0.7f) * dp * (1 + 0.12f * out), mh = mw * mark.getHeight() / mark.getWidth();
        box.set(x - mw / 2, y - mh / 2, x + mw / 2, y + mh / 2);
        paint.setAlpha((int) (255 * (1 - out)));
        float s = part(t, 750, 800);
        if (s > 0 && s < 1) {
            // a band of warm light crosses the letters
            int layer = c.saveLayer(box, null);
            c.drawBitmap(mark, null, box, paint);
            float at = box.left - mw * 0.3f + mw * 1.6f * s, band = mw * 0.2f;
            shine.setShader(new LinearGradient(at - band, box.top, at + band, box.top + band, new int[] { 0x00FFB648, 0xE6FFB648, 0x00FFB648 }, null, Shader.TileMode.CLAMP));
            c.drawRect(box, shine);
            c.restoreToCount(layer);
        } else {
            c.drawBitmap(mark, null, box, paint);
        }

        if (moves && start != 0) postInvalidateOnAnimation();
    }

    /** Small sparks that rise slowly; places come from the index, so every start looks the same. */
    private void embers(Canvas c, float t, float w, float h) {
        for (int i = 0; i < EMBERS; i++) {
            float seed = (i * 0.618f) % 1, size = 1.2f + (i * 7 % 5) * 0.45f;
            float life = ((t + 2600 * ((i * 0.37f) % 1)) / (3000 + 260 * (i % 5))) % 1;
            float px = w * (0.06f + 0.88f * seed) + (float) Math.sin(t / 900 + i) * 7 * dp;
            float a = (float) Math.sin(Math.PI * life) * part(t, 150, 700) * 0.6f;
            paint.setColor(0xFFFFD9A0);
            paint.setAlpha((int) (255 * a));
            c.drawCircle(px, h * (0.95f - 0.75f * life), size * dp, paint);
        }
        paint.setColor(0xFF000000);
    }
}
