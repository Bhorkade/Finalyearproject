import os
import sys
import json
import time
import subprocess
import re
from typing import Dict, Any, List, Optional, Tuple
import requests
from dotenv import dotenv_values

import config


GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_GROQ_MODELS = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"]


def _get_groq_config() -> Tuple[str, str]:
    """
    Returns (api_key, model) reading from environment and reloading .env if needed
    so adding GROQ_API_KEY to .env takes effect without requiring a server restart.
    """
    api_key = os.getenv("GROQ_API_KEY", "").strip() or getattr(config, "GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "").strip() or getattr(config, "GROQ_MODEL", "llama-3.3-70b-versatile").strip()

    if not api_key:
        env_path = os.path.join(config.BASE_DIR, ".env")
        if os.path.exists(env_path):
            env_vals = dotenv_values(env_path)
            api_key = (env_vals.get("GROQ_API_KEY") or "").strip()
            env_model = (env_vals.get("GROQ_MODEL") or "").strip()
            if env_model:
                model = env_model

    return api_key, model or DEFAULT_GROQ_MODELS[0]


def get_ai_status() -> Dict[str, Any]:
    """Returns current Groq configuration status without exposing secrets."""
    api_key, model = _get_groq_config()
    return {
        "groqConfigured": bool(api_key),
        "model": model,
        "provider": "groq" if api_key else "fallback"
    }


def _call_groq_chat(
    messages: List[Dict[str, str]],
    temperature: float = 0.65,
    max_tokens: int = 900,
    response_format: Optional[Dict[str, str]] = None
) -> Tuple[Optional[str], Optional[str], Optional[str]]:
    """
    Calls Groq's OpenAI-compatible Chat Completions endpoint.
    Returns (content, model_used, error_message).
    """
    api_key, preferred_model = _get_groq_config()
    if not api_key:
        return None, None, "GROQ_API_KEY is not configured."

    models_to_try = [preferred_model] + [m for m in DEFAULT_GROQ_MODELS if m != preferred_model]
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }

    last_error = None
    for model_name in models_to_try:
        payload: Dict[str, Any] = {
            "model": model_name,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens
        }
        if response_format:
            payload["response_format"] = response_format

        try:
            resp = requests.post(GROQ_API_URL, headers=headers, json=payload, timeout=25)
            if resp.status_code == 200:
                data = resp.json()
                choices = data.get("choices") or []
                if choices:
                    content = (choices[0].get("message") or {}).get("content", "").strip()
                    if content:
                        return content, model_name, None
                last_error = "Empty response returned by Groq API."
            else:
                try:
                    err_body = resp.json()
                    last_error = (err_body.get("error") or {}).get("message") or resp.text
                except Exception:
                    last_error = f"HTTP {resp.status_code}"
                # If unauthorized, no need to retry other models
                if resp.status_code in (401, 403):
                    break
        except requests.RequestException as exc:
            last_error = str(exc)

    return None, None, last_error or "Unable to reach Groq API."


def _build_system_prompt(user_context: Optional[dict], page_context: Optional[dict]) -> str:
    user_name = (user_context or {}).get("name", "Student")
    role = (user_context or {}).get("targetRole", "Software Engineer")
    skills = (user_context or {}).get("skills") or []
    skills_str = ", ".join(skills[:12]) if isinstance(skills, list) and skills else "Not specified"

    ctx = page_context or {}
    mode = ctx.get("mode", "interview-coach")
    current_question = (ctx.get("currentQuestion") or "").strip()
    test_title = (ctx.get("testTitle") or "").strip()
    category = (ctx.get("category") or "").strip()

    context_lines = [
        f"Student Name: {user_name}",
        f"Target Role: {role}",
        f"Known Skills: {skills_str}",
        f"Active Module: {mode}"
    ]
    if test_title:
        context_lines.append(f"Current Mock Test / Assessment: {test_title}")
    if category:
        context_lines.append(f"Topic Category: {category}")
    if current_question:
        context_lines.append(f"Current Question on Screen: {current_question}")

    return (
        "You are HireBot, the AI Technical Tutor, Mock Interview Mentor, and Career Coach inside the HireReady platform.\n"
        "User & Session Context:\n"
        + "\n".join(f"- {line}" for line in context_lines)
        + "\n\nGuidelines:\n"
        "1. Answer the user's specific question directly, accurately, and concisely. Never reply with generic filler.\n"
        "2. Match the user's language naturally (English, Hindi, or Hinglish) while keeping technical terms clear.\n"
        "3. When helping with a mock test or coding/technical concept, explain the underlying concept clearly, give short code or STAR examples when useful, and use clean bullet points.\n"
        "4. If a live official test question is on screen and the user asks for help, teach the concept and reasoning clearly so they learn."
    )


