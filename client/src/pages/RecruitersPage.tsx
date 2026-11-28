import * as React from "react";
import { Link } from "react-router-dom";
import { Search, Mail, Phone, Link2, User } from "lucide-react";
import { api } from "@/lib/api";
import type { JobContact } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { statusToBadgeVariant } from "@/lib/constants";

export default function RecruitersPage() {
  const [contacts, setContacts] = React.useState<JobContact[]>([]);
  const [search, setSearch] = React.useState("");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    setLoading(true);
    const timeout = setTimeout(() => {
      api.get("/recruiters", { params: { search } }).then((res) => setContacts(res.data)).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timeout);
  }, [search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recruiters &amp; Contacts</h1>
        <p className="text-sm text-muted-foreground">Every recruiter and hiring manager you've connected with, across all applications.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email…" className="pl-9" />
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">Loading contacts…</div>
      ) : contacts.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-sm text-muted-foreground">No recruiter contacts yet.</CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contacts.map((c) => (
            <Card key={c.id}>
              <CardContent className="space-y-2 p-4">
                {c.recruiterName && (
                  <p className="flex items-center gap-1.5 font-medium"><User className="h-4 w-4 text-muted-foreground" />{c.recruiterName}
                    {c.recruiterDesignation && <span className="font-normal text-muted-foreground"> · {c.recruiterDesignation}</span>}
                  </p>
                )}
                {c.hiringManagerName && (
                  <p className="flex items-center gap-1.5 text-sm"><User className="h-4 w-4 text-muted-foreground" />{c.hiringManagerName}
                    {c.hiringManagerDesignation && <span className="text-muted-foreground"> · {c.hiringManagerDesignation}</span>}
                  </p>
                )}
                <div className="space-y-1 text-sm">
                  {c.email && <p className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-muted-foreground" /> {c.email}</p>}
                  {c.mobileNumber && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-muted-foreground" /> {c.mobileNumber}</p>}
                  {c.linkedinUrl && (
                    <a href={c.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-primary hover:underline">
                      <Link2 className="h-3.5 w-3.5" /> LinkedIn
                    </a>
                  )}
                </div>
                {c.application && (
                  <Link to={`/applications/${c.application.id}`} className="block border-t border-border pt-2 text-sm hover:underline">
                    <span className="font-medium">{c.application.companyName}</span> · {c.application.jobTitle}{" "}
                    <Badge variant={statusToBadgeVariant(c.application.currentStatus)} className="ml-1">{c.application.currentStatus}</Badge>
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
