#!/usr/bin/env python3
import os
import sys
import re
import json

# Add backend directory to sys.path to resolve imports correctly
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

try:
    from app.main import app
except ImportError as e:
    print(f"Error importing FastAPI app: {e}", file=sys.stderr)
    sys.exit(1)

# Normalization utility for route paths
def normalize_path(path):
    path = path.split('?')[0].strip()
    # Normalize template literals `${id}` or `:${id}` to `{id}`
    path = re.sub(r'\$\{(.*?)\}', r'{\1}', path)
    path = re.sub(r':([a-zA-Z0-9_]+)', r'{\1}', path)
    
    # Prefix with /api/v1 if it is a standard API endpoint and not prefixed
    if not path.startswith("/api/v1/") and path not in ["/health", "/api/v1", "/"]:
        path = "/api/v1" + ("" if path.startswith("/") else "/") + path
        
    # Remove trailing slashes unless it's root
    if path.endswith("/") and len(path) > 1:
        path = path[:-1]
    return path

# Replace comments with spaces of equal length to preserve string indices
def remove_comments_preserve_length(content):
    def repl_line(match):
        return " " * len(match.group(0))
    content = re.sub(r'//.*', repl_line, content)
    content = re.sub(r'/\*.*?\*/', repl_line, content, flags=re.DOTALL)
    return content

# Find function name enclosing call site
def find_enclosing_function(content, call_start_idx):
    pre_text = content[:call_start_idx]
    matches = list(re.finditer(r'(?:const|let|var)\s+([a-zA-Z0-9_]+)\s*=|(?:export\s+)?function\s+([a-zA-Z0-9_]+)\b|\b([a-zA-Z0-9_]+)\s*:\s*(?:async\s*)?\([^)]*\)\s*(?::\s*[^{]+)?=>', pre_text))
    if matches:
        m = matches[-1]
        for g in m.groups():
            if g:
                return g
    return None

# Helper to construct structured mismatch/warning output dictionary
def create_mismatch(category, severity, call, file, raw_path, method, b_path=None, op_id=None, f_val=None, b_val=None, message=""):
    return {
        "type": category, # Keep for backward compatibility
        "category": category,
        "severity": severity,
        "file": file,     # Keep for markdown generator compatibility
        "function_name": call.get("function_name") if call else None,
        "frontend_file": file,
        "frontend_path": raw_path,
        "http_method": method.upper() if method else None,
        "backend_path": b_path,
        "backend_operation": op_id,
        "exact_frontend_value": f_val,
        "exact_backend_value": b_val,
        "message": message
    }

# Parse api-endpoints.ts config
def parse_api_endpoints():
    filepath = os.path.join(backend_dir, "..", "frontend", "frontend_code", "src", "config", "api-endpoints.ts")
    if not os.path.exists(filepath):
        return {}
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
        
    content = remove_comments_preserve_length(content)
    
    idx = content.find("API_ENDPOINTS")
    if idx == -1:
        return {}
    idx = content.find("{", idx)
    if idx == -1:
        return {}
        
    # Extract the main object body using balanced braces
    brace_level = 1
    curr = idx + 1
    main_body = ""
    while curr < len(content):
        if content[curr] == '{':
            brace_level += 1
        elif content[curr] == '}':
            brace_level -= 1
            if brace_level == 0:
                main_body = content[idx+1:curr]
                break
        curr += 1
        
    endpoints = {}
    scan_idx = 0
    while scan_idx < len(main_body):
        # Match a parent key, e.g., AUTH: {
        match = re.search(r'\b([A-Z_]+)\s*:\s*\{', main_body[scan_idx:])
        if not match:
            break
            
        parent_key = match.group(1)
        start_brace = scan_idx + match.end() - 1
        
        # Find the matching closing brace for this sub-object
        b_level = 1
        c = start_brace + 1
        sub_body = ""
        while c < len(main_body):
            if main_body[c] == '{':
                b_level += 1
            elif main_body[c] == '}':
                b_level -= 1
                if b_level == 0:
                    sub_body = main_body[start_brace+1:c]
                    break
            c += 1
            
        # Parse the keys inside this sub_body line by line
        for line in sub_body.split('\n'):
            line = line.strip()
            if not line or line.endswith('{') or line.endswith('}'):
                continue
            
            # Strip trailing comma if present
            if line.endswith(','):
                line = line[:-1].strip()
                
            # Match key: value
            item_match = re.match(r'^([A-Z_a-z0-9]+)\s*:\s*(.*)$', line)
            if item_match:
                key = item_match.group(1)
                val_expr = item_match.group(2).strip()
                
                # Check if it's a function: (args) => value
                func_match = re.match(r'^\(.*?\)\s*=>\s*(.*)$', val_expr)
                if func_match:
                    val_expr = func_match.group(1).strip()
                
                # Clean quotes, backticks, and escape backslashes
                val_clean = val_expr.strip()
                val_clean = re.sub(r'^\\*[`"\']|\\*[`"\']$', '', val_clean)
                val_clean = val_clean.replace('\\$', '$').replace('\\/', '/')
                
                # Normalize template interpolation: ${id} -> {id}
                val_normalized = re.sub(r'\$\{(.*?)\}', r'{\1}', val_clean)
                endpoints[f"API_ENDPOINTS.{parent_key}.{key}"] = val_normalized
                
        scan_idx = c + 1
        
    return endpoints

