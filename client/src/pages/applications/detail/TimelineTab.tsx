import { Clock } from "lucide-react";
import type { ApplicationActivity, ApplicationStatusHistory } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";

export function TimelineTab({
  activities,
  statusHistory,
}: {
  activities: ApplicationActivity[];
  statusHistory: ApplicationStatusHistory[];
}) {
  const events = [
    ...activities.map((a) => ({ id: `activity-${a.id}`, date: a.createdAt, description: a.description, type: a.type })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (events.length === 0) {
    return <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No activity recorded yet.</CardContent></Card>;
  }

  return (
    <Card>
      <CardContent className="p-5">
        <ol className="relative space-y-6 border-l border-border pl-6">
          {events.map((event) => (
            <li key={event.id} className="relative">
              <span className="absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full bg-primary/10">
                <Clock className="h-3 w-3 text-primary" />
              </span>
              <p className="text-sm">{event.description}</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(event.date)}</p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
