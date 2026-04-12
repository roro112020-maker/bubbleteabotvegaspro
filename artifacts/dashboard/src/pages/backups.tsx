import { useParams, Link } from "wouter";
import { ChevronRight, Database, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  useGetBackups,
  useDeleteBackup,
  getGetBackupsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function BackupsPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: backups, isLoading } = useGetBackups(guildId, { query: { enabled: !!guildId } });
  const deleteMutation = useDeleteBackup({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBackupsQueryKey(guildId) });
        toast({ title: "Backup deleted" });
      },
      onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
    },
  });

  const handleDelete = (backupId: number) => {
    deleteMutation.mutate({ guildId, backupId });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
        <Link href="/" className="hover:text-foreground transition-colors">Overview</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/guilds/${guildId}`} className="hover:text-foreground transition-colors">{guildId}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-bold">Backups</span>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-1">
          <Database className="h-5 w-5 text-primary" />
          <h1 className="font-mono text-2xl font-bold tracking-tight">BACKUPS</h1>
        </div>
        <p className="text-muted-foreground text-sm">{backups?.length ?? 0} snapshots — use <code className="font-mono text-xs bg-muted px-1 py-0.5 rounded">/backup create</code> in Discord to create new ones</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xs font-mono text-muted-foreground">BACKUP REGISTRY</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}
            </div>
          ) : (backups?.length ?? 0) === 0 ? (
            <p className="text-center text-muted-foreground font-mono text-sm py-8">
              No backups found. Use /backup create in Discord.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {backups?.map((backup) => (
                <div key={backup.id} className="flex items-center justify-between py-3 gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-sm font-bold">SNAPSHOT_{backup.id}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {new Date(backup.createdAt).toLocaleString()} &mdash; by {backup.createdBy}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive shrink-0"
                    onClick={() => handleDelete(backup.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
