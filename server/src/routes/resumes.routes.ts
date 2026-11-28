import { Router } from "express";
import path from "path";
import fs from "fs";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/errors";
import { resumeUpload } from "../middleware/upload";
import { env } from "../config/env";

const router = Router();
router.use(requireAuth);

const metadataSchema = z.object({
  versionLabel: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  specialization: z.string().optional().nullable(),
});

// GET /api/resumes - resume library
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const includeArchived = req.query.includeArchived === "true";
    const resumes = await prisma.resume.findMany({
      where: { userId: req.userId!, isArchived: includeArchived ? undefined : false },
      orderBy: { uploadedAt: "desc" },
      include: { _count: { select: { applications: true } } },
    });
    res.json(resumes);
  })
);

// POST /api/resumes - upload a new resume into the library
router.post(
  "/",
  resumeUpload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw ApiError.badRequest("A resume file (PDF or DOCX) is required");
    const data = metadataSchema.parse(req.body);

    const resume = await prisma.resume.create({
      data: {
        userId: req.userId!,
        storedFileName: req.file.filename,
        originalName: req.file.originalname,
        versionLabel: data.versionLabel ?? req.file.originalname,
        description: data.description ?? undefined,
        specialization: data.specialization ?? undefined,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
      },
    });
    res.status(201).json(resume);
  })
);

// PUT /api/resumes/:id - rename / update metadata (file itself is immutable)
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!resume) throw ApiError.notFound("Resume not found");

    const data = metadataSchema.partial().parse(req.body);
    const updated = await prisma.resume.update({ where: { id: resume.id }, data });
    res.json(updated);
  })
);

// GET /api/resumes/:id/applications - which applications used this resume
router.get(
  "/:id/applications",
  asyncHandler(async (req, res) => {
    const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!resume) throw ApiError.notFound("Resume not found");

    const usages = await prisma.applicationResume.findMany({
      where: { resumeId: resume.id },
      include: { application: { select: { id: true, companyName: true, jobTitle: true, currentStatus: true } } },
      orderBy: { submittedAt: "desc" },
    });
    res.json(usages);
  })
);

// GET /api/resumes/:id/file - stream the file for preview/download (owner only)
router.get(
  "/:id/file",
  asyncHandler(async (req, res) => {
    const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!resume) throw ApiError.notFound("Resume not found");

    const filePath = path.join(env.uploadsDir, resume.storedFileName);
    if (!fs.existsSync(filePath)) throw ApiError.notFound("Resume file is missing from storage");

    const disposition = req.query.download === "true" ? "attachment" : "inline";
    res.setHeader("Content-Type", resume.mimeType);
    res.setHeader("Content-Disposition", `${disposition}; filename="${encodeURIComponent(resume.originalName)}"`);
    fs.createReadStream(filePath).pipe(res);
  })
);

// DELETE /api/resumes/:id - soft-delete from active library; file & historical
// associations with applications are preserved permanently.
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!resume) throw ApiError.notFound("Resume not found");

    const usageCount = await prisma.applicationResume.count({ where: { resumeId: resume.id } });

    if (usageCount === 0) {
      // Never used by any application — safe to remove the file entirely.
      const filePath = path.join(env.uploadsDir, resume.storedFileName);
      await prisma.resume.delete({ where: { id: resume.id } });
      fs.promises.unlink(filePath).catch(() => undefined);
      return res.status(204).send();
    }

    // Referenced by at least one application's history — soft delete only.
    await prisma.resume.update({ where: { id: resume.id }, data: { isArchived: true } });
    res.status(200).json({ message: "Resume is used by past applications and was archived, not deleted." });
  })
);

export default router;
