import { useState } from "react";
import { useParams, Link } from "wouter";
import { ChevronRight, Ticket } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGetTickets, getGetTicketsQueryKey } from "@workspace/api-client-react";

export default function TicketsPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const [filter, setFilter] = useState<boolean | undefined>(undefined);

  const { data: tickets, isLoading } = useGetTickets(
    guildId,
    filter !== undefined ? { closed: filter } : {},
    { query: { enabled: !!guildId } },
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
        <Link href="/" className="hover:text-foreground transition-colors">Overview</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/guilds/${guildId}`} className="hover:text-foreground transition-colors">{guildId}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-bold">Tickets</span>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Ticket className="h-5 w-5 text-primary" />
            <h1 className="font-mono text-2xl font-bold tracking-tight">TICKETS</h1>
          </div>
          <p className="text-muted-foreground text-sm">{tickets?.length ?? 0} tickets</p>
        </div>

        <div className="flex gap-2">
          <Button
            variant={filter === undefined ? "default" : "outline"}
            size="sm"
            className="font-mono text-xs"
            onClick={() => setFilter(undefined)}
          >
            ALL
          </Button>
          <Button
            variant={filter === false ? "default" : "outline"}
            size="sm"
            className="font-mono text-xs"
            onClick={() => setFilter(false)}
          >
            OPEN
          </Button>
          <Button
            variant={filter === true ? "default" : "outline"}
            size="sm"
            className="font-mono text-xs"
            onClick={() => setFilter(true)}
          >
            CLOSED
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xs font-mono text-muted-foreground">TICKET LIST</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}
            </div>
          ) : (tickets?.length ?? 0) === 0 ? (
            <p className="text-center text-muted-foreground font-mono text-sm py-8">No tickets found.</p>
          ) : (
            <div className="divide-y divide-border">
              {tickets?.map((ticket) => (
                <div key={ticket.id} className="flex items-center justify-between py-3 gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono text-sm font-bold">#{ticket.id}</span>
                      <Badge variant={ticket.closed ? "secondary" : "default"} className="text-xs font-mono">
                        {ticket.closed ? "CLOSED" : "OPEN"}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground font-mono">
                      <span>Subject: {ticket.subject}</span>
                      <span className="mx-2">&mdash;</span>
                      <span>User: {ticket.userId}</span>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground font-mono shrink-0 text-right">
                    <div>{new Date(ticket.createdAt).toLocaleDateString()}</div>
                    {ticket.closedAt && (
                      <div className="text-muted-foreground/60">Closed: {new Date(ticket.closedAt).toLocaleDateString()}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