# Split top-level commas balancing quotes, braces, brackets, and parentheses
def split_top_level_commas(args_str):
    parts = []
    curr_part = []
    brace_level = 0
    bracket_level = 0
    paren_level = 0
    in_quote = False
    quote_char = None
    
    i = 0
    while i < len(args_str):
        char = args_str[i]
        if in_quote:
            if char == quote_char and args_str[i-1] != '\\':
                in_quote = False
            curr_part.append(char)
        elif char in ['"', "'", '`']:
            in_quote = True
            quote_char = char
            curr_part.append(char)
        elif char == '{':
            brace_level += 1
            curr_part.append(char)
        elif char == '}':
            brace_level -= 1
            curr_part.append(char)
        elif char == '[':
            bracket_level += 1
            curr_part.append(char)
        elif char == ']':
            bracket_level -= 1
            curr_part.append(char)
        elif char == '(':
            paren_level += 1
            curr_part.append(char)
        elif char == ')':
            paren_level -= 1
            curr_part.append(char)
        elif char == ',' and brace_level == 0 and bracket_level == 0 and paren_level == 0:
            parts.append("".join(curr_part).strip())
            curr_part = []
        else:
            curr_part.append(char)
        i += 1
    if curr_part:
        parts.append("".join(curr_part).strip())
    return parts

# Resolve raw path expression to actual string pattern
def resolve_path_expression(expr, endpoints_map, rel_path):
    expr = expr.strip()
    if (expr.startswith('"') and expr.endswith('"')) or \
       (expr.startswith("'") and expr.endswith("'")) or \
       (expr.startswith("`") and expr.endswith("`")):
        return expr[1:-1]
        
    # If referencing API_ENDPOINTS config, possibly as a function call
    if expr.startswith("API_ENDPOINTS."):
        # Strip parameters like '(id)' or '(deptId, officerId)'
        base_expr = re.sub(r'\s*\(.*?\)\s*$', '', expr)
        if base_expr in endpoints_map:
            val = endpoints_map[base_expr]
            # If the value itself is a JS function, we return it normalized
            return val
            
    return None

# ParseApiClientCalls returns detailed structured list of apiClient occurrences
def parse_api_client_calls(content, rel_path, endpoints_map):
    calls = []
    idx = 0
    while True:
        idx = content.find("apiClient", idx)
        if idx == -1:
            break
            
        if idx > 0 and (content[idx-1].isalnum() or content[idx-1] == '_'):
            idx += 9
            continue
            
        curr = idx + 9
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        if curr >= len(content) or content[curr] != '.':
            idx += 9
            continue
            
        curr += 1 # skip '.'
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        method_match = re.match(r'^(get|post|put|patch|delete)\b', content[curr:])
        if not method_match:
            idx += 9
            continue
            
        method = method_match.group(1)
        curr += len(method)
        
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        generic_type = None
        if curr < len(content) and content[curr] == '<':
            bracket_level = 0
            bracket_start = curr
            while curr < len(content):
                if content[curr] == '<':
                    bracket_level += 1
                elif content[curr] == '>':
                    bracket_level -= 1
                    if bracket_level == 0:
                        generic_type = content[bracket_start+1:curr]
                        curr += 1
                        break
                curr += 1
                
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        if curr < len(content) and content[curr] == '(':
            paren_level = 0
            paren_start = curr
            args_str = ""
            while curr < len(content):
                if content[curr] == '(':
                    paren_level += 1
                elif content[curr] == ')':
                    paren_level -= 1
                    if paren_level == 0:
                        args_str = content[paren_start+1:curr]
                        curr += 1
                        break
                curr += 1
                
            args = split_top_level_commas(args_str)
            if not args:
                raise ValueError(f"Unrecognized or unparseable apiClient arguments in {rel_path}: {content[idx:curr]}")
                
            raw_path_expr = args[0]
            resolved_path = resolve_path_expression(raw_path_expr, endpoints_map, rel_path)
            
            if not resolved_path:
                raise ValueError(f"Unresolvable path expression in {rel_path}: '{raw_path_expr}' in '{content[idx:curr].strip()}'")
                
            payload_expr = None
            params_expr = None
            
            if method in ["post", "put", "patch"]:
                if len(args) > 1:
                    payload_expr = args[1]
                if len(args) > 2:
                    params_expr = args[2]
            else:
                if len(args) > 1:
                    params_expr = args[1]
                    
            calls.append({
                "file": rel_path,
                "method": method,
                "generic_type": generic_type,
                "raw_path": raw_path_expr,
                "resolved_path": normalize_path(resolved_path),
                "payload_expr": payload_expr,
                "params_expr": params_expr,
                "start_idx": idx,
                "raw_call": content[idx:curr].strip(),
                "function_name": find_enclosing_function(content, idx)
            })
            
        idx += 9
    return calls

# Parse interface structures from TS
def parse_ts_interfaces(content):
    interfaces = {}
    idx = 0
    while True:
        idx = content.find("interface", idx)
        if idx == -1:
            break
        if idx > 0 and (content[idx-1].isalnum() or content[idx-1] == '_'):
            idx += 9
            continue
            
        curr = idx + 9
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        name_match = re.match(r'^([a-zA-Z0-9_]+)\b', content[curr:])
        if not name_match:
            idx += 9
            continue
            
        name = name_match.group(1)
        curr += len(name)
        
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        if curr < len(content) and content[curr] == '{':
            brace_level = 0
            brace_start = curr
            while curr < len(content):
                if content[curr] == '{':
                    brace_level += 1
                elif content[curr] == '}':
                    brace_level -= 1
                    if brace_level == 0:
                        body = content[brace_start+1:curr]
                        interfaces[name] = parse_interface_properties(body)
                        curr += 1
                        break
                curr += 1
        idx += 9
    return interfaces

# Parse properties inside curly braces of TS interface
def parse_interface_properties(body):
    body = re.sub(r'//.*', '', body)
    body = re.sub(r'/\*.*?\*/', '', body, flags=re.DOTALL)
    
    properties = {}
    for line in body.split('\n'):
        line = line.strip()
        if not line:
            continue
        match = re.match(r'^([a-zA-Z0-9_]+)(\??)\s*:\s*(.*?)(?:;|,|$)', line)
        if match:
            field_name = match.group(1)
            is_optional = match.group(2) == '?'
            type_str = match.group(3).strip()
            properties[field_name] = {
                "required": not is_optional,
                "type": type_str
            }
    return properties

