import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/errors";
import { logActivity } from "../services/activityService";
import { getOwnedApplicationOrThrow } from "../services/applicationAccess";

const router = Router({ mergeParams: true });
router.use(requireAuth);

const typeEnum = z.enum(["SCREENING", "TECHNICAL", "MANAGERIAL", "HR", "ASSESSMENT"]);
const modeEnum = z.enum(["ONLINE", "PHONE", "IN_PERSON"]);
const statusEnum = z.enum(["SCHEDULED", "COMPLETED", "RESCHEDULED", "CANCELLED"]);

const interviewSchema = z.object({
  roundLabel: z.string().min(1, "Round label is required"),
  type: typeEnum,
  interviewDate: z.coerce.date(),
  startTime: z.string().optional().nullable(),
  endTime: z.string().optional().nullable(),
  mode: modeEnum.optional(),
  meetingLink: z.string().url().optional().nullable().or(z.literal("")),
  interviewerName: z.string().optional().nullable(),
  interviewerEmail: z.string().email().optional().nullable().or(z.literal("")),
  status: statusEnum.optional(),
  preparationNotes: z.string().optional().nullable(),
  questionsAsked: z.string().optional().nullable(),
  feedback: z.string().optional().nullable(),
  result: z.string().optional().nullable(),
});

// GET /api/applications/:applicationId/interviews
router.get(
  "/",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const interviews = await prisma.interview.findMany({
      where: { applicationId: req.params.applicationId },
      orderBy: { interviewDate: "asc" },
    });
    res.json(interviews);
  })
);

// POST /api/applications/:applicationId/interviews
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const data = interviewSchema.parse(req.body);

    const interview = await prisma.interview.create({
      data: { ...data, applicationId: application.id, meetingLink: data.meetingLink || null, interviewerEmail: data.interviewerEmail || null },
    });

    await logActivity(
      application.id,
      "INTERVIEW_SCHEDULED",
      `${data.type.replace("_", " ")} interview (${data.roundLabel}) scheduled for ${data.interviewDate.toDateString()}`
    );
    res.status(201).json(interview);
  })
);

// PUT /api/applications/:applicationId/interviews/:id
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const existing = await prisma.interview.findFirst({ where: { id: req.params.id, applicationId: application.id } });
    if (!existing) throw ApiError.notFound("Interview not found");

    const data = interviewSchema.partial().parse(req.body);
    const updated = await prisma.interview.update({
      where: { id: existing.id },
      data: { ...data, meetingLink: data.meetingLink === "" ? null : data.meetingLink, interviewerEmail: data.interviewerEmail === "" ? null : data.interviewerEmail },
    });

    if (data.status && data.status !== existing.status) {
      await logActivity(application.id, "INTERVIEW_UPDATED", `Interview "${existing.roundLabel}" status changed to ${data.status}`);
    }
    res.json(updated);
  })
);

// DELETE /api/applications/:applicationId/interviews/:id
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const existing = await prisma.interview.findFirst({ where: { id: req.params.id, applicationId: application.id } });
    if (!existing) throw ApiError.notFound("Interview not found");

    await prisma.interview.delete({ where: { id: existing.id } });
    res.status(204).send();
  })
);

export default router;
