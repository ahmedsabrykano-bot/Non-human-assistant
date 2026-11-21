package com.nonhuman.aiunlimited;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;

public final class LlmClient {

    public static class Msg {
        public final String role; // "user" or "model"
        public final String text;
        public Msg(String role, String text) { this.role = role; this.text = text; }
    }

    private static String post(String urlStr, String body, int timeoutMs) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(urlStr).openConnection();
        c.setRequestMethod("POST");
        c.setConnectTimeout(timeoutMs);
        c.setReadTimeout(timeoutMs);
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        OutputStream os = c.getOutputStream();
        os.write(bytes);
        os.close();
        int code = c.getResponseCode();
        InputStream is = (code >= 200 && code < 300) ? c.getInputStream() : c.getErrorStream();
        StringBuilder sb = new StringBuilder();
        BufferedReader r = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));
        String line;
        while ((line = r.readLine()) != null) sb.append(line);
        r.close();
        c.disconnect();
        if (code < 200 || code >= 300) {
            throw new Exception("HTTP " + code + ": " + (sb.length() > 300 ? sb.substring(0, 300) : sb.toString()));
        }
        return sb.toString();
    }

    /** Direct call to Google AI Studio Gemini API (free key from aistudio.google.com). */
    public static String chatGemini(String apiKey, String model, List<Msg> history) throws Exception {
        JSONObject root = new JSONObject();
        JSONObject sys = new JSONObject();
        sys.put("parts", new JSONArray().put(new JSONObject().put("text", Persona.SYSTEM)));
        root.put("system_instruction", sys);
        JSONArray contents = new JSONArray();
        for (Msg m : history) {
            contents.put(new JSONObject()
                .put("role", m.role)
                .put("parts", new JSONArray().put(new JSONObject().put("text", m.text))));
        }
        root.put("contents", contents);
        root.put("generationConfig", new JSONObject().put("temperature", 0.9));
        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
            + model + ":generateContent?key=" + apiKey;
        String resp = post(url, root.toString(), 60000);
        JSONObject j = new JSONObject(resp);
        JSONArray candidates = j.optJSONArray("candidates");
        if (candidates == null || candidates.length() == 0) {
            throw new Exception("مفيش رد من Gemini. الرد كان: " + (resp.length() > 200 ? resp.substring(0, 200) : resp));
        }
        JSONArray parts = candidates.getJSONObject(0).getJSONObject("content").getJSONArray("parts");
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < parts.length(); i++) out.append(parts.getJSONObject(i).optString("text"));
        return out.toString().trim();
    }

    /** Call a self-hosted backend: POST {url} with {message, history[]}, expects {reply}. */
    public static String chatBackend(String backendUrl, List<Msg> history) throws Exception {
        JSONObject root = new JSONObject();
        JSONArray hist = new JSONArray();
        for (Msg m : history) hist.put(new JSONObject().put("role", m.role).put("text", m.text));
        root.put("history", hist);
        root.put("persona", Persona.SYSTEM);
        String resp = post(backendUrl, root.toString(), 90000);
        JSONObject j = new JSONObject(resp);
        String reply = j.optString("reply", "");
        if (reply.isEmpty()) throw new Exception("السيرفر رجّع رد فاضي.");
        return reply.trim();
    }

    private LlmClient() {}
}
