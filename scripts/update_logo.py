import os
import glob
import re

def update_css():
    css_add = """
/* Brand Official Logo Styles */
.brand-logo-img {
  height: 38px;
  width: auto;
  max-width: 175px;
  object-fit: contain;
  display: block;
  transition: transform 0.2s ease;
}
.brand-logo-img:hover {
  transform: scale(1.02);
}
[data-theme="dark"] .brand-logo-img.light-logo {
  display: none !important;
}
[data-theme="dark"] .brand-logo-img.dark-logo {
  display: block !important;
}
:root:not([data-theme="dark"]) .brand-logo-img.dark-logo {
  display: none !important;
}
:root:not([data-theme="dark"]) .brand-logo-img.light-logo {
  display: block !important;
}
"""
    for base in ['frontend/css/main.css', 'C:/Users/hp/OneDrive/Desktop/hireready/frontend/css/main.css']:
        if os.path.exists(base):
            with open(base, 'r', encoding='utf-8') as f:
                c = f.read()
            if '.brand-logo-img' not in c:
                c = c.replace('.logo-container {', css_add + '\n.logo-container {')
                with open(base, 'w', encoding='utf-8') as f:
                    f.write(c)
                print(f"Updated {base}")

def update_auth_js():
    for base in ['frontend/js/auth.js', 'C:/Users/hp/OneDrive/Desktop/hireready/frontend/js/auth.js']:
        if os.path.exists(base):
            with open(base, 'r', encoding='utf-8') as f:
                c = f.read()

            # Replace owner logo in auth.js
            old_owner_logo = """          <div class="logo-container">
            <div class="logo-icon"><i class="fa-solid fa-crown" style="color: var(--accent-amber);"></i></div>
            <span class="gradient-text">HireReady Admin</span>
          </div>"""
            new_owner_logo = """          <a href="../index.html" class="logo-container" style="text-decoration: none; gap: 8px; display: flex; align-items: center;">
            <img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady">
            <img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady">
            <span class="badge" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; font-size: 0.65rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid rgba(245, 158, 11, 0.3);">Admin</span>
          </a>"""

            # Replace student logo in auth.js
            old_student_logo = """          <div class="logo-container">
            <div class="logo-icon"><i class="fa-solid fa-rocket"></i></div>
            <span class="gradient-text">HireReady</span>
          </div>"""
            new_student_logo = """          <a href="../index.html" class="logo-container" style="text-decoration: none; gap: 8px;">
            <img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady">
            <img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady">
          </a>"""

            if old_owner_logo in c:
                c = c.replace(old_owner_logo, new_owner_logo)
            if old_student_logo in c:
                c = c.replace(old_student_logo, new_student_logo)

            with open(base, 'w', encoding='utf-8') as f:
                f.write(c)
            print(f"Updated {base}")

def update_html_files():
    # Update index.html
    for idx_path in ['frontend/index.html', 'C:/Users/hp/OneDrive/Desktop/hireready/frontend/index.html']:
        if os.path.exists(idx_path):
            with open(idx_path, 'r', encoding='utf-8') as f:
                content = f.read()

            # Add favicon
            if 'favicon.png' not in content:
                content = content.replace('</head>', '  <link rel="icon" type="image/png" href="assets/images/favicon.png">\n</head>')

            # Replace logo
            old_logo = """        <div class="logo-container">
          <div class="logo-icon"><i class="fa-solid fa-rocket"></i></div>
          <span class="gradient-text">HireReady</span>
        </div>"""
            new_logo = """        <a href="index.html" class="logo-container" style="text-decoration: none; gap: 8px;">
          <img src="assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady">
          <img src="assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady">
        </a>"""
            content = content.replace(old_logo, new_logo)

            with open(idx_path, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"Updated {idx_path}")

    # Update pages
    for root in ['frontend/pages', 'C:/Users/hp/OneDrive/Desktop/hireready/frontend/pages']:
        if not os.path.exists(root):
            continue
        for fpath in glob.glob(os.path.join(root, '*.html')):
            with open(fpath, 'r', encoding='utf-8') as f:
                c = f.read()

            # Favicon
            if 'favicon.png' not in c:
                c = c.replace('</head>', '  <link rel="icon" type="image/png" href="../assets/images/favicon.png">\n</head>')

            fname = os.path.basename(fpath)
            if fname == 'login.html':
                c = re.sub(
                    r'<div class="logo-icon"><i class="fa-solid fa-rocket"></i></div>',
                    r'<div style="margin-bottom: 14px; display: flex; justify-content: center;"><img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady" style="height: 46px;"><img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady" style="height: 46px;"></div>',
                    c
                )
            elif fname == 'register.html':
                c = re.sub(
                    r'<div class="logo-icon"><i class="fa-solid fa-user-plus"></i></div>',
                    r'<div style="margin-bottom: 14px; display: flex; justify-content: center;"><img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady" style="height: 46px;"><img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady" style="height: 46px;"></div>',
                    c
                )
            elif fname == 'owner-login.html':
                c = re.sub(
                    r'<div class="auth-header">\s*<h2>',
                    '''<div class="auth-header">
        <div style="margin-bottom: 14px; display: flex; justify-content: center; align-items: center; gap: 8px;">
          <img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady" style="height: 46px;">
          <img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady" style="height: 46px;">
          <span style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; font-size: 0.72rem; font-weight: 700; padding: 3px 8px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid rgba(245, 158, 11, 0.3);">Owner</span>
        </div>
        <h2>''',
                    c
                )

            # Also replace any static sidebar logo in pages
            c = re.sub(
                r'<div class="logo-container">\s*<div class="logo-icon"><i class="fa-solid fa-rocket"></i></div>\s*<span class="gradient-text">HireReady</span>\s*</div>',
                '''<a href="../index.html" class="logo-container" style="text-decoration: none; gap: 8px;">
            <img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady">
            <img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady">
          </a>''',
                c
            )
            c = re.sub(
                r'<div class="logo-container">\s*<div class="logo-icon"><i class="fa-solid fa-crown"[^>]*></i></div>\s*<span class="gradient-text">HireReady Admin</span>\s*</div>',
                '''<a href="../index.html" class="logo-container" style="text-decoration: none; gap: 8px; display: flex; align-items: center;">
            <img src="../assets/images/logo-transparent.png" class="brand-logo-img light-logo" alt="HireReady">
            <img src="../assets/images/logo-dark.png" class="brand-logo-img dark-logo" alt="HireReady">
            <span class="badge" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; font-size: 0.65rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid rgba(245, 158, 11, 0.3);">Admin</span>
          </a>''',
                c
            )

            with open(fpath, 'w', encoding='utf-8') as f:
                f.write(c)
            print(f"Updated {fpath}")

if __name__ == '__main__':
    update_css()
    update_auth_js()
    update_html_files()
    print("Done updating all files!")
