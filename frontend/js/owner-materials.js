/**
 * Owner Study Materials Management Controller
 * Handles document uploads, metadata management, course linking, and visibility toggling.
 */

const OwnerMaterials = {
  materials: [],
  courses: [],
  selectedCategory: "All",
  searchTerm: "",
  editingId: null,

  async init() {
    const user = await Auth.requireOwner();
    if (!user) return;

    Auth.renderNavigation("owner", "materials");
    Auth.updateSidebarUI(user);

    this.setupEventListeners();
    await Promise.all([this.loadCourses(), this.loadMaterials()]);
  },

  setupEventListeners() {
    // Search input
    const searchInput = document.getElementById("material-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.searchTerm = e.target.value.toLowerCase().trim();
        this.renderTable();
      });
    }

    // Category filter chips
    const filterContainer = document.getElementById("category-filter-chips");
    if (filterContainer) {
      filterContainer.addEventListener("click", (e) => {
        const btn = e.target.closest(".tab-chip");
        if (!btn) return;
        filterContainer.querySelectorAll(".tab-chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.selectedCategory = btn.getAttribute("data-category") || "All";
        this.renderTable();
      });
    }

    // File dropzone
    const fileInput = document.getElementById("mat-file-input");
    const dropzone = document.getElementById("upload-dropzone");
    if (fileInput && dropzone) {
      fileInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) {
          this.handleFileSelected(e.target.files[0]);
        }
      });

      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });

      dropzone.addEventListener("dragleave", () => {
        dropzone.classList.remove("dragover");
      });

      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          fileInput.files = e.dataTransfer.files;
          this.handleFileSelected(e.dataTransfer.files[0]);
        }
      });
    }
  },

  handleFileSelected(file) {
    const badge = document.getElementById("selected-file-badge");
    const nameEl = document.getElementById("selected-file-name");
    const titleInput = document.getElementById("mat-title");

    if (badge && nameEl) {
      badge.style.display = "block";
      const sizeStr = this.formatBytes(file.size);
      nameEl.innerHTML = `<i class="fa-solid fa-file-circle-check"></i> ${file.name} (${sizeStr})`;
    }

    // Auto-fill title if empty
    if (titleInput && !titleInput.value.trim()) {
      const cleanTitle = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      titleInput.value = cleanTitle;
    }
  },

  formatBytes(bytes) {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  },

  getFileIcon(ext) {
    const cleanExt = (ext || "").toLowerCase().replace(".", "");
    if (["pdf"].includes(cleanExt)) {
      return { icon: "fa-solid fa-file-pdf", cls: "icon-pdf" };
    }
    if (["doc", "docx", "txt", "md"].includes(cleanExt)) {
      return { icon: "fa-solid fa-file-word", cls: "icon-doc" };
    }
    if (["zip", "rar", "7z", "tar"].includes(cleanExt)) {
      return { icon: "fa-solid fa-file-zipper", cls: "icon-zip" };
    }
    return { icon: "fa-solid fa-file-lines", cls: "icon-other" };
  },

  async loadCourses() {
    try {
      const res = await API.get("/courses");
      this.courses = res.data.courses || [];
      const select = document.getElementById("mat-course");
      if (select) {
        select.innerHTML = '<option value="">-- General / No Specific Course --</option>';
        this.courses.forEach((c) => {
          const opt = document.createElement("option");
          opt.value = c._id;
          opt.textContent = `${c.title} (${c.category})`;
          select.appendChild(opt);
        });
      }
    } catch (err) {
      console.warn("Failed to load courses for dropdown:", err.message);
    }
  },

  async loadMaterials() {
    try {
      const res = await API.get("/materials");
      this.materials = res.data.materials || [];
      this.updateStats();
      this.renderTable();
    } catch (err) {
      console.error("Failed to load materials:", err);
      const tbody = document.getElementById("materials-table-tbody");
      if (tbody) {
        tbody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; padding: 40px; color: var(--accent-rose);">
              <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.8rem; margin-bottom: 10px; display: block;"></i>
              Failed to load study materials: ${err.message}
            </td>
          </tr>
        `;
      }
    }
  },

  updateStats() {
    const totalMat = document.getElementById("stat-total-materials");
    const totalDown = document.getElementById("stat-total-downloads");
    const totalCat = document.getElementById("stat-categories-count");

    if (totalMat) totalMat.textContent = this.materials.length;
    if (totalDown) {
      const sum = this.materials.reduce((acc, m) => acc + (m.downloadsCount || 0), 0);
      totalDown.textContent = sum;
    }
    if (totalCat) {
      const cats = new Set(this.materials.map((m) => m.category));
      totalCat.textContent = cats.size;
    }
  },

  renderTable() {
    const tbody = document.getElementById("materials-table-tbody");
    if (!tbody) return;

    let list = this.materials;

    if (this.selectedCategory !== "All") {
      list = list.filter((m) => m.category === this.selectedCategory);
    }

    if (this.searchTerm) {
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(this.searchTerm) ||
          (m.description && m.description.toLowerCase().includes(this.searchTerm)) ||
          (m.tags && m.tags.some((t) => t.toLowerCase().includes(this.searchTerm))) ||
          (m.fileName && m.fileName.toLowerCase().includes(this.searchTerm))
      );
    }

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 48px 20px; color: var(--text-dim);">
            <i class="fa-solid fa-folder-open" style="font-size: 2.2rem; color: var(--card-border); margin-bottom: 12px; display: block;"></i>
            No study materials found for the selected criteria.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list
      .map((item) => {
        const fileIcon = this.getFileIcon(item.fileType);
        const tagsHtml = (item.tags || [])
          .slice(0, 3)
          .map((t) => `<span class="badge badge-gray" style="font-size: 0.7rem; margin-right: 4px;">${t}</span>`)
          .join("");

        const courseTitle = item.course ? item.course.title : "General Platform";
        const isPublished = item.isPublished;

        return `
          <tr>
            <td>
              <div style="display: flex; align-items: center;">
                <div class="file-type-icon ${fileIcon.cls}">
                  <i class="${fileIcon.icon}"></i>
                </div>
                <div>
                  <div style="font-weight: 700; color: var(--text-main); font-size: 0.95rem; line-height: 1.3;">
                    ${item.title}
                  </div>
                  <div style="font-size: 0.78rem; color: var(--text-dim); margin-top: 2px;">
                    ${item.fileName || "document.pdf"}
                  </div>
                  <div style="margin-top: 4px;">${tagsHtml}</div>
                </div>
              </div>
            </td>
            <td>
              <span class="badge badge-blue">${item.category || "General"}</span>
            </td>
            <td>
              <span style="font-size: 0.85rem; color: var(--text-muted); font-weight: 500;">
                <i class="fa-solid fa-graduation-cap" style="color: var(--accent-blue); margin-right: 4px;"></i>
                ${courseTitle}
              </span>
            </td>
            <td>
              <div style="font-size: 0.85rem; font-weight: 600; color: var(--text-main);">
                ${this.formatBytes(item.fileSize)}
              </div>
              <div style="font-size: 0.72rem; color: var(--text-dim); text-transform: uppercase;">
                ${(item.fileType || "pdf").toUpperCase()}
              </div>
            </td>
            <td>
              <span class="badge badge-emerald" style="font-weight: 700;">
                <i class="fa-solid fa-download"></i> ${item.downloadsCount || 0}
              </span>
            </td>
            <td>
              <button 
                class="btn btn-sm ${isPublished ? 'btn-success' : 'btn-secondary'}" 
                style="padding: 4px 10px; font-size: 0.78rem;"
                onclick="OwnerMaterials.togglePublish('${item._id}')"
                title="Click to toggle visibility"
              >
                <i class="fa-solid ${isPublished ? 'fa-eye' : 'fa-eye-slash'}"></i> 
                ${isPublished ? 'Published' : 'Hidden'}
              </button>
            </td>
            <td>
              <div style="display: flex; gap: 6px; align-items: center;">
                <a 
                  href="${item.fileUrl}" 
                  target="_blank" 
                  class="action-icon-btn" 
                  title="Preview Document"
                >
                  <i class="fa-solid fa-arrow-up-right-from-square"></i>
                </a>
                <a 
                  href="/api/materials/${item._id}/download" 
                  class="action-icon-btn" 
                  title="Download File"
                >
                  <i class="fa-solid fa-download"></i>
                </a>
                <button 
                  class="action-icon-btn" 
                  title="Edit Material Details"
                  onclick="OwnerMaterials.openEditModal('${item._id}')"
                >
                  <i class="fa-solid fa-pen-to-square"></i>
                </button>
                <button 
                  class="action-icon-btn" 
                  style="color: var(--accent-rose);" 
                  title="Delete Document"
                  onclick="OwnerMaterials.confirmDelete('${item._id}', '${item.title.replace(/'/g, "\\'")}')"
                >
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  },

  openUploadModal() {
    this.editingId = null;
    document.getElementById("material-modal-title").innerHTML = `
      <i class="fa-solid fa-cloud-arrow-up" style="color: var(--accent-blue); margin-right: 8px;"></i> Upload Study Material
    `;
    document.getElementById("material-upload-form").reset();
    document.getElementById("mat-id").value = "";
    document.getElementById("file-dropzone-group").style.display = "block";
    document.getElementById("selected-file-badge").style.display = "none";
    document.getElementById("mat-file-input").required = true;
    document.getElementById("save-material-btn").innerHTML = `
      <i class="fa-solid fa-cloud-arrow-up"></i> Upload Document
    `;

    document.getElementById("material-form-modal").classList.add("active");
  },

  openEditModal(id) {
    const item = this.materials.find((m) => m._id === id);
    if (!item) return;

    this.editingId = id;
    document.getElementById("material-modal-title").innerHTML = `
      <i class="fa-solid fa-pen-to-square" style="color: var(--accent-blue); margin-right: 8px;"></i> Edit Study Material
    `;
    document.getElementById("mat-id").value = id;
    document.getElementById("mat-title").value = item.title;
    document.getElementById("mat-category").value = item.category || "General";
    document.getElementById("mat-course").value = item.course ? item.course._id || item.course : "";
    document.getElementById("mat-description").value = item.description || "";
    document.getElementById("mat-tags").value = (item.tags || []).join(", ");
    document.getElementById("mat-is-published").checked = item.isPublished;

    // In edit mode, file is optional (keeps existing file)
    document.getElementById("file-dropzone-group").style.display = "none";
    document.getElementById("mat-file-input").required = false;

    document.getElementById("save-material-btn").innerHTML = `
      <i class="fa-solid fa-check"></i> Save Changes
    `;

    document.getElementById("material-form-modal").classList.add("active");
  },

  closeModal() {
    document.getElementById("material-form-modal").classList.remove("active");
  },

  async handleSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById("save-material-btn");
    const originalText = btn.innerHTML;

    try {
      btn.disabled = true;
      btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Processing...`;

      const id = document.getElementById("mat-id").value;
      const title = document.getElementById("mat-title").value.trim();
      const category = document.getElementById("mat-category").value;
      const course = document.getElementById("mat-course").value;
      const description = document.getElementById("mat-description").value.trim();
      const tags = document.getElementById("mat-tags").value;
      const isPublished = document.getElementById("mat-is-published").checked;

      if (!id) {
        // Upload new file via FormData
        const fileInput = document.getElementById("mat-file-input");
        if (!fileInput.files || !fileInput.files[0]) {
          throw new Error("Please select a document file to upload.");
        }

        const formData = new FormData();
        formData.append("file", fileInput.files[0]);
        formData.append("title", title);
        formData.append("category", category);
        formData.append("course", course);
        formData.append("description", description);
        formData.append("tags", tags);
        formData.append("isPublished", isPublished);

        const res = await API.upload("/materials", formData);
        if (window.App && App.showToast) {
          App.showToast("Study material uploaded successfully!", "success");
        }
      } else {
        // Update existing document metadata
        await API.put(`/materials/${id}`, {
          title,
          category,
          course,
          description,
          tags,
          isPublished
        });

        if (window.App && App.showToast) {
          App.showToast("Study material updated successfully!", "success");
        }
      }

      this.closeModal();
      await this.loadMaterials();
    } catch (err) {
      console.error("Material save failed:", err);
      if (window.App && App.showToast) {
        App.showToast(err.message || "Operation failed", "error");
      } else {
        alert(err.message || "Operation failed");
      }
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  },

  async togglePublish(id) {
    try {
      const res = await API.patch(`/materials/${id}/publish`);
      if (window.App && App.showToast) {
        App.showToast(res.message || "Visibility updated", "info");
      }
      await this.loadMaterials();
    } catch (err) {
      console.error("Toggle publish failed:", err);
      if (window.App && App.showToast) {
        App.showToast("Failed to toggle visibility: " + err.message, "error");
      }
    }
  },

  async confirmDelete(id, title) {
    if (!confirm(`Are you sure you want to permanently delete "${title}"?`)) {
      return;
    }

    try {
      await API.delete(`/materials/${id}`);
      if (window.App && App.showToast) {
        App.showToast("Document deleted successfully!", "success");
      }
      await this.loadMaterials();
    } catch (err) {
      console.error("Delete failed:", err);
      if (window.App && App.showToast) {
        App.showToast("Delete failed: " + err.message, "error");
      }
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  OwnerMaterials.init();
});
