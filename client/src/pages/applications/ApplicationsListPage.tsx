import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LayoutGrid, List, Search, X, FileText } from "lucide-react";
import { api } from "@/lib/api";
import type { ApplicationStatusSetting, JobApplication, PaginatedResponse } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate } from "@/lib/format";
import { SOURCE_LABELS, WORK_MODE_LABELS, PRIORITY_LABELS, PRIORITY_BADGE_VARIANT, statusToBadgeVariant } from "@/lib/constants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const PAGE_SIZE = 15;

export default function ApplicationsListPage() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = React.useState<PaginatedResponse<JobApplication> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [view, setView] = React.useState<"table" | "card">("table");
  const [searchInput, setSearchInput] = React.useState(params.get("search") ?? "");
  const [statuses, setStatuses] = React.useState<ApplicationStatusSetting[]>([]);

  React.useEffect(() => {
    api.get("/settings/statuses").then((res) => setStatuses(res.data));
  }, []);

  const page = Number(params.get("page") ?? "1");
  const status = params.get("status") ?? "";
  const source = params.get("source") ?? "";
  const workMode = params.get("workMode") ?? "";
  const priority = params.get("priority") ?? "";
  const sortBy = params.get("sortBy") ?? "updatedAt";
  const sortOrder = params.get("sortOrder") ?? "desc";
  const search = params.get("search") ?? "";
  const dateFrom = params.get("dateFrom") ?? "";
  const dateTo = params.get("dateTo") ?? "";
  const datePreset = params.get("datePreset") ?? "";

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setParams(next);
  };

  React.useEffect(() => {
    setLoading(true);
    api
      .get("/applications", {
        params: { search, status, source, workMode, priority, sortBy, sortOrder, page, pageSize: PAGE_SIZE, archived: "false", dateFrom, dateTo },
      })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [search, status, source, workMode, priority, sortBy, sortOrder, page, dateFrom, dateTo]);

  const hasFilters = status || source || workMode || priority || search || dateFrom || dateTo;

  const clearFilters = () => {
    setSearchInput("");
    setParams({});
  };

  const applyDatePreset = (preset: string) => {
    const next = new URLSearchParams(params);
    if (preset === "ALL") {
      next.delete("dateFrom");
      next.delete("dateTo");
      next.delete("datePreset");
    } else if (preset === "CUSTOM") {
      next.set("datePreset", preset);
    } else {
      const days = { "7": 7, "30": 30, "90": 90 }[preset] ?? 0;
      const from = new Date();
      from.setDate(from.getDate() - days);
      next.set("dateFrom", from.toISOString().slice(0, 10));
      next.delete("dateTo");
      next.set("datePreset", preset);
    }
    next.set("page", "1");
    setParams(next);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">All Applications</h1>
          <p className="text-sm text-muted-foreground">{data ? `${data.total} application${data.total === 1 ? "" : "s"}` : "Loading…"}</p>
        </div>
        <Button asChild>
          <Link to="/applications/new">+ Add Application</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <form
              className="relative min-w-[220px] flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                updateParam("search", searchInput || null);
              }}
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search company, title, skills, location…"
                className="pl-9"
              />
            </form>

            <Select value={status || "ALL"} onValueChange={(v) => updateParam("status", v === "ALL" ? null : v)}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {statuses.filter((s) => s.isActive).map((s) => (
                  <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={source || "ALL"} onValueChange={(v) => updateParam("source", v === "ALL" ? null : v)}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All sources</SelectItem>
                {Object.entries(SOURCE_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={workMode || "ALL"} onValueChange={(v) => updateParam("workMode", v === "ALL" ? null : v)}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Work mode" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Any work mode</SelectItem>
                {Object.entries(WORK_MODE_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={priority || "ALL"} onValueChange={(v) => updateParam("priority", v === "ALL" ? null : v)}>
              <SelectTrigger className="w-[130px]"><SelectValue placeholder="Priority" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Any priority</SelectItem>
                {Object.entries(PRIORITY_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={datePreset || "ALL"} onValueChange={applyDatePreset}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Applied in" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Any time</SelectItem>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 3 months</SelectItem>
                <SelectItem value="CUSTOM">Custom range</SelectItem>
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-3.5 w-3.5" /> Clear Filters
              </Button>
            )}
          </div>

          {datePreset === "CUSTOM" && (
            <div className="flex flex-wrap items-center gap-2">
              <Input type="date" className="w-[160px]" value={dateFrom} onChange={(e) => updateParam("dateFrom", e.target.value || null)} />
              <span className="text-sm text-muted-foreground">to</span>
              <Input type="date" className="w-[160px]" value={dateTo} onChange={(e) => updateParam("dateTo", e.target.value || null)} />
            </div>
          )}

          <div className="flex items-center justify-between">
            <Select value={`${sortBy}:${sortOrder}`} onValueChange={(v) => {
              const [by, order] = v.split(":");
              const next = new URLSearchParams(params);
              next.set("sortBy", by);
              next.set("sortOrder", order);
              setParams(next);
            }}>
              <SelectTrigger className="w-[220px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="updatedAt:desc">Recently updated</SelectItem>
                <SelectItem value="applicationDate:desc">Application date (newest)</SelectItem>
                <SelectItem value="applicationDate:asc">Application date (oldest)</SelectItem>
                <SelectItem value="companyName:asc">Company name (A-Z)</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center gap-1 rounded-md border border-border p-0.5">
              <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" className="h-7 w-7" onClick={() => setView("table")}>
                <List className="h-4 w-4" />
              </Button>
              <Button variant={view === "card" ? "secondary" : "ghost"} size="icon" className="h-7 w-7" onClick={() => setView("card")}>
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">Loading applications…</div>
      ) : !data || data.items.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-sm text-muted-foreground">
              {hasFilters ? "No applications match your filters." : "No applications yet. Add your first one to get started."}
            </p>
          </CardContent>
        </Card>
      ) : view === "table" ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company / Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Resume</TableHead>
                <TableHead>Next Follow-up</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((app) => (
                <TableRow key={app.id} className="cursor-pointer">
                  <TableCell>
                    <Link to={`/applications/${app.id}`} className="block">
                      <p className="font-medium">{app.jobTitle}</p>
                      <p className="text-xs text-muted-foreground">{app.companyName}</p>
                    </Link>
                  </TableCell>
                  <TableCell><Badge variant={statusToBadgeVariant(app.currentStatus)}>{app.currentStatus}</Badge></TableCell>
                  <TableCell className="text-sm">{formatDate(app.applicationDate)}</TableCell>
                  <TableCell className="text-sm">{SOURCE_LABELS[app.source]}</TableCell>
                  <TableCell><Badge variant={PRIORITY_BADGE_VARIANT[app.priority]}>{PRIORITY_LABELS[app.priority]}</Badge></TableCell>
                  <TableCell className="text-sm">
                    {(app as any).resumes?.[0] ? (
                      <span className="inline-flex items-center gap-1"><FileText className="h-3.5 w-3.5" />{(app as any).resumes[0].resume.versionLabel}</span>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {(app as any).followUps?.[0] ? formatDate((app as any).followUps[0].followUpDate) : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((app) => (
            <Link key={app.id} to={`/applications/${app.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{app.jobTitle}</p>
                      <p className="truncate text-sm text-muted-foreground">{app.companyName}</p>
                    </div>
                    <Badge variant={PRIORITY_BADGE_VARIANT[app.priority]}>{PRIORITY_LABELS[app.priority]}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant={statusToBadgeVariant(app.currentStatus)}>{app.currentStatus}</Badge>
                    {app.jobLocation && <span className="text-xs text-muted-foreground">{app.jobLocation}</span>}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Applied {formatDate(app.applicationDate)}</span>
                    <span>{SOURCE_LABELS[app.source]}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => updateParam("page", String(page - 1))}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">Page {page} of {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => updateParam("page", String(page + 1))}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
