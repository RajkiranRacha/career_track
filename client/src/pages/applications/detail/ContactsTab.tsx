import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Phone, Link2, Plus, Pencil, Trash2, User } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import type { JobContact } from "@/lib/types";
import { contactFormSchema, type ContactFormValues } from "@/lib/schemas";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function ContactsTab({
  applicationId,
  contacts,
  onChange,
}: {
  applicationId: string;
  contacts: JobContact[];
  onChange: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<JobContact | null>(null);

  const { register, handleSubmit, reset } = useForm<ContactFormValues>({ resolver: zodResolver(contactFormSchema) });

  const openNew = () => {
    setEditing(null);
    reset({});
    setOpen(true);
  };
  const openEdit = (contact: JobContact) => {
    setEditing(contact);
    reset({
      recruiterName: contact.recruiterName ?? "",
      recruiterDesignation: contact.recruiterDesignation ?? "",
      hiringManagerName: contact.hiringManagerName ?? "",
      hiringManagerDesignation: contact.hiringManagerDesignation ?? "",
      email: contact.email ?? "",
      mobileNumber: contact.mobileNumber ?? "",
      linkedinUrl: contact.linkedinUrl ?? "",
      otherContact: contact.otherContact ?? "",
    });
    setOpen(true);
  };

  const onSubmit = async (values: ContactFormValues) => {
    try {
      const payload = { ...values, email: values.email || null, linkedinUrl: values.linkedinUrl || null };
      if (editing) {
        await api.put(`/applications/${applicationId}/contacts/${editing.id}`, payload);
      } else {
        await api.post(`/applications/${applicationId}/contacts`, payload);
      }
      toast({ title: editing ? "Contact updated" : "Contact added", variant: "success" });
      setOpen(false);
      onChange();
    } catch (error) {
      toast({ title: "Could not save contact", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const remove = async (contact: JobContact) => {
    try {
      await api.delete(`/applications/${applicationId}/contacts/${contact.id}`);
      toast({ title: "Contact removed", variant: "success" });
      onChange();
    } catch (error) {
      toast({ title: "Could not remove contact", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> Add Contact</Button>
      </div>

      {contacts.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No contacts added yet.</CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {contacts.map((c) => (
            <Card key={c.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    {c.recruiterName && (
                      <p className="flex items-center gap-1.5 font-medium"><User className="h-4 w-4 text-muted-foreground" />{c.recruiterName}</p>
                    )}
                    {c.recruiterDesignation && <p className="ml-5.5 text-xs text-muted-foreground">{c.recruiterDesignation} (Recruiter)</p>}
                    {c.hiringManagerName && (
                      <p className="mt-2 flex items-center gap-1.5 font-medium"><User className="h-4 w-4 text-muted-foreground" />{c.hiringManagerName}</p>
                    )}
                    {c.hiringManagerDesignation && <p className="ml-5.5 text-xs text-muted-foreground">{c.hiringManagerDesignation} (Hiring Manager)</p>}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove(c)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
                <div className="space-y-1 border-t border-border pt-2 text-sm">
                  {c.email && <p className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-muted-foreground" /> {c.email}</p>}
                  {c.mobileNumber && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-muted-foreground" /> {c.mobileNumber}</p>}
                  {c.linkedinUrl && (
                    <a href={c.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-primary hover:underline">
                      <Link2 className="h-3.5 w-3.5" /> LinkedIn Profile
                    </a>
                  )}
                  {c.otherContact && <p className="text-muted-foreground">{c.otherContact}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Contact" : "Add Contact"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label className="mb-1.5 block">Recruiter Name</Label><Input {...register("recruiterName")} /></div>
              <div><Label className="mb-1.5 block">Recruiter Designation</Label><Input {...register("recruiterDesignation")} /></div>
              <div><Label className="mb-1.5 block">Hiring Manager Name</Label><Input {...register("hiringManagerName")} /></div>
              <div><Label className="mb-1.5 block">Hiring Manager Designation</Label><Input {...register("hiringManagerDesignation")} /></div>
              <div><Label className="mb-1.5 block">Email</Label><Input {...register("email")} /></div>
              <div><Label className="mb-1.5 block">Mobile Number</Label><Input {...register("mobileNumber")} /></div>
              <div className="sm:col-span-2"><Label className="mb-1.5 block">LinkedIn Profile URL</Label><Input {...register("linkedinUrl")} /></div>
              <div className="sm:col-span-2"><Label className="mb-1.5 block">Other Contact Info</Label><Input {...register("otherContact")} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? "Save Changes" : "Add Contact"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
