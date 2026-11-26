/**
 * HireReady AI - Online Code Editor & Compiler Engine (code-editor.js)
 * Lightweight VS Code-like IDE powered by CodeMirror and real-time Judge0 CE Compiler.
 * Supports Python, JavaScript, C, C++, Java, C#, Go, and PHP.
 */

const CodeEditor = {
  editorInstance: null,
  activeLanguage: "python",
  fontSize: 14,
  activeTheme: "dracula",
  isRunning: false,
  activeOutputTab: "stdout", // stdout, stderr, metrics

  // Language configurations mapped to Judge0 CE runtime IDs and CodeMirror modes
  languages: {
    python: {
      name: "Python 3.11",
      icon: "fa-brands fa-python",
      color: "#38bdf8",
      extension: "py",
      filename: "solution.py",
      judge0Id: 92, // Python 3.11.2 (or fallback 71: Python 3.8.1)
      cmMode: "python",
      starterCode: `# LeetCode #1: Two Sum
# Input: First line contains target, second line contains space-separated numbers
import sys

def two_sum(nums, target):
    prev_map = {} # val -> index
    for i, n in enumerate(nums):
        diff = target - n
        if diff in prev_map:
            return [prev_map[diff], i]
        prev_map[n] = i
    return []

# Test with standard input or defaults
lines = sys.stdin.read().splitlines()
if len(lines) >= 2:
    target = int(lines[0])
    nums = [int(x) for x in lines[1].split()]
else:
    target = 9
    nums = [2, 7, 11, 15]

result = two_sum(nums, target)
print(f"Target: {target}")
print(f"Array:  {nums}")
print(f"Indices of Two Sum: {result}")
`
    },

    javascript: {
      name: "JavaScript (Node.js 18)",
      icon: "fa-brands fa-js",
      color: "#facc15",
      extension: "js",
      filename: "solution.js",
      judge0Id: 93, // Node.js 18.15.0
      cmMode: "javascript",
      starterCode: `// Two Sum Algorithm in JavaScript (Node.js)
const fs = require('fs');

function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  return [];
}

const input = fs.readFileSync(0, 'utf-8').trim().split('\\n');
let target = 9;
let nums = [2, 7, 11, 15];

if (input.length >= 2 && input[0]) {
  target = parseInt(input[0], 10);
  nums = input[1].split(' ').map(Number);
}

console.log("Target:", target);
console.log("Array:", nums);
console.log("Indices:", twoSum(nums, target));
`
    },

    cpp: {
      name: "C++ (GCC 14 / 9.2)",
      icon: "fa-solid fa-code",
      color: "#60a5fa",
      extension: "cpp",
      filename: "main.cpp",
      judge0Id: 54, // C++ (GCC 9.2.0)
      cmMode: "text/x-c++src",
      starterCode: `#include <iostream>
#include <vector>
#include <unordered_map>

using namespace std;

vector<int> twoSum(const vector<int>& nums, int target) {
    unordered_map<int, int> numMap;
    for (int i = 0; i < nums.size(); i++) {
        int complement = target - nums[i];
        if (numMap.count(complement)) {
            return {numMap[complement], i};
        }
        numMap[nums[i]] = i;
    }
    return {};
}

int main() {
    int target = 9;
    vector<int> nums = {2, 7, 11, 15};
    
    // Check if stdin is provided
    int userTarget, n;
    if (cin >> userTarget >> n) {
        target = userTarget;
        nums.clear();
        for (int i = 0; i < n; i++) {
            int val;
            cin >> val;
            nums.push_back(val);
        }
    }

    vector<int> result = twoSum(nums, target);
    cout << "Target: " << target << "\\n";
    cout << "Result Indices: [" << result[0] << ", " << result[1] << "]\\n";
    return 0;
}
`
    },

    c: {
      name: "C (GCC 9.2.0)",
      icon: "fa-solid fa-c",
      color: "#93c5fd",
      extension: "c",
      filename: "main.c",
      judge0Id: 50, // C (GCC 9.2.0)
      cmMode: "text/x-csrc",
      starterCode: `#include <stdio.h>

int main() {
    int a = 40, b = 2;
    // Read from standard input if available
    if (scanf("%d %d", &a, &b) == 2) {
        printf("Read inputs: %d and %d\\n", a, b);
    } else {
        printf("Default calculation:\\n");
    }
    printf("Sum: %d\\n", a + b);
    printf("Product: %d\\n", a * b);
    return 0;
}
`
    },

    java: {
      name: "Java (OpenJDK 17 / 13)",
      icon: "fa-brands fa-java",
      color: "#fb923c",
      extension: "java",
      filename: "Main.java",
      judge0Id: 62, // Java (OpenJDK 13.0.1) or 91
      cmMode: "text/x-java",
      starterCode: `import java.util.*;

public class Main {
    public static int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                return new int[] { map.get(complement), i };
            }
            map.put(nums[i], i);
        }
        return new int[] {};
    }

    public static void main(String[] args) {
        int target = 9;
        int[] nums = { 2, 7, 11, 15 };
        
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            target = sc.nextInt();
            int n = sc.hasNextInt() ? sc.nextInt() : 0;
            if (n > 0) {
                nums = new int[n];
                for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
            }
        }
        
        int[] result = twoSum(nums, target);
        System.out.println("Java Two Sum Target: " + target);
        System.out.println("Indices: " + Arrays.toString(result));
    }
}
`
    },

    csharp: {
      name: "C# (Mono 6.6)",
      icon: "fa-solid fa-hashtag",
      color: "#a855f7",
      extension: "cs",
      filename: "Program.cs",
      judge0Id: 51, // C# (Mono 6.6.0.161)
      cmMode: "text/x-csharp",
      starterCode: `using System;
using System.Collections.Generic;

public class Program {
    public static int[] TwoSum(int[] nums, int target) {
        var map = new Dictionary<int, int>();
        for (int i = 0; i < nums.Length; i++) {
            int complement = target - nums[i];
            if (map.ContainsKey(complement)) {
                return new int[] { map[complement], i };
            }
            map[nums[i]] = i;
        }
        return new int[] { };
    }

    public static void Main() {
        int target = 9;
        int[] nums = new int[] { 2, 7, 11, 15 };
        int[] result = TwoSum(nums, target);
        Console.WriteLine($"C# Two Sum Solution: [{result[0]}, {result[1]}]");
    }
}
`
    },

    go: {
      name: "Go (1.18 / 1.13)",
      icon: "fa-brands fa-golang",
      color: "#06b6d4",
      extension: "go",
      filename: "main.go",
      judge0Id: 60, // Go (1.13.5)
      cmMode: "text/x-go",
      starterCode: `package main

import (
	"fmt"
)

func twoSum(nums []int, target int) []int {
	m := make(map[int]int)
	for i, num := range nums {
		diff := target - num
		if j, ok := m[diff]; ok {
			return []int{j, i}
		}
		m[num] = i
	}
	return nil
}

func main() {
	target := 9
	nums := []int{2, 7, 11, 15}
	result := twoSum(nums, target)
	fmt.Printf("Go Algorithm Result: %v\\n", result)
}
`
    },

    php: {
      name: "PHP (8.2 / 7.4)",
      icon: "fa-brands fa-php",
      color: "#818cf8",
      extension: "php",
      filename: "index.php",
      judge0Id: 68, // PHP (7.4.1)
      cmMode: "php",
      starterCode: `<?php
function twoSum($nums, $target) {
    $map = [];
    foreach ($nums as $i => $num) {
        $diff = $target - $num;
        if (isset($map[$diff])) {
            return [$map[$diff], $i];
        }
        $map[$num] = $i;
    }
    return [];
}

$target = 9;
$nums = [2, 7, 11, 15];
$result = twoSum($nums, $target);

echo "PHP Execution Result:\\n";
echo "Target: " . $target . "\\n";
echo "Indices: [" . implode(", ", $result) . "]\\n";
?>
`
    }
  },

  // Initialize CodeMirror instance and UI
  init() {
    this.setupCodeMirror();
    this.setupLanguageSelector();
    this.updateEditorFileTab();
    this.setupKeyboardShortcuts();
  },

  // Setup CodeMirror
  setupCodeMirror() {
    const textarea = document.getElementById("ide-editor-area");
    if (!textarea) return;

    if (typeof CodeMirror === "undefined") {
      console.warn("CodeMirror CDN script not ready yet.");
      return;
    }

    // Initialize CodeMirror with VS Code configuration
    this.editorInstance = CodeMirror.fromTextArea(textarea, {
      lineNumbers: true,
      mode: this.languages[this.activeLanguage].cmMode,
      theme: this.activeTheme,
      indentUnit: 4,
      tabSize: 4,
      indentWithTabs: false,
      smartIndent: true,
      lineWrapping: false,
      matchBrackets: true,
      autoCloseBrackets: true,
      styleActiveLine: true
    });

    // Set initial starter code
    this.editorInstance.setValue(this.languages[this.activeLanguage].starterCode);

    // Track cursor movement for status bar
    this.editorInstance.on("cursorActivity", () => {
      this.updateCursorStatus();
    });

    // Adjust font size on editor container
    this.updateFontSize();
  },

  // Update cursor position in bottom status bar
  updateCursorStatus() {
    if (!this.editorInstance) return;
    const pos = this.editorInstance.getCursor();
    const el = document.getElementById("ide-status-cursor");
    if (el) {
      el.textContent = `Ln ${pos.line + 1}, Col ${pos.ch + 1}`;
    }
  },

  // Setup Language Selector dropdown
  setupLanguageSelector() {
    const select = document.getElementById("ide-language-select");
    if (!select) return;

    select.innerHTML = Object.entries(this.languages).map(([key, lang]) => `
      <option value="${key}" ${key === this.activeLanguage ? "selected" : ""}>${lang.name}</option>
    `).join("");

    select.addEventListener("change", (e) => {
      this.changeLanguage(e.target.value);
    });
  },

  // Change selected language
  changeLanguage(langKey) {
    if (!this.languages[langKey]) return;

    const currentCode = this.editorInstance ? this.editorInstance.getValue() : "";
    const isDefault = Object.values(this.languages).some(l => l.starterCode.trim() === currentCode.trim());

    // If code has been edited by user, prompt confirmation before replacing
    if (!isDefault && currentCode.trim().length > 0) {
      const replace = confirm("Load starter code for " + this.languages[langKey].name + "? (Cancel to keep current code)");
      if (replace) {
        this.activeLanguage = langKey;
        this.applyLanguageMode();
        this.editorInstance.setValue(this.languages[langKey].starterCode);
      } else {
        this.activeLanguage = langKey;
        this.applyLanguageMode();
      }
    } else {
      this.activeLanguage = langKey;
      this.applyLanguageMode();
      if (this.editorInstance) {
        this.editorInstance.setValue(this.languages[langKey].starterCode);
      }
    }

    this.updateEditorFileTab();
    if (window.App) {
      App.showToast(`Switched language to ${this.languages[langKey].name}`, "info");
    }
  },

  applyLanguageMode() {
    if (!this.editorInstance) return;
    const lang = this.languages[this.activeLanguage];
    this.editorInstance.setOption("mode", lang.cmMode);

    const statusLang = document.getElementById("ide-status-lang");
    if (statusLang) statusLang.textContent = lang.name;
  },

  updateEditorFileTab() {
    const lang = this.languages[this.activeLanguage];
    const tabEl = document.getElementById("ide-tab-filename");
    const iconEl = document.getElementById("ide-tab-icon");
    if (tabEl) tabEl.textContent = lang.filename;
    if (iconEl) iconEl.className = lang.icon;
  },

  // Theme switcher
  setTheme(themeName) {
    this.activeTheme = themeName;
    if (this.editorInstance) {
      this.editorInstance.setOption("theme", themeName);
    }
    if (window.App) {
      App.showToast(`Editor theme: ${themeName}`, "info");
    }
  },

  // Font size controls
  adjustFontSize(delta) {
    this.fontSize = Math.max(11, Math.min(22, this.fontSize + delta));
    this.updateFontSize();
  },

  updateFontSize() {
    const wrapper = document.querySelector(".ide-cm-wrapper .CodeMirror");
    if (wrapper) {
      wrapper.style.fontSize = `${this.fontSize}px`;
    }
    const valEl = document.getElementById("ide-font-size-val");
    if (valEl) valEl.textContent = `${this.fontSize}px`;
  },

  // Reset starter code
  resetStarterCode() {
    if (confirm("Reset editor to default challenge template for " + this.languages[this.activeLanguage].name + "?")) {
      if (this.editorInstance) {
        this.editorInstance.setValue(this.languages[this.activeLanguage].starterCode);
      }
      if (window.App) App.showToast("Editor reset to starter template.", "info");
    }
  },

  // Clear Code
  clearCode() {
    if (confirm("Clear editor contents?")) {
      if (this.editorInstance) {
        this.editorInstance.setValue("");
      }
      if (window.App) App.showToast("Editor cleared.", "info");
    }
  },

  // Copy Code
  copyCode() {
    if (!this.editorInstance) return;
    const code = this.editorInstance.getValue();
    navigator.clipboard.writeText(code).then(() => {
      const btn = document.getElementById("ide-btn-copy");
      if (btn) {
        btn.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
        setTimeout(() => {
          btn.innerHTML = `<i class="fa-solid fa-copy"></i> Copy`;
        }, 2000);
      }
      if (window.App) App.showToast("Code copied to clipboard!", "success");
    });
  },

  // Download Code
  downloadCode() {
    if (!this.editorInstance) return;
    const code = this.editorInstance.getValue();
    const lang = this.languages[this.activeLanguage];
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = lang.filename;
    a.click();
    URL.revokeObjectURL(url);
    if (window.App) App.showToast(`Downloaded ${lang.filename}`, "success");
  },

  // Clear Output Console
  clearOutput() {
    this.renderOutput({
      stdout: "",
      stderr: "",
      compile_output: "",
      time: null,
      memory: null,
      status: { description: "Ready" }
    });
    const viewport = document.getElementById("ide-console-viewport");
    if (viewport) {
      viewport.innerHTML = `
        <div class="ide-empty-state">
          <i class="fa-solid fa-terminal"></i>
          <div>Click <strong>Run Code</strong> or press <kbd style="background: rgba(255,255,255,0.1); padding: 2px 6px; border-radius: 4px;">Ctrl + Enter</kbd> to compile & execute.</div>
        </div>
      `;
    }
  },

  // Switch output tab
  switchOutputTab(tab) {
    this.activeOutputTab = tab;
    document.querySelectorAll(".ide-c-tab").forEach(t => {
      if (t.getAttribute("data-tab") === tab) {
        t.classList.add("active");
      } else {
        t.classList.remove("active");
      }
    });

    const outBox = document.getElementById("ide-output-stdout-box");
    const errBox = document.getElementById("ide-output-error-box");
    const metricsBox = document.getElementById("ide-output-metrics-box");

    if (outBox) outBox.style.display = tab === "stdout" ? "block" : "none";
    if (errBox) errBox.style.display = tab === "stderr" ? "block" : "none";
    if (metricsBox) metricsBox.style.display = tab === "metrics" ? "block" : "none";
  },

  // Keyboard shortcut Ctrl+Enter to Run
  setupKeyboardShortcuts() {
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        const editorPage = document.getElementById("page-code-editor");
        if (editorPage && editorPage.style.display !== "none") {
          e.preventDefault();
          this.runCode();
        }
      }
    });
  },

  // =========================================================================
  // REAL COMPILER EXECUTION (Judge0 CE Integration with Base64 & Fallbacks)
  // =========================================================================
  async runCode() {
    if (this.isRunning) return;

    if (!this.editorInstance) {
      this.setupCodeMirror();
      if (!this.editorInstance) return;
    }

    const code = this.editorInstance.getValue();
    if (!code.trim()) {
      if (window.App) App.showToast("Editor is empty. Write some code first!", "info");
      return;
    }

    const lang = this.languages[this.activeLanguage];
    const stdinInput = document.getElementById("ide-stdin-text")?.value || "";

    // Set UI to Running State
    this.isRunning = true;
    const runBtn = document.getElementById("ide-btn-run");
    const dot = document.getElementById("ide-compiler-dot");
    const statusText = document.getElementById("ide-status-compiler-desc");

    if (runBtn) {
      runBtn.disabled = true;
      runBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Executing...`;
    }
    if (dot) dot.className = "ide-dot running";
    if (statusText) statusText.textContent = "Compiling & executing...";

    // Show loading state in console
    const viewport = document.getElementById("ide-console-viewport");
    if (viewport) {
      viewport.innerHTML = `
        <div style="color: var(--blue-400); padding: 12px 0;">
          <i class="fa-solid fa-circle-notch fa-spin"></i> Submitting ${lang.name} code to secure compiler engine...
        </div>
      `;
    }

    try {
      // Helper for Base64 encoding compatible with UTF-8
      const toBase64 = (str) => btoa(unescape(encodeURIComponent(str)));
      const fromBase64 = (b64) => b64 ? decodeURIComponent(escape(atob(b64))) : "";

      const payload = {
        source_code: toBase64(code),
        language_id: lang.judge0Id,
        stdin: stdinInput ? toBase64(stdinInput) : ""
      };

      // Submit execution to Judge0 CE API with wait=true
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000); // 18s timeout

      const response = await fetch("https://ce.judge0.com/submissions?base64_encoded=true&wait=true", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Compiler service returned HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      // Decode Base64 fields
      const stdout = fromBase64(result.stdout);
      const stderr = fromBase64(result.stderr);
      const compileOutput = fromBase64(result.compile_output);
      const executionStatus = result.status || { id: 3, description: "Executed" };

      this.renderOutput({
        stdout: stdout || (compileOutput || stderr ? "" : "[Program completed with no output]"),
        stderr: stderr || "",
        compile_output: compileOutput || "",
        time: result.time ? `${result.time}s` : "0.01s",
        memory: result.memory ? `${(result.memory / 1024).toFixed(2)} MB` : "N/A",
        status: executionStatus
      });

      // Show toast status
      if (executionStatus.id === 3) { // Accepted / Success
        if (dot) dot.className = "ide-dot";
        if (statusText) statusText.textContent = `Completed (${result.time || '0.01'}s)`;
        if (window.App) App.showToast("Execution completed successfully!", "success");
      } else if (executionStatus.id === 6) { // Compilation Error
        if (dot) dot.className = "ide-dot error";
        if (statusText) statusText.textContent = "Compilation Error";
        this.switchOutputTab("stderr");
        if (window.App) App.showToast("Compilation Error. Check Diagnostics tab.", "error");
      } else {
        if (dot) dot.className = "ide-dot error";
        if (statusText) statusText.textContent = executionStatus.description || "Runtime Error";
        if (window.App) App.showToast(executionStatus.description || "Execution error", "error");
      }

    } catch (err) {
      console.warn("Remote Judge0 failed, attempting local Python execution sandbox:", err.message);

      // Fallback: Local Python execution sandbox
      try {
        const localRes = await API.post("/ai/execute-code", {
          language: this.activeLanguage,
          code: code,
          stdin: stdinInput
        });

        if (localRes.success && localRes.data) {
          const res = localRes.data;
          this.renderOutput({
            stdout: res.stdout || (!res.stderr ? "[Program completed with no output]" : ""),
            stderr: res.stderr || "",
            compile_output: "",
            time: `${(res.executionTimeMs / 1000).toFixed(2)}s`,
            memory: "Local Sandbox",
            status: { id: res.exitCode === 0 ? 3 : 11, description: res.exitCode === 0 ? "Accepted" : "Runtime Error" }
          });
          if (dot) dot.className = res.exitCode === 0 ? "ide-dot" : "ide-dot error";
          if (statusText) statusText.textContent = res.exitCode === 0 ? `Completed (${(res.executionTimeMs/1000).toFixed(2)}s)` : "Runtime Error";
          if (window.App) App.showToast(res.exitCode === 0 ? "Execution completed successfully!" : "Execution error", res.exitCode === 0 ? "success" : "error");
          return;
        }
      } catch (localErr) {
        console.error("Local fallback also failed:", localErr);
      }

      if (dot) dot.className = "ide-dot error";
      if (statusText) statusText.textContent = "Compiler Service Error";

      if (viewport) {
        viewport.innerHTML = `
          <div style="background: rgba(239, 68, 68, 0.1); border-left: 3px solid var(--accent-rose); padding: 14px; border-radius: var(--radius-sm); color: #fca5a5;">
            <strong><i class="fa-solid fa-triangle-exclamation"></i> Compiler Service Communication Failure</strong>
            <p style="font-size: 0.85rem; margin-top: 6px; line-height: 1.5; color: #f1f5f9;">
              ${this.escapeHTML(err.message)}
            </p>
            <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 8px;">
              Diagnostics: Failed to reach remote compiler execution service (https://ce.judge0.com). Verify your internet connection or configure an internal compiler route.
            </div>
          </div>
        `;
      }
      if (window.App) App.showToast("Compiler service error: " + err.message, "error");
    } finally {
      this.isRunning = false;
      if (runBtn) {
        runBtn.disabled = false;
        runBtn.innerHTML = `<i class="fa-solid fa-play"></i> Run Code`;
      }
    }
  },

  // Render output panels
  renderOutput(data) {
    const viewport = document.getElementById("ide-console-viewport");
    if (!viewport) return;

    const hasErrors = data.stderr || data.compile_output;

    viewport.innerHTML = `
      <!-- Program Output Tab (stdout) -->
      <div id="ide-output-stdout-box" style="display: ${this.activeOutputTab === 'stdout' ? 'block' : 'none'};">
        ${data.stdout ? `
          <div class="ide-output-stdout">${this.escapeHTML(data.stdout)}</div>
        ` : `
          <div style="color: var(--text-dim); font-size: 0.85rem;">[No standard output generated]</div>
        `}
      </div>

      <!-- Errors & Compilation Tab -->
      <div id="ide-output-error-box" style="display: ${this.activeOutputTab === 'stderr' ? 'block' : 'none'};">
        ${data.compile_output ? `
          <div class="ide-output-compile">
            <strong><i class="fa-solid fa-bug"></i> Compilation Errors:</strong>
            <pre style="margin-top: 6px; font-family: inherit;">${this.escapeHTML(data.compile_output)}</pre>
          </div>
        ` : ''}

        ${data.stderr ? `
          <div class="ide-output-stderr" style="margin-top: 10px;">
            <strong><i class="fa-solid fa-circle-exclamation"></i> Standard Error / Runtime Trace:</strong>
            <pre style="margin-top: 6px; font-family: inherit;">${this.escapeHTML(data.stderr)}</pre>
          </div>
        ` : ''}

        ${!hasErrors ? `
          <div style="color: var(--accent-emerald); font-size: 0.85rem;">
            <i class="fa-solid fa-circle-check"></i> Zero compilation errors or runtime warnings reported.
          </div>
        ` : ''}
      </div>

      <!-- Metrics Tab -->
      <div id="ide-output-metrics-box" style="display: ${this.activeOutputTab === 'metrics' ? 'block' : 'none'};">
        <div class="ide-metrics-card">
          <div class="ide-metric-item">
            <span class="ide-metric-lbl">Status</span>
            <span class="ide-metric-val" style="color: ${data.status.id === 3 ? 'var(--accent-emerald)' : 'var(--accent-rose)'};">
              ${this.escapeHTML(data.status.description || 'Unknown')}
            </span>
          </div>
          <div class="ide-metric-item">
            <span class="ide-metric-lbl">Execution Time</span>
            <span class="ide-metric-val">${this.escapeHTML(data.time || '—')}</span>
          </div>
          <div class="ide-metric-item">
            <span class="ide-metric-lbl">Memory Used</span>
            <span class="ide-metric-val">${this.escapeHTML(data.memory || '—')}</span>
          </div>
          <div class="ide-metric-item">
            <span class="ide-metric-lbl">Language</span>
            <span class="ide-metric-val">${this.languages[this.activeLanguage].name}</span>
          </div>
        </div>
      </div>
    `;

    // Update error badge in tab
    const errTabBadge = document.getElementById("ide-err-tab-badge");
    if (errTabBadge) {
      if (hasErrors) {
        errTabBadge.style.display = "inline-flex";
      } else {
        errTabBadge.style.display = "none";
      }
    }
  },

  escapeHTML(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
};

window.CodeEditor = CodeEditor;
