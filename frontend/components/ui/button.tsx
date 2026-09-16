import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  children: ReactNode;
};

const variantStyles = {
  primary:
    "bg-indigo-600 text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500 focus:ring-indigo-500 active:scale-[0.98]",
  secondary:
    "border border-slate-700/80 bg-slate-800/80 text-slate-200 shadow-sm hover:bg-slate-700/80 hover:border-slate-600 focus:ring-indigo-500 active:scale-[0.98]",
  outline:
    "border border-indigo-500/50 text-indigo-300 hover:bg-indigo-950/40 hover:border-indigo-400 focus:ring-indigo-500 active:scale-[0.98]",
  ghost:
    "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 focus:ring-slate-500",
};

const sizeStyles = {
  sm: "px-3.5 py-1.5 text-xs gap-1.5",
  md: "px-5 py-2.5 text-sm gap-2",
  lg: "px-6 py-3 text-base gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`
        inline-flex items-center justify-center rounded-lg font-semibold
        transition-all duration-150
        focus:outline-none focus:ring-2 focus:ring-offset-2
        disabled:opacity-60 disabled:cursor-not-allowed
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
}
