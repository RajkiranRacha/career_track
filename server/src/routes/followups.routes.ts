import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/errors";
import { logActivity } from "../services/activityService";

const router = Router();
router.use(requireAuth);

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function endOfToday() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

// GET /api/followups - overdue / due today / upcoming dashboard
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;

    const pending = await prisma.followUp.findMany({
      where: { status: "PENDING", application: { userId } },
      include: {
        application: {
          select: {
            id: true,
            companyName: true,
            jobTitle: true,
            currentStatus: true,
            contacts: { take: 1, orderBy: { createdAt: "desc" } },
          },
        },
        communication: true,
      },
      orderBy: { followUpDate: "asc" },
    });

    const today0 = startOfToday();
    const today1 = endOfToday();
    const now = new Date();

    const shape = (f: (typeof pending)[number]) => {
      const daysOverdue = Math.floor((now.getTime() - f.followUpDate.getTime()) / (1000 * 60 * 60 * 24));
      const contact = f.application.contacts[0];
      return {
        id: f.id,
        applicationId: f.application.id,
        companyName: f.application.companyName,
        jobTitle: f.application.jobTitle,
        currentStatus: f.application.currentStatus,
        recruiterName: contact?.recruiterName ?? contact?.hiringManagerName ?? null,
        lastCommunicationSummary: f.communication?.summary ?? null,
        expectedResponseDate: f.communication?.promisedUpdateDate ?? null,
        followUpDate: f.followUpDate,
        daysOverdue: daysOverdue > 0 ? daysOverdue : 0,
        notes: f.notes,
      };
    };

    const overdue = pending.filter((f) => f.followUpDate < today0).map(shape);
    const dueToday = pending.filter((f) => f.followUpDate >= today0 && f.followUpDate <= today1).map(shape);
    const upcoming = pending.filter((f) => f.followUpDate > today1).map(shape);

    res.json({ overdue, dueToday, upcoming, counts: { overdue: overdue.length, dueToday: dueToday.length, upcoming: upcoming.length } });
  })
);

// PATCH /api/followups/:id/complete
router.patch(
  "/:id/complete",
  asyncHandler(async (req, res) => {
    const followUp = await prisma.followUp.findFirst({
      where: { id: req.params.id, application: { userId: req.userId! } },
    });
    if (!followUp) throw ApiError.notFound("Follow-up not found");

    const updated = await prisma.followUp.update({
      where: { id: followUp.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
    await logActivity(followUp.applicationId, "FOLLOWUP_COMPLETED", "Follow-up marked as completed");
    res.json(updated);
  })
);

const rescheduleSchema = z.object({ followUpDate: z.coerce.date(), notes: z.string().optional().nullable() });

// PATCH /api/followups/:id/reschedule
router.patch(
  "/:id/reschedule",
  asyncHandler(async (req, res) => {
    const followUp = await prisma.followUp.findFirst({
      where: { id: req.params.id, application: { userId: req.userId! } },
    });
    if (!followUp) throw ApiError.notFound("Follow-up not found");

    const data = rescheduleSchema.parse(req.body);
    const updated = await prisma.followUp.update({
      where: { id: followUp.id },
      data: { followUpDate: data.followUpDate, notes: data.notes ?? followUp.notes, status: "PENDING" },
    });
    await logActivity(followUp.applicationId, "FOLLOWUP_RESCHEDULED", `Follow-up rescheduled to ${data.followUpDate.toDateString()}`);
    res.json(updated);
  })
);

// PUT /api/followups/:id/notes
router.put(
  "/:id/notes",
  asyncHandler(async (req, res) => {
    const followUp = await prisma.followUp.findFirst({
      where: { id: req.params.id, application: { userId: req.userId! } },
    });
    if (!followUp) throw ApiError.notFound("Follow-up not found");

    const notes = z.string().optional().nullable().parse(req.body?.notes);
    const updated = await prisma.followUp.update({ where: { id: followUp.id }, data: { notes: notes ?? undefined } });
    res.json(updated);
  })
);

export default router;
