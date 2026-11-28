import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/errors";

const router = Router();
router.use(requireAuth);

// GET /api/settings/statuses
router.get(
  "/statuses",
  asyncHandler(async (req, res) => {
    const statuses = await prisma.applicationStatusSetting.findMany({
      where: { userId: req.userId! },
      orderBy: { order: "asc" },
    });
    res.json(statuses);
  })
);

const statusSchema = z.object({
  name: z.string().min(1).max(60),
  color: z.string().optional(),
});

// POST /api/settings/statuses - add a custom status
router.post(
  "/statuses",
  asyncHandler(async (req, res) => {
    const data = statusSchema.parse(req.body);
    const existing = await prisma.applicationStatusSetting.findUnique({
      where: { userId_name: { userId: req.userId!, name: data.name } },
    });
    if (existing) throw ApiError.conflict("A status with this name already exists");

    const maxOrder = await prisma.applicationStatusSetting.aggregate({
      where: { userId: req.userId! },
      _max: { order: true },
    });

    const status = await prisma.applicationStatusSetting.create({
      data: { userId: req.userId!, name: data.name, color: data.color ?? "#2563eb", order: (maxOrder._max.order ?? -1) + 1 },
    });
    res.status(201).json(status);
  })
);

// PUT /api/settings/statuses/:id - rename/recolor/reactivate a status
router.put(
  "/statuses/:id",
  asyncHandler(async (req, res) => {
    const status = await prisma.applicationStatusSetting.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!status) throw ApiError.notFound("Status not found");

    const data = z.object({ name: z.string().min(1).max(60).optional(), color: z.string().optional(), isActive: z.boolean().optional() }).parse(req.body);
    const updated = await prisma.applicationStatusSetting.update({ where: { id: status.id }, data });
    res.json(updated);
  })
);

// DELETE /api/settings/statuses/:id - deactivate (never hard-deleted; historical
// applications may still reference this status name)
router.delete(
  "/statuses/:id",
  asyncHandler(async (req, res) => {
    const status = await prisma.applicationStatusSetting.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!status) throw ApiError.notFound("Status not found");
    if (status.isDefault) throw ApiError.badRequest("Default statuses cannot be removed, only deactivated");

    await prisma.applicationStatusSetting.update({ where: { id: status.id }, data: { isActive: false } });
    res.status(204).send();
  })
);

// GET /api/settings/reminders
router.get(
  "/reminders",
  asyncHandler(async (req, res) => {
    const settings = await prisma.reminderSetting.findUnique({ where: { userId: req.userId! } });
    res.json(settings);
  })
);

const reminderSchema = z.object({
  followUpReminderDays: z.number().int().min(0).max(30).optional(),
  interviewReminderHours: z.number().int().min(0).max(168).optional(),
  showOverdueBanner: z.boolean().optional(),
});

// PUT /api/settings/reminders
router.put(
  "/reminders",
  asyncHandler(async (req, res) => {
    const data = reminderSchema.parse(req.body);
    const settings = await prisma.reminderSetting.upsert({
      where: { userId: req.userId! },
      update: data,
      create: { userId: req.userId!, ...data },
    });
    res.json(settings);
  })
);

export default router;
