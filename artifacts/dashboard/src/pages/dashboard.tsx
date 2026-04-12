import { Link } from "wouter";
import { Shield, Activity, Users, Database, Ticket, Hash, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  useGetBotStatus,
  useGetBotStats,
  useGetGuilds,
} from "@workspace/api-client-react";

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

export default function Dashboard() {
  const { data: status, isLoading: statusLoading } = useGetBotStatus();
  const { data: stats, isLoading: statsLoading } = useGetBotStats();
  const { data: guilds, isLoading: guildsLoading } = useGetGuilds();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-bold tracking-tight">GLOBAL_OVERVIEW</h1>
        <p className="text-muted-foreground text-sm mt-1">System status and protection metrics.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium font-mono text-muted-foreground">SYSTEM_STATUS</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {statusLoading ? (
              <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <>
                <div className="text-2xl font-bold font-mono">
                  {status?.online ? (
                    <span className="text-green-500">ONLINE</span>
                  ) : (
                    <span className="text-destructive">OFFLINE</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground font-mono">
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatUptime(status?.uptime ?? 0)}</span>
                  <span>TAG: {status?.tag}</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium font-mono text-muted-foreground">PROTECTED_GUILDS</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="h-8 w-16 bg-muted animate-pulse rounded" />
            ) : (
              <>
                <div className="text-2xl font-bold font-mono">{stats?.totalGuilds ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1 font-mono">Active deployments</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium font-mono text-muted-foreground">THREAT_INTEL</CardTitle>
            <Users className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="h-8 w-16 bg-muted animate-pulse rounded" />
            ) : (
              <>
                <div className="text-2xl font-bold font-mono text-destructive">{stats?.totalBlacklisted ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1 font-mono">Blacklisted entities</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono text-muted-foreground">ACTIVE_TICKETS</CardTitle>
            <Ticket className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="h-12 bg-muted animate-pulse rounded" />
            ) : (
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-bold font-mono text-primary">{stats?.totalOpenTickets ?? 0}</span>
                <span className="text-xs text-muted-foreground font-mono">open / {stats?.totalTickets ?? 0} total</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono text-muted-foreground">BACKUP_REGISTRY</CardTitle>
            <Database className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="h-12 bg-muted animate-pulse rounded" />
            ) : (
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-bold font-mono">{stats?.totalBackups ?? 0}</span>
                <span className="text-xs text-muted-foreground font-mono">snapshots stored</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="font-mono text-sm font-bold tracking-widest uppercase mb-4 text-muted-foreground">Deployments</h2>
        {guildsLoading ? (
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 bg-muted animate-pulse rounded-lg" />
            ))}
          </div>
        ) : (guilds?.length ?? 0) === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground font-mono text-sm">
              No guilds found. Make sure the bot is in at least one server.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {guilds?.map((guild) => (
              <Link key={guild.id} href={`/guilds/${guild.id}`}>
                <Card className="hover:border-primary/50 transition-all cursor-pointer group">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-3">
                      {guild.iconUrl ? (
                        <img src={guild.iconUrl} alt={guild.name} className="h-8 w-8 rounded-full" />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                          <Shield className="h-4 w-4 text-primary" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <CardTitle className="text-sm truncate group-hover:text-primary transition-colors">{guild.name}</CardTitle>
                        <CardDescription className="font-mono text-xs flex items-center gap-1">
                          <Hash className="h-2.5 w-2.5" />{guild.id}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                      <Users className="h-3 w-3" />
                      <span>{(guild.memberCount ?? 0).toLocaleString()} members</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
