import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
router.use(requireAuth);

const rangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

const INTERVIEW_STATUSES = [
  "Screening Scheduled",
  "Screening Completed",
  "Technical Interview Scheduled",
  "Technical Interview Completed",
  "Managerial Interview Scheduled",
  "Managerial Interview Completed",
  "HR Interview Scheduled",
  "HR Interview Completed",
];
const OFFER_STATUSES = ["Offer Received", "Offer Accepted"];
const REJECTED_STATUSES = ["Rejected", "Offer Rejected"];

function weekKey(date: Date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 1 - dayNum);
  return d.toISOString().slice(0, 10);
}
function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// GET /api/analytics - job search analytics, optionally scoped to a date range
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.userId!;
    const { from, to } = rangeSchema.parse(req.query);

    const applications = await prisma.jobApplication.findMany({
      where: {
        userId,
        applicationDate: from || to ? { gte: from, lte: to } : undefined,
      },
      include: {
        statusHistory: { orderBy: { changedAt: "asc" } },
        communications: true,
        interviews: true,
      },
    });

    const byWeek: Record<string, number> = {};
    const byMonth: Record<string, number> = {};
    const byStatus: Record<string, number> = {};
    const bySource: Record<string, number> = {};
    const byCompany: Record<string, number> = {};
    const byRole: Record<string, number> = {};

    let interviewed = 0;
    let offered = 0;
    let rejected = 0;
    const responseTimes: number[] = [];
    const interviewToResultTimes: number[] = [];

    for (const app of applications) {
      const effectiveDate = app.applicationDate ?? app.createdAt;
      byWeek[weekKey(effectiveDate)] = (byWeek[weekKey(effectiveDate)] ?? 0) + 1;
      byMonth[monthKey(effectiveDate)] = (byMonth[monthKey(effectiveDate)] ?? 0) + 1;
      byStatus[app.currentStatus] = (byStatus[app.currentStatus] ?? 0) + 1;
      bySource[app.source] = (bySource[app.source] ?? 0) + 1;
      byCompany[app.companyName] = (byCompany[app.companyName] ?? 0) + 1;
      byRole[app.jobTitle] = (byRole[app.jobTitle] ?? 0) + 1;

      if (INTERVIEW_STATUSES.includes(app.currentStatus) || app.interviews.length > 0) interviewed += 1;
      if (OFFER_STATUSES.includes(app.currentStatus)) offered += 1;
      if (REJECTED_STATUSES.includes(app.currentStatus)) rejected += 1;

      // Average time between application and first recruiter response (first communication).
      if (app.applicationDate && app.communications.length > 0) {
        const firstComm = [...app.communications].sort((a, b) => a.communicationDate.getTime() - b.communicationDate.getTime())[0];
        responseTimes.push((firstComm.communicationDate.getTime() - app.applicationDate.getTime()) / (1000 * 60 * 60 * 24));
      }

      // Average time between a completed interview and its logged result/feedback.
      for (const interview of app.interviews) {
        if (interview.status === "COMPLETED" && interview.result) {
          interviewToResultTimes.push((interview.updatedAt.getTime() - interview.interviewDate.getTime()) / (1000 * 60 * 60 * 24));
        }
      }
    }

    const avg = (arr: number[]) => (arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)) : null);
    const totalApplied = applications.length;

    res.json({
      totalApplied,
      applicationsByWeek: Object.entries(byWeek).map(([week, count]) => ({ week, count })).sort((a, b) => a.week.localeCompare(b.week)),
      applicationsByMonth: Object.entries(byMonth).map(([month, count]) => ({ month, count })).sort((a, b) => a.month.localeCompare(b.month)),
      applicationsByStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
      applicationsBySource: Object.entries(bySource).map(([source, count]) => ({ source, count })),
      topCompanies: Object.entries(byCompany).map(([company, count]) => ({ company, count })).sort((a, b) => b.count - a.count).slice(0, 10),
      topRoles: Object.entries(byRole).map(([role, count]) => ({ role, count })).sort((a, b) => b.count - a.count).slice(0, 10),
      conversion: {
        applicationToInterviewRate: totalApplied ? Number(((interviewed / totalApplied) * 100).toFixed(1)) : 0,
        interviewToOfferRate: interviewed ? Number(((offered / interviewed) * 100).toFixed(1)) : 0,
        rejectionRate: totalApplied ? Number(((rejected / totalApplied) * 100).toFixed(1)) : 0,
        responseRate: totalApplied
          ? Number(((applications.filter((a) => a.communications.length > 0).length / totalApplied) * 100).toFixed(1))
          : 0,
      },
      averages: {
        daysToFirstResponse: avg(responseTimes),
        daysInterviewToResult: avg(interviewToResultTimes),
      },
    });
  })
);

export default router;
