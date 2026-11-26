/**
 * Owner Course Management CMS
 * Add, edit, delete, publish, and unpublish courses directly in MongoDB
 */

const CourseManager = {
  courses: [],
  editingCourseId: null,

  async init() {
    const user = await Auth.requireOwner();
    if (!user) return;

    Auth.renderNavigation("owner", "courses");
    Auth.updateSidebarUI(user);

    this.setupModal();
    this.setupForm();
    await this.loadCourses();
  },

  async loadCourses() {
    const tbody = document.getElementById("course-mgmt-tbody");
    if (!tbody) return;

    try {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-dim);">
            <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 1.5rem; color: var(--accent-blue); margin-bottom: 10px; display: block;"></i>
            Fetching course catalog from MongoDB...
          </td>
        </tr>
      `;

      const res = await API.get("/courses");
      this.courses = res.data.courses || [];

      const counter = document.getElementById("total-cms-courses");
      if (counter) counter.textContent = `${this.courses.length} Courses`;

      this.renderTable(this.courses);
    } catch (error) {
      console.error("Failed to load courses for CMS:", error);
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; color: var(--accent-rose); padding: 32px;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.8rem; margin-bottom: 8px; display: block;"></i>
            Failed to load courses: ${error.message}
          </td>
        </tr>
      `;
    }
  },

  renderTable(list) {
    const tbody = document.getElementById("course-mgmt-tbody");
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 48px 20px; color: var(--text-dim);">
            <i class="fa-solid fa-book-open" style="font-size: 2.2rem; color: var(--text-dim); margin-bottom: 12px; display: block;"></i>
            <div style="font-weight: 600; font-size: 1rem; color: var(--text-muted); margin-bottom: 4px;">No courses found in database</div>
            <div style="font-size: 0.85rem;">Click "Add Masterclass" above to create your first course.</div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map((c) => {
      const isPub = c.isPublished;
      const fallbackThumb = "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80";

      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 14px;">
              <img src="${c.thumbnail || fallbackThumb}" style="width: 52px; height: 38px; border-radius: var(--radius-sm); object-fit: cover; border: 1px solid var(--card-border);" alt="thumb" onerror="this.src='${fallbackThumb}'">
              <div>
                <div style="font-weight: 600; font-size: 0.92rem; color: var(--text-main);">${c.title}</div>
                <div style="font-size: 0.78rem; color: var(--text-dim);">${c.instructor || "HireReady Faculty"} • ${c.duration || "20 Hours"}</div>
              </div>
            </div>
          </td>
          <td><span class="badge badge-cyan">${c.category}</span></td>
          <td><span class="badge badge-indigo">${c.difficulty || "Intermediate"}</span></td>
          <td><span style="font-weight: 500; font-size: 0.88rem;">${c.modules ? c.modules.length : 0} Modules</span></td>
          <td>
            <span class="badge ${isPub ? 'badge-emerald' : 'badge-amber'}">
              <i class="fa-solid ${isPub ? 'fa-globe' : 'fa-lock'}"></i> ${isPub ? 'PUBLISHED' : 'DRAFT'}
            </span>
          </td>
          <td>
            <div style="display: flex; gap: 8px;">
              <button class="btn btn-secondary btn-sm" onclick="CourseManager.openEditModal('${c._id}')" title="Edit Course Details">
                <i class="fa-solid fa-pen-to-square"></i>
              </button>
              <button class="btn ${isPub ? 'btn-secondary' : 'btn-primary'} btn-sm" onclick="CourseManager.togglePublish('${c._id}')" title="${isPub ? 'Unpublish' : 'Publish'} Course">
                <i class="fa-solid ${isPub ? 'fa-eye-slash' : 'fa-eye'}"></i>
              </button>
              <button class="btn btn-danger btn-sm" onclick="CourseManager.deleteCourse('${c._id}', '${escapeQuotes(c.title)}')" title="Delete Course">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  },

  openAddModal() {
    this.editingCourseId = null;
    const modalTitle = document.getElementById("course-form-modal-title");
    if (modalTitle) modalTitle.textContent = "Add New Masterclass";

    const form = document.getElementById("course-mgmt-form");
    if (form) form.reset();

    const modal = document.getElementById("course-form-modal");
    if (modal) {
      modal.style.display = "flex";
      modal.classList.add("active");
    }
  },

  openEditModal(id) {
    const c = this.courses.find((x) => x._id === id);
    if (!c) return;

    this.editingCourseId = id;
    const modalTitle = document.getElementById("course-form-modal-title");
    if (modalTitle) modalTitle.textContent = `Edit Course: ${c.title}`;

    const setVal = (elId, val) => {
      const el = document.getElementById(elId);
      if (el) el.value = val || "";
    };

    setVal("cm-title", c.title);
    setVal("cm-category", c.category);
    setVal("cm-difficulty", c.difficulty);
    setVal("cm-duration", c.duration);
    setVal("cm-instructor", c.instructor);
    setVal("cm-thumbnail", c.thumbnail);
    setVal("cm-desc", c.description);
    setVal("cm-tags", (c.tags || []).join(", "));

    const modal = document.getElementById("course-form-modal");
    if (modal) {
      modal.style.display = "flex";
      modal.classList.add("active");
    }
  },

  closeModal() {
    const modal = document.getElementById("course-form-modal");
    if (modal) {
      modal.style.display = "none";
      modal.classList.remove("active");
    }
  },

  setupModal() {
    const closeBtn = document.getElementById("close-course-modal-btn");
    if (closeBtn) closeBtn.addEventListener("click", () => this.closeModal());
  },

  setupForm() {
    const form = document.getElementById("course-mgmt-form");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const payload = {
        title: document.getElementById("cm-title")?.value.trim(),
        category: document.getElementById("cm-category")?.value,
        difficulty: document.getElementById("cm-difficulty")?.value,
        duration: document.getElementById("cm-duration")?.value.trim() || "20 Hours",
        instructor: document.getElementById("cm-instructor")?.value.trim() || "HireReady Faculty",
        thumbnail: document.getElementById("cm-thumbnail")?.value.trim() || "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80",
        description: document.getElementById("cm-desc")?.value.trim(),
        tags: (document.getElementById("cm-tags")?.value || "").split(",").map((t) => t.trim()).filter(Boolean)
      };

      try {
        if (this.editingCourseId) {
          await API.put(`/courses/${this.editingCourseId}`, payload);
          App.showToast("Course updated successfully in MongoDB!", "success");
        } else {
          await API.post("/courses", payload);
          App.showToast("New masterclass added to MongoDB!", "success");
        }

        this.closeModal();
        await this.loadCourses();
      } catch (error) {
        App.showToast("Failed to save course: " + error.message, "error");
      }
    });
  },

  async togglePublish(id) {
    try {
      const res = await API.patch(`/courses/${id}/publish`, {});
      App.showToast(res.message || "Course visibility toggled!", "success");
      await this.loadCourses();
    } catch (error) {
      App.showToast("Failed to toggle publish status: " + error.message, "error");
    }
  },

  async deleteCourse(id, title) {
    if (!confirm(`Are you sure you want to permanently delete "${title}"? This cannot be undone.`)) {
      return;
    }

    try {
      await API.delete(`/courses/${id}`);
      App.showToast(`"${title}" deleted successfully.`, "success");
      await this.loadCourses();
    } catch (error) {
      App.showToast("Delete failed: " + error.message, "error");
    }
  }
};

function escapeQuotes(str) {
  return (str || "").replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

window.CourseManager = CourseManager;

document.addEventListener("DOMContentLoaded", () => {
  CourseManager.init();
});
