import { ComplaintStatus, Priority } from "@/types/enums";
import type { ComplaintRowItem } from "../types";

/* ─────────────────────────────────────────────────────────────────────────────
 * 60 realistic municipal grievance seed records — diverse categories, wards,
 * statuses, priorities, departments, and officers.  Enough data to paginate
 * 10 pages at 6 rows/page with filters applied.
 * ───────────────────────────────────────────────────────────────────────────── */

const CITIZENS = [
  { name: "Rahul Singh",    phone: "+91 98765 43210" },
  { name: "Meera Nair",     phone: "+91 98765 43211" },
  { name: "Suresh Kumar",   phone: "+91 98765 43212" },
  { name: "Anita Rao",      phone: "+91 98765 43213" },
  { name: "Vikram Seth",    phone: "+91 98765 43214" },
  { name: "Priya Das",      phone: "+91 98765 43215" },
  { name: "Arjun Patel",    phone: "+91 98765 43216" },
  { name: "Kavitha Reddy",  phone: "+91 98765 43217" },
  { name: "Mohan Iyer",     phone: "+91 98765 43218" },
  { name: "Sneha Joshi",    phone: "+91 98765 43219" },
  { name: "Deepak Nair",    phone: "+91 98765 43220" },
  { name: "Lakshmi Menon",  phone: "+91 98765 43221" },
];

const OFFICERS = [
  "Er. Priya Menon",
  "Eng. Rajesh Sharma",
  "Er. Amit Patil",
  "Eng. Sunita Rao",
  "Er. Kiran Bhat",
  "Unassigned",
];

const CATEGORIES = [
  "Roads & Potholes",
  "Water Supply",
  "Electricity & Lighting",
  "Sanitation & Sewage",
  "Street Lighting",
  "Waste Management",
  "Drainage & Flooding",
  "Parks & Open Spaces",
];

const DEPARTMENTS = [
  "BBMP Roads",
  "BWSSB Water Supply",
  "BESCOM Power",
  "BBMP Sanitation",
  "BBMP Horticulture",
];

const WARDS = [
  "Ward 174 — HSR Layout",
  "Ward 150 — Bellandur",
  "Ward 160 — Koramangala",
  "Ward 148 — BTM Layout",
  "Ward 162 — Jayanagar",
  "Ward 140 — Rajajinagar",
  "Ward 155 — Whitefield",
  "Ward 110 — Malleshwaram",
];

const STATUSES = [
  ComplaintStatus.SUBMITTED,
  ComplaintStatus.ASSIGNED,
  ComplaintStatus.IN_PROGRESS,
  ComplaintStatus.RESOLVED,
  ComplaintStatus.CLOSED,
];

const PRIORITIES = [Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.CRITICAL];

const LOCATIONS = [
  "27th Main Rd, HSR Layout Sector 1",
  "14th Main Rd, Bellandur",
  "5th Block BDA Complex, HSR Layout",
  "80ft Road, Koramangala 4th Block",
  "Green Glen Layout Main Gate, Bellandur",
  "19th Main, Sector 3, HSR Layout",
  "100ft Ring Road, BTM Layout",
  "JP Nagar 7th Phase Main Road",
  "Jayanagar 9th Block Bus Stand",
  "Rajajinagar 2nd Block Market",
  "Whitefield Main Road, ITPL Junction",
  "Malleshwaram 15th Cross, Sampige Road",
];

const DESCRIPTIONS = [
  "Hazardous deep pothole near Central Market Gate causing heavy traffic and vehicle damage.",
  "Underground water pipeline burst flooding main road with potable water loss.",
  "Sparking transformer on pole posing electrical shock risks to pedestrians.",
  "Overflowing storm drain clogging main intersection causing road flooding.",
  "Complete dark stretch of LED streetlights faulty along main entrance.",
  "Commercial garbage dumping on public footpath attracting vermin.",
  "Open drainage canal without safety railing near school zone.",
  "Dead trees blocking cycle track creating safety hazard.",
  "Broken footpath tiles near bus stop causing injury risk.",
  "Sewage overflow from manhole contaminating road surface.",
  "Illegal construction debris blocking storm water drain.",
  "Faded road markings on busy intersection causing traffic confusion.",
];

function pick<T>(arr: T[], index: number): T {
  return arr[index % arr.length];
}

function makeGPS(i: number): string {
  const lat = (12.9 + (i * 0.007) % 0.2).toFixed(4);
  const lng = (77.61 + (i * 0.009) % 0.1).toFixed(4);
  return `${lat}° N, ${lng}° E`;
}

function makeDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function makeUpdatedAt(hoursAgo: number): string {
  if (hoursAgo < 1) return "Just now";
  if (hoursAgo < 24) return `${hoursAgo} hour${hoursAgo > 1 ? "s" : ""} ago`;
  const days = Math.floor(hoursAgo / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

export const OFFICER_MOCK_COMPLAINTS: ComplaintRowItem[] = Array.from({ length: 60 }, (_, i) => {
  const id = i + 1;
  const docketNum = 501 - i;
  const citizen = pick(CITIZENS, i);
  const status = pick(STATUSES, i * 3 + Math.floor(i / 5));
  const priority = pick(PRIORITIES, i * 2 + Math.floor(i / 4));
  const category = pick(CATEGORIES, i);
  const department = pick(DEPARTMENTS, i);
  const ward = pick(WARDS, i);
  const officer = (status === ComplaintStatus.SUBMITTED && i % 3 === 0)
    ? "Unassigned"
    : pick(OFFICERS, i);
  const isOverdue = priority === Priority.CRITICAL ||
    (priority === Priority.HIGH && status === ComplaintStatus.SUBMITTED && i % 2 === 0);

  return {
    id,
    docket: `CS-2026-${String(docketNum).padStart(6, "0")}`,
    citizen: citizen.name,
    citizenPhone: citizen.phone,
    category,
    priority,
    department,
    ward,
    status,
    submitted: makeDate(i + 1),
    updatedAt: makeUpdatedAt(i % 24 === 0 ? i / 24 * 24 : i % 24),
    isOverdue,
    officer,
    description: pick(DESCRIPTIONS, i),
    location: `${pick(LOCATIONS, i)}, Bengaluru`,
    gps: makeGPS(i),
  };
});
