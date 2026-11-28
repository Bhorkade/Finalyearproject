/**
 * Student Management Module (Owner View)
 * Displays all student accounts from MongoDB with real enrollment counts, login counts, and status toggling
 */

const StudentsManager = {
  students: [],

  async init() {
    const user = await Auth.requireOwner();
    if (!user) return;

    Auth.renderNavigation("owner", "students");
    Auth.updateSidebarUI(user);

    this.setupFilters();
    await this.loadStudents();

    // Check if a specific student ID was passed via query parameter (e.g. from dashboard)
    const urlParams = new URLSearchParams(window.location.search);
    const targetStudentId = urlParams.get("id");
    if (targetStudentId) {
      await this.viewDetails(targetStudentId);
    }
  },

  async loadStudents() {
    const tbody = document.getElementById("students-table-body");
    if (!tbody) return;

    try {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-dim);">
            <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 1.5rem; color: var(--accent-blue); margin-bottom: 10px; display: block;"></i>
            Fetching student registry from MongoDB...
          </td>
        </tr>
      `;

      const res = await API.get("/admin/students");
      this.students = res.data.students || [];

      const counterBadge = document.getElementById("total-students-count");
      if (counterBadge) counterBadge.textContent = `${this.students.length} Total`;

      this.renderTable(this.students);
    } catch (error) {
      console.error("Failed to load students:", error);
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; color: var(--accent-rose); padding: 32px;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.8rem; margin-bottom: 8px; display: block;"></i>
            Failed to load students: ${error.message}
          </td>
        </tr>
      `;
    }
  },

  renderTable(list) {
    const tbody = document.getElementById("students-table-body");
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 48px 20px; color: var(--text-dim);">
            <i class="fa-solid fa-user-slash" style="font-size: 2.2rem; color: var(--text-dim); margin-bottom: 12px; display: block;"></i>
            <div style="font-weight: 600; font-size: 1rem; color: var(--text-muted); margin-bottom: 4px;">No students found</div>
            <div style="font-size: 0.85rem;">Registered student accounts will automatically appear here.</div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map((s) => {
      const regDate = new Date(s.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
      const lastLogin = s.lastLogin ? new Date(s.lastLogin).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Never";
      const lastActivity = s.lastActivity ? formatTimeAgo(new Date(s.lastActivity)) : "Inactive";
      const isOnline = s.isOnline;
      const defaultAvatar = Auth.getDefaultAvatar(s.name);

      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 12px;">
              <div style="position: relative;">
                <img src="${s.avatar || defaultAvatar}" style="width: 38px; height: 38px; border-radius: var(--radius-full); object-fit: cover; border: 1px solid var(--card-border);" alt="Avatar" onerror="this.src='${defaultAvatar}'">
                ${isOnline ? '<span class="pulsing-dot" style="position: absolute; bottom: 0; right: 0;" title="Active Online Session"></span>' : ''}
              </div>
              <div>
                <div style="font-weight: 600; font-size: 0.92rem; color: var(--text-main);">${s.name}</div>
                <div style="font-size: 0.78rem; color: var(--text-dim);">${s.targetRole || 'Software Engineer'}</div>
              </div>
            </div>
          </td>
          <td><code class="font-mono" style="font-size: 0.82rem; color: var(--text-muted);">${s.email}</code></td>
          <td style="font-size: 0.85rem; color: var(--text-muted);">${regDate}</td>
          <td style="font-size: 0.82rem; color: var(--text-muted);">${lastLogin}</td>
          <td><span class="badge badge-indigo">${s.loginCount || 0} logins</span></td>
          <td style="font-size: 0.82rem; color: var(--text-muted);">${lastActivity}</td>
          <td>
            <span class="badge ${s.status === 'active' ? 'badge-emerald' : 'badge-rose'}">
              ${(s.status || 'active').toUpperCase()}
            </span>
          </td>
          <td>
            <div style="display: flex; gap: 6px;">
              <button class="btn btn-secondary btn-sm" onclick="StudentsManager.viewDetails('${s._id}')" title="View Enrolled Courses">
                <i class="fa-solid fa-eye"></i> Details (${s.enrollmentCount || 0})
              </button>
              <button class="btn ${s.status === 'active' ? 'btn-danger' : 'btn-success'} btn-sm" onclick="StudentsManager.toggleStatus('${s._id}', '${s.status}')" title="Toggle Account Status">
                <i class="fa-solid ${s.status === 'active' ? 'fa-ban' : 'fa-check'}"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  },

  async toggleStatus(studentId, currentStatus) {
    const nextStatus = currentStatus === "active" ? "suspended" : "active";
    const confirmMsg = `Are you sure you want to change student status to ${nextStatus.toUpperCase()}?`;
    if (!confirm(confirmMsg)) return;

    try {
      await API.patch(`/admin/students/${studentId}/status`, { status: nextStatus });
      App.showToast(`Student status updated to ${nextStatus.toUpperCase()}!`, "success");
      await this.loadStudents();
    } catch (error) {
      App.showToast("Failed to update student status: " + error.message, "error");
    }
  },

  async viewDetails(studentId) {
    try {
      const modalOverlay = document.getElementById("student-details-modal");
      const modalTitle = document.getElementById("student-detail-title");
      const modalBody = document.getElementById("student-detail-body");

      if (modalOverlay) {
        modalOverlay.style.display = "flex";
        modalOverlay.classList.add("active");
      }
      if (modalBody) {
        modalBody.innerHTML = `
          <div style="text-align: center; padding: 40px; color: var(--text-dim);">
            <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.8rem; color: var(--blue-500); margin-bottom: 12px; display: block;"></i>
            Loading candidate profile, enrolled courses, and performance...
          </div>
        `;
      }

      const res = await API.get(`/admin/students/${studentId}`);
      if (!res.success) throw new Error(res.message);

      const { student, enrollments, loginHistory, testSubmissions } = res.data;
      const defaultAvatar = Auth.getDefaultAvatar(student.name);

      if (modalTitle) {
        modalTitle.textContent = `${student.name} — Candidate Profile`;
      }

      const regDate = student.createdAt ? new Date(student.createdAt).toLocaleDateString(undefined, {
        month: "short", day: "numeric", year: "numeric"
      }) : "Recently";
      const lastLoginStr = student.lastLogin ? new Date(student.lastLogin).toLocaleString(undefined, {
        month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
      }) : "Never";

      const skillsList = student.skills && Array.isArray(student.skills) && student.skills.length > 0
        ? student.skills
        : ["JavaScript", "Problem Solving", "Web Architecture"];

      const fallbackThumb = "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80";

      if (modalBody) {
        modalBody.innerHTML = `
          <!-- Candidate Header -->
          <div class="candidate-header-box">
            <img src="${student.avatar || defaultAvatar}" class="candidate-avatar-lg" alt="Avatar" onerror="this.src='${defaultAvatar}'">
            <div style="flex: 1;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 8px;">
                <div>
                  <h3 style="font-size: 1.3rem; font-weight: 800; color: var(--text-main); margin-bottom: 2px;">${student.name}</h3>
                  <div style="font-size: 0.88rem; font-weight: 600; color: var(--blue-500);"><i class="fa-solid fa-briefcase" style="margin-right: 6px;"></i>${student.targetRole || 'Software Engineer Candidate'}</div>
                </div>
                <span class="badge ${student.status === 'active' ? 'badge-emerald' : 'badge-rose'}" style="font-weight: 700; font-size: 0.8rem;">
                  <i class="fa-solid ${student.status === 'active' ? 'fa-circle-check' : 'fa-ban'}"></i> ${(student.status || 'active').toUpperCase()}
                </span>
              </div>
              
              <div style="display: flex; gap: 14px; margin-top: 10px; font-size: 0.82rem; color: var(--text-muted); flex-wrap: wrap;">
                <span><i class="fa-regular fa-envelope" style="margin-right: 4px; color: var(--text-dim);"></i> ${student.email}</span>
                ${student.phone ? `<span><i class="fa-solid fa-phone" style="margin-right: 4px; color: var(--text-dim);"></i> ${student.phone}</span>` : ''}
                ${student.location ? `<span><i class="fa-solid fa-location-dot" style="margin-right: 4px; color: var(--text-dim);"></i> ${student.location}</span>` : ''}
              </div>

              <!-- Quick Badges -->
              <div style="display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap;">
                ${student.atsScore ? `<span class="badge badge-cyan" style="font-weight: 700;"><i class="fa-solid fa-file-invoice"></i> ATS Score: ${student.atsScore}/100</span>` : `<span class="badge" style="background: rgba(148, 163, 184, 0.15); color: var(--text-dim); font-weight: 700;"><i class="fa-solid fa-file-circle-xmark"></i> Resume Not Scanned</span>`}
                <span class="badge badge-amber" style="font-weight: 700;"><i class="fa-solid fa-fire"></i> ${student.streak || 1} Day Streak</span>
                <span class="badge" style="background: rgba(139, 92, 246, 0.1); color: #8b5cf6; font-weight: 700;"><i class="fa-solid fa-bolt"></i> ${student.xp || 100} XP</span>
              </div>
            </div>
          </div>

          <!-- Bio & Skills -->
          ${student.bio ? `
            <div style="margin-bottom: 16px;">
              <div class="candidate-meta-label">Candidate Bio</div>
              <p style="font-size: 0.86rem; color: var(--text-muted); line-height: 1.5; background: var(--bg-main); padding: 10px 14px; border-radius: var(--radius-sm); border: 1px solid var(--card-border);">${student.bio}</p>
            </div>
          ` : ''}

          <div style="margin-bottom: 20px;">
            <div class="candidate-meta-label">Technical Skills & Competencies</div>
            <div class="skill-chips-wrap">
              ${skillsList.map(skill => `<span class="skill-chip"><i class="fa-solid fa-check" style="font-size: 0.65rem; margin-right: 4px;"></i>${skill}</span>`).join('')}
            </div>
          </div>

          <!-- Enrolled Courses Section -->
          <div style="margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <div style="font-weight: 700; font-size: 0.98rem; color: var(--text-main); display: flex; align-items: center; gap: 8px;">
                <i class="fa-solid fa-graduation-cap" style="color: var(--blue-500);"></i>
                <span>Enrolled Courses (${(enrollments || []).length})</span>
              </div>
              <span style="font-size: 0.78rem; color: var(--text-dim);">Live MongoDB Progress</span>
            </div>

            ${(!enrollments || enrollments.length === 0) ? `
              <div style="padding: 20px; text-align: center; color: var(--text-dim); background: var(--bg-main); border-radius: var(--radius-md); border: 1.5px dashed var(--card-border); font-size: 0.85rem;">
                <i class="fa-solid fa-book-open" style="font-size: 1.5rem; margin-bottom: 6px; display: block; opacity: 0.5;"></i>
                No courses enrolled yet by this candidate.
              </div>
            ` : enrollments.map(e => {
              const c = e.course || {};
              const progress = e.progress !== undefined ? e.progress : 0;
              const isCompleted = progress >= 100;
              const cThumb = c.thumbnail || fallbackThumb;

              return `
                <div class="enrolled-course-row">
                  <img src="${cThumb}" class="course-thumb-box" alt="Course" onerror="this.src='${fallbackThumb}'">
                  <div style="flex: 1; min-width: 0;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 4px;">
                      <div style="font-weight: 700; font-size: 0.9rem; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${c.title || 'Course Masterclass'}
                      </div>
                      <span class="badge ${isCompleted ? 'badge-emerald' : 'badge-blue'}" style="font-size: 0.72rem; font-weight: 700;">
                        ${isCompleted ? 'COMPLETED' : 'IN PROGRESS'}
                      </span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-dim); margin-bottom: 4px;">
                      <span>${c.category || 'Development'} • ${c.duration || '20 Hours'}</span>
                      <strong style="color: ${isCompleted ? 'var(--accent-emerald)' : 'var(--blue-500)'};">${progress}% Complete</strong>
                    </div>
                    <div class="progress-track">
                      <div class="progress-bar-fill" style="width: ${progress}%; background: ${isCompleted ? '#10b981' : 'var(--blue-500)'};"></div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Assessment Submissions Section -->
          ${testSubmissions && testSubmissions.length > 0 ? `
            <div style="margin-bottom: 24px;">
              <div style="font-weight: 700; font-size: 0.98rem; color: var(--text-main); margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                <i class="fa-solid fa-list-check" style="color: var(--accent-emerald);"></i>
                <span>Assessment & Test Submissions (${testSubmissions.length})</span>
              </div>
              <div style="display: flex; flex-direction: column; gap: 8px;">
                ${testSubmissions.map(t => `
                  <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: var(--bg-main); border: 1px solid var(--card-border); border-radius: var(--radius-sm);">
                    <div>
                      <div style="font-weight: 700; font-size: 0.88rem; color: var(--text-main);">${t.test_title || 'Assessment'}</div>
                      <div style="font-size: 0.75rem; color: var(--text-dim);">${t.category || 'General'} • Attempted ${t.submitted_at ? new Date(t.submitted_at).toLocaleDateString() : 'Recently'}</div>
                    </div>
                    <div style="text-align: right;">
                      <div style="font-weight: 800; font-size: 0.92rem; color: ${t.passed ? '#10b981' : '#ef4444'};">${t.score} / ${t.total_marks} (${t.percentage}%)</div>
                      <span class="badge ${t.passed ? 'badge-emerald' : 'badge-rose'}" style="font-size: 0.68rem; font-weight: 700;">${t.passed ? 'PASSED' : 'NEEDS WORK'}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <!-- Metadata Strip -->
          <div style="display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--text-dim); border-top: 1px solid var(--card-border); padding-top: 12px;">
            <span><i class="fa-regular fa-calendar"></i> Registered: ${regDate}</span>
            <span><i class="fa-regular fa-clock"></i> Last Login: ${lastLoginStr} (${student.loginCount || 0} total logins)</span>
          </div>
        `;
      }

    } catch (error) {
      console.error("Failed to load student details:", error);
      App.showToast("Failed to fetch student details: " + error.message, "error");
      this.closeModal();
    }
  },

  closeModal() {
    const modalOverlay = document.getElementById("student-details-modal");
    if (modalOverlay) {
      modalOverlay.style.display = "none";
      modalOverlay.classList.remove("active");
    }
  },

  setupFilters() {
    const searchInput = document.getElementById("student-search-input");
    const statusSelect = document.getElementById("student-status-select");

    const applyFilter = () => {
      const q = (searchInput?.value || "").toLowerCase().trim();
      const status = statusSelect?.value || "All";

      const filtered = this.students.filter((s) => {
        const matchesQuery = (s.name || "").toLowerCase().includes(q) || (s.email || "").toLowerCase().includes(q) || ((s.targetRole || "")).toLowerCase().includes(q);
        const matchesStatus = status === "All" || s.status === status;
        return matchesQuery && matchesStatus;
      });

      this.renderTable(filtered);
    };

    if (searchInput) searchInput.addEventListener("input", applyFilter);
    if (statusSelect) statusSelect.addEventListener("change", applyFilter);
  }
};

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return "Active now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString();
}

window.StudentsManager = StudentsManager;

document.addEventListener("DOMContentLoaded", () => {
  StudentsManager.init();
});
