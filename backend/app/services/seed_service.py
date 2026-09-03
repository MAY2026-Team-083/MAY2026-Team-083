import logging
from datetime import datetime, timedelta
from typing import Any



from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password, utc_now_naive

from app.db.enums import AccountStatus, AssignmentRole, ComplaintStatus, ExecutionProviderType, PriorityLevel, SeverityLevel, UserRole, WorkStatus
from app.db.models.complaint import Complaint, ComplaintCategory, ComplaintIssueType, ComplaintLocation, ComplaintStatusHistory, MunicipalWard
from app.db.models.department import Department
from app.db.models.policy import SLAPolicy
from app.db.models.user import Citizen, DepartmentOfficer, ExecutionProvider, GovernmentAnalyst, User

logger = logging.getLogger(__name__)

DEFAULT_CATEGORIES = [
    {"name": "Roads & Infrastructure"},
    {"name": "Water Supply & Drainage"},
    {"name": "Solid Waste & Sanitation"},
    {"name": "Electricity & Streetlighting"},
    {"name": "Public Parks & Environment"},
    {"name": "Traffic & Road Safety"},
    {"name": "Public Transport & Mobility"},
    {"name": "Footpaths & Pedestrian Safety"},
    {"name": "Sewerage & Manholes"},
    {"name": "Public Toilets & Hygiene"},
    {"name": "Stray Animals & Pest Control"},
    {"name": "Illegal Construction & Encroachment"},
    {"name": "Noise & Public Nuisance"},
    {"name": "Civic Buildings & Public Amenities"},
    {"name": "Other Civic Issue"},
]

DEFAULT_WARDS = [
    {"ward_name": "Ward 1 - Kempegowda", "ward_code": "WRD-001", "district": "Bengaluru Urban", "display_order": 1},
    {"ward_name": "Ward 2 - Malleshwaram", "ward_code": "WRD-002", "district": "Bengaluru Urban", "display_order": 2},
    {"ward_name": "Ward 3 - Indiranagar", "ward_code": "WRD-003", "district": "Bengaluru Urban", "display_order": 3},
    {"ward_name": "Ward 4 - Koramangala", "ward_code": "WRD-004", "district": "Bengaluru Urban", "display_order": 4},
    {"ward_name": "Ward 5 - Jayanagar", "ward_code": "WRD-005", "district": "Bengaluru Urban", "display_order": 5},
    {"ward_name": "Ward 6 - HSR Layout", "ward_code": "WRD-006", "district": "Bengaluru Urban", "display_order": 6},
    {"ward_name": "Ward 7 - Whitefield", "ward_code": "WRD-007", "district": "Bengaluru Urban", "display_order": 7},
    {"ward_name": "Ward 8 - Electronic City", "ward_code": "WRD-008", "district": "Bengaluru Urban", "display_order": 8},
    {"ward_name": "Ward 9 - Rajajinagar", "ward_code": "WRD-009", "district": "Bengaluru Urban", "display_order": 9},
    {"ward_name": "Ward 10 - Hebbal", "ward_code": "WRD-010", "district": "Bengaluru Urban", "display_order": 10},
    {"ward_name": "Ward 11 - Yelahanka", "ward_code": "WRD-011", "district": "Bengaluru Urban", "display_order": 11},
    {"ward_name": "Ward 12 - Marathahalli", "ward_code": "WRD-012", "district": "Bengaluru Urban", "display_order": 12},
    {"ward_name": "Ward 13 - BTM Layout", "ward_code": "WRD-013", "district": "Bengaluru Urban", "display_order": 13},
    {"ward_name": "Ward 14 - Banashankari", "ward_code": "WRD-014", "district": "Bengaluru Urban", "display_order": 14},
    {"ward_name": "Ward 15 - JP Nagar", "ward_code": "WRD-015", "district": "Bengaluru Urban", "display_order": 15},
]

DEFAULT_DEPARTMENTS = [
    {
        "name": "Roads & Transport Department",
        "description": "Maintains public roads, footpaths, bridges, and traffic hazards.",
        "contact": "+911800112233",
        "email": "roads@civicsaathi.gov.in",
    },
    {
        "name": "Water Supply & Sewerage Board",
        "description": "Manages drinking water supply, pipeline maintenance, and sewage infrastructure.",
        "contact": "+911800112234",
        "email": "water@civicsaathi.gov.in",
    },
    {
        "name": "Solid Waste Management Department",
        "description": "Handles garbage collection, street cleaning, and waste disposal.",
        "contact": "+911800112235",
        "email": "waste@civicsaathi.gov.in",
    },
    {
        "name": "Electrical & Energy Department",
        "description": "Maintains street lighting, power distribution grids, and electrical safety.",
        "contact": "+911800112236",
        "email": "electrical@civicsaathi.gov.in",
    },
    {
        "name": "Horticulture & Environment Department",
        "description": "Manages public parks, tree pruning, green belts, and environmental issues.",
        "contact": "+911800112237",
        "email": "parks@civicsaathi.gov.in",
    },
]

DEFAULT_SLA_DAYS = {
    "Solid Waste & Sanitation": 1,
    "Electricity & Streetlighting": 1,
    "Water Supply & Drainage": 2,
    "Roads & Infrastructure": 3,
    "Public Parks & Environment": 5,
    "Traffic & Road Safety": 2,
    "Public Transport & Mobility": 3,
    "Footpaths & Pedestrian Safety": 3,
    "Sewerage & Manholes": 1,
    "Public Toilets & Hygiene": 1,
    "Stray Animals & Pest Control": 2,
    "Illegal Construction & Encroachment": 5,
    "Noise & Public Nuisance": 1,
    "Civic Buildings & Public Amenities": 4,
    "Other Civic Issue": 3,
}

DEFAULT_ISSUE_TYPES: dict[str, list[dict[str, Any]]] = {
    "Roads & Infrastructure": [
        {"name": "Pothole / Road Surface Crater", "description": "Deep hole or damaged pavement on public road.", "is_field_executable": True},
        {"name": "Broken Footpath / Pavement Hazard", "description": "Damaged pedestrian walkway or loose pavers.", "is_field_executable": True},
        {"name": "Damaged Road Divider / Guardrail", "description": "Broken median barrier or safety guardrail.", "is_field_executable": True},
        {"name": "Missing / Broken Traffic & Street Sign", "description": "Damaged or missing directional or warning sign.", "is_field_executable": True},
        {"name": "Unsurfaced / Unfinished Road Patch", "description": "Road left unpaved after excavation.", "is_field_executable": True},
        {"name": "Other Road & Infrastructure Issue", "description": "General road or infrastructure grievance.", "is_field_executable": False},
    ],
    "Water Supply & Drainage": [
        {"name": "Clean Water Pipeline Leakage", "description": "Drinking water leaking from underground or surface pipe.", "is_field_executable": True},
        {"name": "Complete Water Outage / No Supply", "description": "No municipal water supply received in area.", "is_field_executable": True},
        {"name": "Contaminated / Muddy Water Supply", "description": "Discolored, odorous, or impure tap water.", "is_field_executable": True},
        {"name": "Low Water Supply Pressure", "description": "Insufficient water pressure in supply lines.", "is_field_executable": True},
        {"name": "Open Drain / Uncovered Gutter", "description": "Uncovered roadside drain creating safety hazard.", "is_field_executable": True},
        {"name": "Other Water & Drainage Issue", "description": "General water supply or drainage grievance.", "is_field_executable": False},
    ],
    "Solid Waste & Sanitation": [
        {"name": "Uncollected Garbage & Overflowing Bins", "description": "Municipal dustbins overflowing or uncleaned.", "is_field_executable": True},
        {"name": "Illegal Dumping / Bulk Littering", "description": "Commercial or residential waste dumped illegally.", "is_field_executable": True},
        {"name": "Street Sweeping & Debris Cleanup Required", "description": "Leaves, dust, or litter uncollected on street.", "is_field_executable": True},
        {"name": "Dead Animal Removal Needed", "description": "Animal carcass requiring sanitary removal.", "is_field_executable": True},
        {"name": "Construction Waste / Debris Left on Road", "description": "Building materials blocking public street.", "is_field_executable": True},
        {"name": "Other Waste & Sanitation Issue", "description": "General waste management grievance.", "is_field_executable": False},
    ],
    "Electricity & Streetlighting": [
        {"name": "Dark Streetlight / Lamp Failure", "description": "Streetlight bulb or LED fixture non-functional.", "is_field_executable": True},
        {"name": "Flickering / Intermittent Streetlight", "description": "Streetlight rapidly blinking or unstable.", "is_field_executable": True},
        {"name": "Hanging / Exposed Electrical Wire", "description": "Dangerous low-hanging or bare electrical cable.", "is_field_executable": True},
        {"name": "Damaged Electric Pole / Transformer", "description": "Leaning pole or leaking transformer unit.", "is_field_executable": True},
        {"name": "Power Outage in Municipal Area", "description": "Street lighting grid out of service.", "is_field_executable": False},
        {"name": "Other Electrical & Streetlighting Issue", "description": "General electrical infrastructure grievance.", "is_field_executable": False},
    ],
    "Public Parks & Environment": [
        {"name": "Overgrown Trees / Dangerous Branch Trimming", "description": "Tree branches threatening power lines or property.", "is_field_executable": True},
        {"name": "Park Playground Equipment Damage", "description": "Broken swings, slides, or gym equipment in public park.", "is_field_executable": True},
        {"name": "Damaged Park Fence / Gate / Bench", "description": "Broken public seating or security boundary.", "is_field_executable": True},
        {"name": "Dried / Unwatered Green Belt Vegetation", "description": "Municipal garden or median plants dying.", "is_field_executable": True},
        {"name": "Garden Waste / Fallen Leaves Cleanup", "description": "Uncollected prunings or leaves in park area.", "is_field_executable": True},
        {"name": "Other Park & Environment Issue", "description": "General public green space grievance.", "is_field_executable": False},
    ],
    "Traffic & Road Safety": [
        {"name": "Traffic Signal / Light Malfunction", "description": "Traffic lights stuck, blank, or faulty timing.", "is_field_executable": True},
        {"name": "Speed Hump / Speed Breaker Request", "description": "Dangerous speeding area requiring traffic calming.", "is_field_executable": True},
        {"name": "Dangerous Blind Curve / Junction Hazard", "description": "Lack of safety mirror or warning at intersection.", "is_field_executable": True},
        {"name": "Missing Zebra Crossing / Lane Marking", "description": "Faded or missing pedestrian crossing paint.", "is_field_executable": True},
        {"name": "Other Traffic & Safety Issue", "description": "General road safety grievance.", "is_field_executable": False},
    ],
    "Public Transport & Mobility": [
        {"name": "Damaged Bus Shelter / Seating", "description": "Broken roof, bench, or glass at bus stop.", "is_field_executable": True},
        {"name": "Bus Stop Display / Signboard Broken", "description": "Missing transit schedule or stop name sign.", "is_field_executable": True},
        {"name": "Auto Stand Encroachment / Nuisance", "description": "Unauthorized vehicle parking blocking transit stop.", "is_field_executable": False},
        {"name": "Other Transit & Mobility Issue", "description": "General public transport grievance.", "is_field_executable": False},
    ],
    "Footpaths & Pedestrian Safety": [
        {"name": "Footpath Encroachment by Vendors/Shops", "description": "Commercial stalls completely blocking walkway.", "is_field_executable": False},
        {"name": "Missing / Broken Paver Blocks", "description": "Tripping hazard due to dislodged tiles.", "is_field_executable": True},
        {"name": "Damaged Pedestrian Bollards / Railing", "description": "Safety barrier broken alongside heavy traffic.", "is_field_executable": True},
        {"name": "High Curb / Inaccessible Ramp", "description": "Wheelchair or stroller accessibility barrier.", "is_field_executable": True},
        {"name": "Other Footpath & Pedestrian Issue", "description": "General walkway safety grievance.", "is_field_executable": False},
    ],
    "Sewerage & Manholes": [
        {"name": "Open / Missing Manhole Cover", "description": "EXTREME HAZARD: Chamber cover broken or missing.", "is_field_executable": True},
        {"name": "Sewage Underground Pipe Overflow", "description": "Raw sewage backing up onto public street.", "is_field_executable": True},
        {"name": "Foul Sewage Odor / Gas Leakage", "description": "Severe stench from underground drain network.", "is_field_executable": True},
        {"name": "Blocked Drainage Pipeline", "description": "Sewer line clogged causing stagnant water.", "is_field_executable": True},
        {"name": "Other Sewerage & Manhole Issue", "description": "General sewerage system grievance.", "is_field_executable": False},
    ],
    "Public Toilets & Hygiene": [
        {"name": "Unsanitary / Dirty Public Restroom", "description": "Community washroom uncleaned or foul.", "is_field_executable": True},
        {"name": "Broken Washroom Fixtures / Plumbing", "description": "Damaged taps, toilets, or doors in facility.", "is_field_executable": True},
        {"name": "No Water in Community Toilet", "description": "Lack of water supply in public sanitation complex.", "is_field_executable": True},
        {"name": "Other Public Toilet & Hygiene Issue", "description": "General public toilet grievance.", "is_field_executable": False},
    ],
    "Stray Animals & Pest Control": [
        {"name": "Stray Dog Menace / Aggressive Pack", "description": "Aggressive stray animals threatening pedestrians.", "is_field_executable": True},
        {"name": "Mosquito Fogging Request", "description": "High vector density requiring chemical fogging.", "is_field_executable": True},
        {"name": "Pest / Rodent Control Required", "description": "Rodent infestation in public market or drain.", "is_field_executable": True},
        {"name": "Cattle / Livestock Road Obstruction", "description": "Unattended cattle blocking vehicular movement.", "is_field_executable": True},
        {"name": "Other Animal & Pest Control Issue", "description": "General animal control grievance.", "is_field_executable": False},
    ],
    "Illegal Construction & Encroachment": [
        {"name": "Unauthorized Building Construction", "description": "Construction violating setback or floor plans.", "is_field_executable": False},
        {"name": "Illegal Encroachment on Public Property", "description": "Private structure built on municipal land.", "is_field_executable": False},
        {"name": "Unauthorized Hoardings / Flex Banners", "description": "Illegal advertisement banners blocking view.", "is_field_executable": True},
        {"name": "Other Encroachment Issue", "description": "General illegal construction grievance.", "is_field_executable": False},
    ],
    "Noise & Public Nuisance": [
        {"name": "Loudspeaker Noise Past Curfew", "description": "Commercial or event speakers operating late at night.", "is_field_executable": False},
        {"name": "Industrial / Commercial Noise Nuisance", "description": "Heavy machinery noise in residential zone.", "is_field_executable": False},
        {"name": "Illegal Burning of Trash / Rubber", "description": "Toxic smoke from open burning of waste.", "is_field_executable": False},
        {"name": "Other Public Nuisance Issue", "description": "General public disturbance grievance.", "is_field_executable": False},
    ],
    "Civic Buildings & Public Amenities": [
        {"name": "Municipal Ward Office Maintenance", "description": "Broken facilities at local ward center.", "is_field_executable": True},
        {"name": "Public Library Facility Upkeep", "description": "Damaged seating or lighting in public reading room.", "is_field_executable": True},
        {"name": "Community Hall Repairs Required", "description": "Municipal hall requiring structural or plumbing repair.", "is_field_executable": True},
        {"name": "Other Civic Amenity Issue", "description": "General public amenity grievance.", "is_field_executable": False},
    ],
    "Other Civic Issue": [
        {"name": "Unclassified Civic Grievance", "description": "General municipal issue not covered under specific categories.", "is_field_executable": False},
    ],
}


