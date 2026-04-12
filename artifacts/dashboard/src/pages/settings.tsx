import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { ChevronRight, Settings, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  useGetGuildSettings,
  useUpdateGuildSettings,
  getGetGuildSettingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: settings, isLoading } = useGetGuildSettings(guildId, { query: { enabled: !!guildId } });

  const [form, setForm] = useState({
    antiNuke: true,
    antiRaid: true,
    raidThreshold: 10,
    raidTimeWindow: 10,
    autoBackup: false,
    backupInterval: 24,
    logChannelId: "",
    ticketCategoryId: "",
  });

  useEffect(() => {
    if (settings) {
      setForm({
        antiNuke: settings.antiNuke,
        antiRaid: settings.antiRaid,
        raidThreshold: settings.raidThreshold,
        raidTimeWindow: settings.raidTimeWindow,
        autoBackup: settings.autoBackup,
        backupInterval: settings.backupInterval,
        logChannelId: settings.logChannelId ?? "",
        ticketCategoryId: settings.ticketCategoryId ?? "",
      });
    }
  }, [settings]);

  const updateMutation = useUpdateGuildSettings({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGuildSettingsQueryKey(guildId) });
        toast({ title: "Settings saved" });
      },
      onError: () => toast({ title: "Failed to save", variant: "destructive" }),
    },
  });

  const handleSave = () => {
    updateMutation.mutate({
      guildId,
      data: {
        ...form,
        logChannelId: form.logChannelId || null,
        ticketCategoryId: form.ticketCategoryId || null,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
        <Link href="/" className="hover:text-foreground transition-colors">Overview</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/guilds/${guildId}`} className="hover:text-foreground transition-colors">{guildId}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-bold">Settings</span>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Settings className="h-5 w-5 text-primary" />
            <h1 className="font-mono text-2xl font-bold tracking-tight">SETTINGS</h1>
          </div>
          <p className="text-muted-foreground text-sm">Configure bot protection for this guild.</p>
        </div>
        <Button className="font-mono gap-2" onClick={handleSave} disabled={updateMutation.isPending || isLoading}>
          <Save className="h-4 w-4" />
          {updateMutation.isPending ? "SAVING..." : "SAVE"}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />)}
        </div>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-mono text-sm">PROTECTION_SYSTEMS</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-mono text-sm font-bold">ANTI-NUKE</Label>
                  <CardDescription className="text-xs">Detect and stop mass deletion of channels, roles and bans</CardDescription>
                </div>
                <Switch
                  checked={form.antiNuke}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, antiNuke: v }))}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-mono text-sm font-bold">ANTI-RAID</Label>
                  <CardDescription className="text-xs">Detect and stop mass join attacks</CardDescription>
                </div>
                <Switch
                  checked={form.antiRaid}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, antiRaid: v }))}
                />
              </div>
              {form.antiRaid && (
                <div className="ml-4 grid grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <Label className="font-mono text-xs">RAID THRESHOLD (joins)</Label>
                    <Input
                      type="number"
                      min={3}
                      max={50}
                      value={form.raidThreshold}
                      onChange={(e) => setForm((f) => ({ ...f, raidThreshold: parseInt(e.target.value) || 10 }))}
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-mono text-xs">TIME WINDOW (seconds)</Label>
                    <Input
                      type="number"
                      min={5}
                      max={60}
                      value={form.raidTimeWindow}
                      onChange={(e) => setForm((f) => ({ ...f, raidTimeWindow: parseInt(e.target.value) || 10 }))}
                      className="font-mono"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-mono text-sm">BACKUP_SYSTEM</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-mono text-sm font-bold">AUTO-BACKUP</Label>
                  <CardDescription className="text-xs">Automatically save guild snapshots on a schedule</CardDescription>
                </div>
                <Switch
                  checked={form.autoBackup}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, autoBackup: v }))}
                />
              </div>
              {form.autoBackup && (
                <div className="ml-4 space-y-1.5">
                  <Label className="font-mono text-xs">INTERVAL (hours)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={168}
                    value={form.backupInterval}
                    onChange={(e) => setForm((f) => ({ ...f, backupInterval: parseInt(e.target.value) || 24 }))}
                    className="font-mono w-32"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-mono text-sm">CHANNEL_CONFIG</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="font-mono text-xs">LOG CHANNEL ID</Label>
                <Input
                  placeholder="Leave empty to disable logs"
                  value={form.logChannelId}
                  onChange={(e) => setForm((f) => ({ ...f, logChannelId: e.target.value }))}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="font-mono text-xs">TICKET CATEGORY ID</Label>
                <Input
                  placeholder="Leave empty to use default"
                  value={form.ticketCategoryId}
                  onChange={(e) => setForm((f) => ({ ...f, ticketCategoryId: e.target.value }))}
                  className="font-mono"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