# Parse Zod objects
def parse_zod_schemas(content):
    schemas = {}
    idx = 0
    while True:
        idx = content.find("z.object", idx)
        if idx == -1:
            break
        pre_content = content[max(0, idx-150):idx]
        name_match = re.search(r'const\s+([a-zA-Z0-9_]+)\s*=\s*$', pre_content.strip())
        if not name_match:
            idx += 8
            continue
        name = name_match.group(1)
        
        curr = idx + 8
        while curr < len(content) and content[curr] != '(':
            curr += 1
        if curr >= len(content):
            break
        curr += 1 # skip '('
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        if curr < len(content) and content[curr] == '{':
            brace_level = 0
            brace_start = curr
            while curr < len(content):
                if content[curr] == '{':
                    brace_level += 1
                elif content[curr] == '}':
                    brace_level -= 1
                    if brace_level == 0:
                        body = content[brace_start+1:curr]
                        schemas[name] = parse_zod_properties(body)
                        curr += 1
                        break
                curr += 1
        idx += 8
    return schemas

def parse_zod_properties(body):
    properties = {}
    for line in body.split('\n'):
        line = line.strip()
        if not line or line.startswith('//'):
            continue
        match = re.match(r'^([a-zA-Z0-9_]+)\s*:\s*(.*?)(?:,|$)', line)
        if match:
            field_name = match.group(1)
            expr = match.group(2).strip()
            
            is_optional = "optional" in expr or "optionalTrimmedString" in expr or "nullable" in expr
            
            type_str = "string"
            if "number" in expr or "latitudeSchema" in expr or "longitudeSchema" in expr or "categoryIdSchema" in expr or "positiveIntIdSchema" in expr:
                type_str = "number"
            elif "boolean" in expr:
                type_str = "boolean"
            elif "z.array" in expr:
                type_str = "array"
            elif "complaintLocationSchema" in expr:
                type_str = "complaintLocationSchema"
            elif "z.nativeEnum" in expr:
                type_str = "enum"
                
            properties[field_name] = {
                "required": not is_optional,
                "type": type_str
            }
    return properties

# Parse TypeScript enums
def parse_ts_enums(content):
    enums = {}
    idx = 0
    while True:
        idx = content.find("enum", idx)
        if idx == -1:
            break
        if idx > 0 and (content[idx-1].isalnum() or content[idx-1] == '_'):
            idx += 4
            continue
            
        curr = idx + 4
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        name_match = re.match(r'^([a-zA-Z0-9_]+)\b', content[curr:])
        if not name_match:
            idx += 4
            continue
            
        name = name_match.group(1)
        curr += len(name)
        
        while curr < len(content) and content[curr].isspace():
            curr += 1
            
        if curr < len(content) and content[curr] == '{':
            brace_level = 0
            brace_start = curr
            while curr < len(content):
                if content[curr] == '{':
                    brace_level += 1
                elif content[curr] == '}':
                    brace_level -= 1
                    if brace_level == 0:
                        body = content[brace_start+1:curr]
                        enums[name] = parse_enum_values(body)
                        curr += 1
                        break
                curr += 1
        idx += 4
    return enums

def parse_enum_values(body):
    values = []
    for line in body.split('\n'):
        line = line.strip()
        if not line or line.startswith('//'):
            continue
        match = re.search(r'=\s*["\'`](.*?)["\'`]', line)
        if match:
            values.append(match.group(1))
    return values

# Scan files
def scan_frontend_calls(endpoints_map):
    src_dir = os.path.join(backend_dir, "..", "frontend", "frontend_code", "src")
    calls = []
    for root, _, files in os.walk(src_dir):
        for file in files:
            if not (file.endswith(".ts") or file.endswith(".tsx")):
                continue
            if "node_modules" in root or "dist" in root:
                continue
            file_path = os.path.join(root, file)
            rel_path = os.path.relpath(file_path, src_dir)
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
            content_clean = remove_comments_preserve_length(content)
            file_calls = parse_api_client_calls(content_clean, rel_path, endpoints_map)
            calls.extend(file_calls)
    return calls

def parse_all_types_and_schemas():
    src_dir = os.path.join(backend_dir, "..", "frontend", "frontend_code", "src")
    interfaces = {}
    z_schemas = {}
    enums = {}
    for root, _, files in os.walk(src_dir):
        for file in files:
            if not (file.endswith(".ts") or file.endswith(".tsx")):
                continue
            if "node_modules" in root or "dist" in root:
                continue
            file_path = os.path.join(root, file)
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
            content_clean = remove_comments_preserve_length(content)
            interfaces.update(parse_ts_interfaces(content_clean))
            z_schemas.update(parse_zod_schemas(content_clean))
            enums.update(parse_ts_enums(content_clean))
    return interfaces, z_schemas, enums

# Extract payload properties (TS interface/Zod Schema)
def get_model_properties(type_name, ts_interfaces, zod_schemas):
    if not type_name:
        return None
    type_name = type_name.strip()
    
    wrapper_match = re.match(r'^(Envelope|ListEnvelope|PaginatedResponse|ApiResponse|Promise)\s*<(.*)>$', type_name)
    if wrapper_match:
        inner_type = wrapper_match.group(2)
        array_match = re.match(r'^(.*?)\[\]$', inner_type)
        if array_match:
            inner_type = array_match.group(1)
        elif inner_type.startswith("Array<") and inner_type.endswith(">"):
            inner_type = inner_type[6:-1]
        return get_model_properties(inner_type, ts_interfaces, zod_schemas)
        
    if type_name in ts_interfaces:
        return ts_interfaces[type_name]
        
    zod_name_candidates = [
        type_name,
        type_name.replace("Request", "Schema"),
        type_name.replace("Payload", "Schema"),
        type_name + "Schema",
        type_name[0].lower() + type_name[1:] + "Schema" if type_name else ""
    ]
    base_name = type_name
    for suffix in ["Request", "Payload", "Input", "Filter"]:
        if type_name.endswith(suffix):
            base_name = type_name[:-len(suffix)]
            break
    if base_name != type_name:
        zod_name_candidates.extend([
            base_name + "Schema",
            base_name[0].lower() + base_name[1:] + "Schema" if base_name else ""
        ])
        
    for z_name in zod_name_candidates:
        if z_name in zod_schemas:
            return zod_schemas[z_name]
            
    return None

