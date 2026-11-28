/**
 * Student Dashboard Logic
 * Displays authenticated student data, real MongoDB enrollments, progress, and available courses
 */

const StudentDashboard = {
  user: null,
  enrollments: [],
  availableCourses: [],
  selectedResumeFile: null,

  async init() {
    this.user = await Auth.requireStudent();
    if (!this.user) return;

    Auth.renderNavigation("student", "dashboard");
    Auth.updateSidebarUI(this.user);
    this.renderHeader(this.user);
    this.setupDropzone();

    await Promise.all([
      this.loadAtsScoreAndResume(),
      this.loadEnrollments(),
      this.loadAvailableCourses(),
      this.loadStudyMaterials()
    ]);
  },

  renderHeader(u) {
    const greeting = document.getElementById("student-greeting");
    const targetRoleBadge = document.getElementById("student-target-role");
    const statProfilePct = document.getElementById("stat-profile-pct");
    const statAtsScore = document.getElementById("stat-ats-score");

    if (greeting) greeting.textContent = `Welcome back, ${u.name}!`;
    if (targetRoleBadge) targetRoleBadge.textContent = u.targetRole || "Software Engineer";

    // Set initial ATS score from profile if present
    if (statAtsScore) {
      if (typeof u.atsScore === "number" && u.atsScore > 0) {
        statAtsScore.textContent = `${u.atsScore}/100`;
      } else {
        statAtsScore.textContent = "--";
      }
    }

    // Calculate real profile completion
    let score = 0;
    if (u.name && u.name.trim().length > 1) score += 15;
    if (u.targetRole && u.targetRole.trim()) score += 15;
    if (u.phone && u.phone.trim()) score += 15;
    if (u.location && u.location.trim()) score += 15;
    if (u.bio && u.bio.trim().length > 10) score += 15;
    if (u.skills && u.skills.length > 0) score += 15;
    if (u.avatar && u.avatar.trim()) score += 10;
    score = Math.min(100, score);

    if (statProfilePct) statProfilePct.textContent = `${score}%`;
  },

  // ---------------------------------------------------------------------------
  // ACTUAL ATS RESUME SCORING & UPLOAD/UPDATE METHODS
  // ---------------------------------------------------------------------------

  async loadAtsScoreAndResume() {
    try {
      const res = await API.get("/ats/latest");
      const analysis = res?.data?.analysis;

      if (analysis && (analysis.atsScore !== undefined || analysis.score !== undefined)) {
        this.renderAtsAnalysis(analysis);
      } else {
        this.renderEmptyAts();
      }
    } catch (err) {
      console.warn("Could not fetch latest ATS scan:", err.message);
      this.renderEmptyAts();
    }
  },

  renderAtsAnalysis(analysis) {
    const rawScore = analysis.atsScore !== undefined ? analysis.atsScore : (analysis.score || 0);
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    const numEl = document.getElementById("ats-score-num");
    const dialEl = document.getElementById("ats-score-dial");
    const badgeEl = document.getElementById("ats-status-badge");
    const verdictEl = document.getElementById("ats-eval-verdict");
    const summaryEl = document.getElementById("ats-eval-summary");
    const subtitleEl = document.getElementById("ats-file-subtitle");
    const lastScanEl = document.getElementById("ats-last-scanned-info");
    const statAts = document.getElementById("stat-ats-score");
    const insightsText = document.getElementById("ats-insights-text");

    if (statAts) statAts.textContent = `${score}/100`;
    if (numEl) numEl.textContent = score;

    // Reset dial classes
    if (dialEl) {
      dialEl.classList.remove("score-warn", "score-danger", "score-empty");
      if (score >= 80) {
        // Default emerald
      } else if (score >= 60) {
        dialEl.classList.add("score-warn");
      } else {
        dialEl.classList.add("score-danger");
      }
    }

    // Verdict and badge texts
    if (score >= 80) {
      if (badgeEl) {
        badgeEl.className = "badge badge-emerald";
        badgeEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> ATS Verified (${score}/100)`;
      }
      if (verdictEl) {
        verdictEl.style.color = "var(--accent-emerald)";
        verdictEl.textContent = "Excellent - High Shortlist Probability!";
      }
      if (summaryEl) {
        summaryEl.textContent = "Your resume structure, engineering keywords, and measurable impact points pass Fortune 500 ATS filters (Workday, Greenhouse, Taleo) with flying colors.";
      }
    } else if (score >= 60) {
      if (badgeEl) {
        badgeEl.className = "badge badge-amber";
        badgeEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Moderate ATS Fit (${score}/100)`;
      }
      if (verdictEl) {
        verdictEl.style.color = "var(--accent-amber)";
        verdictEl.textContent = "Good - Needs Minor Tech Keyword Polish";
      }
      if (summaryEl) {
        summaryEl.textContent = "Resume has solid structure but could score higher by adding more quantified metrics (X-Y-Z formula) and specific technical stack keywords.";
      }
    } else {
      if (badgeEl) {
        badgeEl.className = "badge badge-rose";
        badgeEl.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> Needs ATS Optimization (${score}/100)`;
      }
      if (verdictEl) {
        verdictEl.style.color = "var(--accent-rose)";
        verdictEl.textContent = "Needs Improvement - Formatting & Keywords Missing";
      }
      if (summaryEl) {
        summaryEl.textContent = "Multiple sections or essential tech keywords were missing. Use our Harvard ATS standard template to avoid automated bot rejections.";
      }
    }

    if (subtitleEl) {
      const fn = analysis.filename || "Uploaded Resume Document";
      subtitleEl.innerHTML = `<i class="fa-solid fa-file-circle-check text-blue"></i> Scanned File: <strong>${fn}</strong>`;
    }

    if (lastScanEl) {
      const dateStr = analysis.createdAt ? new Date(analysis.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Recently Scanned";
      lastScanEl.innerHTML = `<i class="fa-regular fa-clock"></i> Scanned on: ${dateStr}`;
    }

    // Category breakdown
    const cat = analysis.categoryScores || {};
    const fVal = Math.min(100, Math.max(0, cat.formatting !== undefined ? cat.formatting : Math.round(score * 0.95)));
    const kVal = Math.min(100, Math.max(0, cat.keywords !== undefined ? cat.keywords : Math.round(score * 0.85)));
    const eVal = Math.min(100, Math.max(0, cat.experience !== undefined ? cat.experience : Math.round(score * 0.9)));
    const cVal = Math.min(100, Math.max(0, cat.contact !== undefined ? cat.contact : 95));

    this.updateBar("formatting", fVal);
    this.updateBar("keywords", kVal);
    this.updateBar("experience", eVal);
    this.updateBar("contact", cVal);

    // Insights container
    if (insightsText) {
      let findingsHtml = "";
      if (analysis.strengths && analysis.strengths.length > 0) {
        findingsHtml += `<div style="margin-bottom: 6px;"><strong style="color: var(--accent-emerald);"><i class="fa-solid fa-check"></i> Strengths:</strong> ${analysis.strengths.slice(0, 2).join(" &bull; ")}</div>`;
      }
      if (analysis.suggestions && analysis.suggestions.length > 0) {
        findingsHtml += `<div><strong style="color: var(--blue-400);"><i class="fa-solid fa-lightbulb"></i> Recommendations:</strong> ${analysis.suggestions.slice(0, 2).join(" &bull; ")}</div>`;
      }
      if (analysis.skillsFound && analysis.skillsFound.length > 0) {
        findingsHtml += `<div style="margin-top: 6px; display: flex; gap: 4px; flex-wrap: wrap;">${analysis.skillsFound.slice(0, 6).map(s => `<span class="badge" style="background: rgba(99,102,241,0.08); color: var(--blue-400); font-size: 0.72rem;">#${s}</span>`).join("")}</div>`;
      }
      if (!findingsHtml) {
        findingsHtml = "Resume text scanned successfully. Keep your resume updated as you complete new courses and projects.";
      }
      insightsText.innerHTML = findingsHtml;
    }
  },

  updateBar(category, val) {
    const textEl = document.getElementById(`ats-cat-${category}`);
    const barEl = document.getElementById(`ats-bar-${category}`);
    if (textEl) textEl.textContent = `${val}%`;
    if (barEl) {
      barEl.style.width = `${val}%`;
      barEl.className = "ats-cat-bar-fill";
      if (val >= 75) barEl.classList.add("fill-emerald");
      else if (val >= 50) barEl.classList.add("fill-amber");
      else barEl.classList.add("fill-rose");
    }
  },

  renderEmptyAts() {
    const numEl = document.getElementById("ats-score-num");
    const dialEl = document.getElementById("ats-score-dial");
    const badgeEl = document.getElementById("ats-status-badge");
    const verdictEl = document.getElementById("ats-eval-verdict");
    const summaryEl = document.getElementById("ats-eval-summary");
    const statAts = document.getElementById("stat-ats-score");
    const subtitleEl = document.getElementById("ats-file-subtitle");
    const lastScanEl = document.getElementById("ats-last-scanned-info");
    const insightsText = document.getElementById("ats-insights-text");

    if (numEl) numEl.textContent = "--";
    if (statAts) statAts.textContent = "--";
    if (dialEl) {
      dialEl.className = "ats-score-dial score-empty";
    }
    if (badgeEl) {
      badgeEl.className = "badge";
      badgeEl.style.background = "rgba(148, 163, 184, 0.15)";
      badgeEl.style.color = "var(--text-dim)";
      badgeEl.innerHTML = `<i class="fa-solid fa-file-arrow-up"></i> Pending Resume Upload`;
    }
    if (verdictEl) {
      verdictEl.style.color = "var(--text-main)";
      verdictEl.textContent = "No Resume Uploaded Yet";
    }
    if (summaryEl) {
      summaryEl.textContent = "Upload or drag your latest resume (.pdf or .docx) on the right. Our deterministic Python ATS engine will extract the text, compute your category score, and save it in MongoDB.";
    }
    if (subtitleEl) {
      subtitleEl.innerHTML = `<span><i class="fa-solid fa-circle-info"></i> No file analyzed yet</span>`;
    }
    if (lastScanEl) {
      lastScanEl.innerHTML = `<i class="fa-regular fa-clock"></i> Never analyzed`;
    }
    if (insightsText) {
      insightsText.textContent = "Upload your resume (.pdf or .docx) to see deterministic strengths, keyword matches, and improvement suggestions.";
    }

    this.updateBar("formatting", 0);
    this.updateBar("keywords", 0);
    this.updateBar("experience", 0);
    this.updateBar("contact", 0);
  },

  async refreshAtsScore() {
    await this.loadAtsScoreAndResume();
    App.showToast("ATS score synchronized with MongoDB!", "info");
  },

  setupDropzone() {
    const dropzone = document.getElementById("resume-dropzone");
    if (!dropzone) return;

    ["dragenter", "dragover"].forEach(ev => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add("drag-active");
      });
    });

    ["dragleave", "drop"].forEach(ev => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove("drag-active");
      });
    });

    dropzone.addEventListener("drop", (e) => {
      const dt = e.dataTransfer;
      if (dt && dt.files && dt.files.length > 0) {
        this.processSelectedFile(dt.files[0]);
      }
    });
  },

  handleFileSelect(event) {
    const files = event.target.files;
    if (files && files.length > 0) {
      this.processSelectedFile(files[0]);
    }
  },

  processSelectedFile(file) {
    if (!file) return;

    const ext = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "docx"].includes(ext)) {
      App.showToast("Please upload a valid .pdf or .docx document file.", "error");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      App.showToast("File size exceeds 20MB limit.", "error");
      return;
    }

    this.selectedResumeFile = file;

    const infoBox = document.getElementById("selected-file-info");
    const nameEl = document.getElementById("selected-filename");
    const sizeEl = document.getElementById("selected-filesize");
    const iconEl = document.getElementById("selected-file-icon");

    if (nameEl) nameEl.textContent = file.name;
    if (sizeEl) {
      const sizeStr = file.size > 1024 * 1024 
        ? (file.size / (1024 * 1024)).toFixed(2) + " MB" 
        : Math.round(file.size / 1024) + " KB";
      sizeEl.textContent = `${sizeStr} • Ready to scan`;
    }
    if (iconEl) {
      iconEl.className = ext === "pdf" ? "fa-solid fa-file-pdf text-rose" : "fa-solid fa-file-word text-blue";
    }
    if (infoBox) infoBox.style.display = "flex";
  },

  clearSelectedFile(event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.selectedResumeFile = null;
    const fileInput = document.getElementById("dashboard-resume-file");
    if (fileInput) fileInput.value = "";
    const infoBox = document.getElementById("selected-file-info");
    if (infoBox) infoBox.style.display = "none";
  },

  async uploadAndScanResume() {
    const fileInput = document.getElementById("dashboard-resume-file");
    const file = this.selectedResumeFile || (fileInput?.files ? fileInput.files[0] : null);

    if (!file) {
      App.showToast("Please select or drop a PDF or DOCX resume to upload.", "warning");
      if (fileInput) fileInput.click();
      return;
    }

    const btn = document.getElementById("btn-upload-resume");
    const origHtml = btn ? btn.innerHTML : "";

    try {
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Running Python ATS Engine...`;
      }

      const formData = new FormData();
      formData.append("resume", file);

      const targetJd = document.getElementById("dashboard-target-jd")?.value;
      if (targetJd && targetJd.trim()) {
        formData.append("jobDescription", targetJd.trim());
      }

      const res = await API.upload("/ats/analyze", formData);

      if (!res.success) {
        throw new Error(res.message || "Failed to analyze resume document");
      }

      const analysis = res.data?.analysis || res.data;
      const score = Math.round(analysis.atsScore || analysis.score || 0);

      if (this.user) {
        this.user.atsScore = score;
      }

      this.renderAtsAnalysis(analysis);
      this.clearSelectedFile();

      App.showToast(`Resume scanned! Real ATS Score: ${score}/100. Saved to MongoDB.`, "success");

      // Scroll smoothly to score card
      const scoreCard = document.getElementById("ats-console-section");
      if (scoreCard) {
        scoreCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }

    } catch (err) {
      console.error("Resume ATS upload error:", err);
      App.showToast(`ATS Scan Error: ${err.message}`, "error");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml || `<i class="fa-solid fa-bolt"></i> Upload & Calculate Real ATS Score`;
      }
    }
  },

  async loadEnrollments() {
    const container = document.getElementById("enrolled-courses-list");
    const enrolledCountEl = document.getElementById("stat-enrolled-count");
    const completedCountEl = document.getElementById("stat-completed-count");
    if (!container) return;

    try {
      container.innerHTML = `
        <div style="text-align: center; padding: 36px; color: var(--text-dim);">
          <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.4rem; color: var(--blue-500); margin-bottom: 8px; display: block;"></i>
          Fetching your enrolled curriculum...
        </div>
      `;

      const res = await API.get("/enrollments/my");
      this.enrollments = res.data.enrollments || [];

      if (enrolledCountEl) enrolledCountEl.textContent = this.enrollments.length;

      const completed = this.enrollments.filter(e => (e.progress || 0) >= 100);
      if (completedCountEl) completedCountEl.textContent = completed.length;

      // Professional Empty State
      if (this.enrollments.length === 0) {
        container.innerHTML = `
          <div class="glass-card empty-state-card">
            <div class="empty-state-icon-box">
              <i class="fa-solid fa-graduation-cap"></i>
            </div>
            <h4 class="empty-state-title">You haven't enrolled in any courses yet</h4>
            <p class="empty-state-desc">
              Explore our comprehensive full-stack and systems engineering curriculum to accelerate your tech career.
            </p>
            <a href="courses.html" class="btn btn-primary">
              <i class="fa-solid fa-compass"></i> Browse Available Courses
            </a>
          </div>
        `;
        return;
      }

      // Render Real Enrolled Courses
      container.innerHTML = this.enrollments.map((e) => {
        const c = e.course;
        if (!c) return "";

        const progress = Math.min(100, Math.max(0, e.progress || 0));
        const isCompleted = progress >= 100;

        return `
          <div class="glass-card enrolled-course-item">
            <img src="${c.thumbnail}" class="enrolled-course-thumb" alt="${c.title}" onerror="this.src='https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=400&q=80'">
            
            <div style="flex: 1; min-width: 220px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; gap: 8px;">
                <span class="badge badge-blue">${c.category}</span>
                <span class="badge ${isCompleted ? 'badge-emerald' : 'badge-indigo'}">
                  ${isCompleted ? '<i class="fa-solid fa-check"></i> Completed' : `${progress}% In Progress`}
                </span>
              </div>

              <h4 style="font-size: 1.05rem; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">${c.title}</h4>
              <div style="font-size: 0.8rem; color: var(--text-muted);">${c.instructor} • ${c.duration}</div>
              
              <div style="margin-top: 12px;">
                <div style="display: flex; justify-content: space-between; font-size: 0.78rem; font-weight: 600; margin-bottom: 4px;">
                  <span style="color: var(--text-dim);">Curriculum Progress</span>
                  <span style="color: var(--blue-400);">${progress}%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-bar-fill" style="width: ${progress}%;"></div>
                </div>
              </div>
            </div>

            <div style="display: flex; gap: 8px; align-items: center;">
              ${!isCompleted ? `
                <button class="btn btn-secondary btn-sm" onclick="StudentDashboard.advanceProgress('${e._id}', ${progress})" title="Simulate completing lessons">
                  <i class="fa-solid fa-circle-plus"></i> +25% Progress
                </button>
              ` : `
                <span style="font-size: 0.8rem; color: var(--accent-emerald); font-weight: 600;"><i class="fa-solid fa-medal"></i> Mastered</span>
              `}
              <button class="btn btn-primary btn-sm" onclick="StudentDashboard.viewCourseDetails('${c._id}')">
                <i class="fa-solid fa-book-open"></i> Syllabus
              </button>
            </div>
          </div>
        `;
      }).join("");

    } catch (error) {
      console.error("Failed to load enrollments:", error);
      container.innerHTML = `<div style="color: var(--accent-rose); padding: 24px; text-align: center;">Unable to load enrolled courses: ${error.message}</div>`;
    }
  },

  async loadAvailableCourses() {
    const grid = document.getElementById("available-courses-grid");
    if (!grid) return;

    try {
      const res = await API.get("/courses");
      const all = res.data.courses || [];
      // Show only published courses that the student isn't already enrolled in (or up to 4)
      const enrolledIds = this.enrollments.map(e => e.course?._id || e.course);
      
      this.availableCourses = all;
      const previewCourses = all.slice(0, 4);

      if (previewCourses.length === 0) {
        grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-dim); padding: 30px;">No platform courses available.</div>`;
        return;
      }

      grid.innerHTML = previewCourses.map((c) => {
        const isEnrolled = enrolledIds.some(id => id && id.toString() === c._id.toString());

        return `
          <div class="course-card">
            <img src="${c.thumbnail}" class="course-thumb" alt="${c.title}" onerror="this.src='https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80'">
            <div class="course-body">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <span class="badge badge-blue">${c.category}</span>
                <span class="badge badge-indigo">${c.difficulty}</span>
              </div>
              <h4 class="course-title">${c.title}</h4>
              <p style="font-size: 0.82rem; color: var(--text-muted); line-height: 1.45; margin-bottom: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                ${c.description}
              </p>

              <div class="course-meta">
                <span><i class="fa-solid fa-chalkboard-user" style="color: var(--blue-500); margin-right: 4px;"></i> ${c.instructor}</span>
                <span><i class="fa-regular fa-clock" style="margin-right: 4px;"></i> ${c.duration}</span>
              </div>

              <div style="margin-top: 14px; display: flex; gap: 8px;">
                <button class="btn ${isEnrolled ? 'btn-secondary' : 'btn-primary'} btn-sm" style="flex: 1;" onclick="${isEnrolled ? `StudentDashboard.viewCourseDetails('${c._id}')` : `StudentDashboard.enroll('${c._id}')`}">
                  <i class="fa-solid ${isEnrolled ? 'fa-check' : 'fa-plus'}"></i> ${isEnrolled ? 'Enrolled' : 'Enroll Now'}
                </button>
                <button class="btn btn-secondary btn-sm" onclick="StudentDashboard.viewCourseDetails('${c._id}')" title="View Syllabus">
                  <i class="fa-solid fa-circle-info"></i>
                </button>
              </div>
            </div>
          </div>
        `;
      }).join("");

    } catch (err) {
      console.error("Failed to load available courses:", err);
    }
  },

  async enroll(courseId) {
    try {
      const res = await API.post("/enrollments", { courseId });
      App.showToast(res.message || "Enrolled successfully!", "success");
      await this.loadEnrollments();
      await this.loadAvailableCourses();
    } catch (error) {
      App.showToast("Failed to enroll: " + error.message, "error");
    }
  },

  async advanceProgress(enrollmentId, currentProgress) {
    try {
      const nextProgress = Math.min(100, currentProgress + 25);
      await API.patch(`/enrollments/${enrollmentId}/progress`, { progress: nextProgress });
      App.showToast(`Learning progress updated to ${nextProgress}%!`, "success");
      await this.loadEnrollments();
    } catch (error) {
      App.showToast("Failed to update progress: " + error.message, "error");
    }
  },

  viewCourseDetails(courseId) {
    const course = this.availableCourses.find(c => c._id === courseId) || 
      this.enrollments.find(e => e.course?._id === courseId)?.course;

    if (!course) return;

    const modalTitle = document.getElementById("modal-course-title");
    const modalBody = document.getElementById("modal-course-body");
    const modal = document.getElementById("course-details-modal");

    if (modalTitle) modalTitle.textContent = course.title;
    if (modalBody) {
      const modules = course.modules || [];
      modalBody.innerHTML = `
        <div style="margin-bottom: 16px;">
          <div style="display: flex; gap: 8px; margin-bottom: 8px;">
            <span class="badge badge-blue">${course.category}</span>
            <span class="badge badge-indigo">${course.difficulty}</span>
            <span class="badge badge-emerald"><i class="fa-regular fa-clock"></i> ${course.duration}</span>
          </div>
          <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.5;">${course.description}</p>
          <div style="font-size: 0.82rem; color: var(--blue-400); margin-top: 6px;">
            <strong>Instructor:</strong> ${course.instructor} (${course.instructorRole || 'Lead Instructor'})
          </div>
        </div>

        <h4 style="font-size: 0.95rem; font-weight: 700; margin-bottom: 10px; color: var(--text-main);">
          <i class="fa-solid fa-list-check" style="color: var(--blue-500); margin-right: 6px;"></i> Curriculum Modules (${modules.length})
        </h4>

        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${modules.length === 0 ? '<div style="color: var(--text-dim); font-size: 0.85rem;">No modules registered yet.</div>' : 
            modules.map((m, idx) => `
              <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--card-border); border-radius: var(--radius-sm); padding: 12px;">
                <div style="font-weight: 700; font-size: 0.9rem; color: var(--text-main); margin-bottom: 6px;">
                  Module ${idx + 1}: ${m.title}
                </div>
                <div style="padding-left: 12px; display: flex; flex-direction: column; gap: 4px;">
                  ${(m.lessons || []).map(l => `
                    <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; justify-content: space-between;">
                      <span><i class="fa-solid fa-circle-play" style="color: var(--blue-400); margin-right: 6px;"></i> ${l.title}</span>
                      <span style="color: var(--text-dim); font-size: 0.74rem;">${l.duration}</span>
                    </div>
                  `).join("")}
                </div>
              </div>
            `).join("")
          }
        </div>
      `;
    }

    if (modal) modal.classList.add("active");
  },

  closeModal() {
    const modal = document.getElementById("course-details-modal");
    if (modal) modal.classList.remove("active");
  },

  async loadStudyMaterials() {
    const container = document.getElementById("dashboard-materials-grid");
    if (!container) return;

    try {
      const res = await API.get("/materials");
      const list = (res.data.materials || []).slice(0, 4);

      if (list.length === 0) {
        container.innerHTML = `
          <div style="grid-column: 1/-1; text-align: center; padding: 24px; color: var(--text-dim); background: var(--bg-card); border-radius: var(--radius-md); border: 1px dashed var(--card-border);">
            <i class="fa-solid fa-folder-open" style="font-size: 1.8rem; margin-bottom: 8px; display: block; color: var(--accent-amber);"></i>
            No study materials uploaded yet. Check back soon!
          </div>
        `;
        return;
      }

      container.innerHTML = list
        .map((item) => {
          const isPdf = (item.fileType || "").toLowerCase() === "pdf";
          const iconCls = isPdf ? "color: var(--accent-rose);" : "color: var(--blue-400);";
          const icon = isPdf ? "fa-solid fa-file-pdf" : "fa-solid fa-file-lines";
          const fileSizeStr = item.fileSize > 1024 * 1024 
            ? (item.fileSize / (1024 * 1024)).toFixed(1) + " MB" 
            : Math.round(item.fileSize / 1024) + " KB";

          return `
            <div class="glass-card" style="padding: 18px; display: flex; flex-direction: column; justify-content: space-between; transition: var(--transition-medium); border: 1px solid var(--card-border);">
              <div>
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                  <div style="font-size: 1.6rem; ${iconCls}">
                    <i class="${icon}"></i>
                  </div>
                  <span class="badge badge-cyan" style="font-size: 0.72rem;">${item.category || "General"}</span>
                </div>
                
                <h4 style="font-size: 0.98rem; font-weight: 700; color: var(--text-main); margin-bottom: 6px; line-height: 1.35;">
                  ${item.title}
                </h4>
                <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4; margin-bottom: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                  ${item.description || "Faculty revision notes and study guide."}
                </p>
              </div>

              <div style="border-top: 1px solid var(--card-border); padding-top: 12px; display: flex; justify-content: space-between; align-items: center;">
                <div style="font-size: 0.74rem; color: var(--text-dim);">
                  <strong>${fileSizeStr}</strong> &bull; <i class="fa-solid fa-download"></i> ${item.downloadsCount || 0}
                </div>
                <div style="display: flex; gap: 6px;">
                  <a href="${item.fileUrl}" target="_blank" class="action-icon-btn" title="Preview Online">
                    <i class="fa-solid fa-eye"></i>
                  </a>
                  <a href="/api/materials/${item._id}/download" class="btn btn-primary btn-sm" style="padding: 4px 10px; font-size: 0.75rem;" title="Download File">
                    <i class="fa-solid fa-download"></i> Download
                  </a>
                </div>
              </div>
            </div>
          `;
        })
        .join("");
    } catch (err) {
      console.warn("Failed to load dashboard study materials:", err.message);
    }
  }
};

window.StudentDashboard = StudentDashboard;

document.addEventListener("DOMContentLoaded", () => {
  StudentDashboard.init();
});