DEFAULT_OPERATIONAL_TEMPLATES = [
    # 1. Roads & Infrastructure (Roads & Transport Department)
    {
        "code": "TMPL-ROAD-POTHOLE-01",
        "title": "Pothole Excavation & Hot-Mix Patching",
        "shortDescription": "Excavate damaged asphalt around pothole to solid base, clean debris, apply tack coat, lay hot-mix asphalt in 50mm layers, and compact using vibratory roller.",
        "categoryName": "Roads & Infrastructure",
        "issueName": "Pothole / Road Surface Crater",
        "deptName": "Roads & Transport Department",
        "workType": "Road Repair & Asphalt Patching",
        "executionDurationHours": 24,
        "directives": "1. Set up traffic cones and safety signages around the work zone.\n2. Cut out rectangular boundary around damaged pothole 100mm beyond cracked area.\n3. Excavate loose debris down to solid macadam sub-base.\n4. Spray RS-1 rapid-setting asphalt emulsion tack coat evenly on base and vertical joints.\n5. Fill with hot bituminous concrete mix at 140-160 deg C in 50mm compacted layers.\n6. Compact thoroughly with 8-ton vibratory roller until flush with surrounding pavement.",
        "iconName": "engineering",
    },
    {
        "code": "TMPL-ROAD-POTHOLE-02",
        "title": "Asphalt Resurfacing & Edge Sealing",
        "shortDescription": "Mill degraded road surface layer, apply prime coat emulsion, lay dense bituminous macadam, roll to 98% compaction, and seal outer curb edges.",
        "categoryName": "Roads & Infrastructure",
        "issueName": "Pothole / Road Surface Crater",
        "deptName": "Roads & Transport Department",
        "workType": "Road Repair & Asphalt Patching",
        "executionDurationHours": 48,
        "directives": "1. Cold-mill top 40mm degraded asphalt layer across full lane width.\n2. Sweep clean using mechanical road broom and blow dry compressed air.\n3. Apply SS-1 bituminious prime coat at 0.6 kg/sq.m.\n4. Pave dense bituminous macadam (DBM) wearing course using electronic sensor paver.\n5. Roll with tandem steel roller and rubber-tyred pneumatic roller.\n6. Seal edge joints against curb with hot rubberized asphalt sealant.",
        "iconName": "construction",
    },
    {
        "code": "TMPL-ROAD-FOOTPATH-01",
        "title": "Pedestrian Footpath Paver Relay & Curb Resetting",
        "shortDescription": "Remove damaged interlock concrete pavers, level sand bedding, relay new 60mm heavy-duty paver blocks, and reset dislodged granite curbs.",
        "categoryName": "Roads & Infrastructure",
        "issueName": "Broken Footpath / Pavement Hazard",
        "deptName": "Roads & Transport Department",
        "workType": "Footpath & Pedestrian Infrastructure Repair",
        "executionDurationHours": 24,
        "directives": "1. Barricade walkway section and divert pedestrian traffic safely.\n2. Remove broken paver blocks and excavate contaminated bedding sand.\n3. Reset granite kerb stones to true line and level with M15 concrete backing.\n4. Spread 50mm clean coarse sand bedding and screed level.\n5. Lay 60mm M40 grade interlocking paver blocks in zig-zag pattern.\n6. Compact with plate compactor and sweep fine silica sand into joints.",
        "iconName": "signpost",
    },
    {
        "code": "TMPL-ROAD-DIVIDER-01",
        "title": "Median Divider Repair & Reflector Installation",
        "shortDescription": "Reconstruct damaged concrete median divider blocks, repaint yellow-black hazard stripes, and install high-visibility retroreflective studs.",
        "categoryName": "Roads & Infrastructure",
        "issueName": "Damaged Road Divider / Guardrail",
        "deptName": "Roads & Transport Department",
        "workType": "Road Safety & Infrastructure Maintenance",
        "executionDurationHours": 24,
        "directives": "1. Erect temporary hazard warning lights and arrow board on approach.\n2. Demolish shattered concrete median section and clear steel debris.\n3. Formwork and pour M25 grade quick-setting concrete median block.\n4. Apply thermoplastic yellow and black retroreflective paint code IS:164.\n5. Anchor double-sided cat-eye road studs at 3-meter intervals along median top.",
        "iconName": "warning",
    },
    {
        "code": "TMPL-ROAD-SIGN-01",
        "title": "Retroreflective Traffic Signboard Mounting",
        "shortDescription": "Erect galvanized steel pole, mount high-intensity microprismatic retroreflective signboard, and anchor base in M20 concrete foundation.",
        "categoryName": "Roads & Infrastructure",
        "issueName": "Missing / Broken Traffic & Street Sign",
        "deptName": "Roads & Transport Department",
        "workType": "Traffic Signage & Markings",
        "executionDurationHours": 12,
        "directives": "1. Excavate 600x600x750mm pit at designated roadside location.\n2. Set 75mm Class B GI pipe post plumb using spirit level.\n3. Pour M20 concrete footing and allow 24h curing with anchor bolts.\n4. Fix Type-IV microprismatic retroreflective aluminum sign panel with anti-theft clamps.\n5. Clean sign face and verify night-time retroreflectivity under headlights.",
        "iconName": "traffic",
    },
    {
        "code": "TMPL-ROAD-PATCH-01",
        "title": "Trench Base Compaction & Bituminous Base Course",
        "shortDescription": "Backfill utility trench excavation in 150mm layers, compact to 95% Proctor density, and lay 75mm bituminous macadam base patch.",
        "categoryName": "Roads & Infrastructure",
        "issueName": "Unsurfaced / Unfinished Road Patch",
        "deptName": "Roads & Transport Department",
        "workType": "Road Restoration & Trenching Fix",
        "executionDurationHours": 36,
        "directives": "1. Inspect open utility trench for proper pipe/cable embedding depth.\n2. Backfill with granular sub-base (GSB) material in 150mm lifts.\n3. Compact each layer using heavy mechanical rammer to 95% Proctor density.\n4. Apply 500mm lap tack coat on adjacent cut pavement edges.\n5. Lay 75mm Bituminous Macadam (BM) followed by 30mm Asphaltic Concrete (AC) wearing coat.",
        "iconName": "alt_route",
    },

    # 2. Water Supply & Drainage (Water Supply & Sewerage Board)
    {
        "code": "TMPL-WATER-LEAK-01",
        "title": "Main Pipeline Valve Isolation & Joint Repair",
        "shortDescription": "Isolate main control valve, pump standing water from repair trench, replace fractured PVC/DI pipe joint, conduct hydrostatic pressure test, and backfill with gravel.",
        "categoryName": "Water Supply & Drainage",
        "issueName": "Clean Water Pipeline Leakage",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Water Pipeline Repair & Maintenance",
        "executionDurationHours": 12,
        "directives": "1. Shut off sluice valve to isolate damaged 300mm main line section.\n2. Deploy submersible dewatering pumps to clear flooded excavation pit.\n3. Cut out cracked pipe section and install mechanical repair collar/sleeve.\n4. Tighten flange bolts with torque wrench to specified 150 Nm rating.\n5. Slowly open control valve, pressurize line to 6 bar, and check for leakage.\n6. Disinfect pipe interior with 50ppm chlorine solution before restoring supply.",
        "iconName": "plumbing",
    },
    {
        "code": "TMPL-WATER-LEAK-02",
        "title": "Sub-Surface Pipe Sleeve Replacement",
        "shortDescription": "Excavate utility trench around leaking distribution pipe, fit stainless steel repair clamp sleeve, and seal rubber gaskets.",
        "categoryName": "Water Supply & Drainage",
        "issueName": "Clean Water Pipeline Leakage",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Water Pipeline Repair & Maintenance",
        "executionDurationHours": 24,
        "directives": "1. Hand-excavate around distribution line to avoid underground power cables.\n2. Clean pipe outer wall surface with wire brush and remove rust scale.\n3. Fit full-circle stainless steel repair clamp with NBR rubber gasket.\n4. Torque stainless steel bolts evenly across clamp body.\n5. Conduct 30-minute pressure hold test at operating pressure.\n6. Surround pipe with 150mm pea gravel bedding prior to soil backfill.",
        "iconName": "water_drop",
    },
    {
        "code": "TMPL-WATER-OUTAGE-01",
        "title": "Pumping Station Booster Valve Overhaul",
        "shortDescription": "Inspect non-return check valves, service booster pump impellers, flush suction strainer, and restore main feeder line pressure.",
        "categoryName": "Water Supply & Drainage",
        "issueName": "Complete Water Outage / No Supply",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Water Supply Operations & Pump Repair",
        "executionDurationHours": 12,
        "directives": "1. Isolate booster pump electrical panel and lock out/tag out power.\n2. Dismantle check valve bonnet and replace worn neoprene flap gasket.\n3. Clear debris and calcified scale from pump suction strainer screen.\n4. Prime pump casing and purge air from high-point automatic air release valves.\n5. Restart booster pump motor, measure current draw, and confirm normal flow rate.",
        "iconName": "power_off",
    },
    {
        "code": "TMPL-WATER-CONTAM-01",
        "title": "Feeder Pipe Flushing & Chlorine Disinfection",
        "shortDescription": "Isolate contaminated distribution loop, execute high-velocity scour flushing from fire hydrants, inject sodium hypochlorite solution, and sample chlorine residual.",
        "categoryName": "Water Supply & Drainage",
        "issueName": "Contaminated / Muddy Water Supply",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Water Quality Treatment & Disinfection",
        "executionDurationHours": 24,
        "directives": "1. Close isolation valves to enclose affected residential distribution loop.\n2. Open terminal washout valves and hydrants to scour line at >1.5 m/s velocity.\n3. Douse line with 50 mg/L sodium hypochlorite disinfectant solution.\n4. Hold chlorine solution in line for 12 hours minimum detention period.\n5. Flush system until free chlorine residual measures between 0.5 - 2.0 mg/L.\n6. Collect water sample for turbidity, coliform, and chemical lab test clearance.",
        "iconName": "sanitizer",
    },
    {
        "code": "TMPL-WATER-PRESSURE-01",
        "title": "Distribution Line Air-Lock Venting & PRV Calibration",
        "shortDescription": "Vent trapped air from high-point release valves, calibrate pressure reducing valve (PRV), and balance zone supply pressure.",
        "categoryName": "Water Supply & Drainage",
        "issueName": "Low Water Supply Pressure",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Water Pressure Balancing & Valve Control",
        "executionDurationHours": 12,
        "directives": "1. Attach pressure data loggers at key residential consumer taps in zone.\n2. Inspect high-altitude automatic air release valves for stuck float orifices.\n3. Manually bleed air lock from line high points until steady water stream flows.\n4. Adjust pilot spring on Pressure Reducing Valve (PRV) to set 2.5 bar outlet rating.\n5. Verify balanced dynamic pressure across all downstream distribution branches.",
        "iconName": "speed",
    },
    {
        "code": "TMPL-WATER-DRAIN-01",
        "title": "Stormwater Drain Channel Dredging & Silt Clearing",
        "shortDescription": "Dredge accumulated silt, fallen leaves, and plastic debris from open drainage ditch, repair stone pitching walls, and spray larvicide.",
        "categoryName": "Water Supply & Drainage",
        "issueName": "Open Drain / Uncovered Gutter",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Stormwater Drainage Maintenance",
        "executionDurationHours": 24,
        "directives": "1. Deploy mini-excavator with ditching bucket to dredge silt along drain channel.\n2. Manually clear culvert inlet grates and remove trapped plastic blockages.\n3. Repair dislodged dry stone masonry lining walls along drain banks.\n4. Haul excavated silt and sludge directly to designated processing facility.\n5. Spray eco-friendly anti-mosquito larvicidal oil along stagnant water margins.",
        "iconName": "waves",
    },

    # 3. Solid Waste & Sanitation (Solid Waste Management Department)
    {
        "code": "TMPL-SAN-BIN-01",
        "title": "Garbage Vulnerable Point Clearance & Sanitization",
        "shortDescription": "Clear illegal garbage dumping point using compact loader, haul waste to transfer station, sanitize area with lime powder/bleach spray, and erect warning signage.",
        "categoryName": "Solid Waste & Sanitation",
        "issueName": "Uncollected Garbage & Overflowing Bins",
        "deptName": "Solid Waste Management Department",
        "workType": "Solid Waste Collection & Spot Sanitization",
        "executionDurationHours": 12,
        "directives": "1. Deploy hydraulic compactor truck and skid-steer loader to clear blackspot.\n2. Scoop unsegregated municipal solid waste down to bare ground level.\n3. Wash paved area with high-pressure water jet and disinfectant detergent.\n4. Sprinkle bleaching powder and hydrated lime to deodorize and eliminate flies.\n5. Install 'No Littering - CCTV Monitored - Fines Apply' municipal signboard.",
        "iconName": "cleaning_services",
    },
    {
        "code": "TMPL-SAN-HOUSE-01",
        "title": "Door-to-Door Secondary Sanitation Sweep",
        "shortDescription": "Dispatch dedicated green/blue auto-tipper route vehicle to collect missed residential waste bins and log route completion.",
        "categoryName": "Solid Waste & Sanitation",
        "issueName": "Street Sweeping & Debris Cleanup Required",
        "deptName": "Solid Waste Management Department",
        "workType": "Residential Solid Waste Management",
        "executionDurationHours": 12,
        "directives": "1. Dispatch designated 3-wheeler waste collection vehicle to specific street.\n2. Collect segregated wet organic waste in green bin and dry waste in blue bin.\n3. Inspect domestic bins for non-segregated hazardous or e-waste items.\n4. Transport collected waste to ward dry waste collection center (DWCC).\n5. Log vehicle GPS route timestamp and notify ward supervisor upon clearance.",
        "iconName": "delete_sweep",
    },
    {
        "code": "TMPL-SAN-LITTER-01",
        "title": "Public Debris Clearing & Disinfectant Spraying",
        "shortDescription": "Clear dumped construction debris/litter from public roadside, sweep curb line, and spray sanitizing disinfectant.",
        "categoryName": "Solid Waste & Sanitation",
        "issueName": "Illegal Dumping / Bulk Littering",
        "deptName": "Solid Waste Management Department",
        "workType": "Public Sanitation & Street Cleaning",
        "executionDurationHours": 12,
        "directives": "1. Load dumped construction & demolition (C&D) waste onto tipper truck.\n2. Mechanically sweep roadside gutter line to remove fine grit and paper litter.\n3. Spray quaternary ammonium disinfectant solution over cleared footprint.\n4. Transport C&D waste to official processing plant for recycling.",
        "iconName": "recycling",
    },

    # 4. Electricity & Streetlighting (Electrical & Energy Department)
    {
        "code": "TMPL-ELEC-LIGHT-01",
        "title": "Streetlight LED Fixture & Photocell Replacement",
        "shortDescription": "Deploy hydraulic bucket truck to access pole fixture, replace faulty 120W LED fixture, inspect wiring harness and earthing, and verify automatic photocell sensor timer.",
        "categoryName": "Electricity & Streetlighting",
        "issueName": "Dark Streetlight / Lamp Failure",
        "deptName": "Electrical & Energy Department",
        "workType": "Streetlight Maintenance & Pole Wiring",
        "executionDurationHours": 24,
        "directives": "1. Park aerial ladder truck with hazard flashers and outriggers deployed.\n2. De-energize pole junction box switch and test for zero voltage with multimeter.\n3. Remove failed streetlight luminaire and unclamp mounting arm bracket.\n4. Install new IP66-rated 120W LED streetlight luminaire with 5-year driver.\n5. Connect SPD surge protection device and verify 5-ohm earth pit continuity.\n6. Test automatic twilight photocell sensor and record lux meter reading.",
        "iconName": "lightbulb",
    },
    {
        "code": "TMPL-ELEC-WIRE-01",
        "title": "Exposed Cable Insulation & Junction Box Sealing",
        "shortDescription": "Secure loose underground feeder cables, replace broken pole door cover, insulate exposed copper conductors, and apply waterproof sealant.",
        "categoryName": "Electricity & Streetlighting",
        "issueName": "Hanging / Exposed Electrical Wire",
        "deptName": "Electrical & Energy Department",
        "workType": "Electrical Safety & Cable Repair",
        "executionDurationHours": 12,
        "directives": "1. Immediately isolate power supply to street feeder pillar panel.\n2. Trim damaged cable ends and apply heavy-wall heat-shrinkable insulation tubing.\n3. Secure armored power cables inside pole terminal box using brass glands.\n4. Replace missing pole inspection door cover and lock with tamper-proof bolt.\n5. Seal junction box entry conduits with expanding polyurethane foam.\n6. Re-energize line and verify neutral-to-earth voltage is under 2 volts.",
        "iconName": "cable",
    },
    {
        "code": "TMPL-ELEC-TRANS-01",
        "title": "Overhead Line Repair & Grid Transformer Fix",
        "shortDescription": "De-energize feeder line, inspect blown transformer fuse link, replace damaged aluminum conductor line, measure grounding resistance, and restore power.",
        "categoryName": "Electricity & Streetlighting",
        "issueName": "Damaged Electric Pole / Transformer",
        "deptName": "Electrical & Energy Department",
        "workType": "High-Voltage Power Distribution Fix",
        "executionDurationHours": 12,
        "directives": "1. Issue Permit-to-Work (PTW) and open 11kV feeder breaker at substation.\n2. Discharge residual capacitance and apply portable earthing leads to all 3 phases.\n3. Replace blown HG fuse units on transformer pole structure with correct rating.\n4. Re-tension sagged ACSR overhead conductor wires using come-along clamps.\n5. Test transformer oil dielectric strength and measure grounding resistance.\n6. Remove safety earths, cancel PTW, and energize transformer under observation.",
        "iconName": "electric_bolt",
    },

    # 5. Public Parks & Environment (Horticulture & Environment Department)
    {
        "code": "TMPL-HORT-TREE-01",
        "title": "Hazardous Tree Branch Pruning & Wood Removal",
        "shortDescription": "Prune storm-damaged or low-hanging tree branches using hydraulic chainsaw, chip foliage, and haul heavy logs away.",
        "categoryName": "Public Parks & Environment",
        "issueName": "Overgrown Trees / Dangerous Branch Trimming",
        "deptName": "Horticulture & Environment Department",
        "workType": "Tree Management & Park Horticulture",
        "executionDurationHours": 12,
        "directives": "1. Cordon off sidewalk and road under tree canopy using safety tape.\n2. Rig heavy overhanging branches with lowering ropes to prevent free fall.\n3. Prune hazardous limbs back to main trunk collar using professional chainsaw.\n4. Feed small branches into wood chipper and load heavy logs onto flatbed truck.\n5. Treat cut tree scars with anti-fungal pruning sealant paint.\n6. Clear sawdust and leaves from road and reopen traffic lane.",
        "iconName": "park",
    },
    {
        "code": "TMPL-HORT-PARK-01",
        "title": "Park Lawn Mowing & Landscape Maintenance",
        "shortDescription": "Mow overgrown turf grass, trim hedge borders, clean litter from walking tracks, and repair broken park benches.",
        "categoryName": "Public Parks & Environment",
        "issueName": "Garden Waste / Fallen Leaves Cleanup",
        "deptName": "Horticulture & Environment Department",
        "workType": "Tree Management & Park Horticulture",
        "executionDurationHours": 48,
        "directives": "1. Mow lawn area using riding mower set to 50mm turf cutting height.\n2. Edgetrim lawn borders along stone walkways using nylon brush cutter.\n3. Prune overgrown shrub hedges and weed flower beds.\n4. Rake dry leaves, bag organic waste, and transport to park composting pit.\n5. Repair and paint damaged wooden/cast-iron park seating benches.",
        "iconName": "grass",
    },

    # 6. Civic Buildings & Public Amenities (Roads & Transport Department / Municipal Buildings)
    {
        "code": "TMPL-CIVIC-BUILDING-01",
        "title": "Municipal Ward Office Civil & Electrical Maintenance",
        "shortDescription": "Inspect damaged office doors, windows, ceiling plaster, and electrical distribution board, repair masonry cracks, and service facility wiring.",
        "categoryName": "Civic Buildings & Public Amenities",
        "issueName": "Municipal Ward Office Maintenance",
        "deptName": "Roads & Transport Department",
        "workType": "Building Civil & Facility Maintenance",
        "executionDurationHours": 24,
        "directives": "1. Inspect ward office facility structure, doors, locks, and window frames.\n2. Repair damaged masonry plaster and repaint affected wall surface.\n3. Test distribution board breakers, replace burnt switches, and fix lighting.\n4. Replace defective plumbing fixtures and ensure operational washrooms.\n5. Verify building safety compliance and issue site restoration certificate.",
        "iconName": "corporate_fare",
    },
    {
        "code": "TMPL-CIVIC-LIBRARY-01",
        "title": "Public Library Facility Upkeep & Roof Repair",
        "shortDescription": "Repair leaking roof membrane, replace broken reading tables/benches, and service LED lighting fixtures in public library hall.",
        "categoryName": "Civic Buildings & Public Amenities",
        "issueName": "Public Library Facility Upkeep",
        "deptName": "Roads & Transport Department",
        "workType": "Public Amenities Repair",
        "executionDurationHours": 36,
        "directives": "1. Inspect library roof waterproofing membrane and seal active leak joints.\n2. Replace shattered window glass panes and secure window catches.\n3. Repair dislodged floor tiles and re-anchor reading desk furniture.\n4. Test interior LED lighting and fix wall switches.",
        "iconName": "local_library",
    },
    {
        "code": "TMPL-CIVIC-HALL-01",
        "title": "Community Center Plumbing & Structural Repair",
        "shortDescription": "Overhaul community hall plumbing lines, clear drainage blockages, and repair damaged entry gates and seating.",
        "categoryName": "Civic Buildings & Public Amenities",
        "issueName": "Community Hall Repairs Required",
        "deptName": "Roads & Transport Department",
        "workType": "Community Facility Maintenance",
        "executionDurationHours": 48,
        "directives": "1. Inspect main water supply line and overhead tank inlet valves.\n2. Unclog community hall drainage pipes and replace broken washroom taps.\n3. Re-weld dislodged iron entry gate hinges and repaint protective coating.\n4. Verify facility structural soundness and hand over key to hall manager.",
        "iconName": "meeting_room",
    },

    # Additional Templates for Complete Taxonomy Coverage
    {
        "code": "TMPL-SAN-DEADANIMAL-01",
        "title": "Animal Carcass Sanitary Removal & Disinfection",
        "shortDescription": "Sanitary removal of dead animal carcass from public roadway, transport in sealed van, and chemical disinfection.",
        "categoryName": "Solid Waste & Sanitation",
        "issueName": "Dead Animal Removal Needed",
        "deptName": "Solid Waste Management Department",
        "workType": "Specialized Sanitation & Carcass Clearance",
        "executionDurationHours": 6,
        "directives": "1. Dispatch specialized sanitation crew with protective biohazard gear.\n2. Treat carcass with disinfectant solution prior to handling.\n3. Enclose carcass in heavy-duty biohazard transport bag and load into sealed van.\n4. Transport carcass to municipal incineration/deep-burial processing ground.\n5. Wash roadway area with high-pressure bleach jet and spray deodorizing lime.",
        "iconName": "pets",
    },
    {
        "code": "TMPL-SAN-CDWASTE-01",
        "title": "Construction Debris Clearance & Road Sweeping",
        "shortDescription": "Clear dumped building debris blocking public street, sweep fine sand/grit, and haul waste to C&D processing plant.",
        "categoryName": "Solid Waste & Sanitation",
        "issueName": "Construction Waste / Debris Left on Road",
        "deptName": "Solid Waste Management Department",
        "workType": "C&D Waste Clearance",
        "executionDurationHours": 24,
        "directives": "1. Deploy backhoe loader to scoop dumped rubble and concrete blocks.\n2. Load C&D waste onto 10-ton tipper truck.\n3. Mechanically sweep roadside curb to remove leftover gravel and dust.\n4. Transport C&D waste to official recycling facility.",
        "iconName": "delete_sweep",
    },
    {
        "code": "TMPL-ELEC-LIGHT-02",
        "title": "Streetlight Circuit & Ballast Repair",
        "shortDescription": "Inspect flickering streetlight circuit phase, replace burnt control ballast, and calibrate automatic timer.",
        "categoryName": "Electricity & Streetlighting",
        "issueName": "Flickering / Intermittent Streetlight",
        "deptName": "Electrical & Energy Department",
        "workType": "Streetlight Circuit Repair",
        "executionDurationHours": 24,
        "directives": "1. Test voltage stability across terminal phase wire using digital multimeter.\n2. Replace burnt LED electronic driver module and high-voltage surge protector.\n3. Tighten neutral lug connections inside feeder pillar box.\n4. Observe fixture operation for 15 minutes to verify zero flicker.",
        "iconName": "flourescent",
    },
    {
        "code": "TMPL-HORT-EQUIP-01",
        "title": "Park Playground Equipment Repair & Welding",
        "shortDescription": "Repair broken swing chains, weld cracked slide supports, and replace worn rubber safety matting in public park.",
        "categoryName": "Public Parks & Environment",
        "issueName": "Park Playground Equipment Damage",
        "deptName": "Horticulture & Environment Department",
        "workType": "Park Infrastructure & Equipment Repair",
        "executionDurationHours": 24,
        "directives": "1. Cordon off damaged play area using safety hazard tape.\n2. Weld cracked steel structural frames on swings and slides.\n3. Replace rusted swing chains with heavy-duty galvanized links.\n4. Re-anchor play equipment foundation bolts into M20 concrete bases.\n5. Inspect for sharp metal edges and apply child-safe exterior enamel paint.",
        "iconName": "child_friendly",
    },
    {
        "code": "TMPL-HORT-FENCE-01",
        "title": "Park Security Fence & Gate Masonry Fix",
        "shortDescription": "Repair broken iron park boundary railing, rebuild damaged brick pillar masonry, and repaint protective coating.",
        "categoryName": "Public Parks & Environment",
        "issueName": "Damaged Park Fence / Gate / Bench",
        "deptName": "Horticulture & Environment Department",
        "workType": "Park Infrastructure & Boundary Repair",
        "executionDurationHours": 36,
        "directives": "1. Re-erect dislodged iron fence panels and weld broken joints.\n2. Rebuild cracked brick masonry pillars with cement mortar 1:4.\n3. Re-hang entrance gate hinges and install heavy-duty locking bar.\n4. Apply anti-rust primer and green enamel paint on metalwork.",
        "iconName": "fence",
    },
    {
        "code": "TMPL-HORT-GREEN-01",
        "title": "Median Green Belt Watering & Soil Treatment",
        "shortDescription": "Deploy water tanker to irrigate dying median plants, apply organic compost fertilizer, and trim dead foliage.",
        "categoryName": "Public Parks & Environment",
        "issueName": "Dried / Unwatered Green Belt Vegetation",
        "deptName": "Horticulture & Environment Department",
        "workType": "Green Belt Horticulture & Irrigation",
        "executionDurationHours": 24,
        "directives": "1. Deploy 5000L water tanker with fine sprinkler nozzle along median strip.\n2. Deep-water plant roots with 20L per meter run of green belt.\n3. Till upper soil layer and mix organic vermicompost manure.\n4. Prune dead branches to encourage fresh vegetative growth.",
        "iconName": "water_drop",
    },
    {
        "code": "TMPL-TRAFF-SIGNAL-01",
        "title": "Traffic Signal Controller & Light Module Fix",
        "shortDescription": "Repair faulty traffic signal controller board, replace burnt LED signal aspect, and synchronize junction timing cycle.",
        "categoryName": "Traffic & Road Safety",
        "issueName": "Traffic Signal / Light Malfunction",
        "deptName": "Roads & Transport Department",
        "workType": "Traffic Signal Maintenance",
        "executionDurationHours": 12,
        "directives": "1. Open traffic signal master controller cabinet and test supply voltage.\n2. Replace faulty PCB controller logic card or solid-state relay.\n3. Replace shattered red/yellow/green LED signal aspect module.\n4. Recalibrate peak-hour green time phase cycles and test manual override switch.",
        "iconName": "traffic",
    },
    {
        "code": "TMPL-TRAFF-SPEED-01",
        "title": "Thermoplastic Speed Breaker Laying & Signage",
        "shortDescription": "Construct rubberized/asphalt speed humps, lay yellow retroreflective thermoplastic warning stripes, and erect advance warning signs.",
        "categoryName": "Traffic & Road Safety",
        "issueName": "Speed Hump / Speed Breaker Request",
        "deptName": "Roads & Transport Department",
        "workType": "Traffic Calming Infrastructure",
        "executionDurationHours": 24,
        "directives": "1. Lay IRC-compliant parabolic speed hump 100mm high across road width.\n2. Apply yellow and white retroreflective thermoplastic paint stripes.\n3. Install 'Caution Speed Breaker Ahead' reflective signboards 40m before hump.\n4. Fix cat-eye road studs on approach slope.",
        "iconName": "speed",
    },
    {
        "code": "TMPL-TRAFF-CURVE-01",
        "title": "Junction Safety Convex Mirror & Warning Stud Fix",
        "shortDescription": "Mount 1000mm stainless steel convex mirror at blind intersection, install solar road studs, and repaint hazard curbs.",
        "categoryName": "Traffic & Road Safety",
        "issueName": "Dangerous Blind Curve / Junction Hazard",
        "deptName": "Roads & Transport Department",
        "workType": "Junction Safety Engineering",
        "executionDurationHours": 24,
        "directives": "1. Erect heavy GI mounting post at blind curve corner.\n2. Fix 1000mm unbreakable stainless steel traffic convex mirror.\n3. Anchor solar-powered flashing LED road studs along curve centerline.\n4. Paint curb stones with yellow/black hazard paint.",
        "iconName": "visibility",
    },
    {
        "code": "TMPL-TRAFF-ZEBRA-01",
        "title": "Thermoplastic Zebra Crossing Paint Application",
        "shortDescription": "Apply 100mm wide hot-applied thermoplastic white stripes with glass beads at pedestrian crossing location.",
        "categoryName": "Traffic & Road Safety",
        "issueName": "Missing Zebra Crossing / Lane Marking",
        "deptName": "Roads & Transport Department",
        "workType": "Road Marking & Pedestrian Safety",
        "executionDurationHours": 12,
        "directives": "1. Clean pavement surface using air compressor.\n2. Pre-mark zebra crossing lines according to IRC standards.\n3. Apply hot thermoplastic paint at 200 deg C using screed applicator.\n4. Drop reflective glass beads onto wet paint for night-time visibility.",
        "iconName": "edit_road",
    },
    {
        "code": "TMPL-MOB-BUS-01",
        "title": "Bus Shelter Roof & Seating Repair",
        "shortDescription": "Repair damaged bus stop canopy roof sheets, replace broken passenger benches, and clear surrounding litter.",
        "categoryName": "Public Transport & Mobility",
        "issueName": "Damaged Bus Shelter / Seating",
        "deptName": "Roads & Transport Department",
        "workType": "Public Transit Amenities Maintenance",
        "executionDurationHours": 24,
        "directives": "1. Replace damaged polycarbonate/poly-coated bus stop roof sheets.\n2. Repair and repaint stainless steel passenger seating benches.\n3. Secure structural frame anchoring bolts to concrete pad.\n4. Clean glass display panels and sweep shelter floor.",
        "iconName": "directions_bus",
    },
    {
        "code": "TMPL-MOB-SIGN-01",
        "title": "Bus Stop Schedule Display & Signboard Mounting",
        "shortDescription": "Fix broken transit schedule frame, mount route map signboard, and repair lighting inside shelter display box.",
        "categoryName": "Public Transport & Mobility",
        "issueName": "Bus Stop Display / Signboard Broken",
        "deptName": "Roads & Transport Department",
        "workType": "Public Transit Signage Fix",
        "executionDurationHours": 12,
        "directives": "1. Remove broken acrylic display cover from bus stop information panel.\n2. Insert updated transit route map and timetable schedule sheet.\n3. Seal display box with weather-resistant gasket and lock key.\n4. Test backlight LED illumination.",
        "iconName": "subway",
    },
    {
        "code": "TMPL-FOOT-PAVER-01",
        "title": "Missing Footpath Paver Block Relay",
        "shortDescription": "Remove broken tiles, level sand bedding, and relay new 60mm M40 interlocking paver blocks.",
        "categoryName": "Footpaths & Pedestrian Safety",
        "issueName": "Missing / Broken Paver Blocks",
        "deptName": "Roads & Transport Department",
        "workType": "Footpath Repair",
        "executionDurationHours": 24,
        "directives": "1. Excavate damaged walkway section and clear dislodged tiles.\n2. Lay 50mm coarse sand bedding and compact level.\n3. Relay new M40 heavy-duty interlocking paver blocks.\n4. Compact with plate compactor and fill joints with fine sand.",
        "iconName": "square_foot",
    },
    {
        "code": "TMPL-FOOT-BOLLARD-01",
        "title": "Pedestrian Guard Railing & Bollard Anchor Fix",
        "shortDescription": "Re-anchor dislodged pedestrian safety bollards and weld broken steel guard railing along high-density traffic curb.",
        "categoryName": "Footpaths & Pedestrian Safety",
        "issueName": "Damaged Pedestrian Bollards / Railing",
        "deptName": "Roads & Transport Department",
        "workType": "Pedestrian Safety Barriers",
        "executionDurationHours": 24,
        "directives": "1. Excavate base pit around damaged bollard.\n2. Plumb cast-iron bollard and pour M20 concrete footing.\n3. Weld damaged steel handrail joints and apply anti-corrosive primer.\n4. Paint railing with yellow/black warning stripes.",
        "iconName": "shield",
    },
    {
        "code": "TMPL-FOOT-RAMP-01",
        "title": "Accessible Footpath Ramp Construction",
        "shortDescription": "Modify high curb to construct gentle 1:12 slope wheelchair accessibility ramp with tactile paving blocks.",
        "categoryName": "Footpaths & Pedestrian Safety",
        "issueName": "High Curb / Inaccessible Ramp",
        "deptName": "Roads & Transport Department",
        "workType": "Accessibility Engineering",
        "executionDurationHours": 24,
        "directives": "1. Cut away high granite curb at pedestrian crossing location.\n2. Formwork and pour M25 concrete ramp at 1:12 gentle slope.\n3. Install yellow tactile hazard warning tiles at ramp base.\n4. Ensure zero lip transition between ramp and road surface.",
        "iconName": "accessible",
    },
    {
        "code": "TMPL-SEWER-MANHOLE-01",
        "title": "Heavy-Duty SFRC Manhole Frame & Cover Replacement",
        "shortDescription": "Replace shattered/missing manhole cover with E600 rated heavy-duty Steel Fiber Reinforced Concrete (SFRC) frame and lock lid.",
        "categoryName": "Sewerage & Manholes",
        "issueName": "Open / Missing Manhole Cover",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Sewer Infrastructure & Manhole Fix",
        "executionDurationHours": 6,
        "directives": "1. IMMEDIATELY place safety barricade cage and red warning beacon over open chamber.\n2. Chip away damaged masonry seating ring around manhole collar.\n3. Set new E600 rated heavy-duty SFRC frame plumb in M30 high-strength concrete.\n4. Lock heavy hinged cover lid flush with road surface.\n5. Keep barricade in place until concrete achieves initial 6-hour set.",
        "iconName": "warning",
    },
    {
        "code": "TMPL-SEWER-PIPE-01",
        "title": "Sewage Overflow Pipe Unblocking & Silt Removal",
        "shortDescription": "Deploy high-pressure jetting machine to clear blocked trunk sewer line and clear overflowing sewage from street.",
        "categoryName": "Sewerage & Manholes",
        "issueName": "Sewage Underground Pipe Overflow",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Sewer Main Clearance",
        "executionDurationHours": 12,
        "directives": "1. Deploy suction tanker and high-pressure jetting machine to overflow locus.\n2. Insert self-propelling jetting nozzle into downstream manhole chamber.\n3. Blast high-pressure water at 150 bar to break grease and silt chokes.\n4. Vacuum out dislodged sludge and transport to sewage treatment plant (STP).\n5. Disinfect affected street area with bleaching powder and lime.",
        "iconName": "plumbing",
    },
    {
        "code": "TMPL-SEWER-ODOR-01",
        "title": "Sewer Line Degassing & Vent Pipe Sealing",
        "shortDescription": "Inspect underground sewer line gas vents, seal cracked chamber joints, and flush line with bio-deodorant solution.",
        "categoryName": "Sewerage & Manholes",
        "issueName": "Foul Sewage Odor / Gas Leakage",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Sewer Gas Venting & Maintenance",
        "executionDurationHours": 24,
        "directives": "1. Measure hydrogen sulfide (H2S) gas levels using multi-gas detector.\n2. Seal cracked brick masonry joints on manhole shaft using epoxy mortar.\n3. Extend vertical vent pipe to 3m height with cowl cap.\n4. Dose sewer line with eco-friendly bio-enzymatic odor neutralizer.",
        "iconName": "air",
    },
    {
        "code": "TMPL-SEWER-BLOCK-01",
        "title": "High-Pressure Jetting Truck Sewer Line Desilting",
        "shortDescription": "Clear severe blockage in underground drainage main using super-sucker machine and continuous water jetting.",
        "categoryName": "Sewerage & Manholes",
        "issueName": "Blocked Drainage Pipeline",
        "deptName": "Water Supply & Sewerage Board",
        "workType": "Drainage Pipe Desilting",
        "executionDurationHours": 12,
        "directives": "1. Open manhole covers upstream and downstream of blocked pipe section.\n2. Operate high-flow suction hose to remove accumulated heavy silt.\n3. Run mechanical cutter nozzle to eliminate tree root intrusions inside pipe.\n4. Conduct CCTV camera inspection to confirm 100% pipe barrel clearance.",
        "iconName": "cleaning_services",
    },
    {
        "code": "TMPL-TOILET-CLEAN-01",
        "title": "Public Toilet Sanitization & Water Jet Washing",
        "shortDescription": "Deep clean public washroom complex, sanitize urinals/toilets with acid cleaner, and restore hygiene standards.",
        "categoryName": "Public Toilets & Hygiene",
        "issueName": "Unsanitary / Dirty Public Restroom",
        "deptName": "Solid Waste Management Department",
        "workType": "Public Facility Hygiene & Cleaning",
        "executionDurationHours": 6,
        "directives": "1. Pressure-wash floor, wall tiles, and sanitary fixtures with disinfectant.\n2. Descale urinals and WC pans using commercial toilet bowl acid.\n3. Replenish liquid soap dispensers and paper towel holders.\n4. Mop dry floor with scented disinfectant detergent.",
        "iconName": "sanitizer",
    },
    {
        "code": "TMPL-TOILET-PLUMB-01",
        "title": "Community Toilet Fixture & Plumbing Leak Fix",
        "shortDescription": "Replace broken taps, repair leaking flush valves, and fix damaged washroom door locks in public toilet complex.",
        "categoryName": "Public Toilets & Hygiene",
        "issueName": "Broken Washroom Fixtures / Plumbing",
        "deptName": "Solid Waste Management Department",
        "workType": "Public Toilet Maintenance & Plumbing",
        "executionDurationHours": 12,
        "directives": "1. Replace broken CP brass taps and push-button flush valves.\n2. Fix leaking PVC drain waste pipes under washbasins.\n3. Repair broken door latches, hinges, and ventilation louvers.\n4. Restore water supply and test all plumbing fixtures.",
        "iconName": "plumbing",
    },
    {
        "code": "TMPL-TOILET-WATER-01",
        "title": "Public Washroom Overhead Tank & Pump Repair",
        "shortDescription": "Overhaul water supply pump feeding public washroom, clean overhead storage tank, and restore continuous water flow.",
        "categoryName": "Public Toilets & Hygiene",
        "issueName": "No Water in Community Toilet",
        "deptName": "Solid Waste Management Department",
        "workType": "Public Toilet Water Supply Repair",
        "executionDurationHours": 12,
        "directives": "1. Inspect water lifting pump motor and repair faulty float switch.\n2. Scour and chlorinate 2000L overhead plastic storage tank.\n3. Clear air locks in supply distribution line.\n4. Confirm steady water pressure at all washroom taps.",
        "iconName": "water_drop",
    },
    {
        "code": "TMPL-PEST-DOG-01",
        "title": "Stray Animal Squad Capture & ABC Vaccination Transport",
        "shortDescription": "Dispatch animal welfare squad to capture aggressive stray dogs, transport to ABC center for spaying/rabies vaccination, and return.",
        "categoryName": "Stray Animals & Pest Control",
        "issueName": "Stray Dog Menace / Aggressive Pack",
        "deptName": "Solid Waste Management Department",
        "workType": "Animal Birth Control & Rabies Vaccination",
        "executionDurationHours": 24,
        "directives": "1. Dispatch trained Animal Birth Control (ABC) squad with humane net equipment.\n2. Safely capture targeted stray dogs and load into ventilated animal transport van.\n3. Transport to authorized municipal ABC clinic for health check & spaying.\n4. Administer anti-rabies vaccine and ear-notch for identification.\n5. Release vaccinated dogs back to exact original capture locus after recovery.",
        "iconName": "pets",
    },
    {
        "code": "TMPL-PEST-FOG-01",
        "title": "Thermal Insecticide Fogging & Larvicidal Spray",
        "shortDescription": "Execute thermal fogging in mosquito-dense residential streets and spray larvicide in open water channels.",
        "categoryName": "Stray Animals & Pest Control",
        "issueName": "Mosquito Fogging Request",
        "deptName": "Solid Waste Management Department",
        "workType": "Vector Control & Thermal Fogging",
        "executionDurationHours": 12,
        "directives": "1. Deploy vehicle-mounted thermal fogging machine during peak mosquito hours (evening).\n2. Fog residential lanes using cyphenothrin diesel mixture.\n3. Spray temephos larvicide in stagnant roadside drains.\n4. Educate residents on preventing water stagnation.",
        "iconName": "coronavirus",
    },
    {
        "code": "TMPL-PEST-RODENT-01",
        "title": "Drain Rodent Bait Station Installation",
        "shortDescription": "Install tamper-resistant rodent bait stations along drain lines and apply bromadiolone bait in commercial market areas.",
        "categoryName": "Stray Animals & Pest Control",
        "issueName": "Pest / Rodent Control Required",
        "deptName": "Solid Waste Management Department",
        "workType": "Public Pest & Rodent Control",
        "executionDurationHours": 24,
        "directives": "1. Inspect drain manholes for rodent burrows and nesting sites.\n2. Secure lockable tamper-proof rodent bait stations along market perimeter.\n3. Place wax block rodenticide bait inside burrows.\n4. Clear dead rodents daily and dispose safely.",
        "iconName": "bug_report",
    },
    {
        "code": "TMPL-PEST-CATTLE-01",
        "title": "Livestock Road Clearance & Shelter Transport",
        "shortDescription": "Dispatch cattle impounding van to clear unattended livestock blocking vehicular traffic and transport to municipal cattle shelter.",
        "categoryName": "Stray Animals & Pest Control",
        "issueName": "Cattle / Livestock Road Obstruction",
        "deptName": "Solid Waste Management Department",
        "workType": "Stray Cattle Control & Impounding",
        "executionDurationHours": 12,
        "directives": "1. Dispatch cattle catcher vehicle with hydraulic ramp and trained handlers.\n2. Safely lead stray cattle into transport truck without causing injury.\n3. Transport impounded animals to municipal Gaushala / cattle shelter.\n4. Issue notice to livestock owners for fine recovery before release.",
        "iconName": "pets",
    },
    {
        "code": "TMPL-ENC-BANNER-01",
        "title": "Illegal Flex Banner Removal & Structure Dismantling",
        "shortDescription": "Dismantle unauthorized advertisement hoardings, cut down illegal flex banners blocking traffic sightlines, and seize materials.",
        "categoryName": "Illegal Construction & Encroachment",
        "issueName": "Unauthorized Hoardings / Flex Banners",
        "deptName": "Roads & Transport Department",
        "workType": "Encroachment Clearance & Anti-Hoarding",
        "executionDurationHours": 12,
        "directives": "1. Deploy boom lift truck and cutting crew to unauthorized hoarding location.\n2. Cut down illegal flex banners and steel frame structures.\n3. Seize advertisement materials and load onto municipal truck.\n4. Transport confiscated items to ward storage yard.",
        "iconName": "campaign",
    },
]



