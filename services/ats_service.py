import io
import re
from typing import Tuple, List, Dict, Any
import pypdf
import docx

# Comprehensive catalog of Technical Skills for ATS Analysis
TECH_SKILLS_CATALOG = [
    # Languages
    {"name": "JavaScript", "regex": r"\bjavascript\b|\bjs\b(?!\w)"},
    {"name": "TypeScript", "regex": r"\btypescript\b|\bts\b(?!\w)"},
    {"name": "Python", "regex": r"\bpython\b"},
    {"name": "Java", "regex": r"\bjava\b(?!\s*script)"},
    {"name": "C++", "regex": r"\bc\+\+\b"},
    {"name": "C#", "regex": r"\bc#\b|\bc-sharp\b"},
    {"name": "C", "regex": r"\bC\b(?=[\s,;/]|$)"},
    {"name": "Go", "regex": r"\bgolang\b|\bgo\b(?=[\s,;/]|$)"},
    {"name": "Rust", "regex": r"\brust\b"},
    {"name": "PHP", "regex": r"\bphp\b"},
    {"name": "Ruby", "regex": r"\bruby\b"},
    {"name": "Swift", "regex": r"\bswift\b"},
    {"name": "Kotlin", "regex": r"\bkotlin\b"},
    {"name": "SQL", "regex": r"\bsql\b"},
    {"name": "HTML", "regex": r"\bhtml5?\b"},
    {"name": "CSS", "regex": r"\bcss3?\b"},

    # Frontend Frameworks & Libraries
    {"name": "React", "regex": r"\breact(?:\.js)?\b"},
    {"name": "Next.js", "regex": r"\bnext(?:\.js)?\b"},
    {"name": "Vue.js", "regex": r"\bvue(?:\.js)?\b"},
    {"name": "Angular", "regex": r"\bangular(?:\.js)?\b"},
    {"name": "Redux", "regex": r"\bredux\b"},
    {"name": "Tailwind CSS", "regex": r"\btailwind(?:\s*css)?\b"},
    {"name": "Bootstrap", "regex": r"\bbootstrap\b"},
    {"name": "Sass/SCSS", "regex": r"\bsass\b|\bscss\b"},

    # Backend & Runtime
    {"name": "Node.js", "regex": r"\bnode(?:\.js)?\b"},
    {"name": "Express.js", "regex": r"\bexpress(?:\.js)?\b"},
    {"name": "Django", "regex": r"\bdjango\b"},
    {"name": "Flask", "regex": r"\bflask\b"},
    {"name": "FastAPI", "regex": r"\bfastapi\b"},
    {"name": "Spring Boot", "regex": r"\bspring(?:\s*boot)?\b"},
    {"name": "REST API", "regex": r"\brest(?:ful)?(?:\s*api)?\b"},
    {"name": "GraphQL", "regex": r"\bgraphql\b"},

    # Databases & Caching
    {"name": "MongoDB", "regex": r"\bmongodb\b|\bmongo\b"},
    {"name": "PostgreSQL", "regex": r"\bpostgres(?:ql)?\b"},
    {"name": "MySQL", "regex": r"\bmysql\b"},
    {"name": "SQLite", "regex": r"\bsqlite\b"},
    {"name": "Redis", "regex": r"\bredis\b"},
    {"name": "Firebase", "regex": r"\bfirebase\b"},

    # Cloud & DevOps
    {"name": "AWS", "regex": r"\baws\b|\bamazon\s*web\s*services\b"},
    {"name": "Azure", "regex": r"\bazure\b"},
    {"name": "Google Cloud (GCP)", "regex": r"\bgcp\b|\bgoogle\s*cloud\b"},
    {"name": "Docker", "regex": r"\bdocker\b"},
    {"name": "Kubernetes", "regex": r"\bkubernetes\b|\bk8s\b"},
    {"name": "CI/CD", "regex": r"\bci\/cd\b|\bcontinuous\s*integration\b"},
    {"name": "Git", "regex": r"\bgit\b(?!\w)"},
    {"name": "GitHub", "regex": r"\bgithub\b"},
    {"name": "Linux", "regex": r"\blinux\b|\bunix\b"},

    # Engineering, Algorithms & AI
    {"name": "Data Structures & Algorithms", "regex": r"\bdsa\b|\bdata\s*structures\b|\balgorithms\b"},
    {"name": "System Design", "regex": r"\bsystem\s*design\b"},
    {"name": "Microservices", "regex": r"\bmicroservices\b"},
    {"name": "Machine Learning", "regex": r"\bmachine\s*learning\b|\bml\b"},
    {"name": "Deep Learning", "regex": r"\bdeep\s*learning\b"},
    {"name": "PyTorch", "regex": r"\bpytorch\b"},
    {"name": "TensorFlow", "regex": r"\btensorflow\b"},
    {"name": "Pandas", "regex": r"\bpandas\b"},
    {"name": "NumPy", "regex": r"\bnumpy\b"}
]

