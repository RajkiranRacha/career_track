import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Briefcase,
  Bell,
  CalendarClock,
  Users,
  FileText,
  Calendar,
  BarChart3,
  Settings,
  Plus,
  Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/applications", label: "All Applications", icon: Briefcase },
  { to: "/followups", label: "Follow-ups", icon: Bell },
  { to: "/interviews", label: "Interviews", icon: CalendarClock },
  { to: "/recruiters", label: "Recruiters & Contacts", icon: Users },
  { to: "/resumes", label: "Resume Library", icon: FileText },
  { to: "/calendar", label: "Calendar", icon: Calendar },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-card">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Compass className="h-4.5 w-4.5" />
        </div>
        <span className="text-base font-semibold tracking-tight">CareerTrack</span>
      </div>

      <div className="px-3">
        <Button asChild className="w-full justify-start gap-2">
          <NavLink to="/applications/new" onClick={onNavigate}>
            <Plus className="h-4 w-4" />
            Add Application
          </NavLink>
        </Button>
      </div>

      <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