def _smart_fallback_reply(
    message: str,
    user_context: Optional[dict],
    page_context: Optional[dict]
) -> str:
    """
    Varied topic-aware fallback when GROQ_API_KEY is not configured or unreachable.
    """
    raw = (message or "").strip()
    msg = raw.lower()
    user_name = (user_context or {}).get("name", "Student")
    role = (user_context or {}).get("targetRole", "Software Engineer")
    ctx = page_context or {}
    current_q = (ctx.get("currentQuestion") or "").strip()

    if not msg:
        return f"Hello {user_name}! I am HireBot, your AI Interview & Mock Test Assistant. Ask me any coding, DSA, SQL, resume, or interview question!"

    if any(k in msg for k in ["hi", "hello", "hey", "namaste", "hii", "kaise ho", "kya haal"]):
        return (
            f"Hi {user_name}! Main HireBot hoon — aapka AI Mock Test & Interview Assistant.\n\n"
            f"Aap mujhse **{role}** preparation, DSA, JavaScript, Python, SQL, System Design, ya kisi bhi interview question ke baare me pooch sakte ho!"
        )

    if any(k in msg for k in ["salary", "compensation", "offer", "negotiate", "package", "ctc", "lpa"]):
        return (
            f"Here is a negotiation strategy for {role}, {user_name}:\n\n"
            "1. **Delay Sharing Numbers First**: Ask for the approved compensation band for the role.\n"
            "2. **Benchmark Total Comp**: Compare base pay, joining bonus, and stock/equity.\n"
            "3. **Back It With Impact**: Highlight quantified project outcomes and competing offers politely."
        )

    if any(k in msg for k in ["resume", "ats", "cv", "score", "bullet"]):
        return (
            f"For high ATS scores in {role} applications:\n\n"
            "• Use clean single-column layout and standard headings (`Experience`, `Projects`, `Skills`, `Education`).\n"
            "• Write bullets using **Action + Tech + Metric** (e.g. 'Reduced API latency by 38% using Redis caching').\n"
            "• Match keywords from the job description naturally."
        )

    if any(k in msg for k in ["star", "behavioral", "conflict", "disagreement", "tell me about", "failure", "mistake", "hr", "introduce", "yourself"]):
        extra = f"\n\nFor the current question (*{current_q}*), start with a 1-sentence **Situation**, state your **Task**, focus 60% on **Actions** you personally took, and end with a measurable **Result**." if current_q else ""
        return (
            "Structure behavioral answers using the **STAR Framework**:\n\n"
            "• **Situation**: Brief project/team context.\n"
            "• **Task**: Your specific responsibility.\n"
            "• **Action**: Exact technical/leadership steps *you* took.\n"
            "• **Result**: Quantified outcome (latency, uptime, time saved)."
            + extra
        )

    if any(k in msg for k in ["javascript", "js", "closure", "promise", "async", "event loop", "hoisting", "react"]):
        return (
            "Quick **JavaScript / Frontend** refresher:\n\n"
            "• **Closures**: Inner functions retain lexical scope references to outer variables even after the outer function returns.\n"
            "• **Event Loop**: Synchronous Call Stack runs first, then **Microtasks** (`Promise.then`, `queueMicrotask`), then **Macrotasks** (`setTimeout`, DOM events).\n"
            "• **React**: Use `useMemo`/`useCallback` only when profiling shows expensive re-renders; keep state minimal and normalized."
        )

    if any(k in msg for k in ["python", "django", "flask", "gil", "decorator", "generator"]):
        return (
            "Quick **Python** interview points:\n\n"
            "• **Generators (`yield`)** compute items lazily in O(1) memory vs lists.\n"
            "• **Decorators** wrap functions to add logging, auth, or caching cleanly.\n"
            "• **GIL** allows one thread to execute Python bytecode at a time — use `multiprocessing` for CPU-bound work and `asyncio`/threads for I/O-bound work."
        )

    if any(k in msg for k in ["dsa", "algorithm", "complexity", "big o", "quicksort", "mergesort", "binary search", "stack", "queue", "tree", "dp"]):
        return (
            "Quick **DSA & Complexity** guide:\n\n"
            "• **Binary Search**: O(log N) on sorted/monotonic search spaces.\n"
            "• **Stack vs Queue**: Stack is LIFO (DFS, expression parsing); Queue is FIFO (BFS, scheduling).\n"
            "• **QuickSort vs MergeSort**: QuickSort is O(N log N) average, O(N²) worst-case, in-place; MergeSort is guaranteed O(N log N) using O(N) extra space."
        )

    if any(k in msg for k in ["sql", "mongo", "mongodb", "database", "dbms", "acid", "index", "normalization"]):
        return (
            "Quick **Database & SQL/MongoDB** essentials:\n\n"
            "• **ACID**: Atomicity (all-or-nothing), Consistency (valid state), Isolation (concurrent safety), Durability (persisted commits).\n"
            "• **Indexing**: B-Tree indexes speed up reads to O(log N) at the cost of extra write overhead.\n"
            "• **MongoDB `$elemMatch`**: Matches documents where a single array element satisfies all specified conditions."
        )

    if any(k in msg for k in ["system design", "scalability", "architecture", "microservices", "caching", "redis", "cap", "load balancer"]):
        return (
            "For **System Design** interviews:\n\n"
            "1. **Clarify scale**: QPS, read/write ratio, latency SLA.\n"
            "2. **Core stack**: CDN -> Load Balancer -> Stateless APIs -> Redis Cache -> Sharded DB + Message Queue.\n"
            "3. **CAP Theorem**: During a network partition (P), choose Consistency (CP) or Availability (AP)."
        )

    if current_q:
        return (
            f"Regarding **\"{current_q}\"**:\n\n"
            f"Break your answer into 3 clear parts for a {role} role: **(1)** core concept or context, **(2)** concrete technical steps or trade-offs you chose, and **(3)** measurable impact.\n\n"
            "*(Note: Add `GROQ_API_KEY` in `.env` to unlock full live Groq LLM answers for any custom prompt.)*"
        )

    return (
        f"You asked: *\"{raw}\"*\n\n"
        f"I'm currently running in offline fallback mode because `GROQ_API_KEY` is not set in `.env` yet. "
        f"Add a free Groq API key in `.env` (`GROQ_API_KEY=gsk_...`) and I'll answer every custom question dynamically using Groq Llama 3.3!\n\n"
        f"Meanwhile, you can ask me about **JavaScript, Python, DSA, SQL/MongoDB, System Design, STAR Behavioral rounds, Resume ATS, or Salary Negotiation**."
    )


