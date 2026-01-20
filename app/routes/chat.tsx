import { useState, useRef, useEffect } from 'react';
import { redirect } from 'react-router';
import { callTrpc } from '~/utils/trpc.server';
import { trpc } from '~/utils/trpc';
import { AppSidebar } from '~/components/app-sidebar';
import { SiteHeader } from '~/components/site-header';
import { SidebarInset, SidebarProvider } from '~/components/ui/sidebar';
import { Card, CardContent } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { ScrollArea } from '~/components/ui/scroll-area';
import { Send, User, Bot, Loader2 } from 'lucide-react';
import { cn } from '~/lib/utils';
import type { Route } from './+types/chat';

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { isSignedIn, user } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  // Generate a default chat ID for now (e.g., user's own chat)
  // In a real app, you might want to manage multiple chat sessions
  const chatId = `chat_${user.id}`;
  
  // Get initial messages
  const { messages } = await caller.chat.getMessages({ chatId });

  return { user, chatId, initialMessages: messages };
}

export default function ChatPage({ loaderData }: Route.ComponentProps) {
  const { user, chatId, initialMessages } = loaderData;
  const [inputValue, setInputValue] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // State for messages (hydrated with initial data)
  const [messages, setMessages] = useState(initialMessages);

  // Subscribe to real-time updates
  trpc.chat.onChatUpdate.useSubscription(
    { chatId },
    {
      onData: (data) => {
        setMessages(data.messages);
      },
      onError: (err) => {
        console.error("Subscription error:", err);
      },
    }
  );

  // Mutation to send messages
  const sendMessage = trpc.chat.sendMessage.useMutation({
    onSuccess: () => {
      setInputValue("");
    },
  });

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages]);

  const handleSend = () => {
    if (!inputValue.trim()) return;
    
    sendMessage.mutate({
      chatId,
      message: inputValue,
      userId: user.id
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "16rem",
        "--header-height": "3.5rem",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset className="h-[calc(100vh-theme(spacing.4))] overflow-hidden">
        <SiteHeader title="Chat Assistant" />
        <div className="flex flex-1 flex-col p-4 h-full max-w-4xl mx-auto w-full overflow-hidden">
          <Card className="flex flex-col flex-1 overflow-hidden shadow-md">
            <CardContent className="flex-1 p-0 overflow-hidden flex flex-col">
              <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                <div className="flex flex-col gap-4 pb-4">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full py-20 text-muted-foreground opacity-50">
                      <Bot className="h-16 w-16 mb-4" />
                      <p>Start a conversation with the AI assistant.</p>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex gap-3 max-w-[80%]",
                          msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                        )}
                      >
                        <div className={cn(
                          "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
                          msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                        )}>
                          {msg.role === "user" ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                        </div>
                        <div className={cn(
                          "rounded-lg px-4 py-2 text-sm",
                          msg.role === "user" 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted border"
                        )}>
                          {msg.content || (
                            <span className="flex items-center gap-1">
                              Thinking <span className="animate-pulse">...</span>
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  {sendMessage.isLoading && (
                    <div className="flex gap-3 max-w-[80%] mr-auto">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                         <Bot className="h-5 w-5" />
                      </div>
                      <div className="rounded-lg px-4 py-2 text-sm bg-muted border flex items-center gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Processing...
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
              
              <div className="p-4 border-t bg-background/50 backdrop-blur-sm">
                <div className="flex gap-2">
                  <Input
                    placeholder="Type a message..."
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={sendMessage.isLoading}
                    className="flex-1"
                    autoFocus
                  />
                  <Button 
                    onClick={handleSend} 
                    disabled={!inputValue.trim() || sendMessage.isLoading}
                    size="icon"
                  >
                    <Send className="h-4 w-4" />
                    <span className="sr-only">Send</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
