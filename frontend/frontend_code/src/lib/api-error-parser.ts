export interface ParsedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  status?: number;
  isNetworkError?: boolean;
}

function mapFieldName(locName: string): string {
  const map: Record<string, string> = {
    fullName: "fullName",
    full_name: "fullName",
    email: "email",
    phone: "phone",
    phoneNumber: "phone",
    phone_number: "phone",
    password: "password",
    confirmPassword: "confirmPassword",
    city: "city",
    state: "stateVal",
    stateVal: "stateVal",
    ward: "ward",
    address: "address",
    terms: "terms",
  };
  return map[locName] || locName;
}

export function parseApiError(err: any): ParsedApiError {
  // 1. Network / Connection Error
  if (!err || !err.response) {
    if (err?.code === "ECONNABORTED" || err?.message?.includes("timeout")) {
      return {
        message: "Request timed out. Please check your connection and try again.",
        fieldErrors: {},
        isNetworkError: true,
      };
    }
    return {
      message: "Unable to connect to CivicSaathi right now. Please check your connection and try again.",
      fieldErrors: {},
      isNetworkError: true,
    };
  }

  const status = err.response.status;
  const data = err.response.data;

  const fieldErrors: Record<string, string> = {};
  let mainMessage = "";

  // 2. Project Envelope Format: { error: { code, message, details } }
  if (data?.error?.message && typeof data.error.message === "string") {
    mainMessage = data.error.message;
    if (Array.isArray(data.error.details?.errors)) {
      for (const item of data.error.details.errors) {
        const fieldName = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : "";
        if (fieldName && item.msg) {
          const key = mapFieldName(String(fieldName));
          if (key) fieldErrors[key] = item.msg;
        }
      }
    }
  }

  // 3. FastAPI Standard Format: { detail: string | array }
  if (!mainMessage && data?.detail) {
    if (typeof data.detail === "string") {
      mainMessage = data.detail;
    } else if (Array.isArray(data.detail)) {
      const msgs: string[] = [];
      for (const item of data.detail) {
        const fieldName = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : "";
        const msg = item.msg || "Invalid value";
        if (fieldName) {
          const key = mapFieldName(String(fieldName));
          if (key) fieldErrors[key] = msg;
          msgs.push(`${key}: ${msg}`);
        } else {
          msgs.push(msg);
        }
      }
      mainMessage = msgs.length > 0 ? msgs.join("; ") : "Request validation failed.";
    }
  }

  // 4. Fallback status-code specific messages
  if (!mainMessage) {
    if (status === 409) {
      mainMessage = "An account with this email address is already registered.";
    } else if (status === 400 || status === 422) {
      mainMessage = "Please check your input details and try again.";
    } else if (status >= 500) {
      mainMessage = "We couldn't complete your registration right now. Please try again shortly.";
    } else {
      mainMessage = "Registration failed. Please try again.";
    }
  }

  // City ↔ State error location mapping
  if (
    mainMessage.includes("does not belong to") ||
    mainMessage.includes("not a recognized Indian city")
  ) {
    if (!fieldErrors.city) {
      fieldErrors.city = mainMessage;
    }
  }

  return {
    message: mainMessage,
    fieldErrors,
    status,
    isNetworkError: false,
  };
}
