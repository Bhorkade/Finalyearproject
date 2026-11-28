import requests

BASE_URL = "http://127.0.0.1:5000"

def test_ats_empty_state_and_upload():
    session = requests.Session()
    test_email = "test_ats_empty@hireready.ai"
    password = "TestPassword123!"

    # 1. Register new student
    reg_resp = session.post(f"{BASE_URL}/api/auth/register", json={
        "name": "ATS Test Student",
        "email": test_email,
        "password": password,
        "targetRole": "Full-Stack Engineer"
    })
    if reg_resp.status_code not in (200, 201):
        # Already registered, log in
        login_resp = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": test_email,
            "password": password
        })
        assert login_resp.status_code == 200
    
    # 2. Check /api/auth/me before any resume is uploaded
    me_resp = session.get(f"{BASE_URL}/api/auth/me")
    assert me_resp.status_code == 200
    user_data = me_resp.json()["data"]["user"]
    print("User atsScore before upload:", user_data.get("atsScore"))
    assert user_data.get("atsScore") is None or user_data.get("atsScore") == 0, f"Expected None/0 before upload, got: {user_data.get('atsScore')}"

    # 3. Check /api/ats/latest before upload
    latest_resp = session.get(f"{BASE_URL}/api/ats/latest")
    assert latest_resp.status_code == 200
    analysis = latest_resp.json()["data"]["analysis"]
    print("Latest analysis before upload:", analysis)
    assert analysis is None, f"Expected None for analysis before upload, got: {analysis}"
    print("[PASS] Verified: Clean empty state when no resume uploaded!")

    # 4. Upload a real resume
    resume_content = (
        "John Doe\n"
        "Email: john.doe@example.com | Phone: +1-555-0199 | Location: San Francisco, CA | LinkedIn: linkedin.com/in/johndoe\n"
        "Professional Summary\n"
        "Dynamic Software Engineer with experience in Python, Flask, React, and MongoDB.\n"
        "Technical Skills\n"
        "Python, JavaScript, React, Docker, MongoDB, SQL, Git, Linux, Flask\n"
        "Experience\n"
        "Software Engineer at Acme Corp (2023 - Present)\n"
        "Developed web applications and microservices using Python and Flask.\n"
        "Education\n"
        "B.S. in Computer Science, University of Technology, 2023\n"
    ).encode("utf-8")

    files = {
        "resume": ("john_doe_resume.docx", resume_content, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
    }
    # Note: text-based upload works with pdf or docx, let's use valid docx or pdf from sample materials
    sample_mat = "uploads/materials/mat-starter-1792075896994-20-Top_100_Technical_Interview_Questions.pdf"
    with open(sample_mat, "rb") as f:
        pdf_bytes = f.read()

    files = {
        "resume": ("test_resume.pdf", pdf_bytes, "application/pdf")
    }
    upload_resp = session.post(f"{BASE_URL}/api/ats/analyze", files=files, data={"jobDescription": "Software Engineer Python React"})
    assert upload_resp.status_code == 200, f"Upload failed: {upload_resp.text}"
    upload_data = upload_resp.json()["data"]
    real_score = upload_data.get("score")
    print(f"[PASS] Resume scanned! Computed real ATS score: {real_score}/100")
    assert real_score > 0, "Score should be > 0"

    # 5. Check /api/ats/latest after upload
    latest_resp2 = session.get(f"{BASE_URL}/api/ats/latest")
    assert latest_resp2.status_code == 200
    analysis2 = latest_resp2.json()["data"]["analysis"]
    assert analysis2 is not None
    assert analysis2["atsScore"] == real_score
    print(f"[PASS] /api/ats/latest correctly returns uploaded analysis with score {analysis2['atsScore']}")

    print("\n============================================================")
    print("ALL ATS EMPTY STATE & CONDITIONAL SCORING TESTS PASSED 100%!")
    print("============================================================")

if __name__ == "__main__":
    test_ats_empty_state_and_upload()