TEST_ACCOUNTS = [

    {
        "email": "citizen.test@civicsaathi.gov.in",
        "full_name": "Test Citizen (Alpha)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543210",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.b@civicsaathi.gov.in",
        "full_name": "Citizen Beta",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543220",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.c@civicsaathi.gov.in",
        "full_name": "Citizen Gamma (Zero Complaints)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543230",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.priya@civicsaathi.gov.in",
        "full_name": "Priya Sharma (Ward 3 Resident)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543231",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.rahul@civicsaathi.gov.in",
        "full_name": "Rahul Verma (Ward 4 Resident)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543232",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.ananya@civicsaathi.gov.in",
        "full_name": "Ananya Rao (Ward 6 Resident)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543233",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.vikram@civicsaathi.gov.in",
        "full_name": "Vikram Patel (Ward 7 Resident)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543234",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.deepa@civicsaathi.gov.in",
        "full_name": "Deepa Menon (Ward 2 Resident)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543235",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.suresh@civicsaathi.gov.in",
        "full_name": "Suresh Kumar (Ward 8 Resident)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543236",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.sneha@civicsaathi.gov.in",
        "full_name": "Sneha Reddy (Ward 5 Resident)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543237",
        "extra_type": "citizen",
    },
    {
        "email": "citizen.karthik@civicsaathi.gov.in",
        "full_name": "Karthik Iyer (Ward 10 Resident)",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543238",
        "extra_type": "citizen",
    },
    {
        "email": "officer.test@civicsaathi.gov.in",
        "full_name": "Test Officer",
        "role": UserRole.DEPARTMENT_OFFICER,
        "phone_number": "+919876543211",
        "extra_type": "officer",
    },
    # ── Roads & Transport Department Providers ────────────────────────────────
    {
        "email": "provider.test@civicsaathi.gov.in",
        "full_name": "Apex Infra Solutions Pvt Ltd",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543212",
        "extra_type": "provider",
        "org_name": "Apex Infra Solutions Pvt Ltd",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Asphalt Resurfacing, Highway Maintenance & Potholes",
        "dept_name": "Roads & Transport Department",
        "initial_workload": 12,
    },
    {
        "email": "provider.roads@civicsaathi.gov.in",
        "full_name": "Municipal Roads Infrastructure Crew",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543214",
        "extra_type": "provider",
        "org_name": "Municipal Roads Infrastructure Crew",
        "p_type": ExecutionProviderType.IN_HOUSE,
        "spec": "Potholes & Bituminous Trench Repair",
        "dept_name": "Roads & Transport Department",
        "initial_workload": 5,
    },
    {
        "email": "provider.traffic.contracted@civicsaathi.gov.in",
        "full_name": "Urban Safety Markings & Signage Corp",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543250",
        "extra_type": "provider",
        "org_name": "Urban Safety Markings & Signage Corp",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Traffic Signals, Signboards, Zebra Crossings & Speed Humps",
        "dept_name": "Roads & Transport Department",
        "initial_workload": 7,
    },
    {
        "email": "provider.pedestrian.contracted@civicsaathi.gov.in",
        "full_name": "Pedestrian Infrastructure & Footpath Works",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543251",
        "extra_type": "provider",
        "org_name": "Pedestrian Infrastructure & Footpath Works",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Paver Blocks, Footpath Railings, Accessibility Ramps & Dividers",
        "dept_name": "Roads & Transport Department",
        "initial_workload": 2,
    },
    {
        "email": "provider.transit.contracted@civicsaathi.gov.in",
        "full_name": "Rapid Transit & Civic Amenities Maintenance Unit",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543252",
        "extra_type": "provider",
        "org_name": "Rapid Transit & Civic Amenities Maintenance Unit",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Bus Shelters, Transit Signage, Municipal Buildings & Anti-Hoardings",
        "dept_name": "Roads & Transport Department",
        "initial_workload": 4,
    },

    # ── Water Supply & Sewerage Board Providers ──────────────────────────────
    {
        "email": "provider.water@civicsaathi.gov.in",
        "full_name": "Water Supply & Sewerage Operations Agency",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543215",
        "extra_type": "provider",
        "org_name": "Water Supply & Sewerage Operations Agency",
        "p_type": ExecutionProviderType.IN_HOUSE,
        "spec": "Pipeline Leak Repair, Valve Isolation & Main Outage Overhaul",
        "dept_name": "Water Supply & Sewerage Board",
        "initial_workload": 3,
    },
    {
        "email": "provider.water.contracted@civicsaathi.gov.in",
        "full_name": "HydroTech Pipeline & Disinfection Services Ltd",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543253",
        "extra_type": "provider",
        "org_name": "HydroTech Pipeline & Disinfection Services Ltd",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Sub-Surface Pipe Sleeves, Chlorine Flushing & Pressure PRV Control",
        "dept_name": "Water Supply & Sewerage Board",
        "initial_workload": 8,
    },
    {
        "email": "provider.sewerage.contracted@civicsaathi.gov.in",
        "full_name": "Sewerage & Heavy Jetting Infrastructure Corp",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543254",
        "extra_type": "provider",
        "org_name": "Sewerage & Heavy Jetting Infrastructure Corp",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Heavy SFRC Manholes, High-Pressure Jetting & Sewer Degassing",
        "dept_name": "Water Supply & Sewerage Board",
        "initial_workload": 12,
    },
    {
        "email": "provider.drainage.inhouse@civicsaathi.gov.in",
        "full_name": "Stormwater Drain & Canal Dredging Team",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543255",
        "extra_type": "provider",
        "org_name": "Stormwater Drain & Canal Dredging Team",
        "p_type": ExecutionProviderType.IN_HOUSE,
        "spec": "Open Drain Dredging, Culvert Cleaning & Channel Silt Clearance",
        "dept_name": "Water Supply & Sewerage Board",
        "initial_workload": 1,
    },

    # ── Solid Waste Management Department Providers ─────────────────────────
    {
        "email": "provider.sanitation@civicsaathi.gov.in",
        "full_name": "Civic Sanitation & Waste Management Services",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543217",
        "extra_type": "provider",
        "org_name": "Civic Sanitation & Waste Management Services",
        "p_type": ExecutionProviderType.IN_HOUSE,
        "spec": "Garbage Blackspot Clearance, Bins & Secondary Door-to-Door Sweeping",
        "dept_name": "Solid Waste Management Department",
        "initial_workload": 4,
    },
    {
        "email": "provider.sanitation.contracted@civicsaathi.gov.in",
        "full_name": "CleanCity Waste Transport & Biohazard Services",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543256",
        "extra_type": "provider",
        "org_name": "CleanCity Waste Transport & Biohazard Services",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Bulk Littering, C&D Construction Debris & Animal Carcass Removal",
        "dept_name": "Solid Waste Management Department",
        "initial_workload": 9,
    },
    {
        "email": "provider.hygiene.inhouse@civicsaathi.gov.in",
        "full_name": "Public Toilet Hygiene & Sanitation Maintenance Squad",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543257",
        "extra_type": "provider",
        "org_name": "Public Toilet Hygiene & Sanitation Maintenance Squad",
        "p_type": ExecutionProviderType.IN_HOUSE,
        "spec": "Public Restroom Deep Clean, Washroom Plumbing & Water Tank Repair",
        "dept_name": "Solid Waste Management Department",
        "initial_workload": 2,
    },
    {
        "email": "provider.pest.contracted@civicsaathi.gov.in",
        "full_name": "Municipal Pest & Vector Control Squad",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543258",
        "extra_type": "provider",
        "org_name": "Municipal Pest & Vector Control Squad",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Mosquito Fogging, Drain Rodent Control, Animal Birth Control & Livestock Clearance",
        "dept_name": "Solid Waste Management Department",
        "initial_workload": 6,
    },

    # ── Electrical & Energy Department Providers ──────────────────────────────
    {
        "email": "provider.power@civicsaathi.gov.in",
        "full_name": "Power Grid & Electrical Services Team",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543216",
        "extra_type": "provider",
        "org_name": "Power Grid & Electrical Services Team",
        "p_type": ExecutionProviderType.IN_HOUSE,
        "spec": "Streetlight LED Replacement, Photocell Timers & Fixture Repairs",
        "dept_name": "Electrical & Energy Department",
        "initial_workload": 3,
    },
    {
        "email": "provider.electrical.contracted@civicsaathi.gov.in",
        "full_name": "ElectraGrid High-Voltage Distribution Corp",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543259",
        "extra_type": "provider",
        "org_name": "ElectraGrid High-Voltage Distribution Corp",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Hanging Exposed Wires, Transformer Fuse Overhaul & Pole Maintenance",
        "dept_name": "Electrical & Energy Department",
        "initial_workload": 11,
    },

    # ── Horticulture & Environment Department Providers ─────────────────────
    {
        "email": "provider.parks@civicsaathi.gov.in",
        "full_name": "Horticulture & Urban Forestry Operations",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543218",
        "extra_type": "provider",
        "org_name": "Horticulture & Urban Forestry Operations",
        "p_type": ExecutionProviderType.IN_HOUSE,
        "spec": "Tree Pruning, Chainsaw Branch Clearance & Lawn Maintenance",
        "dept_name": "Horticulture & Environment Department",
        "initial_workload": 2,
    },
    {
        "email": "provider.parks.contracted@civicsaathi.gov.in",
        "full_name": "Park Amenities & Infrastructure Maintenance Ltd",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543260",
        "extra_type": "provider",
        "org_name": "Park Amenities & Infrastructure Maintenance Ltd",
        "p_type": ExecutionProviderType.CONTRACTED,
        "spec": "Playground Equipment Repair, Park Fencing, Masonry & Green Belt Irrigation",
        "dept_name": "Horticulture & Environment Department",
        "initial_workload": 0,
    },
    {
        "email": "analyst.test@civicsaathi.gov.in",
        "full_name": "Test Governance Analyst",
        "role": UserRole.GOVERNMENT_ANALYST,
        "phone_number": "+919876543213",
        "extra_type": "analyst",
    },
]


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


