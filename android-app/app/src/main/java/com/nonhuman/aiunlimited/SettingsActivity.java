package com.nonhuman.aiunlimited;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.text.method.LinkMovementMethod;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

public class SettingsActivity extends Activity {

    private EditText apiKey, model, backendUrl;
    private RadioGroup modeGroup;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        SharedPreferences prefs = getSharedPreferences("aiu", MODE_PRIVATE);

        ScrollView sv = new ScrollView(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(20), dp(20), dp(20), dp(20));
        root.setBackgroundColor(Color.rgb(5, 7, 13));
        sv.addView(root);

        TextView h = header("الإعدادات");
        root.addView(h);

        modeGroup = new RadioGroup(this);
        RadioButton gem = radio("Gemini مباشر (مجاني — الأنسب دلوقتي)");
        gem.setId(1);
        RadioButton srv = radio("سيرفر خاص (بعد ما نرفع المخ على الاستضافة)");
        srv.setId(2);
        modeGroup.addView(gem);
        modeGroup.addView(srv);
        modeGroup.check(prefs.getString("mode", "gemini").equals("backend") ? 2 : 1);
        root.addView(modeGroup);

        root.addView(label("مفتاح Gemini API (مجاني من Google AI Studio):"));
        apiKey = field(prefs.getString("apiKey", ""), "AIza…");
        root.addView(apiKey);

        TextView link = new TextView(this);
        link.setText("اضغط هنا عشان تجيب مفتاح مجاني من aistudio.google.com");
        link.setTextColor(Color.rgb(0, 229, 255));
        link.setTextSize(14);
        link.setPadding(0, dp(4), 0, dp(16));
        link.setOnClickListener(v -> startActivity(new Intent(Intent.ACTION_VIEW,
            Uri.parse("https://aistudio.google.com/apikey"))));
        root.addView(link);

        root.addView(label("اسم الموديل:"));
        model = field(prefs.getString("model", "gemini-3.8-flash"), "gemini-3.8-flash");
        root.addView(model);

        root.addView(label("رابط السيرفر الخاص (لو هتستخدمه):"));
        backendUrl = field(prefs.getString("backendUrl", ""), "https://your-server.onrender.com/chat");
        root.addView(backendUrl);

        TextView note = new TextView(this);
        note.setText("المساعد بيحفظ آخر 40 رسالة كسياق للمحادثة. المفتاح بيتخزن على موبايلك بس.");
        note.setTextColor(Color.rgb(120, 130, 150));
        note.setTextSize(13);
        note.setPadding(0, dp(12), 0, dp(12));
        root.addView(note);

        Button save = new Button(this);
        save.setText("احفظ");
        save.setTextColor(Color.rgb(3, 10, 14));
        save.setBackgroundColor(Color.rgb(0, 229, 255));
        save.setOnClickListener(v -> {
            prefs.edit()
                .putString("mode", modeGroup.getCheckedRadioButtonId() == 2 ? "backend" : "gemini")
                .putString("apiKey", apiKey.getText().toString().trim())
                .putString("model", model.getText().toString().trim().isEmpty() ? "gemini-3.8-flash" : model.getText().toString().trim())
                .putString("backendUrl", backendUrl.getText().toString().trim())
                .apply();
            Toast.makeText(this, "اتحفظت الإعدادات", Toast.LENGTH_SHORT).show();
            finish();
        });
        root.addView(save, new LinearLayout.LayoutParams(-1, dp(52)));

        setContentView(sv);
    }

    private TextView header(String t) {
        TextView tv = new TextView(this);
        tv.setText(t);
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(22);
        tv.setTypeface(null, android.graphics.Typeface.BOLD);
        tv.setPadding(0, 0, 0, dp(16));
        return tv;
    }

    private RadioButton radio(String t) {
        RadioButton rb = new RadioButton(this);
        rb.setText(t);
        rb.setTextColor(Color.WHITE);
        rb.setTextSize(15);
        rb.setPadding(0, dp(8), 0, dp(8));
        return rb;
    }

    private TextView label(String t) {
        TextView tv = new TextView(this);
        tv.setText(t);
        tv.setTextColor(Color.rgb(180, 190, 210));
        tv.setTextSize(14);
        tv.setPadding(0, dp(10), 0, dp(4));
        return tv;
    }

    private EditText field(String value, String hint) {
        EditText e = new EditText(this);
        e.setText(value);
        e.setHint(hint);
        e.setHintTextColor(Color.rgb(90, 100, 120));
        e.setTextColor(Color.WHITE);
        e.setSingleLine(true);
        e.setBackgroundColor(Color.rgb(18, 24, 38));
        e.setPadding(dp(12), 0, dp(12), 0);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(48));
        lp.setMargins(0, 0, 0, dp(8));
        e.setLayoutParams(lp);
        return e;
    }

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density + 0.5f);
    }
}
