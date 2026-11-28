import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

import authRoutes from "./routes/auth.routes";
import applicationRoutes from "./routes/applications.routes";
import contactRoutes from "./routes/contacts.routes";
import recruiterRoutes from "./routes/recruiters.routes";
import resumeRoutes from "./routes/resumes.routes";
import applicationResumeRoutes from "./routes/applicationResumes.routes";
import communicationRoutes from "./routes/communications.routes";
import followUpRoutes from "./routes/followups.routes";
import interviewRoutes from "./routes/interviews.routes";
import allInterviewRoutes from "./routes/allInterviews.routes";
import calendarRoutes from "./routes/calendar.routes";
import analyticsRoutes from "./routes/analytics.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import settingsRoutes from "./routes/settings.routes";
import notificationRoutes from "./routes/notifications.routes";

export const app = express();

app.use(
  cors({
    origin: env.clientOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/applications/:applicationId/contacts", contactRoutes);
app.use("/api/applications/:applicationId/resumes", applicationResumeRoutes);
app.use("/api/applications/:applicationId/communications", communicationRoutes);
app.use("/api/applications/:applicationId/interviews", interviewRoutes);
app.use("/api/recruiters", recruiterRoutes);
app.use("/api/resumes", resumeRoutes);
app.use("/api/followups", followUpRoutes);
app.use("/api/interviews", allInterviewRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
