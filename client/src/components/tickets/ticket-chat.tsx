import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/use-websocket";
import { queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Send, Brain } from "lucide-react";
import { format } from "date-fns";
import { insertMessageSchema } from "@shared/schema";

interface TicketChatProps {
  ticketId: string;
}

export function TicketChat({ ticketId }: TicketChatProps) {
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["/api/tickets", ticketId, "messages"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      const messageData = insertMessageSchema.parse({
        message: messageText,
        isSystem: false,
      });

      const response = await fetch(`/api/tickets/${ticketId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(messageData),
      });

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets", ticketId, "messages"] });
      setMessage("");
    },
  });

  const { isConnected, sendMessage: sendWebSocketMessage, joinTicket } = useWebSocket({
    onMessage: (data) => {
      if (data.type === 'new_message' && data.ticketId === ticketId) {
        queryClient.invalidateQueries({ queryKey: ["/api/tickets", ticketId, "messages"] });
      }
    },
  });

  useEffect(() => {
    if (isConnected) {
      joinTicket(ticketId);
    }
  }, [isConnected, ticketId, joinTicket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getInitials = (name: string) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';
  };

  const getUserName = (senderId: string) => {
    // In a real app, you'd have user data from the message or a separate query
    if (senderId === user?.id) return user.name;
    return "Team Member";
  };

  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-lg" data-testid="title-ticket-chat">
          <span>Ticket Chat</span>
          <div className="flex items-center space-x-2">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></span>
            <span className="text-xs text-muted-foreground" data-testid="text-connection-status">
              {isConnected ? 'Live' : 'Disconnected'}
            </span>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col p-0">
        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="messages-container">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse flex space-x-2">
                  <div className="w-8 h-8 bg-muted rounded-full"></div>
                  <div className="flex-1 space-y-1">
                    <div className="h-4 bg-muted rounded w-1/4"></div>
                    <div className="h-16 bg-muted rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : messages?.length === 0 ? (
            <div className="text-center py-8" data-testid="text-no-messages">
              <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages?.map((msg: any) => (
              <div key={msg.id} className="space-y-2" data-testid={`message-${msg.id}`}>
                {msg.isSystem ? (
                  <div className="text-center">
                    <Badge variant="outline" className="text-xs" data-testid={`system-message-${msg.id}`}>
                      {msg.message}
                    </Badge>
                  </div>
                ) : (
                  <div className="flex space-x-2">
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarFallback className="text-xs">
                        {getInitials(getUserName(msg.senderId))}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="bg-muted p-3 rounded-lg">
                        <p className="text-sm" data-testid={`message-text-${msg.id}`}>{msg.message}</p>
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <p className="text-xs text-muted-foreground" data-testid={`message-sender-${msg.id}`}>
                          {getUserName(msg.senderId)}
                        </p>
                        <span className="text-xs text-muted-foreground">•</span>
                        <p className="text-xs text-muted-foreground" data-testid={`message-time-${msg.id}`}>
                          {format(new Date(msg.createdAt), 'HH:mm')}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          
          {/* AI Suggestion Example */}
          <div className="bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-lg p-3" data-testid="ai-suggestion">
            <div className="flex items-start space-x-2">
              <div className="w-6 h-6 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center flex-shrink-0">
                <Brain className="w-3 h-3 text-purple-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-purple-700 dark:text-purple-300">AI Suggestion</p>
                <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                  Common fixes: Check power connections, verify settings, restart device if needed.
                </p>
              </div>
            </div>
          </div>
          
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="border-t border-border p-4">
          <div className="flex space-x-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              disabled={sendMessageMutation.isPending}
              data-testid="input-message"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!message.trim() || sendMessageMutation.isPending}
              size="sm"
              data-testid="button-send-message"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
