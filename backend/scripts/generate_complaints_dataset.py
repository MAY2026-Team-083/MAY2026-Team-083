import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.enums import ComplaintStatus, PriorityLevel

BANGALORE_LOCATIONS = [
    {"ward": "Ward 1 - Kempegowda", "address": "12 Kempegowda Main Road, Majestic", "lat": 12.9767, "lng": 77.5713},
    {"ward": "Ward 2 - Malleshwaram", "address": "45 8th Cross Road, Malleshwaram", "lat": 13.0031, "lng": 77.5643},
    {"ward": "Ward 3 - Indiranagar", "address": "100 Feet Road, 2nd Stage, Indiranagar", "lat": 12.9716, "lng": 77.6412},
    {"ward": "Ward 4 - Koramangala", "address": "80 Feet Road, 4th Block, Koramangala", "lat": 12.9352, "lng": 77.6245},
    {"ward": "Ward 5 - Jayanagar", "address": "11th Main Road, 4th Block, Jayanagar", "lat": 12.9308, "lng": 77.5838},
    {"ward": "Ward 6 - HSR Layout", "address": "27th Main Road, Sector 1, HSR Layout", "lat": 12.9121, "lng": 77.6446},
    {"ward": "Ward 7 - Whitefield", "address": "ITPL Main Road, Prestige Tech Park, Whitefield", "lat": 12.9698, "lng": 77.7499},
    {"ward": "Ward 8 - Electronic City", "address": "Hosur Main Road, Phase 1, Electronic City", "lat": 12.8452, "lng": 77.6602},
    {"ward": "Ward 9 - Rajajinagar", "address": "Dr. Rajkumar Road, 2nd Block, Rajajinagar", "lat": 12.9915, "lng": 77.5528},
    {"ward": "Ward 10 - Hebbal", "address": "Bellary Road, Near Flyover, Hebbal", "lat": 13.0358, "lng": 77.5970},
    {"ward": "Ward 11 - Yelahanka", "address": "BB Road, Kogilu Cross, Yelahanka", "lat": 13.1007, "lng": 77.5963},
    {"ward": "Ward 12 - Marathahalli", "address": "Outer Ring Road, Near Kalamandir, Marathahalli", "lat": 12.9591, "lng": 77.6974},
    {"ward": "Ward 13 - BTM Layout", "address": "Outer Ring Road, 2nd Stage, BTM Layout", "lat": 12.9166, "lng": 77.6101},
    {"ward": "Ward 14 - Banashankari", "address": "100 Feet Ring Road, 3rd Stage, Banashankari", "lat": 12.9255, "lng": 77.5468},
    {"ward": "Ward 15 - JP Nagar", "address": "24th Main Road, 5th Phase, JP Nagar", "lat": 12.9063, "lng": 77.5857},
]

DEMO_CITIZEN_EMAILS = [
    "citizen.test@civicsaathi.gov.in",
    "citizen.b@civicsaathi.gov.in",
    "citizen.priya@civicsaathi.gov.in",
    "citizen.rahul@civicsaathi.gov.in",
    "citizen.ananya@civicsaathi.gov.in",
    "citizen.vikram@civicsaathi.gov.in",
    "citizen.deepa@civicsaathi.gov.in",
    "citizen.suresh@civicsaathi.gov.in",
    "citizen.sneha@civicsaathi.gov.in",
    "citizen.karthik@civicsaathi.gov.in",
]

