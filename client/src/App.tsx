import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import ChatPage from "@/pages/ChatPage";
import AboutPage from "@/pages/AboutPage";
import { Navigation } from "@/components/Navigation";

function Router() {
  return (
    <div className="flex flex-col md:flex-row h-screen bg-background overflow-hidden">
      <Navigation />
      <main className="flex-1 flex flex-col h-full min-w-0 relative">
        <Switch>
          <Route path="/" component={ChatPage} />
          <Route path="/chat/:id" component={ChatPage} />
          <Route path="/about" component={AboutPage} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
