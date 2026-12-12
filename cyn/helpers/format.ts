// Display helpers shared by every role's screens.

// "₦184,500". Non-numbers (missing data) show as ₦0.
export const naira = (amount: unknown): string => {
  const n = Number(amount);
  const safe = Number.isFinite(n) ? Math.round(n) : 0;
  return `₦${safe.toLocaleString("en-NG")}`;
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  payment_pending: "Awaiting payment",
  confirmed: "Confirmed",
  rescheduled: "Rescheduled",
  completed: "Completed",
  cancelled: "Cancelled",
  canceled: "Cancelled",
  packaged: "Packed",
  shipped: "In transit",
  delivered: "Delivered",
  successful: "Paid out",
  failed: "Failed",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
};

// "payment_pending" -> "Awaiting payment"; unknown codes become "Sentence case".
export const statusLabel = (status?: string | null): string => {
  if (!status) return "";
  const key = String(status).toLowerCase();
  if (STATUS_LABELS[key]) return STATUS_LABELS[key];
  const words = key.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
