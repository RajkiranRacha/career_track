import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedDefaultStatuses } from "../src/services/defaultStatuses";

const prisma = new PrismaClient();

const DEMO_EMAIL = "demo@careertrack.app";
const DEMO_PASSWORD = "Demo@12345";

async function main() {
  console.log("Seeding CareerTrack sample data...");

  // Clean slate for the demo user only, so re-running the seed is safe.
  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    await prisma.user.delete({ where: { id: existing.id } });
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await prisma.user.create({
    data: { name: "Racha Raj Kiran", email: DEMO_EMAIL, passwordHash },
  });
  await seedDefaultStatuses(user.id, prisma);
  await prisma.reminderSetting.create({ data: { userId: user.id } });

  // ---------------------------------------------------------------------
  // Resume library
  // ---------------------------------------------------------------------
  const resumeV1 = await prisma.resume.create({
    data: {
      userId: user.id,
      storedFileName: "placeholder-qa-v1.txt",
      originalName: "Racha_QA_Automation_Resume_V1.pdf",
      versionLabel: "QA Automation V1",
      description: "General QA automation resume, Selenium/Java focused.",
      specialization: "QA Automation, Selenium, Java",
      fileSize: 102400,
      mimeType: "application/pdf",
      uploadedAt: new Date("2026-08-01"),
    },
  });
  const resumeV2 = await prisma.resume.create({
    data: {
      userId: user.id,
      storedFileName: "placeholder-ai-qa-v2.txt",
      originalName: "AI_QA_Engineer_V2.pdf",
      versionLabel: "AI QA Engineer V2",
      description: "Tailored for AI/ML product QA roles.",
      specialization: "AI Testing, Python, Pytest",
      fileSize: 110592,
      mimeType: "application/pdf",
      uploadedAt: new Date("2026-09-10"),
    },
  });
  const resumeV3 = await prisma.resume.create({
    data: {
      userId: user.id,
      storedFileName: "placeholder-qa-v3.txt",
      originalName: "Racha_QA_Automation_Resume_V3.pdf",
      versionLabel: "QA Automation V3",
      description: "Updated with Playwright + CI/CD experience.",
      specialization: "QA Automation, Playwright, CI/CD",
      fileSize: 118784,
      mimeType: "application/pdf",
      uploadedAt: new Date("2026-10-15"),
    },
  });
  const resumeV4 = await prisma.resume.create({
    data: {
      userId: user.id,
      storedFileName: "placeholder-playwright-v4.txt",
      originalName: "Playwright_QA_Resume_V4.pdf",
      versionLabel: "Playwright SDET V4",
      description: "SDET-focused resume emphasizing framework design.",
      specialization: "SDET, Playwright, TypeScript",
      fileSize: 124000,
      mimeType: "application/pdf",
      uploadedAt: new Date("2026-11-05"),
    },
  });

  // ---------------------------------------------------------------------
  // Application 1: Tech Systems — Senior QA Automation Engineer (flagship example)
  // ---------------------------------------------------------------------
  const techSystemsApp = await prisma.jobApplication.create({
    data: {
      userId: user.id,
      companyName: "Tech Systems",
      jobTitle: "Senior QA Automation Engineer",
      jobDescription:
        "We are looking for a Senior QA Automation Engineer to design and maintain our end-to-end test automation framework using Playwright and TypeScript. Responsibilities include building CI/CD test pipelines, mentoring junior QA engineers, and collaborating with product and engineering to define quality gates for releases.",
      jobRequisitionId: "TS-QA-2026-102",
      jobPostingUrl: "https://techsystems.example.com/careers/TS-QA-2026-102",
      jobLocation: "Hyderabad, India",
      workMode: "HYBRID",
      employmentType: "FULL_TIME",
      experienceRequired: "5-8 years",
      salaryRange: "₹22L - ₹28L",
      skillsRequired: "Playwright, TypeScript, CI/CD, API Testing, Test Strategy",
      applicationDate: new Date("2026-10-18"),
      source: "LINKEDIN",
      applicationUrl: "https://linkedin.com/jobs/view/example-techsystems",
      currentStatus: "Technical Interview Scheduled",
      priority: "HIGH",
      notes: "Strong culture fit based on recruiter call. Prioritize prep for system design round.",
    },
  });

  await prisma.applicationStatusHistory.createMany({
    data: [
      { applicationId: techSystemsApp.id, previousStatus: null, newStatus: "Interested", changedAt: new Date("2026-10-15") },
      { applicationId: techSystemsApp.id, previousStatus: "Interested", newStatus: "Applied", changedAt: new Date("2026-10-18") },
      { applicationId: techSystemsApp.id, previousStatus: "Applied", newStatus: "Recruiter Contacted", changedAt: new Date("2026-10-22") },
      { applicationId: techSystemsApp.id, previousStatus: "Recruiter Contacted", newStatus: "Screening Scheduled", changedAt: new Date("2026-10-24") },
      { applicationId: techSystemsApp.id, previousStatus: "Screening Scheduled", newStatus: "Screening Completed", changedAt: new Date("2026-10-29") },
      {
        applicationId: techSystemsApp.id,
        previousStatus: "Screening Completed",
        newStatus: "Technical Interview Scheduled",
        changedAt: new Date("2026-11-20"),
        notes: "Recruiter confirmed technical round for Dec 3.",
      },
    ],
  });

  const techSystemsContact = await prisma.jobContact.create({
    data: {
      applicationId: techSystemsApp.id,
      recruiterName: "Rahul Sharma",
      recruiterDesignation: "Technical Recruiter",
      hiringManagerName: "Priya Reddy",
      hiringManagerDesignation: "QA Engineering Manager",
      email: "rahul.sharma@techsystems.example.com",
      mobileNumber: "+91 98765 43210",
      linkedinUrl: "https://linkedin.com/in/rahul-sharma-recruiter",
    },
  });

  await prisma.applicationResume.create({
    data: {
      applicationId: techSystemsApp.id,
      resumeId: resumeV3.id,
      versionLabelSnapshot: resumeV3.versionLabel!,
      submittedAt: new Date("2026-10-18"),
    },
  });

  const call1 = await prisma.communication.create({
    data: {
      applicationId: techSystemsApp.id,
      contactId: techSystemsContact.id,
      type: "PHONE_CALL",
      communicationDate: new Date("2026-10-22"),
      summary: "Recruiter called to confirm interest and walk through the role expectations.",
      recruiterUpdate: "Initial screening call to be scheduled within the week.",
      promisedUpdateDate: new Date("2026-10-27"),
      nextActionRequired: "Await screening call scheduling email.",
    },
  });
  await prisma.followUp.create({
    data: {
      applicationId: techSystemsApp.id,
      communicationId: call1.id,
      followUpDate: new Date("2026-10-27"),
      status: "COMPLETED",
      completedAt: new Date("2026-10-24"),
    },
  });

  const call2 = await prisma.communication.create({
    data: {
      applicationId: techSystemsApp.id,
      contactId: techSystemsContact.id,
      type: "PHONE_CALL",
      communicationDate: new Date("2026-11-20"),
      summary: "Recruiter informed me that the technical interview will be scheduled next week.",
      recruiterUpdate: "Technical round confirmed for Dec 3, 2026, 3:00 PM IST with the engineering lead.",
      promisedUpdateDate: new Date("2026-11-30"),
      nextActionRequired: "Confirm availability and prepare for system design + coding round.",
    },
  });
  await prisma.followUp.create({
    data: {
      applicationId: techSystemsApp.id,
      communicationId: call2.id,
      followUpDate: new Date("2026-12-01"),
      status: "PENDING",
      notes: "If no confirmation email by Dec 1, call Rahul directly.",
    },
  });

  await prisma.interview.create({
    data: {
      applicationId: techSystemsApp.id,
      roundLabel: "Round 1 - Technical (System Design + Coding)",
      type: "TECHNICAL",
      interviewDate: new Date("2026-12-03T15:00:00"),
      startTime: "15:00",
      endTime: "16:00",
      mode: "ONLINE",
      meetingLink: "https://meet.example.com/techsystems-round1",
      interviewerName: "Arjun Mehta",
      interviewerEmail: "arjun.mehta@techsystems.example.com",
      status: "SCHEDULED",
      preparationNotes: "Review Playwright framework design patterns, flaky-test mitigation strategies, and CI pipeline optimization.",
    },
  });

  await prisma.applicationActivity.createMany({
    data: [
      { applicationId: techSystemsApp.id, type: "CREATED", description: "Application created for Senior QA Automation Engineer at Tech Systems", createdAt: new Date("2026-10-15") },
      { applicationId: techSystemsApp.id, type: "RESUME_ATTACHED", description: "Resume attached: QA Automation V3", createdAt: new Date("2026-10-18") },
      { applicationId: techSystemsApp.id, type: "STATUS_CHANGE", description: 'Status changed from "Interested" to "Applied"', createdAt: new Date("2026-10-18") },
      { applicationId: techSystemsApp.id, type: "COMMUNICATION_ADDED", description: "Phone Call logged: Recruiter called to confirm interest", createdAt: new Date("2026-10-22") },
      { applicationId: techSystemsApp.id, type: "STATUS_CHANGE", description: 'Status changed from "Applied" to "Recruiter Contacted"', createdAt: new Date("2026-10-22") },
      { applicationId: techSystemsApp.id, type: "STATUS_CHANGE", description: 'Status changed from "Recruiter Contacted" to "Screening Scheduled"', createdAt: new Date("2026-10-24") },
      { applicationId: techSystemsApp.id, type: "STATUS_CHANGE", description: 'Status changed from "Screening Scheduled" to "Screening Completed"', createdAt: new Date("2026-10-29") },
      { applicationId: techSystemsApp.id, type: "COMMUNICATION_ADDED", description: "Phone Call logged: Technical interview being scheduled", createdAt: new Date("2026-11-20") },
      { applicationId: techSystemsApp.id, type: "FOLLOWUP_CREATED", description: "Follow-up scheduled for Tue Dec 01 2026", createdAt: new Date("2026-11-20") },
      { applicationId: techSystemsApp.id, type: "STATUS_CHANGE", description: 'Status changed from "Screening Completed" to "Technical Interview Scheduled"', createdAt: new Date("2026-11-20") },
      { applicationId: techSystemsApp.id, type: "INTERVIEW_SCHEDULED", description: "Technical interview (Round 1 - Technical) scheduled for Thu Dec 03 2026", createdAt: new Date("2026-11-20") },
    ],
  });

  // ---------------------------------------------------------------------
  // Application 2: Nimbus Cloud — overdue follow-up example
  // ---------------------------------------------------------------------
  const nimbusApp = await prisma.jobApplication.create({
    data: {
      userId: user.id,
      companyName: "Nimbus Cloud",
      jobTitle: "QA Automation Lead",
      jobDescription: "Lead a team of 4 QA engineers building a cloud-native test automation platform.",
      jobLocation: "Bengaluru, India",
      workMode: "REMOTE",
      employmentType: "FULL_TIME",
      experienceRequired: "7-10 years",
      salaryRange: "₹30L - ₹36L",
      skillsRequired: "Test Leadership, Cypress, Kubernetes, Python",
      applicationDate: new Date("2026-10-05"),
      source: "NAUKRI",
      currentStatus: "Waiting for Feedback",
      priority: "MEDIUM",
      notes: "Recruiter went quiet after the managerial round. Follow up is overdue.",
    },
  });
  await prisma.applicationStatusHistory.createMany({
    data: [
      { applicationId: nimbusApp.id, previousStatus: null, newStatus: "Applied", changedAt: new Date("2026-10-05") },
      { applicationId: nimbusApp.id, previousStatus: "Applied", newStatus: "Managerial Interview Completed", changedAt: new Date("2026-11-02") },
      { applicationId: nimbusApp.id, previousStatus: "Managerial Interview Completed", newStatus: "Waiting for Feedback", changedAt: new Date("2026-11-03") },
    ],
  });
  const nimbusContact = await prisma.jobContact.create({
    data: {
      applicationId: nimbusApp.id,
      recruiterName: "Sneha Iyer",
      recruiterDesignation: "Senior Talent Partner",
      email: "sneha.iyer@nimbuscloud.example.com",
      mobileNumber: "+91 90123 45678",
    },
  });
  await prisma.applicationResume.create({
    data: { applicationId: nimbusApp.id, resumeId: resumeV4.id, versionLabelSnapshot: resumeV4.versionLabel!, submittedAt: new Date("2026-10-05") },
  });
  const nimbusComm = await prisma.communication.create({
    data: {
      applicationId: nimbusApp.id,
      contactId: nimbusContact.id,
      type: "EMAIL",
      communicationDate: new Date("2026-11-03"),
      summary: "Thank-you email sent after managerial round; recruiter replied saying feedback would come by Nov 10.",
      recruiterUpdate: "Final decision expected by Nov 10, 2026.",
      promisedUpdateDate: new Date("2026-11-10"),
      nextActionRequired: "Follow up if no word by Nov 12.",
    },
  });
  await prisma.followUp.create({
    data: {
      applicationId: nimbusApp.id,
      communicationId: nimbusComm.id,
      followUpDate: new Date("2026-11-12"), // in the past relative to seed "today" -> overdue
      status: "PENDING",
      notes: "Recruiter has not responded. Consider a polite check-in email.",
    },
  });
  await prisma.interview.create({
    data: {
      applicationId: nimbusApp.id,
      roundLabel: "Round 2 - Managerial",
      type: "MANAGERIAL",
      interviewDate: new Date("2026-11-02T11:00:00"),
      mode: "ONLINE",
      status: "COMPLETED",
      feedback: "Positive conversation about team leadership approach.",
      result: "Awaiting decision",
    },
  });

  // ---------------------------------------------------------------------
  // Application 3: Orbit Retail — early stage / due-today follow-up
  // ---------------------------------------------------------------------
  const orbitApp = await prisma.jobApplication.create({
    data: {
      userId: user.id,
      companyName: "Orbit Retail",
      jobTitle: "SDET",
      jobLocation: "Pune, India",
      workMode: "ONSITE",
      employmentType: "FULL_TIME",
      experienceRequired: "4-6 years",
      skillsRequired: "Java, Selenium, REST Assured",
      applicationDate: new Date("2026-11-20"),
      source: "REFERRAL",
      currentStatus: "Recruiter Contacted",
      priority: "MEDIUM",
    },
  });
  await prisma.applicationStatusHistory.createMany({
    data: [
      { applicationId: orbitApp.id, previousStatus: null, newStatus: "Applied", changedAt: new Date("2026-11-20") },
      { applicationId: orbitApp.id, previousStatus: "Applied", newStatus: "Recruiter Contacted", changedAt: new Date("2026-11-24") },
    ],
  });
  const orbitContact = await prisma.jobContact.create({
    data: { applicationId: orbitApp.id, recruiterName: "Vikram Nair", email: "vikram.nair@orbitretail.example.com" },
  });
  const orbitComm = await prisma.communication.create({
    data: {
      applicationId: orbitApp.id,
      contactId: orbitContact.id,
      type: "LINKEDIN",
      communicationDate: new Date("2026-11-24"),
      summary: "Recruiter messaged on LinkedIn to confirm referral and ask for updated resume.",
      recruiterUpdate: "Will share screening call slots today.",
      nextActionRequired: "Send updated resume.",
    },
  });
  await prisma.followUp.create({
    data: {
      applicationId: orbitApp.id,
      communicationId: orbitComm.id,
      followUpDate: new Date(), // today -> "due today"
      status: "PENDING",
      notes: "Check if screening slots were shared.",
    },
  });

  // ---------------------------------------------------------------------
  // Application 4: Archived / rejected example
  // ---------------------------------------------------------------------
  const archivedApp = await prisma.jobApplication.create({
    data: {
      userId: user.id,
      companyName: "Vertex Analytics",
      jobTitle: "QA Engineer",
      jobLocation: "Remote",
      workMode: "REMOTE",
      employmentType: "CONTRACT",
      source: "INDEED",
      applicationDate: new Date("2026-09-01"),
      currentStatus: "Rejected",
      priority: "LOW",
      isArchived: true,
      notes: "Position was put on hold, then filled internally.",
    },
  });
  await prisma.applicationStatusHistory.createMany({
    data: [
      { applicationId: archivedApp.id, previousStatus: null, newStatus: "Applied", changedAt: new Date("2026-09-01") },
      { applicationId: archivedApp.id, previousStatus: "Applied", newStatus: "Rejected", changedAt: new Date("2026-09-20"), notes: "Position closed internally." },
    ],
  });

  console.log("Seed complete.");
  console.log(`Demo login -> email: ${DEMO_EMAIL}  password: ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