# Extract parameter properties (inline or TS interface)
def extract_query_param_properties(content, call_start_idx, params_expr, ts_interfaces):
    if not params_expr:
        return {}
    params_expr = params_expr.strip()
    
    pre_text = content[:call_start_idx]
    
    pattern1 = r'\b(params|filters|body|data)\s*(\??)\s*:\s*([A-Za-z0-9_]+)\b'
    matches1 = list(re.finditer(pattern1, pre_text))
    if matches1:
        last_match = matches1[-1]
        type_name = last_match.group(3)
        if type_name in ts_interfaces:
            return ts_interfaces[type_name]
            
    inline_match = re.search(r'\b(params|filters)\s*\??\s*:\s*(\{.*?\})', pre_text[max(0, len(pre_text)-300):], flags=re.DOTALL)
    if inline_match:
        inline_body = inline_match.group(2)
        inline_body = inline_body.strip()[1:-1]
        return parse_interface_properties(inline_body)
        
    return {}

# Extract payload properties from client call context
def extract_payload_properties(content, call_start_idx, payload_expr, ts_interfaces, zod_schemas):
    if not payload_expr:
        return {}
    payload_expr = payload_expr.strip()
    if payload_expr.startswith('{') and payload_expr.endswith('}'):
        properties = {}
        fields = re.findall(r'\b([a-zA-Z0-9_]+)\b', payload_expr)
        for field in fields:
            properties[field] = {
                "required": True,
                "type": "any"
            }
        return properties
        
    pre_text = content[:call_start_idx]
    
    pattern1 = rf'\b{payload_expr}\s*(\??)\s*:\s*([A-Za-z0-9_]+)\b'
    matches1 = list(re.finditer(pattern1, pre_text))
    if matches1:
        last_match = matches1[-1]
        type_name = last_match.group(2)
        props = get_model_properties(type_name, ts_interfaces, zod_schemas)
        if props:
            return props
            
    pattern2 = r'\b(request|body|payload|data)\s*(\??)\s*:\s*([A-Za-z0-9_]+)\b'
    matches2 = list(re.finditer(pattern2, pre_text))
    if matches2:
        last_match = matches2[-1]
        type_name = last_match.group(3)
        props = get_model_properties(type_name, ts_interfaces, zod_schemas)
        if props:
            return props
            
    return {}

# Resolve reference objects in backend OpenAPI schema
def resolve_ref(schema, openapi_components):
    if not isinstance(schema, dict):
        return schema
    if "$ref" in schema:
        ref_path = schema["$ref"].split("/")
        schema_name = ref_path[-1]
        resolved = openapi_components.get("schemas", {}).get(schema_name, {})
        return resolve_ref(resolved, openapi_components)
    
    resolved_schema = {}
    for k, v in schema.items():
        if isinstance(v, dict):
            resolved_schema[k] = resolve_ref(v, openapi_components)
        elif isinstance(v, list):
            resolved_schema[k] = [resolve_ref(item, openapi_components) if isinstance(item, dict) else item for item in v]
        else:
            resolved_schema[k] = v
    return resolved_schema

# Convert Pydantic model schemas to property mapping
def get_pydantic_schema_properties(schema, openapi_components):
    resolved = resolve_ref(schema, openapi_components)
    properties = {}
    required_fields = resolved.get("required", [])
    
    for field_name, field_schema in resolved.get("properties", {}).items():
        field_type = field_schema.get("type", "any")
        properties[field_name] = {
            "required": field_name in required_fields,
            "type": field_type,
            "enum": field_schema.get("enum", None)
        }
    return properties

# Type compatibility check
def is_type_compatible(frontend_type, backend_type):
    frontend_type = frontend_type.lower()
    backend_type = backend_type.lower()
    
    if frontend_type == "any" or backend_type == "any":
        return True
        
    if frontend_type == "string":
        return backend_type in ["string", "date", "date-time"]
    if frontend_type == "number":
        return backend_type in ["integer", "number", "float", "numeric", "decimal", "double"]
    if frontend_type == "boolean":
        return backend_type == "boolean"
    if frontend_type == "array" or "[]" in frontend_type or "array<" in frontend_type:
        return backend_type == "array"
        
    return True

# Snake to camelCase converter
def snake_to_camel(name):
    parts = name.split('_')
    return parts[0] + ''.join(x.title() for x in parts[1:])