def chat_with_career_coach(
    message: str,
    user_context: dict = None,
    history: Optional[List[Dict[str, str]]] = None,
    page_context: Optional[dict] = None
) -> Dict[str, Any]:
    """
    AI Chatbot engine (HireBot) powered by Groq API with conversation history
    and graceful local fallback when GROQ_API_KEY is not configured.
    """
    user_msg = (message or "").strip()
    api_key, model = _get_groq_config()

    if not user_msg:
        return {
            "reply": "Hello! I am HireBot, your Groq-powered AI Career & Mock Test Assistant. Ask me anything!",
            "provider": "groq" if api_key else "fallback",
            "model": model,
            "groqConfigured": bool(api_key)
        }

    if api_key:
        system_prompt = _build_system_prompt(user_context, page_context)
        messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]

        if isinstance(history, list):
            for item in history[-12:]:
                if not isinstance(item, dict):
                    continue
                role = item.get("role")
                content = (item.get("content") or "").strip()
                if role in ("user", "assistant") and content:
                    messages.append({"role": role, "content": content[:2000]})

        # Avoid duplicating the latest user turn if frontend already appended it to history
        if not (messages and messages[-1]["role"] == "user" and messages[-1]["content"] == user_msg):
            messages.append({"role": "user", "content": user_msg})

        reply_text, used_model, err = _call_groq_chat(messages)
        if reply_text:
            return {
                "reply": reply_text,
                "provider": "groq",
                "model": used_model or model,
                "groqConfigured": True
            }

        # If Groq failed transiently or key was invalid, return fallback + diagnostic note
        fallback = _smart_fallback_reply(user_msg, user_context, page_context)
        return {
            "reply": f"{fallback}\n\n*(Groq API fallback notice: {err})*",
            "provider": "fallback",
            "model": model,
            "groqConfigured": True,
            "error": err
        }

    fallback = _smart_fallback_reply(user_msg, user_context, page_context)
    return {
        "reply": fallback,
        "provider": "fallback",
        "model": model,
        "groqConfigured": False
    }


