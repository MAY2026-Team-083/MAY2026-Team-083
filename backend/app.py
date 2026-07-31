import os
import uuid
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

import data as db

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Helper to envelope responses
def success_response(data=None, message="Success", meta=None):
    res = {"success": True, "message": message}
    if data is not None:
        res["data"] = data
    if meta is not None:
        res["meta"] = meta
    return jsonify(res)

def error_response(message="An error occurred", code=400):
    return jsonify({"success": False, "error": {"message": message, "code": code}}), code

# ==============================================================================
# 1. AUTHENTICATION & AUTHORIZATION ENDPOINTS
# ==============================================================================

@app.route('/api/v1/auth/login', methods=['POST'])
@app.route('/auth/login', methods=['POST'])
def login():
    body = request.get_json() or {}
    email = body.get('email', '').strip().lower()
    password = body.get('password', '')

    user = next((u for u in db.USERS if u['email'].lower() == email), None)
    if not user:
        # Auto-create fallback demo user if logging in with new email
        user = {
            "id": str(len(db.USERS) + 1),
            "email": email,
            "fullName": email.split('@')[0].capitalize(),
            "name": email.split('@')[0].capitalize(),
            "role": "CITIZEN",
            "phone": "+91 98765 43210",
        }
        db.USERS.append(user)

    token = f"dummy-jwt-token-{user['id']}-{uuid.uuid4().hex[:8]}"
    return jsonify({
        "success": True,
        "message": "Login successful",
        "user": user,
        "tokens": {
            "accessToken": token,
            "refreshToken": f"refresh-{token}",
            "expiresIn": 86400
        },
        "data": {
            "user": user,
            "token": token
        }
    })

@app.route('/api/v1/auth/logout', methods=['POST'])
@app.route('/auth/logout', methods=['POST'])
def logout():
    return success_response(message="Logged out successfully")

@app.route('/api/v1/auth/token/refresh', methods=['POST'])
def refresh_token():
    return jsonify({
        "success": True,
        "accessToken": f"dummy-jwt-refreshed-{uuid.uuid4().hex[:8]}",
        "refreshToken": f"refresh-{uuid.uuid4().hex[:8]}"
    })

@app.route('/api/v1/auth/password/forgot', methods=['POST'])
def forgot_password():
    return success_response(message="Password reset instructions dispatched")

@app.route('/api/v1/auth/password/reset', methods=['POST'])
def reset_password():
    return success_response(message="Password successfully reset")

# ==============================================================================
# 2. USER & PROFILE MANAGEMENT ENDPOINTS
# ==============================================================================

@app.route('/api/v1/users/register', methods=['POST'])
def register_user():
    body = request.get_json() or {}
    new_user = {
        "id": str(len(db.USERS) + 1),
        "email": body.get("email", ""),
        "fullName": body.get("fullName", body.get("name", "New User")),
        "name": body.get("fullName", body.get("name", "New User")),
        "role": body.get("accountType", "CITIZEN").upper(),
        "phone": body.get("phone", ""),
        "ward": body.get("ward", ""),
    }
    db.USERS.append(new_user)
    return jsonify({"success": True, "data": new_user, "message": "User registered successfully"})

@app.route('/api/v1/users/me', methods=['GET'])
@app.route('/api/v1/profile', methods=['GET'])
def get_current_profile():
    user = db.USERS[0] # Default to first user for testing
    return jsonify({"success": True, "data": user})

@app.route('/api/v1/profile', methods=['PUT', 'PATCH'])
@app.route('/api/v1/users/<user_id>', methods=['PATCH'])
def update_profile(user_id=None):
    body = request.get_json() or {}
    user = db.USERS[0]
    user.update(body)
    return jsonify({"success": True, "data": user, "message": "Profile updated successfully"})

@app.route('/api/v1/profile/password', methods=['POST'])
@app.route('/api/v1/users/<user_id>/password', methods=['PATCH'])
def change_user_password(user_id=None):
    return success_response(message="Password changed successfully")

# ==============================================================================
# 3. COMPLAINT MANAGEMENT ENDPOINTS
# ==============================================================================

