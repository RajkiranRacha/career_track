import * as React from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Clock, CalendarCheck, CheckCircle2, ExternalLink } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";

interface FollowUpRow {
  id: string;
  applicationId: string;
  companyName: string;
  jobTitle: string;
  currentStatus: string;
  recruiterName: string | null;
  lastCommunicationSummary: string | null;
  expectedResponseDate: string | null;
  followUpDate: string;
  daysOverdue: number;
  notes: string | null;
}

interface FollowUpData {
  overdue: FollowUpRow[];
  dueToday: FollowUpRow[];
  upcoming: FollowUpRow[];
  counts: { overdue: number; dueToday: number; upcoming: number };
}

function FollowUpCard({ row, onComplete, onReschedule }: { row: FollowUpRow; onComplete: () => void; onReschedule: () => void }) {
  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link to={`/applications/${row.applicationId}`} className="font-medium hover:underline">{row.jobTitle}</Link>
            <p className="text-xs text-muted-foreground">{row.companyName}{row.recruiterName ? ` · ${row.recruiterName}` : ""}</p>
          </div>
          {row.daysOverdue > 0 && (
            <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
              {row.daysOverdue} day{row.daysOverdue === 1 ? "" : "s"} overdue
            </span>
          )}
        </div>
        {row.lastCommunicationSummary && <p className="text-sm text-muted-foreground line-clamp-2">{row.lastCommunicationSummary}</p>}
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span>Follow-up: {formatDate(row.followUpDate)}</span>
          {row.expectedResponseDate && <span>Expected: {formatDate(row.expectedResponseDate)}</span>}
        </div>
        <div className="flex gap-2 pt-1">
          <Button size="sm" variant="outline" onClick={onComplete}><CheckCircle2 className="h-3.5 w-3.5" /> Mark Done</Button>
          <Button size="sm" variant="outline" onClick={onReschedule}><Clock className="h-3.5 w-3.5" /> Reschedule</Button>
          <Button size="sm" variant="ghost" asChild>
            <Link to={`/applications/${row.applicationId}`}><ExternalLink className="h-3.5 w-3.5" /> Open</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function FollowUpsPage() {
  const { toast } = useToast();
  const [data, setData] = React.useState<FollowUpData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [rescheduleTarget, setRescheduleTarget] = React.useState<FollowUpRow | null>(null);
  const [newDate, setNewDate] = React.useState("");

  const load = React.useCallback(() => {
    setLoading(true);
    return api.get("/followups").then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const complete = async (id: string) => {
    try {
      await api.patch(`/followups/${id}/complete`);
      toast({ title: "Follow-up marked complete", variant: "success" });
      load();
    } catch (error) {
      toast({ title: "Could not update", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const submitReschedule = async () => {
    if (!rescheduleTarget || !newDate) return;
    try {
      await api.patch(`/followups/${rescheduleTarget.id}/reschedule`, { followUpDate: newDate });
      toast({ title: "Follow-up rescheduled", variant: "success" });
      setRescheduleTarget(null);
      setNewDate("");
      load();
    } catch (error) {
      toast({ title: "Could not reschedule", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  if (loading || !data) {
    return <div className="py-20 text-center text-sm text-muted-foreground">Loading follow-ups…</div>;
  }

  const sections = [
    { key: "overdue", title: "Overdue Follow-ups", icon: AlertCircle, color: "text-destructive", rows: data.overdue },
    { key: "dueToday", title: "Due Today", icon: Clock, color: "text-warning", rows: data.dueToday },
    { key: "upcoming", title: "Upcoming Follow-ups", icon: CalendarCheck, color: "text-primary", rows: data.upcoming },
  ] as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Follow-ups</h1>
        <p className="text-sm text-muted-foreground">Recruiter commitments to track and follow up on.</p>
      </div>

      {sections.map((section) => (
        <div key={section.key}>
          <div className="mb-3 flex items-center gap-2">
            <section.icon className={`h-4 w-4 ${section.color}`} />
            <h2 className="font-semibold">{section.title}</h2>
            <span className="text-sm text-muted-foreground">({section.rows.length})</span>
          </div>
          {section.rows.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">Nothing here.</CardContent></Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {section.rows.map((row) => (
                <FollowUpCard
                  key={row.id}
                  row={row}
                  onComplete={() => complete(row.id)}
                  onReschedule={() => {
                    setRescheduleTarget(row);
                    setNewDate(row.followUpDate.slice(0, 10));
                  }}
                />
              ))}
            </div>
          )}
        </div>
      ))}

      <Dialog open={Boolean(rescheduleTarget)} onOpenChange={(v) => !v && setRescheduleTarget(null)}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Reschedule Follow-up</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>New follow-up date</Label>
            <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button onClick={submitReschedule} disabled={!newDate}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
