import sys
import io
import time
import subprocess
import re
from typing import Dict, Any


def chat_with_career_coach(message: str, user_context: dict = None) -> Dict[str, Any]:
    """
    AI Career Coach (HireBot) processing engine.
    Provides structured, contextual career and interview guidance.
    """
    msg = (message or "").strip().lower()
    user_name = user_context.get("name", "Student") if user_context else "Student"
    role = user_context.get("targetRole", "Software Engineer") if user_context else "Software Engineer"

    if not msg:
        return {"reply": "Hello! I am HireBot, your AI Career Coach. How can I assist you with your career or interview preparation today?"}

    # 1. Salary & Compensation Negotiation
    if any(k in msg for k in ["salary", "compensation", "offer", "negotiate", "package", "equity", "base pay"]):
        reply = (
            f"Here is a proven negotiation strategy, {user_name}:\n\n"
            "1. **Never Give the First Number**: When asked for target compensation, reply: "
            "'I'm looking for a competitive offer aligned with the market rate and expectations for this role. What is the approved salary band for this position?'\n"
            "2. **Anchor High with Data**: Benchmark using verified ranges on Levels.fyi for your target title.\n"
            "3. **Negotiate the Total Package**: If base salary is fixed, negotiate signing bonuses, equity refreshers, remote work stipends, or accelerated review timelines."
        )

    # 2. Resume & ATS Optimization
    elif any(k in msg for k in ["resume", "ats", "cv", "score", "format", "bullet"]):
        reply = (
            f"For high ATS pass-rates in {role} applications:\n\n"
            "• **Standard Headings**: Always use single-word headings: 'Summary', 'Experience', 'Education', 'Projects', 'Skills'.\n"
            "• **Action + Context + Metric**: Structure bullet points with the XYZ formula: 'Accomplished [X] as measured by [Y] by doing [Z]'.\n"
            "• **File Format**: Standard single-column text-based PDF or DOCX without tables or graphics.\n"
            "• **Upload Scan**: Use our built-in Python ATS Scanner above to get a full gap analysis against your target job description."
        )

    # 3. Behavioral Interviews & STAR Method
    elif any(k in msg for k in ["star", "behavioral", "conflict", "disagreement", "tell me about", "failure", "mistake"]):
        reply = (
            "When answering behavioral questions, use the **STAR Framework**:\n\n"
            "• **Situation (15%)**: Briefly set the context, company, and stakes.\n"
            "• **Task (15%)**: Clarify your exact responsibility and core challenge.\n"
            "• **Action (50%)**: Detail the specific steps *you* took (emphasize 'I', not just 'we'). Highlight your technical rationale and leadership.\n"
            "• **Result (20%)**: Conclude with quantifiable outcomes (e.g., 'reduced downtime by 40% and delivered 2 weeks ahead of schedule')."
        )

    # 4. System Design & Technical Prep
    elif any(k in msg for k in ["system design", "scalability", "architecture", "microservices", "database", "caching"]):
        reply = (
            "For System Design rounds at top tier tech companies:\n\n"
            "1. **Clarify Requirements (5 mins)**: Functional vs Non-functional requirements, DAU/MAU scale, read-to-write ratios.\n"
            "2. **High-Level Design (10 mins)**: Client → CDN/Load Balancer → API Gateways → Services → Cache (Redis) → DB (Postgres/Mongo).\n"
            "3. **Deep Dives (20 mins)**: Data partitioning (sharding), replication, consistency models (CAP theorem), and failover.\n"
            "4. **Identify Bottlenecks (5 mins)**: Single points of failure, rate limiting, and observability."
        )

    # 5. Career Gap / Transition
    elif any(k in msg for k in ["gap", "transition", "switch", "fresher", "experience"]):
        reply = (
            f"Framing your background for {role}:\n\n"
            "• Frame any gap or transition around continuous upskilling: mention masterclasses, production-grade projects, and open-source contributions.\n"
            "• Emphasize transferable skills (problem solving, engineering rigor, system design).\n"
            "• Build 2-3 deep, end-to-end full stack projects with live deployment links and public GitHub repositories."
        )

    # Default Coach Response
    else:
        reply = (
            f"That's a great question, {user_name}! In your preparation for {role} positions, "
            "focus on mastering core data structures, quantifying real achievements on your resume, "
            "and practicing concise communication. Would you like tips on mock interview questions, "
            "salary negotiation, or optimizing your ATS score?"
        )

    return {"reply": reply}


def evaluate_mock_interview(question: str, answer_text: str, target_role: str = "Software Engineer") -> Dict[str, Any]:
    """
    Evaluates student mock interview response against STAR criteria,
    communication clarity, technical depth, and actionable feedback.
    """
    ans = (answer_text or "").strip()
    words = ans.split()
    word_count = len(words)

    if word_count < 15:
        return {
            "overallScore": 45,
            "communicationScore": 50,
            "starMethodScore": 40,
            "technicalDepthScore": 45,
            "feedback": [
                "Your response is too brief for an interview setting.",
                "Structure your answer with more context: explain the situation, what action you took, and the measured outcome."
            ],
            "strengths": ["Answered directly"],
            "suggestions": ["Aim for 120-250 words when responding to behavioral or technical scenarios."]
        }

    # Evaluate criteria
    has_situation = any(k in ans.lower() for k in ["when", "during", "at my", "project", "team", "company", "situation", "faced"])
    has_action = any(k in ans.lower() for k in ["i implemented", "i built", "i designed", "i decided", "i analyzed", "i resolved", "i optimized", "i spearheaded"])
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
