from typing import Any

INDIAN_CITIES_BY_STATE: dict[str, list[str]] = {
    "Andhra Pradesh": ["visakhapatnam", "vijayawada", "guntur", "nellore", "kurnool", "kakinada", "rajahmundry", "tirupati", "anantapur", "kadapa", "eluru", "ongole"],
    "Arunachal Pradesh": ["itanagar", "naharlagun", "pasighat", "tawang", "ziro", "roing"],
    "Assam": ["guwahati", "silchar", "dibrugarh", "jorhat", "nagaon", "tinsukia", "tezpur"],
    "Bihar": ["patna", "gaya", "bhagalpur", "muzaffarpur", "purnia", "darbhanga", "bihar sharif", "arrah", "begusarai"],
    "Chhattisgarh": ["raipur", "bhilai", "bilaspur", "korba", "rajnandgaon", "jagdalpur", "ambikapur"],
    "Goa": ["panaji", "margao", "vasco da gama", "mapusa", "ponda"],
    "Gujarat": ["ahmedabad", "surat", "vadodara", "rajkot", "bhavnagar", "jamnagar", "junagadh", "gandhinagar", "anand", "navsari", "morbi"],
    "Haryana": ["faridabad", "gurugram", "panipat", "ambala", "yamunanagar", "rohtak", "hisar", "karnal", "sonipat", "panchkula"],
    "Himachal Pradesh": ["shimla", "dharamshala", "mandi", "solan", "kullu", "hamirpur", "bilaspur"],
    "Jharkhand": ["ranchi", "jamshedpur", "dhanbad", "bokaro", "hazaribagh", "deoghar", "giridih"],
    "Karnataka": ["bengaluru", "bangalore", "mysuru", "mysore", "mangaluru", "mangalore", "hubballi-dharwad", "hubli", "belagavi", "belgaum", "kalaburagi", "gulbarga", "ballari", "bellary", "davangere", "shivamogga", "shimoga", "tumakuru", "tumkur", "udupi", "bidar", "hassan"],
    "Kerala": ["thiruvananthapuram", "trivandrum", "kochi", "cochin", "kozhikode", "calicut", "kollam", "thrissur", "kannur", "alappuzha", "kottayam", "palakkad"],
    "Madhya Pradesh": ["indore", "bhopal", "jabalpur", "gwalior", "ujjain", "sagar", "dewas", "satna", "ratlam"],
    "Maharashtra": ["mumbai", "bombay", "pune", "poona", "nagpur", "thane", "pimpri-chinchwad", "nashik", "kalyan-dombivli", "vasai-virar", "aurangabad", "chhatrapati sambhajinagar", "navi mumbai", "solapur", "mira-bhayandar", "amravati", "nanded", "kolhapur", "sangli"],
    "Manipur": ["imphal", "churachandpur", "thoubal"],
    "Meghalaya": ["shillong", "tura", "jowai"],
    "Mizoram": ["aizawl", "lunglei", "champhai"],
    "Nagaland": ["kohima", "dimapur", "mokokchung"],
    "Odisha": ["bhubaneswar", "cuttack", "rourkela", "berhampur", "sambalpur", "puri", "balasore"],
    "Punjab": ["ludhiana", "amritsar", "jalandhar", "patiala", "bathinda", "mohali", "pathankot", "hoshiarpur"],
    "Rajasthan": ["jaipur", "jodhpur", "kota", "bikaner", "ajmer", "udaipur", "bhilwara", "alwar", "sikar"],
    "Sikkim": ["gangtok", "namchi", "gyalshing"],
    "Tamil Nadu": ["chennai", "madras", "coimbatore", "madurai", "tiruchirappalli", "trichy", "salem", "tiruppur", "erode", "vellore", "tirunelveli", "thanjavur", "tuticorin", "kanchipuram"],
    "Telangana": ["hyderabad", "warangal", "nizamabad", "karimnagar", "khammam", "ramagundam", "mahbubnagar"],
    "Tripura": ["agartala", "udaipur", "dharmanagar"],
    "Uttar Pradesh": ["lucknow", "kanpur", "ghaziabad", "agra", "varanasi", "benaras", "banaras", "meerut", "prayagraj", "allahabad", "bareilly", "aligarh", "moradabad", "saharanpur", "gorakhpur", "noida", "firozabad", "jhansi", "muzaffarnagar", "mathura", "ayodhya"],
    "Uttarakhand": ["dehradun", "haridwar", "roorkee", "haldwani", "rudraprayag", "rishikesh", "nainital"],
    "West Bengal": ["kolkata", "calcutta", "howrah", "asansol", "siliguri", "durgapur", "bardhaman", "malda", "baharampur", "kharagpur"],
    "Andaman and Nicobar Islands": ["port blair"],
    "Chandigarh": ["chandigarh"],
    "Dadra and Nagar Haveli and Daman and Diu": ["daman", "diu", "silvassa"],
    "Delhi": ["delhi", "new delhi", "north delhi", "south delhi", "east delhi", "west delhi", "central delhi"],
    "Jammu and Kashmir": ["srinagar", "jammu", "anantnag", "baramulla", "kathua", "udhampur"],
    "Ladakh": ["leh", "kargil"],
    "Lakshadweep": ["kavaratti"],
    "Puducherry": ["puducherry", "pondicherry", "karaikal", "mahe", "yanam"],
}

