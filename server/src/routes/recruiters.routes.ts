import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
router.use(requireAuth);

// GET /api/recruiters - aggregated contact directory across all applications
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { search } = req.query as Record<string, string>;

    const contacts = await prisma.jobContact.findMany({
      where: {
        application: { userId: req.userId! },
        ...(search
          ? {
              OR: [
                { recruiterName: { contains: search, mode: "insensitive" } },
                { hiringManagerName: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        application: { select: { id: true, companyName: true, jobTitle: true, currentStatus: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(contacts);
  })
);

export default router;
