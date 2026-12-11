import * as React from "react";
import { cn } from "../cn";
import { inputClasses } from "./inputClasses";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, rows = 3, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || props["aria-invalid"] ? true : undefined}
      className={cn(inputClasses.base, "pf-min-h-[2.5rem] pf-px-3 pf-py-2 pf-text-base pf-leading-relaxed md:pf-text-sm", className)}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";
