import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'

interface Step {
  id: string
  label: string
  description: string
}

interface StepProgressProps {
  steps: Step[]
  currentStep: number
  onStepClick?: (stepIndex: number) => void
}

export function StepProgress({ steps, currentStep, onStepClick }: StepProgressProps) {
  return (
    <div className="flex flex-col gap-1">
      {steps.map((step, index) => {
        const isCompleted = index < currentStep
        const isCurrent = index === currentStep
        const isFuture = index > currentStep
        const isClickable = isCompleted && onStepClick

        return (
          <div
            key={step.id}
            className={cn(
              "flex items-start gap-3 group/step",
              isClickable && "cursor-pointer"
            )}
            onClick={() => {
              if (isClickable) onStepClick(index)
            }}
          >
            {/* Step indicator */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-micro font-medium transition-all duration-300 shrink-0",
                  isCompleted && "bg-gradient-primary text-primary-foreground",
                  isCompleted && isClickable && "group-hover/step:ring-2 group-hover/step:ring-primary/30",
                  isCurrent && "bg-primary/10 text-primary border-2 border-primary",
                  isFuture && "bg-secondary text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    "w-0.5 h-8 mt-1 rounded-full transition-colors duration-300",
                    isCompleted ? "bg-primary" : "bg-border"
                  )}
                />
              )}
            </div>

            {/* Step label */}
            <div className="pt-1 pb-4">
              <p
                className={cn(
                  "text-sm font-medium transition-colors duration-300",
                  isCurrent && "text-foreground",
                  isCompleted && "text-foreground",
                  isCompleted && isClickable && "group-hover/step:text-primary",
                  isFuture && "text-muted-foreground"
                )}
              >
                {step.label}
                {isCompleted && isClickable && (
                  <span className="ml-1.5 text-micro text-primary opacity-0 group-hover/step:opacity-100 transition-opacity">
                    点击返回
                  </span>
                )}
              </p>
              {(isCurrent || (isCompleted && isClickable)) && (
                <p className="text-micro text-muted-foreground mt-0.5">
                  {step.description}
                </p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
