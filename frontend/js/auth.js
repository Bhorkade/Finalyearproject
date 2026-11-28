/**
 * HireReady Auth Module
 * Handles login, registration, session persistence, role guards, navigation, and logout.
 * Enforces strict backend-authenticated role separation between Owner and Student.
 */

const Auth = {
  currentUser: null,
  currentGuardRole: undefined,

  getUser() {
    if (this.currentUser) return this.currentUser;
    const stored = localStorage.getItem("hireready_user");
    if (stored) {
      try {
        this.currentUser = JSON.parse(stored);
      } catch {
        this.currentUser = null;
      }
    }
    return this.currentUser;
  },

  setUser(user, token) {
    this.currentUser = user;
    if (user) {
      localStorage.setItem("hireready_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("hireready_user");
    }

    if (token) {
      API.setToken(token);
    }
  },

  /**
   * Always verify user identity against the backend /api/auth/me endpoint
   */
  async fetchCurrentUser() {
    try {
      const res = await API.get("/auth/me");
      if (res.success && res.data && res.data.user) {
        this.setUser(res.data.user);
        return res.data.user;
      }
    } catch {
      this.setUser(null, null);
    }
    return null;
  },

  async login(email, password) {
    const res = await API.post("/auth/login", { email, password });
    if (res.success && res.data.user) {
      this.setUser(res.data.user, res.data.token);
      return res.data.user;
    }
    throw new Error(res.message || "Login failed");
  },

  /**
   * Dedicated secure authentication for the Platform Owner/Admin
   */
  async ownerLogin(email, password) {
    const res = await API.post("/auth/owner-login", { email, password });
    if (res.success && res.data.user) {
      this.setUser(res.data.user, res.data.token);
      return res.data.user;
    }
    throw new Error(res.message || "Owner authentication failed.");
  },

  async register(name, email, password, targetRole) {
    const res = await API.post("/auth/register", {
      name,
      email,
      password,
      targetRole
    });
    if (res.success && res.data.user) {
      this.setUser(res.data.user, res.data.token);
      return res.data.user;
    }
    throw new Error(res.message || "Registration failed");
  },

  /**
   * Completely destroy session and redirect cleanly to Login page
   */
  async logout() {
    try {
      await API.post("/auth/logout", {});
    } catch (e) {
      console.warn("Logout notification failed:", e.message);
    } finally {
      this.setUser(null);
      API.setToken(null);
      localStorage.removeItem("hireready_user");
      localStorage.removeItem("hireready_token");
      sessionStorage.clear();
      // Use replace to prevent back button restoration of protected session
      window.location.replace("/pages/login.html");
    }
  },

  /**
   * Role-based redirection after login:
   * Owner -> owner-dashboard.html
   * Student -> student-dashboard.html
   */
  redirectAfterLogin(user) {
    if (user && user.role === "owner") {
      window.location.replace("/pages/owner-dashboard.html");
    } else {
      window.location.replace("/pages/student-dashboard.html");
    }
  },

  /**
   * Strict Backend-Verified Role Guard
   * Verifies against /api/auth/me on every page load
   */
  async verifyAccess(requiredRole) {
    this.currentGuardRole = requiredRole;
    const user = await this.fetchCurrentUser();

    // 1. If not authenticated, redirect to Login
    if (!user) {
      window.location.replace("/pages/login.html");
      return null;
    }

    // 2. Strict Role Enforcement
    if (requiredRole === "owner" && user.role !== "owner") {
      // Student attempting to open Owner page: redirect back to Student dashboard
      window.location.replace("/pages/student-dashboard.html");
      return null;
    }

    if (requiredRole === "student" && user.role !== "student") {
      // Owner attempting to open Student page: redirect back to Owner dashboard
      window.location.replace("/pages/owner-dashboard.html");
      return null;
    }

    // 3. User is authorized: reveal page content
    this.revealPage();
    return user;
  },

  async requireOwner() {
    return await this.verifyAccess("owner");
  },

  async requireStudent() {
    return await this.verifyAccess("student");
  },

  async requireAuth() {
    return await this.verifyAccess(null);
  },

  /**
   * If on Login / Register page, redirect already logged-in users to their interface
   */
  async redirectIfAuthenticated() {
    const user = await this.fetchCurrentUser();
    if (user) {
      if (user.role === "owner") {
        window.location.replace("/pages/owner-dashboard.html");
        return user;
      } else {
        window.location.replace("/pages/student-dashboard.html");
        return user;
      }
    }
    this.revealPage();
    return null;
  },

  revealPage() {
    const cloak = document.getElementById("auth-cloak");
    if (cloak) cloak.remove();
    document.body.style.visibility = "visible";
    document.body.style.display = "";
  },

  /**
   * Generates a clean, professional SVG Data URI avatar using user initials
   */
  getDefaultAvatar(name = "User") {
    const cleanName = (name || "User").trim();
    const initials = cleanName
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="100%" height="100%" rx="64" fill="%231E3A8A"/><text x="50%" y="54%" font-family="system-ui, -apple-system, sans-serif" font-size="44" font-weight="700" fill="%23FFFFFF" dominant-baseline="middle" text-anchor="middle">${initials}</text></svg>`;
  },

  /**
   * Render strictly separated role-based navigation sidebar
   */
  renderNavigation(role, activePage) {
    const sidebar = document.getElementById("app-sidebar");
    if (!sidebar) return;

    if (role === "owner") {
      sidebar.innerHTML = `
        <div class="sidebar-header">
          <a href="../index.html" class="logo-container" style="text-decoration: none; gap: 8px; display: flex; align-items: center;">
            <img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady">
            <img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady">
            <span class="badge" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; font-size: 0.65rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid rgba(245, 158, 11, 0.3);">Admin</span>
          </a>
          <button class="action-icon-btn d-lg-none" id="close-sidebar-btn" aria-label="Close sidebar"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <nav class="sidebar-menu">
          <div class="menu-group-title">Administration</div>
          <a class="nav-item ${activePage === 'dashboard' ? 'active' : ''}" href="owner-dashboard.html"><i class="fa-solid fa-chart-line"></i> Dashboard</a>
          <a class="nav-item ${activePage === 'students' ? 'active' : ''}" href="students.html"><i class="fa-solid fa-users"></i> Students</a>
          <a class="nav-item ${activePage === 'courses' ? 'active' : ''}" href="course-management.html"><i class="fa-solid fa-book-bookmark"></i> Courses</a>
          <a class="nav-item ${activePage === 'tests' ? 'active' : ''}" href="owner-dashboard.html#tests-management-section"><i class="fa-solid fa-list-check"></i> Assessments</a>
          <a class="nav-item ${activePage === 'materials' ? 'active' : ''}" href="study-materials.html"><i class="fa-solid fa-file-arrow-up"></i> Study Materials</a>
          <a class="nav-item ${activePage === 'login-history' ? 'active' : ''}" href="login-history.html"><i class="fa-solid fa-clock-rotate-left"></i> Login History</a>
          <a class="nav-item ${activePage === 'activity' ? 'active' : ''}" href="owner-dashboard.html#activity-section"><i class="fa-solid fa-bolt"></i> Activity</a>

          <div class="menu-group-title">Account</div>
          <a class="nav-item ${activePage === 'profile' ? 'active' : ''}" href="profile.html"><i class="fa-solid fa-user-gear"></i> Profile</a>
          <a class="nav-item" href="#" id="sidebar-logout-btn" onclick="Auth.logout(); return false;"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>
        </nav>

        <div class="sidebar-user" id="sidebar-user-capsule">
          <img id="user-avatar-mini" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt="Avatar">
          <div class="sidebar-user-info">
            <div class="sidebar-user-name" id="user-name-mini">Shrikar Bhorkade</div>
            <div class="sidebar-user-role" id="user-role-mini">Platform Owner</div>
          </div>
        </div>
      `;
    } else {
      sidebar.innerHTML = `
        <div class="sidebar-header">
          <a href="../index.html" class="logo-container" style="text-decoration: none; gap: 8px;">
            <img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady">
            <img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady">
          </a>
          <button class="action-icon-btn d-lg-none" id="close-sidebar-btn" aria-label="Close sidebar"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <nav class="sidebar-menu">
          <div class="menu-group-title">Learning & Prep</div>
          <a class="nav-item ${activePage === 'dashboard' ? 'active' : ''}" href="student-dashboard.html"><i class="fa-solid fa-chart-pie"></i> Dashboard</a>
          <a class="nav-item ${activePage === 'my-courses' ? 'active' : ''}" href="student-dashboard.html#enrolled-courses-section"><i class="fa-solid fa-book-open-reader"></i> My Courses</a>
          <a class="nav-item ${activePage === 'courses' ? 'active' : ''}" href="courses.html"><i class="fa-solid fa-graduation-cap"></i> Courses</a>
          <a class="nav-item ${activePage === 'materials' ? 'active' : ''}" href="materials.html"><i class="fa-solid fa-folder-open"></i> Study Materials</a>
          <a class="nav-item ${activePage === 'resume-builder' ? 'active' : ''}" href="resume-builder.html"><i class="fa-solid fa-file-pen"></i> Resume Builder</a>
          <a class="nav-item ${activePage === 'mock-tests' ? 'active' : ''}" href="mock-tests.html"><i class="fa-solid fa-list-check"></i> Mock Tests</a>
          <a class="nav-item ${activePage === 'mock-interview' ? 'active' : ''}" href="mock-interview.html"><i class="fa-solid fa-video"></i> Interview Preparation</a>
          <a class="nav-item ${activePage === 'code-editor' ? 'active' : ''}" href="code-editor.html"><i class="fa-solid fa-code"></i> Code Editor</a>

          <div class="menu-group-title">Account</div>
          <a class="nav-item ${activePage === 'profile' ? 'active' : ''}" href="profile.html"><i class="fa-solid fa-user-gear"></i> Profile</a>
          <a class="nav-item" href="#" id="sidebar-logout-btn" onclick="Auth.logout(); return false;"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>
        </nav>

        <div class="sidebar-user" id="sidebar-user-capsule">
          <img id="user-avatar-mini" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt="Avatar">
          <div class="sidebar-user-info">
            <div class="sidebar-user-name" id="user-name-mini">Student</div>
            <div class="sidebar-user-role" id="user-role-mini">Candidate</div>
          </div>
        </div>
      `;
    }

    this.renderHeaderDropdown(role, this.getUser());
    this.setupMobileDrawer();
  },

  renderHeaderDropdown(role, user = null) {
    const menu = document.getElementById("header-dropdown-menu");
    if (!menu) return;
    const currentUser = user || this.getUser() || {};
    const displayName = currentUser.name || (role === "owner" ? "Shrikar Bhorkade" : "Student");
    const displayEmail = currentUser.email || "";

    if (role === "owner") {
      menu.innerHTML = `
        <div class="header-dropdown-header">
          <div class="name" id="dropdown-user-name">${displayName}</div>
          <div class="email" id="dropdown-user-email">${displayEmail}</div>
        </div>
        <a href="owner-dashboard.html" class="header-dropdown-item"><i class="fa-solid fa-chart-line"></i> Dashboard</a>
        <a href="students.html" class="header-dropdown-item"><i class="fa-solid fa-users"></i> Students</a>
        <a href="course-management.html" class="header-dropdown-item"><i class="fa-solid fa-book-bookmark"></i> Courses</a>
        <a href="study-materials.html" class="header-dropdown-item"><i class="fa-solid fa-file-arrow-up"></i> Study Materials</a>
        <a href="profile.html" class="header-dropdown-item"><i class="fa-solid fa-user-gear"></i> Profile</a>
        <div class="header-dropdown-divider"></div>
        <a href="#" class="header-dropdown-item" onclick="Auth.logout(); return false;" style="color: var(--accent-rose);"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>
      `;
    } else {
      menu.innerHTML = `
        <div class="header-dropdown-header">
          <div class="name" id="dropdown-user-name">${displayName}</div>
          <div class="email" id="dropdown-user-email">${displayEmail}</div>
        </div>
        <a href="student-dashboard.html" class="header-dropdown-item"><i class="fa-solid fa-chart-pie"></i> Dashboard</a>
        <a href="student-dashboard.html#enrolled-courses-section" class="header-dropdown-item"><i class="fa-solid fa-book-open-reader"></i> My Courses</a>
        <a href="courses.html" class="header-dropdown-item"><i class="fa-solid fa-graduation-cap"></i> Courses</a>
        <a href="materials.html" class="header-dropdown-item"><i class="fa-solid fa-folder-open"></i> Study Materials</a>
        <a href="profile.html" class="header-dropdown-item"><i class="fa-solid fa-user-gear"></i> Profile</a>
        <div class="header-dropdown-divider"></div>
        <a href="#" class="header-dropdown-item" onclick="Auth.logout(); return false;" style="color: var(--accent-rose);"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>
      `;
    }
  },

  /**
   * Update sidebar and header UI using the authenticated backend user data
   */
  updateSidebarUI(user) {
    if (!user) return;
    const avatarUrl = user.avatar && user.avatar.trim() ? user.avatar : this.getDefaultAvatar(user.name);

    // 1. Sidebar Elements
    const avatar = document.getElementById("user-avatar-mini");
    const name = document.getElementById("user-name-mini");
    const role = document.getElementById("user-role-mini");

    if (avatar) {
      avatar.src = avatarUrl;
      avatar.onerror = () => { avatar.src = Auth.getDefaultAvatar(user.name); };
    }
    if (name) name.textContent = user.name;
    if (role) {
      role.textContent = user.role === "owner" ? "Platform Owner" : user.targetRole || "Student";
    }

    // 2. Top Header Profile Capsule & Dropdown
    const headerAvatar = document.getElementById("header-user-avatar") || document.getElementById("header-avatar");
    const headerName = document.getElementById("header-user-name");
    const headerRole = document.getElementById("header-user-role");
    const dropdownName = document.getElementById("dropdown-user-name");
    const dropdownEmail = document.getElementById("dropdown-user-email");

    if (headerAvatar) {
      headerAvatar.src = avatarUrl;
      headerAvatar.onerror = () => { headerAvatar.src = Auth.getDefaultAvatar(user.name); };
    }
    if (headerName) headerName.textContent = user.name.split(" ")[0];
    if (headerRole) headerRole.textContent = user.role === "owner" ? "Owner" : "Student";
    if (dropdownName) dropdownName.textContent = user.name;
    if (dropdownEmail) dropdownEmail.textContent = user.email;

    this.setupHeaderProfileDropdown();
    this.setupMobileDrawer();
  },

  setupHeaderProfileDropdown() {
    const trigger = document.getElementById("header-profile-capsule") || document.getElementById("header-user-capsule");
    const menu = document.getElementById("header-dropdown-menu");
    if (!trigger || !menu) return;

    trigger.onclick = (e) => {
      e.stopPropagation();
      menu.classList.toggle("show");
    };

    document.addEventListener("click", (e) => {
      if (!menu.contains(e.target) && !trigger.contains(e.target)) {
        menu.classList.remove("show");
      }
    });
  },

  setupMobileDrawer() {
    const toggleBtn = document.getElementById("mobile-sidebar-toggle");
    const closeBtn = document.getElementById("close-sidebar-btn");
    const sidebar = document.getElementById("app-sidebar");
    let backdrop = document.getElementById("sidebar-backdrop");

    if (!backdrop && sidebar) {
      backdrop = document.createElement("div");
      backdrop.id = "sidebar-backdrop";
      backdrop.className = "sidebar-backdrop";
      document.body.appendChild(backdrop);
    }

    const openSidebar = () => {
      if (sidebar) sidebar.classList.add("mobile-open");
      if (backdrop) backdrop.classList.add("active");
    };

    const closeSidebar = () => {
      if (sidebar) sidebar.classList.remove("mobile-open");
      if (backdrop) backdrop.classList.remove("active");
    };

    if (toggleBtn) toggleBtn.onclick = openSidebar;
    if (closeBtn) closeBtn.onclick = closeSidebar;
    if (backdrop) backdrop.onclick = closeSidebar;
  }
};

// Re-verify authorization when navigating back / forward in browser history
window.addEventListener("pageshow", async () => {
  if (Auth.currentGuardRole !== undefined) {
    await Auth.verifyAccess(Auth.currentGuardRole);
  }
});

window.Auth = Auth;
