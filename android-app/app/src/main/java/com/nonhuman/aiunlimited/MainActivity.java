package com.nonhuman.aiunlimited;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.method.LinkMovementMethod;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {

    private LinearLayout messages;
    private ScrollView scroll;
    private EditText input;
    private Button sendBtn;
    private TextView status;
    private SharedPreferences prefs;
    private final List<LlmClient.Msg> history = new ArrayList<>();

    private static final int BG = Color.rgb(5, 7, 13);
    private static final int USER_BG = Color.rgb(0, 90, 110);
    private static final int BOT_BG = Color.rgb(18, 24, 38);
    private static final int ACCENT = Color.rgb(0, 229, 255);

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("aiu", MODE_PRIVATE);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BG);

        // Header
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(16), dp(14), dp(8), dp(14));
        header.setBackgroundColor(Color.rgb(8, 11, 20));
        LinearLayout titles = new LinearLayout(this);
        titles.setOrientation(LinearLayout.VERTICAL);
        TextView title = new TextView(this);
        title.setText("AI Unlimited");
        title.setTextColor(Color.WHITE);
        title.setTextSize(18);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        TextView sub = new TextView(this);
        sub.setText("Non Human — مساعدك الشخصي");
        sub.setTextColor(ACCENT);
        sub.setTextSize(12);
        titles.addView(title);
        titles.addView(sub);
        header.addView(titles, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        Button gear = new Button(this);
        gear.setText("⚙");
        gear.setTextColor(ACCENT);
        gear.setBackgroundColor(Color.TRANSPARENT);
        gear.setOnClickListener(v -> startActivity(new Intent(this, SettingsActivity.class)));
        header.addView(gear, new LinearLayout.LayoutParams(dp(48), dp(48)));
        root.addView(header, new LinearLayout.LayoutParams(-1, -2));

        status = new TextView(this);
        status.setTextColor(Color.rgb(120, 130, 150));
        status.setTextSize(12);
        status.setGravity(Gravity.CENTER);
        status.setPadding(0, dp(4), 0, dp(4));
        root.addView(status, new LinearLayout.LayoutParams(-1, -2));

        scroll = new ScrollView(this);
        messages = new LinearLayout(this);
        messages.setOrientation(LinearLayout.VERTICAL);
        messages.setPadding(dp(12), dp(8), dp(12), dp(8));
        scroll.addView(messages);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setPadding(dp(10), dp(8), dp(10), dp(10));
        bar.setBackgroundColor(Color.rgb(8, 11, 20));
        input = new EditText(this);
        input.setHint("اكتب رسالتك…");
        input.setHintTextColor(Color.rgb(100, 110, 130));
        input.setTextColor(Color.WHITE);
        input.setBackgroundColor(Color.rgb(18, 24, 38));
        input.setPadding(dp(14), 0, dp(14), 0);
        sendBtn = new Button(this);
        sendBtn.setText("ابعت");
        sendBtn.setTextColor(Color.rgb(3, 10, 14));
        sendBtn.setBackgroundColor(ACCENT);
        sendBtn.setOnClickListener(v -> onSend());
        bar.addView(input, new LinearLayout.LayoutParams(0, dp(48), 1));
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(dp(80), dp(48));
        sp.setMargins(dp(8), 0, 0, 0);
        bar.addView(sendBtn, sp);
        root.addView(bar, new LinearLayout.LayoutParams(-1, -2));

        setContentView(root);
        loadHistory();
        if (history.isEmpty()) {
            addBubble("أهلاً يا أحمد! أنا Non Human، مساعدك الشخصي. اسألني أي حاجة.", false);
        } else {
            for (LlmClient.Msg m : history) addBubble(m.text, m.role.equals("user"));
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        updateStatus();
    }

    private void updateStatus() {
        String mode = prefs.getString("mode", "gemini");
        if (mode.equals("gemini")) {
            String key = prefs.getString("apiKey", "");
            status.setText(key.isEmpty()
                ? "محتاج مفتاح Gemini المجاني — افتح الإعدادات ⚙"
                : "Gemini مباشر · " + prefs.getString("model", "gemini-3.8-flash"));
        } else {
            status.setText("سيرفر خاص · " + prefs.getString("backendUrl", "—"));
        }
    }

    private void onSend() {
        String text = input.getText().toString().trim();
        if (text.isEmpty()) return;
        String mode = prefs.getString("mode", "gemini");
        if (mode.equals("gemini") && prefs.getString("apiKey", "").isEmpty()) {
            Toast.makeText(this, "حط مفتاح Gemini في الإعدادات الأول", Toast.LENGTH_LONG).show();
            startActivity(new Intent(this, SettingsActivity.class));
            return;
        }
        if (mode.equals("backend") && prefs.getString("backendUrl", "").isEmpty()) {
            Toast.makeText(this, "حط رابط السيرفر في الإعدادات الأول", Toast.LENGTH_LONG).show();
            startActivity(new Intent(this, SettingsActivity.class));
            return;
        }
        input.setText("");
        addBubble(text, true);
        history.add(new LlmClient.Msg("user", text));
        trimHistory();
        sendBtn.setEnabled(false);
        sendBtn.setText("…");
        final List<LlmClient.Msg> snapshot = new ArrayList<>(history);
        new Thread(() -> {
            String reply;
            try {
                if (mode.equals("gemini")) {
                    reply = LlmClient.chatGemini(prefs.getString("apiKey", ""),
                        prefs.getString("model", "gemini-3.8-flash"), snapshot);
                } else {
                    reply = LlmClient.chatBackend(prefs.getString("backendUrl", ""), snapshot);
                }
            } catch (Exception e) {
                reply = "حصلت مشكلة: " + e.getMessage();
            }
            final String r = reply;
            runOnUiThread(() -> {
                addBubble(r, false);
                history.add(new LlmClient.Msg("model", r));
                trimHistory();
                saveHistory();
                sendBtn.setEnabled(true);
                sendBtn.setText("ابعت");
            });
        }).start();
        saveHistory();
    }

    private void trimHistory() {
        while (history.size() > 40) history.remove(0);
    }

    private void addBubble(String text, boolean isUser) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(16);
        tv.setPadding(dp(14), dp(10), dp(14), dp(10));
        tv.setTextIsSelectable(true);
        GradientDrawable g = new GradientDrawable();
        g.setColor(isUser ? USER_BG : BOT_BG);
        g.setCornerRadius(dp(18));
        tv.setBackground(g);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.gravity = isUser ? Gravity.END : Gravity.START;
        lp.setMargins(isUser ? dp(48) : 0, dp(6), isUser ? 0 : dp(48), dp(6));
        messages.addView(tv, lp);
        scroll.post(() -> scroll.fullScroll(View.FOCUS_DOWN));
    }

    private File histFile() { return new File(getFilesDir(), "history.json"); }

    private void saveHistory() {
        try {
            JSONArray arr = new JSONArray();
            for (LlmClient.Msg m : history) {
                arr.put(new JSONObject().put("role", m.role).put("text", m.text));
            }
            FileOutputStream fos = new FileOutputStream(histFile());
            fos.write(arr.toString().getBytes(StandardCharsets.UTF_8));
            fos.close();
        } catch (Exception ignored) {}
    }

    private void loadHistory() {
        try {
            File f = histFile();
            if (!f.exists()) return;
            FileInputStream fis = new FileInputStream(f);
            byte[] buf = new byte[(int) f.length()];
            int n = fis.read(buf);
            fis.close();
            if (n <= 0) return;
            JSONArray arr = new JSONArray(new String(buf, 0, n, StandardCharsets.UTF_8));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                history.add(new LlmClient.Msg(o.getString("role"), o.getString("text")));
            }
        } catch (Exception ignored) {}
    }

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density + 0.5f);
    }
}
