import { cn } from "@/lib/utils";

interface FieldErrorProps {
  message?: string | null;
  className?: string;
}

/**
 * Renders a concise inline validation error message below a form control.
 */
export function FieldError({ message, className }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p role="alert" className={cn("text-xs text-destructive font-medium mt-1", className)}>
      {message}
    </p>
  );
}

/**
 * Returns error-state border/ring classes when a field has a validation error.
 */
export function errorInputClass(hasError: boolean, baseClass = ""): string {
  return cn(
    baseClass,
    hasError && "border-destructive focus-visible:ring-destructive"
  );
}
