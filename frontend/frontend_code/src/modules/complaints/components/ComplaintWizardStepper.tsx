interface StepperStep {
  number: number;
  label: string;
}

interface ComplaintWizardStepperProps {
  currentStep: number;
  steps: StepperStep[];
  onStepClick?: (stepNumber: number) => void;
}

export function ComplaintWizardStepper({ currentStep, steps, onStepClick }: ComplaintWizardStepperProps) {
  return (
    <div className="w-full py-4" aria-label="Grievance submission progress">
      <div className="flex items-center justify-between max-w-xl mx-auto relative">
        {/* Connecting Line Background */}
        <div
          className="absolute top-4 left-6 right-6 h-0.5 bg-outline-variant/40 -z-0"
          aria-hidden="true"
        />

        {steps.map((step) => {
          const isCompleted = step.number < currentStep;
          const isActive = step.number === currentStep;

          return (
            <button
              key={step.number}
              type="button"
              onClick={() => onStepClick?.(step.number)}
              disabled={step.number > currentStep && !isCompleted}
              className="relative z-10 flex flex-col items-center group disabled:cursor-not-allowed"
            >
              {/* Step Circle */}
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-body-sm transition-all ${
                  isCompleted
                    ? "bg-blue-600 text-white shadow-sm"
                    : isActive
                    ? "bg-blue-600 text-white ring-4 ring-blue-100 shadow-md"
                    : "bg-surface border-2 border-outline-variant/60 text-on-surface-variant/50"
                }`}
              >
                {isCompleted ? (
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    check
                  </span>
                ) : (
                  step.number
                )}
              </div>

              {/* Step Label */}
              <span
                className={`text-body-sm font-semibold mt-2 transition-colors ${
                  isActive
                    ? "text-blue-600 font-bold"
                    : isCompleted
                    ? "text-on-surface font-semibold"
                    : "text-on-surface-variant/60"
                }`}
              >
                {step.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