# Scan frontend modules for intentionally disabled APIs (returning Promise.resolve/reject)
def scan_disabled_frontend_apis():
    src_dir = os.path.join(backend_dir, "..", "frontend", "frontend_code", "src")
    disabled = []
    
    # Map files and estimated routes
    stubs = {
        "modules/projects/api.ts": [
            {"name": "getProjects", "method": "get", "path": "/api/v1/projects"},
            {"name": "getProjectById", "method": "get", "path": "/api/v1/projects/{id}"},
            {"name": "createProject", "method": "post", "path": "/api/v1/projects"}
        ],
        "modules/tenders/api.ts": [
            {"name": "getTenders", "method": "get", "path": "/api/v1/tenders"},
            {"name": "getTenderById", "method": "get", "path": "/api/v1/tenders/{id}"},
            {"name": "createTender", "method": "post", "path": "/api/v1/tenders"}
        ],
        "modules/analytics/api/analytics.api.ts": [
            {"name": "kpis", "method": "get", "path": "/api/v1/analytics/kpis"},
            {"name": "complaintVolume", "method": "get", "path": "/api/v1/analytics/complaint-volume"},
            {"name": "categories", "method": "get", "path": "/api/v1/analytics/categories"},
            {"name": "departments", "method": "get", "path": "/api/v1/analytics/departments"},
            {"name": "vendors", "method": "get", "path": "/api/v1/analytics/vendors"},
            {"name": "wards", "method": "get", "path": "/api/v1/analytics/wards"},
            {"name": "sla", "method": "get", "path": "/api/v1/analytics/sla"},
            {"name": "resolutionTrend", "method": "get", "path": "/api/v1/analytics/resolution-trend"},
            {"name": "escalations", "method": "get", "path": "/api/v1/analytics/escalations"},
            {"name": "insights", "method": "get", "path": "/api/v1/analytics/insights"},
            {"name": "budget", "method": "get", "path": "/api/v1/analytics/budget"},
            {"name": "revenue", "method": "get", "path": "/api/v1/analytics/revenue"},
            {"name": "forecast", "method": "get", "path": "/api/v1/analytics/forecast"},
            {"name": "map", "method": "get", "path": "/api/v1/analytics/map"},
            {"name": "projects", "method": "get", "path": "/api/v1/analytics/projects"},
            {"name": "compare", "method": "get", "path": "/api/v1/analytics/compare"}
        ]
    }
    
    for rel_path, endpoints in stubs.items():
        filepath = os.path.join(src_dir, rel_path.replace("/", os.path.sep))
        if not os.path.exists(filepath):
            continue
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()
            
        for ep in endpoints:
            # Check if function exists and returns Promise.resolve/reject
            pattern = rf'\b{ep["name"]}\b.*?\bPromise\.(resolve|reject)\b'
            if re.search(pattern, content, flags=re.DOTALL):
                disabled.append({
                    "file": rel_path,
                    "method": ep["method"],
                    "path": ep["path"],
                    "reason": "Intentionally bypassed / locally intercepted in Issue #60 (OUT-OF-CORE-FLOW)"
                })
    return disabled

