/**
 * Login History Audit Log (Owner View)
 * Displays real authentication events from MongoDB LoginEvents collection
 */

const LoginHistoryViewer = {
  events: [],

  async init() {
    const user = await Auth.requireOwner();
    if (!user) return;

    Auth.renderNavigation("owner", "login-history");
    Auth.updateSidebarUI(user);

    this.setupSearch();
    await this.loadHistory();
  },

  async loadHistory() {
    const tbody = document.getElementById("login-history-tbody");
    if (!tbody) return;

    try {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-dim);">
            <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 1.5rem; color: var(--accent-blue); margin-bottom: 10px; display: block;"></i>
            Fetching audit records from MongoDB...
          </td>
        </tr>
      `;

      const res = await API.get("/admin/login-history");
      this.events = res.data.events || [];

      const counter = document.getElementById("total-logins-count");
      if (counter) counter.textContent = `${res.data.total || this.events.length} Records`;

      this.renderTable(this.events);
    } catch (error) {
      console.error("Failed to load login history:", error);
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; color: var(--accent-rose); padding: 32px;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.8rem; margin-bottom: 8px; display: block;"></i>
            Failed to load audit history: ${error.message}
          </td>
        </tr>
      `;
    }
  },

  renderTable(list) {
    const tbody = document.getElementById("login-history-tbody");
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 48px 20px; color: var(--text-dim);">
            <i class="fa-solid fa-clock-rotate-left" style="font-size: 2.2rem; color: var(--text-dim); margin-bottom: 12px; display: block;"></i>
            <div style="font-weight: 600; font-size: 1rem; color: var(--text-muted); margin-bottom: 4px;">No login audit events recorded</div>
            <div style="font-size: 0.85rem;">Authentication attempts will be logged automatically here.</div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map((ev) => {
      const loginDate = new Date(ev.loginAt);
      const dateFormatted = loginDate.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
      const timeFormatted = loginDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

      let logoutFormatted = `<span style="color: var(--text-dim); font-size: 0.8rem;">Session Ended / Open</span>`;
      if (ev.logoutAt) {
        const logoutDate = new Date(ev.logoutAt);
        logoutFormatted = `<span style="color: var(--text-muted); font-size: 0.82rem;">${logoutDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>`;
      }

      const isSuccess = ev.status === "success";

      return `
        <tr>
          <td>
            <div style="font-weight: 600; font-size: 0.92rem; color: var(--text-main);">${ev.name || "User"}</div>
            <div style="font-size: 0.78rem; color: var(--text-dim);">${ev.email}</div>
          </td>
          <td>
            <span class="badge ${ev.role === 'owner' ? 'badge-amber' : 'badge-indigo'}">
              ${(ev.role || 'student').toUpperCase()}
            </span>
          </td>
          <td>
            <span class="badge ${isSuccess ? 'badge-emerald' : 'badge-rose'}">
              <i class="fa-solid ${isSuccess ? 'fa-circle-check' : 'fa-circle-xmark'}"></i> ${(ev.status || 'unknown').toUpperCase()}
            </span>
          </td>
          <td><code class="font-mono" style="font-size: 0.82rem; color: var(--text-muted);">${ev.ipAddress || '127.0.0.1'}</code></td>
          <td>
            <div style="font-weight: 500; font-size: 0.88rem; color: var(--text-main);">${timeFormatted}</div>
            <div style="font-size: 0.74rem; color: var(--text-dim);">${dateFormatted}</div>
          </td>
          <td>${logoutFormatted}</td>
          <td style="font-size: 0.75rem; color: var(--text-muted); max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeQuotes(ev.userAgent || '')}">
            ${ev.userAgent || 'Browser Client'}
          </td>
        </tr>
      `;
    }).join("");
  },

  setupSearch() {
    const searchInput = document.getElementById("login-search-input");
    if (!searchInput) return;

    searchInput.addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase().trim();
      const filtered = this.events.filter((ev) =>
        (ev.name || "").toLowerCase().includes(q) ||
        (ev.email || "").toLowerCase().includes(q) ||
        (ev.ipAddress || "").toLowerCase().includes(q) ||
        (ev.role || "").toLowerCase().includes(q) ||
        (ev.status || "").toLowerCase().includes(q)
      );
      this.renderTable(filtered);
    });
  }
};

function escapeQuotes(str) {
  return (str || "").replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

window.LoginHistoryViewer = LoginHistoryViewer;

document.addEventListener("DOMContentLoaded", () => {
  LoginHistoryViewer.init();
});
