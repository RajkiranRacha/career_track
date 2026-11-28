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

const contactSchema = z.object({
  recruiterName: z.string().optional().nullable(),
  recruiterDesignation: z.string().optional().nullable(),
  hiringManagerName: z.string().optional().nullable(),
  hiringManagerDesignation: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  mobileNumber: z.string().optional().nullable(),
  linkedinUrl: z.string().url().optional().nullable().or(z.literal("")),
  otherContact: z.string().optional().nullable(),
});

async function assertOwnedContact(contactId: string, applicationId: string) {
  const contact = await prisma.jobContact.findFirst({ where: { id: contactId, applicationId } });
  if (!contact) throw ApiError.notFound("Contact not found");
  return contact;
}

// GET /api/applications/:applicationId/contacts
router.get(
  "/",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const contacts = await prisma.jobContact.findMany({
      where: { applicationId: req.params.applicationId },
      orderBy: { createdAt: "desc" },
    });
    res.json(contacts);
  })
);

// POST /api/applications/:applicationId/contacts
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const application = await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    const data = contactSchema.parse(req.body);

    const contact = await prisma.jobContact.create({
      data: { ...data, email: data.email || null, linkedinUrl: data.linkedinUrl || null, applicationId: application.id },
    });
    await logActivity(application.id, "CONTACT_ADDED", `Contact added: ${contact.recruiterName ?? contact.hiringManagerName ?? "Unnamed"}`);
    res.status(201).json(contact);
  })
);

// PUT /api/applications/:applicationId/contacts/:contactId
router.put(
  "/:contactId",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    await assertOwnedContact(req.params.contactId, req.params.applicationId);
    const data = contactSchema.partial().parse(req.body);

    const updated = await prisma.jobContact.update({
      where: { id: req.params.contactId },
      data: { ...data, email: data.email === "" ? null : data.email, linkedinUrl: data.linkedinUrl === "" ? null : data.linkedinUrl },
    });
    res.json(updated);
  })
);

// DELETE /api/applications/:applicationId/contacts/:contactId
router.delete(
  "/:contactId",
  asyncHandler(async (req, res) => {
    await getOwnedApplicationOrThrow(req.params.applicationId, req.userId!);
    await assertOwnedContact(req.params.contactId, req.params.applicationId);
    await prisma.jobContact.delete({ where: { id: req.params.contactId } });
    res.status(204).send();
  })
);

export default router;
