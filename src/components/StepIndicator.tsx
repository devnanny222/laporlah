import { Camera, Check, MapPin, Send } from 'lucide-react';

interface StepIndicatorProps {
  currentStep: 1 | 2 | 3;
  hasPhoto: boolean;
  hasLocation: boolean;
  hasResult: boolean;
}

export function StepIndicator({
  currentStep,
  hasPhoto,
  hasLocation,
  hasResult,
}: StepIndicatorProps) {
  const steps = [
    { number: 1, label: 'Snap', Icon: Camera, completed: hasPhoto },
    { number: 2, label: 'Pin', Icon: MapPin, completed: hasLocation },
    { number: 3, label: 'Send', Icon: Send, completed: hasResult },
  ] as const;

  return (
    <nav aria-label="Report progress" className="w-full">
      <ol className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:px-6">
        {steps.map((step, index) => {
          const isCurrent = currentStep === step.number;
          const isDone = step.completed && !isCurrent;
          const Icon = step.Icon;

          return (
            <li key={step.number} className="flex flex-1 items-center">
              <div
                aria-current={isCurrent ? 'step' : undefined}
                className="flex items-center gap-2.5"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors duration-200 ${
                    isCurrent
                      ? 'bg-gradient-to-br from-[#0D9488] to-[#10B981] text-white shadow-sm shadow-teal-600/20'
                      : isDone
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {isDone ? (
                    <Check className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
                  ) : (
                    <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  )}
                </span>
                <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      isCurrent
                        ? 'text-teal-700 dark:text-teal-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {step.number}
                  </span>
                  <span
                    className={`text-sm font-semibold tracking-tight ${
                      isCurrent
                        ? 'text-slate-900 dark:text-slate-50'
                        : isDone
                          ? 'text-slate-700 dark:text-slate-200'
                          : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              </div>

              {index < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`mx-3 h-px flex-1 transition-colors duration-200 ${
                    step.completed
                      ? 'bg-emerald-300 dark:bg-emerald-800'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
