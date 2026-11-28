import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Phone, Mail, Link2, MessageSquare, Trash2 } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import type { Communication, JobContact } from "@/lib/types";
import { communicationFormSchema, type CommunicationFormValues } from "@/lib/schemas";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COMMUNICATION_TYPE_LABELS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";

const ICONS: Record<string, React.ReactNode> = {
  PHONE_CALL: <Phone className="h-4 w-4" />,
  EMAIL: <Mail className="h-4 w-4" />,
  LINKEDIN: <Link2 className="h-4 w-4" />,
  WHATSAPP: <MessageSquare className="h-4 w-4" />,
  SMS: <MessageSquare className="h-4 w-4" />,
  OTHER: <MessageSquare className="h-4 w-4" />,
};

export function CommunicationTab({
  applicationId,
  communications,
  contacts,
  onChange,
}: {
  applicationId: string;
  communications: Communication[];
  contacts: JobContact[];
  onChange: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);

  const { register, handleSubmit, reset, setValue, watch } = useForm<CommunicationFormValues>({
    resolver: zodResolver(communicationFormSchema),
    defaultValues: { type: "PHONE_CALL", communicationDate: new Date().toISOString().slice(0, 10) },
  });

  const openNew = () => {
    reset({ type: "PHONE_CALL", communicationDate: new Date().toISOString().slice(0, 10) });
    setOpen(true);
  };

  const onSubmit = async (values: CommunicationFormValues) => {
    try {
      await api.post(`/applications/${applicationId}/communications`, {
        ...values,
        contactId: values.contactId || null,
        promisedUpdateDate: values.promisedUpdateDate || null,
        followUpDate: values.followUpDate || null,
      });
      toast({ title: "Communication logged", variant: "success" });
      setOpen(false);
      onChange();
    } catch (error) {
      toast({ title: "Could not save", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/applications/${applicationId}/communications/${id}`);
      toast({ title: "Communication removed", variant: "success" });
      onChange();
    } catch (error) {
      toast({ title: "Could not remove", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> Log Communication</Button>
      </div>

      {communications.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No recruiter communications logged yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {communications.map((c) => (
            <Card key={c.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-secondary-foreground">{ICONS[c.type]}</span>
                    <div>
                      <p className="text-sm font-medium">{COMMUNICATION_TYPE_LABELS[c.type]}{c.contact?.recruiterName ? ` with ${c.contact.recruiterName}` : ""}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(c.communicationDate)}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove(c.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
                <p className="text-sm">{c.summary}</p>
                {c.recruiterUpdate && (
                  <div className="rounded-md bg-muted p-2.5 text-sm">
                    <span className="font-medium">Recruiter update: </span>{c.recruiterUpdate}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {c.promisedUpdateDate && <Badge variant="outline">Expected update: {formatDate(c.promisedUpdateDate)}</Badge>}
                  {c.followUp && (
                    <Badge variant={c.followUp.status === "PENDING" ? "warning" : "secondary"}>
                      Follow-up: {formatDate(c.followUp.followUpDate)} ({c.followUp.status.toLowerCase()})
                    </Badge>
                  )}
                </div>
                {c.nextActionRequired && <p className="text-xs text-muted-foreground">Next action: {c.nextActionRequired}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg">
          <DialogHeader><DialogTitle>Log Communication</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block">Contact Person</Label>
                <Select value={watch("contactId")} onValueChange={(v) => setValue("contactId", v)}>
                  <SelectTrigger><SelectValue placeholder="Select contact (optional)" /></SelectTrigger>
                  <SelectContent>
                    {contacts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.recruiterName ?? c.hiringManagerName ?? "Unnamed"}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block">Communication Type</Label>
                <Select value={watch("type")} onValueChange={(v) => setValue("type", v as CommunicationFormValues["type"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(COMMUNICATION_TYPE_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block">Communication Date</Label>
                <Input type="date" {...register("communicationDate")} />
              </div>
              <div>
                <Label className="mb-1.5 block">Expected Update Date</Label>
                <Input type="date" {...register("promisedUpdateDate")} />
              </div>
              <div className="sm:col-span-2">
                <Label className="mb-1.5 block">Summary of Discussion</Label>
                <Textarea rows={3} {...register("summary")} placeholder="What was discussed?" />
              </div>
              <div className="sm:col-span-2">
                <Label className="mb-1.5 block">Recruiter Update</Label>
                <Textarea rows={2} {...register("recruiterUpdate")} placeholder="What did the recruiter tell you?" />
              </div>
              <div>
                <Label className="mb-1.5 block">Next Action Required</Label>
                <Input {...register("nextActionRequired")} />
              </div>
              <div>
                <Label className="mb-1.5 block">Follow-up Date</Label>
                <Input type="date" {...register("followUpDate")} />
              </div>
              <div className="sm:col-span-2">
                <Label className="mb-1.5 block">Notes</Label>
                <Textarea rows={2} {...register("notes")} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Save Communication</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
