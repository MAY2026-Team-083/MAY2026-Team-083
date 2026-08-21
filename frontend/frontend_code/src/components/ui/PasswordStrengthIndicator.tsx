const TOP_PREDICTABLE_BASE_WORDS = [
  "password",
  "admin",
  "welcome",
  "qwerty",
  "iloveyou",
  "login",
  "master",
  "secret",
  "civicsaathi",
];

const COMMON_PREDICTABLE_PATTERNS = [
  "12345678",
  "123456789",
  "qwertyui",
  "qwertyuiop",
  "abcdefgh",
  "11111111",
  "00000000",
  "aaaaaaaa",
];

export interface PasswordStrengthResult {
  label: string;
  color: string;
  percent: number;
  isValid: boolean;
}

/**
 * Safely normalizes unambiguous leetspeak character substitutions
 * without corrupting digits or special punctuation symbols.
 */
function normalizeLeet(str: string): string {
  return str
    .toLowerCase()
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    .replace(/0/g, "o")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/7/g, "t");
}

/**
 * Finds the maximum contiguous ASCII sequential run (e.g. 1234, abcd, dcba, 4321) ignoring case.
 */
function getLongestContiguousRun(str: string): number {
  if (str.length < 2) return str.length;
  const lower = str.toLowerCase();
  let maxRun = 1;
  let currentRun = 1;
  let direction = 0; // 1 for ascending, -1 for descending

  for (let i = 0; i < lower.length - 1; i++) {
    const diff = lower.charCodeAt(i + 1) - lower.charCodeAt(i);
    if (diff === 1 || diff === -1) {
      if (direction === 0 || direction === diff) {
        direction = diff;
        currentRun += 1;
      } else {
        direction = diff;
        currentRun = 2;
      }
    } else {
      direction = 0;
      currentRun = 1;
    }
    if (currentRun > maxRun) {
      maxRun = currentRun;
    }
  }
  return maxRun;
}

/**
 * Evaluates password quality using general heuristics:
 * 1. Mandatory length check (minimum 8 characters)
 * 2. Character diversity (excluding whitespace from symbol bonus)
 * 3. Unique character ratio & repetition penalty
 * 4. Contiguous sequence run penalty
 * 5. Predictable word base & suffix penalty (capped at Fair for common bases)
 * 6. High quality classification for random, high-entropy, diverse passwords
 */
export function checkPasswordStrength(password: string): PasswordStrengthResult {
  if (!password) {
    return { label: "", color: "bg-slate-200 dark:bg-slate-700", percent: 0, isValid: false };
  }

  // 1. Mandatory Minimum Length Check
  const isValid = password.length >= 8;
  if (!isValid) {
    return {
      label: "Weak — easy to guess (< 8 characters)",
      color: "bg-red-500",
      percent: 25,
      isValid: false,
    };
  }

  const length = password.length;
  const lower = password.toLowerCase();
  const normalized = normalizeLeet(password);

  // 2. Evaluate Character Diversity (Excluding Whitespace from Symbol Bonus)
  let characterClassesCount = 0;
  if (/[a-z]/.test(password)) characterClassesCount += 1;
  if (/[A-Z]/.test(password)) characterClassesCount += 1;
  if (/[0-9]/.test(password)) characterClassesCount += 1;
  if (/[^A-Za-z0-9\s]/.test(password)) characterClassesCount += 1; // Non-whitespace symbols only

  // 3. Unique Character Ratio & Repetition Penalty (e.g. aaaaaaaa, 11111111)
  const uniqueCount = new Set(password).size;
  const uniqueRatio = uniqueCount / length;
  if (uniqueCount <= 2 || uniqueRatio < 0.35) {
    return {
      label: "Weak — easy to guess",
      color: "bg-red-500",
      percent: 25,
      isValid: true, // Valid for registration per policy (min 8 chars), but rated Weak
    };
  }

  // 4. Sequential Run Penalty (e.g. 12345678, abcdefgh, Abcdefgh, 123456789012)
  const maxRun = Math.max(getLongestContiguousRun(lower), getLongestContiguousRun(normalized));
  const isFullSequence = maxRun >= length || (maxRun >= 8 && (length <= 8 || maxRun / length >= 0.7));
  const isExactCommonPattern = COMMON_PREDICTABLE_PATTERNS.some(
    (p) => lower === p || normalized === p
  );

  if (isFullSequence || isExactCommonPattern) {
    return {
      label: "Weak — easy to guess",
      color: "bg-red-500",
      percent: 25,
      isValid: true,
    };
  }

  // 5. Predictable Word Base & Suffix Detection
  const baseAlpha = normalized.replace(/[\d\W_]+/g, "");

  const hasPredictableWordBase = TOP_PREDICTABLE_BASE_WORDS.some((base) => {
    return (
      lower.includes(base) ||
      normalized.includes(base) ||
      baseAlpha === base ||
      (baseAlpha.length >= 4 && baseAlpha.includes(base))
    );
  });

  if (hasPredictableWordBase) {
    if (lower === "password" || normalized === "password" || lower === "password123" || normalized === "password123") {
      return {
        label: "Weak — easy to guess",
        color: "bg-red-500",
        percent: 25,
        isValid: true,
      };
    }
    // Common bases with appended digits/symbols (e.g. Password123!, P@ssword123, Admin123!) are capped at Fair
    return {
      label: "Fair — meets minimum requirements",
      color: "bg-amber-500",
      percent: 50,
      isValid: true,
    };
  }

  // 6. Predictable Sequential Start Penalty (e.g. Abcdefg1)
  if (maxRun >= 6 && length <= 9 && characterClassesCount <= 3 && !/[^A-Za-z0-9\s]/.test(password)) {
    return {
      label: "Fair — meets minimum requirements",
      color: "bg-amber-500",
      percent: 50,
      isValid: true,
    };
  }

  // 7. Quality Tier Classification
  if (characterClassesCount <= 1 && length < 16) {
    return {
      label: "Fair — meets minimum requirements",
      color: "bg-amber-500",
      percent: 50,
      isValid: true,
    };
  }

  if (characterClassesCount <= 2 && length < 12) {
    return {
      label: "Fair — meets minimum requirements",
      color: "bg-amber-500",
      percent: 50,
      isValid: true,
    };
  }

  // Genuinely High Quality: >= 10 chars, >= 3 character classes, low sequential runs, high unique ratio
  if (characterClassesCount >= 3 && length >= 10 && maxRun < 5 && uniqueRatio >= 0.7) {
    return {
      label: "Strong — high-quality password",
      color: "bg-emerald-500",
      percent: 100,
      isValid: true,
    };
  }

  return {
    label: "Good — reasonably strong",
    color: "bg-blue-500",
    percent: 75,
    isValid: true,
  };
}

export function PasswordStrengthIndicator({ password }: { password: string }) {
  if (!password) return null;
  const strength = checkPasswordStrength(password);

  return (
    <div className="mt-1.5 space-y-1 animate-in fade-in duration-150">
      <div className="flex items-center justify-between text-body-xs font-bold">
        <span className="text-on-surface-variant text-[11px]">
          Password must be at least 8 characters.
        </span>
        <span
          className={`text-[11px] font-semibold ${
            strength.isValid ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
          }`}
        >
          {strength.label}
        </span>
      </div>
      <div className="h-1.5 w-full bg-surface-container-high dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${strength.color} transition-all duration-300 rounded-full`}
          style={{ width: `${strength.percent}%` }}
        />
      </div>
    </div>
  );
}
