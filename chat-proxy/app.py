"""Small public proxy for the deployed Northstar Agent Runtime agent.

The browser never sees a Google Cloud credential. This service authenticates
with its Cloud Run service account, calls the Agent Runtime :streamQuery API,
and returns a compact JSON result to the tutorial widget.
"""

from __future__ import annotations

import collections
import json
import os
import re
import threading
import time

import google.auth
import requests
from flask import Flask, jsonify, make_response, request
from google.auth.transport.requests import Request as AuthRequest

AGENT_RUNTIME_URL = os.environ["AGENT_RUNTIME_URL"].rstrip("/")
ALLOWED_ORIGINS = {
    origin.strip().rstrip("/")
    for origin in os.environ.get(
        "ALLOWED_ORIGINS",
        "https://ghostfusion.github.io,http://127.0.0.1:8000,http://localhost:8000",
    ).split(",")
    if origin.strip()
}
RATE_LIMIT_PER_MINUTE = int(os.environ.get("RATE_LIMIT_PER_MINUTE", "10"))
LIVE_CHAT_ENABLED = os.environ.get("LIVE_CHAT_ENABLED", "true").strip().lower() not in {"0", "false", "no", "off"}
USER_ID = "tutorial-web"
SCOPE = "https://www.googleapis.com/auth/cloud-platform"
SESSION_RE = re.compile(r"^[A-Za-z0-9_-]{8,80}$")
INTERRUPT_RE = re.compile(r"^[A-Za-z0-9_-]{8,80}$")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4096

_credentials = None
_credentials_lock = threading.Lock()
_rate_lock = threading.Lock()
_rate_hits: dict[str, collections.deque[float]] = collections.defaultdict(
    collections.deque
)


class AgentError(Exception):
    """An upstream or validation error safe to show to the widget."""

    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.message = message


def _access_token() -> str:
    global _credentials
    with _credentials_lock:
        if _credentials is None:
            _credentials, _ = google.auth.default(scopes=[SCOPE])
        if not _credentials.valid or _credentials.expired:
            _credentials.refresh(AuthRequest())
        return _credentials.token


def _headers() -> dict[str, str]:
    return {
        "Authorization": f"Bearer {_access_token()}",
        "Content-Type": "application/json",
    }


def _cors(response):
    origin = request.headers.get("Origin", "").rstrip("/")
    if origin in ALLOWED_ORIGINS:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Vary"] = "Origin"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        response.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    return response


def _client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "")
    return (forwarded.split(",")[0].strip() if forwarded else request.remote_addr) or "unknown"


def _allow_request() -> bool:
    now = time.monotonic()
    with _rate_lock:
        hits = _rate_hits[_client_ip()]
        while hits and now - hits[0] > 60:
            hits.popleft()
        if len(hits) >= RATE_LIMIT_PER_MINUTE:
            return False
        hits.append(now)
        return True


def _create_session() -> str:
    try:
        response = requests.post(
            f"{AGENT_RUNTIME_URL}:query",
            headers=_headers(),
            json={
                "class_method": "async_create_session",
                "input": {"user_id": USER_ID},
            },
            timeout=(10, 30),
        )
    except requests.RequestException as exc:
        app.logger.warning("create_session request failed: %s", type(exc).__name__)
        raise AgentError(502, "The live agent could not be reached.") from exc

    if not response.ok:
        app.logger.warning(
            "create_session upstream status=%s body=%s",
            response.status_code,
            response.text[:300],
        )
        raise AgentError(502, "The live agent could not create a session.")

    session_id = (response.json().get("output") or {}).get("id")
    if not session_id:
        raise AgentError(502, "The live agent returned no session ID.")
    return session_id


