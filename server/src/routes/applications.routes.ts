import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/errors";
import { logActivity } from "../services/activityService";
import { getOwnedApplicationOrThrow } from "../services/applicationAccess";

const router = Router();
router.use(requireAuth);

const workModeEnum = z.enum(["REMOTE", "HYBRID", "ONSITE"]).nullable().optional();
const employmentTypeEnum = z.enum(["FULL_TIME", "CONTRACT", "INTERNSHIP", "PART_TIME"]).nullable().optional();
const sourceEnum = z
  .enum(["LINKEDIN", "NAUKRI", "INDEED", "COMPANY_CAREER_PAGE", "FOUNDIT", "REFERRAL", "GLASSDOOR", "OTHER"])
  .optional();
const priorityEnum = z.enum(["HIGH", "MEDIUM", "LOW"]).optional();

const applicationSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  jobTitle: z.string().min(1, "Job title is required"),
  jobDescription: z.string().optional().nullable(),
  jobRequisitionId: z.string().optional().nullable(),
  jobPostingUrl: z.string().url().optional().nullable().or(z.literal("")),
  jobLocation: z.string().optional().nullable(),
  workMode: workModeEnum,
  employmentType: employmentTypeEnum,
  experienceRequired: z.string().optional().nullable(),
  salaryRange: z.string().optional().nullable(),
  skillsRequired: z.string().optional().nullable(),

  applicationDate: z.coerce.date().optional().nullable(),
  source: sourceEnum,
  applicationUrl: z.string().url().optional().nullable().or(z.literal("")),
  priority: priorityEnum,
  notes: z.string().optional().nullable(),
  currentStatus: z.string().optional(),
});

const updateApplicationSchema = applicationSchema.partial();

const statusChangeSchema = z.object({
  newStatus: z.string().min(1),
  notes: z.string().optional().nullable(),
});

function sanitizeUrl(value?: string | null) {
  return value === "" ? null : value ?? undefined;
}

// GET /api/applications - search, filter, sort, paginate
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;
    const {
      search,
      status,
      source,
      workMode,
      priority,
      company,
      recruiterName,
      resumeId,
      dateFrom,
      dateTo,
      archived,
      sortBy = "updatedAt",
      sortOrder = "desc",
      page = "1",
      pageSize = "20",
    } = req.query as Record<string, string>;

    const where: Prisma.JobApplicationWhereInput = {
      userId,
      isArchived: archived === "true" ? true : archived === "false" ? false : undefined,
    };

    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: "insensitive" } },
        { jobTitle: { contains: search, mode: "insensitive" } },
        { skillsRequired: { contains: search, mode: "insensitive" } },
        { jobLocation: { contains: search, mode: "insensitive" } },
      ];
    }
    if (status) where.currentStatus = status;
    if (source) where.source = source as any;
    if (workMode) where.workMode = workMode as any;
    if (priority) where.priority = priority as any;
    if (company) where.companyName = { contains: company, mode: "insensitive" };
    if (dateFrom || dateTo) {
      where.applicationDate = {
        gte: dateFrom ? new Date(dateFrom) : undefined,
        lte: dateTo ? new Date(dateTo) : undefined,
      };
    }
    if (recruiterName) {
      where.contacts = {
        some: {
          OR: [
            { recruiterName: { contains: recruiterName, mode: "insensitive" } },
            { hiringManagerName: { contains: recruiterName, mode: "insensitive" } },
          ],
        },
      };
    }
    if (resumeId) {
      where.resumes = { some: { resumeId } };
    }

    const sortableFields = new Set(["applicationDate", "companyName", "updatedAt", "createdAt", "currentStatus"]);
    const orderField = sortableFields.has(sortBy) ? sortBy : "updatedAt";

    let orderBy: Prisma.JobApplicationOrderByWithRelationInput = { [orderField]: sortOrder === "asc" ? "asc" : "desc" };

    // Sort by upcoming follow-up requires a different approach; handle separately.
    if (sortBy === "nextFollowUp") {
      orderBy = { updatedAt: "desc" };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const size = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 20));

    const [items, total] = await Promise.all([
      prisma.jobApplication.findMany({
        where,
        orderBy,
        skip: (pageNum - 1) * size,
        take: size,
        include: {
          contacts: true,
          resumes: { include: { resume: true }, orderBy: { submittedAt: "desc" }, take: 1 },
          followUps: {
            where: { status: "PENDING" },
            orderBy: { followUpDate: "asc" },
            take: 1,
          },
        },
      }),
      prisma.jobApplication.count({ where }),
    ]);

    res.json({
      items,
      total,
      page: pageNum,
      pageSize: size,
      totalPages: Math.ceil(total / size),
    });
  })
);

