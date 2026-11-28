import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
router.use(requireAuth);

// GET /api/interviews - all interviews across applications (for the Interviews page)
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { status } = req.query as Record<string, string>;
    const interviews = await prisma.interview.findMany({
      where: {
        application: { userId: req.userId! },
        status: status ? (status as any) : undefined,
      },
      include: { application: { select: { id: true, companyName: true, jobTitle: true } } },
      orderBy: { interviewDate: "asc" },
    });
    res.json(interviews);
  })
);

export default router;
