import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { signToken } from "../utils/jwt";
import { ApiError } from "../utils/errors";
import { requireAuth } from "../middleware/auth";
import { seedDefaultStatuses } from "../services/defaultStatuses";

const router = Router();

const registerSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function userResponse(user: { id: string; email: string; name: string }) {
  return { id: user.id, email: user.email, name: user.name };
}

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw ApiError.conflict("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash },
    });

    await seedDefaultStatuses(user.id, prisma);
    await prisma.reminderSetting.create({ data: { userId: user.id } });

    const token = signToken({ userId: user.id, email: user.email });
    res.status(201).json({ token, user: userResponse(user) });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) throw ApiError.unauthorized("Invalid email or password");

    const matches = await bcrypt.compare(data.password, user.passwordHash);
    if (!matches) throw ApiError.unauthorized("Invalid email or password");

    const token = signToken({ userId: user.id, email: user.email });
    res.json({ token, user: userResponse(user) });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.userId! } });
    if (!user) throw ApiError.notFound("User not found");
    res.json({ user: userResponse(user) });
  })
);

export default router;