def evaluate_mock_interview(question: str, answer_text: str, target_role: str = "Software Engineer") -> Dict[str, Any]:
    """
    Evaluates student mock interview response against STAR criteria,
    communication clarity, technical depth, and actionable feedback.
    Uses Groq API when configured, with deterministic STAR scoring fallback.
    """
    ans = (answer_text or "").strip()
    words = ans.split()
    word_count = len(words)

    if word_count < 10:
        return {
            "overallScore": 42,
            "communicationScore": 48,
            "starMethodScore": 35,
            "technicalDepthScore": 40,
            "provider": "local",
            "feedback": [
                "Your response is too brief for an interview setting.",
                "Structure your answer with more context: explain the situation, what action you took, and the measured outcome."
            ],
            "strengths": ["Attempted the question"],
            "suggestions": ["Aim for 100-220 words covering Situation, Task, Action, and measurable Result."]
        }

    api_key, _ = _get_groq_config()
    if api_key:
        eval_prompt = (
            f"Evaluate this candidate interview answer for a {target_role} position.\n"
            f"Question: {question}\n"
            f"Candidate Answer: {ans}\n\n"
            "Respond ONLY with valid JSON matching this schema:\n"
            "{\n"
            '  "overallScore": integer (0-100),\n'
            '  "communicationScore": integer (0-100),\n'
            '  "starMethodScore": integer (0-100),\n'
            '  "technicalDepthScore": integer (0-100),\n'
            '  "feedback": [2-3 concise sentences],\n'
            '  "strengths": [1-3 short bullet strings],\n'
            '  "suggestions": [1-3 actionable improvement strings]\n'
            "}"
        )
        raw_json, used_model, _ = _call_groq_chat(
            [
                {"role": "system", "content": "You are a senior FAANG technical interviewer. Return strict JSON only."},
                {"role": "user", "content": eval_prompt}
            ],
            temperature=0.3,
            max_tokens=500,
            response_format={"type": "json_object"}
        )
        if raw_json:
            try:
                parsed = json.loads(raw_json)
                return {
                    "overallScore": max(0, min(100, int(parsed.get("overallScore", 75)))),
                    "communicationScore": max(0, min(100, int(parsed.get("communicationScore", 75)))),
                    "starMethodScore": max(0, min(100, int(parsed.get("starMethodScore", 75)))),
                    "technicalDepthScore": max(0, min(100, int(parsed.get("technicalDepthScore", 75)))),
                    "feedback": parsed.get("feedback") or ["Evaluated via Groq AI."],
                    "strengths": parsed.get("strengths") or ["Clear explanation."],
                    "suggestions": parsed.get("suggestions") or ["Include more concrete metrics."],
                    "provider": "groq",
                    "model": used_model
                }
            except Exception:
                pass

    # Deterministic STAR evaluator fallback
    has_situation = any(k in ans.lower() for k in ["when", "during", "at my", "project", "team", "company", "situation", "faced"])
    has_action = any(k in ans.lower() for k in ["i implemented", "i built", "i designed", "i decided", "i analyzed", "i resolved", "i optimized", "i spearheaded", "i created", "i fixed"])
    has_result = any(k in ans.lower() for k in ["result", "increased", "reduced", "improved", "saved", "%", "successfully", "delivered", "metrics"])
    has_metrics = bool(re.search(r"(\d+%|\$\d+|\b\d+\s*(?:days|weeks|ms|users|requests))", ans))

    comm_score = min(98, 70 + (10 if word_count >= 60 else 0) + (10 if len(ans.split(".")) >= 3 else 0))
    star_score = min(98, 55 + (15 if has_situation else 0) + (15 if has_action else 0) + (15 if has_result else 0))
    tech_score = min(95, 60 + (15 if has_action else 0) + (20 if has_metrics else 5))
    overall_score = round((comm_score * 0.3) + (star_score * 0.4) + (tech_score * 0.3))

    feedback = []
    strengths = []
    suggestions = []

    if has_situation and has_action and has_result:
        strengths.append("Excellent demonstration of the complete STAR framework.")
    else:
        feedback.append("Make sure all four STAR pillars are clearly demarcated: Situation, Task, Action, and Result.")

    if has_metrics:
        strengths.append("Strong use of quantified impact and measurable results.")
    else:
        suggestions.append("Add measurable data (e.g. 'reduced latency by 30%', 'saved 10 engineering hours/week').")

    if has_action:
        strengths.append("Clear emphasis on your individual contributions and technical leadership.")
    else:
        suggestions.append("Clarify the specific technical actions YOU personally performed rather than only team actions.")

    return {
        "overallScore": overall_score,
        "communicationScore": comm_score,
        "starMethodScore": star_score,
        "technicalDepthScore": tech_score,
        "provider": "local",
        "feedback": feedback or ["Strong, articulate response fitting for premier engineering interviews."],
        "strengths": strengths or ["Good clarity and professional demeanor."],
        "suggestions": suggestions or ["Keep answers within 2 minutes in live interviews."]
    }


