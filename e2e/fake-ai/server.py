"""A fake OpenAI-compatible API for the e2e checks: answers chat, speech-to-text, review,
explanation and placement prompts with fixed, predictable replies, so the tests need no key.

GET  /log      every call it answered (what the backend sent)
POST /api/<project>/envelope/   Sentry error reports (DSN http://key@localhost:18999/1), logged
                as {"kind": "sentry", "body": ...} so tests can check what would be sent
POST /control  {"stt_text": str, "fail_stt", "fail_review", "fail_explain", "fail_placement": bool,
                "placement_level": "A1".."C2"}

Point the backend at it with OPENAI_BASE_URL=http://host.docker.internal:18999/v1 and any
OPENAI_API_KEY. Port: E2E_FAKE_AI_PORT (default 18999).
"""
import gzip
import json
import os
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

STATE = {"stt_text": "I goes to school every day", "fail_review": False, "fail_stt": False, "fail_explain": False, "fail_placement": False, "placement_level": "B1", "log": []}


class H(BaseHTTPRequestHandler):
    def _send(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if self.path == "/log":
            return self._send(200, STATE["log"])
        self._send(404, {})

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n)
        if "/envelope/" in self.path:  # a Sentry error report, from the backend or the browser
            if self.headers.get("Content-Encoding") == "gzip":  # the Python SDK compresses
                raw = gzip.decompress(raw)
            STATE["log"].append({"kind": "sentry", "body": raw.decode("utf-8", "replace")})
            self.send_response(200)
            self._cors()
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")
            return
        if self.path == "/control":
            STATE.update(json.loads(raw or b"{}"))
            return self._send(200, {k: v for k, v in STATE.items() if k != "log"})
        if self.path.endswith("/audio/transcriptions"):
            ctype = self.headers.get("Content-Type", "")
            STATE["log"].append({"kind": "stt", "bytes": len(raw), "ctype": ctype,
                                  "has_model": b'name="model"' in raw, "has_en": b"\r\n\r\nen\r\n" in raw,
                                  "filename": raw.split(b'filename="')[1].split(b'"')[0].decode() if b'filename="' in raw else None})
            if STATE["fail_stt"]:
                return self._send(500, {"error": "stt down"})
            return self._send(200, {"text": STATE["stt_text"]})
        if self.path.endswith("/chat/completions"):
            body = json.loads(raw)
            system = body["messages"][0]["content"]
            vi = "tiếng Việt" in system
            lvl = re.search(r"about ([A-C][12]) \(CEFR\)", system)
            level = lvl.group(1) if lvl else None
            if "speaking examiner" in system:
                user = body["messages"][1]["content"]
                STATE["log"].append({"kind": "placement", "input": user, "vi": vi})
                if STATE["fail_placement"]:
                    return self._send(500, {"error": "placement down"})
                content = {"level": STATE["placement_level"],
                           "scores": {"pronunciation": 82, "grammar": 70, "vocabulary": 75, "fluency": 68},
                           "summary": "Bạn nói khá tự tin." if vi else "You speak with good confidence.",
                           "strengths": ["Clear reading", "Good everyday words"],
                           "focus": ["Past tense endings", "Longer answers"]}
                return self._send(200, {"choices": [{"message": {"content": json.dumps(content)}}]})
            if "role-play" in system:
                hist = [m["content"].lower() for m in body["messages"][1:] if m["role"] == "user"]
                done = []
                text_all = " ".join(hist)
                if any(w in text_all for w in ("latte", "coffee", "tea")): done.append(1)
                if any(w in text_all for w in ("croissant", "eat", "cake")): done.append(2)
                if any(w in text_all for w in ("how much", "pay", "card")): done.append(3)
                last = hist[-1]
                STATE["log"].append({"kind": "roleplay", "last": last, "vi": vi, "level": level, "system": system[:200]})
                why = "Dùng 'a' trước danh từ." if vi else "Use 'a' before the noun."
                corrections = [{"said": "I want latte", "better": "I'd like a latte", "why": why}] if "i want latte" in last else []
                reply = "Here you go! Have a great day." if len(done) == 3 else "Sure thing! Anything else?"
                content = {"reply": reply, "goals_done": done, "score": 75 if corrections else 92,
                           "corrections": corrections, "pronunciation_tips": []}
                return self._send(200, {"choices": [{"message": {"content": json.dumps(content)}}]})
            if "Explain the English" in system:
                user = body["messages"][1]["content"]
                STATE["log"].append({"kind": "explain", "input": user})
                if STATE["fail_explain"]:
                    return self._send(500, {"error": "explain down"})
                first = user.splitlines()[0].replace("English: ", "")
                content = {"vi": f"Nghĩa là: '{first}'. Dùng khi nói chuyện hằng ngày."}
                return self._send(200, {"choices": [{"message": {"content": json.dumps(content)}}]})
            if "short review" in system:
                STATE["log"].append({"kind": "review", "transcript": body["messages"][1]["content"], "vi": vi})
                if STATE["fail_review"]:
                    return self._send(500, {"error": "review down"})
                content = {"overall": "Bạn trả lời rất rõ ràng." if vi else "You answered every question clearly.",
                           "strengths": ["Clear answers", "Good topic words"],
                           "phrases": [{"phrase": "I usually go to school by bus", "meaning": "how you travel most days"},
                                       {"phrase": "It takes about ten minutes", "meaning": "how long it lasts"}],
                           "next_step": "Practise 'I go' vs 'he goes'."}
            else:
                last = body["messages"][-1]["content"]
                STATE["log"].append({"kind": "chat", "last": last, "vi": vi, "level": level, "roles": [m["role"] + ":" + m["content"][:40] for m in body["messages"][1:]]})
                why = "Dùng 'go' với 'I'." if vi else "Use 'go' with I."
                corrections = [{"said": "I goes", "better": "I go", "why": why}] if "goes" in last else []
                tips = [{"word": "school", "tip": "Say /skuːl/, a long oo."}] if "school" in last else []
                content = {"reply": "Nice! How do you get there?", "score": 70 if corrections else 95,
                           "corrections": corrections, "pronunciation_tips": tips}
            return self._send(200, {"choices": [{"message": {"content": json.dumps(content)}}]})
        self._send(404, {})

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(os.environ.get("E2E_FAKE_AI_PORT", "18999"))
    print(f"Fake AI on http://localhost:{port}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", port), H).serve_forever()
