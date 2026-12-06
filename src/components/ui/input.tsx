import * as React from "react";
import { cn } from "@/lib/utils/cn";

export const inputStyles =
  "w-full rounded-lg border border-[#D2CBC0] bg-white px-3.5 py-2.5 text-sm text-[#141C24] placeholder:text-[#6E7885] transition-colors focus:border-[#1B5E42] focus:outline-none focus:ring-2 focus:ring-[#1B5E42]/15 disabled:bg-[#F3EFE9] disabled:text-[#6E7885]";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(inputStyles, className)} {...props} />
));
Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select ref={ref} className={cn(inputStyles, className)} {...props}>
    {children}
  </select>
));
Select.displayName = "Select";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(inputStyles, "min-h-[96px] resize-y", className)}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export function FieldLabel({
  htmlFor,
  children,
  optional,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  optional?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[#4A5562]"
    >
      <span>{children}</span>
      {optional && <span className="font-normal normal-case text-[#6E7885]">Optional</span>}
    </label>
  );
}
