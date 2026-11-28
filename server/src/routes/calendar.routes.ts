import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/errors";

const router = Router();
router.use(requireAuth);

const rangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

// GET /api/calendar - merges interviews, pending follow-ups, and custom events
// into one unified, color-coded event list. Nothing is duplicated in storage.
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;
    const { from, to } = rangeSchema.parse(req.query);
    const dateFilter = { gte: from, lte: to };

    const [interviews, followUps, customEvents] = await Promise.all([
      prisma.interview.findMany({
        where: { application: { userId }, interviewDate: from || to ? dateFilter : undefined },
        include: { application: { select: { id: true, companyName: true, jobTitle: true } } },
      }),
      prisma.followUp.findMany({
        where: { application: { userId }, status: "PENDING", followUpDate: from || to ? dateFilter : undefined },
        include: { application: { select: { id: true, companyName: true, jobTitle: true } } },
      }),
      prisma.calendarEvent.findMany({
        where: { eventDate: from || to ? dateFilter : undefined, userId },
      }),
    ]);

    const events = [
      ...interviews.map((i) => ({
        id: `interview-${i.id}`,
        category: "INTERVIEW" as const,
        title: `${i.roundLabel} — ${i.application.companyName}`,
        date: i.interviewDate,
        applicationId: i.application.id,
        meta: { company: i.application.companyName, jobTitle: i.application.jobTitle, status: i.status, mode: i.mode },
      })),
      ...followUps.map((f) => ({
        id: `followup-${f.id}`,
        category: "FOLLOW_UP" as const,
        title: `Follow-up — ${f.application.companyName}`,
        date: f.followUpDate,
        applicationId: f.application.id,
        meta: { company: f.application.companyName, jobTitle: f.application.jobTitle },
      })),
      ...customEvents.map((e) => ({
        id: `custom-${e.id}`,
        category: e.category,
        title: e.title,
        date: e.eventDate,
        applicationId: e.applicationId,
        meta: { notes: e.notes },
      })),
    ].sort((a, b) => a.date.getTime() - b.date.getTime());

    res.json(events);
  })
);

const customEventSchema = z.object({
  title: z.string().min(1),
  category: z.enum(["INTERVIEW", "FOLLOW_UP", "CALLBACK", "OTHER"]).optional(),
  eventDate: z.coerce.date(),
  notes: z.string().optional().nullable(),
  applicationId: z.string().optional().nullable(),
});

// POST /api/calendar - create a standalone reminder/event
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = customEventSchema.parse(req.body);

    if (data.applicationId) {
      const owned = await prisma.jobApplication.findFirst({ where: { id: data.applicationId, userId: req.userId! } });
      if (!owned) throw ApiError.notFound("Application not found");
    }

    const event = await prisma.calendarEvent.create({
      data: {
        userId: req.userId!,
        title: data.title,
        category: data.category ?? "OTHER",
        eventDate: data.eventDate,
        notes: data.notes ?? undefined,
        applicationId: data.applicationId ?? undefined,
      },
    });
    res.status(201).json(event);
  })
);

// DELETE /api/calendar/:id - remove a standalone event
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const event = await prisma.calendarEvent.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });
    if (!event) throw ApiError.notFound("Event not found");
    await prisma.calendarEvent.delete({ where: { id: event.id } });
    res.status(204).send();
  })
);

export default router;
