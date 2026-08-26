import { useRouteError, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";

export function RouteErrorFallback() {
  const error = useRouteError();
  const navigate = useNavigate();

  console.error("Route error boundary caught error:", error);

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-on-surface">
      <div className="max-w-md w-full bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-8 shadow-xl text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-950/40 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          <span className="material-symbols-outlined text-[32px]">warning</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-on-surface">
            Unexpected Route Error
          </h1>
          <p className="text-body-sm text-on-surface-variant leading-relaxed">
            We ran into an unexpected issue while loading this page. Please try refreshing or return to your dashboard.
          </p>
          {Boolean(error && typeof error === "object" && "message" in (error as Record<string, unknown>)) && (
            <p className="text-xs font-mono text-red-400 bg-surface-container-low p-2 rounded border border-red-500/30 overflow-auto max-h-32 text-left">
              {String((error as Record<string, unknown>).message ?? "")}
            </p>
          )}

        </div>


        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto h-10 px-4 font-semibold"
          >
            Retry Page
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => navigate("/dashboard")}
            className="w-full sm:w-auto h-10 px-4 font-semibold bg-blue-600 hover:bg-blue-700 text-white"
          >
            Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
