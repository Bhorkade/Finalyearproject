import re
from datetime import datetime, timedelta
from bson import ObjectId
from config import tests_col, test_submissions_col, activities_col, users_col, serialize_doc

DEFAULT_SEEDED_TESTS = [
    {
        "title": "Full-Stack Web Development Readiness Assessment",
        "description": "Comprehensive evaluation of Modern JavaScript, React architecture, Node.js backend principles, and RESTful APIs.",
        "category": "Web Development",
        "difficulty": "Medium",
        "duration_minutes": 30,
        "passing_percentage": 60,
        "status": "active",
        "target_course": "all",
        "scheduled_start": (datetime.utcnow() - timedelta(days=1)).isoformat(),
        "scheduled_end": (datetime.utcnow() + timedelta(days=30)).isoformat(),
        "questions": [
            {
                "id": 1,
                "question": "What does the JavaScript expression `typeof NaN` evaluate to?",
                "options": ["'undefined'", "'number'", "'object'", "'NaN'"],
                "correct_option": 1,
                "marks": 2,
                "explanation": "In JavaScript, NaN (Not-a-Number) is a special numeric value conforming to IEEE-754 floating point, so `typeof NaN` returns 'number'."
            },
            {
                "id": 2,
                "question": "Which mechanism enables JavaScript closures to access outer function variables even after the outer function has returned?",
                "options": [
                    "Global Scope Inheritance",
                    "Lexical Environment reference retained on the heap",
                    "Event Loop Microtask Queue",
                    "Prototype Chain Delegation"
                ],
                "correct_option": 1,
                "marks": 2,
                "explanation": "A closure retains a reference to its outer Lexical Environment record stored on the heap, preventing garbage collection."
            },
            {
                "id": 3,
                "question": "What is the primary architectural purpose of React's `useEffect` dependency array?",
                "options": [
                    "To allocate memory for the effect callback",
                    "To declare reactive values so React knows when to re-synchronize the effect",
                    "To convert asynchronous operations into synchronous executions",
                    "To trigger a parent component re-render"
                ],
                "correct_option": 1,
                "marks": 2,
                "explanation": "The dependency array informs React when any referenced state or prop has changed, triggering re-execution of the effect."
            },
            {
                "id": 4,
                "question": "Which HTTP status code is most appropriate when a client request is well-formed but cannot be processed due to semantic validation errors?",
                "options": ["400 Bad Request", "401 Unauthorized", "422 Unprocessable Entity", "500 Internal Server Error"],
                "correct_option": 2,
                "marks": 2,
                "explanation": "RFC 4918 specifies 422 Unprocessable Entity for requests with valid syntax but semantic errors (e.g., failing field validations)."
            },
            {
                "id": 5,
                "question": "In Node.js, what is the key difference between `process.nextTick()` and `setImmediate()`?",
                "options": [
                    "process.nextTick() fires before the next event loop tick; setImmediate() runs on the check phase",
                    "setImmediate() runs before any I/O callbacks; process.nextTick() runs after timers",
                    "process.nextTick() spawns a new worker thread; setImmediate() does not",
                    "Both execute at identical microtask priorities"
                ],
                "correct_option": 0,
                "marks": 2,
                "explanation": "process.nextTick() callbacks are processed immediately after the current operation before the event loop continues, whereas setImmediate() queues callbacks in the Check phase."
            },
            {
                "id": 6,
                "question": "Which CSS layout property prevents flex items from shrinking below their content size?",
                "options": ["flex-grow: 1", "flex-shrink: 0", "align-self: stretch", "flex-basis: auto"],
                "correct_option": 1,
                "marks": 2,
                "explanation": "Setting `flex-shrink: 0` explicitly prohibits the flex item from compressing when container space is constrained."
            },
            {
                "id": 7,
                "question": "In MongoDB, what does a compound index on `{ company: 1, salary: -1 }` support most efficiently?",
                "options": [
                    "Queries filtering only on salary",
                    "Queries filtering on company and sorting by salary descending",
                    "Full-text search across both fields",
                    "Automatic shard key replication"
                ],
                "correct_option": 1,
                "marks": 2,
                "explanation": "Compound indexes follow the ESR rule (Equality, Sort, Range) and support queries matching the index prefix (company) followed by sort on salary."
            },
            {
                "id": 8,
                "question": "What is the primary security defense against Cross-Site Request Forgery (CSRF) in modern web applications?",
                "options": [
                    "Using HTTPS SSL certificates only",
                    "Anti-CSRF tokens / SameSite cookie policy (SameSite=Lax/Strict)",
                    "Minifying client-side JavaScript bundles",
                    "Disabling browser LocalStorage"
                ],
                "correct_option": 1,
                "marks": 2,
                "explanation": "Using SameSite cookies alongside cryptographic CSRF tokens ensures cross-origin requests cannot hijack authenticated browser sessions."
            }
        ]
    },
    {
        "title": "Data Structures & Core Algorithms Sprint Assessment",
        "description": "Rigorous timed assessment of algorithmic complexity, data structures (Trees, Graphs, Stacks), and searching/sorting mechanisms.",
        "category": "DSA & Algorithms",
        "difficulty": "Hard",
        "duration_minutes": 25,
        "passing_percentage": 65,
        "status": "active",
        "target_course": "all",
        "scheduled_start": (datetime.utcnow() - timedelta(days=2)).isoformat(),
        "scheduled_end": (datetime.utcnow() + timedelta(days=30)).isoformat(),
        "questions": [
            {
                "id": 1,
                "question": "What is the worst-case time complexity of QuickSort when bad pivots are repeatedly chosen?",
                "options": ["O(N log N)", "O(N)", "O(N²)", "O(2^N)"],
                "correct_option": 2,
                "marks": 3,
                "explanation": "When unbalanced partitions occur (e.g., smallest or largest element always picked on a sorted array), QuickSort degenerates to O(N²)."
            },
            {
                "id": 2,
                "question": "Which data structure provides amortized O(1) time complexity for insertion, deletion, and lookup on average?",
                "options": ["Binary Search Tree", "Hash Table", "Doubly Linked List", "Min-Heap"],
                "correct_option": 1,
                "marks": 3,
                "explanation": "Hash Tables provide O(1) average-time operations using hash functions and collision resolution strategies."
            },
            {
                "id": 3,
                "question": "Which graph traversal algorithm uses a First-In-First-Out (FIFO) queue and is optimal for finding the shortest path on unweighted graphs?",
                "options": ["Depth-First Search (DFS)", "Breadth-First Search (BFS)", "Topological Sort", "Floyd-Warshall Algorithm"],
                "correct_option": 1,
                "marks": 3,
                "explanation": "BFS explores vertices level-by-level using a FIFO queue, guaranteeing the minimum edge distance on unweighted graphs."
            },
            {
                "id": 4,
                "question": "What is the height of a balanced Binary Search Tree containing N nodes (e.g. AVL or Red-Black Tree)?",
                "options": ["O(1)", "O(log N)", "O(N)", "O(N log N)"],
                "correct_option": 1,
                "marks": 3,
                "explanation": "Self-balancing binary trees maintain maximum height bounded by O(log N), ensuring O(log N) operations."
            },
            {
                "id": 5,
                "question": "In dynamic programming, which property allows a problem to be solved efficiently by combining optimal solutions to subproblems?",
                "options": ["Greedy Choice Property", "Optimal Substructure", "Divide and Concurrence", "Non-overlapping intervals"],
                "correct_option": 1,
                "marks": 3,
                "explanation": "Optimal substructure means an optimal solution to the problem contains optimal solutions to its subproblems."
            },
            {
                "id": 6,
                "question": "What data structure is used internally by Dijkstra's algorithm to retrieve the closest unvisited vertex in O(log V) time?",
                "options": ["Array", "Priority Queue (Min-Heap)", "Stack", "Bloom Filter"],
                "correct_option": 1,
                "marks": 3,
                "explanation": "A Min-Heap priority queue allows extraction of the minimum distance vertex in O(log V) time."
            }
        ]
    }
]


