/**
 * HireReady AI - Professional Resume Builder Engine (resume-builder.js)
 * Implements 12 distinct professional templates, dynamic multi-record forms,
 * live WYSIWYG preview, local draft persistence, and vector PDF print / download engine.
 */

const ResumeBuilder = {
  // Current active configuration
  config: {
    template: "modern", // modern, ats, minimal, classic, software, fullstack, data, aiml, creative, elegant, graduate, twocolumn
    fontFamily: "jakarta", // jakarta, inter, roboto, serif, mono
    fontSize: "normal", // compact, normal, spacious
    spacing: "normal", // compact, normal, relaxed
    color: "#1e3a8a", // navy
    zoom: 1.0,
    isPreviewMode: false
  },

  // Templates definition with metadata for selection modal
  templates: [
    {
      id: "modern",
      name: "Modern Professional",
      tag: "Executive Standard",
      description: "Contemporary navy accents, crisp hierarchy, and clean modern section dividers.",
      badge: "Most Popular"
    },
    {
      id: "ats",
      name: "ATS-Friendly",
      tag: "100% ATS Compliant",
      description: "Monochrome, single-column linear layout without graphics or tables. Maximum keyword parse rate.",
      badge: "Guaranteed ATS"
    },
    {
      id: "minimal",
      name: "Minimal Clean",
      tag: "Nordic Elegance",
      description: "Generous whitespace, thin hairline dividers, small-caps headers, and subtle elegance.",
      badge: "Designers & Tech"
    },
    {
      id: "classic",
      name: "Classic Corporate",
      tag: "Traditional Executive",
      description: "Formal serif typography, centered headings, double horizontal rules, and dignified structure.",
      badge: "Finance & Fortune 500"
    },
    {
      id: "software",
      name: "Software Developer",
      tag: "Engineering Focused",
      description: "Dedicated technical matrix, monospaced accents, repo links, and systems architecture highlights.",
      badge: "FAANG Ready"
    },
    {
      id: "fullstack",
      name: "Full Stack Developer",
      tag: "Web & Cloud Architecture",
      description: "Dual frontend/backend grouping, live demo badges, API scale highlights, and system metrics.",
      badge: "High Impact"
    },
    {
      id: "data",
      name: "Data Analyst",
      tag: "Metrics & BI Driven",
      description: "Highlighted KPI callouts, SQL/Python highlights, visualization tools, and quantifiable outcomes.",
      badge: "Data & Analytics"
    },
    {
      id: "aiml",
      name: "AI/ML Engineer",
      tag: "Research & Deep Learning",
      description: "PyTorch/TensorFlow frameworks, MLOps, benchmark statistics, Kaggle rankings, and publications.",
      badge: "AI Specialists"
    },
    {
      id: "creative",
      name: "Creative Modern",
      tag: "Contemporary Portfolio",
      description: "Vibrant accent banner card, pill badges, contemporary fonts, and standout visual appeal.",
      badge: "Creative Tech"
    },
    {
      id: "elegant",
      name: "Elegant Professional",
      tag: "Luxury Editorial",
      description: "Refined typography, framed borders, understated prestige palette for senior leads and consultants.",
      badge: "Senior Leadership"
    },
    {
      id: "graduate",
      name: "Fresh Graduate",
      tag: "Entry Level & Student",
      description: "Prioritizes Education, GPA, coursework, academic projects, and internships at the top.",
      badge: "College & Entry"
    },
    {
      id: "twocolumn",
      name: "Two-Column Professional",
      tag: "Asymmetric Modern",
      description: "High-density 2-column layout separating skills/education from timeline experience.",
      badge: "Compact 1-Page"
    }
  ],

  // Default sample resume state
  data: {
    personal: {
      fullName: "Alex Morgan",
      title: "Senior Full-Stack Software Engineer",
      email: "alex.morgan@hireready.ai",
      phone: "+1 (555) 234-5678",
      location: "San Francisco, CA",
      linkedin: "linkedin.com/in/alexmorgan-dev",
      github: "github.com/alexmorgan-code",
      portfolio: "alexmorgan.dev"
    },
    summary: "Senior Full-Stack Engineer with 5+ years of experience architecting distributed cloud systems, real-time analytics, and high-performance web applications. Proven track record reducing system latency by 42% and mentoring agile engineering teams to deliver robust enterprise solutions.",
    experience: [
      {
        id: "exp-1",
        title: "Senior Software Engineer",
        company: "CloudScale Systems",
        location: "San Francisco, CA",
        startDate: "2023",
        endDate: "Present",
        bullets: "Architected event-driven microservices handling 3.5M daily active requests using Node.js, Go, and Kafka.\nOptimized PostgreSQL query execution plans and caching layers, decreasing p99 latency from 320ms to 48ms.\nMentored 6 junior engineers through clean code reviews, CI/CD pipelines, and automated test-driven development."
      },
      {
        id: "exp-2",
        title: "Full-Stack Developer",
        company: "FinVanguard Technologies",
        location: "Austin, TX",
        startDate: "2021",
        endDate: "2023",
        bullets: "Built end-to-end multi-currency payment checkout flows with React, TypeScript, and Stripe APIs, driving $14M ARR.\nAutomated containerized Docker deployments to AWS ECS with zero-downtime blue/green deployment strategy.\nMaintained 99.98% platform uptime across SOC-2 audited financial infrastructure."
      }
    ],
    education: [
      {
        id: "edu-1",
        institution: "University of California, Berkeley",
        degree: "Bachelor of Science",
        field: "Computer Science",
        location: "Berkeley, CA",
        startDate: "2017",
        endDate: "2021",
        gpa: "3.85 / 4.0",
        highlights: "Dean's Honor List, President of ACM Student Chapter, Coursework in Distributed Systems and Algorithms"
      }
    ],
    internships: [
      {
        id: "int-1",
        company: "NextGen Software Labs",
        role: "Software Engineering Intern",
        duration: "Summer 2020",
        highlights: "Engineered automated data extraction scripts in Python processing 500K+ records weekly."
      }
    ],
    skills: {
      technical: "JavaScript (ES6+), TypeScript, Node.js, React, Next.js, Python, Go, PostgreSQL, MongoDB, Redis, Docker, Kubernetes, AWS, GraphQL, REST APIs",
      soft: "Technical Architecture, System Design, Team Leadership, Agile / Scrum, Cross-Functional Communication, Root-Cause Debugging"
    },
    projects: [
      {
        id: "proj-1",
        name: "HireReady AI Platform",
        techStack: "React, Node.js, MongoDB, WebSockets, Tailwind",
        liveUrl: "https://hireready.ai",
        githubUrl: "https://github.com/hireready/core",
        bullets: "Engineered scalable ATS resume parser and mock interview simulation engine with instant keyword scoring."
      },
      {
        id: "proj-2",
        name: "Distributed Task Scheduler (TaskFlow)",
        techStack: "Go, Redis Streams, gRPC, Docker",
        liveUrl: "",
        githubUrl: "https://github.com/alexmorgan-code/taskflow",
        bullets: "Designed high-throughput distributed worker queue achieving 15,000 tasks/sec with at-least-once delivery guarantees."
      }
    ],
    certifications: [
      {
        id: "cert-1",
        name: "AWS Certified Solutions Architect – Associate",
        issuer: "Amazon Web Services",
        date: "2023",
        credentialId: "AWS-PSA-948102"
      }
    ],
    achievements: [
      {
        id: "ach-1",
        title: "1st Place Winner – Silicon Valley Hackathon 2022",
        year: "2022",
        description: "Built an AI-assisted accessibility tool for visually impaired programmers among 120 competing teams."
      }
    ],
    languages: [
      { id: "lang-1", name: "English", proficiency: "Native / Bilingual" },
      { id: "lang-2", name: "Spanish", proficiency: "Professional Working" }
    ],
    additional: "Active open-source contributor to popular Node.js repositories. Regular technical speaker at local tech meetups."
  },

  // Initialize
  init() {
    this.loadSavedDraft();

    // Check URL parameters for explicit template selection (e.g. from student dashboard)
    const urlParams = new URLSearchParams(window.location.search);
    const queryTpl = urlParams.get("template") || urlParams.get("format");
    if (queryTpl && this.templates.some(t => t.id === queryTpl)) {
      this.config.template = queryTpl;
    }

    this.renderForm();
    this.renderPreview();
    this.updateControlsUI();
    this.updateFormatPillsUI();
    this.setupEventListeners();
    this.fitPreviewToViewport();
    if (!this._resizeBound) {
      this._resizeBound = true;
      window.addEventListener("resize", () => this.fitPreviewToViewport());
    }
  },

  // Load draft from localStorage
  loadSavedDraft() {
    try {
      const savedConfig = localStorage.getItem("hireready_rb_config");
      const savedData = localStorage.getItem("hireready_resume_draft");
      if (savedConfig) {
        this.config = { ...this.config, ...JSON.parse(savedConfig) };
      }
      if (savedData) {
        this.data = JSON.parse(savedData);
        this.updateSaveStatus("Draft loaded from browser storage");
      }
    } catch (e) {
      console.warn("Could not load local resume draft:", e);
    }
  },

  // Save draft to localStorage
  saveDraft(manual = false) {
    try {
      localStorage.setItem("hireready_rb_config", JSON.stringify(this.config));
      localStorage.setItem("hireready_resume_draft", JSON.stringify(this.data));
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      this.updateSaveStatus(`Draft saved locally at ${now}`);
      if (manual && window.App) {
        App.showToast("Resume draft saved locally in browser storage!", "success");
      }
    } catch (e) {
      console.error("Save draft error:", e);
    }
  },

  updateSaveStatus(msg) {
    const el = document.getElementById("rb-save-status-text");
    if (el) el.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> ${msg}`;
  },

  // Load from Logged-in User Profile
  loadFromUserProfile() {
    if (typeof Auth !== "undefined") {
      const user = Auth.getUser();
      if (user) {
        this.data.personal.fullName = user.name || this.data.personal.fullName;
        this.data.personal.email = user.email || this.data.personal.email;
        this.data.personal.title = user.targetRole || this.data.personal.title;
        this.data.personal.phone = user.phone || this.data.personal.phone;
        this.data.personal.location = user.location || this.data.personal.location;
        if (user.bio) this.data.summary = user.bio;
        if (user.skills && user.skills.length) {
          this.data.skills.technical = user.skills.join(", ");
        }
        this.renderForm();
        this.renderPreview();
        this.saveDraft();
        if (window.App) App.showToast("Loaded profile data into resume builder!", "success");
        return;
      }
    }
    if (window.App) App.showToast("No logged-in user profile found. Please login first.", "info");
  },

  // Reset to rich sample data
  resetSampleData() {
    if (confirm("Reset resume to standard professional sample data? Any unsaved edits will be replaced.")) {
      localStorage.removeItem("hireready_resume_draft");
      window.location.reload();
    }
  },

  // Clear all data
  clearAllData() {
    if (confirm("Clear all resume fields?")) {
      this.data = {
        personal: { fullName: "", title: "", email: "", phone: "", location: "", linkedin: "", github: "", portfolio: "" },
        summary: "",
        experience: [],
        education: [],
        internships: [],
        skills: { technical: "", soft: "" },
        projects: [],
        certifications: [],
        achievements: [],
        languages: [],
        additional: ""
      };
      this.renderForm();
      this.renderPreview();
      this.saveDraft();
      if (window.App) App.showToast("Cleared all resume fields.", "info");
    }
  },

  // Export JSON backup
  exportJSON() {
    const jsonStr = JSON.stringify({ config: this.config, data: this.data }, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(this.data.personal.fullName || "Resume").replace(/\s+/g, "_")}_Data.json`;
    a.click();
    URL.revokeObjectURL(url);
    if (window.App) App.showToast("Resume JSON exported successfully!", "success");
  },

  // Import JSON backup
  importJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed.data) this.data = parsed.data;
        if (parsed.config) this.config = { ...this.config, ...parsed.config };
        this.renderForm();
        this.renderPreview();
        this.saveDraft();
        if (window.App) App.showToast("Resume data imported successfully!", "success");
      } catch (err) {
        if (window.App) App.showToast("Invalid JSON file.", "error");
      }
    };
    reader.readAsText(file);
  },

  // Set Template
  setTemplate(tplId) {
    this.config.template = tplId;
    this.saveDraft();
    this.renderPreview();
    this.updateControlsUI();
    this.updateFormatPillsUI();
    this.closeTemplateModal();
    if (window.App) {
      const tpl = this.templates.find(t => t.id === tplId);
      App.showToast(`Switched to "${tpl ? tpl.name : tplId}" format`, "info");
    }
  },

  // Set Color Theme
  setColor(colorHex) {
    this.config.color = colorHex;
    this.saveDraft();
    this.renderPreview();
    this.updateControlsUI();
  },

  // Set Font Family
  setFont(font) {
    this.config.fontFamily = font;
    this.saveDraft();
    this.renderPreview();
  },

  // Set Font Size
  setSize(size) {
    this.config.fontSize = size;
    this.saveDraft();
    this.renderPreview();
  },

  // Set Spacing
  setSpacing(spacing) {
    this.config.spacing = spacing;
    this.saveDraft();
    this.renderPreview();
  },

  // Auto-fit A4 paper into preview viewport when pane is narrower than A4
  fitPreviewToViewport() {
    if (this._manualZoom) return;
    const viewport = document.querySelector(".rb-preview-viewport");
    const paper = document.getElementById("resume-paper-preview");
    if (!viewport || !paper) return;
    const available = viewport.clientWidth - 36;
    if (available > 0 && available < 794) {
      this.config.zoom = Math.max(0.42, Number((available / 794).toFixed(2)));
    } else {
      this.config.zoom = 1.0;
    }
    this.applyPreviewZoom();
  },

  applyPreviewZoom() {
    const paper = document.getElementById("resume-paper-preview");
    if (paper) {
      paper.style.transform = "";
      paper.style.zoom = String(this.config.zoom);
    }
    const zoomText = document.getElementById("rb-zoom-val");
    if (zoomText) zoomText.textContent = `${Math.round(this.config.zoom * 100)}%`;
  },

  // Zoom control
  setZoom(delta) {
    if (delta === 1) {
      this._manualZoom = false;
      this.fitPreviewToViewport();
      return;
    }
    this._manualZoom = true;
    this.config.zoom = Math.max(0.45, Math.min(1.4, this.config.zoom + delta));
    this.applyPreviewZoom();
  },

  // Toggle Fullscreen Preview Mode
  togglePreviewMode() {
    this.config.isPreviewMode = !this.config.isPreviewMode;
    if (this.config.isPreviewMode) {
      document.body.classList.add("rb-preview-fullscreen");
      const btn = document.getElementById("rb-btn-preview-mode");
      if (btn) btn.innerHTML = `<i class="fa-solid fa-pen-to-square"></i> Exit Preview Mode`;
    } else {
      document.body.classList.remove("rb-preview-fullscreen");
      const btn = document.getElementById("rb-btn-preview-mode");
      if (btn) btn.innerHTML = `<i class="fa-solid fa-eye"></i> Fullscreen Preview`;
    }
    this._manualZoom = false;
    setTimeout(() => this.fitPreviewToViewport(), 50);
  },

  // Modal Handlers
  openTemplateModal() {
    const modal = document.getElementById("rb-template-modal");
    if (modal) modal.classList.add("active");
  },

  closeTemplateModal() {
    const modal = document.getElementById("rb-template-modal");
    if (modal) modal.classList.remove("active");
  },

  updateControlsUI() {
    const tplName = document.getElementById("rb-active-tpl-name");
    const tpl = this.templates.find(t => t.id === this.config.template);
    if (tplName && tpl) tplName.textContent = tpl.name;

    // Update active color swatch
    document.querySelectorAll(".rb-color-swatch").forEach(el => {
      if (el.getAttribute("data-color") === this.config.color) {
        el.classList.add("active");
      } else {
        el.classList.remove("active");
      }
    });

    // Update active modal card
    document.querySelectorAll(".rb-template-card").forEach(el => {
      if (el.getAttribute("data-tpl") === this.config.template) {
        el.classList.add("active");
      } else {
        el.classList.remove("active");
      }
    });
  },

  updateFormatPillsUI() {
    const activeTpl = this.config.template;
    const tpl = this.templates.find(t => t.id === activeTpl);

    // Update ribbon pill buttons
    document.querySelectorAll(".rb-format-pill[data-format]").forEach(pill => {
      if (pill.getAttribute("data-format") === activeTpl) {
        pill.classList.add("active");
      } else {
        pill.classList.remove("active");
      }
    });

    // Update active tag label in header/ribbon
    const tag = document.getElementById("rb-format-active-pill");
    if (tag && tpl) {
      tag.innerHTML = `<i class="fa-solid fa-circle-check"></i> Active Format: <strong>${tpl.name}</strong>`;
    }

    // Update active template name in buttons
    const tplName = document.getElementById("rb-active-tpl-name");
    if (tplName && tpl) tplName.textContent = tpl.name;
  },

  // =========================================================================
  // DYNAMIC LIST ITEM HANDLERS (Add / Remove)
  // =========================================================================
  addExperience() {
    this.data.experience.push({
      id: "exp-" + Date.now(),
      title: "Software Engineer",
      company: "Company Name",
      location: "City, State",
      startDate: "2022",
      endDate: "Present",
      bullets: "Key impact, architecture improvements, and technical achievements."
    });
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  deleteExperience(id) {
    this.data.experience = this.data.experience.filter(e => e.id !== id);
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  addEducation() {
    this.data.education.push({
      id: "edu-" + Date.now(),
      institution: "University / College Name",
      degree: "Bachelor of Science",
      field: "Computer Science",
      location: "City, State",
      startDate: "2019",
      endDate: "2023",
      gpa: "",
      highlights: ""
    });
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  deleteEducation(id) {
    this.data.education = this.data.education.filter(e => e.id !== id);
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  addInternship() {
    this.data.internships.push({
      id: "int-" + Date.now(),
      company: "Internship Organization",
      role: "Engineering Intern",
      duration: "3 Months",
      highlights: "Built feature components and improved internal tooling."
    });
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  deleteInternship(id) {
    this.data.internships = this.data.internships.filter(i => i.id !== id);
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  addProject() {
    this.data.projects.push({
      id: "proj-" + Date.now(),
      name: "New Technical Project",
      techStack: "React, Node.js, PostgreSQL",
      liveUrl: "",
      githubUrl: "",
      bullets: "Designed and implemented end-to-end functionality solving user problems."
    });
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  deleteProject(id) {
    this.data.projects = this.data.projects.filter(p => p.id !== id);
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  addCertification() {
    this.data.certifications.push({
      id: "cert-" + Date.now(),
      name: "Certification Name",
      issuer: "Issuing Organization",
      date: "2024",
      credentialId: ""
    });
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  deleteCertification(id) {
    this.data.certifications = this.data.certifications.filter(c => c.id !== id);
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  addAchievement() {
    this.data.achievements.push({
      id: "ach-" + Date.now(),
      title: "Award or Competition Title",
      year: "2024",
      description: "Description of accomplishment and impact."
    });
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  deleteAchievement(id) {
    this.data.achievements = this.data.achievements.filter(a => a.id !== id);
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  addLanguage() {
    this.data.languages.push({
      id: "lang-" + Date.now(),
      name: "Language",
      proficiency: "Fluent"
    });
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  deleteLanguage(id) {
    this.data.languages = this.data.languages.filter(l => l.id !== id);
    this.renderForm();
    this.renderPreview();
    this.saveDraft();
  },

  // Toggle Accordion section
  toggleSection(headerEl) {
    const card = headerEl.closest(".rb-section-card");
    if (card) {
      card.classList.toggle("collapsed");
    }
  },

  // =========================================================================
  // FORM RENDERING
  // =========================================================================
  renderForm() {
    const container = document.getElementById("rb-form-container");
    if (!container) return;

    const p = this.data.personal;
    const s = this.data.skills;

    container.innerHTML = `
      <!-- Personal Information -->
      <div class="rb-section-card">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-user"></i> Personal Information</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div class="form-group">
              <label>Full Name *</label>
              <input type="text" class="form-control" id="rb-f-fullname" value="${this.escapeHTML(p.fullName)}" oninput="ResumeBuilder.handleInput('personal.fullName', this.value)">
            </div>
            <div class="form-group">
              <label>Professional Title *</label>
              <input type="text" class="form-control" id="rb-f-title" value="${this.escapeHTML(p.title)}" oninput="ResumeBuilder.handleInput('personal.title', this.value)">
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div class="form-group">
              <label>Email Address *</label>
              <input type="email" class="form-control" id="rb-f-email" value="${this.escapeHTML(p.email)}" oninput="ResumeBuilder.handleInput('personal.email', this.value)">
            </div>
            <div class="form-group">
              <label>Phone Number *</label>
              <input type="text" class="form-control" id="rb-f-phone" value="${this.escapeHTML(p.phone)}" oninput="ResumeBuilder.handleInput('personal.phone', this.value)">
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div class="form-group">
              <label>City & Location</label>
              <input type="text" class="form-control" id="rb-f-location" value="${this.escapeHTML(p.location)}" oninput="ResumeBuilder.handleInput('personal.location', this.value)">
            </div>
            <div class="form-group">
              <label>Portfolio / Website URL</label>
              <input type="text" class="form-control" id="rb-f-portfolio" value="${this.escapeHTML(p.portfolio)}" oninput="ResumeBuilder.handleInput('personal.portfolio', this.value)">
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div class="form-group">
              <label>LinkedIn Profile</label>
              <input type="text" class="form-control" id="rb-f-linkedin" value="${this.escapeHTML(p.linkedin)}" oninput="ResumeBuilder.handleInput('personal.linkedin', this.value)">
            </div>
            <div class="form-group">
              <label>GitHub Profile</label>
              <input type="text" class="form-control" id="rb-f-github" value="${this.escapeHTML(p.github)}" oninput="ResumeBuilder.handleInput('personal.github', this.value)">
            </div>
          </div>
        </div>
      </div>

      <!-- Professional Summary -->
      <div class="rb-section-card">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-file-lines"></i> Professional Summary</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="form-group">
            <label>Executive / Technical Summary</label>
            <textarea class="form-control" rows="4" oninput="ResumeBuilder.handleInput('summary', this.value)">${this.escapeHTML(this.data.summary)}</textarea>
          </div>
        </div>
      </div>

      <!-- Work Experience -->
      <div class="rb-section-card">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-briefcase"></i> Work Experience (${this.data.experience.length})</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="rb-items-list" id="rb-exp-list">
            ${this.data.experience.map((exp, idx) => `
              <div class="rb-item-entry">
                <div class="rb-item-header">
                  <span class="rb-item-badge">Experience #${idx + 1}</span>
                  <button type="button" class="rb-btn-delete-item" onclick="ResumeBuilder.deleteExperience('${exp.id}')">
                    <i class="fa-solid fa-trash"></i> Delete
                  </button>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="Job Title" value="${this.escapeHTML(exp.title)}" oninput="ResumeBuilder.handleListItem('experience', '${exp.id}', 'title', this.value)">
                  <input type="text" class="form-control" placeholder="Company Name" value="${this.escapeHTML(exp.company)}" oninput="ResumeBuilder.handleListItem('experience', '${exp.id}', 'company', this.value)">
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="Location" value="${this.escapeHTML(exp.location)}" oninput="ResumeBuilder.handleListItem('experience', '${exp.id}', 'location', this.value)">
                  <input type="text" class="form-control" placeholder="Start Date" value="${this.escapeHTML(exp.startDate)}" oninput="ResumeBuilder.handleListItem('experience', '${exp.id}', 'startDate', this.value)">
                  <input type="text" class="form-control" placeholder="End Date / Present" value="${this.escapeHTML(exp.endDate)}" oninput="ResumeBuilder.handleListItem('experience', '${exp.id}', 'endDate', this.value)">
                </div>
                <textarea class="form-control" rows="3" placeholder="Bullet points / Key accomplishments (one per line)" oninput="ResumeBuilder.handleListItem('experience', '${exp.id}', 'bullets', this.value)">${this.escapeHTML(exp.bullets)}</textarea>
              </div>
            `).join("")}
          </div>
          <button type="button" class="rb-add-item-btn" onclick="ResumeBuilder.addExperience()">
            <i class="fa-solid fa-plus"></i> Add Work Experience
          </button>
        </div>
      </div>

      <!-- Projects -->
      <div class="rb-section-card">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-folder-tree"></i> Projects (${this.data.projects.length})</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="rb-items-list">
            ${this.data.projects.map((proj, idx) => `
              <div class="rb-item-entry">
                <div class="rb-item-header">
                  <span class="rb-item-badge">Project #${idx + 1}</span>
                  <button type="button" class="rb-btn-delete-item" onclick="ResumeBuilder.deleteProject('${proj.id}')">
                    <i class="fa-solid fa-trash"></i> Delete
                  </button>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="Project Name" value="${this.escapeHTML(proj.name)}" oninput="ResumeBuilder.handleListItem('projects', '${proj.id}', 'name', this.value)">
                  <input type="text" class="form-control" placeholder="Tech Stack (comma separated)" value="${this.escapeHTML(proj.techStack)}" oninput="ResumeBuilder.handleListItem('projects', '${proj.id}', 'techStack', this.value)">
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="Live Demo URL" value="${this.escapeHTML(proj.liveUrl)}" oninput="ResumeBuilder.handleListItem('projects', '${proj.id}', 'liveUrl', this.value)">
                  <input type="text" class="form-control" placeholder="GitHub Repository URL" value="${this.escapeHTML(proj.githubUrl)}" oninput="ResumeBuilder.handleListItem('projects', '${proj.id}', 'githubUrl', this.value)">
                </div>
                <textarea class="form-control" rows="2" placeholder="Project summary / key features (one bullet per line)" oninput="ResumeBuilder.handleListItem('projects', '${proj.id}', 'bullets', this.value)">${this.escapeHTML(proj.bullets)}</textarea>
              </div>
            `).join("")}
          </div>
          <button type="button" class="rb-add-item-btn" onclick="ResumeBuilder.addProject()">
            <i class="fa-solid fa-plus"></i> Add Project
          </button>
        </div>
      </div>

      <!-- Technical & Soft Skills -->
      <div class="rb-section-card">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-code"></i> Skills (Technical & Soft)</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="form-group">
            <label>Technical Skills (Languages, Frameworks, Cloud, Databases)</label>
            <textarea class="form-control" rows="2" placeholder="JavaScript, Python, React, Docker..." oninput="ResumeBuilder.handleInput('skills.technical', this.value)">${this.escapeHTML(s.technical)}</textarea>
          </div>
          <div class="form-group">
            <label>Soft Skills & Methodologies</label>
            <input type="text" class="form-control" placeholder="Agile, System Design, Mentorship..." value="${this.escapeHTML(s.soft)}" oninput="ResumeBuilder.handleInput('skills.soft', this.value)">
          </div>
        </div>
      </div>

      <!-- Education -->
      <div class="rb-section-card">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-graduation-cap"></i> Education (${this.data.education.length})</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="rb-items-list">
            ${this.data.education.map((edu, idx) => `
              <div class="rb-item-entry">
                <div class="rb-item-header">
                  <span class="rb-item-badge">Education #${idx + 1}</span>
                  <button type="button" class="rb-btn-delete-item" onclick="ResumeBuilder.deleteEducation('${edu.id}')">
                    <i class="fa-solid fa-trash"></i> Delete
                  </button>
                </div>
                <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="University / College" value="${this.escapeHTML(edu.institution)}" oninput="ResumeBuilder.handleListItem('education', '${edu.id}', 'institution', this.value)">
                  <input type="text" class="form-control" placeholder="Degree & Major (e.g. B.S. in CS)" value="${this.escapeHTML(edu.degree + (edu.field ? ' in ' + edu.field : ''))}" oninput="ResumeBuilder.handleListItem('education', '${edu.id}', 'degree', this.value)">
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="Location" value="${this.escapeHTML(edu.location)}" oninput="ResumeBuilder.handleListItem('education', '${edu.id}', 'location', this.value)">
                  <input type="text" class="form-control" placeholder="Graduation Year" value="${this.escapeHTML(edu.endDate)}" oninput="ResumeBuilder.handleListItem('education', '${edu.id}', 'endDate', this.value)">
                  <input type="text" class="form-control" placeholder="GPA / Score" value="${this.escapeHTML(edu.gpa)}" oninput="ResumeBuilder.handleListItem('education', '${edu.id}', 'gpa', this.value)">
                </div>
                <input type="text" class="form-control" placeholder="Honors / Relevant Coursework" value="${this.escapeHTML(edu.highlights)}" oninput="ResumeBuilder.handleListItem('education', '${edu.id}', 'highlights', this.value)">
              </div>
            `).join("")}
          </div>
          <button type="button" class="rb-add-item-btn" onclick="ResumeBuilder.addEducation()">
            <i class="fa-solid fa-plus"></i> Add Education
          </button>
        </div>
      </div>

      <!-- Internships -->
      <div class="rb-section-card collapsed">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-user-graduate"></i> Internships (${this.data.internships.length})</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="rb-items-list">
            ${this.data.internships.map((intn, idx) => `
              <div class="rb-item-entry">
                <div class="rb-item-header">
                  <span class="rb-item-badge">Internship #${idx + 1}</span>
                  <button type="button" class="rb-btn-delete-item" onclick="ResumeBuilder.deleteInternship('${intn.id}')">
                    <i class="fa-solid fa-trash"></i> Delete
                  </button>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="Company / Org" value="${this.escapeHTML(intn.company)}" oninput="ResumeBuilder.handleListItem('internships', '${intn.id}', 'company', this.value)">
                  <input type="text" class="form-control" placeholder="Internship Role" value="${this.escapeHTML(intn.role)}" oninput="ResumeBuilder.handleListItem('internships', '${intn.id}', 'role', this.value)">
                  <input type="text" class="form-control" placeholder="Duration (e.g. Summer 2022)" value="${this.escapeHTML(intn.duration)}" oninput="ResumeBuilder.handleListItem('internships', '${intn.id}', 'duration', this.value)">
                </div>
                <textarea class="form-control" rows="2" placeholder="Key responsibilities and contributions" oninput="ResumeBuilder.handleListItem('internships', '${intn.id}', 'highlights', this.value)">${this.escapeHTML(intn.highlights)}</textarea>
              </div>
            `).join("")}
          </div>
          <button type="button" class="rb-add-item-btn" onclick="ResumeBuilder.addInternship()">
            <i class="fa-solid fa-plus"></i> Add Internship
          </button>
        </div>
      </div>

      <!-- Certifications -->
      <div class="rb-section-card collapsed">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-certificate"></i> Certifications (${this.data.certifications.length})</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="rb-items-list">
            ${this.data.certifications.map((cert, idx) => `
              <div class="rb-item-entry">
                <div class="rb-item-header">
                  <span class="rb-item-badge">Certificate #${idx + 1}</span>
                  <button type="button" class="rb-btn-delete-item" onclick="ResumeBuilder.deleteCertification('${cert.id}')">
                    <i class="fa-solid fa-trash"></i> Delete
                  </button>
                </div>
                <div style="display: grid; grid-template-columns: 1.2fr 1fr 0.8fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="Certification Title" value="${this.escapeHTML(cert.name)}" oninput="ResumeBuilder.handleListItem('certifications', '${cert.id}', 'name', this.value)">
                  <input type="text" class="form-control" placeholder="Issuing Organization" value="${this.escapeHTML(cert.issuer)}" oninput="ResumeBuilder.handleListItem('certifications', '${cert.id}', 'issuer', this.value)">
                  <input type="text" class="form-control" placeholder="Year / Date" value="${this.escapeHTML(cert.date)}" oninput="ResumeBuilder.handleListItem('certifications', '${cert.id}', 'date', this.value)">
                </div>
              </div>
            `).join("")}
          </div>
          <button type="button" class="rb-add-item-btn" onclick="ResumeBuilder.addCertification()">
            <i class="fa-solid fa-plus"></i> Add Certification
          </button>
        </div>
      </div>

      <!-- Achievements & Awards -->
      <div class="rb-section-card collapsed">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-trophy"></i> Achievements & Awards (${this.data.achievements.length})</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="rb-items-list">
            ${this.data.achievements.map((ach, idx) => `
              <div class="rb-item-entry">
                <div class="rb-item-header">
                  <span class="rb-item-badge">Achievement #${idx + 1}</span>
                  <button type="button" class="rb-btn-delete-item" onclick="ResumeBuilder.deleteAchievement('${ach.id}')">
                    <i class="fa-solid fa-trash"></i> Delete
                  </button>
                </div>
                <div style="display: grid; grid-template-columns: 1.5fr 0.8fr; gap: 8px;">
                  <input type="text" class="form-control" placeholder="Award / Competition Name" value="${this.escapeHTML(ach.title)}" oninput="ResumeBuilder.handleListItem('achievements', '${ach.id}', 'title', this.value)">
                  <input type="text" class="form-control" placeholder="Year" value="${this.escapeHTML(ach.year)}" oninput="ResumeBuilder.handleListItem('achievements', '${ach.id}', 'year', this.value)">
                </div>
                <input type="text" class="form-control" placeholder="Description of achievement" value="${this.escapeHTML(ach.description)}" oninput="ResumeBuilder.handleListItem('achievements', '${ach.id}', 'description', this.value)">
              </div>
            `).join("")}
          </div>
          <button type="button" class="rb-add-item-btn" onclick="ResumeBuilder.addAchievement()">
            <i class="fa-solid fa-plus"></i> Add Achievement
          </button>
        </div>
      </div>

      <!-- Languages -->
      <div class="rb-section-card collapsed">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-language"></i> Languages (${this.data.languages.length})</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="rb-items-list">
            ${this.data.languages.map((lng, idx) => `
              <div class="rb-item-entry" style="flex-direction: row; align-items: center; justify-content: space-between;">
                <input type="text" class="form-control" style="flex: 1;" placeholder="Language" value="${this.escapeHTML(lng.name)}" oninput="ResumeBuilder.handleListItem('languages', '${lng.id}', 'name', this.value)">
                <input type="text" class="form-control" style="flex: 1; margin: 0 8px;" placeholder="Proficiency (Native, Fluent...)" value="${this.escapeHTML(lng.proficiency)}" oninput="ResumeBuilder.handleListItem('languages', '${lng.id}', 'proficiency', this.value)">
                <button type="button" class="rb-btn-delete-item" onclick="ResumeBuilder.deleteLanguage('${lng.id}')">
                  <i class="fa-solid fa-trash"></i>
                </button>
              </div>
            `).join("")}
          </div>
          <button type="button" class="rb-add-item-btn" onclick="ResumeBuilder.addLanguage()">
            <i class="fa-solid fa-plus"></i> Add Language
          </button>
        </div>
      </div>

      <!-- Additional Information -->
      <div class="rb-section-card collapsed">
        <div class="rb-section-header" onclick="ResumeBuilder.toggleSection(this)">
          <div class="rb-section-title"><i class="fa-solid fa-circle-info"></i> Additional Information</div>
          <i class="fa-solid fa-chevron-down rb-collapse-icon"></i>
        </div>
        <div class="rb-section-body">
          <div class="form-group">
            <label>Volunteer Work, Open Source, or Custom Notes</label>
            <textarea class="form-control" rows="2" oninput="ResumeBuilder.handleInput('additional', this.value)">${this.escapeHTML(this.data.additional)}</textarea>
          </div>
        </div>
      </div>
    `;
  },

  handleInput(path, value) {
    const parts = path.split(".");
    if (parts.length === 1) {
      this.data[parts[0]] = value;
    } else if (parts.length === 2) {
      this.data[parts[0]][parts[1]] = value;
    }
    this.renderPreview();
    this.saveDraft();
  },

  handleListItem(arrayKey, id, field, value) {
    const item = this.data[arrayKey].find(i => i.id === id);
    if (item) {
      item[field] = value;
      this.renderPreview();
      this.saveDraft();
    }
  },

  // =========================================================================
  // LIVE RESUME PREVIEW RENDERING (12 Distinct Templates)
  // =========================================================================
  renderPreview() {
    const paper = document.getElementById("resume-paper-preview");
    if (!paper) return;

    // Apply global classes & custom CSS properties
    paper.className = `resume-paper tpl-${this.config.template} font-${this.config.fontFamily} size-${this.config.fontSize} spacing-${this.config.spacing}`;
    paper.style.setProperty("--resume-primary", this.config.color);

    const d = this.data;
    const p = d.personal;
    const tpl = this.config.template;

    // Contact bar rendering helper
    const contactItems = [];
    if (p.email) contactItems.push(`<span><i class="fa-solid fa-envelope" style="font-size:0.85em; opacity:0.7;"></i> ${this.escapeHTML(p.email)}</span>`);
    if (p.phone) contactItems.push(`<span><i class="fa-solid fa-phone" style="font-size:0.85em; opacity:0.7;"></i> ${this.escapeHTML(p.phone)}</span>`);
    if (p.location) contactItems.push(`<span><i class="fa-solid fa-location-dot" style="font-size:0.85em; opacity:0.7;"></i> ${this.escapeHTML(p.location)}</span>`);
    if (p.linkedin) contactItems.push(`<span><i class="fa-brands fa-linkedin" style="font-size:0.85em; opacity:0.7;"></i> ${this.escapeHTML(p.linkedin)}</span>`);
    if (p.github) contactItems.push(`<span><i class="fa-brands fa-github" style="font-size:0.85em; opacity:0.7;"></i> ${this.escapeHTML(p.github)}</span>`);
    if (p.portfolio) contactItems.push(`<span><i class="fa-solid fa-globe" style="font-size:0.85em; opacity:0.7;"></i> ${this.escapeHTML(p.portfolio)}</span>`);

    // ATS contact format (pure text, no icons)
    const atsContact = [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean).map(this.escapeHTML).join("  |  ");

    // Bullets helper
    const renderBullets = (txt) => {
      if (!txt) return "";
      const lines = txt.split("\n").filter(l => l.trim().length > 0);
      return `<ul class="rp-bullets">${lines.map(l => `<li>${this.escapeHTML(l.replace(/^[•\-\*]\s*/, ''))}</li>`).join("")}</ul>`;
    };

    // Common Section Snippets
    const experienceHTML = d.experience.length ? `
      <div class="rp-section">
        <div class="rp-sec-title">${tpl === 'ats' ? 'WORK EXPERIENCE' : 'Experience'}</div>
        ${d.experience.map(e => `
          <div class="rp-entry">
            <div class="rp-entry-header">
              <span>${this.escapeHTML(e.title)} ${e.company ? '— <span style="font-weight:600;">' + this.escapeHTML(e.company) + '</span>' : ''}</span>
              <span style="font-size:0.88em; font-weight:500; color:#64748b;">${this.escapeHTML(e.startDate)} – ${this.escapeHTML(e.endDate)}</span>
            </div>
            ${e.location ? `<div class="rp-entry-sub"><span>${this.escapeHTML(e.location)}</span></div>` : ''}
            ${renderBullets(e.bullets)}
          </div>
        `).join("")}
      </div>
    ` : "";

    const educationHTML = d.education.length ? `
      <div class="rp-section">
        <div class="rp-sec-title">${tpl === 'ats' ? 'EDUCATION' : 'Education'}</div>
        ${d.education.map(e => `
          <div class="rp-entry">
            <div class="rp-entry-header">
              <span>${this.escapeHTML(e.institution)}</span>
              <span style="font-size:0.88em; font-weight:500; color:#64748b;">${this.escapeHTML(e.endDate)}</span>
            </div>
            <div class="rp-entry-sub">
              <span>${this.escapeHTML(e.degree)}${e.field ? ' in ' + this.escapeHTML(e.field) : ''}${e.gpa ? ' • GPA: ' + this.escapeHTML(e.gpa) : ''}</span>
              <span>${this.escapeHTML(e.location)}</span>
            </div>
            ${e.highlights ? `<p style="font-size:0.88em; color:#475569; margin-top:2px;">${this.escapeHTML(e.highlights)}</p>` : ''}
          </div>
        `).join("")}
      </div>
    ` : "";

    const projectsHTML = d.projects.length ? `
      <div class="rp-section">
        <div class="rp-sec-title">${tpl === 'ats' ? 'PROJECTS' : 'Featured Projects'}</div>
        ${d.projects.map(proj => `
          <div class="rp-entry">
            <div class="rp-entry-header">
              <span>${this.escapeHTML(proj.name)} ${proj.techStack ? `<span style="font-size:0.82em; font-weight:500; color:#64748b;">(${this.escapeHTML(proj.techStack)})</span>` : ''}</span>
              <div style="font-size:0.82em; font-weight:500; color:var(--resume-primary);">
                ${proj.githubUrl ? `<span>${this.escapeHTML(proj.githubUrl)}</span>` : ''}
                ${proj.liveUrl ? `<span style="margin-left:8px;">${this.escapeHTML(proj.liveUrl)}</span>` : ''}
              </div>
            </div>
            ${renderBullets(proj.bullets)}
          </div>
        `).join("")}
      </div>
    ` : "";

    const skillsHTML = (d.skills.technical || d.skills.soft) ? `
      <div class="rp-section">
        <div class="rp-sec-title">${tpl === 'ats' ? 'TECHNICAL SKILLS' : 'Skills & Competencies'}</div>
        ${d.skills.technical ? `
          <div style="margin-bottom: 4px; font-size:0.92em;">
            <strong>Technical: </strong>
            ${tpl === 'ats' ? this.escapeHTML(d.skills.technical) : `
              <div class="rp-tag-list" style="margin-top:4px;">
                ${d.skills.technical.split(",").map(s => `<span class="rp-tag">${this.escapeHTML(s.trim())}</span>`).join("")}
              </div>
            `}
          </div>
        ` : ''}
        ${d.skills.soft ? `
          <div style="margin-top: 6px; font-size:0.92em;">
            <strong>Core Strengths: </strong>
            <span style="color:#334155;">${this.escapeHTML(d.skills.soft)}</span>
          </div>
        ` : ''}
      </div>
    ` : "";

    const certsHTML = d.certifications.length ? `
      <div class="rp-section">
        <div class="rp-sec-title">${tpl === 'ats' ? 'CERTIFICATIONS' : 'Certifications'}</div>
        <div style="display:flex; flex-wrap:wrap; gap:12px;">
          ${d.certifications.map(c => `
            <div style="font-size:0.9em;">
              <strong>${this.escapeHTML(c.name)}</strong> — ${this.escapeHTML(c.issuer)} (${this.escapeHTML(c.date)})
            </div>
          `).join("")}
        </div>
      </div>
    ` : "";

    const achievementsHTML = d.achievements.length ? `
      <div class="rp-section">
        <div class="rp-sec-title">${tpl === 'ats' ? 'HONORS & AWARDS' : 'Key Achievements'}</div>
        ${d.achievements.map(a => `
          <div class="rp-entry">
            <div class="rp-entry-header">
              <span>${this.escapeHTML(a.title)}</span>
              <span style="font-size:0.85em; color:#64748b;">${this.escapeHTML(a.year)}</span>
            </div>
            ${a.description ? `<p style="font-size:0.88em; color:#334155;">${this.escapeHTML(a.description)}</p>` : ''}
          </div>
        `).join("")}
      </div>
    ` : "";

    const internshipsHTML = d.internships.length ? `
      <div class="rp-section">
        <div class="rp-sec-title">${tpl === 'ats' ? 'INTERNSHIPS' : 'Internships'}</div>
        ${d.internships.map(i => `
          <div class="rp-entry">
            <div class="rp-entry-header">
              <span>${this.escapeHTML(i.role)} — ${this.escapeHTML(i.company)}</span>
              <span style="font-size:0.85em; color:#64748b;">${this.escapeHTML(i.duration)}</span>
            </div>
            ${i.highlights ? `<p style="font-size:0.88em; color:#334155;">${this.escapeHTML(i.highlights)}</p>` : ''}
          </div>
        `).join("")}
      </div>
    ` : "";

    const languagesHTML = d.languages.length ? `
      <div class="rp-section">
        <div class="rp-sec-title">${tpl === 'ats' ? 'LANGUAGES' : 'Languages'}</div>
        <p style="font-size:0.9em; color:#334155;">
          ${d.languages.map(l => `<strong>${this.escapeHTML(l.name)}</strong> (${this.escapeHTML(l.proficiency)})`).join("  •  ")}
        </p>
      </div>
    ` : "";

    // -----------------------------------------------------------------------
    // TEMPLATE 12: TWO-COLUMN PROFESSIONAL SPECIAL LAYOUT
    // -----------------------------------------------------------------------
    if (tpl === "twocolumn") {
      paper.innerHTML = `
        <div class="rp-col-left">
          <div style="margin-bottom: 8px;">
            <div class="rp-name">${this.escapeHTML(p.fullName || "Your Name")}</div>
            <div class="rp-title">${this.escapeHTML(p.title || "Professional Title")}</div>
          </div>

          <div class="rp-section">
            <div class="rp-sec-title">Contact</div>
            <div style="display:flex; flex-direction:column; gap:6px; font-size:0.84em; color:#475569;">
              ${contactItems.join("")}
            </div>
          </div>

          ${skillsHTML}
          ${educationHTML}
          ${certsHTML}
          ${languagesHTML}
        </div>

        <div class="rp-col-right">
          ${d.summary ? `
            <div class="rp-section">
              <div class="rp-sec-title">Profile Summary</div>
              <p style="font-size: 0.92em; line-height: 1.55; color: #334155;">${this.escapeHTML(d.summary)}</p>
            </div>
          ` : ''}
          ${experienceHTML}
          ${internshipsHTML}
          ${projectsHTML}
          ${achievementsHTML}
        </div>
      `;
      return;
    }

    // -----------------------------------------------------------------------
    // TEMPLATE 2: ATS-FRIENDLY SPECIAL PURE LINEAR LAYOUT
    // -----------------------------------------------------------------------
    if (tpl === "ats") {
      paper.innerHTML = `
        <div class="rp-header">
          <div class="rp-name">${this.escapeHTML(p.fullName || "YOUR NAME")}</div>
          <div class="rp-title">${this.escapeHTML(p.title || "PROFESSIONAL TITLE")}</div>
          <div class="rp-contact">${atsContact}</div>
        </div>

        ${d.summary ? `
          <div class="rp-section">
            <div class="rp-sec-title">PROFESSIONAL SUMMARY</div>
            <p style="font-size: 0.95em; line-height: 1.5; color: #111111;">${this.escapeHTML(d.summary)}</p>
          </div>
        ` : ''}

        ${experienceHTML}
        ${projectsHTML}
        ${skillsHTML}
        ${educationHTML}
        ${internshipsHTML}
        ${certsHTML}
        ${achievementsHTML}
        ${languagesHTML}
      `;
      return;
    }

    // -----------------------------------------------------------------------
    // TEMPLATE 11: FRESH GRADUATE (Education & Academic at top)
    // -----------------------------------------------------------------------
    if (tpl === "graduate") {
      paper.innerHTML = `
        <div class="rp-header" style="border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: var(--resume-spacing);">
          <div class="rp-name">${this.escapeHTML(p.fullName || "Your Name")}</div>
          <div class="rp-title">${this.escapeHTML(p.title || "Fresh Graduate / Candidate")}</div>
          <div class="rp-contact" style="display:flex; flex-wrap:wrap; gap:12px; font-size:0.85em; color:#64748b; margin-top:6px;">
            ${contactItems.join("")}
          </div>
        </div>

        ${d.summary ? `
          <div class="rp-section">
            <div class="rp-sec-title">Objective & Summary</div>
            <p style="font-size: 0.92em; line-height: 1.55; color: #334155;">${this.escapeHTML(d.summary)}</p>
          </div>
        ` : ''}

        ${educationHTML}
        ${projectsHTML}
        ${internshipsHTML}
        ${skillsHTML}
        ${experienceHTML}
        ${achievementsHTML}
        ${certsHTML}
        ${languagesHTML}
      `;
      return;
    }

    // -----------------------------------------------------------------------
    // STANDARD TEMPLATES (Modern, Minimal, Classic, Software, Fullstack, Data, AI/ML, Creative, Elegant)
    // -----------------------------------------------------------------------
    paper.innerHTML = `
      <div class="rp-header">
        <div class="rp-name">${this.escapeHTML(p.fullName || "Your Name")}</div>
        <div class="rp-title">${this.escapeHTML(p.title || "Professional Title")}</div>
        <div class="rp-contact">
          ${contactItems.join("")}
        </div>
      </div>

      ${d.summary ? `
        <div class="rp-section">
          <div class="rp-sec-title">${tpl === 'aiml' ? 'Executive Overview' : 'Professional Summary'}</div>
          <p style="font-size: 0.92em; line-height: 1.55; color: #334155;">${this.escapeHTML(d.summary)}</p>
        </div>
      ` : ''}

      ${experienceHTML}
      ${projectsHTML}
      ${skillsHTML}
      ${educationHTML}
      ${internshipsHTML}
      ${certsHTML}
      ${achievementsHTML}
      ${languagesHTML}
    `;
  },

  // =========================================================================
  // RESUME DOWNLOAD & PRINT ENGINE
  // =========================================================================

  // Direct 1-Click PDF Download using html2pdf.js
  downloadPDF() {
    const element = document.getElementById("resume-paper-preview");
    if (!element) return;

    if (window.App) App.showToast("Preparing high-resolution PDF download...", "info");

    const opt = {
      margin: 0,
      filename: `${(this.data.personal.fullName || "Resume").replace(/\s+/g, "_")}_Resume.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
    };

    if (typeof html2pdf !== "undefined") {
      html2pdf().set(opt).from(element).save().then(() => {
        if (window.App) App.showToast("Resume PDF downloaded successfully!", "success");
      }).catch(err => {
        console.error("html2pdf failed:", err);
        // Fallback to print
        window.print();
      });
    } else {
      // Direct print fallback
      window.print();
    }
  },

  // Print / Native Vector PDF (100% Vector Text & True A4 sizing)
  printResume() {
    window.print();
  },

  // Toggle Export Formats Dropdown Menu
  toggleExportMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById("rb-export-menu");
    if (menu) menu.classList.toggle("show");
  },

  closeExportMenu() {
    const menu = document.getElementById("rb-export-menu");
    if (menu) menu.classList.remove("show");
  },

  // Export Plain Text Generator (Optimal for ATS Textboxes)
  generatePlainText() {
    const d = this.data;
    const p = d.personal;
    const lines = [];
    const width = 72;
    const hr = "=".repeat(width);
    const subHr = "-".repeat(width);

    lines.push(hr);
    lines.push((p.fullName || "CANDIDATE NAME").toUpperCase());
    if (p.title) lines.push(p.title);
    lines.push(subHr);

    const contactParts = [
      p.email,
      p.phone,
      p.location,
      p.linkedin ? `LinkedIn: ${p.linkedin}` : "",
      p.github ? `GitHub: ${p.github}` : "",
      p.portfolio ? `Portfolio: ${p.portfolio}` : ""
    ].filter(Boolean);
    if (contactParts.length) lines.push(contactParts.join("  |  "));
    lines.push(hr);
    lines.push("");

    if (d.summary) {
      lines.push("PROFESSIONAL SUMMARY");
      lines.push("-".repeat(24));
      lines.push(d.summary);
      lines.push("");
    }

    if (d.experience && d.experience.length) {
      lines.push("WORK EXPERIENCE");
      lines.push("-".repeat(15));
      d.experience.forEach(e => {
        lines.push(`${e.title || ''}${e.company ? ' — ' + e.company : ''}`);
        const meta = [e.location, (e.startDate || e.endDate) ? `${e.startDate || ''} – ${e.endDate || ''}` : ''].filter(Boolean).join("  |  ");
        if (meta) lines.push(meta);
        if (e.bullets) {
          e.bullets.split("\n").filter(b => b.trim()).forEach(b => {
            lines.push(`  • ${b.replace(/^[•\-\*]\s*/, '').trim()}`);
          });
        }
        lines.push("");
      });
    }

    if (d.projects && d.projects.length) {
      lines.push("FEATURED PROJECTS");
      lines.push("-".repeat(17));
      d.projects.forEach(pr => {
        lines.push(`${pr.name || ''}${pr.techStack ? ' (' + pr.techStack + ')' : ''}`);
        const urls = [pr.githubUrl ? `Repo: ${pr.githubUrl}` : '', pr.liveUrl ? `Live: ${pr.liveUrl}` : ''].filter(Boolean).join("  |  ");
        if (urls) lines.push(urls);
        if (pr.bullets) {
          pr.bullets.split("\n").filter(b => b.trim()).forEach(b => {
            lines.push(`  • ${b.replace(/^[•\-\*]\s*/, '').trim()}`);
          });
        }
        lines.push("");
      });
    }

    if (d.skills && (d.skills.technical || d.skills.soft)) {
      lines.push("TECHNICAL SKILLS & COMPETENCIES");
      lines.push("-".repeat(32));
      if (d.skills.technical) lines.push(`Technical: ${d.skills.technical}`);
      if (d.skills.soft) lines.push(`Core Strengths: ${d.skills.soft}`);
      lines.push("");
    }

    if (d.education && d.education.length) {
      lines.push("EDUCATION");
      lines.push("-".repeat(9));
      d.education.forEach(ed => {
        lines.push(`${ed.institution || ''}`);
        const degree = [
          ed.degree ? `${ed.degree}${ed.field ? ' in ' + ed.field : ''}` : '',
          ed.gpa ? `GPA: ${ed.gpa}` : '',
          ed.endDate ? `Graduation: ${ed.endDate}` : ''
        ].filter(Boolean).join("  |  ");
        if (degree) lines.push(degree);
        if (ed.highlights) lines.push(`Highlights: ${ed.highlights}`);
        lines.push("");
      });
    }

    if (d.certifications && d.certifications.length) {
      lines.push("CERTIFICATIONS");
      lines.push("-".repeat(14));
      d.certifications.forEach(c => {
        lines.push(`  • ${c.name} — ${c.issuer || ''} (${c.date || ''})${c.credentialId ? ' [ID: ' + c.credentialId + ']' : ''}`);
      });
      lines.push("");
    }

    if (d.internships && d.internships.length) {
      lines.push("INTERNSHIPS");
      lines.push("-".repeat(11));
      d.internships.forEach(i => {
        lines.push(`${i.role || ''} — ${i.company || ''} (${i.duration || ''})`);
        if (i.highlights) lines.push(`  • ${i.highlights}`);
        lines.push("");
      });
    }

    if (d.achievements && d.achievements.length) {
      lines.push("KEY ACHIEVEMENTS & AWARDS");
      lines.push("-".repeat(25));
      d.achievements.forEach(a => {
        lines.push(`  • ${a.title} (${a.year || ''})${a.description ? ': ' + a.description : ''}`);
      });
      lines.push("");
    }

    if (d.languages && d.languages.length) {
      lines.push("LANGUAGES");
      lines.push("-".repeat(9));
      lines.push(d.languages.map(l => `${l.name} (${l.proficiency})`).join("  •  "));
      lines.push("");
    }

    return lines.join("\n");
  },

  // Download Plain Text (.txt) format
  downloadPlainText() {
    this.closeExportMenu();
    const text = this.generatePlainText();
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(this.data.personal.fullName || "Resume").replace(/\s+/g, "_")}_Resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
    if (window.App) App.showToast("Plain text (.txt) ATS resume downloaded successfully!", "success");
  },

  // 1-Click Copy Plain Text format to clipboard
  copyPlainText() {
    this.closeExportMenu();
    const text = this.generatePlainText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (window.App) App.showToast("Copied formatted ATS plain text to clipboard!", "success");
      }).catch(() => {
        this.downloadPlainText();
      });
    } else {
      this.downloadPlainText();
    }
  },

  // Download Microsoft Word (.doc) format
  downloadWord() {
    this.closeExportMenu();
    const d = this.data;
    const p = d.personal;
    const name = this.escapeHTML(p.fullName || "Candidate");
    const title = this.escapeHTML(p.title || "Software Engineer");
    const contact = [
      p.email,
      p.phone,
      p.location,
      p.linkedin,
      p.github,
      p.portfolio
    ].filter(Boolean).map(this.escapeHTML).join(" &bull; ");

    let bodyHTML = `
      <div style="text-align: center; margin-bottom: 16pt;">
        <h1 style="font-size: 20pt; margin: 0; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5pt;">${name}</h1>
        <div style="font-size: 12pt; font-weight: bold; color: #2563eb; margin: 3pt 0 6pt 0;">${title}</div>
        <div style="font-size: 9.5pt; color: #475569;">${contact}</div>
        <hr style="border: 0; border-top: 1.5pt solid #0f172a; margin-top: 8pt;" />
      </div>
    `;

    if (d.summary) {
      bodyHTML += `
        <h2 style="font-size: 12pt; color: #0f172a; text-transform: uppercase; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin-top: 10pt;">Professional Summary</h2>
        <p style="font-size: 10pt; line-height: 1.4; color: #334155; margin: 4pt 0 10pt 0;">${this.escapeHTML(d.summary)}</p>
      `;
    }

    if (d.experience && d.experience.length) {
      bodyHTML += `<h2 style="font-size: 12pt; color: #0f172a; text-transform: uppercase; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin-top: 12pt;">Work Experience</h2>`;
      d.experience.forEach(e => {
        bodyHTML += `
          <div style="margin-bottom: 8pt;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="font-size: 10.5pt; font-weight: bold; color: #0f172a;">${this.escapeHTML(e.title)} ${e.company ? '— <span style="font-weight: normal; color: #334155;">' + this.escapeHTML(e.company) + '</span>' : ''}</td>
                <td style="text-align: right; font-size: 9.5pt; color: #64748b;">${this.escapeHTML(e.startDate || '')} – ${this.escapeHTML(e.endDate || '')}</td>
              </tr>
            </table>
            ${e.location ? `<div style="font-size: 9pt; color: #64748b; margin-bottom: 3pt;">${this.escapeHTML(e.location)}</div>` : ''}
            ${e.bullets ? `<ul style="margin: 2pt 0 6pt 16pt; padding: 0;">${e.bullets.split("\n").filter(b => b.trim()).map(b => `<li style="font-size: 9.5pt; line-height: 1.35; color: #334155; margin-bottom: 2pt;">${this.escapeHTML(b.replace(/^[•\-\*]\s*/, '').trim())}</li>`).join("")}</ul>` : ''}
          </div>
        `;
      });
    }

    if (d.projects && d.projects.length) {
      bodyHTML += `<h2 style="font-size: 12pt; color: #0f172a; text-transform: uppercase; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin-top: 12pt;">Featured Projects</h2>`;
      d.projects.forEach(pr => {
        bodyHTML += `
          <div style="margin-bottom: 8pt;">
            <div style="font-size: 10.5pt; font-weight: bold; color: #0f172a;">${this.escapeHTML(pr.name)} ${pr.techStack ? '<span style="font-size: 9pt; font-weight: normal; color: #64748b;">(' + this.escapeHTML(pr.techStack) + ')</span>' : ''}</div>
            ${(pr.githubUrl || pr.liveUrl) ? `<div style="font-size: 9pt; color: #2563eb; margin: 2pt 0;">${[pr.githubUrl, pr.liveUrl].filter(Boolean).map(this.escapeHTML).join(" &bull; ")}</div>` : ''}
            ${pr.bullets ? `<ul style="margin: 2pt 0 6pt 16pt; padding: 0;">${pr.bullets.split("\n").filter(b => b.trim()).map(b => `<li style="font-size: 9.5pt; line-height: 1.35; color: #334155; margin-bottom: 2pt;">${this.escapeHTML(b.replace(/^[•\-\*]\s*/, '').trim())}</li>`).join("")}</ul>` : ''}
          </div>
        `;
      });
    }

    if (d.skills && (d.skills.technical || d.skills.soft)) {
      bodyHTML += `<h2 style="font-size: 12pt; color: #0f172a; text-transform: uppercase; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin-top: 12pt;">Technical Skills & Competencies</h2>`;
      if (d.skills.technical) {
        bodyHTML += `<p style="font-size: 9.5pt; margin: 3pt 0 4pt 0;"><strong>Technical:</strong> ${this.escapeHTML(d.skills.technical)}</p>`;
      }
      if (d.skills.soft) {
        bodyHTML += `<p style="font-size: 9.5pt; margin: 2pt 0 6pt 0;"><strong>Core Strengths:</strong> ${this.escapeHTML(d.skills.soft)}</p>`;
      }
    }

    if (d.education && d.education.length) {
      bodyHTML += `<h2 style="font-size: 12pt; color: #0f172a; text-transform: uppercase; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin-top: 12pt;">Education</h2>`;
      d.education.forEach(ed => {
        bodyHTML += `
          <div style="margin-bottom: 6pt;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="font-size: 10pt; font-weight: bold; color: #0f172a;">${this.escapeHTML(ed.institution)}</td>
                <td style="text-align: right; font-size: 9pt; color: #64748b;">${this.escapeHTML(ed.endDate || '')}</td>
              </tr>
            </table>
            <div style="font-size: 9.5pt; color: #334155;">${this.escapeHTML(ed.degree)}${ed.field ? ' in ' + this.escapeHTML(ed.field) : ''}${ed.gpa ? ' &bull; GPA: ' + this.escapeHTML(ed.gpa) : ''}</div>
            ${ed.highlights ? `<div style="font-size: 9pt; color: #64748b; margin-top: 2pt;">${this.escapeHTML(ed.highlights)}</div>` : ''}
          </div>
        `;
      });
    }

    if (d.certifications && d.certifications.length) {
      bodyHTML += `<h2 style="font-size: 12pt; color: #0f172a; text-transform: uppercase; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin-top: 12pt;">Certifications</h2>`;
      bodyHTML += `<ul style="margin: 2pt 0 6pt 16pt; padding: 0;">`;
      d.certifications.forEach(c => {
        bodyHTML += `<li style="font-size: 9.5pt; margin-bottom: 2pt;"><strong>${this.escapeHTML(c.name)}</strong> &mdash; ${this.escapeHTML(c.issuer)} (${this.escapeHTML(c.date)})</li>`;
      });
      bodyHTML += `</ul>`;
    }

    if (d.achievements && d.achievements.length) {
      bodyHTML += `<h2 style="font-size: 12pt; color: #0f172a; text-transform: uppercase; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin-top: 12pt;">Key Achievements</h2>`;
      bodyHTML += `<ul style="margin: 2pt 0 6pt 16pt; padding: 0;">`;
      d.achievements.forEach(a => {
        bodyHTML += `<li style="font-size: 9.5pt; margin-bottom: 2pt;"><strong>${this.escapeHTML(a.title)}</strong> (${this.escapeHTML(a.year || '')})${a.description ? ': ' + this.escapeHTML(a.description) : ''}</li>`;
      });
      bodyHTML += `</ul>`;
    }

    if (d.languages && d.languages.length) {
      bodyHTML += `<h2 style="font-size: 12pt; color: #0f172a; text-transform: uppercase; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin-top: 12pt;">Languages</h2>`;
      bodyHTML += `<p style="font-size: 9.5pt; margin: 3pt 0 6pt 0;">${d.languages.map(l => `<strong>${this.escapeHTML(l.name)}</strong> (${this.escapeHTML(l.proficiency)})`).join(" &bull; ")}</p>`;
    }

    const docContent = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8">
  <title>${name} - Resume</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page {
      size: 8.5in 11in;
      margin: 0.75in 0.75in 0.75in 0.75in;
    }
    body {
      font-family: Calibri, 'Segoe UI', Arial, sans-serif;
      font-size: 10pt;
      line-height: 1.35;
      color: #1e293b;
    }
    p { margin: 0 0 4pt 0; }
  </style>
</head>
<body>
  ${bodyHTML}
</body>
</html>`;

    const blob = new Blob(['\ufeff', docContent], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(this.data.personal.fullName || "Resume").replace(/\s+/g, "_")}_Resume.doc`;
    a.click();
    URL.revokeObjectURL(url);
    if (window.App) App.showToast("Microsoft Word (.doc) resume downloaded successfully!", "success");
  },

  // Download Standalone Web (.html) format
  downloadHTML() {
    this.closeExportMenu();
    const paper = document.getElementById("resume-paper-preview");
    if (!paper) return;

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHTML(this.data.personal.fullName || "Resume")} - Resume</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Inter:wght@300;400;500;600;700&family=Merriweather:wght@300;400;700&family=JetBrains+Mono:wght@400;600&display=swap">
  <style>
    body {
      background: #f1f5f9;
      display: flex;
      justify-content: center;
      padding: 30px 15px;
      font-family: 'Plus Jakarta Sans', sans-serif;
      margin: 0;
    }
    .resume-wrapper {
      max-width: 820px;
      width: 100%;
      background: #ffffff;
      padding: 40px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.08);
      border-radius: 8px;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .resume-wrapper { box-shadow: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="resume-wrapper">
    ${paper.outerHTML}
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(this.data.personal.fullName || "Resume").replace(/\s+/g, "_")}_Resume.html`;
    a.click();
    URL.revokeObjectURL(url);
    if (window.App) App.showToast("Standalone Web (.html) resume downloaded successfully!", "success");
  },

  // Escape HTML utility
  escapeHTML(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  },

  // Event Listeners setup
  setupEventListeners() {
    // Backdrop click close modal
    const modal = document.getElementById("rb-template-modal");
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) this.closeTemplateModal();
      });
    }

    // Close export dropdown when clicking anywhere else
    document.addEventListener("click", (e) => {
      const menu = document.getElementById("rb-export-menu");
      const btn = document.getElementById("rb-btn-export-toggle");
      if (menu && menu.classList.contains("show")) {
        if (btn && btn.contains(e.target)) return;
        if (!menu.contains(e.target)) {
          menu.classList.remove("show");
        }
      }
    });
  }
};

window.ResumeBuilder = ResumeBuilder;
