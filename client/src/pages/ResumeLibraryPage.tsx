import * as React from "react";
import { FileText, Upload, Eye, Download, Pencil, Trash2 } from "lucide-react";
import { api, getErrorMessage, openResumeFile } from "@/lib/api";
import type { Resume } from "@/lib/types";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate, formatFileSize } from "@/lib/format";

export default function ResumeLibraryPage() {
  const { toast } = useToast();
  const [resumes, setResumes] = React.useState<Resume[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [file, setFile] = React.useState<File | null>(null);
  const [versionLabel, setVersionLabel] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [specialization, setSpecialization] = React.useState("");
  const [editing, setEditing] = React.useState<Resume | null>(null);
  const [usages, setUsages] = React.useState<Record<string, number>>({});

  const load = React.useCallback(() => {
    setLoading(true);
    return api.get("/resumes", { params: { includeArchived: true } }).then((res) => setResumes(res.data)).finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const upload = async () => {
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("versionLabel", versionLabel || file.name);
      formData.append("description", description);
      formData.append("specialization", specialization);
      await api.post("/resumes", formData, { headers: { "Content-Type": "multipart/form-data" } });
      toast({ title: "Resume added to library", variant: "success" });
      setUploadOpen(false);
      setFile(null);
      setVersionLabel("");
      setDescription("");
      setSpecialization("");
      load();
    } catch (error) {
      toast({ title: "Upload failed", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    try {
      await api.put(`/resumes/${editing.id}`, {
        versionLabel: editing.versionLabel,
        description: editing.description,
        specialization: editing.specialization,
      });
      toast({ title: "Resume updated", variant: "success" });
      setEditing(null);
      load();
    } catch (error) {
      toast({ title: "Could not update", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const remove = async (resume: Resume) => {
    try {
      const res = await api.delete(`/resumes/${resume.id}`);
      toast({ title: res.status === 200 ? (res.data as any).message : "Resume deleted", variant: "success" });
      load();
    } catch (error) {
      toast({ title: "Could not delete", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const showUsages = async (resume: Resume) => {
    const res = await api.get(`/resumes/${resume.id}/applications`);
    setUsages((prev) => ({ ...prev, [resume.id]: res.data.length }));
  };

  React.useEffect(() => {
    resumes.forEach((r) => showUsages(r));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumes.length]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Resume Library</h1>
          <p className="text-sm text-muted-foreground">Keep every version of your resume organized and reusable.</p>
        </div>
        <Button onClick={() => setUploadOpen(true)}><Upload className="h-4 w-4" /> Upload Resume</Button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">Loading resumes…</div>
      ) : resumes.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-sm text-muted-foreground">No resumes uploaded yet.</CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resumes.map((r) => (
            <Card key={r.id} className={r.isArchived ? "opacity-70" : ""}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <FileText className="h-8 w-8 text-primary" />
                  {r.isArchived && <Badge variant="secondary">Archived</Badge>}
                </div>
                <p className="font-medium">{r.versionLabel ?? r.originalName}</p>
                <p className="text-xs text-muted-foreground">{r.originalName} · {formatFileSize(r.fileSize)}</p>
                {r.specialization && <p className="text-xs text-muted-foreground">{r.specialization}</p>}
                {r.description && <p className="text-sm text-muted-foreground line-clamp-2">{r.description}</p>}
                <p className="text-xs text-muted-foreground">Uploaded {formatDate(r.uploadedAt)}</p>
                {usages[r.id] !== undefined && usages[r.id] > 0 && (
                  <p className="text-xs text-primary">Used in {usages[r.id]} application{usages[r.id] === 1 ? "" : "s"}</p>
                )}
                <div className="flex gap-1.5 pt-1">
                  <Button variant="outline" size="icon" title="Preview" onClick={() => openResumeFile(r.id, false)}><Eye className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" title="Download" onClick={() => openResumeFile(r.id, true, r.originalName)}><Download className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" title="Rename / edit details" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" title="Delete" onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Upload Resume</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1.5 block">File (PDF or DOCX)</Label>
              <Input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Version Name</Label>
              <Input value={versionLabel} onChange={(e) => setVersionLabel(e.target.value)} placeholder="e.g. Playwright SDET V4" />
            </div>
            <div>
              <Label className="mb-1.5 block">Specialization / Skills</Label>
              <Input value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="SDET, Playwright, TypeScript" />
            </div>
            <div>
              <Label className="mb-1.5 block">Description</Label>
              <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button onClick={upload} disabled={!file}>Upload</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Resume Details</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div>
                <Label className="mb-1.5 block">Version Name</Label>
                <Input value={editing.versionLabel ?? ""} onChange={(e) => setEditing({ ...editing, versionLabel: e.target.value })} />
              </div>
              <div>
                <Label className="mb-1.5 block">Specialization / Skills</Label>
                <Input value={editing.specialization ?? ""} onChange={(e) => setEditing({ ...editing, specialization: e.target.value })} />
              </div>
              <div>
                <Label className="mb-1.5 block">Description</Label>
                <Textarea rows={3} value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={saveEdit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