def seed_default_tests():
    """Seeds realistic scheduled tests if tests collection is empty."""
    try:
        if tests_col.count_documents({}) == 0:
            for item in DEFAULT_SEEDED_TESTS:
                test_doc = dict(item)
                test_doc["created_at"] = datetime.utcnow()
                test_doc["updated_at"] = datetime.utcnow()
                test_doc["created_by"] = "bhorkadeshrikar154@gmail.com"
                total_marks = sum(q.get("marks", 2) for q in test_doc.get("questions", []))
                test_doc["total_marks"] = total_marks
                tests_col.insert_one(test_doc)
            print("[TESTS] Seeded default professional scheduled assessments into MongoDB")
    except Exception as e:
        print(f"[TESTS] Error seeding tests: {e}")


def get_all_tests(user=None):
    """
    Retrieves tests for Owner or Student.
    - Owner: Gets all tests with submission counts, average score, and schedule status.
    - Student: Gets active/scheduled tests, with personal attempt history attached.
    """
    seed_default_tests()
    role = user.get("role") if user else "student"
    student_id = str(user.get("_id") or user.get("id")) if user else None

    now_iso = datetime.utcnow().isoformat()
    raw_tests = list(tests_col.find({}).sort("created_at", -1))
    results = []

    for t in raw_tests:
        tid = str(t["_id"])
        total_questions = len(t.get("questions", []))
        total_marks = t.get("total_marks") or sum(q.get("marks", 2) for q in t.get("questions", []))

        # Check schedule window
        start_date = t.get("scheduled_start", "")
        end_date = t.get("scheduled_end", "")
        status = t.get("status", "active")

        # Computed live schedule state
        if status != "draft":
            if end_date and now_iso > end_date:
                computed_status = "completed"
            elif start_date and now_iso < start_date:
                computed_status = "scheduled"
            else:
                computed_status = "active"
        else:
            computed_status = "draft"

        # Count submissions
        submissions = list(test_submissions_col.find({"test_id": tid}))
        sub_count = len(submissions)
        avg_score = 0
        pass_count = 0
        if sub_count > 0:
            total_earned = sum(s.get("score", 0) for s in submissions)
            avg_score = round(total_earned / sub_count, 1)
            pass_count = sum(1 for s in submissions if s.get("passed"))

        serialized = serialize_doc(t)
        serialized["total_questions"] = total_questions
        serialized["total_marks"] = total_marks
        serialized["computed_status"] = computed_status
        serialized["submissions_count"] = sub_count
        serialized["pass_count"] = pass_count
        serialized["average_score"] = avg_score

        if role == "owner":
            results.append(serialized)
        else:
            # Student view
            if computed_status == "draft":
                continue

            # Check if student attempted this test
            student_sub = test_submissions_col.find_one({"test_id": tid, "student_id": student_id})
            if student_sub:
                serialized["attempted"] = True
                serialized["student_score"] = student_sub.get("score", 0)
                serialized["student_percentage"] = student_sub.get("percentage", 0.0)
                serialized["student_passed"] = student_sub.get("passed", False)
                serialized["submitted_at"] = serialize_doc(student_sub.get("submitted_at"))
            else:
                serialized["attempted"] = False

            # Mask questions options/answers in list view
            if "questions" in serialized:
                del serialized["questions"]

            results.append(serialized)

    return results


