/**
 * Student Study Materials Library Controller
 * Allows candidates to search, filter, preview, and download study materials & cheatsheets.
 */

const StudentMaterials = {
  materials: [],
  selectedCategory: "All",
  searchTerm: "",

  async init() {
    const user = await Auth.requireStudent();
    if (!user) return;

    Auth.renderNavigation("student", "materials");
    Auth.updateSidebarUI(user);

    this.setupEventListeners();
    await this.loadMaterials();
  },

  setupEventListeners() {
    // Search input
    const searchInput = document.getElementById("materials-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.searchTerm = e.target.value.toLowerCase().trim();
        this.renderMaterials();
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
        this.renderMaterials();
      });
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
      return { icon: "fa-solid fa-file-pdf", cls: "icon-pdf", label: "PDF" };
    }
    if (["doc", "docx", "txt", "md"].includes(cleanExt)) {
      return { icon: "fa-solid fa-file-word", cls: "icon-doc", label: "DOC" };
    }
    if (["zip", "rar", "7z", "tar"].includes(cleanExt)) {
      return { icon: "fa-solid fa-file-zipper", cls: "icon-zip", label: "ZIP" };
    }
    return { icon: "fa-solid fa-file-lines", cls: "icon-other", label: "FILE" };
  },

  async loadMaterials() {
    const grid = document.getElementById("student-materials-grid");
    if (!grid) return;

    try {
      const res = await API.get("/materials");
      this.materials = res.data.materials || [];
      this.updateStats();
      this.renderMaterials();
    } catch (err) {
      console.error("Failed to load materials:", err);
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px 20px; color: var(--accent-rose);">
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem; margin-bottom: 12px; display: block;"></i>
          Failed to load study materials: ${err.message}
        </div>
      `;
    }
  },

  updateStats() {
    const countEl = document.getElementById("student-materials-count");
    const catEl = document.getElementById("student-categories-count");

    if (countEl) countEl.textContent = this.materials.length;
    if (catEl) {
      const cats = new Set(this.materials.map((m) => m.category));
      catEl.textContent = cats.size;
    }
  },

  renderMaterials() {
    const grid = document.getElementById("student-materials-grid");
    if (!grid) return;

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
          (m.category && m.category.toLowerCase().includes(this.searchTerm)) ||
          (m.fileName && m.fileName.toLowerCase().includes(this.searchTerm))
      );
    }

    if (list.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--text-dim);">
          <i class="fa-solid fa-folder-open" style="font-size: 2.5rem; color: var(--card-border); margin-bottom: 16px; display: block;"></i>
          <h3 style="color: var(--text-muted); font-size: 1.15rem; margin-bottom: 6px;">No Materials Found</h3>
          <p style="font-size: 0.85rem;">Try selecting another category or refining your search term.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = list
      .map((item) => {
        const fileIcon = this.getFileIcon(item.fileType);
        const tagsHtml = (item.tags || [])
          .map((t) => `<span class="badge badge-gray" style="font-size: 0.72rem;">${t}</span>`)
          .join("");

        const courseBadge = item.course
          ? `<span class="badge badge-blue" style="font-size: 0.72rem;"><i class="fa-solid fa-graduation-cap"></i> ${item.course.title}</span>`
          : "";

        return `
          <div class="material-card">
            <div>
              <div class="material-card-header">
                <div class="file-badge-icon ${fileIcon.cls}">
                  <i class="${fileIcon.icon}"></i>
                </div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px;">
                  <span class="badge badge-cyan" style="font-size: 0.75rem;">${item.category || "General"}</span>
                  ${courseBadge}
                </div>
              </div>

              <div class="material-card-body">
                <h3 class="material-title">${item.title}</h3>
                <p class="material-desc">${item.description || "Comprehensive technical guide and revision document."}</p>
                
                ${tagsHtml ? `<div class="material-tags">${tagsHtml}</div>` : ""}
              </div>
            </div>

            <div>
              <div class="material-card-footer">
                <div class="material-meta-info">
                  <div><strong>${this.formatBytes(item.fileSize)}</strong> &bull; ${(item.fileType || "PDF").toUpperCase()}</div>
                  <div style="margin-top: 2px;"><i class="fa-solid fa-download"></i> ${item.downloadsCount || 0} downloads</div>
                </div>

                <div style="display: flex; gap: 8px;">
                  <a 
                    href="${item.fileUrl}" 
                    target="_blank" 
                    class="btn btn-secondary btn-sm" 
                    title="Read / Preview"
                    style="padding: 6px 12px;"
                  >
                    <i class="fa-solid fa-eye"></i> Preview
                  </a>
                  <a 
                    href="/api/materials/${item._id}/download" 
                    class="btn btn-primary btn-sm" 
                    title="Download to device"
                    style="padding: 6px 14px;"
                    onclick="StudentMaterials.onDownloadClicked('${item._id}')"
                  >
                    <i class="fa-solid fa-download"></i> Download
                  </a>
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  },

  onDownloadClicked(id) {
    // Locally increment counter for snappy feedback
    const item = this.materials.find((m) => m._id === id);
    if (item) {
      item.downloadsCount = (item.downloadsCount || 0) + 1;
      setTimeout(() => this.renderMaterials(), 500);
    }
    if (window.App && App.showToast) {
      App.showToast("Starting download...", "info");
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  StudentMaterials.init();
});
