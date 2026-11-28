import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import type { ApplicationStatusSetting, ReminderSetting } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [statuses, setStatuses] = React.useState<ApplicationStatusSetting[]>([]);
  const [reminders, setReminders] = React.useState<ReminderSetting | null>(null);
  const [newStatus, setNewStatus] = React.useState("");

  const load = React.useCallback(() => {
    Promise.all([
      api.get("/settings/statuses").then((res) => setStatuses(res.data)),
      api.get("/settings/reminders").then((res) => setReminders(res.data)),
    ]);
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const addStatus = async () => {
    if (!newStatus.trim()) return;
    try {
      await api.post("/settings/statuses", { name: newStatus.trim() });
      setNewStatus("");
      load();
    } catch (error) {
      toast({ title: "Could not add status", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const toggleActive = async (status: ApplicationStatusSetting) => {
    try {
      await api.put(`/settings/statuses/${status.id}`, { isActive: !status.isActive });
      load();
    } catch (error) {
      toast({ title: "Could not update status", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const removeStatus = async (status: ApplicationStatusSetting) => {
    try {
      await api.delete(`/settings/statuses/${status.id}`);
      load();
    } catch (error) {
      toast({ title: "Could not remove status", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const saveReminders = async (patch: Partial<ReminderSetting>) => {
    try {
      const res = await api.put("/settings/reminders", patch);
      setReminders(res.data);
    } catch (error) {
      toast({ title: "Could not save reminder settings", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account, status workflow, and reminder preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div><Label className="mb-1 block text-xs text-muted-foreground">Name</Label><p className="text-sm font-medium">{user?.name}</p></div>
          <div><Label className="mb-1 block text-xs text-muted-foreground">Email</Label><p className="text-sm font-medium">{user?.email}</p></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Application Statuses</CardTitle>
          <CardDescription>Customize the status workflow used across all applications. Default statuses can be deactivated but not removed, so historical records stay intact.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input value={newStatus} onChange={(e) => setNewStatus(e.target.value)} placeholder="Add a custom status…" />
            <Button onClick={addStatus}><Plus className="h-4 w-4" /> Add</Button>
          </div>
          <div className="space-y-1.5">
            {statuses.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-md border border-border px-3 py-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                <span className={`flex-1 text-sm ${!s.isActive ? "text-muted-foreground line-through" : ""}`}>{s.name}</span>
                {s.isDefault && <Badge variant="secondary">Default</Badge>}
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Checkbox checked={s.isActive} onCheckedChange={() => toggleActive(s)} /> Active
                </label>
                {!s.isDefault && (
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeStatus(s)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reminders</CardTitle>
          <CardDescription>
            In-app alerts only — CareerTrack does not send email or push notifications. Enable your browser/OS notifications separately if you want those.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {reminders && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="mb-1.5 block">Remind me about follow-ups due within (days)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={30}
                    value={reminders.followUpReminderDays}
                    onChange={(e) => setReminders({ ...reminders, followUpReminderDays: Number(e.target.value) })}
                    onBlur={() => saveReminders({ followUpReminderDays: reminders.followUpReminderDays })}
                  />
                </div>
                <div>
                  <Label className="mb-1.5 block">Remind me about interviews within (hours)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={168}
                    value={reminders.interviewReminderHours}
                    onChange={(e) => setReminders({ ...reminders, interviewReminderHours: Number(e.target.value) })}
                    onBlur={() => saveReminders({ interviewReminderHours: reminders.interviewReminderHours })}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={reminders.showOverdueBanner}
                  onCheckedChange={(v) => {
                    const next = { ...reminders, showOverdueBanner: Boolean(v) };
                    setReminders(next);
                    saveReminders({ showOverdueBanner: Boolean(v) });
                  }}
                />
                Show overdue follow-up alerts
              </label>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