def get_test_details(test_id, user=None):
    """
    Gets details of a single test.
    If student hasn't submitted, hides correct_option and explanation.
    """
    try:
        doc = tests_col.find_one({"_id": ObjectId(test_id)})
    except Exception:
        doc = tests_col.find_one({"_id": test_id})

    if not doc:
        return None

    role = user.get("role") if user else "student"
    student_id = str(user.get("_id") or user.get("id")) if user else None

    serialized = serialize_doc(doc)
    serialized["total_questions"] = len(serialized.get("questions", []))
    serialized["total_marks"] = sum(q.get("marks", 2) for q in serialized.get("questions", []))

    if role == "student":
        # Check if student already submitted
        sub = test_submissions_col.find_one({"test_id": str(doc["_id"]), "student_id": student_id})
        if sub:
            serialized["already_submitted"] = True
            serialized["submission"] = serialize_doc(sub)
        else:
            serialized["already_submitted"] = False
            # Strip answers from questions to prevent cheating
            safe_questions = []
            for q in serialized.get("questions", []):
                safe_q = dict(q)
                safe_q.pop("correct_option", None)
                safe_q.pop("explanation", None)
                safe_questions.append(safe_q)
            serialized["questions"] = safe_questions

    return serialized


def create_test(data, admin_user):
    """Creates a new scheduled test with questions."""
    title = data.get("title", "").strip()
    if not title:
        raise ValueError("Test title is required.")

    questions = data.get("questions", [])
    if not questions or len(questions) == 0:
        raise ValueError("At least one question is required for an assessment.")

    # Validate questions
    cleaned_questions = []
    total_marks = 0
    for idx, q in enumerate(questions):
        q_text = q.get("question", "").strip()
        opts = [str(o).strip() for o in q.get("options", []) if str(o).strip()]
        if len(opts) < 2:
            raise ValueError(f"Question #{idx+1} must have at least 2 options.")
        correct_idx = int(q.get("correct_option", 0))
        if correct_idx < 0 or correct_idx >= len(opts):
            raise ValueError(f"Question #{idx+1} correct option index is invalid.")
        marks = int(q.get("marks", 2))
        total_marks += marks

        cleaned_questions.append({
            "id": idx + 1,
            "question": q_text,
            "options": opts,
            "correct_option": correct_idx,
            "marks": marks,
            "explanation": q.get("explanation", "").strip()
        })

    duration_mins = int(data.get("duration_minutes", 30))
    passing_pct = int(data.get("passing_percentage", 60))
    start_date = data.get("scheduled_start") or datetime.utcnow().isoformat()
    end_date = data.get("scheduled_end") or (datetime.utcnow() + timedelta(days=14)).isoformat()

    doc = {
        "title": title,
        "description": data.get("description", "").strip(),
        "category": data.get("category", "General").strip(),
        "difficulty": data.get("difficulty", "Medium").strip(),
        "duration_minutes": max(5, duration_mins),
        "passing_percentage": max(1, min(100, passing_pct)),
        "status": data.get("status", "active"),
        "target_course": data.get("target_course", "all"),
        "scheduled_start": start_date,
        "scheduled_end": end_date,
        "total_marks": total_marks,
        "questions": cleaned_questions,
        "created_by": admin_user.get("email"),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }

    res = tests_col.insert_one(doc)
    doc["_id"] = str(res.inserted_id)

    # Log activity
    activities_col.insert_one({
        "type": "test_created",
        "action": f"Admin scheduled new test '{title}' ({len(cleaned_questions)} questions)",
        "email": admin_user.get("email"),
        "timestamp": datetime.utcnow(),
        "details": {"test_id": str(res.inserted_id), "title": title}
    })

    return serialize_doc(doc)