// POST /api/applications
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;
    const data = applicationSchema.parse(req.body);

    const application = await prisma.jobApplication.create({
      data: {
        userId,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        jobDescription: data.jobDescription ?? undefined,
        jobRequisitionId: data.jobRequisitionId ?? undefined,
        jobPostingUrl: sanitizeUrl(data.jobPostingUrl),
        jobLocation: data.jobLocation ?? undefined,
        workMode: data.workMode ?? undefined,
        employmentType: data.employmentType ?? undefined,
        experienceRequired: data.experienceRequired ?? undefined,
        salaryRange: data.salaryRange ?? undefined,
        skillsRequired: data.skillsRequired ?? undefined,
        applicationDate: data.applicationDate ?? undefined,
        source: data.source ?? undefined,
        applicationUrl: sanitizeUrl(data.applicationUrl),
        priority: data.priority ?? undefined,
        notes: data.notes ?? undefined,
        currentStatus: data.currentStatus ?? "Interested",
      },
    });

    await prisma.applicationStatusHistory.create({
      data: { applicationId: application.id, previousStatus: null, newStatus: application.currentStatus },
    });
    await logActivity(application.id, "CREATED", `Application created for ${application.jobTitle} at ${application.companyName}`);

    res.status(201).json(application);
  })
);

// GET /api/applications/:id - full detail
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const application = await prisma.jobApplication.findFirst({
      where: { id: req.params.id, userId: req.userId! },
      include: {
        contacts: true,
        resumes: { include: { resume: true }, orderBy: { submittedAt: "desc" } },
        statusHistory: { orderBy: { changedAt: "desc" } },
        communications: { include: { contact: true, followUp: true }, orderBy: { communicationDate: "desc" } },
        followUps: { orderBy: { followUpDate: "desc" } },
        interviews: { orderBy: { interviewDate: "asc" } },
        activities: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!application) throw ApiError.notFound("Application not found");
    res.json(application);
  })
);

// PUT /api/applications/:id - update job/application info (not status)
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.id, req.userId!);
    const data = updateApplicationSchema.parse(req.body);

    const updated = await prisma.jobApplication.update({
      where: { id: req.params.id },
      data: {
        ...data,
        jobPostingUrl: sanitizeUrl(data.jobPostingUrl),
        applicationUrl: sanitizeUrl(data.applicationUrl),
        currentStatus: undefined, // status changes only via dedicated endpoint
      },
    });

    await logActivity(updated.id, "UPDATED", "Application details updated");
    res.json(updated);
  })
);

// PATCH /api/applications/:id/status
router.patch(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.id, req.userId!);
    const { newStatus, notes } = statusChangeSchema.parse(req.body);

    const updated = await prisma.jobApplication.update({
      where: { id: application.id },
      data: { currentStatus: newStatus },
    });

    await prisma.applicationStatusHistory.create({
      data: { applicationId: application.id, previousStatus: application.currentStatus, newStatus, notes: notes ?? undefined },
    });
    await logActivity(
      application.id,
      "STATUS_CHANGE",
      `Status changed from "${application.currentStatus}" to "${newStatus}"`,
      { previousStatus: application.currentStatus, newStatus }
    );

    res.json(updated);
  })
);

// PATCH /api/applications/:id/archive
router.patch(
  "/:id/archive",
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.id, req.userId!);
    const archived = Boolean(req.body?.isArchived);

    const updated = await prisma.jobApplication.update({
      where: { id: application.id },
      data: { isArchived: archived },
    });
    await logActivity(application.id, archived ? "ARCHIVED" : "UNARCHIVED", archived ? "Application archived" : "Application restored");
    res.json(updated);
  })
);

// DELETE /api/applications/:id
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.id, req.userId!);
    await prisma.jobApplication.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);

export default router;