@app.route('/api/v1/complaints', methods=['GET'])
def list_complaints():
    status = request.args.get('status')
    priority = request.args.get('priority')
    search = request.args.get('search', '').lower()

    filtered = db.COMPLAINTS
    if status:
        filtered = [c for c in filtered if c.get('status') == status]
    if priority:
        filtered = [c for c in filtered if c.get('priority') == priority]
    if search:
        filtered = [c for c in filtered if search in c.get('title', '').lower() or search in c.get('description', '').lower()]

    return jsonify({
        "success": True,
        "data": filtered,
        "meta": {
            "total": len(filtered),
            "page": 1,
            "pageSize": 20,
            "totalPages": 1
        }
    })

@app.route('/api/v1/complaints', methods=['POST'])
def create_complaint():
    body = request.get_json() or {}
    new_id = str(len(db.COMPLAINTS) + 1)
    new_complaint = {
        "id": new_id,
        "docketNo": f"CS-2026-00{4100 + int(new_id)}",
        "title": body.get("title", "New Complaint"),
        "description": body.get("description", ""),
        "category": body.get("category", "General"),
        "status": "SUBMITTED",
        "priority": body.get("priority", "MEDIUM"),
        "severity": body.get("severity", "MODERATE"),
        "address": body.get("address", "Bengaluru"),
        "ward": body.get("ward", "Ward 45"),
        "createdAt": datetime.utcnow().isoformat() + "Z",
        "updatedAt": datetime.utcnow().isoformat() + "Z",
        "citizenName": "Aarav Sharma",
        "assignedDepartment": "Unassigned",
        "latitude": body.get("latitude", 12.9716),
        "longitude": body.get("longitude", 77.5946),
        "media": body.get("media", []),
    }
    db.COMPLAINTS.insert(0, new_complaint)
    return jsonify({"success": True, "data": new_complaint, "message": "Complaint submitted successfully"})

@app.route('/api/v1/complaints/<id>', methods=['GET'])
def get_complaint(id):
    complaint = next((c for c in db.COMPLAINTS if c['id'] == id or c['docketNo'] == id), db.COMPLAINTS[0])
    return jsonify({"success": True, "data": complaint})

@app.route('/api/v1/complaints/<id>', methods=['PUT', 'PATCH'])
def update_complaint(id):
    body = request.get_json() or {}
    complaint = next((c for c in db.COMPLAINTS if c['id'] == id), db.COMPLAINTS[0])
    complaint.update(body)
    return jsonify({"success": True, "data": complaint, "message": "Complaint updated"})

@app.route('/api/v1/complaints/<id>/history', methods=['GET'])
def get_complaint_history(id):
    history = [
        {"id": 1, "status": "SUBMITTED", "timestamp": "2026-07-25 10:30 AM", "notes": "Complaint filed by citizen", "performedBy": "Aarav Sharma"},
        {"id": 2, "status": "ACKNOWLEDGED", "timestamp": "2026-07-26 11:00 AM", "notes": "Acknowledged by Central Cell", "performedBy": "System Admin"},
        {"id": 3, "status": "ASSIGNED", "timestamp": "2026-07-27 02:15 PM", "notes": "Assigned to BBMP Roads", "performedBy": "Priya Nair"},
    ]
    return jsonify({"success": True, "data": history})

@app.route('/api/v1/complaints/<id>/reopen', methods=['POST'])
def reopen_complaint(id):
    complaint = next((c for c in db.COMPLAINTS if c['id'] == id), db.COMPLAINTS[0])
    complaint['status'] = "REOPENED"
    return jsonify({"success": True, "data": complaint, "message": "Complaint reopened"})

@app.route('/api/v1/complaints/<id>/close', methods=['POST'])
def close_complaint(id):
    complaint = next((c for c in db.COMPLAINTS if c['id'] == id), db.COMPLAINTS[0])
    complaint['status'] = "CLOSED"
    return jsonify({"success": True, "data": complaint, "message": "Complaint closed"})

@app.route('/api/v1/complaints/dashboard-summary', methods=['GET'])
def get_complaint_dashboard_summary():
    return jsonify({
        "success": True,
        "data": {
            "totalSubmitted": len(db.COMPLAINTS),
            "inProgress": sum(1 for c in db.COMPLAINTS if c['status'] in ['IN_PROGRESS', 'ASSIGNED']),
            "resolved": sum(1 for c in db.COMPLAINTS if c['status'] in ['RESOLVED', 'VERIFIED', 'CLOSED']),
            "pending": sum(1 for c in db.COMPLAINTS if c['status'] == 'SUBMITTED'),
        }
    })