def update_test(test_id, data, admin_user):
    """Updates an existing scheduled test."""
    try:
        query = {"_id": ObjectId(test_id)}
    except Exception:
        query = {"_id": test_id}

    existing = tests_col.find_one(query)
    if not existing:
        return None

    update_fields = {"updated_at": datetime.utcnow()}
    for key in ["title", "description", "category", "difficulty", "duration_minutes", "passing_percentage", "status", "scheduled_start", "scheduled_end", "target_course"]:
        if key in data:
            if key in ["duration_minutes", "passing_percentage"]:
                update_fields[key] = int(data[key])
            else:
                update_fields[key] = data[key]

    if "questions" in data and isinstance(data["questions"], list) and len(data["questions"]) > 0:
        cleaned_questions = []
        total_marks = 0
        for idx, q in enumerate(data["questions"]):
            opts = [str(o).strip() for o in q.get("options", []) if str(o).strip()]
            correct_idx = int(q.get("correct_option", 0))
            marks = int(q.get("marks", 2))
            total_marks += marks
            cleaned_questions.append({
                "id": idx + 1,
                "question": q.get("question", "").strip(),
                "options": opts,
                "correct_option": correct_idx,
                "marks": marks,
                "explanation": q.get("explanation", "").strip()
            })
        update_fields["questions"] = cleaned_questions
        update_fields["total_marks"] = total_marks

    tests_col.update_one(query, {"$set": update_fields})
    updated = tests_col.find_one(query)
    return serialize_doc(updated)


def delete_test(test_id):
    """Deletes test and associated student submissions."""
    try:
        query = {"_id": ObjectId(test_id)}
    except Exception:
        query = {"_id": test_id}

    test_doc = tests_col.find_one(query)
    if not test_doc:
        return False

    tid_str = str(test_doc["_id"])
    tests_col.delete_one(query)
    test_submissions_col.delete_many({"test_id": tid_str})

    return True