ACTION_VERBS = [
    "built", "developed", "designed", "implemented", "engineered", "architected",
    "created", "deployed", "optimized", "reduced", "increased", "accelerated",
    "integrated", "automated", "spearheaded", "managed", "led", "configured",
    "collaborated", "maintained", "refactored", "migrated", "resolved", "improved"
]


def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    """Extracts raw plain text from PDF or Word (.docx) document bytes."""
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""

    if ext == "pdf":
        try:
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            text_parts = []
            for page in reader.pages:
                t = page.extract_text()
                if t:
                    text_parts.append(t)
            return "\n".join(text_parts).strip()
        except Exception as e:
            raise ValueError(f"Failed to read PDF document text: {e}")

    elif ext == "docx":
        try:
            doc = docx.Document(io.BytesIO(file_bytes))
            text_parts = [p.text for p in doc.paragraphs if p.text]
            for table in doc.tables:
                for row in table.rows:
                    for cell in row.cells:
                        if cell.text:
                            text_parts.append(cell.text)
            return "\n".join(text_parts).strip()
        except Exception as e:
            raise ValueError(f"Failed to read DOCX document text: {e}")

    else:
        # Fallback text decoding
        try:
            return file_bytes.decode("utf-8", errors="ignore").strip()
        except Exception:
            return ""


