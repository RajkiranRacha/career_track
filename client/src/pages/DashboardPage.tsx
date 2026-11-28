import * as React from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  Send,
  TrendingUp,
  CalendarClock,
  Trophy,
  XCircle,
  BellRing,
  ArrowRight,
  FileText,
} from "lucide-react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatDate, formatDateTime } from "@/lib/format";
import { statusToBadgeVariant } from "@/lib/constants";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface DashboardData {
  summary: {
    totalApplications: number;
    applied: number;
    inProgress: number;
    interviewsScheduled: number;
    offersReceived: number;
    rejected: number;
    followUpsDue: number;
  };
  pipeline: { status: string; count: number }[];
  recentApplications: any[];
  upcomingActivities: {
    interviews: any[];
    followUps: any[];
  };
}

const SUMMARY_CARDS = [
  { key: "totalApplications", label: "Total Applications", icon: Briefcase, color: "text-primary" },
  { key: "applied", label: "Applied", icon: Send, color: "text-primary" },
  { key: "inProgress", label: "In Progress", icon: TrendingUp, color: "text-warning" },
  { key: "interviewsScheduled", label: "Interviews Scheduled", icon: CalendarClock, color: "text-primary" },
  { key: "offersReceived", label: "Offers Received", icon: Trophy, color: "text-success" },
  { key: "rejected", label: "Rejected", icon: XCircle, color: "text-destructive" },
  { key: "followUpsDue", label: "Follow-ups Due", icon: BellRing, color: "text-destructive" },
] as const;

export default function DashboardPage() {
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    api
      .get("/dashboard")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-20 text-center text-sm text-muted-foreground">Loading dashboard…</div>;
  }
  if (!data) {
    return <div className="py-20 text-center text-sm text-muted-foreground">Could not load dashboard data.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">An overview of your job search.</p>
        </div>
        <Button asChild>
          <Link to="/applications/new">+ Add Application</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
        {SUMMARY_CARDS.map((card) => (
          <Card key={card.key}>
            <CardContent className="p-4">
              <card.icon className={`h-4 w-4 ${card.color}`} />
              <p className="mt-2 text-2xl font-semibold tabular-nums">{data.summary[card.key as keyof typeof data.summary]}</p>
              <p className="text-xs text-muted-foreground">{card.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Application Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            {data.pipeline.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No applications yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.pipeline} layout="vertical" margin={{ left: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="status" width={160} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Activities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Interviews</p>
              {data.upcomingActivities.interviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">None scheduled.</p>
              ) : (
                <div className="space-y-2">
                  {data.upcomingActivities.interviews.map((i) => (
                    <Link
                      key={i.id}
                      to={`/applications/${i.application.id}`}
                      className="block rounded-md border border-border px-3 py-2 text-sm hover:bg-muted"
                    >
                      <p className="font-medium">{i.roundLabel}</p>
                      <p className="text-xs text-muted-foreground">
                        {i.application.companyName} · {formatDateTime(i.interviewDate)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Separator />
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Follow-ups &amp; Callbacks</p>
              {data.upcomingActivities.followUps.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing pending.</p>
              ) : (
                <div className="space-y-2">
                  {data.upcomingActivities.followUps.map((f) => (
                    <Link
                      key={f.id}
                      to={`/applications/${f.application.id}`}
                      className="block rounded-md border border-border px-3 py-2 text-sm hover:bg-muted"
                    >
                      <p className="font-medium">{f.application.companyName}</p>
                      <p className="text-xs text-muted-foreground">Follow up {formatDate(f.followUpDate)}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Recent Applications</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/applications">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {data.recentApplications.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No applications yet. Click "+ Add Application" to track your first one.
            </p>
          ) : (
            <div className="space-y-1">
              {data.recentApplications.map((app) => (
                <Link
                  key={app.id}
                  to={`/applications/${app.id}`}
                  className="flex flex-wrap items-center gap-3 rounded-md px-2 py-3 text-sm hover:bg-muted"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-secondary-foreground">
                    {app.companyName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{app.jobTitle}</p>
                    <p className="truncate text-xs text-muted-foreground">{app.companyName}</p>
                  </div>
                  <div className="hidden text-xs text-muted-foreground md:block">{formatDate(app.applicationDate)}</div>
                  <Badge variant={statusToBadgeVariant(app.currentStatus)}>{app.currentStatus}</Badge>
                  {app.followUps?.[0] && (
                    <span className="hidden text-xs text-muted-foreground lg:block">Follow up {formatDate(app.followUps[0].followUpDate)}</span>
                  )}
                  {app.resumes?.[0] && (
                    <span className="hidden items-center gap-1 text-xs text-muted-foreground xl:flex">
                      <FileText className="h-3 w-3" /> {app.resumes[0].resume.versionLabel}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
