/**
 * Owner Dashboard Logic
 * Fetches and renders real-time MongoDB statistics, platform analytics,
 * and comprehensive Assessment & Scheduled Tests Management.
 */

const OwnerDashboard = {
  currentQuestions: [],

  async init() {
    const user = await Auth.requireOwner();
    if (!user) return;

    Auth.renderNavigation("owner", "dashboard");
    Auth.updateSidebarUI(user);
    await this.loadStats();
    await this.loadTests();

    // Auto-refresh every 60 seconds
    setInterval(() => {
      this.loadStats(true);
      this.loadTests(true);
    }, 60000);
  },

  async loadStats(isSilent = false) {
    try {
      if (!isSilent) {
        this.setLoading(true);
      }

      const res = await API.get("/admin/stats");
      if (!res.success) throw new Error(res.message);

      const { metrics, recentStudents, recentLogins, recentActivities, recentEnrollments } = res.data;

      // Update KPI Counter Cards
      this.updateMetric("metric-students", metrics.totalStudents);
      this.updateMetric("metric-users", metrics.totalUsers);
      this.updateMetric("metric-regs-today", metrics.newRegistrationsToday);
      this.updateMetric("metric-courses", metrics.totalCourses);
      this.updateMetric("metric-published", metrics.publishedCourses);
      this.updateMetric("metric-enrollments", metrics.totalEnrollments);
      this.updateMetric("metric-logins-today", metrics.successfulLoginsToday);
      this.updateMetric("metric-active-sessions", metrics.activeUsersCount);
      this.updateMetric("metric-materials", metrics.totalMaterials);
      this.updateMetric("metric-tests", metrics.totalTests || 0);
      this.updateMetric("metric-submissions", metrics.totalSubmissions || 0);

      // Render Recent Students
      this.renderRecentStudents(recentStudents);

      // Render Real Student Course Enrollments
      this.renderRecentEnrollments(recentEnrollments);

      // Render Recent Login Events
      this.renderRecentLogins(recentLogins);

      // Render Recent Activities
      this.renderRecentActivities(recentActivities);

      if (!isSilent) {
        this.setLoading(false);
      }
    } catch (error) {
      console.error("Failed to load owner stats:", error);
      if (!isSilent) {
        App.showToast("Could not load MongoDB dashboard statistics: " + error.message, "error");
        this.setLoading(false);
      }
    }
  },

  async loadTests(isSilent = false) {
    const container = document.getElementById("admin-tests-container");
    if (!container) return;

    try {
      const res = await API.get("/tests");
      if (!res.success) throw new Error(res.message);

      const tests = res.data.tests || [];

      // Update test counter cards
      this.updateMetric("metric-tests", tests.length);
      const totalSubs = tests.reduce((sum, t) => sum + (t.submissions_count || 0), 0);
      this.updateMetric("metric-submissions", totalSubs);

      if (tests.length === 0) {
        container.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; color: var(--text-dim); padding: 32px;">
              <i class="fa-solid fa-list-check" style="font-size: 2rem; margin-bottom: 8px; display: block; opacity: 0.5;"></i>
              No scheduled assessments yet. Click <strong>Schedule Test</strong> to create custom questions or load a preset!
            </td>
          </tr>
        `;
        return;
      }

      container.innerHTML = tests.map(t => {
        const tid = t._id || t.id;
        const statusClass = t.computed_status === 'active' ? 'badge-active' :
                           t.computed_status === 'scheduled' ? 'badge-scheduled' :
                           t.computed_status === 'completed' ? 'badge-completed' : 'badge-draft';
        const statusIcon = t.computed_status === 'active' ? '<span class="pulsing-dot" style="display:inline-block; margin-right:4px;"></span> Active' :
                          t.computed_status === 'scheduled' ? '<i class="fa-regular fa-clock"></i> Scheduled' :
                          t.computed_status === 'completed' ? '<i class="fa-solid fa-check"></i> Completed' : 'Draft';

        const startDateStr = t.scheduled_start ? new Date(t.scheduled_start).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Immediate';
        const endDateStr = t.scheduled_end ? new Date(t.scheduled_end).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Open';

        return `
          <tr>
            <td>
              <div style="font-weight: 700; color: var(--text-main); font-size: 0.92rem;">${t.title}</div>
              <div style="font-size: 0.78rem; color: var(--text-muted); max-width: 280px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${t.description || 'No description provided.'}</div>
            </td>
            <td>
              <span class="badge" style="background: rgba(29, 114, 254, 0.08); color: var(--blue-500); font-size: 0.75rem; border: 1px solid rgba(29, 114, 254, 0.2);">${t.category || 'General'}</span>
              <span class="badge" style="font-size: 0.72rem; margin-left: 4px;">${t.difficulty || 'Medium'}</span>
            </td>
            <td>
              <div style="font-weight: 600; color: var(--text-main); font-size: 0.85rem;"><i class="fa-regular fa-clock" style="color: var(--text-dim); margin-right: 4px;"></i>${t.duration_minutes} mins</div>
              <div style="font-size: 0.78rem; color: var(--text-dim);">${t.total_questions || 0} Qs • ${t.total_marks || 0} Marks (Pass: ${t.passing_percentage}%)</div>
            </td>
            <td>
              <div style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">${startDateStr}</div>
              <div style="font-size: 0.75rem; color: var(--text-dim);">Until ${endDateStr}</div>
            </td>
            <td>
              <div class="submissions-count-tag">
                <i class="fa-solid fa-users" style="margin-right: 4px;"></i>${t.submissions_count || 0} Attempts
              </div>
              ${t.submissions_count > 0 ? `<div style="font-size: 0.75rem; color: var(--text-dim); margin-top: 2px;">Avg: <strong>${t.average_score}</strong> / ${t.total_marks}</div>` : ''}
            </td>
            <td>
              <span class="badge ${statusClass}">${statusIcon}</span>
            </td>
            <td>
              <div class="test-action-btn-group">
                <button class="test-action-btn" onclick="OwnerDashboard.viewSubmissions('${tid}')" title="View Candidate Scores"><i class="fa-solid fa-chart-simple" style="color: var(--blue-500);"></i> Results</button>
                <button class="test-action-btn" onclick="OwnerDashboard.editTest('${tid}')" title="Edit Question Set"><i class="fa-solid fa-pen-to-square"></i></button>
                <button class="test-action-btn danger" onclick="OwnerDashboard.deleteTest('${tid}')" title="Delete Assessment"><i class="fa-solid fa-trash-can"></i></button>
              </div>
            </td>
          </tr>
        `;
      }).join("");

    } catch (err) {
      console.error("Failed to load assessments:", err);
      if (!isSilent) {
        container.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--accent-rose); padding: 24px;">Failed to load assessments: ${err.message}</td></tr>`;
      }
    }
  },

  updateMetric(elementId, value) {
    const el = document.getElementById(elementId);
    if (el) {
      el.textContent = Number(value !== undefined ? value : 0).toLocaleString();
    }
  },

  setLoading(isLoading) {
    const refreshBtn = document.getElementById("owner-refresh-btn");
    if (refreshBtn) {
      if (isLoading) {
        refreshBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Refreshing...';
        refreshBtn.disabled = true;
      } else {
        refreshBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> Refresh';
        refreshBtn.disabled = false;
      }
    }
  },

  // ==========================================
  // QUESTION BUILDER & TEST SCHEDULING METHODS
  // ==========================================

  openTestModal(existingData = null) {
    const modal = document.getElementById("test-builder-modal");
    if (!modal) return;

    const titleEl = document.getElementById("modal-test-title");
    const editIdEl = document.getElementById("tb-edit-id");
    const titleInput = document.getElementById("tb-title");
    const catInput = document.getElementById("tb-category");
    const descInput = document.getElementById("tb-desc");
    const durInput = document.getElementById("tb-duration");
    const passInput = document.getElementById("tb-passing");
    const startInput = document.getElementById("tb-start");
    const endInput = document.getElementById("tb-end");

    // Format local datetime strings for datetime-local input
    const now = new Date();
    const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const toLocalISO = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    if (existingData) {
      titleEl.textContent = "Edit Scheduled Assessment";
      editIdEl.value = existingData._id || existingData.id;
      titleInput.value = existingData.title || "";
      catInput.value = existingData.category || "Web Development";
      descInput.value = existingData.description || "";
      durInput.value = existingData.duration_minutes || 30;
      passInput.value = existingData.passing_percentage || 60;
      startInput.value = existingData.scheduled_start ? toLocalISO(new Date(existingData.scheduled_start)) : toLocalISO(now);
      endInput.value = existingData.scheduled_end ? toLocalISO(new Date(existingData.scheduled_end)) : toLocalISO(in14Days);

      this.currentQuestions = existingData.questions ? JSON.parse(JSON.stringify(existingData.questions)) : [];
    } else {
      titleEl.textContent = "Schedule New Assessment";
      editIdEl.value = "";
      titleInput.value = "";
      catInput.value = "Web Development";
      descInput.value = "";
      durInput.value = 30;
      passInput.value = 60;
      startInput.value = toLocalISO(now);
      endInput.value = toLocalISO(in14Days);

      // Default with 2 starter questions
      this.currentQuestions = [
        {
          question: "What is the primary function of Virtual DOM in React?",
          options: [
            "Direct manipulation of native browser elements",
            "In-memory UI representation that computes minimal DOM updates",
            "Hardware-accelerated CSS rendering engine",
            "Asynchronous state storage in IndexedDB"
          ],
          correct_option: 1,
          marks: 2,
          explanation: "Virtual DOM provides a lightweight JavaScript copy of real DOM elements, allowing React to diff and batch update only mutated nodes."
        },
        {
          question: "Which HTTP status code indicates a successful resource creation?",
          options: ["200 OK", "201 Created", "204 No Content", "304 Not Modified"],
          correct_option: 1,
          marks: 2,
          explanation: "HTTP 201 Created signifies that the request succeeded and resulted in a new resource being created."
        }
      ];
    }

    this.renderQuestionsList();
    modal.style.display = "flex";
  },

  closeTestModal() {
    const modal = document.getElementById("test-builder-modal");
    if (modal) modal.style.display = "none";
  },

  renderQuestionsList() {
    const container = document.getElementById("questions-builder-container");
    const countEl = document.getElementById("tb-questions-count");
    if (!container) return;

    if (countEl) countEl.textContent = this.currentQuestions.length;

    if (this.currentQuestions.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; color: var(--text-dim); padding: 24px; border: 1.5px dashed var(--card-border); border-radius: var(--radius-md);">
          No questions added yet. Click <strong>+ Add Question</strong> or <strong>Load 5 Questions</strong> above!
        </div>
      `;
      return;
    }

    container.innerHTML = this.currentQuestions.map((q, qIdx) => {
      const opts = q.options || ["", "", "", ""];
      while (opts.length < 4) opts.push("");

      return `
        <div class="question-builder-item" data-qidx="${qIdx}">
          <div class="qb-header">
            <div class="qb-title">Question #${qIdx + 1}</div>
            <div style="display: flex; align-items: center; gap: 12px;">
              <div style="display: flex; align-items: center; gap: 6px;">
                <label style="font-size: 0.78rem; font-weight: 600; color: var(--text-dim);">Marks:</label>
                <input type="number" value="${q.marks || 2}" min="1" max="20" onchange="OwnerDashboard.updateQuestionMarks(${qIdx}, this.value)" style="width: 50px; padding: 4px 6px; font-size: 0.82rem; border-radius: 4px; border: 1px solid var(--card-border); background: var(--bg-secondary); color: var(--text-main);">
              </div>
              <button type="button" class="action-icon-btn" onclick="OwnerDashboard.removeQuestion(${qIdx})" title="Delete Question" style="color: var(--accent-rose); width: 28px; height: 28px;"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>

          <div style="margin-bottom: 12px;">
            <input type="text" class="form-control" value="${this.escapeHtml(q.question || '')}" placeholder="Type question statement here..." onchange="OwnerDashboard.updateQuestionText(${qIdx}, this.value)" required style="width: 100%; padding: 8px 12px; font-weight: 600; border-radius: var(--radius-sm); border: 1px solid var(--card-border); background: var(--bg-secondary); color: var(--text-main);">
          </div>

          <div style="margin-bottom: 8px;">
            <label style="font-size: 0.78rem; font-weight: 700; color: var(--text-dim); text-transform: uppercase;">Answer Options & Correct Key:</label>
          </div>

          ${opts.map((optText, optIdx) => `
            <div class="option-input-row">
              <label class="correct-radio-label">
                <input type="radio" name="correct_q_${qIdx}" value="${optIdx}" ${q.correct_option === optIdx ? 'checked' : ''} onchange="OwnerDashboard.setCorrectOption(${qIdx}, ${optIdx})">
                <span>Option ${String.fromCharCode(65 + optIdx)}:</span>
              </label>
              <input type="text" class="form-control" value="${this.escapeHtml(optText)}" placeholder="Option ${String.fromCharCode(65 + optIdx)} text" onchange="OwnerDashboard.updateOptionText(${qIdx}, ${optIdx}, this.value)" required style="flex: 1; padding: 7px 10px; font-size: 0.85rem; border-radius: var(--radius-sm); border: 1px solid var(--card-border); background: var(--bg-secondary); color: var(--text-main);">
            </div>
          `).join("")}

          <div style="margin-top: 10px;">
            <input type="text" class="form-control" value="${this.escapeHtml(q.explanation || '')}" placeholder="Explanation (shown to student after submission)" onchange="OwnerDashboard.updateExplanation(${qIdx}, this.value)" style="width: 100%; padding: 6px 10px; font-size: 0.8rem; border-radius: var(--radius-sm); border: 1px solid var(--card-border); background: var(--bg-secondary); color: var(--text-muted);">
          </div>
        </div>
      `;
    }).join("");
  },

  addQuestion() {
    this.currentQuestions.push({
      question: "",
      options: ["", "", "", ""],
      correct_option: 0,
      marks: 2,
      explanation: ""
    });
    this.renderQuestionsList();
  },

  removeQuestion(idx) {
    this.currentQuestions.splice(idx, 1);
    this.renderQuestionsList();
  },

  updateQuestionText(qIdx, val) {
    if (this.currentQuestions[qIdx]) this.currentQuestions[qIdx].question = val;
  },

  updateOptionText(qIdx, optIdx, val) {
    if (this.currentQuestions[qIdx]) {
      this.currentQuestions[qIdx].options[optIdx] = val;
    }
  },

  setCorrectOption(qIdx, optIdx) {
    if (this.currentQuestions[qIdx]) {
      this.currentQuestions[qIdx].correct_option = parseInt(optIdx, 10);
    }
  },

  updateQuestionMarks(qIdx, val) {
    if (this.currentQuestions[qIdx]) {
      this.currentQuestions[qIdx].marks = Math.max(1, parseInt(val, 10) || 2);
    }
  },

  updateExplanation(qIdx, val) {
    if (this.currentQuestions[qIdx]) {
      this.currentQuestions[qIdx].explanation = val;
    }
  },

  addSampleQuestions(preset = "general") {
    const samples = [
      {
        question: "In Python, which built-in function returns a shallow copy of a list?",
        options: ["list.copy()", "list.clone()", "list.duplicate()", "list.freeze()"],
        correct_option: 0,
        marks: 2,
        explanation: "In Python 3, `list.copy()` returns a shallow copy of the list object."
      },
      {
        question: "What is the time complexity of searching for an element in a balanced Binary Search Tree?",
        options: ["O(1)", "O(log N)", "O(N)", "O(N log N)"],
        correct_option: 1,
        marks: 2,
        explanation: "Each comparison discards half the remaining tree nodes, resulting in O(log N) operations."
      },
      {
        question: "Which SQL clause filters grouped rows aggregated by the GROUP BY statement?",
        options: ["WHERE", "HAVING", "LIMIT", "FILTER"],
        correct_option: 1,
        marks: 2,
        explanation: "The `HAVING` clause is specifically evaluated after `GROUP BY` to filter aggregated groups."
      },
      {
        question: "What protocol operates at the Transport Layer of the OSI model and guarantees packet delivery?",
        options: ["UDP", "IP", "TCP", "HTTP"],
        correct_option: 2,
        marks: 2,
        explanation: "TCP (Transmission Control Protocol) is a connection-oriented Transport Layer protocol ensuring reliable, in-order packet delivery."
      },
      {
        question: "In MongoDB, what does the `$set` operator perform inside an `updateOne` command?",
        options: [
          "Replaces the entire document with a new one",
          "Updates the value of a specific field without overwriting other fields",
          "Creates a new collection schema index",
          "Calculates mathematical set union"
        ],
        correct_option: 1,
        marks: 2,
        explanation: "The `$set` operator modifies only designated fields while preserving the rest of the document."
      }
    ];

    this.currentQuestions.push(...samples);
    this.renderQuestionsList();
    App.showToast("Loaded 5 verified sample questions!", "info");
  },

  async loadPreset(type = "dsa") {
    try {
      let testPayload;
      const now = new Date();
      const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      if (type === "dsa") {
        testPayload = {
          title: "DSA & Algorithmic Problem Solving Assessment",
          description: "Timed assessment on Binary Trees, Hash Maps, Dynamic Programming, and Graph Traversals.",
          category: "DSA & Algorithms",
          difficulty: "Medium",
          duration_minutes: 25,
          passing_percentage: 60,
          status: "active",
          scheduled_start: now.toISOString(),
          scheduled_end: in30Days.toISOString(),
          questions: [
            {
              question: "What is the worst-case space complexity of Depth-First Search (DFS) on a tree of depth D?",
              options: ["O(1)", "O(D)", "O(N²)", "O(2^D)"],
              correct_option: 1,
              marks: 2,
              explanation: "DFS memory consumption is proportional to the call stack depth, which equals O(D) maximum recursion frames."
            },
            {
              question: "Which sorting algorithm is guaranteed to be stable and have O(N log N) worst-case time complexity?",
              options: ["QuickSort", "HeapSort", "MergeSort", "SelectionSort"],
              correct_option: 2,
              marks: 2,
              explanation: "MergeSort consistently runs in O(N log N) time in best, average, and worst scenarios while preserving equal element order (stable)."
            },
            {
              question: "What is the amortized time complexity of inserting an element into a dynamic array (like Python list or C++ vector)?",
              options: ["O(N)", "O(log N)", "O(1)", "O(N log N)"],
              correct_option: 2,
              marks: 2,
              explanation: "Doubling array capacity when full yields amortized constant O(1) time per append over a sequence of N insertions."
            }
          ]
        };
      } else {
        testPayload = {
          title: "Full-Stack Node.js & React Practical Assessment",
          description: "Evaluation of RESTful design, React lifecycle hooks, JWT authentication, and MongoDB indexing.",
          category: "Web Development",
          difficulty: "Medium",
          duration_minutes: 30,
          passing_percentage: 65,
          status: "active",
          scheduled_start: now.toISOString(),
          scheduled_end: in30Days.toISOString(),
          questions: [
            {
              question: "Where should sensitive session tokens (JWTs) be stored in modern web applications to prevent XSS theft?",
              options: ["LocalStorage", "SessionStorage", "HttpOnly Secure SameSite Cookie", "Window global variable"],
              correct_option: 2,
              marks: 2,
              explanation: "HttpOnly cookies cannot be read by client-side JavaScript, rendering them immune to XSS token extraction."
            },
            {
              question: "In React, what will happen if state is updated inside a component body without `useEffect` or an event handler?",
              options: [
                "The component freezes permanently",
                "It causes an infinite re-render loop",
                "React automatically ignores the update",
                "It gets pushed to the background service worker"
              ],
              correct_option: 1,
              marks: 2,
              explanation: "Calling setState directly in render queues another render immediately, resulting in an infinite re-render error."
            },
            {
              question: "Which HTTP method should be used for idempotent full resource replacements?",
              options: ["POST", "PATCH", "PUT", "DELETE"],
              correct_option: 2,
              marks: 2,
              explanation: "RFC HTTP specs designate PUT as idempotent full resource replacement."
            }
          ]
        };
      }

      const res = await API.post("/tests", testPayload);
      if (!res.success) throw new Error(res.message);

      App.showToast(`Assessment "${testPayload.title}" scheduled successfully!`, "success");
      await this.loadTests();
    } catch (err) {
      console.error("Preset load error:", err);
      App.showToast("Failed to schedule preset: " + err.message, "error");
    }
  },

  async saveTest(e) {
    e.preventDefault();

    const saveBtn = document.getElementById("tb-save-btn");
    const editId = document.getElementById("tb-edit-id").value;
    const title = document.getElementById("tb-title").value.trim();
    const category = document.getElementById("tb-category").value;
    const description = document.getElementById("tb-desc").value.trim();
    const duration = parseInt(document.getElementById("tb-duration").value, 10);
    const passing = parseInt(document.getElementById("tb-passing").value, 10);
    const startVal = document.getElementById("tb-start").value;
    const endVal = document.getElementById("tb-end").value;

    if (!title) {
      App.showToast("Please provide a test title.", "error");
      return;
    }

    if (this.currentQuestions.length === 0) {
      App.showToast("Please add at least one question to the assessment.", "error");
      return;
    }

    // Validate that questions have statements and options
    for (let i = 0; i < this.currentQuestions.length; i++) {
      const q = this.currentQuestions[i];
      if (!q.question.trim()) {
        App.showToast(`Question #${i + 1} statement is empty.`, "error");
        return;
      }
      const validOpts = q.options.filter(o => o && o.trim());
      if (validOpts.length < 2) {
        App.showToast(`Question #${i + 1} must have at least 2 options.`, "error");
        return;
      }
    }

    const payload = {
      title,
      category,
      description,
      duration_minutes: duration,
      passing_percentage: passing,
      scheduled_start: new Date(startVal).toISOString(),
      scheduled_end: new Date(endVal).toISOString(),
      status: "active",
      questions: this.currentQuestions
    };

    try {
      if (saveBtn) {
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
        saveBtn.disabled = true;
      }

      let res;
      if (editId) {
        res = await API.put(`/tests/${editId}`, payload);
      } else {
        res = await API.post("/tests", payload);
      }

      if (!res.success) throw new Error(res.message);

      App.showToast(editId ? "Assessment updated successfully!" : "Assessment scheduled and published live!", "success");
      this.closeTestModal();
      await this.loadTests();

    } catch (err) {
      console.error("Save test error:", err);
      App.showToast("Failed to save assessment: " + err.message, "error");
    } finally {
      if (saveBtn) {
        saveBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save & Schedule Assessment';
        saveBtn.disabled = false;
      }
    }
  },

  async editTest(id) {
    try {
      const res = await API.get(`/tests/${id}`);
      if (!res.success) throw new Error(res.message);
      this.openTestModal(res.data.test);
    } catch (err) {
      console.error("Failed to load test details:", err);
      App.showToast("Could not load assessment details: " + err.message, "error");
    }
  },

  async deleteTest(id) {
    if (!confirm("Are you sure you want to delete this scheduled assessment? All student attempts will also be removed.")) {
      return;
    }

    try {
      const res = await API.delete(`/tests/${id}`);
      if (!res.success) throw new Error(res.message);
      App.showToast("Assessment deleted successfully.", "info");
      await this.loadTests();
    } catch (err) {
      console.error("Delete test error:", err);
      App.showToast("Failed to delete assessment: " + err.message, "error");
    }
  },

  async viewSubmissions(testId) {
    const modal = document.getElementById("test-submissions-modal");
    const tbody = document.getElementById("test-submissions-tbody");
    if (!modal || !tbody) return;

    modal.style.display = "flex";
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-dim); padding: 28px;"><i class="fa-solid fa-spinner fa-spin"></i> Loading student submissions...</td></tr>`;

    try {
      const res = await API.get(`/tests/${testId}/submissions`);
      if (!res.success) throw new Error(res.message);

      const { test, total_submissions, pass_count, pass_rate, average_score, submissions } = res.data;

      document.getElementById("sub-modal-test-title").textContent = (test ? test.title : "Assessment") + " Results";
      document.getElementById("sub-modal-test-subtitle").textContent = `${total_submissions} students attempted • Passing score: ${test ? test.passing_percentage : 60}%`;

      document.getElementById("sub-metric-total").textContent = total_submissions;
      document.getElementById("sub-metric-avg").textContent = average_score + (test ? ` / ${test.total_marks}` : '');
      document.getElementById("sub-metric-pass").textContent = pass_rate + "%";
      document.getElementById("sub-metric-passed-count").textContent = pass_count;

      if (!submissions || submissions.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; color: var(--text-dim); padding: 32px;">
              No students have submitted this assessment yet.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = submissions.map(s => {
        const dateStr = s.submitted_at ? new Date(s.submitted_at).toLocaleDateString(undefined, {
          month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
        }) : "N/A";
        const mins = Math.floor((s.time_spent_seconds || 0) / 60);
        const secs = (s.time_spent_seconds || 0) % 60;
        const timeStr = `${mins}m ${secs}s`;

        const statusBadge = s.passed ? 
          '<span class="badge badge-emerald" style="font-weight: 700;"><i class="fa-solid fa-circle-check"></i> Passed</span>' :
          '<span class="badge" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); font-weight: 700;"><i class="fa-solid fa-triangle-exclamation"></i> Needs Work</span>';

        const avatarSrc = s.student_avatar && s.student_avatar.trim() ? s.student_avatar : Auth.getDefaultAvatar(s.student_name);

        return `
          <tr>
            <td>
              <div style="display: flex; align-items: center; gap: 10px;">
                <img src="${avatarSrc}" alt="Avatar" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1px solid var(--card-border);">
                <div>
                  <div style="font-weight: 700; color: var(--text-main); font-size: 0.88rem;">${this.escapeHtml(s.student_name)}</div>
                  <div style="font-size: 0.75rem; color: var(--text-dim);">${this.escapeHtml(s.student_email)}</div>
                </div>
              </div>
            </td>
            <td>
              <div style="font-weight: 800; color: var(--text-main); font-size: 0.95rem;">${s.score} <span style="font-weight: 500; font-size: 0.8rem; color: var(--text-dim);">/ ${s.total_marks}</span></div>
            </td>
            <td>
              <span style="font-weight: 700; color: ${s.percentage >= 60 ? 'var(--accent-emerald)' : 'var(--accent-rose)'};">${s.percentage}%</span>
            </td>
            <td>${statusBadge}</td>
            <td style="font-size: 0.82rem; color: var(--text-muted); font-family: 'JetBrains Mono', monospace;"><i class="fa-regular fa-stopwatch"></i> ${timeStr}</td>
            <td style="font-size: 0.78rem; color: var(--text-dim);">${dateStr}</td>
          </tr>
        `;
      }).join("");

    } catch (err) {
      console.error("View submissions error:", err);
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--accent-rose); padding: 24px;">Failed to load submissions: ${err.message}</td></tr>`;
    }
  },

  closeSubmissionsModal() {
    const modal = document.getElementById("test-submissions-modal");
    if (modal) modal.style.display = "none";
  },

  escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  },

  // ==========================================
  // EXISTING STUDENT & ACTIVITY RENDERERS
  // ==========================================

  renderRecentStudents(students = []) {
    const container = document.getElementById("recent-students-container");
    if (!container) return;

    if (!students || students.length === 0) {
      container.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-dim); padding: 28px;">No registered students in the database yet.</td></tr>`;
      return;
    }

    container.innerHTML = students.map((s) => {
      const regDate = new Date(s.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
      const avatarSrc = s.avatar && s.avatar.trim() ? s.avatar : Auth.getDefaultAvatar(s.name);
      const studentId = s.id || s._id;

      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" onclick="OwnerDashboard.viewStudentProfile('${studentId}')">
              <img src="${avatarSrc}" alt="Avatar" style="width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 1px solid var(--card-border);">
              <div>
                <div style="font-weight: 700; color: var(--text-main); font-size: 0.88rem;">${s.name}</div>
                <div style="font-size: 0.75rem; color: var(--text-dim);">${s.email}</div>
              </div>
            </div>
          </td>
          <td>
            <span style="font-size: 0.82rem; color: var(--text-muted);">${s.targetRole || "General Learner"}</span>
          </td>
          <td style="font-size: 0.82rem; color: var(--text-dim);">${regDate}</td>
          <td>
            <span class="badge ${s.status === 'active' ? 'badge-emerald' : 'badge-amber'}">
              ${s.status || "active"}
            </span>
          </td>
          <td>
            <div style="display: flex; gap: 6px;">
              <button class="btn btn-primary btn-sm" onclick="OwnerDashboard.viewStudentProfile('${studentId}')" style="padding: 4px 8px; font-size: 0.75rem;"><i class="fa-solid fa-user"></i> Profile</button>
              <a href="students.html?id=${studentId}" class="btn btn-secondary btn-sm" style="padding: 4px 8px; font-size: 0.75rem;">Manage</a>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  },

  renderRecentEnrollments(enrollments = []) {
    const container = document.getElementById("recent-enrollments-container");
    if (!container) return;

    if (!enrollments || enrollments.length === 0) {
      container.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-dim); padding: 28px;">No course enrollments recorded in database yet.</td></tr>`;
      return;
    }

    const fallbackThumb = "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80";

    container.innerHTML = enrollments.map((e) => {
      const date = e.createdAt ? new Date(e.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric"
      }) : "Recently";
      const studentName = e.student && e.student.name ? e.student.name : "Learner";
      const studentEmail = e.student && e.student.email ? e.student.email : "";
      const studentAvatar = e.student && e.student.avatar ? e.student.avatar : Auth.getDefaultAvatar(studentName);
      const studentId = e.student ? (e.student.id || e.student._id) : "";
      
      const courseTitle = e.course && e.course.title ? e.course.title : "Course Masterclass";
      const courseCategory = e.course && e.course.category ? e.course.category : "Development";
      const courseThumb = e.course && e.course.thumbnail ? e.course.thumbnail : fallbackThumb;
      const progress = e.progress !== undefined ? e.progress : 0;
      const isCompleted = progress >= 100;
      const lastActive = e.lastAccessedAt ? formatTimeAgo(new Date(e.lastAccessedAt)) : "Just started";

      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" onclick="OwnerDashboard.viewStudentProfile('${studentId}')">
              <img src="${studentAvatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1px solid var(--card-border);" alt="Avatar" onerror="this.src='${fallbackThumb}'">
              <div>
                <div style="font-weight: 700; color: var(--text-main); font-size: 0.88rem;">${studentName}</div>
                <div style="font-size: 0.75rem; color: var(--text-dim);">${studentEmail}</div>
              </div>
            </div>
          </td>
          <td>
            <div style="display: flex; align-items: center; gap: 10px;">
              <img src="${courseThumb}" style="width: 44px; height: 32px; border-radius: 4px; object-fit: cover; border: 1px solid var(--card-border);" alt="Thumb" onerror="this.src='${fallbackThumb}'">
              <div>
                <div style="font-weight: 700; color: var(--text-main); font-size: 0.88rem;">${courseTitle}</div>
                <div style="font-size: 0.75rem; color: var(--text-dim);">${courseCategory}</div>
              </div>
            </div>
          </td>
          <td style="font-size: 0.82rem; color: var(--text-dim);">${date}</td>
          <td>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="flex: 1; height: 6px; background: var(--bg-tertiary); border-radius: 99px; overflow: hidden; width: 60px;">
                <div style="width: ${progress}%; height: 100%; background: ${isCompleted ? 'var(--accent-emerald)' : 'var(--blue-500)'};"></div>
              </div>
              <span style="font-size: 0.78rem; font-weight: 700; color: ${isCompleted ? 'var(--accent-emerald)' : 'var(--blue-500)'};">${progress}%</span>
            </div>
          </td>
          <td>
            <span class="badge ${isCompleted ? 'badge-emerald' : 'badge-blue'}">
              ${isCompleted ? 'Completed' : 'Learning'}
            </span>
          </td>
          <td style="font-size: 0.78rem; color: var(--text-dim);">${lastActive}</td>
          <td>
            <button class="btn btn-secondary btn-sm" onclick="OwnerDashboard.viewStudentProfile('${studentId}')" style="padding: 4px 8px; font-size: 0.75rem;">
              <i class="fa-solid fa-id-badge"></i> Profile
            </button>
          </td>
        </tr>
      `;
    }).join("");
  },

  async viewStudentProfile(studentId) {
    if (!studentId) return;
    const modal = document.getElementById("student-profile-modal");
    const modalBody = document.getElementById("owner-student-modal-body");
    const modalTitle = document.getElementById("owner-student-modal-title");
    if (!modal) return;

    modal.style.display = "flex";
    modal.classList.add("active");
    if (modalBody) {
      modalBody.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-dim);">
          <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.8rem; color: var(--blue-500); margin-bottom: 12px; display: block;"></i>
          Loading candidate profile, enrolled courses, and performance...
        </div>
      `;
    }

    try {
      const res = await API.get(`/admin/students/${studentId}`);
      if (!res.success) throw new Error(res.message);

      const { student, enrollments, loginHistory, testSubmissions } = res.data;
      const defaultAvatar = Auth.getDefaultAvatar(student.name);

      if (modalTitle) modalTitle.textContent = `${student.name} — Candidate Details`;

      const fallbackThumb = "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80";
      const regDate = student.createdAt ? new Date(student.createdAt).toLocaleDateString(undefined, {
        month: "short", day: "numeric", year: "numeric"
      }) : "Recently";
      const lastLoginStr = student.lastLogin ? new Date(student.lastLogin).toLocaleString(undefined, {
        month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
      }) : "Never";

      const skillsList = student.skills && Array.isArray(student.skills) && student.skills.length > 0
        ? student.skills
        : ["Full Stack Development", "Python", "JavaScript"];

      if (modalBody) {
        modalBody.innerHTML = `
          <!-- Candidate Header Box -->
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
              <span style="font-size: 0.78rem; color: var(--text-dim);">Live MongoDB Database Progress</span>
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
                <span>Assessment & Test Attempts (${testSubmissions.length})</span>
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
            <span><i class="fa-regular fa-clock"></i> Last Login: ${lastLoginStr} (${student.loginCount || 0} logins)</span>
          </div>
        `;
      }
    } catch (err) {
      console.error("View student profile error:", err);
      App.showToast("Failed to load student profile: " + err.message, "error");
      this.closeStudentProfileModal();
    }
  },

  closeStudentProfileModal() {
    const modal = document.getElementById("student-profile-modal");
    if (modal) {
      modal.style.display = "none";
      modal.classList.remove("active");
    }
  },

  renderRecentLogins(logins = []) {
    const container = document.getElementById("recent-logins-container");
    if (!container) return;

    if (!logins || logins.length === 0) {
      container.innerHTML = `<div style="text-align: center; color: var(--text-dim); padding: 20px;">No recent authentication events recorded.</div>`;
      return;
    }

    container.innerHTML = logins.map((l) => {
      const time = l.loginAt ? formatTimeAgo(new Date(l.loginAt)) : "Just now";
      const isSuccess = l.status === "success";

      return `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--card-border);">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="width: 28px; height: 28px; border-radius: 50%; background: ${isSuccess ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)'}; color: ${isSuccess ? 'var(--accent-emerald)' : 'var(--accent-rose)'}; display: flex; align-items: center; justify-content: center; font-size: 0.78rem;">
              <i class="fa-solid ${isSuccess ? 'fa-check' : 'fa-xmark'}"></i>
            </div>
            <div>
              <div style="font-size: 0.85rem; font-weight: 600; color: var(--text-main);">${l.email}</div>
              <div style="font-size: 0.72rem; color: var(--text-dim);">${l.ip || '127.0.0.1'} • ${l.role || 'user'}</div>
            </div>
          </div>
          <div style="font-size: 0.75rem; color: var(--text-dim); font-weight: 500;">${time}</div>
        </div>
      `;
    }).join("");
  },

  renderRecentActivities(activities = []) {
    const container = document.getElementById("recent-activities-container");
    if (!container) return;

    if (!activities || activities.length === 0) {
      container.innerHTML = `<div style="text-align: center; color: var(--text-dim); padding: 20px;">No system activities recorded yet.</div>`;
      return;
    }

    container.innerHTML = activities.map((a) => {
      const timeAgo = a.timestamp || a.createdAt ? formatTimeAgo(new Date(a.timestamp || a.createdAt)) : "Recently";
      let icon = "fa-bolt";
      let colorClass = "var(--blue-500)";

      if (a.type === "test_created" || a.type === "test_submission") {
        icon = "fa-list-check";
        colorClass = "var(--accent-emerald)";
      } else if (a.action && a.action.includes("USER")) {
        icon = "fa-user";
        colorClass = "var(--blue-500)";
      } else if (a.action && a.action.includes("COURSE")) {
        icon = "fa-graduation-cap";
        colorClass = "var(--accent-emerald)";
      } else if (a.action && a.action.includes("OWNER")) {
        icon = "fa-shield-halved";
        colorClass = "var(--accent-amber)";
      }

      return `
        <div class="activity-item">
          <div class="activity-icon-box" style="background: rgba(29, 114, 254, 0.1); color: ${colorClass};">
            <i class="fa-solid ${icon}"></i>
          </div>
          <div class="activity-content">
            <div class="activity-title" style="color: var(--text-main);">${a.action || a.details || 'Event logged'}</div>
            <div class="activity-time"><i class="fa-regular fa-clock"></i> ${timeAgo} ${a.email ? '• ' + a.email : ''}</div>
          </div>
        </div>
      `;
    }).join("");
  }
};

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString();
}

window.OwnerDashboard = OwnerDashboard;

document.addEventListener("DOMContentLoaded", () => {
  OwnerDashboard.init();
});