def analyze_resume_text(raw_text: str, job_description: str = "") -> Dict[str, Any]:
    """
    Deterministic 100-Point Rule-Based ATS Scoring Engine.
    Evaluates:
      1. Contact Information (15 pts)
      2. Sections Structure (15 pts)
      3. Technical Skills Footprint (25 pts)
      4. Experience & Action Descriptions (15 pts)
      5. Education Information (10 pts)
      6. Projects & Practical Depth (10 pts)
      7. Formatting & ATS Readability (10 pts)
      + Optional Job Description Match analysis
    """
    text = (raw_text or "").strip()
    words = text.split()
    word_count = len(words)

    strengths: List[str] = []
    issues: List[str] = []
    suggestions: List[str] = []

    # 1. Contact Information (Max 15 pts)
    contact_score = 0

    has_email = bool(re.search(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b", text))
    if has_email:
        contact_score += 4
        strengths.append("Professional email address detected.")
    else:
        issues.append("No email address found.")
        suggestions.append("Add a clear email address at the top of your resume.")

    has_phone = bool(re.search(r"(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+?\d{10,14}", text))
    if has_phone:
        contact_score += 4
        strengths.append("Contact phone number detected.")
    else:
        issues.append("Phone number missing or formatted indistinctly.")
        suggestions.append("Include a phone number with country/area code.")

    # Name check in first lines
    top_lines = [l.strip() for l in text.split("\n") if l.strip()][:4]
    has_name = any(3 <= len(l) <= 40 and "@" not in l and not re.search(r"\d{5,}", l) for l in top_lines)
    if has_name:
        contact_score += 3
        strengths.append("Clear candidate name / header detected.")
    else:
        issues.append("Candidate name header was not distinctly recognized at the top.")
        suggestions.append("Place your full professional name prominently on the first line.")

    has_linkedin = bool(re.search(r"linkedin\.com\/in\/[\w.-]+", text, re.I))
    if has_linkedin:
        contact_score += 2
        strengths.append("LinkedIn profile URL included.")
    else:
        issues.append("LinkedIn profile URL missing.")
        suggestions.append("Add your customized LinkedIn profile link (e.g. linkedin.com/in/yourname).")

    has_github = bool(re.search(r"github\.com\/[\w.-]+|gitlab\.com\/[\w.-]+|https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text, re.I))
    if has_github:
        contact_score += 2
        strengths.append("GitHub or technical portfolio repository link detected.")
    else:
        issues.append("GitHub or portfolio link missing.")
        suggestions.append("Include a GitHub profile or portfolio link to showcase your technical projects.")

    contact_score = min(15, contact_score)

    # 2. Sections Structure (Max 15 pts)
    sections_score = 0

    has_summary = bool(re.search(r"\b(summary|objective|about\s*me|profile|professional\s*summary)\b", text, re.I))
    if has_summary:
        sections_score += 2
        strengths.append("Professional summary or career objective section present.")
    else:
        issues.append("No professional summary or objective detected.")
        suggestions.append("Add a 2-3 sentence Professional Summary highlighting your specialization and key achievements.")

    has_education = bool(re.search(r"\b(education|academics?|qualifications?|degrees?)\b", text, re.I))
    if has_education:
        sections_score += 3
        strengths.append("Education section clearly identified.")
    else:
        issues.append("Education section not distinctly identified.")
        suggestions.append("Add an 'Education' section heading with degree, institution, and graduation year.")

    has_experience = bool(re.search(r"\b(experience|work\s*experience|employment|internships?|work\s*history)\b", text, re.I))
    if has_experience:
        sections_score += 3
        strengths.append("Work experience / internships section detected.")
    else:
        issues.append("Experience / internship section missing or not clearly labeled.")
        suggestions.append("Include an 'Experience' or 'Internships' section detailing your past roles.")

    has_skills_sec = bool(re.search(r"\b(skills|technical\s*skills|competencies|technologies|tools\s*&\s*technologies)\b", text, re.I))
    if has_skills_sec:
        sections_score += 3
        strengths.append("Dedicated Skills section detected.")
    else:
        issues.append("Skills section missing or merged without standard heading.")
        suggestions.append("Create a dedicated 'Technical Skills' section categorizing languages, frameworks, and tools.")

    has_projects = bool(re.search(r"\b(projects|academic\s*projects|personal\s*projects|key\s*projects)\b", text, re.I))
    if has_projects:
        sections_score += 2
        strengths.append("Projects section identified.")
    else:
        issues.append("Projects section missing.")
        suggestions.append("Add a 'Projects' section featuring 2-3 technical applications with technologies used.")

    has_certs = bool(re.search(r"\b(certifications?|certificates?|achievements?|awards?|publications?)\b", text, re.I))
    if has_certs:
        sections_score += 2
        strengths.append("Certifications, awards, or extracurricular section detected.")

    sections_score = min(15, sections_score)

    # 3. Technical Skills Extraction (Max 25 pts)
    skills_found: List[str] = []
    for item in TECH_SKILLS_CATALOG:
        if re.search(item["regex"], text, re.I):
            skills_found.append(item["name"])

    if len(skills_found) >= 13:
        skills_score = 25
        strengths.append(f"Rich technical skills footprint: {len(skills_found)} validated skills recognized.")
    elif len(skills_found) >= 8:
        skills_score = 20
        strengths.append(f"Solid technical skills: {len(skills_found)} industry skills found ({', '.join(skills_found[:5])}...).")
    elif len(skills_found) >= 4:
        skills_score = 15
        issues.append(f"Moderate skills depth ({len(skills_found)} skills identified).")
        suggestions.append("Expand your Technical Skills section to include databases, cloud, and dev tools.")
    elif len(skills_found) >= 1:
        skills_score = 8
        issues.append(f"Low technical skill count ({len(skills_found)} skills found: {', '.join(skills_found)}).")
        suggestions.append("Add comprehensive technical skills: languages, frameworks, and databases.")
    else:
        skills_score = 0
        issues.append("Zero standard industry technical skills matched from our catalog.")
        suggestions.append("Explicitly list technical keywords (e.g. JavaScript, Python, SQL, Git, React) in your skills section.")

    # 4. Experience & Action Descriptions (Max 15 pts)
    experience_score = 0

    has_role_title = bool(re.search(r"\b(software\s*engineer|developer|intern|frontend|backend|full[- ]stack|specialist|analyst|associate|lead|architect)\b", text, re.I))
    if has_role_title:
        experience_score += 5
        strengths.append("Professional role or job titles recognized.")
    else:
        issues.append("Standard engineering or professional job titles not distinctly found.")
        suggestions.append("Clearly state your role title (e.g., 'Software Engineer Intern') for each experience.")

    action_verb_count = sum(1 for v in ACTION_VERBS if re.search(rf"\b{v}\b", text, re.I))
    if action_verb_count >= 5:
        experience_score += 5
        strengths.append(f"Strong action verb density: {action_verb_count} impactful action verbs detected.")
    elif action_verb_count >= 2:
        experience_score += 3
        issues.append("Limited action verb usage in descriptions.")
        suggestions.append("Begin bullet points with strong action verbs (e.g., 'Architected', 'Optimized', 'Automated').")
    else:
        issues.append("Few or no action verbs identified in role descriptions.")
        suggestions.append("Rewrite experience bullets starting with strong past-tense action verbs.")

    has_metrics = bool(re.search(r"(\d+[\s]*%|\$\d+|\b\d+\s*(?:ms|seconds|users|clients|requests|million|k\b|tb|gb))", text, re.I))
    if has_metrics:
        experience_score += 5
        strengths.append("Measurable, quantified achievements detected (percentages, metrics, or scale indicators).")
    else:
        issues.append("Descriptions lack quantifiable metrics or measurable results.")
        suggestions.append("Quantify your impact with numbers (e.g., 'Reduced query latency by 35%', 'Scaled API to 10k daily users').")

    experience_score = min(15, experience_score)

    # 5. Education Information (Max 10 pts)
    education_score = 0

    has_degree = bool(re.search(r"\b(b\.?\s*tech|b\.?\s*e\.?|b\.?\s*s\.?|bachelor|master|m\.?\s*s\.?|m\.?\s*tech|ph\.?d|diploma|associate|computer\s*science|information\s*technology)\b", text, re.I))
    if has_degree:
        education_score += 5
        strengths.append("Degree and field of study verified (e.g. B.Tech / Bachelor / Computer Science).")
    else:
        issues.append("Degree or field of study not clearly identified.")
        suggestions.append("State your exact degree and major (e.g., 'Bachelor of Technology in Computer Science').")

    has_college = bool(re.search(r"\b(university|college|institute|polytechnic|academy|school)\b", text, re.I))
    if has_college:
        education_score += 3
        strengths.append("Educational institution recognized.")
    else:
        issues.append("College or University name not detected.")
        suggestions.append("Include your college or university's full institutional name.")

    has_year = bool(re.search(r"\b(20\d{2}|19\d{2})\b", text))
    if has_year:
        education_score += 2
        strengths.append("Graduation year or dates found.")
    else:
        issues.append("Graduation year or attendance dates missing.")
        suggestions.append("Add your graduation year or expected graduation date.")

    education_score = min(10, education_score)

    # 6. Projects (Max 10 pts)
    projects_score = 0
    if has_projects:
        projects_score += 4
        if len(skills_found) >= 4:
            projects_score += 3
            strengths.append("Projects cite relevant technical stack components.")
        if has_github or action_verb_count >= 3:
            projects_score += 3
            strengths.append("Project implementations have descriptive details or repositories.")
    else:
        issues.append("No distinct projects section found.")
        suggestions.append("Add a 'Projects' section highlighting real-world applications and GitHub repo links.")

    projects_score = min(10, projects_score)

    # 7. Formatting & ATS Readability (Max 10 pts)
    formatting_score = 0

    if 200 <= word_count <= 1200:
        formatting_score += 5
        strengths.append(f"Optimal resume length: {word_count} words (clean 1-page density).")
    elif 1200 < word_count <= 2200:
        formatting_score += 4
        strengths.append(f"Acceptable comprehensive length: {word_count} words.")
    elif word_count < 100:
        formatting_score += 1
        issues.append(f"Resume text is extremely short ({word_count} words).")
        suggestions.append("Aim for 300-700 words to comprehensively cover skills and experience.")
    else:
        formatting_score += 3
        issues.append(f"Resume text is very lengthy ({word_count} words).")
        suggestions.append("Consider condensing content to 1-2 pages (under 1200 words) for optimal ATS readability.")

    special_chars = len(re.findall(r"[^a-zA-Z0-9\s.,;:()\-/@+#%]", text))
    special_ratio = special_chars / max(1, len(text))
    if special_ratio < 0.08:
        formatting_score += 3
        strengths.append("Clean text encoding: minimal non-standard glyphs or parsing artifacts.")
    else:
        formatting_score += 1
        issues.append("Elevated ratio of special symbols or unconventional bullets detected.")
        suggestions.append("Use standard unicode bullets or hyphens to prevent parser encoding issues in older ATS software.")

    if sections_score >= 10:
        formatting_score += 2
        strengths.append("Well-structured document with clear standard ATS section headers.")

    formatting_score = min(10, formatting_score)

    # Total Score
    ats_score = min(100, max(0, contact_score + sections_score + skills_score + experience_score + education_score + projects_score + formatting_score))

    # 8. Optional Job Description Match
    job_match = {
        "hasJobDescription": False,
        "matchPercentage": 0,
        "matchedKeywords": [],
        "missingKeywords": [],
        "suggestedKeywords": []
    }

    if job_description and len(job_description.strip()) > 10:
        jd_text = job_description.lower()
        jd_matched = []
        jd_missing = []

        for item in TECH_SKILLS_CATALOG:
            skill_name = item["name"]
            in_jd = bool(re.search(item["regex"], jd_text, re.I))
            if in_jd:
                in_resume = skill_name in skills_found
                if in_resume:
                    jd_matched.append(skill_name)
                else:
                    jd_missing.append(skill_name)

        total_jd_skills = len(jd_matched) + len(jd_missing)
        match_pct = round((len(jd_matched) / total_jd_skills * 100)) if total_jd_skills > 0 else ats_score

        job_match = {
            "hasJobDescription": True,
            "matchPercentage": match_pct,
            "matchedKeywords": jd_matched,
            "missingKeywords": jd_missing,
            "suggestedKeywords": jd_missing[:5]
        }

    # Snippet preview
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    snippet = "\n".join(lines[:12]) if lines else ""

    return {
        "atsScore": ats_score,
        "categoryScores": {
            "contact": contact_score,
            "sections": sections_score,
            "skills": skills_score,
            "experience": experience_score,
            "education": education_score,
            "projects": projects_score,
            "formatting": formatting_score
        },
        "strengths": strengths,
        "issues": issues,
        "suggestions": suggestions,
        "skillsFound": skills_found,
        "jobMatch": job_match,
        "wordCount": word_count,
        "extractedSnippet": snippet
    }