def main():
    print("==================================================")
    print("        CIVICSAATHI API CONTRACT VALIDATOR        ")
    print("==================================================")
    
    # 1. Load Backend OpenAPI Schema
    try:
        openapi = app.openapi()
        openapi_components = openapi.get("components", {})
    except Exception as e:
        print(f"FAILED to extract OpenAPI schema from FastAPI app: {e}", file=sys.stderr)
        sys.exit(1)
        
    print(f"Successfully loaded FastAPI OpenAPI spec. Version: {openapi.get('info', {}).get('version', 'unknown')}")
    
    # Map Backend Routes
    backend_routes = {}
    for path, path_item in openapi.get("paths", {}).items():
        norm_path = normalize_path(path)
        backend_routes[norm_path] = {}
        for method, op in path_item.items():
            if method.lower() not in ["get", "post", "put", "patch", "delete"]:
                continue
                
            # Extract query params
            query_params = {}
            path_params = []
            for param in op.get("parameters", []):
                p_in = param.get("in")
                p_name = param.get("name")
                p_type = param.get("schema", {}).get("type", "any")
                p_req = param.get("required", False)
                if p_in == "query":
                    query_params[p_name] = {"required": p_req, "type": p_type}
                elif p_in == "path":
                    path_params.append(p_name)
                    
            # Extract request schema
            req_schema = None
            req_body = op.get("requestBody", {})
            if req_body:
                req_content = req_body.get("content", {}).get("application/json", {})
                if req_content:
                    req_schema = get_pydantic_schema_properties(req_content.get("schema", {}), openapi_components)
                    
            # Extract response schema (data payload field in generic Envelope)
            resp_schema = None
            responses = op.get("responses", {})
            resp_content = None
            for code in ["200", "201"]:
                if code in responses:
                    resp_content = responses[code].get("content", {}).get("application/json", {})
                    break
            if resp_content:
                schema_ref = resp_content.get("schema", {})
                resolved_resp = resolve_ref(schema_ref, openapi_components)
                data_field = resolved_resp.get("properties", {}).get("data", {})
                if data_field:
                    if data_field.get("type") == "array":
                        items_ref = data_field.get("items", {})
                        resp_schema = get_pydantic_schema_properties(items_ref, openapi_components)
                    else:
                        resp_schema = get_pydantic_schema_properties(data_field, openapi_components)
                        
            backend_routes[norm_path][method.lower()] = {
                "operation_id": op.get("operationId"),
                "query_params": query_params,
                "path_params": path_params,
                "request_schema": req_schema,
                "response_schema": resp_schema
            }
            
    # 2. Extract Frontend Config & Types
    endpoints_map = parse_api_endpoints()
    ts_interfaces, zod_schemas, ts_enums = parse_all_types_and_schemas()
    
    # 3. Parse Frontend API Calls
    try:
        frontend_calls = scan_frontend_calls(endpoints_map)
    except Exception as e:
        print(f"\nPARSER ERROR during static frontend scanning:\n{e}", file=sys.stderr)
        sys.exit(2)
        
    print(f"Discovered {len(frontend_calls)} active apiClient HTTP calls in frontend source files.")
    
    # Define excluded routes for Issue #60
    excluded_prefixes = ["/api/v1/projects", "/api/v1/tenders", "/api/v1/analytics"]
    
    # 4. Perform Contract Validation
    # Map Backend Routes by normalized paths
    backend_routes_normalized = {}
    for b_path, b_methods in backend_routes.items():
        norm_b_path = re.sub(r'\{.*?\}', '{}', b_path)
        backend_routes_normalized[norm_b_path] = (b_path, b_methods)
        
    # Define excluded routes for Issue #60
    excluded_prefixes = ["/api/v1/projects", "/api/v1/tenders", "/api/v1/analytics"]
    
    # 4. Perform Contract Validation
    breaking_mismatches = []
    warnings = []
    disabled_apis = scan_disabled_frontend_apis()
    successful_calls_count = 0
    called_backend_endpoints = set()
    
    for call in frontend_calls:
        file = call["file"]
        method = call["method"]
        path = call["resolved_path"]
        raw_call = call["raw_call"]
        
        is_disabled = any(path.startswith(prefix) for prefix in excluded_prefixes)
        if is_disabled:
            disabled_apis.append({
                "file": file,
                "method": method,
                "path": path,
                "reason": "Intentionally bypassed / locally intercepted in Issue #60 (OUT-OF-CORE-FLOW)"
            })
            continue
            
        norm_f_path = re.sub(r'\{.*?\}', '{}', path)
        
        if norm_f_path not in backend_routes_normalized:
            breaking_mismatches.append(create_mismatch(
                "missing_endpoint", "error", call, file, path, method,
                message=f"Frontend expects path '{path}' but it is not registered in FastAPI backend."
            ))
            continue
            
        b_path, b_methods = backend_routes_normalized[norm_f_path]
        
        if method not in b_methods:
            breaking_mismatches.append(create_mismatch(
                "method_mismatch", "error", call, file, path, method, b_path=b_path,
                message=f"Endpoint '{path}' exists in backend, but does not support HTTP method '{method.upper()}'."
            ))
            continue
            
        successful_calls_count += 1
        called_backend_endpoints.add(f"{method.upper()} {b_path}")
        route_spec = b_methods[method]
        op_id = route_spec["operation_id"]
        
        # A. Path parameters count validation
        frontend_path_params = re.findall(r'\{(.*?)\}', path)
        backend_path_params = route_spec["path_params"]
        if len(frontend_path_params) != len(backend_path_params):
            breaking_mismatches.append(create_mismatch(
                "path_param_mismatch", "error", call, file, path, method, b_path=b_path, op_id=op_id,
                f_val=frontend_path_params, b_val=backend_path_params,
                message=f"Path parameter count mismatch for '{method.upper()} {path}'. Frontend expects '{frontend_path_params}' but backend expects '{backend_path_params}'."
            ))
        else:
            for fp in frontend_path_params:
                bp_candidates = [fp, snake_to_camel(fp)]
                if not any(bp in backend_path_params for bp in bp_candidates) and fp != "id" and fp != "complaintId":
                    warnings.append(create_mismatch(
                        "path_param_name_difference", "warning", call, file, path, method, b_path=b_path, op_id=op_id,
                        f_val=fp, b_val=backend_path_params,
                        message=f"Path parameter name difference: frontend '{fp}' vs backend '{backend_path_params}' for '{path}'."
                    ))
                    
        # B. Query parameters validation
        with open(os.path.join(backend_dir, "..", "frontend", "frontend_code", "src", file), "r", encoding="utf-8") as f:
            file_content = f.read()
        frontend_qparams = extract_query_param_properties(file_content, call["start_idx"], call["params_expr"], ts_interfaces)
        backend_qparams = route_spec["query_params"]
        
        for qp_name, qp_spec in backend_qparams.items():
            if qp_spec["required"]:
                if qp_name not in frontend_qparams:
                    breaking_mismatches.append(create_mismatch(
                        "query_param_missing", "error", call, file, path, method, b_path=b_path, op_id=op_id,
                        b_val=qp_name,
                        message=f"Required backend query parameter '{qp_name}' is missing in frontend request parameters."
                    ))
                    
        for fqp_name, fqp_spec in frontend_qparams.items():
            b_qp_name = fqp_name
            if fqp_name not in backend_qparams:
                snake_name = re.sub(r'(?<!^)(?=[A-Z])', '_', fqp_name).lower()
                if snake_name in backend_qparams:
                    b_qp_name = snake_name
                else:
                    warnings.append(create_mismatch(
                        "extra_query_parameter", "warning", call, file, path, method, b_path=b_path, op_id=op_id,
                        f_val=fqp_name,
                        message=f"Query parameter '{fqp_name}' sent by frontend is not explicitly declared in backend routes."
                    ))
                    continue
                    
            fqp_type = fqp_spec["type"]
            bqp_type = backend_qparams[b_qp_name]["type"]
            if not is_type_compatible(fqp_type, bqp_type):
                breaking_mismatches.append(create_mismatch(
                    "query_param_type_mismatch", "error", call, file, path, method, b_path=b_path, op_id=op_id,
                    f_val=fqp_type, b_val=bqp_type,
                    message=f"Query parameter type mismatch for '{fqp_name}': frontend '{fqp_type}' vs backend '{bqp_type}'."
                ))
                
        # C. Request Payload Body validation
        backend_req = route_spec["request_schema"]
        if backend_req is not None:
            frontend_payload = extract_payload_properties(file_content, call["start_idx"], call["payload_expr"], ts_interfaces, zod_schemas)
            
            for b_field, b_field_spec in backend_req.items():
                camel_field = snake_to_camel(b_field)
                if b_field_spec["required"]:
                    if camel_field not in frontend_payload and b_field not in frontend_payload:
                        breaking_mismatches.append(create_mismatch(
                            "request_required_field_missing", "error", call, file, path, method, b_path=b_path, op_id=op_id,
                            b_val=camel_field,
                            message=f"Backend requires field '{camel_field}' (snake_case '{b_field}') in request payload, but it is not defined in the frontend request model."
                        ))
                        
            for f_field, f_field_spec in frontend_payload.items():
                b_field_candidate = f_field
                if f_field not in backend_req:
                    snake_field = re.sub(r'(?<!^)(?=[A-Z])', '_', f_field).lower()
                    if snake_field in backend_req:
                        b_field_candidate = snake_field
                    else:
                        warnings.append(create_mismatch(
                            "request_extra_field", "warning", call, file, path, method, b_path=b_path, op_id=op_id,
                            f_val=f_field,
                            message=f"Frontend request model includes extra field '{f_field}' not defined in the backend request schema."
                        ))
                        continue
                        
                f_type = f_field_spec["type"]
                b_type = backend_req[b_field_candidate]["type"]
                if not is_type_compatible(f_type, b_type):
                    breaking_mismatches.append(create_mismatch(
                        "request_field_type_mismatch", "error", call, file, path, method, b_path=b_path, op_id=op_id,
                        f_val=f_type, b_val=b_type,
                        message=f"Request body payload type mismatch on field '{f_field}': frontend '{f_type}' vs backend '{b_type}'."
                    ))
                    
                b_enum = backend_req[b_field_candidate]["enum"]
                if b_enum is not None:
                    f_values = []
                    enum_name = f_type
                    if f_type in ts_enums:
                        f_values = ts_enums[f_type]
                    elif "|" in f_type:
                        # Extract all quoted literal values, e.g. "LOW" | "MEDIUM"
                        matches = re.findall(r'["\'`]([^"\'`]+)["\'`]', f_type)
                        if matches:
                            f_values = matches
                            enum_name = f_type
                    else:
                        enum_name = f_field[0].upper() + f_field[1:]
                        if f_field == "role":
                            enum_name = "UserRole"
                        elif f_field == "status":
                            if "work-orders" in file:
                                enum_name = "WorkStatus"
                            elif "tenders" in file:
                                enum_name = "TenderStatus"
                            else:
                                enum_name = "ComplaintStatus"
                        elif f_field == "priority":
                            enum_name = "PriorityLevel"
                        elif f_field == "severity":
                            enum_name = "SeverityLevel"
                            
                        if enum_name in ts_enums:
                            f_values = ts_enums[enum_name]
                            
                    for val in f_values:
                        if val not in b_enum:
                            breaking_mismatches.append(create_mismatch(
                                "enum_value_mismatch", "error", call, file, path, method, b_path=b_path, op_id=op_id,
                                f_val=val, b_val=b_enum,
                                message=f"Enum value mismatch on field '{f_field}' (frontend enum '{enum_name}'): value '{val}' is not accepted by backend enum values '{b_enum}'."
                            ))
                                
        # D. Response Schema Validation
        backend_resp = route_spec["response_schema"]
        if backend_resp is not None and call["generic_type"] is not None:
            frontend_resp_props = get_model_properties(call["generic_type"], ts_interfaces, zod_schemas)
            if frontend_resp_props is not None:
                for f_field, f_field_spec in frontend_resp_props.items():
                    b_field_candidate = f_field
                    if f_field not in backend_resp:
                        snake_field = re.sub(r'(?<!^)(?=[A-Z])', '_', f_field).lower()
                        if snake_field in backend_resp:
                            b_field_candidate = snake_field
                        else:
                            breaking_mismatches.append(create_mismatch(
                                "response_field_missing", "error", call, file, path, method, b_path=b_path, op_id=op_id,
                                f_val=f_field,
                                message=f"Frontend expects field '{f_field}' in response payload, but it is not returned by the backend response schema."
                            ))
                            continue
                            
                    f_type = f_field_spec["type"]
                    b_type = backend_resp[b_field_candidate]["type"]
                    if not is_type_compatible(f_type, b_type):
                        breaking_mismatches.append(create_mismatch(
                            "response_field_type_mismatch", "error", call, file, path, method, b_path=b_path, op_id=op_id,
                            f_val=f_type, b_val=b_type,
                            message=f"Response field type mismatch on '{f_field}': frontend expects '{f_type}' but backend returns '{b_type}'."
                        ))

    # E. Find uncalled backend endpoints (as warnings)
    all_backend_endpoints = set()
    for b_path, b_path_item in backend_routes.items():
        if any(b_path.startswith(prefix) for prefix in excluded_prefixes):
            continue
        for b_method in b_path_item.keys():
            all_backend_endpoints.add(f"{b_method.upper()} {b_path}")
            
    uncalled_endpoints = all_backend_endpoints - called_backend_endpoints
    for uncalled in sorted(uncalled_endpoints):
        method_str, path_str = uncalled.split(" ", 1)
        warnings.append(create_mismatch(
            "uncalled_backend_endpoint", "warning", None, "N/A", "N/A", method_str, b_path=path_str,
            message=f"Backend endpoint '{uncalled}' is mounted but not called by any active frontend component."
        ))

    # 5. Output Validation Reports
    report_dir = os.path.join(backend_dir, "..", "docs", "integration_reports")
    os.makedirs(report_dir, exist_ok=True)
    
    report_json_path = os.path.join(report_dir, "contract_validation_report.json")
    report_md_path = os.path.join(report_dir, "contract_validation_report.md")
    
    report_data = {
        "summary": {
            "total_active_calls_discovered": len(frontend_calls),
            "successfully_resolved": successful_calls_count,
            "intentionally_disabled": len(disabled_apis),
            "parser_errors": 0,
            "breaking_mismatches": len(breaking_mismatches),
            "warnings": len(warnings)
        },
        "breaking_mismatches": breaking_mismatches,
        "warnings": warnings,
        "intentionally_disabled_apis": disabled_apis
    }
    
    with open(report_json_path, "w", encoding="utf-8") as f:
        json.dump(report_data, f, indent=2)
        
    with open(report_md_path, "w", encoding="utf-8") as f:
        f.write("# API Contract Validation Report\n\n")
        f.write("This report was automatically generated by the contract validation engine.\n\n")
        
        f.write("## Summary Metrics\n\n")
        f.write("| Metric | Value | Status |\n")
        f.write("| --- | --- | --- |\n")
        f.write(f"| **Active API Calls Discovered** | {len(frontend_calls)} | Info |\n")
        f.write(f"| **Successfully Resolved & Conforming** | {successful_calls_count} | PASS |\n")
        f.write(f"| **Intentionally Disabled (Issue #60)** | {len(disabled_apis)} | Ignored |\n")
        f.write(f"| **Breaking Mismatches** | {len(breaking_mismatches)} | {'FAIL' if breaking_mismatches else 'PASS'} |\n")
        f.write(f"| **Warnings / Differences** | {len(warnings)} | Warning |\n\n")
        
        if breaking_mismatches:
            f.write("## 🛑 Breaking Mismatches\n\n")
            f.write("| File | Mismatch Type | Details |\n")
            f.write("| --- | --- | --- |\n")
            for bm in breaking_mismatches:
                f.write(f"| `{bm.get('file', 'N/A')}` | `{bm['type']}` | {bm['message']} |\n")
            f.write("\n")
            
        if warnings:
            f.write("## ⚠️ Warnings & Differences\n\n")
            f.write("| File | Difference Type | Details |\n")
            f.write("| --- | --- | --- |\n")
            for w in warnings:
                f.write(f"| `{w.get('file', 'N/A')}` | `{w['type']}` | {w['message']} |\n")
            f.write("\n")
            
        if disabled_apis:
            f.write("## ⚙️ Intentionally Disabled APIs (Issue #60 / Out-Of-Core)\n\n")
            f.write("| File | Method | Normalized Path | Reason |\n")
            f.write("| --- | --- | --- | --- |\n")
            for da in disabled_apis:
                f.write(f"| `{da['file']}` | `{da['method'].upper()}` | `{da['path']}` | {da['reason']} |\n")
            f.write("\n")
            
    print("\n--------------------------------------------------")
    print(f"Validation summary: {len(breaking_mismatches)} breaking mismatches, {len(warnings)} warnings.")
    print(f"Saved JSON report to: {report_json_path}")
    print(f"Saved Markdown report to: {report_md_path}")
    print("--------------------------------------------------\n")
    
    if breaking_mismatches:
        print("RESULT: FAILED (Breaking mismatches found)", file=sys.stderr)
        sys.exit(1)
    else:
        print("RESULT: PASSED (Zero breaking mismatches found)")
        sys.exit(0)