@app.route('/api/v1/complaints/officer-dashboard-summary', methods=['GET'])
def get_officer_dashboard_summary():
    return jsonify({
        "success": True,
        "data": {
            "pendingReview": 14,
            "assignedToWorkOrders": 28,
            "overdueSla": 5,
            "verifiedToday": 12
        }
    })

# ==============================================================================
# 4. ASSIGNMENTS & WORK ORDERS ENDPOINTS
# ==============================================================================

@app.route('/api/v1/complaints/<id>/assignments', methods=['GET', 'POST'])
def handle_assignments(id):
    if request.method == 'POST':
        body = request.get_json() or {}
        complaint = next((c for c in db.COMPLAINTS if c['id'] == id), db.COMPLAINTS[0])
        complaint['status'] = "ASSIGNED"
        complaint['assignedDepartment'] = body.get('departmentName', 'BBMP Roads & Infrastructure')
        return jsonify({"success": True, "data": complaint, "message": "Department assigned successfully"})

    return jsonify({
        "success": True,
        "data": [{
            "assignmentId": "AS-101",
            "complaintId": id,
            "departmentId": "1",
            "departmentName": "BBMP Roads & Infrastructure",
            "assignedAt": "2026-07-27T10:00:00Z",
            "status": "ACTIVE"
        }]
    })

@app.route('/api/v1/assignments/<id>', methods=['PATCH', 'DELETE'])
def update_assignment(id):
    return success_response(message="Assignment updated")

@app.route('/api/v1/work-orders', methods=['GET', 'POST'])

def handle_work_orders():
    if request.method == 'POST':
        body = request.get_json() or {}
        new_wo = {
            "id": f"WO-2026-000{len(db.WORK_ORDERS) + 802}",
            "orderNumber": f"WO-2026-000{len(db.WORK_ORDERS) + 802}",
            "complaintId": body.get("complaintId", "1"),
            "complaintTitle": "Pot-hole Repair Sector 4",
            "category": "Infrastructure",
            "priority": body.get("priority", "HIGH"),
            "status": "SCHEDULED",
            "departmentId": body.get("departmentId", "1"),
            "departmentName": "BBMP Roads & Infrastructure",
            "executionProviderId": body.get("executionProviderId", "3"),
            "workerName": "Team Alpha (Apex Infra)",
            "scheduledDate": body.get("scheduledDate", "2026-07-29T09:00:00Z"),
            "deadline": body.get("deadline", "2026-07-31T18:00:00Z"),
            "instructions": body.get("instructions", "Perform repairs as per standard"),
            "createdAt": datetime.utcnow().isoformat() + "Z",
        }
        db.WORK_ORDERS.append(new_wo)
        return jsonify({"success": True, "data": new_wo, "message": "Work Order created successfully"})

    return jsonify({
        "success": True,
        "data": db.WORK_ORDERS,
        "meta": {"total": len(db.WORK_ORDERS), "page": 1, "pageSize": 20, "totalPages": 1}
    })

@app.route('/api/v1/work-orders/<id>', methods=['GET', 'PATCH'])
def handle_work_order_detail(id):
    wo = next((w for w in db.WORK_ORDERS if w['id'] == id), db.WORK_ORDERS[0])
    if request.method == 'PATCH':
        body = request.get_json() or {}
        wo.update(body)
        return jsonify({"success": True, "data": wo, "message": "Work order updated"})
    return jsonify({"success": True, "data": wo})

@app.route('/api/v1/work-orders/<id>/completion-proof', methods=['POST'])
def upload_completion_proof(id):
    wo = next((w for w in db.WORK_ORDERS if w['id'] == id), db.WORK_ORDERS[0])
    wo['status'] = "COMPLETED"
    wo['evidence'] = {
        "beforeImages": ["https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop"],
        "afterImages": ["https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop"]
    }
    return jsonify({"success": True, "data": wo, "message": "Completion proof submitted"})