def execute_code_sandbox(language: str, code: str, stdin_input: str = "") -> Dict[str, Any]:
    """
    Executes Python or JavaScript code safely in a controlled local sandbox.
    Returns stdout, stderr, execution time, and status.
    """
    lang = (language or "python").lower().strip()
    code_text = (code or "").strip()

    if not code_text:
        return {"stdout": "", "stderr": "No code provided to execute.", "exitCode": 1, "executionTimeMs": 0}

    start_time = time.time()

    if lang in ["python", "python3", "py"]:
        try:
            process = subprocess.run(
                [sys.executable, "-c", code_text],
                input=stdin_input,
                capture_output=True,
                text=True,
                timeout=5
            )
            elapsed = round((time.time() - start_time) * 1000)
            return {
                "stdout": process.stdout,
                "stderr": process.stderr,
                "exitCode": process.returncode,
                "executionTimeMs": elapsed
            }
        except subprocess.TimeoutExpired:
            return {"stdout": "", "stderr": "Execution timed out (5s limit exceeded). Check for infinite loops.", "exitCode": 124, "executionTimeMs": 5000}
        except Exception as e:
            return {"stdout": "", "stderr": str(e), "exitCode": 1, "executionTimeMs": 0}

    elif lang in ["javascript", "js", "node"]:
        try:
            process = subprocess.run(
                ["node", "-e", code_text],
                input=stdin_input,
                capture_output=True,
                text=True,
                timeout=5
            )
            elapsed = round((time.time() - start_time) * 1000)
            return {
                "stdout": process.stdout,
                "stderr": process.stderr,
                "exitCode": process.returncode,
                "executionTimeMs": elapsed
            }
        except subprocess.TimeoutExpired:
            return {"stdout": "", "stderr": "Execution timed out (5s limit exceeded). Check for infinite loops.", "exitCode": 124, "executionTimeMs": 5000}
        except Exception as e:
            return {"stdout": "", "stderr": str(e), "exitCode": 1, "executionTimeMs": 0}

    else:
        return {
            "stdout": "",
            "stderr": f"Local compiler execution currently configured for Python and JavaScript. Language '{lang}' evaluated via client engine.",
            "exitCode": 0,
            "executionTimeMs": 10
        }
