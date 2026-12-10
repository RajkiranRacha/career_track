import { Router } from "express";
import path from "path";
import { randomUUID } from "crypto";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/errors";
import { logActivity } from "../services/activityService";
import { getOwnedApplicationOrThrow } from "../services/applicationAccess";
import { resumeUpload } from "../middleware/upload";
import { resumeStorage } from "../services/storageService";

const router = Router({ mergeParams: true });
router.use(requireAuth);

const associateSchema = z.object({
  resumeId: z.string().min(1),
  note: z.string().optional().nullable(),
});

const uploadMetaSchema = z.object({
  versionLabel: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  specialization: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
});

// GET /api/applications/:applicationId/resumes - resumes submitted for this application
router.get(
  "/",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const usages = await prisma.applicationResume.findMany({
      where: { applicationId: req.params.applicationId },
      include: { resume: true },
      orderBy: { submittedAt: "desc" },
    });
    res.json(usages);
  })
);

// POST /api/applications/:applicationId/resumes - attach an existing library resume
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const data = associateSchema.parse(req.body);

    const resume = await prisma.resume.findFirst({ where: { id: data.resumeId, userId: req.userId! } });
    if (!resume) throw ApiError.notFound("Resume not found in your library");

    const association = await prisma.applicationResume.create({
      data: {
        applicationId: application.id,
        resumeId: resume.id,
        versionLabelSnapshot: resume.versionLabel ?? resume.originalName,
        note: data.note ?? undefined,
      },
      include: { resume: true },
    });

    await logActivity(application.id, "RESUME_ATTACHED", `Resume attached: ${association.versionLabelSnapshot}`);
    res.status(201).json(association);
  })
);

// POST /api/applications/:applicationId/resumes/upload - upload a brand new
// resume file and attach it to this application in a single step.
router.post(
  "/upload",
  resumeUpload.single("file"),
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    if (!req.file) throw ApiError.badRequest("A resume file (PDF or DOCX) is required");
    const data = uploadMetaSchema.parse(req.body);

    const storageKey = `${randomUUID()}${path.extname(req.file.originalname)}`;
    await resumeStorage.save(storageKey, req.file.buffer, req.file.mimetype);

    const resume = await prisma.resume.create({
      data: {
        userId: req.userId!,
        storedFileName: storageKey,
        originalName: req.file.originalname,
        versionLabel: data.versionLabel ?? req.file.originalname,
        description: data.description ?? undefined,
        specialization: data.specialization ?? undefined,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
      },
    });

    const association = await prisma.applicationResume.create({
      data: {
        applicationId: application.id,
        resumeId: resume.id,
        versionLabelSnapshot: resume.versionLabel ?? resume.originalName,
        note: data.note ?? undefined,
      },
      include: { resume: true },
    });

    await logActivity(application.id, "RESUME_ATTACHED", `Resume attached: ${association.versionLabelSnapshot}`);
    res.status(201).json(association);
  })
);

// DELETE /api/applications/:applicationId/resumes/:associationId - remove the
// link only; the resume file itself remains in the library untouched.
router.delete(
  "/:associationId",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const association = await prisma.applicationResume.findFirst({
      where: { id: req.params.associationId, applicationId: req.params.applicationId },
    });
    if (!association) throw ApiError.notFound("Resume association not found");

    await prisma.applicationResume.delete({ where: { id: association.id } });
    res.status(204).send();
  })
);

export default router;
