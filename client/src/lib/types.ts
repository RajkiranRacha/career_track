export type WorkMode = "REMOTE" | "HYBRID" | "ONSITE";
export type EmploymentType = "FULL_TIME" | "CONTRACT" | "INTERNSHIP" | "PART_TIME";
export type ApplicationSource =
  | "LINKEDIN"
  | "NAUKRI"
  | "INDEED"
  | "COMPANY_CAREER_PAGE"
  | "FOUNDIT"
  | "REFERRAL"
  | "GLASSDOOR"
  | "OTHER";
export type Priority = "HIGH" | "MEDIUM" | "LOW";
export type CommunicationType = "PHONE_CALL" | "EMAIL" | "LINKEDIN" | "WHATSAPP" | "SMS" | "OTHER";
export type FollowUpStatus = "PENDING" | "COMPLETED" | "RESCHEDULED";
export type InterviewType = "SCREENING" | "TECHNICAL" | "MANAGERIAL" | "HR" | "ASSESSMENT";
export type InterviewMode = "ONLINE" | "PHONE" | "IN_PERSON";
export type InterviewStatus = "SCHEDULED" | "COMPLETED" | "RESCHEDULED" | "CANCELLED";
export type CalendarEventCategory = "INTERVIEW" | "FOLLOW_UP" | "CALLBACK" | "OTHER";

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Resume {
  id: string;
  userId: string;
  storedFileName: string;
  originalName: string;
  versionLabel: string | null;
  description: string | null;
  specialization: string | null;
  fileSize: number;
  mimeType: string;
  isArchived: boolean;
  uploadedAt: string;
  _count?: { applications: number };
}

export interface ApplicationResume {
  id: string;
  applicationId: string;
  resumeId: string;
  versionLabelSnapshot: string;
  submittedAt: string;
  note: string | null;
  resume: Resume;
}

export interface JobContact {
  id: string;
  applicationId: string;
  recruiterName: string | null;
  recruiterDesignation: string | null;
  hiringManagerName: string | null;
  hiringManagerDesignation: string | null;
  email: string | null;
  mobileNumber: string | null;
  linkedinUrl: string | null;
  otherContact: string | null;
  createdAt: string;
  application?: { id: string; companyName: string; jobTitle: string; currentStatus: string };
}

export interface ApplicationStatusHistory {
  id: string;
  applicationId: string;
  previousStatus: string | null;
  newStatus: string;
  changedAt: string;
  notes: string | null;
}

export interface ApplicationActivity {
  id: string;
  applicationId: string;
  type: string;
  description: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface Communication {
  id: string;
  applicationId: string;
  contactId: string | null;
  type: CommunicationType;
  communicationDate: string;
  summary: string;
  recruiterUpdate: string | null;
  promisedUpdateDate: string | null;
  nextActionRequired: string | null;
  notes: string | null;
  createdAt: string;
  contact?: JobContact | null;
  followUp?: FollowUp | null;
}

export interface FollowUp {
  id: string;
  applicationId: string;
  communicationId: string | null;
  followUpDate: string;
  status: FollowUpStatus;
  notes: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  roundLabel: string;
  type: InterviewType;
  interviewDate: string;
  startTime: string | null;
  endTime: string | null;
  mode: InterviewMode;
  meetingLink: string | null;
  interviewerName: string | null;
  interviewerEmail: string | null;
  status: InterviewStatus;
  preparationNotes: string | null;
  questionsAsked: string | null;
  feedback: string | null;
  result: string | null;
  createdAt: string;
  updatedAt: string;
  application?: { id: string; companyName: string; jobTitle: string };
}

export interface JobApplication {
  id: string;
  userId: string;
  companyName: string;
  jobTitle: string;
  jobDescription: string | null;
  jobRequisitionId: string | null;
  jobPostingUrl: string | null;
  jobLocation: string | null;
  workMode: WorkMode | null;
  employmentType: EmploymentType | null;
  experienceRequired: string | null;
  salaryRange: string | null;
  skillsRequired: string | null;
  applicationDate: string | null;
  source: ApplicationSource;
  applicationUrl: string | null;
  currentStatus: string;
  priority: Priority;
  notes: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  contacts?: JobContact[];
  resumes?: ApplicationResume[];
  statusHistory?: ApplicationStatusHistory[];
  communications?: Communication[];
  followUps?: FollowUp[];
  interviews?: Interview[];
  activities?: ApplicationActivity[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApplicationStatusSetting {
  id: string;
  userId: string;
  name: string;
  order: number;
  isDefault: boolean;
  isActive: boolean;
  color: string;
}

export interface ReminderSetting {
  id: string;
  userId: string;
  followUpReminderDays: number;
  interviewReminderHours: number;
  showOverdueBanner: boolean;
}

export interface CalendarEvent {
  id: string;
  category: CalendarEventCategory;
  title: string;
  date: string;
  applicationId: string | null;
  meta?: Record<string, unknown>;
}