def build_complaint_dataset():
    from app.services.seed_service import DEFAULT_ISSUE_TYPES
    
    complaints = []
    docket_counter = 100001
    loc_idx = 0
    cit_idx = 0

    for cat_name, issues in DEFAULT_ISSUE_TYPES.items():
        for issue_data in issues:
            issue_name = issue_data["name"]
            is_field = issue_data.get("is_field_executable", True)
            
            # Determine default priority based on issue domain
            is_high_risk = any(k in issue_name.lower() for k in ["pothole", "leakage", "manhole", "wire", "crater", "overflow", "outage", "hazard", "dangerous", "carcass"])
            default_prio = PriorityLevel.CRITICAL if ("manhole" in issue_name.lower() or "wire" in issue_name.lower() or "overflow" in issue_name.lower()) else (PriorityLevel.HIGH if is_high_risk else PriorityLevel.MEDIUM)
            
            # Complaint 1: SUBMITTED (New citizen report, awaiting triage)
            loc1 = BANGALORE_LOCATIONS[loc_idx % len(BANGALORE_LOCATIONS)]
            loc_idx += 1
            cit1 = DEMO_CITIZEN_EMAILS[cit_idx % len(DEMO_CITIZEN_EMAILS)]
            cit_idx += 1
            complaints.append({
                "docket_number": f"CS-2026-{docket_counter:06d}",
                "title": f"{issue_name} reported at {loc1['address'].split(',')[0]}",
                "description": f"Citizen observed {issue_name.lower()} causing public inconvenience near {loc1['address']}. Prompt municipal action requested.",
                "status": ComplaintStatus.SUBMITTED,
                "priority": default_prio,
                "category_name": cat_name,
                "issue_name": issue_name,
                "citizen_email": cit1,
                "location": {
                    "latitude": loc1["lat"],
                    "longitude": loc1["lng"],
                    "address": loc1["address"],
                    "ward": loc1["ward"],
                    "district": "Bengaluru Urban",
                },
                "days_ago": 0.2, # 5 hours ago
            })
            docket_counter += 1

            # Complaint 2: CONFIRMED (Verified by officer, Ready for Work Order)
            loc2 = BANGALORE_LOCATIONS[loc_idx % len(BANGALORE_LOCATIONS)]
            loc_idx += 1
            cit2 = DEMO_CITIZEN_EMAILS[cit_idx % len(DEMO_CITIZEN_EMAILS)]
            cit_idx += 1
            complaints.append({
                "docket_number": f"CS-2026-{docket_counter:06d}",
                "title": f"Verified: {issue_name} near {loc2['address'].split(',')[0]}",
                "description": f"Field inspection confirmed {issue_name.lower()} at {loc2['address']}. Site verified and ready for work order creation and contractor dispatch.",
                "status": ComplaintStatus.CONFIRMED,
                "priority": PriorityLevel.CRITICAL if is_high_risk else PriorityLevel.HIGH,
                "category_name": cat_name,
                "issue_name": issue_name,
                "citizen_email": cit2,
                "location": {
                    "latitude": loc2["lat"],
                    "longitude": loc2["lng"],
                    "address": loc2["address"],
                    "ward": loc2["ward"],
                    "district": "Bengaluru Urban",
                },
                "days_ago": 0.8, # 19 hours ago
            })
            docket_counter += 1

            # Complaint 3: IN_PROGRESS (Dispatched to execution provider with active Work Order)
            loc3 = BANGALORE_LOCATIONS[loc_idx % len(BANGALORE_LOCATIONS)]
            loc_idx += 1
            cit3 = DEMO_CITIZEN_EMAILS[cit_idx % len(DEMO_CITIZEN_EMAILS)]
            cit_idx += 1
            complaints.append({
                "docket_number": f"CS-2026-{docket_counter:06d}",
                "title": f"Active Work: {issue_name} along {loc3['address'].split(',')[0]}",
                "description": f"Municipal field team deployed for {issue_name.lower()} at {loc3['address']}. Site safety barricades positioned, active execution under progress.",
                "status": ComplaintStatus.IN_PROGRESS,
                "priority": PriorityLevel.HIGH if is_high_risk else PriorityLevel.MEDIUM,
                "category_name": cat_name,
                "issue_name": issue_name,
                "citizen_email": cit3,
                "location": {
                    "latitude": loc3["lat"],
                    "longitude": loc3["lng"],
                    "address": loc3["address"],
                    "ward": loc3["ward"],
                    "district": "Bengaluru Urban",
                },
                "days_ago": 1.5,
            })
            docket_counter += 1

            # Complaint 4: RESOLVED (Completed & certified)
            loc4 = BANGALORE_LOCATIONS[loc_idx % len(BANGALORE_LOCATIONS)]
            loc_idx += 1
            cit4 = DEMO_CITIZEN_EMAILS[cit_idx % len(DEMO_CITIZEN_EMAILS)]
            cit_idx += 1
            complaints.append({
                "docket_number": f"CS-2026-{docket_counter:06d}",
                "title": f"Resolved: {issue_name} at {loc4['address'].split(',')[0]}",
                "description": f"Field repair and restoration completed for {issue_name.lower()} at {loc4['address']}. Quality audit verified and site cleared.",
                "status": ComplaintStatus.RESOLVED,
                "priority": PriorityLevel.MEDIUM,
                "category_name": cat_name,
                "issue_name": issue_name,
                "citizen_email": cit4,
                "location": {
                    "latitude": loc4["lat"],
                    "longitude": loc4["lng"],
                    "address": loc4["address"],
                    "ward": loc4["ward"],
                    "district": "Bengaluru Urban",
                },
                "days_ago": 4.5,
            })
            docket_counter += 1

            # Extra Complaint 5 for critical / multi-template issues (Pothole, Water Leakage, Open Manhole, Hanging Wire)
            if issue_name in ("Pothole / Road Surface Crater", "Clean Water Pipeline Leakage", "Open / Missing Manhole Cover", "Hanging / Exposed Electrical Wire", "Uncollected Garbage & Overflowing Bins"):
                loc5 = BANGALORE_LOCATIONS[loc_idx % len(BANGALORE_LOCATIONS)]
                loc_idx += 1
                cit5 = DEMO_CITIZEN_EMAILS[cit_idx % len(DEMO_CITIZEN_EMAILS)]
                cit_idx += 1
                complaints.append({
                    "docket_number": f"CS-2026-{docket_counter:06d}",
                    "title": f"Urgent Overdue: {issue_name} at {loc5['address'].split(',')[0]}",
                    "description": f"Severe hazard: {issue_name.lower()} at {loc5['address']} has exceeded normal resolution SLA threshold. Immediate executive dispatch mandatory.",
                    "status": ComplaintStatus.CONFIRMED, # Verified but awaiting immediate work order
                    "priority": PriorityLevel.CRITICAL,
                    "category_name": cat_name,
                    "issue_name": issue_name,
                    "citizen_email": cit5,
                    "location": {
                        "latitude": loc5["lat"],
                        "longitude": loc5["lng"],
                        "address": loc5["address"],
                        "ward": loc5["ward"],
                        "district": "Bengaluru Urban",
                    },
                    "days_ago": 6.0, # Overdue SLA!
                })
                docket_counter += 1

    print(f"Generated {len(complaints)} canonical complaints across all 71 sub-issues!")
    return complaints

if __name__ == "__main__":
    comps = build_complaint_dataset()
    print(f"Sample complaint 0: {comps[0]['docket_number']} -> {comps[0]['title']}")
    print(f"Sample complaint last: {comps[-1]['docket_number']} -> {comps[-1]['title']}")
