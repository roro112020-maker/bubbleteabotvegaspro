import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/app-layout";
import Dashboard from "@/pages/dashboard";
import NotFound from "@/pages/not-found";
import GuildDetail from "@/pages/guild-detail";
import BlacklistPage from "@/pages/blacklist";
import TicketsPage from "@/pages/tickets";
import BackupsPage from "@/pages/backups";
import SettingsPage from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/guilds/:guildId" component={GuildDetail} />
        <Route path="/guilds/:guildId/blacklist" component={BlacklistPage} />
        <Route path="/guilds/:guildId/tickets" component={TicketsPage} />
        <Route path="/guilds/:guildId/backups" component={BackupsPage} />
        <Route path="/guilds/:guildId/settings" component={SettingsPage} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