@app.route('/api/v1/work-orders/<id>/verify', methods=['POST', 'PATCH'])
def verify_work_order(id):
    body = request.get_json() or {}
    wo = next((w for w in db.WORK_ORDERS if w['id'] == id), db.WORK_ORDERS[0])
    action = body.get('action', 'APPROVE')
    if action == 'APPROVE':
        wo['status'] = "VERIFIED"
    else:
        wo['status'] = "RETURNED"
    return jsonify({"success": True, "data": wo, "message": f"Work order {action.lower()}d"})

@app.route('/api/v1/work-orders/<id>/timeline', methods=['GET'])
def get_work_order_timeline(id):
    timeline = [
        {"status": "SCHEDULED", "updatedAt": "2026-07-27 10:00 AM", "updatedBy": "Priya Nair"},
        {"status": "IN_PROGRESS", "updatedAt": "2026-07-28 09:00 AM", "updatedBy": "Vikram Malhotra"},
    ]
    return jsonify({"success": True, "data": timeline})

@app.route('/api/v1/work-orders/dashboard-summary', methods=['GET'])
def get_work_order_dashboard_summary():
    return jsonify({
        "success": True,
        "data": {
            "assigned": 84,
            "dueToday": 12,
            "overdue": 5,
            "completedThisWeek": 142,
            "efficiencyPct": 94.2
        }
    })

@app.route('/api/v1/work-order-batches', methods=['GET', 'POST'])
def handle_work_order_batches():
    return jsonify({
        "success": True,
        "data": {
            "batchId": "BATCH-2026-09",
            "radiusMeters": 1250,
            "scheduledDate": "2026-07-29",
            "itemsCount": 3,
            "status": "OPTIMIZED"
        }
    })

# ==============================================================================
# 5. DEPARTMENT MANAGEMENT ENDPOINTS
# ==============================================================================

@app.route('/api/v1/departments', methods=['GET', 'POST'])
def handle_departments():
    if request.method == 'POST':
        body = request.get_json() or {}
        new_dept = {
            "id": str(len(db.DEPARTMENTS) + 1),
            "code": body.get("code", "DEPT-NEW"),
            "name": body.get("name", "New Department"),
            "category": "General",
            "jurisdiction": body.get("jurisdiction", "Bengaluru"),
            "head": body.get("head", "Unassigned"),
            "status": "Active",
            "officers": 1,
            "activeCases": 0,
            "resolvedRate": "100%",
            "slaCompliance": "100%",
            "serviceScore": 100,
            "complaintVolume": 0,
            "avgResolutionHours": 24,
            "color": body.get("color", "#004ac6"),
        }
        db.DEPARTMENTS.append(new_dept)
        return jsonify({"success": True, "data": new_dept, "message": "Department created successfully"})

    return jsonify({"success": True, "data": db.DEPARTMENTS})

@app.route('/api/v1/departments/<id>', methods=['GET', 'PATCH'])
def get_department_detail(id):
    dept = next((d for d in db.DEPARTMENTS if d['id'] == id), db.DEPARTMENTS[0])
    if request.method == 'PATCH':
        body = request.get_json() or {}
        dept.update(body)
        return jsonify({"success": True, "data": dept, "message": "Department updated"})
    return jsonify({"success": True, "data": dept})

@app.route('/api/v1/departments/<id>/officers', methods=['GET', 'POST'])
def handle_department_officers(id):
    officers = [
        {"id": "off-1", "name": "Priya Nair", "email": "priya.nair@civicsaathi.gov.in", "designation": "Senior Ward Engineer", "status": "Active"},
        {"id": "off-2", "name": "Kiran Kumar", "email": "kiran.k@civicsaathi.gov.in", "designation": "Junior Field Inspector", "status": "Active"},
    ]
    if request.method == 'POST':
        body = request.get_json() or {}
        new_off = {
            "id": f"off-{len(officers) + 1}",
            "name": body.get("name", "New Officer"),
            "email": body.get("email", ""),
            "designation": body.get("designation", "Officer"),
            "status": "Active"
        }
        officers.append(new_off)
        return jsonify({"success": True, "data": new_off, "message": "Officer added successfully"})
    return jsonify({"success": True, "data": officers})

