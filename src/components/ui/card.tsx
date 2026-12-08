import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-qari",
        className
      )}
      {...props}
    />
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: "default" | "green" | "gold" | "orange";
}) {
  const toneRing =
    tone === "green"
      ? "bg-[var(--primary-soft)] text-[var(--primary-dark)]"
      : tone === "gold"
        ? "bg-[var(--gold-soft)] text-[var(--gold-dark)]"
        : tone === "orange"
          ? "bg-[#FDECE4] text-[#9E471C]"
          : "bg-[var(--surface-alt)] text-[var(--text)]";

  return (
    <Card className="p-5 flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
          {label}
        </p>
        <p className="mt-1.5 text-2xl font-bold text-[var(--text)]">{value}</p>
        {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
      </div>
      {icon && (
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", toneRing)}>
          {icon}
        </div>
      )}
    </Card>
  );
}

export function ProgressBar({
  value,
  max = 100,
  label,
}: {
  value: number;
  max?: number;
  label?: string;
}) {
  const pct = Math.min(100, Math.max(0, Math.round((value / (max || 1)) * 100)));
  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--text)]">
          <span>{label}</span>
          <span className="text-[var(--muted)]">{pct}%</span>
        </div>
      )}
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-alt)]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function NoticeBox({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: "info" | "success" | "warning" | "danger" | "gold";
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const styles = {
    info: "border-[var(--primary-light)]/30 bg-[var(--primary-soft)]/60 text-[var(--primary-dark)]",
    success: "border-[var(--success)]/30 bg-[var(--primary-soft)] text-[var(--primary-dark)]",
    warning: "border-[var(--warning)]/40 bg-[#FDECE4] text-[#7D3511]",
    danger: "border-[var(--danger)]/40 bg-[#FBEAEA] text-[#8B2525]",
    gold: "border-[var(--gold)]/50 bg-[var(--gold-soft)] text-[#5C441D]",
  }[variant];

  return (
    <div className={cn("rounded-[16px] border p-4 text-sm", styles, className)}>
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
