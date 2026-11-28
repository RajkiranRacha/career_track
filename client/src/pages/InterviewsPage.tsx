import * as React from "react";
import { Link } from "react-router-dom";
import { Video, Phone, Building2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Interview } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INTERVIEW_MODE_LABELS, INTERVIEW_STATUS_LABELS, INTERVIEW_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

const MODE_ICONS: Record<string, React.ReactNode> = {
  ONLINE: <Video className="h-4 w-4" />,
  PHONE: <Phone className="h-4 w-4" />,
  IN_PERSON: <Building2 className="h-4 w-4" />,
};
const STATUS_VARIANT: Record<string, "default" | "success" | "destructive" | "warning" | "secondary"> = {
  SCHEDULED: "default",
  COMPLETED: "success",
  RESCHEDULED: "warning",
  CANCELLED: "destructive",
};

export default function InterviewsPage() {
  const [interviews, setInterviews] = React.useState<Interview[]>([]);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    setLoading(true);
    api
      .get("/interviews", { params: statusFilter !== "ALL" ? { status: statusFilter } : {} })
      .then((res) => setInterviews(res.data))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  const now = new Date();
  const upcoming = interviews.filter((i) => new Date(i.interviewDate) >= now && i.status === "SCHEDULED");
  const past = interviews.filter((i) => !(new Date(i.interviewDate) >= now && i.status === "SCHEDULED"));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Interviews</h1>
          <p className="text-sm text-muted-foreground">All interview rounds across your applications.</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            {Object.entries(INTERVIEW_STATUS_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">Loading interviews…</div>
      ) : interviews.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-sm text-muted-foreground">No interviews scheduled yet.</CardContent></Card>
      ) : (
        <>
          <Section title="Upcoming" rows={upcoming} />
          <Section title="Past / Other" rows={past} />
        </>
      )}
    </div>
  );
}

function Section({ title, rows }: { title: string; rows: Interview[] }) {
  if (rows.length === 0) return null;
  return (
    <div>
      <h2 className="mb-3 font-semibold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((iv) => (
          <Link key={iv.id} to={`/applications/${iv.application?.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-secondary-foreground">{MODE_ICONS[iv.mode]}</span>
                  <Badge variant={STATUS_VARIANT[iv.status]}>{INTERVIEW_STATUS_LABELS[iv.status]}</Badge>
                </div>
                <p className="font-medium">{iv.roundLabel}</p>
                <p className="text-xs text-muted-foreground">{iv.application?.companyName} · {iv.application?.jobTitle}</p>
                <p className="text-xs text-muted-foreground">{INTERVIEW_TYPE_LABELS[iv.type]} · {formatDateTime(iv.interviewDate)}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