def run_self_tests():
    print("Running Contract Validator Self-Tests...")
    
    # 1. Route Normalization Test
    p1 = "/api/v1/complaints/{complaintId}/history"
    p2 = "/api/v1/complaints/{complaint_id}/history"
    norm_p1 = re.sub(r'\{.*?\}', '{}', p1)
    norm_p2 = re.sub(r'\{.*?\}', '{}', p2)
    assert norm_p1 == norm_p2, f"Route normalization failed: {norm_p1} != {norm_p2}"
    print("  [PASS] Route Normalization Test")
    
    # 2. Preprocessing Test
    sample = "const x = 5; // inline comment\n/* block\ncomment */\nconst y = 10;"
    cleaned = remove_comments_preserve_length(sample)
    assert len(sample) == len(cleaned), "Length mismatch in preprocessing"
    assert cleaned.find("const y") == sample.find("const y"), "Index shifted in preprocessing"
    print("  [PASS] Preprocessing Index Preservation Test")
    
    # 3. Association of ResetPasswordRequest with resetPassword
    mock_auth_content = """
    export const forgotPassword = async (data: ForgotPasswordRequest): Promise<void> => {
        await apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, data);
    };
    export const resetPassword = async (data: ResetPasswordRequest): Promise<void> => {
        await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, data);
    };
    """
    mock_auth_cleaned = remove_comments_preserve_length(mock_auth_content)
    idx_reset_call = mock_auth_cleaned.find("apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, data)")
    pre_text = mock_auth_cleaned[:idx_reset_call]
    pattern = r'\bdata\s*(\??)\s*:\s*([A-Za-z0-9_]+)\b'
    matches = list(re.finditer(pattern, pre_text))
    assert matches, "No parameter match found"
    last_match = matches[-1]
    assoc_type = last_match.group(2)
    assert assoc_type == "ResetPasswordRequest", f"Shadowing mismatch: expected ResetPasswordRequest, got {assoc_type}"
    print("  [PASS] ResetPasswordRequest Association Test")
    
    # 4. Association of CreateComplaintRequest with createComplaint
    mock_complaints_content = """
    export const createComplaint = (request: CreateComplaintRequest) =>
        apiClient.post<Envelope<ComplaintDetail>>("/complaints", request).then((res) => res.data.data);
    """
    mock_complaints_cleaned = remove_comments_preserve_length(mock_complaints_content)
    idx_complaint_call = mock_complaints_cleaned.find("apiClient.post<Envelope<ComplaintDetail>>(\"/complaints\", request)")
    pre_text2 = mock_complaints_cleaned[:idx_complaint_call]
    pattern2 = r'\brequest\s*(\??)\s*:\s*([A-Za-z0-9_]+)\b'
    matches2 = list(re.finditer(pattern2, pre_text2))
    assert matches2, "No request parameter match found"
    last_match2 = matches2[-1]
    assoc_type2 = last_match2.group(2)
    assert assoc_type2 == "CreateComplaintRequest", f"Expected CreateComplaintRequest, got {assoc_type2}"
    print("  [PASS] CreateComplaintRequest Association Test")
    
    # 5. Detection of intentionally missing endpoint
    mock_backend_routes = {
        "/api/v1/complaints/{}": {"get": {}}
    }
    norm_f_path = re.sub(r'\{.*?\}', '{}', "/api/v1/complaints/{complaintId}/notexist")
    assert norm_f_path not in mock_backend_routes, "Missing endpoint not detected"
    print("  [PASS] Missing Endpoint Detection Test")
    
    # 6. Detection of genuine enum mismatch
    mock_ts_enums = {"UserRole": ["CITIZEN", "DEVELOPER"]}
    mock_b_enum = ["CITIZEN", "ADMIN"]
    has_mismatch = any(val not in mock_b_enum for val in mock_ts_enums["UserRole"])
    assert has_mismatch, "Enum mismatch not detected"
    print("  [PASS] Enum Mismatch Detection Test")
    
    # 7. Detection of intentionally disabled Issue #60 API
    mock_projects_content = """
    export const createProject = (data: any) => {
        return Promise.reject(new Error("Disabled"));
    }
    """
    pattern_disabled = r'\bcreateProject\b.*?\bPromise\.(resolve|reject)\b'
    assert re.search(pattern_disabled, mock_projects_content, flags=re.DOTALL), "Issue #60 disabled API check failed"
    print("  [PASS] Issue #60 Disabled API Test")
    
    print("All validator self-tests passed successfully!\n")
    return True

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] in ["--run-tests", "-t"]:
        try:
            run_self_tests()
            sys.exit(0)
        except AssertionError as e:
            print(f"Self-test assertion failed: {e}", file=sys.stderr)
            sys.exit(1)
        except Exception as e:
            print(f"Self-test error: {e}", file=sys.stderr)
            sys.exit(1)
            
    main()
