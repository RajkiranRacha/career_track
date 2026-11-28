import type { JobApplication } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from "@/lib/constants";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border py-2.5 text-sm last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value ?? "—"}</span>
    </div>
  );
}

export function OverviewTab({ app }: { app: JobApplication }) {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Job Description</CardTitle></CardHeader>
        <CardContent>
          {app.jobDescription ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{app.jobDescription}</p>
          ) : (
            <p className="text-sm text-muted-foreground">No job description was saved for this application.</p>
          )}
          {app.skillsRequired && (
            <div className="mt-4">
              <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Skills Required</p>
              <p className="text-sm">{app.skillsRequired}</p>
            </div>
          )}
          {app.notes && (
            <div className="mt-4 rounded-md bg-muted p-3">
              <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Personal Notes</p>
              <p className="whitespace-pre-wrap text-sm">{app.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Details</CardTitle></CardHeader>
        <CardContent className="pt-0">
          <Row label="Job ID / Requisition" value={app.jobRequisitionId} />
          <Row label="Location" value={app.jobLocation} />
          <Row label="Work Mode" value={app.workMode ? WORK_MODE_LABELS[app.workMode] : null} />
          <Row label="Employment Type" value={app.employmentType ? EMPLOYMENT_TYPE_LABELS[app.employmentType] : null} />
          <Row label="Experience Required" value={app.experienceRequired} />
          <Row label="Salary / CTC Range" value={app.salaryRange} />
          <Row label="Application Date" value={formatDate(app.applicationDate)} />
          <Row
            label="Application URL"
            value={
              app.applicationUrl ? (
                <a href={app.applicationUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                  Open
                </a>
              ) : null
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