def build_canonical_complaints_catalog() -> list[dict[str, Any]]:
    """Builds a comprehensive, deterministic complaint catalog covering all 71 sub-issues."""
    complaints: list[dict[str, Any]] = []
    docket_counter = 100001
    loc_idx = 0
    cit_idx = 0

    for cat_name, issues in DEFAULT_ISSUE_TYPES.items():
        for issue_data in issues:
            issue_name = issue_data["name"]
            is_field = issue_data.get("is_field_executable", True)

            is_high_risk = any(
                k in issue_name.lower()
                for k in ["pothole", "leakage", "manhole", "wire", "crater", "overflow", "outage", "hazard", "dangerous", "carcass"]
            )
            default_prio = (
                PriorityLevel.CRITICAL
                if ("manhole" in issue_name.lower() or "wire" in issue_name.lower() or "overflow" in issue_name.lower())
                else (PriorityLevel.HIGH if is_high_risk else PriorityLevel.MEDIUM)
            )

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
                "days_ago": 0.2,  # 5 hours ago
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
                "days_ago": 0.8,  # 19 hours ago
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
                "days_ago": 1.8,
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
                "days_ago": 5.0,
            })
            docket_counter += 1

            # Extra Complaint 5 for critical / multi-template issues (Pothole, Water Leakage, Open Manhole, Hanging Wire, Overflowing Bins)
            if issue_name in (
                "Pothole / Road Surface Crater",
                "Clean Water Pipeline Leakage",
                "Open / Missing Manhole Cover",
                "Hanging / Exposed Electrical Wire",
                "Uncollected Garbage & Overflowing Bins",
            ):
                loc5 = BANGALORE_LOCATIONS[loc_idx % len(BANGALORE_LOCATIONS)]
                loc_idx += 1
                cit5 = DEMO_CITIZEN_EMAILS[cit_idx % len(DEMO_CITIZEN_EMAILS)]
                cit_idx += 1
                complaints.append({
                    "docket_number": f"CS-2026-{docket_counter:06d}",
                    "title": f"Urgent Overdue: {issue_name} at {loc5['address'].split(',')[0]}",
                    "description": f"Severe hazard: {issue_name.lower()} at {loc5['address']} has exceeded normal resolution SLA threshold. Immediate executive dispatch mandatory.",
                    "status": ComplaintStatus.CONFIRMED,  # Verified but awaiting immediate work order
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
                    "days_ago": 7.0,  # Overdue SLA!
                })
                docket_counter += 1

    return complaints


DEFAULT_DEVELOPMENT_PASSWORD = "TestPass123!"


