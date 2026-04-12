import { useState } from "react";
import { useParams, Link } from "wouter";
import { ChevronRight, Trash2, Plus, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  useGetBlacklist,
  useAddToBlacklist,
  useRemoveFromBlacklist,
  getGetBlacklistQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function BlacklistPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState("");
  const [reason, setReason] = useState("");

  const { data: blacklist, isLoading } = useGetBlacklist(guildId, { query: { enabled: !!guildId } });
  const addMutation = useAddToBlacklist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBlacklistQueryKey(guildId) });
        setOpen(false);
        setUserId("");
        setReason("");
        toast({ title: "Added to blacklist" });
      },
      onError: () => toast({ title: "Failed to add", variant: "destructive" }),
    },
  });
  const removeMutation = useRemoveFromBlacklist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBlacklistQueryKey(guildId) });
        toast({ title: "Removed from blacklist" });
      },
      onError: () => toast({ title: "Failed to remove", variant: "destructive" }),
    },
  });

  const handleAdd = () => {
    if (!userId.trim()) return;
    addMutation.mutate({
      guildId,
      data: { userId: userId.trim(), reason: reason.trim() || "No reason provided", addedBy: "dashboard" },
    });
  };

  const handleRemove = (uid: string) => {
    removeMutation.mutate({ guildId, userId: uid });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
        <Link href="/" className="hover:text-foreground transition-colors">Overview</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/guilds/${guildId}`} className="hover:text-foreground transition-colors">{guildId}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-bold">Blacklist</span>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="h-5 w-5 text-destructive" />
            <h1 className="font-mono text-2xl font-bold tracking-tight">BLACKLIST</h1>
          </div>
          <p className="text-muted-foreground text-sm">{blacklist?.length ?? 0} blacklisted users</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="font-mono gap-2">
              <Plus className="h-4 w-4" /> ADD ENTRY
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-mono">ADD TO BLACKLIST</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="font-mono text-xs">USER ID</Label>
                <Input
                  placeholder="Discord user ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="font-mono text-xs">REASON</Label>
                <Input
                  placeholder="Reason for blacklisting"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="font-mono"
                />
              </div>
              <Button
                className="w-full font-mono"
                onClick={handleAdd}
                disabled={addMutation.isPending || !userId.trim()}
              >
                {addMutation.isPending ? "Adding..." : "CONFIRM"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xs font-mono text-muted-foreground">BLACKLISTED USERS</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}
            </div>
          ) : (blacklist?.length ?? 0) === 0 ? (
            <p className="text-center text-muted-foreground font-mono text-sm py-8">No blacklisted users.</p>
          ) : (
            <div className="divide-y divide-border">
              {blacklist?.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between py-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-sm font-bold">{entry.userId}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {entry.reason} &mdash; added by {entry.addedBy} &mdash; {new Date(entry.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive ml-4 shrink-0"
                    onClick={() => handleRemove(entry.userId)}
                    disabled={removeMutation.isPending}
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
