import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
router.use(requireAuth);

// GET /api/notifications - computed in-app alerts (no email/push; see README).
// Always reflects live data rather than a persisted, potentially stale table.
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;
    const settings = await prisma.reminderSetting.findUnique({ where: { userId } });
    const interviewReminderHours = settings?.interviewReminderHours ?? 24;

    const now = new Date();
    const interviewWindowEnd = new Date(now.getTime() + interviewReminderHours * 60 * 60 * 1000);

    const [overdueFollowUps, dueTodayFollowUps, upcomingInterviews] = await Promise.all([
      prisma.followUp.findMany({
        where: { status: "PENDING", followUpDate: { lt: new Date(now.toDateString()) }, application: { userId, isArchived: false } },
        include: { application: { select: { id: true, companyName: true, jobTitle: true } } },
      }),
      prisma.followUp.findMany({
        where: {
          status: "PENDING",
          followUpDate: { gte: new Date(now.toDateString()), lte: new Date(new Date(now.toDateString()).getTime() + 24 * 60 * 60 * 1000 - 1) },
          application: { userId, isArchived: false },
        },
        include: { application: { select: { id: true, companyName: true, jobTitle: true } } },
      }),
      prisma.interview.findMany({
        where: { status: "SCHEDULED", interviewDate: { gte: now, lte: interviewWindowEnd }, application: { userId, isArchived: false } },
        include: { application: { select: { id: true, companyName: true, jobTitle: true } } },
      }),
    ]);

    const notifications = [
      ...overdueFollowUps.map((f) => ({
        id: `overdue-${f.id}`,
        type: "FOLLOWUP_OVERDUE" as const,
        severity: "high" as const,
        message: `Follow-up with ${f.application.companyName} (${f.application.jobTitle}) is overdue`,
        applicationId: f.application.id,
        date: f.followUpDate,
      })),
      ...dueTodayFollowUps.map((f) => ({
        id: `due-${f.id}`,
        type: "FOLLOWUP_DUE_TODAY" as const,
        severity: "medium" as const,
        message: `Follow-up with ${f.application.companyName} (${f.application.jobTitle}) is due today`,
        applicationId: f.application.id,
        date: f.followUpDate,
      })),
      ...upcomingInterviews.map((i) => ({
        id: `interview-${i.id}`,
        type: "INTERVIEW_UPCOMING" as const,
        severity: "medium" as const,
        message: `${i.roundLabel} interview with ${i.application.companyName} is coming up`,
        applicationId: i.application.id,
        date: i.interviewDate,
      })),
    ].sort((a, b) => a.date.getTime() - b.date.getTime());

    res.json({ notifications, counts: { overdue: overdueFollowUps.length, dueToday: dueTodayFollowUps.length, upcomingInterviews: upcomingInterviews.length } });
  })
);

export default router;
