// Demo login page: lets a tester pick a role and drop straight into that role's
// dashboard without a real auth backend. Replace with the real email/password
// flow when the Authentication module branch lands.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/types/enums";

const DEMO_USERS: Record<UserRole, { fullName: string }> = {
  [UserRole.CITIZEN]:             { fullName: "Arjun Sharma" },
  [UserRole.DEPARTMENT_OFFICER]:  { fullName: "Rajesh Kumar" },
  [UserRole.EXECUTION_PROVIDER]:  { fullName: "R. Sharma" },
  [UserRole.GOVERNMENT_ANALYST]:  { fullName: "Priya Nair" },
};

export function LoginPage() {
  const { login } = useAuth();
  const navigate   = useNavigate();
  const [role, setRole] = useState<UserRole>(UserRole.CITIZEN);

  function handleLogin() {
    login("dev-token", "dev-refresh-token", {
      userId: 1,
      fullName: DEMO_USERS[role].fullName,
      email: "demo@civicsaathi.test",
      role,
      status: "ACTIVE",
    });
    navigate("/dashboard");
  }

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-card p-8 w-full max-w-sm space-y-4">
      <h1 className="text-title-md font-bold">Dev Login (temporary)</h1>
      <select
        className="w-full border border-outline-variant rounded-DEFAULT px-3 py-2"
        value={role}
        onChange={(e) => setRole(e.target.value as UserRole)}
      >
        {Object.values(UserRole).map((r) => (
          <option key={r} value={r}>{r}</option>
        ))}
      </select>
      <button
        className="w-full bg-primary text-on-primary rounded-DEFAULT py-2 font-semibold"
        onClick={handleLogin}
      >
        Log in as {role}
      </button>
    </div>
  );
}
