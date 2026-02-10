import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  MessageSquare, 
  Info, 
  Plus, 
  Trash2, 
  Activity, 
  Menu,
  X 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useConversations, useCreateConversation, useDeleteConversation } from "@/hooks/use-chat";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";

export function Navigation() {
  const [location, setLocation] = useLocation();
  const { data: conversations, isLoading } = useConversations();
  const createMutation = useCreateConversation();
  const deleteMutation = useDeleteConversation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNewChat = () => {
    createMutation.mutate(undefined, {
      onSuccess: (newConv) => {
        setLocation(`/chat/${newConv.id}`);
        setMobileOpen(false);
      }
    });
  };

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this chat?")) {
      deleteMutation.mutate(id);
      if (location === `/chat/${id}`) {
        setLocation('/');
      }
    }
  };

  const NavContent = () => (
    <div className="flex flex-col h-full bg-slate-50 border-r border-border/50">
      {/* Header */}
      <div className="p-6 border-b border-border/50 bg-white">
        <Link href="/" className="flex items-center gap-2 group cursor-pointer hover:opacity-80 transition-opacity">
          <div className="bg-primary/10 p-2 rounded-xl group-hover:bg-primary/20 transition-colors">
            <Activity className="w-6 h-6 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="font-display font-bold text-lg leading-tight text-foreground">MediBot</span>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">AI Health Assistant</span>
          </div>
        </Link>
      </div>

      {/* Main Actions */}
      <div className="p-4 space-y-2">
        <Button 
          onClick={handleNewChat} 
          disabled={createMutation.isPending}
          className="w-full justify-start gap-2 shadow-md hover:shadow-lg transition-all"
          size="lg"
        >
          <Plus className="w-5 h-5" />
          {createMutation.isPending ? "Creating..." : "New Consultation"}
        </Button>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <div className="px-6 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Recent History
        </div>
        <ScrollArea className="flex-1 px-4">
          <div className="space-y-1 pb-4">
            {isLoading ? (
              <div className="space-y-2 mt-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-10 bg-muted/50 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : conversations?.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-8 italic">
                No history yet. Start a new chat!
              </div>
            ) : (
              conversations?.map((conv) => {
                const isActive = location === `/chat/${conv.id}`;
                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      setLocation(`/chat/${conv.id}`);
                      setMobileOpen(false);
                    }}
                    className={cn(
                      "group flex items-center justify-between p-3 rounded-lg text-sm font-medium transition-all cursor-pointer relative overflow-hidden",
                      isActive 
                        ? "bg-white shadow-sm border border-border text-primary" 
                        : "text-muted-foreground hover:bg-white/50 hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full" />
                    )}
                    
                    <div className="flex items-center gap-3 overflow-hidden">
                      <MessageSquare className={cn("w-4 h-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                      <div className="flex flex-col truncate">
                        <span className="truncate">{conv.title || "Untitled Chat"}</span>
                        <span className="text-[10px] font-normal opacity-70">
                          {formatDistanceToNow(new Date(conv.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10 hover:text-destructive"
                      onClick={(e) => handleDelete(e, conv.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Footer Links */}
      <div className="p-4 border-t border-border/50 bg-white space-y-1">
        <Link href="/about">
          <Button 
            variant="ghost" 
            className={cn(
              "w-full justify-start gap-2",
              location === "/about" && "bg-muted text-primary font-semibold"
            )}
          >
            <Info className="w-4 h-4" />
            About System
          </Button>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-72 h-screen sticky top-0 border-r border-border/40 shadow-xl shadow-black/5 z-30">
        <NavContent />
      </aside>

      {/* Mobile Sidebar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-md border-b border-border/50 z-50 px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Activity className="w-6 h-6 text-primary" />
          <span className="font-display font-bold text-lg">MediBot</span>
        </Link>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-80">
            <NavContent />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
