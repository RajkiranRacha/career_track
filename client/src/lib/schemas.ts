import { z } from "zod";

const optionalUrl = z.union([z.literal(""), z.string().url("Enter a valid URL")]).optional();
const optionalEmail = z.union([z.literal(""), z.string().email("Enter a valid email")]).optional();

export const applicationFormSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  jobTitle: z.string().min(1, "Job title is required"),
  jobDescription: z.string().optional(),
  jobRequisitionId: z.string().optional(),
  jobPostingUrl: optionalUrl,
  jobLocation: z.string().optional(),
  workMode: z.enum(["REMOTE", "HYBRID", "ONSITE"]).optional(),
  employmentType: z.enum(["FULL_TIME", "CONTRACT", "INTERNSHIP", "PART_TIME"]).optional(),
  experienceRequired: z.string().optional(),
  salaryRange: z.string().optional(),
  skillsRequired: z.string().optional(),

  applicationDate: z.string().optional(),
  source: z.enum(["LINKEDIN", "NAUKRI", "INDEED", "COMPANY_CAREER_PAGE", "FOUNDIT", "REFERRAL", "GLASSDOOR", "OTHER"]),
  applicationUrl: optionalUrl,
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  notes: z.string().optional(),

  recruiterName: z.string().optional(),
  recruiterDesignation: z.string().optional(),
  hiringManagerName: z.string().optional(),
  hiringManagerDesignation: z.string().optional(),
  contactEmail: optionalEmail,
  contactMobile: z.string().optional(),
  contactLinkedin: optionalUrl,
});

export type ApplicationFormValues = z.infer<typeof applicationFormSchema>;

export const contactFormSchema = z.object({
  recruiterName: z.string().optional(),
  recruiterDesignation: z.string().optional(),
  hiringManagerName: z.string().optional(),
  hiringManagerDesignation: z.string().optional(),
  email: optionalEmail,
  mobileNumber: z.string().optional(),
  linkedinUrl: optionalUrl,
  otherContact: z.string().optional(),
});
export type ContactFormValues = z.infer<typeof contactFormSchema>;

export const communicationFormSchema = z.object({
  contactId: z.string().optional(),
  type: z.enum(["PHONE_CALL", "EMAIL", "LINKEDIN", "WHATSAPP", "SMS", "OTHER"]),
  communicationDate: z.string().min(1, "Date is required"),
  summary: z.string().min(1, "Summary is required"),
  recruiterUpdate: z.string().optional(),
  promisedUpdateDate: z.string().optional(),
  nextActionRequired: z.string().optional(),
  followUpDate: z.string().optional(),
  notes: z.string().optional(),
});
export type CommunicationFormValues = z.infer<typeof communicationFormSchema>;

export const interviewFormSchema = z.object({
  roundLabel: z.string().min(1, "Round label is required"),
  type: z.enum(["SCREENING", "TECHNICAL", "MANAGERIAL", "HR", "ASSESSMENT"]),
  interviewDate: z.string().min(1, "Date is required"),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  mode: z.enum(["ONLINE", "PHONE", "IN_PERSON"]),
  meetingLink: optionalUrl,
  interviewerName: z.string().optional(),
  interviewerEmail: optionalEmail,
  status: z.enum(["SCHEDULED", "COMPLETED", "RESCHEDULED", "CANCELLED"]),
  preparationNotes: z.string().optional(),
  questionsAsked: z.string().optional(),
  feedback: z.string().optional(),
  result: z.string().optional(),
});
export type InterviewFormValues = z.infer<typeof interviewFormSchema>;
