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

const typeEnum = z.enum(["PHONE_CALL", "EMAIL", "LINKEDIN", "WHATSAPP", "SMS", "OTHER"]);

const communicationSchema = z.object({
  contactId: z.string().optional().nullable(),
  type: typeEnum,
  communicationDate: z.coerce.date(),
  summary: z.string().min(1, "Summary is required"),
  recruiterUpdate: z.string().optional().nullable(),
  promisedUpdateDate: z.coerce.date().optional().nullable(),
  nextActionRequired: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  followUpDate: z.coerce.date().optional().nullable(),
});

// GET /api/applications/:applicationId/communications
router.get(
  "/",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const communications = await prisma.communication.findMany({
      where: { applicationId: req.params.applicationId },
      include: { contact: true, followUp: true },
      orderBy: { communicationDate: "desc" },
    });
    res.json(communications);
  })
);

// POST /api/applications/:applicationId/communications
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const data = communicationSchema.parse(req.body);

    const communication = await prisma.communication.create({
      data: {
        applicationId: application.id,
        contactId: data.contactId ?? undefined,
        type: data.type,
        communicationDate: data.communicationDate,
        summary: data.summary,
        recruiterUpdate: data.recruiterUpdate ?? undefined,
        promisedUpdateDate: data.promisedUpdateDate ?? undefined,
        nextActionRequired: data.nextActionRequired ?? undefined,
        notes: data.notes ?? undefined,
      },
    });

    await logActivity(application.id, "COMMUNICATION_ADDED", `${data.type.replace("_", " ")} logged: ${data.summary.slice(0, 80)}`);

    let followUp = null;
    if (data.followUpDate) {
      followUp = await prisma.followUp.create({
        data: {
          applicationId: application.id,
          communicationId: communication.id,
          followUpDate: data.followUpDate,
          notes: data.nextActionRequired ?? undefined,
        },
      });
      await logActivity(application.id, "FOLLOWUP_CREATED", `Follow-up scheduled for ${data.followUpDate.toDateString()}`);
    }

    const full = await prisma.communication.findUnique({
      where: { id: communication.id },
      include: { contact: true, followUp: true },
    });
    res.status(201).json(full);
  })
);

// PUT /api/applications/:applicationId/communications/:id
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const existing = await prisma.communication.findFirst({ where: { id: req.params.id, applicationId: req.params.applicationId } });
    if (!existing) throw ApiError.notFound("Communication not found");

    const data = communicationSchema.partial().parse(req.body);
    const { followUpDate, ...rest } = data;

    const updated = await prisma.communication.update({
      where: { id: existing.id },
      data: { ...rest, contactId: data.contactId ?? undefined },
      include: { contact: true, followUp: true },
    });

    res.json(updated);
  })
);

// DELETE /api/applications/:applicationId/communications/:id
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const existing = await prisma.communication.findFirst({ where: { id: req.params.id, applicationId: req.params.applicationId } });
    if (!existing) throw ApiError.notFound("Communication not found");

    await prisma.communication.delete({ where: { id: existing.id } });
    res.status(204).send();
  })
);

export default router;
