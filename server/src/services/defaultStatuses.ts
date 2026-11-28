// Default application status workflow, seeded for every new user.
// Users can add/rename/deactivate statuses later via Settings.
export const DEFAULT_STATUSES: { name: string; color: string }[] = [
  { name: "Interested", color: "#64748b" },
  { name: "Preparing to Apply", color: "#64748b" },
  { name: "Applied", color: "#2563eb" },
  { name: "Application Acknowledged", color: "#2563eb" },
  { name: "Recruiter Contacted", color: "#0891b2" },
  { name: "Screening Scheduled", color: "#7c3aed" },
  { name: "Screening Completed", color: "#7c3aed" },
  { name: "Technical Interview Scheduled", color: "#7c3aed" },
  { name: "Technical Interview Completed", color: "#7c3aed" },
  { name: "Managerial Interview Scheduled", color: "#7c3aed" },
  { name: "Managerial Interview Completed", color: "#7c3aed" },
  { name: "HR Interview Scheduled", color: "#7c3aed" },
  { name: "HR Interview Completed", color: "#7c3aed" },
  { name: "Assessment / Assignment", color: "#b45309" },
  { name: "Waiting for Feedback", color: "#b45309" },
  { name: "Offer Received", color: "#16a34a" },
  { name: "Offer Accepted", color: "#16a34a" },
  { name: "Offer Rejected", color: "#dc2626" },
  { name: "Rejected", color: "#dc2626" },
  { name: "Withdrawn", color: "#6b7280" },
  { name: "No Response", color: "#6b7280" },
  { name: "Position Closed", color: "#6b7280" },
];

export async function seedDefaultStatuses(userId: string, prisma: any) {
  await prisma.applicationStatusSetting.createMany({
    data: DEFAULT_STATUSES.map((s, idx) => ({
      userId,
      name: s.name,
      color: s.color,
      order: idx,
      isDefault: true,
    })),
    skipDuplicates: true,
  });
}
