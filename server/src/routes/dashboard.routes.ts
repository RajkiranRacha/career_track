import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
router.use(requireAuth);

const PRE_APPLICATION_STATUSES = ["Interested", "Preparing to Apply"];
const INTERVIEW_STATUSES = [
  "Screening Scheduled",
  "Technical Interview Scheduled",
  "Managerial Interview Scheduled",
  "HR Interview Scheduled",
];
const OFFER_STATUSES = ["Offer Received", "Offer Accepted"];
const TERMINAL_STATUSES = [...OFFER_STATUSES, "Offer Rejected", "Rejected", "Withdrawn", "No Response", "Position Closed"];
const REJECTED_STATUSES = ["Rejected", "Offer Rejected"];

// GET /api/dashboard - summary cards, pipeline, recent applications, upcoming activity
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;
    const where = { userId, isArchived: false };

    const [total, applied, inProgress, interviewsScheduled, offers, rejected, followUpsDue, pipeline, recent, upcomingInterviews, pendingFollowUps] =
      await Promise.all([
        prisma.jobApplication.count({ where }),
        prisma.jobApplication.count({ where: { ...where, currentStatus: { notIn: PRE_APPLICATION_STATUSES } } }),
        prisma.jobApplication.count({
          where: { ...where, currentStatus: { notIn: [...PRE_APPLICATION_STATUSES, ...TERMINAL_STATUSES] } },
        }),
        prisma.jobApplication.count({ where: { ...where, currentStatus: { in: INTERVIEW_STATUSES } } }),
        prisma.jobApplication.count({ where: { ...where, currentStatus: { in: OFFER_STATUSES } } }),
        prisma.jobApplication.count({ where: { ...where, currentStatus: { in: REJECTED_STATUSES } } }),
        prisma.followUp.count({ where: { status: "PENDING", followUpDate: { lte: new Date() }, application: { userId, isArchived: false } } }),
        prisma.jobApplication.groupBy({ by: ["currentStatus"], where, _count: { _all: true } }),
        prisma.jobApplication.findMany({
          where,
          orderBy: { updatedAt: "desc" },
          take: 8,
          include: { resumes: { include: { resume: true }, orderBy: { submittedAt: "desc" }, take: 1 }, followUps: { where: { status: "PENDING" }, orderBy: { followUpDate: "asc" }, take: 1 } },
        }),
        prisma.interview.findMany({
          where: { application: { userId, isArchived: false }, status: "SCHEDULED", interviewDate: { gte: new Date() } },
          orderBy: { interviewDate: "asc" },
          take: 5,
          include: { application: { select: { id: true, companyName: true, jobTitle: true } } },
        }),
        prisma.followUp.findMany({
          where: { status: "PENDING", application: { userId, isArchived: false } },
          orderBy: { followUpDate: "asc" },
          take: 5,
          include: { application: { select: { id: true, companyName: true, jobTitle: true } }, communication: true },
        }),
      ]);

    res.json({
      summary: {
        totalApplications: total,
        applied,
        inProgress,
        interviewsScheduled,
        offersReceived: offers,
        rejected,
        followUpsDue,
      },
      pipeline: pipeline.map((p) => ({ status: p.currentStatus, count: p._count._all })),
      recentApplications: recent,
      upcomingActivities: {
        interviews: upcomingInterviews,
        followUps: pendingFollowUps,
      },
    });
  })
);

export default router;
