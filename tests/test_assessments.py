import requests

BASE = 'http://127.0.0.1:5000'
s = requests.Session()

# 1. Login as Admin
login_res = s.post(f'{BASE}/api/auth/owner-login', json={
    'email': 'bhorkadeshrikar154@gmail.com',
    'password': 'Vedshrii@15'
})
assert login_res.status_code == 200, f'Owner login failed: {login_res.text}'
print('[PASS] Admin login authenticated successfully')

# 2. Get Assessments list as Admin
tests_res = s.get(f'{BASE}/api/tests')
assert tests_res.status_code == 200, f'Get tests failed: {tests_res.text}'
tests_data = tests_res.json()['data']['tests']
print(f'[PASS] Admin retrieved {len(tests_data)} scheduled assessments')

# 3. Admin schedules a new assessment
new_test_payload = {
    'title': 'System Design & Scalability Quiz',
    'description': 'Evaluating caching, load balancers, database sharding, and CAP theorem.',
    'category': 'System Design',
    'difficulty': 'Medium',
    'duration_minutes': 20,
    'passing_percentage': 70,
    'questions': [
        {
            'question': 'Which theorem states that a distributed system cannot simultaneously provide Consistency, Availability, and Partition Tolerance?',
            'options': ['Amortization Theorem', 'CAP Theorem', 'Little Law', 'Moore Law'],
            'correct_option': 1,
            'marks': 5,
            'explanation': 'Eric Brewer CAP theorem establishes the trade-off in distributed data stores.'
        },
        {
            'question': 'Which cache eviction policy discards items that have not been accessed for the longest time?',
            'options': ['FIFO', 'LRU (Least Recently Used)', 'LFU (Least Frequently Used)', 'Random'],
            'correct_option': 1,
            'marks': 5,
            'explanation': 'LRU keeps recently accessed items near the head and drops items untouched for the longest duration.'
        }
    ]
}
create_res = s.post(f'{BASE}/api/tests', json=new_test_payload)
assert create_res.status_code == 201, f'Create test failed: {create_res.text}'
created_test = create_res.json()['data']['test']
test_id = created_test['id']
test_title = created_test['title']
print(f'[PASS] Admin scheduled new assessment: {test_title} (ID: {test_id})')

# 4. Register and Login as Student
student_session = requests.Session()
test_email = 'student.assessment.test@hireready.ai'
test_pwd = 'StudentPassword123!'

# Try register first, or login if already exists
reg_res = student_session.post(f'{BASE}/api/auth/register', json={
    'name': 'Priya Sharma',
    'email': test_email,
    'password': test_pwd,
    'targetRole': 'Full-Stack Developer'
})

stu_login = student_session.post(f'{BASE}/api/auth/login', json={
    'email': test_email,
    'password': test_pwd
})
assert stu_login.status_code == 200, f'Student login failed: {stu_login.text}'
print(f'[PASS] Student {test_email} logged in successfully')

# 5. Student submits answers
sub_payload = {
    'answers': {'0': 1, '1': 1}, # Both correct!
    'time_spent_seconds': 145
}
sub_res = student_session.post(f'{BASE}/api/tests/{test_id}/submit', json=sub_payload)
assert sub_res.status_code == 200, f'Submit failed: {sub_res.text}'
result = sub_res.json()['data']['result']
score = result['score']
total_marks = result['total_marks']
pct = result['percentage']
passed = result['passed']
assert score == 10, f'Score should be 10, got {score}'
assert pct == 100.0, f'Percentage should be 100%, got {pct}'
assert passed is True, 'Should have passed'
print(f'[PASS] Student test submission graded by server -> Score: {score}/{total_marks} ({pct}%) Passed: {passed}')

# 6. Admin views submissions
subs_res = s.get(f'{BASE}/api/tests/{test_id}/submissions')
assert subs_res.status_code == 200, f'Get submissions failed: {subs_res.text}'
subs_data = subs_res.json()['data']
assert subs_data['total_submissions'] >= 1, 'Submission count should be at least 1'
print(f'[PASS] Admin viewed submissions: Total={subs_data["total_submissions"]}, Pass Rate={subs_data["pass_rate"]}%, Avg Score={subs_data["average_score"]}')

# 7. Student checks history
hist_res = student_session.get(f'{BASE}/api/tests/student/history')
assert hist_res.status_code == 200, f'History failed: {hist_res.text}'
history = hist_res.json()['data']['history']
assert len(history) >= 1, 'Student history should contain attempt'
print(f'[PASS] Student verified test history ({len(history)} records)')

# 8. Check HTML pages
pages = ['/pages/owner-dashboard.html', '/pages/mock-tests.html']
for p in pages:
    r = s.get(f'{BASE}{p}')
    assert r.status_code == 200, f'Page {p} returned {r.status_code}'
    print(f'[PASS] Page {p} served (HTTP 200, {len(r.text)} bytes)')

print('\n============================================================')
print('ALL ASSESSMENT ENGINE & DE-AI VERIFICATIONS PASSED 100%!')
print('============================================================')
