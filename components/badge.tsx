import { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: "default" | "success" | "destructive" | "outline";
  className?: string;
}

export default function Badge({
  children,
  variant = "default",
  className = "",
}: Readonly<BadgeProps>) {
  const variantStyles = {
    default: "bg-primary/10 text-primary border-transparent",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-transparent",
    destructive: "bg-destructive/10 text-destructive border-transparent",
    outline: "text-foreground border-border",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
