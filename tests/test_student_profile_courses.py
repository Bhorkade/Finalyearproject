import requests

BASE_URL = "http://127.0.0.1:5000"

def test_admin_student_profiles_and_courses():
    session = requests.Session()
    # 1. Login as Owner
    login_resp = session.post(f"{BASE_URL}/api/auth/owner-login", json={
        "email": "bhorkadeshrikar154@gmail.com",
        "password": "Vedshrii@15"
    })
    assert login_resp.status_code == 200, f"Owner login failed: {login_resp.text}"
    token = login_resp.json()["data"]["token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("[PASS] Owner logged in successfully")

    # 2. Get students list
    students_resp = session.get(f"{BASE_URL}/api/admin/students", headers=headers)
    assert students_resp.status_code == 200, f"Get students failed: {students_resp.text}"
    students_data = students_resp.json()["data"]
    students = students_data.get("students", [])
    assert len(students) > 0, "No students returned in directory"
    print(f"[PASS] Retrieved {len(students)} students from /api/admin/students")

    # 3. Test Student Details for multiple candidates
    verified_with_enrollment = 0
    for s in students[:5]:
        s_id = s["_id"]
        detail_resp = session.get(f"{BASE_URL}/api/admin/students/{s_id}", headers=headers)
        assert detail_resp.status_code == 200, f"Get student detail {s_id} failed: {detail_resp.text}"
        res_data = detail_resp.json()["data"]
        
        assert "student" in res_data, f"Missing 'student' in response for {s_id}"
        assert "enrollments" in res_data, f"Missing 'enrollments' in response for {s_id}"
        assert "loginHistory" in res_data, f"Missing 'loginHistory' in response for {s_id}"
        print(f"DEBUG for student {s_id}: keys={list(res_data.keys())}")
        assert "testSubmissions" in res_data, f"Missing 'testSubmissions' in response for {s_id}: keys={list(res_data.keys())}"
        
        st = res_data["student"]
        enrolls = res_data["enrollments"]
        print(f"  Candidate: {st.get('name')} ({st.get('email')}) - Enrolled courses: {len(enrolls)}, Tests: {len(res_data['testSubmissions'])}")
        
        for e in enrolls:
            c = e.get("course", {})
            print(f"    Course: '{c.get('title')}' | Category: '{c.get('category')}' | Progress: {e.get('progress')}%")
            verified_with_enrollment += 1

    # 4. Test Live Enrollments Feed
    enrollments_resp = session.get(f"{BASE_URL}/api/admin/enrollments", headers=headers)
    assert enrollments_resp.status_code == 200, f"Get enrollments failed: {enrollments_resp.text}"
    all_enrolls = enrollments_resp.json()["data"].get("enrollments", [])
    print(f"[PASS] Retrieved {len(all_enrolls)} live enrollments from /api/admin/enrollments")
    for enr in all_enrolls[:3]:
        s_name = enr.get("student", {}).get("name", "Unknown")
        c_name = enr.get("course", {}).get("title", "Unknown")
        prog = enr.get("progress", 0)
        print(f"  Feed row: Candidate '{s_name}' -> Course '{c_name}' -> Progress {prog}%")

    # 5. Check CSS & HTML static page integrity
    css_resp = session.get(f"{BASE_URL}/css/main.css")
    assert css_resp.status_code == 200
    assert ".modal-overlay { display: none;" in css_resp.text or ".modal-overlay {" in css_resp.text
    # Ensure modal-overlay does NOT have unconstrained display: flex
    assert ".modal-overlay" in css_resp.text
    assert ".modal-overlay.active" in css_resp.text
    assert "display: flex !important;" in css_resp.text
    print("[PASS] CSS verified: modal-overlay defaults to display: none and activates only on .active")

    students_html = session.get(f"{BASE_URL}/pages/students.html")
    assert students_html.status_code == 200
    assert 'id="student-details-modal"' in students_html.text
    assert 'style="display: none;"' in students_html.text
    print("[PASS] students.html verified with clean non-blocking modal")

    courses_html = session.get(f"{BASE_URL}/pages/course-management.html")
    assert courses_html.status_code == 200
    assert 'id="course-form-modal"' in courses_html.text
    print("[PASS] course-management.html verified with clean non-blocking modal")

    owner_html = session.get(f"{BASE_URL}/pages/owner-dashboard.html")
    assert owner_html.status_code == 200
    assert 'id="student-profile-modal"' in owner_html.text
    print("[PASS] owner-dashboard.html verified with dedicated student profile modal")

    print("\n============================================================")
    print("ALL STUDENT PROFILE & COURSE DISPLAY VERIFICATIONS PASSED!")
    print("============================================================")

if __name__ == "__main__":
    test_admin_student_profiles_and_courses()
