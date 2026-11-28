import { prisma } from "../config/prisma";

export type ActivityType =
  | "CREATED"
  | "UPDATED"
  | "STATUS_CHANGE"
  | "RESUME_ATTACHED"
  | "CONTACT_ADDED"
  | "COMMUNICATION_ADDED"
  | "FOLLOWUP_CREATED"
  | "FOLLOWUP_COMPLETED"
  | "FOLLOWUP_RESCHEDULED"
  | "INTERVIEW_SCHEDULED"
  | "INTERVIEW_UPDATED"
  | "ARCHIVED"
  | "UNARCHIVED"
  | "NOTE";

export async function logActivity(
  applicationId: string,
  type: ActivityType,
  description: string,
  metadata?: Record<string, unknown>
) {
  return prisma.applicationActivity.create({
    data: { applicationId, type, description, metadata: metadata as any },
  });
}
