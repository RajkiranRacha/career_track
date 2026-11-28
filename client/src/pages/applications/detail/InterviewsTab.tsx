import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Pencil, Trash2, Video, Phone, Building2, ExternalLink } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import type { Interview } from "@/lib/types";
import { interviewFormSchema, type InterviewFormValues } from "@/lib/schemas";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

export function InterviewsTab({
  applicationId,
  interviews,
  onChange,
}: {
  applicationId: string;
  interviews: Interview[];
  onChange: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Interview | null>(null);

  const { register, handleSubmit, reset, setValue, watch } = useForm<InterviewFormValues>({
    resolver: zodResolver(interviewFormSchema),
    defaultValues: { type: "TECHNICAL", mode: "ONLINE", status: "SCHEDULED" },
  });

  const openNew = () => {
    setEditing(null);
    reset({ type: "TECHNICAL", mode: "ONLINE", status: "SCHEDULED", interviewDate: new Date().toISOString().slice(0, 10) });
    setOpen(true);
  };

  const openEdit = (interview: Interview) => {
    setEditing(interview);
    reset({
      roundLabel: interview.roundLabel,
      type: interview.type,
      interviewDate: interview.interviewDate.slice(0, 10),
      startTime: interview.startTime ?? "",
      endTime: interview.endTime ?? "",
      mode: interview.mode,
      meetingLink: interview.meetingLink ?? "",
      interviewerName: interview.interviewerName ?? "",
      interviewerEmail: interview.interviewerEmail ?? "",
      status: interview.status,
      preparationNotes: interview.preparationNotes ?? "",
      questionsAsked: interview.questionsAsked ?? "",
      feedback: interview.feedback ?? "",
      result: interview.result ?? "",
    });
    setOpen(true);
  };

  const onSubmit = async (values: InterviewFormValues) => {
    try {
      const payload = { ...values, meetingLink: values.meetingLink || null, interviewerEmail: values.interviewerEmail || null };
      if (editing) {
        await api.put(`/applications/${applicationId}/interviews/${editing.id}`, payload);
      } else {
        await api.post(`/applications/${applicationId}/interviews`, payload);
      }
      toast({ title: editing ? "Interview updated" : "Interview scheduled", variant: "success" });
      setOpen(false);
      onChange();
    } catch (error) {
      toast({ title: "Could not save interview", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/applications/${applicationId}/interviews/${id}`);
      toast({ title: "Interview removed", variant: "success" });
      onChange();
    } catch (error) {
      toast({ title: "Could not remove interview", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const sorted = [...interviews].sort((a, b) => new Date(a.interviewDate).getTime() - new Date(b.interviewDate).getTime());

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> Schedule Interview</Button>
      </div>

      {sorted.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No interview rounds yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {sorted.map((iv) => (
            <Card key={iv.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-secondary-foreground">{MODE_ICONS[iv.mode]}</span>
                    <div>
                      <p className="text-sm font-medium">{iv.roundLabel} · {INTERVIEW_TYPE_LABELS[iv.type]}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(iv.interviewDate)} · {INTERVIEW_MODE_LABELS[iv.mode]}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={STATUS_VARIANT[iv.status]}>{INTERVIEW_STATUS_LABELS[iv.status]}</Badge>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(iv)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove(iv.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
                {iv.interviewerName && <p className="text-sm">Interviewer: {iv.interviewerName}{iv.interviewerEmail ? ` (${iv.interviewerEmail})` : ""}</p>}
                {iv.meetingLink && (
                  <a href={iv.meetingLink} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm text-primary hover:underline w-fit">
                    Meeting link <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {iv.preparationNotes && <p className="text-sm"><span className="font-medium">Prep notes: </span>{iv.preparationNotes}</p>}
                {iv.questionsAsked && <p className="text-sm"><span className="font-medium">Questions asked: </span>{iv.questionsAsked}</p>}
                {iv.feedback && <p className="text-sm"><span className="font-medium">Feedback: </span>{iv.feedback}</p>}
                {iv.result && <p className="text-sm"><span className="font-medium">Result: </span>{iv.result}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Interview" : "Schedule Interview"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label className="mb-1.5 block">Round Label</Label><Input {...register("roundLabel")} placeholder="Round 1 - Technical" /></div>
              <div>
                <Label className="mb-1.5 block">Interview Type</Label>
                <Select value={watch("type")} onValueChange={(v) => setValue("type", v as InterviewFormValues["type"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(INTERVIEW_TYPE_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block">Status</Label>
                <Select value={watch("status")} onValueChange={(v) => setValue("status", v as InterviewFormValues["status"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(INTERVIEW_STATUS_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="mb-1.5 block">Interview Date</Label><Input type="date" {...register("interviewDate")} /></div>
              <div>
                <Label className="mb-1.5 block">Mode</Label>
                <Select value={watch("mode")} onValueChange={(v) => setValue("mode", v as InterviewFormValues["mode"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(INTERVIEW_MODE_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="mb-1.5 block">Start Time</Label><Input type="time" {...register("startTime")} /></div>
              <div><Label className="mb-1.5 block">End Time</Label><Input type="time" {...register("endTime")} /></div>
              <div className="sm:col-span-2"><Label className="mb-1.5 block">Meeting Link</Label><Input {...register("meetingLink")} /></div>
              <div><Label className="mb-1.5 block">Interviewer Name</Label><Input {...register("interviewerName")} /></div>
              <div><Label className="mb-1.5 block">Interviewer Email</Label><Input {...register("interviewerEmail")} /></div>
              <div className="sm:col-span-2"><Label className="mb-1.5 block">Preparation Notes</Label><Textarea rows={2} {...register("preparationNotes")} /></div>
              <div className="sm:col-span-2"><Label className="mb-1.5 block">Questions Asked</Label><Textarea rows={2} {...register("questionsAsked")} /></div>
              <div className="sm:col-span-2"><Label className="mb-1.5 block">My Feedback</Label><Textarea rows={2} {...register("feedback")} /></div>
              <div className="sm:col-span-2"><Label className="mb-1.5 block">Interview Result</Label><Input {...register("result")} placeholder="Moved to next round / Rejected / Awaiting decision" /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? "Save Changes" : "Schedule Interview"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
