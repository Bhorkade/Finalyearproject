/**
 * User Profile & Settings Module
 * Handles profile fetching, editing, photo upload, preview, and MongoDB sync
 */

const ProfileManager = {
  profile: null,
  pendingAvatarDataUrl: null,

  async init() {
    const user = await Auth.requireAuth();
    if (!user) return;

    Auth.renderNavigation(user.role, "profile");
    Auth.updateSidebarUI(user);
    await this.loadProfile();
    this.setupPhotoUpload();
    this.setupForm();
  },

  async loadProfile() {
    try {
      const res = await API.get("/profile");
      this.profile = res.data.profile;

      this.renderHeader(this.profile);
      this.populateForm(this.profile);
      this.updateCompletionMeter(this.profile);
    } catch (error) {
      console.error("Failed to load profile:", error);
      App.showToast("Could not load profile: " + error.message, "error");
    }
  },

  renderHeader(u) {
    if (!u) return;

    const nameEl = document.getElementById("prof-name");
    const roleEl = document.getElementById("prof-role");
    const emailEl = document.getElementById("prof-email-display");
    const avatarEl = document.getElementById("profile-avatar-large");
    const statusBadge = document.getElementById("prof-status-badge");
    const skillsContainer = document.getElementById("prof-skills-container");

    if (nameEl) nameEl.textContent = u.name;
    if (roleEl) {
      roleEl.textContent = `${u.targetRole || (u.role === "owner" ? "Platform Owner" : "Student")}`;
    }
    if (emailEl) emailEl.textContent = u.email;

    const avatarSrc = u.avatar && u.avatar.trim() ? u.avatar : Auth.getDefaultAvatar(u.name);
    if (avatarEl) {
      avatarEl.src = avatarSrc;
      avatarEl.onerror = () => { avatarEl.src = Auth.getDefaultAvatar(u.name); };
    }

    if (statusBadge) {
      statusBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${u.role === 'owner' ? 'Platform Administrator' : 'Active Student Contender'}`;
    }

    if (skillsContainer) {
      this.renderSkillsBadges(u.skills || []);
    }
  },

  renderSkillsBadges(skills = []) {
    const skillsContainer = document.getElementById("prof-skills-container");
    if (!skillsContainer) return;

    if (!skills || skills.length === 0) {
      skillsContainer.innerHTML = `<span style="color: var(--text-dim); font-size: 0.8rem; font-style: italic;">No skills listed yet. Add comma-separated skills below.</span>`;
      return;
    }

    skillsContainer.innerHTML = skills
      .map((s) => `<span class="badge badge-blue" style="font-size: 0.78rem; padding: 4px 10px;"><i class="fa-solid fa-tag" style="font-size: 0.68rem;"></i> ${s}</span>`)
      .join("");
  },

  populateForm(u) {
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val || "";
    };

    setVal("edit-prof-name", u.name);
    setVal("edit-prof-targetRole", u.targetRole);
    setVal("edit-prof-email", u.email);
    setVal("edit-prof-phone", u.phone);
    setVal("edit-prof-location", u.location);
    setVal("edit-prof-bio", u.bio);
    setVal("edit-prof-skills", (u.skills || []).join(", "));
  },

  updateCompletionMeter(u) {
    let score = 0;
    if (u.name && u.name.trim().length > 1) score += 15;
    if (u.targetRole && u.targetRole.trim()) score += 15;
    if (u.phone && u.phone.trim()) score += 15;
    if (u.location && u.location.trim()) score += 15;
    if (u.bio && u.bio.trim().length > 10) score += 15;
    if (u.skills && u.skills.length > 0) score += 15;
    if (u.avatar && u.avatar.trim()) score += 10;

    score = Math.min(100, score);

    const pctEl = document.getElementById("profile-completion-pct");
    const barEl = document.getElementById("profile-completion-bar");
    const hintEl = document.getElementById("profile-completion-hint");

    if (pctEl) pctEl.textContent = `${score}%`;
    if (barEl) barEl.style.width = `${score}%`;

    if (hintEl) {
      if (score >= 100) {
        hintEl.textContent = "Your profile is 100% complete! Ready for top job matches.";
        hintEl.style.color = "var(--accent-emerald)";
      } else {
        hintEl.textContent = "Complete all profile fields to maximize career and ATS visibility.";
        hintEl.style.color = "var(--text-dim)";
      }
    }
  },

  /**
   * Photo Upload, File Type Validation, Preview & API Saving
   */
  setupPhotoUpload() {
    const fileInput = document.getElementById("profile-photo-file-input");
    const uploadBtn = document.getElementById("btn-upload-photo");
    const removeBtn = document.getElementById("btn-remove-photo");
    const avatarImg = document.getElementById("profile-avatar-large");

    if (uploadBtn && fileInput) {
      uploadBtn.onclick = () => fileInput.click();
    }

    if (fileInput) {
      fileInput.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // 1. Validate File Type
        const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
        if (!allowedTypes.includes(file.type)) {
          App.showToast("Unsupported file format. Please upload a PNG, JPG, or WebP image.", "error");
          fileInput.value = "";
          return;
        }

        // 2. Validate File Size (Max 5 MB)
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
          App.showToast("Image file is too large. Please select a photo under 5 MB.", "error");
          fileInput.value = "";
          return;
        }

        // 3. Immediate local preview
        const objectUrl = URL.createObjectURL(file);
        if (avatarImg) avatarImg.src = objectUrl;

        uploadBtn.disabled = true;
        uploadBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving Photo...';

        try {
          // Upload file directly via multipart FormData
          const formData = new FormData();
          formData.append("avatar", file);

          const res = await API.upload("/profile/avatar", formData);
          this.profile = res.data.profile;

          // Set persistent URL
          if (avatarImg && this.profile.avatar) {
            avatarImg.src = this.profile.avatar;
          }

          // Sync with global Auth session & sidebars
          Auth.setUser(this.profile);
          Auth.updateSidebarUI(this.profile);
          this.updateCompletionMeter(this.profile);

          App.showToast("Profile photo uploaded and saved successfully!", "success");
        } catch (err) {
          console.error("Failed to save avatar:", err);
          App.showToast("Failed to upload photo: " + err.message, "error");
          // Revert preview on failure
          if (avatarImg) {
            avatarImg.src = this.profile?.avatar || Auth.getDefaultAvatar(this.profile?.name);
          }
        } finally {
          uploadBtn.disabled = false;
          uploadBtn.innerHTML = '<i class="fa-solid fa-camera"></i> Change Photo';
          fileInput.value = "";
        }
      };
    }

    // Remove Photo Action
    if (removeBtn) {
      removeBtn.onclick = async () => {
        if (!this.profile?.avatar) {
          App.showToast("Default avatar is already active.", "info");
          return;
        }

        removeBtn.disabled = true;
        removeBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Removing...';

        try {
          // Reset avatar to empty string in MongoDB
          const res = await API.put("/profile", { avatar: "" });
          this.profile = res.data.profile;

          // Revert to generated initials avatar
          const defaultAvatar = Auth.getDefaultAvatar(this.profile.name);
          if (avatarImg) avatarImg.src = defaultAvatar;

          Auth.setUser(this.profile);
          Auth.updateSidebarUI(this.profile);
          this.updateCompletionMeter(this.profile);

          App.showToast("Profile photo removed. Restored default avatar.", "success");
        } catch (err) {
          console.error("Failed to remove avatar:", err);
          App.showToast("Could not remove photo: " + err.message, "error");
        } finally {
          removeBtn.disabled = false;
          removeBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Remove';
        }
      };
    }
  },

  setupForm() {
    const form = document.getElementById("profile-edit-form");
    const cancelBtn = document.getElementById("btn-cancel-profile");
    const skillsInput = document.getElementById("edit-prof-skills");

    if (skillsInput) {
      skillsInput.addEventListener("input", (e) => {
        const raw = e.target.value;
        const skillsList = raw.split(",").map(s => s.trim()).filter(Boolean);
        this.renderSkillsBadges(skillsList);
      });
    }

    if (cancelBtn) {
      cancelBtn.onclick = () => {
        if (this.profile) {
          this.populateForm(this.profile);
          this.renderSkillsBadges(this.profile.skills || []);
          App.showToast("Form reset to saved profile data.", "info");
        }
      };
    }

    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById("btn-save-profile");
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving to Database...';
      }

      const updates = {
        name: document.getElementById("edit-prof-name")?.value.trim(),
        targetRole: document.getElementById("edit-prof-targetRole")?.value.trim(),
        phone: document.getElementById("edit-prof-phone")?.value.trim(),
        location: document.getElementById("edit-prof-location")?.value.trim(),
        bio: document.getElementById("edit-prof-bio")?.value.trim(),
        skills: document.getElementById("edit-prof-skills")?.value.trim()
      };

      try {
        const res = await API.put("/profile", updates);
        this.profile = res.data.profile;

        // Sync with Auth session and UI
        Auth.setUser(this.profile);
        Auth.updateSidebarUI(this.profile);
        this.renderHeader(this.profile);
        this.updateCompletionMeter(this.profile);

        App.showToast("Profile details updated successfully!", "success");
      } catch (error) {
        App.showToast("Failed to save profile: " + error.message, "error");
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Profile Details';
        }
      }
    });
  }
};

window.ProfileManager = ProfileManager;

document.addEventListener("DOMContentLoaded", () => {
  ProfileManager.init();
});