@app.route('/api/v1/departments/<dept_id>/officers/<officer_id>', methods=['DELETE'])
def remove_department_officer(dept_id, officer_id):
    return success_response(message="Officer removed from department")

# ==============================================================================
# 6. REPORTS & ANALYTICS ENDPOINTS
# ==============================================================================

@app.route('/api/v1/reports', methods=['GET', 'POST'])
def handle_reports():
    if request.method == 'POST':
        body = request.get_json() or {}
        report = {
            "id": f"REP-2026-00{uuid.uuid4().hex[:4]}",
            "name": f"{body.get('reportType', 'Municipal')} Report",
            "type": body.get("reportType", "DEPARTMENT_PERFORMANCE"),
            "generatedAt": datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
            "format": body.get("exportFormat", "PDF"),
            "downloadUrl": "/api/v1/reports/1/export",
        }
        return jsonify({"success": True, "data": report, "message": "Report generated successfully"})

    reports = [
        {"id": "1", "name": "Monthly Performance Brief", "meta": "Generated Today • 14 pages", "type": "DEPARTMENT_PERFORMANCE", "format": "PDF"},
        {"id": "2", "name": "Weekly Efficiency Audit", "meta": "Every Monday", "type": "SLA_COMPLIANCE", "format": "EXCEL"},
    ]
    return jsonify({"success": True, "data": reports})

@app.route('/api/v1/reports/<id>/export', methods=['GET'])
def export_report(id):
    return jsonify({"success": True, "message": "Report download initiated", "url": "/dummy-report.pdf"})

@app.route('/api/v1/report-schedules', methods=['GET', 'POST'])
def handle_report_schedules():
    if request.method == 'POST':
        body = request.get_json() or {}
        new_sch = {
            "id": str(len(db.REPORT_SCHEDULES) + 1),
            "name": body.get("name", "New Schedule"),
            "frequency": body.get("frequency", "WEEKLY"),
            "reportType": body.get("reportType", "DEPARTMENT_PERFORMANCE"),
            "exportFormat": body.get("exportFormat", "PDF"),
            "recipients": body.get("recipients", "admin@civicsaathi.gov.in"),
            "enabled": True,
            "lastRun": "Just now",
        }
        db.REPORT_SCHEDULES.append(new_sch)
        return jsonify({"success": True, "data": new_sch, "message": "Schedule created"})

    return jsonify({"success": True, "data": db.REPORT_SCHEDULES})

@app.route('/api/v1/report-schedules/<id>', methods=['PATCH', 'DELETE'])
def update_report_schedule(id):
    return success_response(message="Report schedule updated")

@app.route('/api/v1/dashboards/kpi', methods=['GET'])
def get_kpi_dashboard():
    return jsonify({
        "success": True,
        "data": {
            "totalComplaints": 4820,
            "resolutionRatePct": 94.2,
            "avgResolutionHours": 26.4,
            "activeEscalations": 18,
            "categoryBreakdown": [
                {"category": "Infrastructure", "count": 1820},
                {"category": "Water Supply", "count": 1240},
                {"category": "Electrical", "count": 980},
                {"category": "Sanitation", "count": 780},
            ],
            "monthlyTrends": [
                {"month": "Jan", "complaints": 410, "resolved": 390},
                {"month": "Feb", "complaints": 450, "resolved": 435},
                {"month": "Mar", "complaints": 490, "resolved": 470},
            ]
        }
    })

# ==============================================================================
# 7. SLA & ESCALATION MANAGEMENT ENDPOINTS
# ==============================================================================

@app.route('/api/v1/sla-policies', methods=['GET', 'POST'])
def handle_sla_policies():
    if request.method == 'POST':
        body = request.get_json() or {}
        new_policy = {
            "id": str(len(db.SLA_POLICIES) + 1),
            "category": body.get("category", "General"),
            "severity": body.get("severity", "MAJOR"),
            "acknowledgementTimeHours": body.get("acknowledgementTimeHours", 4),
            "resolutionTimeHours": body.get("resolutionTimeHours", 48),
            "esc1TimeHours": body.get("esc1TimeHours", 24),
            "esc2TimeHours": body.get("esc2TimeHours", 40),
            "chronicRecurrenceCount": body.get("chronicRecurrenceCount", 3),
            "chronicWindowDays": body.get("chronicWindowDays", 30),
            "status": "Active",
        }
        db.SLA_POLICIES.append(new_policy)
        return jsonify({"success": True, "data": new_policy, "message": "SLA policy created"})

    return jsonify({"success": True, "data": db.SLA_POLICIES})

