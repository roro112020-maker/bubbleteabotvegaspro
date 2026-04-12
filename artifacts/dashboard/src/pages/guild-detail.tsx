import { Link, useParams } from "wouter";
import { Shield, Users, Ticket, Database, Settings, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useGetBlacklist,
  useGetTickets,
  useGetBackups,
  useGetGuildSettings,
} from "@workspace/api-client-react";

export default function GuildDetail() {
  const { guildId } = useParams<{ guildId: string }>();

  const { data: blacklist } = useGetBlacklist(guildId, { query: { enabled: !!guildId } });
  const { data: tickets } = useGetTickets(guildId, {}, { query: { enabled: !!guildId } });
  const { data: openTickets } = useGetTickets(guildId, { closed: false }, { query: { enabled: !!guildId } });
  const { data: backups } = useGetBackups(guildId, { query: { enabled: !!guildId } });
  const { data: settings } = useGetGuildSettings(guildId, { query: { enabled: !!guildId } });

  const sections = [
    {
      title: "BLACKLIST",
      icon: Users,
      href: `/guilds/${guildId}/blacklist`,
      count: blacklist?.length ?? 0,
      description: "Blacklisted users",
      danger: (blacklist?.length ?? 0) > 0,
    },
    {
      title: "TICKETS",
      icon: Ticket,
      href: `/guilds/${guildId}/tickets`,
      count: openTickets?.length ?? 0,
      description: `${tickets?.length ?? 0} total`,
      primary: true,
    },
    {
      title: "BACKUPS",
      icon: Database,
      href: `/guilds/${guildId}/backups`,
      count: backups?.length ?? 0,
      description: "Snapshots stored",
    },
    {
      title: "SETTINGS",
      icon: Settings,
      href: `/guilds/${guildId}/settings`,
      description: "Configure protection",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
        <Link href="/" className="hover:text-foreground transition-colors">Overview</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-bold">{guildId}</span>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="h-5 w-5 text-primary" />
          <h1 className="font-mono text-2xl font-bold tracking-tight">GUILD_CONTROL</h1>
        </div>
        <p className="text-muted-foreground text-sm font-mono">ID: {guildId}</p>
      </div>

      {settings && (
        <div className="flex flex-wrap gap-2">
          <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${settings.antiNuke ? "bg-green-500/20 text-green-400" : "bg-muted text-muted-foreground"}`}>
            ANTI-NUKE: {settings.antiNuke ? "ON" : "OFF"}
          </span>
          <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${settings.antiRaid ? "bg-green-500/20 text-green-400" : "bg-muted text-muted-foreground"}`}>
            ANTI-RAID: {settings.antiRaid ? "ON" : "OFF"}
          </span>
          <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${settings.autoBackup ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
            AUTO-BACKUP: {settings.autoBackup ? "ON" : "OFF"}
          </span>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Link key={section.href} href={section.href}>
            <Card className="hover:border-primary/50 transition-all cursor-pointer group">
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${section.danger ? "bg-destructive/10" : "bg-primary/10"}`}>
                    <section.icon className={`h-4 w-4 ${section.danger ? "text-destructive" : "text-primary"}`} />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-mono group-hover:text-primary transition-colors">{section.title}</CardTitle>
                    <p className="text-xs text-muted-foreground font-mono">{section.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {section.count !== undefined && (
                    <span className={`text-2xl font-bold font-mono ${section.danger ? "text-destructive" : ""}`}>
                      {section.count}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
