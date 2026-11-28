export const SOURCE_LABELS: Record<string, string> = {
  LINKEDIN: "LinkedIn",
  NAUKRI: "Naukri",
  INDEED: "Indeed",
  COMPANY_CAREER_PAGE: "Company Career Page",
  FOUNDIT: "Foundit",
  REFERRAL: "Referral",
  GLASSDOOR: "Glassdoor",
  OTHER: "Other",
};

export const WORK_MODE_LABELS: Record<string, string> = {
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "On-site",
};

export const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  FULL_TIME: "Full-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  PART_TIME: "Part-time",
};

export const PRIORITY_LABELS: Record<string, string> = { HIGH: "High", MEDIUM: "Medium", LOW: "Low" };

export const PRIORITY_BADGE_VARIANT: Record<string, "destructive" | "warning" | "secondary"> = {
  HIGH: "destructive",
  MEDIUM: "warning",
  LOW: "secondary",
};

export const COMMUNICATION_TYPE_LABELS: Record<string, string> = {
  PHONE_CALL: "Phone Call",
  EMAIL: "Email",
  LINKEDIN: "LinkedIn",
  WHATSAPP: "WhatsApp",
  SMS: "SMS",
  OTHER: "Other",
};

export const INTERVIEW_TYPE_LABELS: Record<string, string> = {
  SCREENING: "Screening",
  TECHNICAL: "Technical",
  MANAGERIAL: "Managerial",
  HR: "HR",
  ASSESSMENT: "Assessment",
};

export const INTERVIEW_MODE_LABELS: Record<string, string> = {
  ONLINE: "Online",
  PHONE: "Phone",
  IN_PERSON: "In-person",
};

export const INTERVIEW_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  RESCHEDULED: "Rescheduled",
  CANCELLED: "Cancelled",
};

export function statusToBadgeVariant(status: string): "default" | "success" | "destructive" | "warning" | "secondary" {
  const lower = status.toLowerCase();
  if (lower.includes("offer")) return lower.includes("rejected") ? "destructive" : "success";
  if (lower.includes("rejected") || lower === "withdrawn" || lower === "position closed") return "destructive";
  if (lower.includes("interview") || lower.includes("screening") || lower.includes("assessment")) return "default";
  if (lower.includes("waiting") || lower === "no response") return "warning";
  return "secondary";
}
