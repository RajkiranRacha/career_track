import * as React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Archive, ArchiveRestore, Trash2, ExternalLink } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import type { ApplicationStatusSetting, JobApplication } from "@/lib/types";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { PRIORITY_BADGE_VARIANT, PRIORITY_LABELS, SOURCE_LABELS, WORK_MODE_LABELS, statusToBadgeVariant } from "@/lib/constants";
import { formatDate } from "@/lib/format";

import { OverviewTab } from "./detail/OverviewTab";
import { ResumeTab } from "./detail/ResumeTab";
import { ContactsTab } from "./detail/ContactsTab";
import { CommunicationTab } from "./detail/CommunicationTab";
import { InterviewsTab } from "./detail/InterviewsTab";
import { TimelineTab } from "./detail/TimelineTab";

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [app, setApp] = React.useState<JobApplication | null>(null);
  const [statuses, setStatuses] = React.useState<ApplicationStatusSetting[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const load = React.useCallback(() => {
    if (!id) return;
    return api.get(`/applications/${id}`).then((res) => setApp(res.data));
  }, [id]);

  React.useEffect(() => {
    setLoading(true);
    Promise.all([load(), api.get("/settings/statuses").then((res) => setStatuses(res.data))]).finally(() => setLoading(false));
  }, [load]);

  const handleStatusChange = async (newStatus: string) => {
    if (!app) return;
    try {
      await api.patch(`/applications/${app.id}/status`, { newStatus });
      toast({ title: "Status updated", variant: "success" });
      load();
    } catch (error) {
      toast({ title: "Could not update status", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const handleArchiveToggle = async () => {
    if (!app) return;
    try {
      await api.patch(`/applications/${app.id}/archive`, { isArchived: !app.isArchived });
      toast({ title: app.isArchived ? "Application restored" : "Application archived", variant: "success" });
      load();
    } catch (error) {
      toast({ title: "Action failed", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!app) return;
    try {
      await api.delete(`/applications/${app.id}`);
      toast({ title: "Application deleted", variant: "success" });
      navigate("/applications");
    } catch (error) {
      toast({ title: "Could not delete", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  if (loading || !app) {
    return <div className="py-20 text-center text-sm text-muted-foreground">Loading application…</div>;
  }

  return (
    <div className="space-y-5 pb-16">
      <Button variant="ghost" size="sm" onClick={() => navigate("/applications")} className="-ml-2">
        <ArrowLeft className="h-4 w-4" /> Back to applications
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-sm font-semibold text-secondary-foreground">
            {app.companyName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{app.jobTitle}</h1>
            <p className="text-sm text-muted-foreground">
              {app.companyName}
              {app.jobLocation ? ` · ${app.jobLocation}` : ""}
              {app.workMode ? ` · ${WORK_MODE_LABELS[app.workMode]}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant={PRIORITY_BADGE_VARIANT[app.priority]}>{PRIORITY_LABELS[app.priority]} priority</Badge>
              <Badge variant="outline">{SOURCE_LABELS[app.source]}</Badge>
              <span className="text-xs text-muted-foreground">Applied {formatDate(app.applicationDate)}</span>
              {app.jobPostingUrl && (
                <a href={app.jobPostingUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline">
                  Job posting <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {app.isArchived && <Badge variant="secondary">Archived</Badge>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={app.currentStatus} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[220px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statuses.filter((s) => s.isActive).map((s) => (
                <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/applications/${app.id}/edit`}><Pencil className="h-4 w-4" /> Edit</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={handleArchiveToggle}>
            {app.isArchived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
            {app.isArchived ? "Restore" : "Archive"}
          </Button>
          <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Badge variant={statusToBadgeVariant(app.currentStatus)} className="text-sm">{app.currentStatus}</Badge>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="resume">Resume</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="communication">Communication</TabsTrigger>
          <TabsTrigger value="interviews">Interviews</TabsTrigger>
          <TabsTrigger value="timeline">Activity Timeline</TabsTrigger>
        </TabsList>

        <TabsContent value="overview"><OverviewTab app={app} /></TabsContent>
        <TabsContent value="resume"><ResumeTab applicationId={app.id} resumes={app.resumes ?? []} onChange={load} /></TabsContent>
        <TabsContent value="contacts"><ContactsTab applicationId={app.id} contacts={app.contacts ?? []} onChange={load} /></TabsContent>
        <TabsContent value="communication">
          <CommunicationTab applicationId={app.id} communications={app.communications ?? []} contacts={app.contacts ?? []} onChange={load} />
        </TabsContent>
        <TabsContent value="interviews"><InterviewsTab applicationId={app.id} interviews={app.interviews ?? []} onChange={load} /></TabsContent>
        <TabsContent value="timeline"><TimelineTab activities={app.activities ?? []} statusHistory={app.statusHistory ?? []} /></TabsContent>
      </Tabs>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Delete this application?</DialogTitle>
            <DialogDescription>
              This permanently removes {app.jobTitle} at {app.companyName}, along with its contacts, communications, interviews, and history. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete permanently</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
