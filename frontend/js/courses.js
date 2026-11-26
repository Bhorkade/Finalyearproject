/**
 * Courses Catalog & Enrollment Module
 * Fetches published courses from MongoDB and handles student enrollments
 */

const CoursesCatalog = {
  allCourses: [],
  selectedCategory: "All",
  myEnrollmentCourseIds: [],

  async init() {
    const user = await Auth.requireStudent();
    if (!user) return;

    Auth.renderNavigation("student", "courses");
    Auth.updateSidebarUI(user);

    this.setupFilters();
    this.setupSearch();
    await this.loadCourses();
  },

  async loadCourses() {
    const container = document.getElementById("courses-grid");
    if (!container) return;

    try {
      container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 48px 20px; color: var(--text-dim);">
          <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 1.8rem; color: var(--accent-blue); margin-bottom: 12px; display: block;"></i>
          Loading course catalog...
        </div>
      `;

      const res = await API.get("/courses");
      this.allCourses = res.data.courses || [];

      // Check current student enrollments if logged in
      this.myEnrollmentCourseIds = [];
      const user = Auth.getUser();
      if (user && user.role === "student") {
        try {
          const enrRes = await API.get("/enrollments/my");
          this.myEnrollmentCourseIds = (enrRes.data.enrollments || []).map((e) => {
            return (e.course?._id || e.course || "").toString();
          });
        } catch {
          // ignore enrollment fetch errors
        }
      }

      this.renderCourses();
    } catch (error) {
      console.error("Failed to load courses:", error);
      container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px 20px; color: var(--accent-rose);">
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem; margin-bottom: 12px; display: block;"></i>
          Failed to load courses: ${error.message}
        </div>
      `;
    }
  },

  renderCourses() {
    const container = document.getElementById("courses-grid");
    if (!container) return;

    const filtered = this.allCourses.filter((c) => {
      if (this.selectedCategory === "All") return true;
      return c.category === this.selectedCategory;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state-card" style="grid-column: 1/-1;">
          <div class="empty-icon"><i class="fa-solid fa-graduation-cap"></i></div>
          <h3 class="empty-title">No Courses Available</h3>
          <p class="empty-desc">${this.selectedCategory === "All" ? "No courses are currently published in the catalog." : `No courses found under "${this.selectedCategory}".`}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map((c) => {
      const isEnrolled = this.myEnrollmentCourseIds.some((id) => id === (c._id || "").toString());
      const fallbackThumb = "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80";
      const thumb = c.thumbnail || fallbackThumb;
      const modulesCount = Array.isArray(c.modules) ? c.modules.length : 0;

      return `
        <div class="glass-card course-card">
          <img src="${thumb}" class="course-thumb" alt="${c.title}" onerror="this.src='${fallbackThumb}'">
          <div class="course-body">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <span class="badge badge-cyan">${c.category}</span>
              <span class="badge badge-indigo">${c.difficulty || "All Levels"}</span>
            </div>
            
            <h3 class="course-title" onclick="CoursesCatalog.viewDetails('${c._id}')" style="cursor: pointer;" title="View Syllabus">${c.title}</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 14px; line-height: 1.5; flex: 1;">${c.description}</p>
            
            ${c.tags && c.tags.length > 0 ? `
              <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px;">
                ${c.tags.slice(0, 3).map((t) => `<span class="badge" style="background: rgba(255,255,255,0.04); color: var(--text-dim); font-size: 0.72rem;">#${t}</span>`).join("")}
              </div>
            ` : ""}

            <div class="course-meta">
              <div style="font-size: 0.82rem; color: var(--text-muted);">
                <i class="fa-regular fa-user" style="margin-right: 4px; color: var(--accent-blue);"></i> ${c.instructor || "HireReady Faculty"}
              </div>
              <div style="display: flex; gap: 12px; font-size: 0.8rem; color: var(--text-dim);">
                <span><i class="fa-regular fa-clock"></i> ${c.duration || "Self-Paced"}</span>
                ${modulesCount > 0 ? `<span><i class="fa-solid fa-list-ol"></i> ${modulesCount} Mod</span>` : ""}
              </div>
            </div>

            <div style="margin-top: 16px; display: flex; gap: 10px;">
              <button class="btn ${isEnrolled ? 'btn-secondary' : 'btn-primary'} btn-sm" style="flex: 1;" onclick="CoursesCatalog.handleEnroll('${c._id}', '${escapeQuotes(c.title)}')">
                <i class="fa-solid ${isEnrolled ? 'fa-circle-check' : 'fa-graduation-cap'}"></i> ${isEnrolled ? 'Enrolled' : 'Enroll Now'}
              </button>
              <button class="btn btn-secondary btn-sm" onclick="CoursesCatalog.viewDetails('${c._id}')" title="View Syllabus Modules">
                <i class="fa-solid fa-circle-info"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  },

  async handleEnroll(courseId, courseTitle) {
    const user = Auth.getUser();
    if (!user) {
      App.showToast("Please sign in or create an account to enroll.", "info");
      setTimeout(() => {
        window.location.href = "login.html";
      }, 1000);
      return;
    }

    if (user.role === "owner") {
      App.showToast("Platform owners manage courses via Course CMS.", "info");
      return;
    }

    try {
      const res = await API.post("/enrollments", { courseId });
      App.showToast(res.message || `Successfully enrolled in ${courseTitle}!`, "success");
      await this.loadCourses();
    } catch (error) {
      App.showToast("Enrollment: " + error.message, "error");
    }
  },

  viewDetails(courseId) {
    const course = this.allCourses.find((c) => (c._id || "").toString() === courseId.toString());
    if (!course) return;

    const modalTitle = document.getElementById("course-modal-title");
    const modalDesc = document.getElementById("course-modal-desc");
    const modalModules = document.getElementById("course-modal-modules");
    const modalOverlay = document.getElementById("course-details-modal");

    if (modalTitle) modalTitle.textContent = course.title;
    if (modalDesc) modalDesc.textContent = course.description;

    if (modalModules) {
      const modules = course.modules || [];
      if (modules.length === 0) {
        modalModules.innerHTML = `
          <div style="padding: 20px; text-align: center; color: var(--text-dim); background: var(--bg-surface); border-radius: var(--radius-sm); border: 1px solid var(--card-border);">
            <i class="fa-regular fa-folder-open" style="font-size: 1.5rem; margin-bottom: 8px; display: block;"></i>
            Detailed lesson modules will be available inside the learning room upon enrollment.
          </div>
        `;
      } else {
        modalModules.innerHTML = modules.map((m, idx) => `
          <div style="margin-bottom: 12px; padding: 12px 14px; background: var(--bg-surface); border-radius: var(--radius-sm); border: 1px solid var(--card-border);">
            <div style="font-weight: 600; font-size: 0.9rem; color: var(--text-main); display: flex; justify-content: space-between;">
              <span>Module ${idx + 1}: ${m.title}</span>
              <span style="font-size: 0.78rem; color: var(--text-dim);">${(m.lessons || []).length} lessons</span>
            </div>
            ${(m.lessons && m.lessons.length > 0) ? `
              <div style="margin-left: 8px; margin-top: 8px; font-size: 0.82rem; color: var(--text-muted); display: flex; flex-direction: column; gap: 4px;">
                ${m.lessons.map((l) => `
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span><i class="fa-regular fa-circle-play" style="color: var(--accent-blue); margin-right: 6px; font-size: 0.75rem;"></i>${l.title}</span>
                    <span style="font-size: 0.75rem; color: var(--text-dim);">${l.duration || "15 mins"}</span>
                  </div>
                `).join("")}
              </div>
            ` : ""}
          </div>
        `).join("");
      }
    }

    if (modalOverlay) modalOverlay.classList.add("active");
  },

  closeModal() {
    const modalOverlay = document.getElementById("course-details-modal");
    if (modalOverlay) modalOverlay.classList.remove("active");
  },

  setupFilters() {
    document.querySelectorAll(".tab-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.selectedCategory = btn.getAttribute("data-category") || "All";
        this.renderCourses();
      });
    });
  },

  setupSearch() {
    const searchInput = document.getElementById("course-search-input");
    if (!searchInput) return;

    searchInput.addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase().trim();
      const filtered = this.allCourses.filter((c) =>
        (c.title || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        ((c.tags || []).some((t) => t.toLowerCase().includes(q))) ||
        (c.category || "").toLowerCase().includes(q)
      );

      const container = document.getElementById("courses-grid");
      if (!container) return;

      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="empty-state-card" style="grid-column: 1/-1;">
            <div class="empty-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
            <h3 class="empty-title">No Matching Courses</h3>
            <p class="empty-desc">No courses matched your query "${e.target.value}". Try another keyword or clear the search.</p>
          </div>
        `;
        return;
      }

      this.allCoursesFiltered = filtered;
      // Temporarily swap or render directly
      const prevAll = this.allCourses;
      this.allCourses = filtered;
      this.renderCourses();
      this.allCourses = prevAll;
    });
  }
};

function escapeQuotes(str) {
  return (str || "").replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

window.CoursesCatalog = CoursesCatalog;

document.addEventListener("DOMContentLoaded", () => {
  CoursesCatalog.init();
});
