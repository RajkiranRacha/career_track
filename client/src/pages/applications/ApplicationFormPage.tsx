import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { applicationFormSchema, type ApplicationFormValues } from "@/lib/schemas";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SOURCE_LABELS, WORK_MODE_LABELS, EMPLOYMENT_TYPE_LABELS, PRIORITY_LABELS } from "@/lib/constants";

const defaultValues: ApplicationFormValues = {
  companyName: "",
  jobTitle: "",
  jobDescription: "",
  jobRequisitionId: "",
  jobPostingUrl: "",
  jobLocation: "",
  experienceRequired: "",
  salaryRange: "",
  skillsRequired: "",
  applicationDate: new Date().toISOString().slice(0, 10),
  source: "LINKEDIN",
  applicationUrl: "",
  priority: "MEDIUM",
  notes: "",
  recruiterName: "",
  recruiterDesignation: "",
  hiringManagerName: "",
  hiringManagerDesignation: "",
  contactEmail: "",
  contactMobile: "",
  contactLinkedin: "",
};

export default function ApplicationFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loadingInitial, setLoadingInitial] = React.useState(isEdit);
  const [submitting, setSubmitting] = React.useState(false);
  const [resumeFile, setResumeFile] = React.useState<File | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ApplicationFormValues>({ resolver: zodResolver(applicationFormSchema), defaultValues });

  React.useEffect(() => {
    if (!isEdit) return;
    api.get(`/applications/${id}`).then((res) => {
      const app = res.data;
      reset({
        companyName: app.companyName,
        jobTitle: app.jobTitle,
        jobDescription: app.jobDescription ?? "",
        jobRequisitionId: app.jobRequisitionId ?? "",
        jobPostingUrl: app.jobPostingUrl ?? "",
        jobLocation: app.jobLocation ?? "",
        workMode: app.workMode ?? undefined,
        employmentType: app.employmentType ?? undefined,
        experienceRequired: app.experienceRequired ?? "",
        salaryRange: app.salaryRange ?? "",
        skillsRequired: app.skillsRequired ?? "",
        applicationDate: app.applicationDate ? app.applicationDate.slice(0, 10) : "",
        source: app.source,
        applicationUrl: app.applicationUrl ?? "",
        priority: app.priority,
        notes: app.notes ?? "",
        recruiterName: "",
        recruiterDesignation: "",
        hiringManagerName: "",
        hiringManagerDesignation: "",
        contactEmail: "",
        contactMobile: "",
        contactLinkedin: "",
      });
      setLoadingInitial(false);
    });
  }, [id, isEdit, reset]);

  const onSubmit = async (values: ApplicationFormValues) => {
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        jobPostingUrl: values.jobPostingUrl || null,
        applicationUrl: values.applicationUrl || null,
        applicationDate: values.applicationDate || null,
      };

      if (isEdit) {
        await api.put(`/applications/${id}`, payload);
        toast({ title: "Application updated", variant: "success" });
        navigate(`/applications/${id}`);
        return;
      }

      const created = await api.post("/applications", payload);
      const applicationId = created.data.id;

      const hasContact = values.recruiterName || values.hiringManagerName || values.contactEmail || values.contactMobile || values.contactLinkedin;
      if (hasContact) {
        await api.post(`/applications/${applicationId}/contacts`, {
          recruiterName: values.recruiterName || null,
          recruiterDesignation: values.recruiterDesignation || null,
          hiringManagerName: values.hiringManagerName || null,
          hiringManagerDesignation: values.hiringManagerDesignation || null,
          email: values.contactEmail || null,
          mobileNumber: values.contactMobile || null,
          linkedinUrl: values.contactLinkedin || null,
        });
      }

      if (resumeFile) {
        const formData = new FormData();
        formData.append("file", resumeFile);
        formData.append("versionLabel", resumeFile.name);
        await api.post(`/applications/${applicationId}/resumes/upload`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      toast({ title: "Application created", variant: "success" });
      navigate(`/applications/${applicationId}`);
    } catch (error) {
      toast({ title: "Something went wrong", description: getErrorMessage(error), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return <div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-4xl space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{isEdit ? "Edit Application" : "Add Application"}</h1>
        <p className="text-sm text-muted-foreground">Capture everything about this opportunity so you never lose track of it.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Job Information</CardTitle>
          <CardDescription>Details about the role, preserved even if the original posting disappears.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Company Name" error={errors.companyName?.message} required>
            <Input {...register("companyName")} placeholder="Tech Systems" />
          </Field>
          <Field label="Job Title / Role" error={errors.jobTitle?.message} required>
            <Input {...register("jobTitle")} placeholder="Senior QA Automation Engineer" />
          </Field>
          <Field label="Job ID / Requisition ID" className="sm:col-span-1">
            <Input {...register("jobRequisitionId")} placeholder="TS-QA-2026-102" />
          </Field>
          <Field label="Job Posting URL" error={errors.jobPostingUrl?.message}>
            <Input {...register("jobPostingUrl")} placeholder="https://…" />
          </Field>
          <Field label="Job Location">
            <Input {...register("jobLocation")} placeholder="Hyderabad, India" />
          </Field>
          <Field label="Work Mode">
            <Select value={watch("workMode")} onValueChange={(v) => setValue("workMode", v as ApplicationFormValues["workMode"])}>
              <SelectTrigger><SelectValue placeholder="Select work mode" /></SelectTrigger>
              <SelectContent>
                {Object.entries(WORK_MODE_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Employment Type">
            <Select value={watch("employmentType")} onValueChange={(v) => setValue("employmentType", v as ApplicationFormValues["employmentType"])}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {Object.entries(EMPLOYMENT_TYPE_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Experience Required">
            <Input {...register("experienceRequired")} placeholder="5-8 years" />
          </Field>
          <Field label="Salary / CTC Range">
            <Input {...register("salaryRange")} placeholder="₹22L - ₹28L" />
          </Field>
          <Field label="Skills Required" className="sm:col-span-2">
            <Input {...register("skillsRequired")} placeholder="Playwright, TypeScript, CI/CD" />
          </Field>
          <Field label="Job Description" className="sm:col-span-2">
            <Textarea {...register("jobDescription")} rows={6} placeholder="Paste the full job description here…" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Application Information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Application Date">
            <Input type="date" {...register("applicationDate")} />
          </Field>
          <Field label="Application Source" required>
            <Select value={watch("source")} onValueChange={(v) => setValue("source", v as ApplicationFormValues["source"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(SOURCE_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Application URL" error={errors.applicationUrl?.message}>
            <Input {...register("applicationUrl")} placeholder="https://…" />
          </Field>
          <Field label="Priority" required>
            <Select value={watch("priority")} onValueChange={(v) => setValue("priority", v as ApplicationFormValues["priority"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(PRIORITY_LABELS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Personal Notes" className="sm:col-span-2">
            <Textarea {...register("notes")} rows={3} placeholder="Anything you want to remember about this application…" />
          </Field>
        </CardContent>
      </Card>

      {!isEdit && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Recruiter / Hiring Manager</CardTitle>
              <CardDescription>You can add more contacts later from the application's Contacts tab.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Recruiter Name"><Input {...register("recruiterName")} /></Field>
              <Field label="Recruiter Designation"><Input {...register("recruiterDesignation")} /></Field>
              <Field label="Hiring Manager Name"><Input {...register("hiringManagerName")} /></Field>
              <Field label="Hiring Manager Designation"><Input {...register("hiringManagerDesignation")} /></Field>
              <Field label="Email Address" error={errors.contactEmail?.message}><Input {...register("contactEmail")} /></Field>
              <Field label="Mobile Number"><Input {...register("contactMobile")} /></Field>
              <Field label="LinkedIn Profile URL" className="sm:col-span-2" error={errors.contactLinkedin?.message}>
                <Input {...register("contactLinkedin")} placeholder="https://linkedin.com/in/…" />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Resume Used</CardTitle>
              <CardDescription>Attach the exact resume submitted for this application (PDF or DOCX). You'll always be able to find this exact file here later.</CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => setResumeFile(e.target.files?.[0] ?? null)}
              />
              {resumeFile && <p className="mt-2 text-sm text-muted-foreground">Selected: {resumeFile.name}</p>}
            </CardContent>
          </Card>
        </>
      )}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEdit ? "Save Changes" : "Create Application"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  error,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
