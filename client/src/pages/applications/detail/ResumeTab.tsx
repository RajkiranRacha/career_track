import * as React from "react";
import { FileText, Download, Eye, Trash2, Upload, Library } from "lucide-react";
import { api, getErrorMessage, openResumeFile } from "@/lib/api";
import type { ApplicationResume, Resume } from "@/lib/types";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate, formatFileSize } from "@/lib/format";

export function ResumeTab({
  applicationId,
  resumes,
  onChange,
}: {
  applicationId: string;
  resumes: ApplicationResume[];
  onChange: () => void;
}) {
  const { toast } = useToast();
  const [attachOpen, setAttachOpen] = React.useState(false);
  const [library, setLibrary] = React.useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = React.useState<string>("");
  const [newFile, setNewFile] = React.useState<File | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (attachOpen) {
      api.get("/resumes").then((res) => setLibrary(res.data));
    }
  }, [attachOpen]);

  const attachExisting = async () => {
    if (!selectedResumeId) return;
    setSaving(true);
    try {
      await api.post(`/applications/${applicationId}/resumes`, { resumeId: selectedResumeId });
      toast({ title: "Resume attached", variant: "success" });
      setAttachOpen(false);
      setSelectedResumeId("");
      onChange();
    } catch (error) {
      toast({ title: "Could not attach resume", description: getErrorMessage(error), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const uploadNew = async () => {
    if (!newFile) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("file", newFile);
      formData.append("versionLabel", newFile.name);
      await api.post(`/applications/${applicationId}/resumes/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast({ title: "Resume uploaded and attached", variant: "success" });
      setAttachOpen(false);
      setNewFile(null);
      onChange();
    } catch (error) {
      toast({ title: "Upload failed", description: getErrorMessage(error), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const removeAssociation = async (associationId: string) => {
    try {
      await api.delete(`/applications/${applicationId}/resumes/${associationId}`);
      toast({ title: "Resume removed from this application", variant: "success" });
      onChange();
    } catch (error) {
      toast({ title: "Could not remove", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setAttachOpen(true)}>
          <Upload className="h-4 w-4" /> Attach Resume
        </Button>
      </div>

      {resumes.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No resume attached yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {resumes.map((ar) => (
            <Card key={ar.id}>
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <FileText className="h-8 w-8 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{ar.versionLabelSnapshot}</p>
                  <p className="text-xs text-muted-foreground">
                    {ar.resume.originalName} · {formatFileSize(ar.resume.fileSize)} · Submitted {formatDate(ar.submittedAt)}
                    {ar.resume.isArchived && " · (removed from active library)"}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Button variant="outline" size="icon" title="Preview" onClick={() => openResumeFile(ar.resume.id, false)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" title="Download" onClick={() => openResumeFile(ar.resume.id, true, ar.resume.originalName)}>
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" title="Remove from application" onClick={() => removeAssociation(ar.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={attachOpen} onOpenChange={setAttachOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Attach Resume</DialogTitle></DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><Library className="h-4 w-4" /> From your resume library</Label>
              <div className="flex gap-2">
                <Select value={selectedResumeId} onValueChange={setSelectedResumeId}>
                  <SelectTrigger><SelectValue placeholder="Choose a resume version" /></SelectTrigger>
                  <SelectContent>
                    {library.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.versionLabel ?? r.originalName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={attachExisting} disabled={!selectedResumeId || saving}>Attach</Button>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">Or upload a new file</span></div>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><Upload className="h-4 w-4" /> Upload new resume (PDF or DOCX)</Label>
              <Input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setNewFile(e.target.files?.[0] ?? null)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAttachOpen(false)}>Cancel</Button>
            <Button onClick={uploadNew} disabled={!newFile || saving}>Upload &amp; Attach</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