CITY_ALIASES: dict[str, str] = {
    "bangalore": "Bengaluru",
    "bombay": "Mumbai",
    "calcutta": "Kolkata",
    "madras": "Chennai",
    "poona": "Pune",
    "baroda": "Vadodara",
    "trivandrum": "Thiruvananthapuram",
    "cochin": "Kochi",
    "benaras": "Varanasi",
    "banaras": "Varanasi",
    "allahabad": "Prayagraj",
    "gurgaon": "Gurugram",
    "gauhati": "Guwahati",
    "vizag": "Visakhapatnam",
    "hubli": "Hubballi-Dharwad",
    "belgaum": "Belagavi",
    "gulbarga": "Kalaburagi",
    "bellary": "Ballari",
    "shimoga": "Shivamogga",
    "tumkur": "Tumakuru",
    "mangalore": "Mangaluru",
    "mysore": "Mysuru",
    "pondicherry": "Puducherry",
}


def normalize_city_name(city: str) -> str:
    trimmed = " ".join(city.strip().split())
    lower = trimmed.lower()
    if lower in CITY_ALIASES:
        return CITY_ALIASES[lower]
    return trimmed


def find_states_for_city(city: str) -> list[str]:
    normalized = normalize_city_name(city).lower()
    states = []
    for state, cities in INDIAN_CITIES_BY_STATE.items():
        if normalized in cities:
            states.append(state)
    return states


def find_state_for_city(city: str) -> str | None:
    states = find_states_for_city(city)
    return states[0] if states else None


def validate_city_and_state(city: str | None, state: str | None) -> tuple[bool, str | None]:
    """Validates that city exists in reference dataset and belongs to state."""
    if not city or not city.strip():
        return False, "Please enter your city."
    if not state or not state.strip():
        return False, "Please select your state or union territory."

    norm_city = normalize_city_name(city)
    states = find_states_for_city(norm_city)

    if not states:
        return False, f"City '{city.strip()}' is not a recognized Indian city."

    state_lower = state.strip().lower()
    if any(s.lower() == state_lower for s in states):
        return True, None

    return False, f"City '{norm_city}' does not belong to state/union territory '{state.strip()}'."


def validate_city_state_ward(
    city: str | None, state: str | None, ward: str | None = None
) -> tuple[bool, str | None]:
    """Validates City ↔ State and City ↔ Ward jurisdiction consistency."""
    is_valid, err = validate_city_and_state(city, state)
    if not is_valid:
        return False, err

    if ward and ward.strip():
        w_lower = ward.strip().lower()
        norm_city = normalize_city_name(city or "").lower()

        mumbai_indicators = ["mumbai", "colaba", "andheri", "bandra", "dadar"]
        bengaluru_indicators = ["bengaluru", "bangalore", "jayanagar", "indiranagar", "malleshwaram", "koramangala", "hsr layout"]

        if any(ind in w_lower for ind in mumbai_indicators):
            if norm_city != "mumbai":
                return False, f"Ward '{ward.strip()}' belongs to Mumbai, not '{city.strip()}'."

        if any(ind in w_lower for ind in bengaluru_indicators):
            if norm_city not in ["bengaluru", "bangalore"]:
                return False, f"Ward '{ward.strip()}' belongs to Bengaluru, not '{city.strip()}'."

    return True, None