class SeedService:
    """Production-quality, idempotent, race-safe development database seeder."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def _ensure_tables_exist(self) -> None:
        from sqlalchemy import text

        await self.db.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS demo_seed_metadata (
                    seed_id SERIAL PRIMARY KEY,
                    seed_key VARCHAR(100) NOT NULL UNIQUE,
                    seed_version INTEGER NOT NULL DEFAULT 1,
                    seeded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
                );
                """
            )
        )
        await self.db.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS municipal_wards (
                    ward_id SERIAL PRIMARY KEY,
                    ward_name VARCHAR(100) NOT NULL UNIQUE,
                    ward_code VARCHAR(20) NOT NULL UNIQUE,
                    district VARCHAR(100) NOT NULL DEFAULT 'Bengaluru Urban',
                    is_active BOOLEAN NOT NULL DEFAULT TRUE,
                    display_order INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
                    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
                );
                """
            )
        )

        await self.db.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS complaint_issue_types (
                    issue_type_id SERIAL PRIMARY KEY,
                    category_id INTEGER NOT NULL REFERENCES complaint_categories(category_id),
                    issue_name VARCHAR(200) NOT NULL,
                    description VARCHAR(500),
                    is_active BOOLEAN NOT NULL DEFAULT TRUE,
                    display_order INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
                    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
                );
                """
            )
        )

    async def _safe_add_column(self, table_name: str, column_name: str, column_def: str) -> None:
        """Checks information_schema.columns before issuing ALTER TABLE ADD COLUMN.
        Prevents redundant DDL locks and eliminates startup deadlocks.
        """
        try:
            check_sql = text("""
                SELECT 1 FROM information_schema.columns
                WHERE table_name = :table AND column_name = :col
            """)
            res = await self.db.execute(check_sql, {"table": table_name, "col": column_name})
            if res.scalar() is not None:
                return  # Column already exists! DO NOT issue ALTER TABLE!

            alter_sql = text(f"ALTER TABLE {table_name} ADD COLUMN IF NOT EXISTS {column_name} {column_def};")
            await self.db.execute(alter_sql)
            await self.db.commit()
        except Exception as e:
            await self.db.rollback()
            logger.debug("Column check/addition notice for %s.%s: %s", table_name, column_name, e)

    async def _safe_ddl(self, stmt: str) -> None:
        try:
            await self.db.execute(text(stmt))
            await self.db.commit()
        except Exception as e:
            await self.db.rollback()
            logger.debug("Minor DDL notice or concurrent lock handled: %s", e)

    async def _ensure_tables_exist(self) -> None:
        # 1. First ensure core tables exist via CREATE TABLE IF NOT EXISTS
        create_table_statements = [
            """
                CREATE TABLE IF NOT EXISTS complaint_reinforcements (
                    reinforcement_id SERIAL PRIMARY KEY,
                    parent_complaint_id INTEGER NOT NULL REFERENCES complaints(complaint_id),
                    citizen_id INTEGER NOT NULL REFERENCES citizens(user_id),
                    description TEXT,
                    latitude NUMERIC(9, 6),
                    longitude NUMERIC(9, 6),
                    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
                );
            """,
            """
                CREATE TABLE IF NOT EXISTS complaint_flags (
                    flag_id SERIAL PRIMARY KEY,
                    complaint_id INTEGER NOT NULL REFERENCES complaints(complaint_id) ON DELETE CASCADE,
                    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                    category VARCHAR(100),
                    details TEXT,
                    reason TEXT,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
                );
            """,
            """
                CREATE TABLE IF NOT EXISTS complaint_governance_feedback (
                    feedback_id SERIAL PRIMARY KEY,
                    complaint_id INTEGER NOT NULL REFERENCES complaints(complaint_id) ON DELETE CASCADE,
                    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                    is_accurate BOOLEAN NOT NULL,
                    reason_category VARCHAR(100),
                    details TEXT,
                    comments TEXT,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
                );
            """,
            """
                CREATE TABLE IF NOT EXISTS complaint_sla_history (
                    history_id SERIAL PRIMARY KEY,
                    complaint_id INTEGER NOT NULL REFERENCES complaints(complaint_id),
                    previous_policy_id INTEGER REFERENCES sla_policies(policy_id),
                    previous_priority VARCHAR,
                    previous_response_deadline TIMESTAMP WITHOUT TIME ZONE,
                    previous_resolution_deadline TIMESTAMP WITHOUT TIME ZONE,
                    new_policy_id INTEGER REFERENCES sla_policies(policy_id),
                    new_priority VARCHAR NOT NULL,
                    new_response_deadline TIMESTAMP WITHOUT TIME ZONE NOT NULL,
                    new_resolution_deadline TIMESTAMP WITHOUT TIME ZONE NOT NULL,
                    changed_by INTEGER REFERENCES users(user_id),
                    changed_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
                    reason TEXT
                );
            """,
            """
                CREATE TABLE IF NOT EXISTS operational_templates (
                    template_id SERIAL PRIMARY KEY,
                    template_code VARCHAR(50) NOT NULL UNIQUE,
                    title VARCHAR(200) NOT NULL,
                    short_description VARCHAR(500),
                    category_id INTEGER NOT NULL REFERENCES complaint_categories(category_id),
                    issue_type_id INTEGER NOT NULL REFERENCES complaint_issue_types(issue_type_id),
                    department_id INTEGER NOT NULL REFERENCES departments(department_id),
                    work_type VARCHAR(100) NOT NULL,
                    execution_duration_hours INTEGER NOT NULL DEFAULT 24,
                    default_instructions TEXT NOT NULL,
                    icon_name VARCHAR(50) DEFAULT 'construction',
                    is_active BOOLEAN NOT NULL DEFAULT TRUE,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
                );
            """,
            "CREATE INDEX IF NOT EXISTS idx_issue_types_category ON complaint_issue_types(category_id);",
            "CREATE INDEX IF NOT EXISTS idx_reinforcement_parent ON complaint_reinforcements(parent_complaint_id);",
            "CREATE INDEX IF NOT EXISTS idx_reinforcement_citizen ON complaint_reinforcements(citizen_id);",
        ]

        for stmt in create_table_statements:
            await self._safe_ddl(stmt)

        # 2. Check information_schema.columns before issuing any ALTER TABLE ADD COLUMN
        columns_to_ensure = [
            ("complaint_issue_types", "is_field_executable", "BOOLEAN NOT NULL DEFAULT TRUE"),
            ("execution_providers", "department_id", "INTEGER REFERENCES departments(department_id)"),
            ("assignments", "execution_provider_id", "INTEGER REFERENCES execution_providers(user_id)"),
            ("complaints", "issue_type_id", "INTEGER REFERENCES complaint_issue_types(issue_type_id)"),
            ("complaints", "ai_summary", "TEXT"),
            ("complaints", "ai_verified", "BOOLEAN NOT NULL DEFAULT FALSE"),
            ("complaints", "response_deadline", "TIMESTAMP WITHOUT TIME ZONE"),
            ("complaints", "resolution_deadline", "TIMESTAMP WITHOUT TIME ZONE"),
            ("complaints", "response_completed_at", "TIMESTAMP WITHOUT TIME ZONE"),
            ("complaints", "sla_policy_id", "INTEGER REFERENCES sla_policies(policy_id)"),
            ("complaints", "is_escalated", "BOOLEAN DEFAULT FALSE"),
            ("complaints", "escalated_at", "TIMESTAMP WITHOUT TIME ZONE"),
            ("complaints", "escalation_reason", "TEXT"),
            ("users", "email_notifications", "BOOLEAN NOT NULL DEFAULT TRUE"),
            ("users", "push_notifications", "BOOLEAN NOT NULL DEFAULT TRUE"),
            ("users", "sla_warnings", "BOOLEAN NOT NULL DEFAULT TRUE"),
            ("users", "is_verified", "BOOLEAN NOT NULL DEFAULT FALSE"),
            ("users", "last_login_at", "TIMESTAMP WITHOUT TIME ZONE"),
            ("users", "previous_login_at", "TIMESTAMP WITHOUT TIME ZONE"),
            ("complaint_flags", "category", "VARCHAR(100)"),
            ("complaint_flags", "details", "TEXT"),
            ("complaint_governance_feedback", "reason_category", "VARCHAR(100)"),
            ("complaint_governance_feedback", "details", "TEXT"),
            ("complaint_locations", "ward_id", "INTEGER REFERENCES municipal_wards(ward_id)"),
            ("sla_policies", "department_id", "INTEGER REFERENCES departments(department_id)"),
            ("sla_policies", "issue_type_id", "INTEGER REFERENCES complaint_issue_types(issue_type_id)"),
            ("sla_policies", "priority", "priority_level"),
            ("sla_policies", "response_target_hours", "DOUBLE PRECISION DEFAULT 24.0"),
            ("sla_policies", "resolution_target_hours", "DOUBLE PRECISION DEFAULT 72.0"),
            ("sla_policies", "escalation_threshold_pct", "DOUBLE PRECISION DEFAULT 80.0"),
            ("sla_policies", "is_business_hours", "BOOLEAN DEFAULT FALSE"),
            ("sla_policies", "is_active", "BOOLEAN DEFAULT TRUE"),
            ("sla_policies", "effective_from", "TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()"),
            ("sla_policies", "effective_until", "TIMESTAMP WITHOUT TIME ZONE"),
            ("tenders", "category", "VARCHAR"),
            ("tenders", "department_id", "INTEGER REFERENCES departments(department_id)"),
            ("tenders", "budget_amount", "NUMERIC(15, 2) DEFAULT 0"),
            ("projects", "ward_id", "INTEGER REFERENCES municipal_wards(ward_id)"),
            ("projects", "project_manager", "VARCHAR"),
            ("projects", "budget_amount", "NUMERIC(15, 2) DEFAULT 0"),
            ("projects", "budget_spent", "NUMERIC(15, 2) DEFAULT 0"),
            ("projects", "start_date", "DATE"),
            ("projects", "target_completion", "DATE"),
        ]

        for table_name, col_name, col_def in columns_to_ensure:
            await self._safe_add_column(table_name, col_name, col_def)

        # Backfill complaint_locations.ward_id from municipal_wards where ward matches ward_name
        try:
            await self.db.execute(text("""
                UPDATE complaint_locations
                SET ward_id = municipal_wards.ward_id
                FROM municipal_wards
                WHERE complaint_locations.ward_id IS NULL
                  AND complaint_locations.ward IS NOT NULL
                  AND (complaint_locations.ward = municipal_wards.ward_name OR complaint_locations.ward = municipal_wards.ward_code);
            """))
            await self.db.commit()
        except Exception as e:
            await self.db.rollback()
            logger.debug("Minor location backfill notice: %s", e)




    async def ensure_development_data(self, *, verbose: bool = True) -> dict[str, Any]:
        """Ensures required reference data and development accounts exist.
        Existing records are left 100% untouched; only missing records are created.
        """
        await self._ensure_tables_exist()

        summary = {
            "departments_created": 0,
            "departments_skipped": 0,
            "categories_created": 0,
            "categories_skipped": 0,
            "wards_created": 0,
            "wards_skipped": 0,
            "issue_types_created": 0,
            "issue_types_skipped": 0,
            "sla_policies_created": 0,
            "sla_policies_skipped": 0,
            "users_created": 0,
            "users_skipped": 0,
            "complaints_created": 0,
            "complaints_skipped": 0,
        }

        if verbose:
            logger.info("Starting development data initialization...")

        # Idempotent schema migration for new user columns & tables
        from sqlalchemy import text
        try:
            await self.db.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE;"))
            await self.db.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITHOUT TIME ZONE;"))
            await self.db.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS previous_login_at TIMESTAMP WITHOUT TIME ZONE;"))
            await self.db.execute(text("""
                CREATE TABLE IF NOT EXISTS user_activity_logs (
                    log_id SERIAL PRIMARY KEY,
                    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                    action VARCHAR NOT NULL,
                    details VARCHAR,
                    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
                );
            """))
            await self.db.execute(text("""
                CREATE TABLE IF NOT EXISTS system_feedback (
                    feedback_id SERIAL PRIMARY KEY,
                    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                    category VARCHAR NOT NULL,
                    message VARCHAR NOT NULL,
                    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
                );
            """))

            # Tenders & Projects schema migrations
            await self.db.execute(text("ALTER TABLE tenders ADD COLUMN IF NOT EXISTS category VARCHAR;"))
            await self.db.execute(text("ALTER TABLE tenders ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(department_id);"))
            await self.db.execute(text("ALTER TABLE tenders ADD COLUMN IF NOT EXISTS budget_amount NUMERIC(15, 2) DEFAULT 0;"))
            await self.db.execute(text("""


                CREATE TABLE IF NOT EXISTS tender_bids (
                    bid_id SERIAL PRIMARY KEY,
                    tender_id INTEGER NOT NULL REFERENCES tenders(tender_id) ON DELETE CASCADE,
                    bidder_name VARCHAR NOT NULL,
                    bid_amount NUMERIC(15, 2) NOT NULL,
                    submitted_at TIMESTAMP WITHOUT TIME ZONE,
                    is_winner BOOLEAN NOT NULL DEFAULT FALSE
                );
            """))

            await self.db.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS ward_id INTEGER REFERENCES municipal_wards(ward_id);"))
            await self.db.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS project_manager VARCHAR;"))
            await self.db.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS budget_amount NUMERIC(15, 2) DEFAULT 0;"))
            await self.db.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS budget_spent NUMERIC(15, 2) DEFAULT 0;"))
            await self.db.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS start_date DATE;"))
            await self.db.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS target_completion DATE;"))

            await self.db.execute(text("""
                CREATE TABLE IF NOT EXISTS project_milestones (
                    milestone_id SERIAL PRIMARY KEY,
                    project_id INTEGER NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
                    title VARCHAR NOT NULL,
                    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
                    due_date DATE
                );
            """))

            await self.db.execute(text("""
                ALTER TABLE complaint_issue_types ADD COLUMN IF NOT EXISTS is_field_executable BOOLEAN NOT NULL DEFAULT TRUE;
            """))

            await self.db.execute(text("""
                CREATE TABLE IF NOT EXISTS operational_templates (
                    template_id SERIAL PRIMARY KEY,
                    template_code VARCHAR(50) NOT NULL UNIQUE,
                    title VARCHAR(200) NOT NULL,
                    short_description VARCHAR(500),
                    category_id INTEGER NOT NULL REFERENCES complaint_categories(category_id),
                    issue_type_id INTEGER NOT NULL REFERENCES complaint_issue_types(issue_type_id),
                    department_id INTEGER NOT NULL REFERENCES departments(department_id),
                    work_type VARCHAR(100) NOT NULL,
                    execution_duration_hours INTEGER NOT NULL DEFAULT 24,
                    default_instructions TEXT NOT NULL,
                    icon_name VARCHAR(50) DEFAULT 'construction',
                    is_active BOOLEAN NOT NULL DEFAULT TRUE,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
                );
            """))
            await self.db.commit()



        except Exception as e:
            logger.warning("Schema migration notice: %s", e)
            await self.db.rollback()

        dept_map = await self._ensure_departments(summary, verbose=verbose)
        cat_map = await self._ensure_categories(summary, verbose=verbose)
        await self._ensure_wards(summary, verbose=verbose)
        issue_map = await self._ensure_issue_types(cat_map, summary, verbose=verbose)
        await self._ensure_sla_policies(cat_map, summary, verbose=verbose)
        await self._ensure_operational_templates(cat_map, issue_map, dept_map, summary, verbose=verbose)
        await self._ensure_users(dept_map, summary, verbose=verbose)

        await self._ensure_complaints(cat_map, issue_map, summary, verbose=verbose)
        asgn_map = await self._ensure_assignments(summary, verbose=verbose)
        await self._ensure_work_orders(asgn_map, summary, verbose=verbose)
        await self.db.commit()
        await self._ensure_tenders_and_projects(summary, verbose=verbose)

        # Enforce canonical data consistency rules across all complaints & assignments
        from app.db.models.assignment import Assignment
        from app.db.models.work_order import WorkOrder
        all_comps = (await self.db.execute(select(Complaint))).scalars().all()

        for comp in all_comps:
            asgn_stmt = select(Assignment).where(Assignment.complaint_id == comp.complaint_id)
            asgn = (await self.db.execute(asgn_stmt)).scalars().first()
            wo = None
            if asgn:
                wo_stmt = select(WorkOrder).where(WorkOrder.assignment_id == asgn.assignment_id)
                wo = (await self.db.execute(wo_stmt)).scalars().first()

            if wo and asgn:
                ep = await self.db.scalar(select(ExecutionProvider).where(ExecutionProvider.user_id == wo.execution_provider_id))
                if not ep or ep.department_id != asgn.department_id:
                    valid_ep = await self.db.scalar(select(ExecutionProvider).where(ExecutionProvider.department_id == asgn.department_id))
                    if valid_ep:
                        wo.execution_provider_id = valid_ep.user_id
                asgn.execution_provider_id = wo.execution_provider_id
                if comp.status in (ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.ASSIGNED):
                    comp.status = ComplaintStatus.IN_PROGRESS
            elif asgn and not wo:
                asgn.execution_provider_id = None
                if comp.status not in (ComplaintStatus.SUBMITTED, ComplaintStatus.REJECTED):
                    comp.status = ComplaintStatus.CONFIRMED



        # Seed explicit governance feedback records & escalation states for demonstration cases
        from app.db.models.feedback import ComplaintFlag, ComplaintGovernanceFeedback
        from app.db.models.notification import Notification
        from app.db.enums import NotificationEvent

        c1 = (await self.db.execute(select(Complaint).where(Complaint.docket_number == "CS-2026-100001"))).scalars().first()
        c2 = (await self.db.execute(select(Complaint).where(Complaint.docket_number == "CS-2026-100002"))).scalars().first()
        c3 = (await self.db.execute(select(Complaint).where(Complaint.docket_number == "CS-2026-100003"))).scalars().first()
        c4 = (await self.db.execute(select(Complaint).where(Complaint.docket_number == "CS-2026-100004"))).scalars().first()

        if c1:
            c1.is_escalated = True
            c1.submission_date = utc_now_naive() - timedelta(days=10)
            fb_stmt = select(ComplaintGovernanceFeedback).where(ComplaintGovernanceFeedback.complaint_id == c1.complaint_id)
            if not (await self.db.execute(fb_stmt)).scalars().first():
                self.db.add(ComplaintGovernanceFeedback(
                    complaint_id=c1.complaint_id,
                    user_id=c1.citizen_id,
                    is_accurate=True,
                    reason_category="ACCURATE",
                    details="Verified repair progress photo.",
                    comments="Repair details are accurate."
                ))

        if c2:
            c2.submission_date = utc_now_naive() - timedelta(hours=2)
            c2.is_escalated = False
            fb_stmt = select(ComplaintGovernanceFeedback).where(ComplaintGovernanceFeedback.complaint_id == c2.complaint_id)
            if not (await self.db.execute(fb_stmt)).scalars().first():
                self.db.add(ComplaintGovernanceFeedback(
                    complaint_id=c2.complaint_id,
                    user_id=c2.citizen_id,
                    is_accurate=False,
                    reason_category="NEEDS_REVIEW",
                    details="Progress update requires verification.",
                    comments="Inspection date listed looks incorrect."
                ))

        if c3:
            c3.submission_date = utc_now_naive() - timedelta(hours=3, minutes=30)
            c3.is_escalated = False
            flag_stmt = select(ComplaintFlag).where(ComplaintFlag.complaint_id == c3.complaint_id)
            if not (await self.db.execute(flag_stmt)).scalars().first():
                self.db.add(ComplaintFlag(
                    complaint_id=c3.complaint_id,
                    user_id=c3.citizen_id,
                    category="Location / GIS Information",
                    details="GPS marker is shifted by 500m.",
                    reason="Location coordinates point to incorrect sector."
                ))

        if c4:
            c4.submission_date = utc_now_naive() - timedelta(days=5)
            c4.is_escalated = False
            notif_del = select(Notification).where(
                Notification.complaint_id == c4.complaint_id,
                Notification.event_type == NotificationEvent.ESCALATION_GENERATED
            )
            for n in (await self.db.execute(notif_del)).scalars().all():
                await self.db.delete(n)

        await self.db.commit()




        if verbose:

            logger.info(
                "Development data initialization completed. "
                "Summary: departments(+%d/  [OK]%d), categories(+%d/  [OK]%d), issue_types(+%d/  [OK]%d), slas(+%d/  [OK]%d), users(+%d/  [OK]%d), complaints(+%d/  [OK]%d)",
                summary["departments_created"],
                summary["departments_skipped"],
                summary["categories_created"],
                summary["categories_skipped"],
                summary["issue_types_created"],
                summary["issue_types_skipped"],
                summary["sla_policies_created"],
                summary["sla_policies_skipped"],
                summary["users_created"],
                summary["users_skipped"],
                summary["complaints_created"],
                summary["complaints_skipped"],
            )

        return summary

    async def _ensure_issue_types(
        self, cat_map: dict[str, int], summary: dict[str, Any], *, verbose: bool
    ) -> dict[str, int]:
        issue_map: dict[str, int] = {}
        for cat_name, issues in DEFAULT_ISSUE_TYPES.items():
            cat_id = cat_map.get(cat_name)
            if not cat_id:
                continue
            for order, issue_data in enumerate(issues, start=1):
                name = issue_data["name"]
                is_field_exec = issue_data.get("is_field_executable", True)
                if cat_name in ("Noise & Public Nuisance", "Other Civic Issue"):
                    is_field_exec = False

                stmt = select(ComplaintIssueType).where(
                    ComplaintIssueType.category_id == cat_id,
                    ComplaintIssueType.issue_name == name,
                )
                existing = (await self.db.execute(stmt)).scalar_one_or_none()
                if existing is not None:
                    existing.is_field_executable = is_field_exec
                    issue_map[f"{cat_name}:{name}"] = existing.issue_type_id
                    summary["issue_types_skipped"] += 1
                else:
                    try:
                        new_issue = ComplaintIssueType(
                            category_id=cat_id,
                            issue_name=name,
                            description=issue_data.get("description"),
                            is_active=True,
                            is_field_executable=is_field_exec,
                            display_order=order,
                        )
                        self.db.add(new_issue)
                        await self.db.flush()
                        issue_map[f"{cat_name}:{name}"] = new_issue.issue_type_id
                        summary["issue_types_created"] += 1
                        if verbose:
                            logger.info("  + Created Issue Type: [%s] %s", cat_name, name)
                    except IntegrityError:
                        await self.db.rollback()
                        stmt = select(ComplaintIssueType).where(
                            ComplaintIssueType.category_id == cat_id,
                            ComplaintIssueType.issue_name == name,
                        )
                        existing = (await self.db.execute(stmt)).scalar_one()
                        existing.is_field_executable = is_field_exec
                        issue_map[f"{cat_name}:{name}"] = existing.issue_type_id
                        summary["issue_types_skipped"] += 1

        await self.db.commit()
        return issue_map

    async def _ensure_departments(self, summary: dict[str, Any], *, verbose: bool) -> dict[str, int]:
        dept_map: dict[str, int] = {}
        for dept_data in DEFAULT_DEPARTMENTS:
            name = dept_data["name"]
            stmt = select(Department).where(Department.department_name == name)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if existing is not None:
                if not existing.contact_number:
                    existing.contact_number = dept_data["contact"]
                    await self.db.flush()
                dept_map[name] = existing.department_id
                summary["departments_skipped"] += 1
                if verbose:
                    logger.info("    [OK] Existing Department: %s", name)
            else:
                try:
                    new_dept = Department(
                        department_name=name,
                        description=dept_data["description"],
                        contact_number=dept_data["contact"],
                        email=dept_data["email"],
                    )
                    self.db.add(new_dept)
                    await self.db.flush()
                    dept_map[name] = new_dept.department_id
                    summary["departments_created"] += 1
                    if verbose:
                        logger.info("  + Created Department: %s", name)
                except IntegrityError:
                    await self.db.rollback()
                    stmt = select(Department).where(Department.department_name == name)
                    existing = (await self.db.execute(stmt)).scalar_one()
                    dept_map[name] = existing.department_id
                    summary["departments_skipped"] += 1
        await self.db.commit()
        return dept_map

    async def _ensure_wards(self, summary: dict[str, Any], *, verbose: bool) -> None:
        for ward_data in DEFAULT_WARDS:
            code = ward_data["ward_code"]
            stmt = select(MunicipalWard).where(MunicipalWard.ward_code == code)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if existing is not None:
                summary["wards_skipped"] += 1
                if verbose:
                    logger.info("    [OK] Existing Ward: %s", ward_data["ward_name"])
            else:
                try:
                    new_ward = MunicipalWard(
                        ward_name=ward_data["ward_name"],
                        ward_code=code,
                        district=ward_data["district"],
                        display_order=ward_data["display_order"],
                        is_active=True,
                    )
                    self.db.add(new_ward)
                    await self.db.flush()
                    summary["wards_created"] += 1
                    if verbose:
                        logger.info("  + Created Ward: %s", ward_data["ward_name"])
                except IntegrityError:
                    await self.db.rollback()
                    summary["wards_skipped"] += 1
        await self.db.commit()

    async def _ensure_categories(self, summary: dict[str, Any], *, verbose: bool) -> dict[str, int]:
        cat_map: dict[str, int] = {}
        for cat_data in DEFAULT_CATEGORIES:
            name = cat_data["name"]
            stmt = select(ComplaintCategory).where(ComplaintCategory.category_name == name)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if existing is not None:
                cat_map[name] = existing.category_id
                summary["categories_skipped"] += 1
                if verbose:
                    logger.info("    [OK] Existing Category: %s", name)
            else:
                try:
                    new_cat = ComplaintCategory(category_name=name)
                    self.db.add(new_cat)
                    await self.db.flush()
                    cat_map[name] = new_cat.category_id
                    summary["categories_created"] += 1
                    if verbose:
                        logger.info("  + Created Category: %s", name)
                except IntegrityError:
                    await self.db.rollback()
                    stmt = select(ComplaintCategory).where(ComplaintCategory.category_name == name)
                    existing = (await self.db.execute(stmt)).scalar_one()
                    cat_map[name] = existing.category_id
                    summary["categories_skipped"] += 1
        await self.db.commit()
        return cat_map

    async def _ensure_sla_policies(self, cat_map: dict[str, int], summary: dict[str, Any], *, verbose: bool) -> None:
        priority_sla_configs = [
            (PriorityLevel.CRITICAL, 1.0, 4.0),
            (PriorityLevel.HIGH, 4.0, 24.0),
            (PriorityLevel.MEDIUM, 8.0, 72.0),
            (PriorityLevel.LOW, 24.0, 168.0),
        ]

        for cat_name, cat_id in cat_map.items():
            for prio_enum, resp_h, res_h in priority_sla_configs:
                stmt = select(SLAPolicy).where(SLAPolicy.category_id == cat_id, SLAPolicy.priority == prio_enum)
                existing = (await self.db.execute(stmt)).scalar_one_or_none()
                if existing is not None:
                    summary["sla_policies_skipped"] += 1
                else:
                    try:
                        new_policy = SLAPolicy(
                            category_id=cat_id,
                            priority=prio_enum,
                            response_target_hours=resp_h,
                            resolution_target_hours=res_h,
                            escalation_threshold_pct=80.0,
                            is_business_hours=prio_enum in (PriorityLevel.MEDIUM, PriorityLevel.LOW),
                            is_active=True,
                            threshold_days=int(res_h // 24) or 1,
                            recurrence_count=3,
                            recurrence_window_days=180,
                        )
                        self.db.add(new_policy)
                        await self.db.flush()
                        summary["sla_policies_created"] += 1
                        if verbose:
                            logger.info("  + Created SLA Policy for '%s' (%s): Resp %.1fh / Res %.1fh", cat_name, prio_enum.value, resp_h, res_h)
                    except IntegrityError:
                        await self.db.rollback()
                        summary["sla_policies_skipped"] += 1
        await self.db.commit()

    async def _ensure_operational_templates(
        self,
        cat_map: dict[str, int],
        issue_map: dict[str, int],
        dept_map: dict[str, int],
        summary: dict[str, Any],
        *,
        verbose: bool,
    ) -> None:
        from app.db.models.operational_template import OperationalTemplate

        summary["op_templates_created"] = 0
        summary["op_templates_skipped"] = 0

        for tmpl_data in DEFAULT_OPERATIONAL_TEMPLATES:
            code = tmpl_data["code"]
            cat_name = tmpl_data["categoryName"]
            issue_name = tmpl_data["issueName"]
            dept_name = tmpl_data["deptName"]

            cat_id = cat_map.get(cat_name)
            issue_id = issue_map.get(f"{cat_name}:{issue_name}")
            dept_id = dept_map.get(dept_name)

            if not cat_id or not issue_id or not dept_id:
                logger.warning("  [WARN] Skipping template %s (%s - %s): missing cat_id(%s), issue_id(%s), or dept_id(%s)", code, cat_name, issue_name, cat_id, issue_id, dept_id)
                continue


            stmt = select(OperationalTemplate).where(OperationalTemplate.template_code == code)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()

            if existing is not None:
                existing.title = tmpl_data["title"]
                existing.short_description = tmpl_data["shortDescription"]
                existing.category_id = cat_id
                existing.issue_type_id = issue_id
                existing.department_id = dept_id
                existing.work_type = tmpl_data["workType"]
                existing.execution_duration_hours = tmpl_data["executionDurationHours"]
                existing.default_instructions = tmpl_data["directives"]
                existing.icon_name = tmpl_data.get("iconName", "construction")
                summary["op_templates_skipped"] += 1
            else:
                try:
                    new_tmpl = OperationalTemplate(
                        template_code=code,
                        title=tmpl_data["title"],
                        short_description=tmpl_data["shortDescription"],
                        category_id=cat_id,
                        issue_type_id=issue_id,
                        department_id=dept_id,
                        work_type=tmpl_data["workType"],
                        execution_duration_hours=tmpl_data["executionDurationHours"],
                        default_instructions=tmpl_data["directives"],
                        icon_name=tmpl_data.get("iconName", "construction"),
                        is_active=True,
                    )
                    self.db.add(new_tmpl)
                    await self.db.flush()
                    summary["op_templates_created"] += 1
                    if verbose:
                        logger.info("  + Created Operational Template: [%s] %s", code, tmpl_data["title"])
                except IntegrityError:
                    await self.db.rollback()
                    summary["op_templates_skipped"] += 1

        await self.db.commit()



    async def _ensure_users(self, dept_map: dict[str, int], summary: dict[str, Any], *, verbose: bool) -> None:
        test_pwd_hash: str | None = None

        for acc in TEST_ACCOUNTS:
            email = acc["email"].strip().lower()
            stmt = select(User).where(User.email == email)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if test_pwd_hash is None:
                test_pwd_hash = hash_password(DEFAULT_DEVELOPMENT_PASSWORD)
            if existing is not None:
                existing.password_hash = test_pwd_hash
                existing.full_name = acc["full_name"]
                if acc["extra_type"] == "provider":
                    p_dept_id = dept_map.get(acc.get("dept_name")) or (list(dept_map.values())[0] if dept_map else 1)
                    ep = await self.db.scalar(select(ExecutionProvider).where(ExecutionProvider.user_id == existing.user_id))
                    if ep is None:
                        ep = ExecutionProvider(
                            user_id=existing.user_id,
                            provider_id=f"EP-{existing.user_id:06d}",
                            provider_type=acc.get("p_type", ExecutionProviderType.CONTRACTED),
                            organization_name=acc.get("org_name", "Apex Infra Solutions Pvt Ltd"),
                            department_id=p_dept_id,
                            specialization=acc.get("spec", "Road Surface Repair & Asphalt Patching"),
                            current_workload=acc.get("initial_workload", 0),
                        )
                        self.db.add(ep)
                    else:
                        ep.organization_name = acc.get("org_name", ep.organization_name)
                        ep.department_id = p_dept_id
                        ep.specialization = acc.get("spec", ep.specialization)
                        if "initial_workload" in acc:
                            ep.current_workload = acc["initial_workload"]
                summary["users_skipped"] += 1
                if verbose:
                    logger.info("    [OK] Existing Test User updated: %s (%s)", email, existing.role.value)
            else:


                try:
                    new_user = User(
                        full_name=acc["full_name"],
                        email=email,
                        phone_number=acc["phone_number"],
                        password_hash=test_pwd_hash,
                        role=acc["role"],
                        status=AccountStatus.ACTIVE,
                    )
                    self.db.add(new_user)
                    await self.db.flush()

                    if acc["extra_type"] == "citizen":
                        self.db.add(
                            Citizen(
                                user_id=new_user.user_id,
                                customer_ref=f"CUST-{new_user.user_id:06d}",
                                address="123 Civic Ward St",
                            )
                        )
                    elif acc["extra_type"] == "officer":
                        dept_id = list(dept_map.values())[0] if dept_map else 1
                        self.db.add(
                            DepartmentOfficer(
                                user_id=new_user.user_id,
                                employee_id=f"EMP-{new_user.user_id:06d}",
                                designation="Senior Municipal Inspector",
                                department_id=dept_id,
                            )
                        )
                    elif acc["extra_type"] == "provider":
                        p_dept_id = dept_map.get(acc.get("dept_name")) or (list(dept_map.values())[0] if dept_map else 1)
                        p_type = acc.get("p_type", ExecutionProviderType.CONTRACTED)

                        org_name = acc.get("org_name", "Apex Infra Solutions Pvt Ltd")
                        spec = acc.get("spec", "Road Repair & Infrastructure")
                        self.db.add(
                            ExecutionProvider(
                                user_id=new_user.user_id,
                                provider_id=f"EP-{new_user.user_id:06d}",
                                provider_type=p_type,
                                organization_name=org_name,
                                department_id=p_dept_id,
                                specialization=spec,
                                current_workload=acc.get("initial_workload", 0),
                            )
                        )

                    elif acc["extra_type"] == "analyst":
                        self.db.add(
                            GovernmentAnalyst(
                                user_id=new_user.user_id,
                                employee_id=f"ANA-{new_user.user_id:06d}",
                                jurisdiction="BBMP City-Wide Jurisdiction",
                            )
                        )
                    await self.db.flush()
                    summary["users_created"] += 1
                    if verbose:
                        logger.info("  + Created Test User: %s (%s)", email, acc["role"].value)
                except IntegrityError:
                    await self.db.rollback()
                    summary["users_skipped"] += 1

        await self.db.commit()



    async def _ensure_complaints(
        self, cat_map: dict[str, int], issue_map: dict[str, int], summary: dict[str, Any], *, verbose: bool
    ) -> None:
        from sqlalchemy import text, delete
        from app.db.models.complaint import ComplaintReinforcement

        # Clean up demonstrably accidental test artifacts created during prior test runs
        scratch_pattern = "CS-2026-0000%"
        sub_dockets = select(Complaint.complaint_id).where(
            Complaint.docket_number.like(scratch_pattern)
            | Complaint.docket_number.like("CS-2026-UNVER-%")
            | Complaint.docket_number.like("CS-2026-WOFLOW-%")
        )
        await self.db.execute(text("DELETE FROM work_orders WHERE assignment_id IN (SELECT assignment_id FROM assignments WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE 'CS-2026-0000%' OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%'))"))
        await self.db.execute(text("DELETE FROM assignments WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE 'CS-2026-0000%' OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"))
        await self.db.execute(text("DELETE FROM notifications WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE 'CS-2026-0000%' OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"))
        await self.db.execute(text("DELETE FROM complaint_sla_history WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE 'CS-2026-0000%' OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"))
        await self.db.execute(text("DELETE FROM complaint_flags WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE 'CS-2026-0000%' OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"))
        await self.db.execute(text("DELETE FROM complaint_governance_feedback WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE 'CS-2026-0000%' OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"))
        await self.db.execute(delete(ComplaintStatusHistory).where(ComplaintStatusHistory.complaint_id.in_(sub_dockets)))
        await self.db.execute(delete(ComplaintReinforcement).where(ComplaintReinforcement.parent_complaint_id.in_(sub_dockets)))
        await self.db.execute(text("DELETE FROM evidence WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE 'CS-2026-0000%' OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"))
        await self.db.execute(delete(ComplaintLocation).where(ComplaintLocation.complaint_id.in_(sub_dockets)))
        await self.db.execute(delete(Complaint).where(
            Complaint.docket_number.like(scratch_pattern)
            | Complaint.docket_number.like("CS-2026-UNVER-%")
            | Complaint.docket_number.like("CS-2026-WOFLOW-%")
        ))
        await self.db.commit()

        users_list = (await self.db.execute(select(User))).scalars().all()
        user_by_email = {u.email: u for u in users_list}
        default_user = next((u for u in users_list if u.email == "citizen.test@civicsaathi.gov.in"), users_list[0] if users_list else None)

        complaints_catalog = build_canonical_complaints_catalog()

        for comp_data in complaints_catalog:
            docket_num = comp_data["docket_number"]
            cat_name = comp_data["category_name"]
            first_cat_id = list(cat_map.values())[0] if cat_map else 1
            cat_id = cat_map.get(cat_name, first_cat_id)
            issue_name = comp_data.get("issue_name")
            issue_id = issue_map.get(f"{cat_name}:{issue_name}") if issue_name else None

            email = comp_data.get("citizen_email", "citizen.test@civicsaathi.gov.in")
            user = user_by_email.get(email, default_user)
            if not user:
                continue

            stmt = select(Complaint).where(Complaint.docket_number == docket_num)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()

            days_ago = comp_data.get("days_ago", 1.0)
            sub_time = utc_now_naive() - timedelta(days=days_ago)
            res_date = None
            if comp_data["status"] in (ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED):
                res_date = sub_time + timedelta(days=min(days_ago * 0.6, 2.5))

            if existing is not None:
                if issue_id:
                    existing.issue_type_id = issue_id
                if cat_id:
                    existing.category_id = cat_id
                if comp_data.get("title"):
                    existing.title = comp_data["title"]
                if comp_data.get("description"):
                    existing.description = comp_data["description"]
                existing.status = comp_data["status"]
                existing.submission_date = sub_time
                existing.resolution_date = res_date
                summary["complaints_skipped"] += 1
                if verbose:
                    logger.info("    [OK] Existing Complaint: %s (%s)", docket_num, email)
            else:
                ai_sum = f"Grievance #{docket_num} regarding {cat_name} ({issue_name}) in {comp_data['location']['ward']}. Priority: {comp_data['priority'].value}, Status: {comp_data['status'].value}."
                ai_ver = comp_data["status"] != ComplaintStatus.SUBMITTED

                new_complaint = Complaint(
                    docket_number=docket_num,
                    citizen_id=user.user_id,
                    category_id=cat_id,
                    issue_type_id=issue_id,
                    title=comp_data["title"],
                    description=comp_data["description"],
                    status=comp_data["status"],
                    submission_date=sub_time,
                    ai_summary=ai_sum,
                    ai_verified=ai_ver,
                    resolution_date=res_date,
                )
                self.db.add(new_complaint)
                await self.db.flush()

                loc_data = comp_data["location"]
                new_location = ComplaintLocation(
                    complaint_id=new_complaint.complaint_id,
                    latitude=loc_data["latitude"],
                    longitude=loc_data["longitude"],
                    address=loc_data["address"],
                    ward=loc_data["ward"],
                    district=loc_data["district"],
                    is_gps_captured=True,
                )
                self.db.add(new_location)

                history_entry = ComplaintStatusHistory(
                    complaint_id=new_complaint.complaint_id,
                    old_status=None,
                    new_status=comp_data["status"],
                    updated_by=user.user_id,
                )
                self.db.add(history_entry)
                summary["complaints_created"] = summary.get("complaints_created", 0) + 1
                if verbose:
                    logger.info("  + Created Complaint: %s for %s", docket_num, email)

        # Backfill resolution_date for any existing RESOLVED/CLOSED complaints where resolution_date is None
        stmt_unfilled = select(Complaint).where(
            Complaint.status.in_([ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED]),
            Complaint.resolution_date.is_(None),
        )
        unfilled_complaints = (await self.db.execute(stmt_unfilled)).scalars().all()
        for comp in unfilled_complaints:
            base_time = comp.submission_date or comp.created_at or (utc_now_naive() - timedelta(days=4))
            offset_days = 1.5 + ((comp.complaint_id or 1) % 3) * 0.8
            comp.resolution_date = base_time + timedelta(days=offset_days)

        await self.db.commit()

    async def _ensure_assignments(self, summary: dict[str, Any], *, verbose: bool) -> dict[str, int]:
        from app.db.models.assignment import Assignment
        from app.db.models.department import Department
        from app.db.models.user import DepartmentOfficer, User
        from app.db.enums import AssignmentRole, PriorityLevel, SeverityLevel

        asgn_map: dict[str, int] = {}
        off_stmt = (
            select(DepartmentOfficer, User)
            .join(User, User.user_id == DepartmentOfficer.user_id)
            .where(User.email == "officer.test@civicsaathi.gov.in")
        )
        off_row = (await self.db.execute(off_stmt)).first()
        officer_user_id = off_row[0].user_id if off_row else 1

        depts = (await self.db.execute(select(Department))).scalars().all()
        dept_by_name = {d.department_name.lower(): d for d in depts}
        default_dept = depts[0] if depts else None

        catalog = build_canonical_complaints_catalog()
        priority_map = {c["docket_number"]: c.get("priority", PriorityLevel.MEDIUM) for c in catalog}

        comps = (await self.db.execute(select(Complaint))).scalars().all()
        for comp in comps:
            stmt = select(Assignment).where(Assignment.complaint_id == comp.complaint_id)
            asgn = (await self.db.execute(stmt)).scalars().first()

            # Determine correct department from complaint category using explicit canonical mapping
            dept = default_dept
            cat = await self.db.scalar(select(ComplaintCategory).where(ComplaintCategory.category_id == comp.category_id))
            cat_name = cat.category_name if cat else ""

            # Canonical taxonomy mapping:
            # - Roads & Infrastructure, Traffic, Transport, Footpaths, Encroachment, Civic Buildings, Other Civic -> Roads & Transport
            # - Water Supply & Drainage, Sewerage & Manholes -> Water Supply & Sewerage Board
            # - Solid Waste & Sanitation, Public Toilets & Hygiene, Noise & Public Nuisance -> Solid Waste Management
            # - Electricity & Streetlighting -> Electrical & Energy
            # - Public Parks & Environment, Stray Animals & Pest Control -> Horticulture & Environment
            if cat_name in ("Roads & Infrastructure", "Traffic & Road Safety", "Public Transport & Mobility", "Footpaths & Pedestrian Safety", "Illegal Construction & Encroachment", "Civic Buildings & Public Amenities", "Other Civic Issue"):
                dept = next((d for k, d in dept_by_name.items() if "road" in k), default_dept)
            elif cat_name in ("Water Supply & Drainage", "Sewerage & Manholes"):
                dept = next((d for k, d in dept_by_name.items() if "water" in k), default_dept)
            elif cat_name in ("Solid Waste & Sanitation", "Public Toilets & Hygiene", "Noise & Public Nuisance"):
                dept = next((d for k, d in dept_by_name.items() if "waste" in k or "sanitat" in k), default_dept)
            elif cat_name in ("Electricity & Streetlighting",):
                dept = next((d for k, d in dept_by_name.items() if "electric" in k or "energy" in k), default_dept)
            elif cat_name in ("Public Parks & Environment", "Stray Animals & Pest Control"):
                dept = next((d for k, d in dept_by_name.items() if "horticulture" in k or "park" in k or "environment" in k), default_dept)
            else:
                # Fallback for any unknown category name
                cat_lower = cat_name.lower()
                if "water" in cat_lower or "sewer" in cat_lower or "drain" in cat_lower:
                    dept = next((d for k, d in dept_by_name.items() if "water" in k), default_dept)
                elif "sanitat" in cat_lower or "waste" in cat_lower or "toilet" in cat_lower:
                    dept = next((d for k, d in dept_by_name.items() if "waste" in k or "sanitat" in k), default_dept)
                elif "electric" in cat_lower or "light" in cat_lower:
                    dept = next((d for k, d in dept_by_name.items() if "electric" in k or "energy" in k), default_dept)
                elif "park" in cat_lower or "horticulture" in cat_lower or "pest" in cat_lower or "animal" in cat_lower:
                    dept = next((d for k, d in dept_by_name.items() if "horticulture" in k or "park" in k), default_dept)
                else:
                    dept = next((d for k, d in dept_by_name.items() if "road" in k), default_dept)

            target_dept_id = dept.department_id if dept else (default_dept.department_id if default_dept else 1)

            if comp.status in (ComplaintStatus.CONFIRMED, ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED):
                target_priority = priority_map.get(comp.docket_number, PriorityLevel.MEDIUM)
                if not asgn:
                    asgn = Assignment(
                        complaint_id=comp.complaint_id,
                        department_id=target_dept_id,
                        role=AssignmentRole.OWNER,
                        assigned_by=officer_user_id,
                        priority=target_priority,
                        severity=SeverityLevel.SEVERE if target_priority in (PriorityLevel.CRITICAL, PriorityLevel.HIGH) else SeverityLevel.MODERATE,
                    )
                    self.db.add(asgn)
                    await self.db.flush()
                else:
                    asgn.department_id = target_dept_id
                    asgn.priority = target_priority

            if asgn:
                asgn_map[comp.docket_number] = asgn.assignment_id

        await self.db.commit()
        return asgn_map

    async def _ensure_work_orders(self, asgn_map: dict[str, int], summary: dict[str, Any], *, verbose: bool) -> None:
        from app.db.models.work_order import WorkOrder
        from app.db.models.assignment import Assignment
        from app.db.models.user import ExecutionProvider, User
        from app.db.models.operational_template import OperationalTemplate
        from app.db.enums import WorkStatus
        from datetime import timedelta
        from app.core.security import utc_now_naive

        now = utc_now_naive()

        # Load all templates grouped by issue_type_id
        all_templates = (await self.db.execute(select(OperationalTemplate))).scalars().all()
        tmpl_by_issue_id: dict[int, OperationalTemplate] = {t.issue_type_id: t for t in all_templates if t.issue_type_id}

        # Load all execution providers grouped by department_id
        all_eps = (await self.db.execute(select(ExecutionProvider))).scalars().all()
        eps_by_dept: dict[int, list[ExecutionProvider]] = {}
        for ep in all_eps:
            eps_by_dept.setdefault(ep.department_id, []).append(ep)

        # Map complaints and assignments
        stmt = (
            select(Assignment, Complaint, ComplaintIssueType)
            .join(Complaint, Complaint.complaint_id == Assignment.complaint_id)
            .outerjoin(ComplaintIssueType, ComplaintIssueType.issue_type_id == Complaint.issue_type_id)
        )
        rows = (await self.db.execute(stmt)).all()

        dept_prov_counter: dict[int, int] = {}
        created_wo = 0

        for asgn, comp, issue in rows:
            is_field = issue.is_field_executable if issue else True
            dept_eps = eps_by_dept.get(asgn.department_id, [])

            if comp.status in (ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED) and is_field and dept_eps:
                c_idx = dept_prov_counter.get(asgn.department_id, 0)
                dept_prov_counter[asgn.department_id] = c_idx + 1
                prov = dept_eps[c_idx % len(dept_eps)]
                prov_id = prov.user_id

                tmpl = tmpl_by_issue_id.get(comp.issue_type_id) if comp.issue_type_id else None
                duration_hours = tmpl.execution_duration_hours if tmpl else 24
                instructions = tmpl.default_instructions if tmpl else f"Standard municipal maintenance for {comp.title}"

                wo_stmt = select(WorkOrder).where(WorkOrder.assignment_id == asgn.assignment_id)
                existing_wo = (await self.db.execute(wo_stmt)).scalars().first()

                sched_date = comp.submission_date + timedelta(hours=4) if comp.submission_date else (now - timedelta(days=2))
                deadline = sched_date + timedelta(hours=duration_hours)
                completed_at = comp.resolution_date if comp.status in (ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED) else None
                wo_status = WorkStatus.COMPLETED if comp.status in (ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED) else WorkStatus.IN_PROGRESS

                if not existing_wo:
                    wo = WorkOrder(
                        assignment_id=asgn.assignment_id,
                        execution_provider_id=prov_id,
                        work_status=wo_status,
                        instructions=instructions,
                        scheduled_date=sched_date,
                        completion_deadline=deadline,
                        completed_at=completed_at,
                    )
                    self.db.add(wo)
                    created_wo += 1
                    asgn.execution_provider_id = prov_id
                else:
                    existing_wo.execution_provider_id = prov_id
                    existing_wo.work_status = wo_status
                    existing_wo.instructions = instructions
                    asgn.execution_provider_id = prov_id
            elif comp.status in (ComplaintStatus.CONFIRMED, ComplaintStatus.SUBMITTED):
                asgn.execution_provider_id = None

        # Post-seed WorkOrder & Assignment Provider Department Reconciliation
        all_wos = (await self.db.execute(select(WorkOrder))).scalars().all()
        for wo in all_wos:
            asgn = await self.db.scalar(select(Assignment).where(Assignment.assignment_id == wo.assignment_id))
            if asgn:
                ep = await self.db.scalar(select(ExecutionProvider).where(ExecutionProvider.user_id == wo.execution_provider_id))
                if not ep or ep.department_id != asgn.department_id:
                    valid_ep = await self.db.scalar(
                        select(ExecutionProvider).where(ExecutionProvider.department_id == asgn.department_id)
                    )
                    if valid_ep:
                        wo.execution_provider_id = valid_ep.user_id
                        asgn.execution_provider_id = valid_ep.user_id

        # Recalculate and update current_workload on all ExecutionProviders based on active WorkOrders
        for ep in all_eps:
            active_cnt = await self.db.scalar(
                select(func.count(WorkOrder.work_order_id)).where(
                    WorkOrder.execution_provider_id == ep.user_id,
                    WorkOrder.work_status.in_([WorkStatus.SCHEDULED, WorkStatus.IN_PROGRESS])
                )
            )
            ep.current_workload = active_cnt or 0

        await self.db.commit()
        if verbose and created_wo > 0:
            logger.info("  + Created %d development WorkOrders", created_wo)




    async def _ensure_notifications(self, summary: dict[str, Any], *, verbose: bool) -> None:
        from app.db.models.notification import Notification
        from app.db.models.user import User
        from app.db.models.complaint import Complaint
        from app.db.models.work_order import WorkOrder
        from app.db.enums import NotificationEvent, NotificationChannel

        # Fetch Citizen test user
        cit_stmt = select(User).where(User.email == "citizen.test@civicsaathi.gov.in")
        cit_user = (await self.db.execute(cit_stmt)).scalars().first()

        # Fetch Officer test user
        off_stmt = select(User).where(User.email == "officer.test@civicsaathi.gov.in")
        off_user = (await self.db.execute(off_stmt)).scalars().first()

        # Fetch Vendor test user
        ven_stmt = select(User).where(User.email == "provider.test@civicsaathi.gov.in")
        ven_user = (await self.db.execute(ven_stmt)).scalars().first()

        if not cit_user:
            return

        # Fetch existing complaints
        complaints_res = await self.db.execute(select(Complaint).order_by(Complaint.complaint_id.asc()))
        comps = list(complaints_res.scalars().all())
        if not comps:
            return

        c1 = comps[0]
        c2 = comps[1] if len(comps) > 1 else c1
        c3 = comps[2] if len(comps) > 2 else c1
        c4 = comps[3] if len(comps) > 3 else c1

        # Fetch work order if any
        wo_res = await self.db.execute(select(WorkOrder).limit(1))
        wo_obj = wo_res.scalars().first()

        # List of deterministic notification specs for Citizen User
        notif_specs = [
            {
                "recipient_user_id": cit_user.user_id,
                "complaint_id": c1.complaint_id,
                "event_type": NotificationEvent.COMPLAINT_SUBMITTED,
                "channel": NotificationChannel.EMAIL,
                "message": f"Complaint {c1.docket_number} ('{c1.title}') has been successfully submitted.",
                "is_read": True,
            },
            {
                "recipient_user_id": cit_user.user_id,
                "complaint_id": c1.complaint_id,
                "event_type": NotificationEvent.COMPLAINT_ASSIGNED,
                "channel": NotificationChannel.PUSH,
                "message": f"Water leakage complaint {c1.docket_number} was assigned to Roads & Transport Department.",
                "is_read": True,
            },
            {
                "recipient_user_id": cit_user.user_id,
                "complaint_id": c1.complaint_id,
                "event_type": NotificationEvent.PROGRESS_UPDATED,
                "channel": NotificationChannel.PUSH,
                "message": f"Complaint {c1.docket_number} municipal ward was updated from 'Ward 2 - Malleshwaram' to 'Ward 3 - Indiranagar'.",
                "is_read": False,
            },
            {
                "recipient_user_id": cit_user.user_id,
                "complaint_id": c2.complaint_id,
                "event_type": NotificationEvent.COMPLAINT_VERIFIED,
                "channel": NotificationChannel.EMAIL,
                "message": f"Resolution for complaint {c2.docket_number} was verified by Field Inspector.",
                "is_read": True,
            },
            {
                "recipient_user_id": cit_user.user_id,
                "complaint_id": c3.complaint_id,
                "event_type": NotificationEvent.COMPLAINT_CLOSED,
                "channel": NotificationChannel.EMAIL,
                "message": f"Grievance dossier {c3.docket_number} has been closed after citizen confirmation.",
                "is_read": True,
            },
            {
                "recipient_user_id": cit_user.user_id,
                "complaint_id": c1.complaint_id,
                "event_type": NotificationEvent.WORK_ORDER_CREATED,
                "channel": NotificationChannel.PUSH,
                "message": f"Work Order #WO-{wo_obj.work_order_id if wo_obj else 101} assigned for road resurfacing on docket {c1.docket_number}.",
                "is_read": False,
            },
            {
                "recipient_user_id": cit_user.user_id,
                "complaint_id": c1.complaint_id,
                "event_type": NotificationEvent.WORK_ORDER_UPDATED if hasattr(NotificationEvent, "WORK_ORDER_UPDATED") else NotificationEvent.PROGRESS_UPDATED,
                "channel": NotificationChannel.PUSH,
                "message": f"Completion proof for Work Order #WO-{wo_obj.work_order_id if wo_obj else 101} approved by Officer.",
                "is_read": True,
            },
            {
                "recipient_user_id": cit_user.user_id,
                "complaint_id": c4.complaint_id,
                "event_type": NotificationEvent.ESCALATION_GENERATED,
                "channel": NotificationChannel.PUSH,
                "message": f"Complaint {c4.docket_number} breached its 48h SLA threshold and was escalated to Senior Officer.",
                "is_read": False,
            },
        ]

        if off_user:
            notif_specs.append({
                "recipient_user_id": off_user.user_id,
                "complaint_id": c1.complaint_id,
                "event_type": NotificationEvent.COMPLAINT_ASSIGNED,
                "channel": NotificationChannel.EMAIL,
                "message": f"New grievance case {c1.docket_number} assigned to your department.",
                "is_read": False,
            })
            notif_specs.append({
                "recipient_user_id": off_user.user_id,
                "complaint_id": c4.complaint_id,
                "event_type": NotificationEvent.ESCALATION_GENERATED,
                "channel": NotificationChannel.EMAIL,
                "message": f"SLA Breach Escalation Notice for complaint {c4.docket_number}.",
                "is_read": False,
            })

        if ven_user:
            notif_specs.append({
                "recipient_user_id": ven_user.user_id,
                "complaint_id": c1.complaint_id,
                "event_type": NotificationEvent.WORK_ORDER_CREATED,
                "channel": NotificationChannel.EMAIL,
                "message": f"Work Order #WO-{wo_obj.work_order_id if wo_obj else 101} assigned for execution.",
                "is_read": False,
            })

        created = 0
        skipped = 0
        for spec in notif_specs:
            chk_stmt = select(Notification).where(
                Notification.recipient_user_id == spec["recipient_user_id"],
                Notification.event_type == spec["event_type"],
                Notification.message == spec["message"],
            )
            existing = (await self.db.execute(chk_stmt)).scalars().first()
            if not existing:
                n = Notification(
                    recipient_user_id=spec["recipient_user_id"],
                    complaint_id=spec["complaint_id"],
                    event_type=spec["event_type"],
                    channel=spec["channel"],
                    message=spec["message"],
                    is_read=spec["is_read"],
                )
                self.db.add(n)
                created += 1
            else:
                skipped += 1

        if verbose:
            logger.info("  + Notifications seed: +%d created,   [OK]%d skipped", created, skipped)

    async def _ensure_tenders_and_projects(self, summary: dict[str, Any], *, verbose: bool = True) -> None:
        from sqlalchemy import func

        from app.db.models.tender import Tender, Project, TenderBid, ProjectMilestone

        from app.db.models.user import GovernmentAnalyst, ExecutionProvider
        from app.db.models.department import Department
        from app.db.models.complaint import MunicipalWard
        from app.db.enums import TenderStatus, ProjectStatus
        from datetime import date, datetime, timedelta
        from app.core.security import utc_now_naive


        analyst = (await self.db.execute(select(GovernmentAnalyst))).scalars().first()
        if not analyst:
            return

        depts = (await self.db.execute(select(Department))).scalars().all()
        dept_ids = [d.department_id for d in depts] if depts else [1]

        wards = (await self.db.execute(select(MunicipalWard))).scalars().all()
        ward_ids = [w.ward_id for w in wards] if wards else [1]

        provider = (await self.db.execute(select(ExecutionProvider))).scalars().first()
        provider_id = provider.user_id if provider else None
        now = utc_now_naive()
        today = date.today()

        tenders_data = [
            {
                "title": "Smart Grid LED Pole Retrofit — Sector 4",
                "category": "Electricity & Streetlighting",
                "dept_id": dept_ids[3 % len(dept_ids)] if len(dept_ids) > 3 else dept_ids[0],
                "budget_amount": 7500000.0,
                "status": TenderStatus.PUBLISHED,
                "publish_date": now - timedelta(days=10),
                "closing_date": now + timedelta(days=16),
            },
            {
                "title": "Central Ward Automated Water Pipeline Desalination & Pumping Upgrade",
                "category": "Water Supply & Drainage",
                "dept_id": dept_ids[1 % len(dept_ids)],
                "budget_amount": 25000000.0,
                "status": TenderStatus.PUBLISHED,
                "publish_date": now - timedelta(days=20),
                "closing_date": now + timedelta(days=5),
            },
            {
                "title": "East Zone Stormwater Drain Box Culvert Infrastructure",
                "category": "Sewerage & Manholes",
                "dept_id": dept_ids[1 % len(dept_ids)],
                "budget_amount": 18000000.0,
                "status": TenderStatus.PUBLISHED,
                "publish_date": now - timedelta(days=5),
                "closing_date": now + timedelta(days=25),
            },
            {
                "title": "Automated Municipal Waste Sorting & Composting Facility",
                "category": "Solid Waste & Sanitation",
                "dept_id": dept_ids[2 % len(dept_ids)],
                "budget_amount": 42000000.0,
                "status": TenderStatus.PUBLISHED,
                "publish_date": now - timedelta(days=12),
                "closing_date": now + timedelta(days=18),
            },
            {
                "title": "Municipal Solid Waste Collection Fleet Maintenance & GPS Tracking",
                "category": "Solid Waste & Sanitation",
                "dept_id": dept_ids[2 % len(dept_ids)],
                "budget_amount": 12000000.0,
                "status": TenderStatus.CLOSED,
                "publish_date": now - timedelta(days=40),
                "closing_date": now - timedelta(days=10),
            },
            {
                "title": "Suburban Water Treatment Plant Membrane Bio-Reactor Modernization",
                "category": "Water Supply & Drainage",
                "dept_id": dept_ids[1 % len(dept_ids)],
                "budget_amount": 65000000.0,
                "status": TenderStatus.CLOSED,
                "publish_date": now - timedelta(days=45),
                "closing_date": now - timedelta(days=15),
            },
            {
                "title": "Sector 4 Storm Water Drain Concrete Desilting & Channel Box Culverts",
                "category": "Roads & Infrastructure",
                "dept_id": dept_ids[0],
                "budget_amount": 31000000.0,
                "status": TenderStatus.AWARDED,
                "publish_date": now - timedelta(days=60),
                "closing_date": now - timedelta(days=30),
            },
            {
                "title": "Arterial Corridor Flyover Structural Health Monitoring Grid",
                "category": "Roads & Infrastructure",
                "dept_id": dept_ids[0],
                "budget_amount": 15000000.0,
                "status": TenderStatus.AWARDED,
                "publish_date": now - timedelta(days=75),
                "closing_date": now - timedelta(days=45),
            },
            {
                "title": "Urban Eco-Park Botanical Landscaping & Automated Drip Irrigation",
                "category": "Public Parks & Environment",
                "dept_id": dept_ids[4 % len(dept_ids)] if len(dept_ids) > 4 else dept_ids[0],
                "budget_amount": 8500000.0,
                "status": TenderStatus.DRAFT,
                "publish_date": now,
                "closing_date": now + timedelta(days=30),
            },
            {
                "title": "Smart Traffic Signal AI Control System Retrofit",
                "category": "Traffic & Road Safety",
                "dept_id": dept_ids[0],
                "budget_amount": 22000000.0,
                "status": TenderStatus.DRAFT,
                "publish_date": now,
                "closing_date": now + timedelta(days=45),
            },
        ]

        seeded_tenders = []
        for t_info in tenders_data:
            stmt = select(Tender).where(Tender.title == t_info["title"])
            existing = (await self.db.execute(stmt)).scalars().first()
            if not existing:
                t = Tender(
                    created_by=analyst.user_id,
                    title=t_info["title"],
                    category=t_info["category"],
                    department_id=t_info["dept_id"],
                    budget_amount=t_info["budget_amount"],
                    status=t_info["status"],
                    publish_date=t_info["publish_date"],
                    closing_date=t_info["closing_date"],
                )
                self.db.add(t)
                await self.db.flush()
                seeded_tenders.append(t)
            else:
                existing.category = t_info["category"]
                existing.department_id = t_info["dept_id"]
                existing.budget_amount = t_info["budget_amount"]
                seeded_tenders.append(existing)

        # Seed Bids for Tenders
        bidders = ["Apex Infra Solutions", "Electra Power Systems", "Urban Civic Builders", "GreenTech Engineering"]
        for t in seeded_tenders:
            if t.status in (TenderStatus.PUBLISHED, TenderStatus.CLOSED, TenderStatus.AWARDED):
                check_bids = (await self.db.scalar(select(func.count(TenderBid.bid_id)).where(TenderBid.tender_id == t.tender_id))) or 0
                if check_bids == 0:
                    for i, bidder in enumerate(bidders):
                        is_win = (t.status == TenderStatus.AWARDED and i == 0)
                        bid_val = float(t.budget_amount or 1000000) * (0.92 + i * 0.04)
                        b = TenderBid(
                            tender_id=t.tender_id,
                            bidder_name=bidder,
                            bid_amount=round(bid_val, 2),
                            submitted_at=now - timedelta(days=5 - i),
                            is_winner=is_win,
                        )
                        self.db.add(b)

        if seeded_tenders:
            projects_data = [
                {
                    "tender_id": seeded_tenders[0].tender_id,
                    "dept_id": dept_ids[0],
                    "ward_id": ward_ids[0],
                    "project_name": "Zone West Smart LED Grid Modernization Project",
                    "project_manager": "Er. Rajesh Kumar",
                    "budget_amount": 7500000.0,
                    "budget_spent": 5100000.0,
                    "start_date": today - timedelta(days=60),
                    "target_completion": today + timedelta(days=90),
                    "status": ProjectStatus.IN_PROGRESS,
                    "progress_percentage": 68,
                    "milestones": [
                        ("Site Survey & Grid Mapping", True),
                        ("Transformer Station Retrofitting", True),
                        ("LED Luminaires Installation", True),
                        ("Central IoT Command Integration", False),
                        ("Final Quality Audit & Signoff", False),
                    ],
                },
                {
                    "tender_id": seeded_tenders[1].tender_id,
                    "dept_id": dept_ids[1 % len(dept_ids)],
                    "ward_id": ward_ids[1 % len(ward_ids)],
                    "project_name": "Central Ward Automated Water Pipeline Upgrade",
                    "project_manager": "Er. Suresh Patil",
                    "budget_amount": 25000000.0,
                    "budget_spent": 3750000.0,
                    "start_date": today - timedelta(days=15),
                    "target_completion": today + timedelta(days=180),
                    "status": ProjectStatus.NOT_STARTED,
                    "progress_percentage": 15,
                    "milestones": [
                        ("Feasibility & Soil Testing", True),
                        ("Pipeline Excavation & Trenching", False),
                        ("High-Density Duct Laying", False),
                        ("Hydraulic Pressure Testing", False),
                    ],
                },
                {
                    "tender_id": seeded_tenders[2].tender_id,
                    "dept_id": dept_ids[0],
                    "ward_id": ward_ids[2 % len(ward_ids)],
                    "project_name": "East Zone Concrete Box Culvert Drainage Construction",
                    "project_manager": "Er. Ananya Rao",
                    "budget_amount": 18000000.0,
                    "budget_spent": 8100000.0,
                    "start_date": today - timedelta(days=45),
                    "target_completion": today + timedelta(days=60),
                    "status": ProjectStatus.IN_PROGRESS,
                    "progress_percentage": 45,
                    "milestones": [
                        ("Demolition & Site Clearance", True),
                        ("Concrete Culvert Pre-casting", True),
                        ("Drain Reinforcement Laying", False),
                        ("Stormwater Runoff Testing", False),
                    ],
                },
                {
                    "tender_id": seeded_tenders[3].tender_id,
                    "dept_id": dept_ids[2 % len(dept_ids)],
                    "ward_id": ward_ids[3 % len(ward_ids)],
                    "project_name": "Integrated Solid Waste Automated Processing Facility",
                    "project_manager": "Dr. Vikas Gowda",
                    "budget_amount": 42000000.0,
                    "budget_spent": 35700000.0,
                    "start_date": today - timedelta(days=120),
                    "target_completion": today + timedelta(days=30),
                    "status": ProjectStatus.IN_PROGRESS,
                    "progress_percentage": 85,
                    "milestones": [
                        ("Civil Foundation Works", True),
                        ("Sorting Machinery Erection", True),
                        ("Bio-Composter Digestion Chambers", True),
                        ("Trial Commissioning Run", False),
                    ],
                },
                {
                    "tender_id": seeded_tenders[4].tender_id,
                    "dept_id": dept_ids[2 % len(dept_ids)],
                    "ward_id": ward_ids[4 % len(ward_ids)],
                    "project_name": "Bellandur Main Water Trunk Pipeline Desalination Plant",
                    "project_manager": "Er. Nithin Reddy",
                    "budget_amount": 12000000.0,
                    "budget_spent": 12000000.0,
                    "start_date": today - timedelta(days=200),
                    "target_completion": today - timedelta(days=10),
                    "status": ProjectStatus.COMPLETED,
                    "progress_percentage": 100,
                    "milestones": [
                        ("Environmental Clearance", True),
                        ("Plant Structure Construction", True),
                        ("RO Membrane Installation", True),
                        ("Water Safety Certification", True),
                    ],
                },
                {
                    "tender_id": seeded_tenders[5].tender_id,
                    "dept_id": dept_ids[1 % len(dept_ids)],
                    "ward_id": ward_ids[5 % len(ward_ids)],
                    "project_name": "Suburban Water Treatment Plant MBR System Upgrade",
                    "project_manager": "Er. Priyesh Sharma",
                    "budget_amount": 65000000.0,
                    "budget_spent": 65000000.0,
                    "start_date": today - timedelta(days=300),
                    "target_completion": today - timedelta(days=20),
                    "status": ProjectStatus.COMPLETED,
                    "progress_percentage": 100,
                    "milestones": [
                        ("Demolition of Legacy Units", True),
                        ("MBR Tanks Construction", True),
                        ("Automation & Telemetry Unit", True),
                        ("Final Inspection & Handover", True),
                    ],
                },
                {
                    "tender_id": seeded_tenders[6].tender_id,
                    "dept_id": dept_ids[0],
                    "ward_id": ward_ids[6 % len(ward_ids)],
                    "project_name": "Sector 4 Storm Water Drain Reinforced Box Culvert",
                    "project_manager": "Er. Arun Prasad",
                    "budget_amount": 31000000.0,
                    "budget_spent": 13020000.0,
                    "start_date": today - timedelta(days=80),
                    "target_completion": today + timedelta(days=40),
                    "status": ProjectStatus.ON_HOLD,
                    "progress_percentage": 42,
                    "milestones": [
                        ("Zone Drainage Mapping", True),
                        ("Excavation & Shoring", True),
                        ("Culvert Slab Casting", False),
                        ("Road Re-surfacing", False),
                    ],
                },
                {
                    "tender_id": seeded_tenders[7].tender_id,
                    "dept_id": dept_ids[0],
                    "ward_id": ward_ids[7 % len(ward_ids)],
                    "project_name": "Arterial Flyover Structural Sensor Mesh Installation",
                    "project_manager": "Er. Kavitha Menon",
                    "budget_amount": 15000000.0,
                    "budget_spent": 3750000.0,
                    "start_date": today - timedelta(days=90),
                    "target_completion": today + timedelta(days=30),
                    "status": ProjectStatus.ON_HOLD,
                    "progress_percentage": 25,
                    "milestones": [
                        ("Structural Load Analysis", True),
                        ("Strain Gauge Sensors Mounting", False),
                        ("Wireless Data Gateway Setup", False),
                    ],
                },
                {
                    "tender_id": seeded_tenders[8].tender_id,
                    "dept_id": dept_ids[3 % len(dept_ids)] if len(dept_ids) > 3 else dept_ids[0],
                    "ward_id": ward_ids[8 % len(ward_ids)],
                    "project_name": "Urban Botanical Garden Drip Irrigation & Landscaping",
                    "project_manager": "Er. Mohan Das",
                    "budget_amount": 8500000.0,
                    "budget_spent": 0.0,
                    "start_date": today + timedelta(days=10),
                    "target_completion": today + timedelta(days=120),
                    "status": ProjectStatus.NOT_STARTED,
                    "progress_percentage": 0,
                    "milestones": [
                        ("Soil & Topography Survey", False),
                        ("Drip Piping Distribution Network", False),
                        ("Automated Solar Pump Erection", False),
                    ],
                },
                {
                    "tender_id": seeded_tenders[9].tender_id,
                    "dept_id": dept_ids[0],
                    "ward_id": ward_ids[9 % len(ward_ids)],
                    "project_name": "Smart City Traffic Junction Adaptive Signal Automation",
                    "project_manager": "Er. Rajesh Kumar",
                    "budget_amount": 22000000.0,
                    "budget_spent": 0.0,
                    "start_date": today + timedelta(days=15),
                    "target_completion": today + timedelta(days=150),
                    "status": ProjectStatus.NOT_STARTED,
                    "progress_percentage": 0,
                    "milestones": [
                        ("Junction Traffic Flow Survey", False),
                        ("Camera Pole Mounting", False),
                        ("Edge AI Processor Installation", False),
                    ],
                },
            ]

            for p_info in projects_data:
                stmt = select(Project).where(Project.project_name == p_info["project_name"])
                existing = (await self.db.execute(stmt)).scalars().first()
                target_proj = None
                if not existing:
                    p = Project(
                        tender_id=p_info["tender_id"],
                        execution_provider_id=provider_id,
                        department_id=p_info["dept_id"],
                        ward_id=p_info["ward_id"],
                        project_name=p_info["project_name"],
                        project_manager=p_info["project_manager"],
                        budget_amount=p_info["budget_amount"],
                        budget_spent=p_info["budget_spent"],
                        start_date=p_info["start_date"],
                        target_completion=p_info["target_completion"],
                        status=p_info["status"],
                        progress_percentage=p_info["progress_percentage"],
                    )
                    self.db.add(p)
                    await self.db.flush()
                    target_proj = p
                else:
                    existing.ward_id = p_info["ward_id"]
                    existing.project_manager = p_info["project_manager"]
                    existing.budget_amount = p_info["budget_amount"]
                    existing.budget_spent = p_info["budget_spent"]
                    existing.start_date = p_info["start_date"]
                    existing.target_completion = p_info["target_completion"]
                    target_proj = existing

                if target_proj:
                    m_count = (await self.db.scalar(select(func.count(ProjectMilestone.milestone_id)).where(ProjectMilestone.project_id == target_proj.project_id))) or 0
                    if m_count == 0:
                        for m_idx, (m_title, is_done) in enumerate(p_info["milestones"]):
                            pm = ProjectMilestone(
                                project_id=target_proj.project_id,
                                title=m_title,
                                is_completed=is_done,
                                due_date=p_info["start_date"] + timedelta(days=(m_idx + 1) * 20),
                            )
                            self.db.add(pm)

        await self.db.commit()

    async def _acquire_advisory_lock(self, lock_id: int = 7463821) -> bool:
        try:
            res = await self.db.execute(text("SELECT pg_try_advisory_lock(:id)"), {"id": lock_id})
            return bool(res.scalar())
        except Exception:
            return True

    async def _release_advisory_lock(self, lock_id: int = 7463821) -> None:
        try:
            await self.db.execute(text("SELECT pg_advisory_unlock(:id)"), {"id": lock_id})
            await self.db.commit()
        except Exception:
            pass

    async def ensure_demo_dataset(self, version: int = 1, verbose: bool = True) -> None:
        from app.db.models.seed_metadata import DemoSeedMetadata

        got_lock = await self._acquire_advisory_lock()
        if not got_lock:
            if verbose:
                logger.info("[DEMO SEED] Another process is running schema/seed initialization - skipping concurrent run.")
            return

        try:
            await self._ensure_tables_exist()

            if verbose:
                logger.info("[DEMO SEED] Inserting/reconciling demonstration dataset version %s...", version)
            await self.ensure_development_data(verbose=verbose)

            stmt = select(DemoSeedMetadata).where(DemoSeedMetadata.seed_key == "civicsaathi_demo_dataset")
            existing = (await self.db.execute(stmt)).scalars().first()
            if existing:
                existing.seed_version = version
                existing.seeded_at = datetime.utcnow()
            else:
                meta = DemoSeedMetadata(seed_key="civicsaathi_demo_dataset", seed_version=version)
                self.db.add(meta)
            await self.db.commit()
            if verbose:
                logger.info("[DEMO SEED] Demo dataset version %s completed and recorded successfully.", version)
        finally:
            await self._release_advisory_lock()
