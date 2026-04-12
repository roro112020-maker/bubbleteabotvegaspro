import { Shield, Home, Server, Settings, Users, Ticket, Database } from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

const mainNav = [
  { title: "Overview", icon: Home, href: "/" },
];

export function Sidebar() {
  const [location] = useLocation();
  const params = useParams();
  const guildId = params.guildId;

  const guildNav = guildId ? [
    { title: "Dashboard", icon: Shield, href: `/guilds/${guildId}` },
    { title: "Blacklist", icon: Users, href: `/guilds/${guildId}/blacklist` },
    { title: "Tickets", icon: Ticket, href: `/guilds/${guildId}/tickets` },
    { title: "Backups", icon: Database, href: `/guilds/${guildId}/backups` },
    { title: "Settings", icon: Settings, href: `/guilds/${guildId}/settings` },
  ] : [];

  return (
    <div className="flex h-screen w-64 flex-col border-r border-border bg-card">
      <div className="flex h-14 items-center border-b border-border px-4 py-4">
        <Shield className="mr-2 h-6 w-6 text-primary" />
        <span className="font-mono text-sm font-bold tracking-wider text-primary">VEGAS_PROTECT</span>
      </div>
      
      <ScrollArea className="flex-1 py-4">
        <div className="px-3">
          <div className="space-y-1">
            <h4 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Main</h4>
            {mainNav.map((item) => {
              const isActive = location === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group flex items-center rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
                    isActive ? "bg-primary/10 text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon className={cn("mr-2 h-4 w-4", isActive ? "text-primary" : "")} />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </div>

          {guildId && (
            <div className="mt-8 space-y-1">
              <h4 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Guild Controls</h4>
              {guildNav.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group flex items-center rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
                      isActive ? "bg-primary/10 text-primary" : "text-muted-foreground"
                    )}
                  >
                    <item.icon className={cn("mr-2 h-4 w-4", isActive ? "text-primary" : "")} />
                    <span>{item.title}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>
      
      <div className="mt-auto border-t border-border p-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
            <Server className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold leading-none">SYSTEM_OK</span>
            <span className="text-[10px] text-muted-foreground mt-1">v2.4.1-stable</span>
          </div>
        </div>
      </div>
    </div>
  );
}
