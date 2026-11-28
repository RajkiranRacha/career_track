import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Bell, AlertCircle, Clock, CalendarClock } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

interface Notification {
  id: string;
  type: "FOLLOWUP_OVERDUE" | "FOLLOWUP_DUE_TODAY" | "INTERVIEW_UPCOMING";
  severity: "high" | "medium";
  message: string;
  applicationId: string;
  date: string;
}

const ICONS: Record<Notification["type"], React.ReactNode> = {
  FOLLOWUP_OVERDUE: <AlertCircle className="h-4 w-4 text-destructive" />,
  FOLLOWUP_DUE_TODAY: <Clock className="h-4 w-4 text-warning" />,
  INTERVIEW_UPCOMING: <CalendarClock className="h-4 w-4 text-primary" />,
};

export function NotificationBell() {
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const navigate = useNavigate();

  const load = React.useCallback(() => {
    api
      .get("/notifications")
      .then((res) => setNotifications(res.data.notifications))
      .catch(() => undefined);
  }, []);

  React.useEffect(() => {
    load();
    const interval = setInterval(load, 60_000);
    return () => clearInterval(interval);
  }, [load]);

  const count = notifications.length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <p className="text-xs text-muted-foreground">Overdue follow-ups and upcoming interviews</p>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">You're all caught up.</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => navigate(`/applications/${n.applicationId}`)}
                className="flex w-full items-start gap-2.5 border-b border-border px-4 py-3 text-left text-sm last:border-0 hover:bg-muted"
              >
                {ICONS[n.type]}
                <div>
                  <p className="leading-snug">{n.message}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(n.date)}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