@app.route('/api/v1/sla-policies/<id>', methods=['PATCH'])
def update_sla_policy(id):
    policy = next((p for p in db.SLA_POLICIES if p['id'] == id), db.SLA_POLICIES[0])
    body = request.get_json() or {}
    policy.update(body)
    return jsonify({"success": True, "data": policy, "message": "SLA policy updated"})

@app.route('/api/v1/sla-policies/<id>/overdue-complaints', methods=['GET'])
def get_overdue_complaints(id):
    overdue = [
        {"id": "CS-2026-004102", "docketNo": "CS-2026-004102", "title": "Severe Pothole Cluster on 10th Main", "elapsedHours": 78, "breachedLevel": "L2", "assignedDept": "BBMP Roads"},
        {"id": "CS-2026-003991", "docketNo": "CS-2026-003991", "title": "Feeder Pillar Short Circuit", "elapsedHours": 52, "breachedLevel": "L1", "assignedDept": "BESCOM Electricity"},
    ]
    return jsonify({"success": True, "data": overdue})

@app.route('/api/v1/sla-policies/<id>/chronic-complaints', methods=['GET'])
def get_chronic_complaints(id):
    chronic = [
        {"id": "CHRONIC-01", "location": "10th Main Rd Junction", "recurrenceCount": 5, "windowDays": 30, "category": "Road Damage", "recommendation": "Flag for Tender / Major Overlay"},
    ]
    return jsonify({"success": True, "data": chronic})

@app.route('/api/v1/escalations/kpi-summary', methods=['GET'])
def get_escalation_kpi_summary():
    return jsonify({
        "success": True,
        "data": {
            "escalatedComplaints": 18,
            "chronicLocations": 4,
            "avgEscalationHours": 14.2,
            "breachRatePct": 2.4
        }
    })

# ==============================================================================
# 8. NOTIFICATION ENDPOINTS
# ==============================================================================

@app.route('/api/v1/notifications', methods=['GET'])
def list_notifications():
    return jsonify({
        "success": True,
        "data": db.NOTIFICATIONS,
        "meta": {"unreadCount": sum(1 for n in db.NOTIFICATIONS if not n['isRead'])}
    })

@app.route('/api/v1/notifications/unread-count', methods=['GET'])
def get_unread_notification_count():
    count = sum(1 for n in db.NOTIFICATIONS if not n['isRead'])
    return jsonify({"success": True, "unreadCount": count, "count": count, "data": {"count": count, "unreadCount": count}})

@app.route('/api/v1/notifications/<id>/read', methods=['PATCH'])
def mark_notification_read(id):
    notif = next((n for n in db.NOTIFICATIONS if str(n.get('notificationId')) == str(id) or n.get('id') == str(id)), None)
    if notif:
        notif['isRead'] = True
    return jsonify({"success": True, "message": "Notification marked read"})

@app.route('/api/v1/notifications/read-all', methods=['PATCH'])
def mark_all_notifications_read():
    for n in db.NOTIFICATIONS:
        n['isRead'] = True
    return jsonify({"success": True, "message": "All notifications marked read"})

# ==============================================================================
# 9. MEDIA UPLOAD ENDPOINTS
# ==============================================================================

@app.route('/api/v1/media/upload', methods=['POST'])
def upload_media():
    if 'file' not in request.files:
        return jsonify({"success": True, "url": "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop"})

    file = request.files['file']
    filename = f"{uuid.uuid4().hex[:8]}_{file.filename}"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    file_url = f"http://localhost:8000/uploads/{filename}"
    return jsonify({"success": True, "url": file_url, "data": {"url": file_url, "filename": filename}})

@app.route('/uploads/<path:filename>')
def serve_upload(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# ==============================================================================
# MAIN ENTRYPOINT
# ==============================================================================

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8000))
    print(f"[+] CivicSaathi Dummy Backend starting on http://localhost:{port}")
    app.run(host='0.0.0.0', port=port, debug=True)
