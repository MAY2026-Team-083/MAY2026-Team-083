export function checkPasswordStrength(password: string): { label: string; color: string; percent: number; isValid: boolean } {
  if (!password) return { label: "", color: "bg-slate-200 dark:bg-slate-700", percent: 0, isValid: false };
  if (password.length < 8) {
    return { label: "Weak / Invalid (<8 chars)", color: "bg-red-500", percent: 25, isValid: false };
  }

  let score = 1; // Base 1 for >= 8 chars
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score === 1) return { label: "Valid / Basic (8+ chars)", color: "bg-amber-500", percent: 50, isValid: true };
  if (score === 2) return { label: "Good (8+ chars & mixed types)", color: "bg-blue-500", percent: 75, isValid: true };
  return { label: "Strong (8+ chars & complex)", color: "bg-emerald-500", percent: 100, isValid: true };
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
        <span className={`text-[11px] ${strength.isValid ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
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
