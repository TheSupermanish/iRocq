"use client";

interface Step {
  label: string;
  description: string;
}

interface StepProgressProps {
  steps: Step[];
  currentStep: number;
}

export default function StepProgress({ steps, currentStep }: StepProgressProps) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {steps.map((step, index) => {
        const isActive = index === currentStep;
        const isCompleted = index < currentStep;

        return (
          <div key={step.label} className="flex items-center gap-2 flex-1">
            <div className="flex items-center gap-3 flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                  isCompleted
                    ? "bg-risk-a text-white"
                    : isActive
                    ? "bg-primary text-white"
                    : "bg-surface-overlay text-text-muted border border-border"
                }`}
              >
                {isCompleted ? (
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
              <div className="min-w-0">
                <p
                  className={`text-sm font-medium ${
                    isActive ? "text-text" : "text-text-muted"
                  }`}
                >
                  {step.label}
                </p>
                <p className="text-xs text-text-muted/60 hidden sm:block">
                  {step.description}
                </p>
              </div>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`h-px flex-1 min-w-8 ${
                  isCompleted ? "bg-risk-a" : "bg-border"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