def _query_agent(session_id: str, message: dict) -> tuple[str, dict | None]:
    payload = {
        "class_method": "async_stream_query",
        "input": {
            "user_id": USER_ID,
            "session_id": session_id,
            "message": message,
        },
    }
    reply_parts: list[str] = []
    interrupt: dict | None = None
    error_message: str | None = None

    try:
        with requests.post(
            f"{AGENT_RUNTIME_URL}:streamQuery",
            headers=_headers(),
            json=payload,
            stream=True,
            timeout=(10, 110),
        ) as response:
            if not response.ok:
                body = response.text[:400]
                app.logger.warning(
                    "streamQuery upstream status=%s body=%s",
                    response.status_code,
                    body,
                )
                if response.status_code == 404 and "session" in body.lower():
                    raise AgentError(404, "Session expired. Reset the chat and try again.")
                raise AgentError(502, "The live agent rejected the request.")

            for raw_line in response.iter_lines(decode_unicode=True):
                if not raw_line:
                    continue
                line = raw_line.strip()
                if line.startswith("data:"):
                    line = line[5:].strip()
                if not line:
                    continue
                try:
                    event = json.loads(line)
                except json.JSONDecodeError:
                    continue

                if event.get("error_message") or event.get("errorMessage"):
                    error_message = event.get("error_message") or event.get("errorMessage")
                    continue

                content = event.get("content") or {}
                parts = content.get("parts") or []
                author = event.get("author") or ""
                for part in parts:
                    function_call = part.get("function_call") or part.get("functionCall")
                    if function_call and function_call.get("name") == "adk_request_input":
                        args = function_call.get("args") or {}
                        interrupt = {
                            "id": args.get("interruptId") or args.get("interrupt_id") or function_call.get("id"),
                            "message": args.get("message") or "The agent needs your approval.",
                        }
                    text = part.get("text")
                    if text and (author == "compose_reply" or author.endswith("/compose_reply")):
                        reply_parts.append(text)
    except requests.RequestException as exc:
        app.logger.warning("streamQuery request failed: %s", type(exc).__name__)
        raise AgentError(502, "The live agent timed out or could not be reached.") from exc

    if error_message:
        app.logger.warning("streamQuery agent error: %s", error_message[:300])
        raise AgentError(502, "The live agent returned an error.")
    if interrupt:
        return "", interrupt

    reply = "".join(reply_parts).strip()
    if not reply:
        raise AgentError(502, "The live agent returned no reply.")
    return reply, None


@app.after_request
def add_cors_headers(response):
    return _cors(response)


@app.route("/healthz", methods=["GET"])
def healthz():
    return jsonify({"ok": True, "agent": "northstar", "enabled": LIVE_CHAT_ENABLED})


@app.route("/api/chat", methods=["OPTIONS"])
def chat_preflight():
    return make_response("", 204)


@app.route("/api/chat", methods=["POST"])
def chat():
    if not LIVE_CHAT_ENABLED:
        raise AgentError(503, "The live demo is disabled.")
    if not _allow_request():
        raise AgentError(429, "Too many requests. Wait a minute and try again.")

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise AgentError(400, "Send a JSON body.")

    session_id = data.get("sessionId")
    if session_id is not None:
        session_id = str(session_id).strip()
        if not SESSION_RE.fullmatch(session_id):
            raise AgentError(400, "Invalid session ID.")

    resume = data.get("resume")
    if resume is not None:
        if not isinstance(resume, dict):
            raise AgentError(400, "Invalid approval response.")
        interrupt_id = str(resume.get("interruptId") or "").strip()
        value = str(resume.get("value") or "").strip().lower()
        if not INTERRUPT_RE.fullmatch(interrupt_id) or value not in {"yes", "no"}:
            raise AgentError(400, "Approval responses must be yes or no.")
        if not session_id:
            raise AgentError(400, "An approval response needs a session.")
        message = {
            "role": "user",
            "parts": [
                {
                    "function_response": {
                        "id": interrupt_id,
                        "name": "adk_request_input",
                        "response": {"result": value},
                    }
                }
            ],
        }
    else:
        text = str(data.get("message") or "").strip()
        if not text:
            raise AgentError(400, "Type a message first.")
        if len(text) > 600:
            raise AgentError(400, "Keep test messages under 600 characters.")
        message = {"role": "user", "parts": [{"text": text}]}

    if not session_id:
        session_id = _create_session()

    reply, interrupt = _query_agent(session_id, message)
    return jsonify(
        {
            "sessionId": session_id,
            "reply": reply,
            "interrupt": interrupt,
        }
    )


@app.errorhandler(AgentError)
def handle_agent_error(error: AgentError):
    response = jsonify({"error": error.message})
    response.status_code = error.status
    return _cors(response)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))
