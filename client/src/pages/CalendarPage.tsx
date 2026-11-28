import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import type { CalendarEvent } from "@/lib/types";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const CATEGORY_COLOR: Record<string, string> = {
  INTERVIEW: "bg-primary",
  FOLLOW_UP: "bg-warning",
  CALLBACK: "bg-success",
  OTHER: "bg-muted-foreground",
};

export default function CalendarPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [month, setMonth] = React.useState(new Date());
  const [events, setEvents] = React.useState<CalendarEvent[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [addOpen, setAddOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("OTHER");
  const [eventDate, setEventDate] = React.useState("");

  const load = React.useCallback(() => {
    const from = startOfWeek(startOfMonth(month));
    const to = endOfWeek(endOfMonth(month));
    setLoading(true);
    api
      .get("/calendar", { params: { from: from.toISOString(), to: to.toISOString() } })
      .then((res) => setEvents(res.data))
      .finally(() => setLoading(false));
  }, [month]);

  React.useEffect(() => {
    load();
  }, [load]);

  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month)) });

  const createEvent = async () => {
    if (!title || !eventDate) return;
    try {
      await api.post("/calendar", { title, category, eventDate });
      toast({ title: "Event added", variant: "success" });
      setAddOpen(false);
      setTitle("");
      setEventDate("");
      load();
    } catch (error) {
      toast({ title: "Could not add event", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
          <p className="text-sm text-muted-foreground">Interviews, follow-ups, and callback commitments.</p>
        </div>
        <Button onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add Event</Button>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setMonth(subMonths(month, 1))}><ChevronLeft className="h-4 w-4" /></Button>
          <h2 className="w-40 text-center font-semibold">{format(month, "MMMM yyyy")}</h2>
          <Button variant="outline" size="icon" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight className="h-4 w-4" /></Button>
        </div>
        <div className="flex gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" /> Interview</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-warning" /> Follow-up</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-success" /> Callback</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-muted-foreground" /> Other</span>
        </div>
      </div>

      <Card>
        <CardContent className="p-2 sm:p-4">
          <div className="grid grid-cols-7 gap-px rounded-md bg-border text-center text-xs font-medium text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="bg-card py-2">{d}</div>
            ))}
            {days.map((day) => {
              const dayEvents = events.filter((e) => isSameDay(new Date(e.date), day));
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "min-h-[90px] bg-card p-1.5 text-left align-top",
                    !isSameMonth(day, month) && "bg-muted/50 text-muted-foreground"
                  )}
                >
                  <p className="text-xs font-medium">{format(day, "d")}</p>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 3).map((e) => (
                      <button
                        key={e.id}
                        onClick={() => e.applicationId && navigate(`/applications/${e.applicationId}`)}
                        className={cn(
                          "block w-full truncate rounded px-1 py-0.5 text-left text-[11px] text-white",
                          CATEGORY_COLOR[e.category] ?? "bg-muted-foreground"
                        )}
                        title={e.title}
                      >
                        {e.title}
                      </button>
                    ))}
                    {dayEvents.length > 3 && <p className="text-[10px] text-muted-foreground">+{dayEvents.length - 3} more</p>}
                  </div>
                </div>
              );
            })}
          </div>
          {loading && <p className="mt-2 text-center text-xs text-muted-foreground">Loading events…</p>}
        </CardContent>
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Add Calendar Event</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label className="mb-1.5 block">Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div>
              <Label className="mb-1.5 block">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="INTERVIEW">Interview</SelectItem>
                  <SelectItem value="FOLLOW_UP">Follow-up</SelectItem>
                  <SelectItem value="CALLBACK">Callback</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label className="mb-1.5 block">Date</Label><Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={createEvent} disabled={!title || !eventDate}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