def submit_test(test_id, student_user, answers, time_spent_seconds=0):
    """
    Grades student responses, calculates score and percentage,
    records submission, and returns detailed results breakdown.
    """
    try:
        query = {"_id": ObjectId(test_id)}
    except Exception:
        query = {"_id": test_id}

    test_doc = tests_col.find_one(query)
    if not test_doc:
        raise ValueError("Assessment test not found.")

    tid_str = str(test_doc["_id"])
    student_id = str(student_user.get("_id") or student_user.get("id"))
    student_name = student_user.get("name") or "Student"
    student_email = student_user.get("email") or ""

    questions = test_doc.get("questions", [])
    total_possible_marks = 0
    earned_marks = 0
    breakdown = []

    for idx, q in enumerate(questions):
        q_id = str(idx)
        marks = q.get("marks", 2)
        total_possible_marks += marks
        correct_opt = q.get("correct_option", 0)

        # Selected answer (can be string or int)
        selected_raw = answers.get(q_id) if isinstance(answers, dict) else None
        selected = int(selected_raw) if selected_raw is not None and str(selected_raw).isdigit() else None

        is_correct = (selected == correct_opt)
        q_earned = marks if is_correct else 0
        earned_marks += q_earned

        breakdown.append({
            "question_index": idx,
            "question": q.get("question"),
            "options": q.get("options", []),
            "selected_option": selected,
            "correct_option": correct_opt,
            "is_correct": is_correct,
            "marks_awarded": q_earned,
            "marks_possible": marks,
            "explanation": q.get("explanation", "")
        })

    passing_pct = test_doc.get("passing_percentage", 60)
    pct = round((earned_marks / total_possible_marks * 100), 1) if total_possible_marks > 0 else 0.0
    passed = (pct >= passing_pct)

    sub_doc = {
        "test_id": tid_str,
        "test_title": test_doc.get("title"),
        "category": test_doc.get("category"),
        "student_id": student_id,
        "student_name": student_name,
        "student_email": student_email,
        "student_avatar": student_user.get("avatar", ""),
        "answers": answers,
        "score": earned_marks,
        "total_marks": total_possible_marks,
        "percentage": pct,
        "passed": passed,
        "time_spent_seconds": max(1, int(time_spent_seconds)),
        "breakdown": breakdown,
        "submitted_at": datetime.utcnow()
    }

    # Upsert submission so re-attempts update smoothly
    test_submissions_col.delete_many({"test_id": tid_str, "student_id": student_id})
    res = test_submissions_col.insert_one(sub_doc)
    sub_doc["_id"] = str(res.inserted_id)

    # Log platform activity
    activities_col.insert_one({
        "type": "test_submission",
        "action": f"{student_name} completed test '{test_doc.get('title')}' with score {earned_marks}/{total_possible_marks} ({pct}%)",
        "email": student_email,
        "timestamp": datetime.utcnow(),
        "details": {
            "test_id": tid_str,
            "score": earned_marks,
            "total_marks": total_possible_marks,
            "passed": passed
        }
    })

    return serialize_doc(sub_doc)


def get_test_submissions(test_id):
    """Returns all student submissions for a specific test (Owner view)."""
    try:
        tid_str = str(test_id)
        test_doc = tests_col.find_one({"_id": ObjectId(test_id)})
    except Exception:
        tid_str = str(test_id)
        test_doc = tests_col.find_one({"_id": test_id})

    submissions = list(test_submissions_col.find({"test_id": tid_str}).sort("submitted_at", -1))
    
    total_count = len(submissions)
    pass_count = sum(1 for s in submissions if s.get("passed"))
    avg_score = round(sum(s.get("score", 0) for s in submissions) / total_count, 1) if total_count > 0 else 0
    avg_pct = round(sum(s.get("percentage", 0) for s in submissions) / total_count, 1) if total_count > 0 else 0

    return {
        "test": serialize_doc(test_doc) if test_doc else None,
        "total_submissions": total_count,
        "pass_count": pass_count,
        "pass_rate": round(pass_count / total_count * 100, 1) if total_count > 0 else 0,
        "average_score": avg_score,
        "average_percentage": avg_pct,
        "submissions": serialize_doc(submissions)
    }


def get_student_test_history(student_id):
    """Returns all test attempts by a student."""
    submissions = list(test_submissions_col.find({"student_id": str(student_id)}).sort("submitted_at", -1))
    return serialize_doc(submissions)
