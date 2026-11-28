import { prisma } from "../config/prisma";
import { ApiError } from "../utils/errors";

// Fetches an application and throws 404 if it doesn't exist or doesn't
// belong to the requesting user. Use this before mutating any nested
// resource (contacts, resumes, communications, interviews, follow-ups).
export async function getOwnedApplicationOrThrow(applicationId: string, userId: string) {
  const application = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
  });
  if (!application) {
    throw ApiError.notFound("Application not found");
  }
  return application;
}
