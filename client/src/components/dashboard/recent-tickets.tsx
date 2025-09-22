import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MoreVertical, User, Clock, Brain } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

interface RecentTicketsProps {
  tickets?: Array<{
    id: string;
    ticketNumber: number;
    title: string;
    description: string;
    status: string;
    priority: string;
    section: string;
    createdBy?: string;
    createdAt: string;
    estimatedTimeMinutes?: number;
  }>;
  isLoading?: boolean;
}

const priorityColors = {
  low: "bg-gray-100 text-gray-800 border-gray-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  important: "bg-orange-100 text-orange-800 border-orange-200",
  critical: "bg-red-100 text-red-800 border-red-200",
};

const statusColors = {
  open: "bg-blue-100 text-blue-800 border-blue-200",
  holding: "bg-gray-100 text-gray-800 border-gray-200",
  in_progress: "bg-yellow-100 text-yellow-800 border-yellow-200",
  resolved: "bg-green-100 text-green-800 border-green-200",
  closed_no_solution: "bg-gray-100 text-gray-800 border-gray-200",
};

const priorityBorderColors = {
  low: "border-l-gray-400",
  medium: "border-l-yellow-400",
  important: "border-l-orange-400",
  critical: "border-l-red-400",
};

export function RecentTickets({ tickets, isLoading }: RecentTicketsProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Tickets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-20 bg-muted rounded-lg"></div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  const recentTickets = tickets?.slice(0, 5) || [];

  const getInitials = (name: string) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';
  };

  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const ticketDate = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - ticketDate.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes} min ago`;
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)} hour${Math.floor(diffInMinutes / 60) !== 1 ? 's' : ''} ago`;
    } else {
      return format(ticketDate, 'MMM d, HH:mm');
    }
  };

  return (
    <Card data-testid="recent-tickets-card">
      <CardHeader className="border-b border-border">
        <div className="flex items-center justify-between">
          <CardTitle data-testid="title-recent-tickets">Recent Tickets</CardTitle>
          <Link href="/tickets">
            <Button variant="ghost" size="sm" className="text-primary hover:underline" data-testid="link-view-all-tickets">
              View All
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        {recentTickets.length === 0 ? (
          <div className="text-center py-8" data-testid="text-no-recent-tickets">
            <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground">No recent tickets</h3>
            <p className="text-muted-foreground">New tickets will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentTickets.map((ticket, index) => (
              <Link key={ticket.id} href={`/tickets/${ticket.id}`}>
                <div 
                  className={`p-4 rounded-lg bg-background border border-border hover:shadow-md transition-shadow cursor-pointer border-l-4 ${priorityBorderColors[ticket.priority as keyof typeof priorityBorderColors]}`}
                  data-testid={`recent-ticket-${ticket.id}`}
                >
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="text-xs">
                          {ticket.section.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    
                    <div className="flex-grow min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium text-foreground" data-testid={`ticket-number-${ticket.id}`}>
                            #{ticket.ticketNumber}
                          </h3>
                          <Badge className={statusColors[ticket.status as keyof typeof statusColors]} data-testid={`ticket-status-${ticket.id}`}>
                            {ticket.status.replace('_', ' ')}
                          </Badge>
                          <Badge className={priorityColors[ticket.priority as keyof typeof priorityColors]} data-testid={`ticket-priority-${ticket.id}`}>
                            {ticket.priority}
                          </Badge>
                          {index === 0 && ticket.priority === 'critical' && (
                            <Badge className="bg-purple-100 text-purple-800 border-purple-200" data-testid={`ticket-ai-analyzed-${ticket.id}`}>
                              AI Analyzed
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground" data-testid={`ticket-time-${ticket.id}`}>
                          {getTimeAgo(ticket.createdAt)}
                        </span>
                      </div>
                      
                      <p className="text-sm text-foreground mb-2" data-testid={`ticket-title-${ticket.id}`}>
                        {ticket.title}
                      </p>
                      
                      {index === 0 && ticket.priority === 'critical' && (
                        <div className="mt-2 p-2 bg-purple-50 dark:bg-purple-950 rounded text-xs" data-testid={`ticket-ai-suggestion-${ticket.id}`}>
                          <span className="font-medium text-purple-700 dark:text-purple-300">AI Suggestion:</span>{" "}
                          Check power supply, verify connections, test with backup equipment
                        </div>
                      )}
                      
                      <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center space-x-1">
                          <User className="w-3 h-3" />
                          <span data-testid={`ticket-creator-${ticket.id}`}>Staff Member</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span data-testid={`ticket-section-${ticket.id}`}>{ticket.section}</span>
                        </span>
                        {ticket.estimatedTimeMinutes && (
                          <span className="flex items-center space-x-1">
                            <Brain className="w-3 h-3" />
                            <span data-testid={`ticket-estimate-${ticket.id}`}>
                              {ticket.estimatedTimeMinutes}min estimated
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <Button variant="ghost" size="sm" data-testid={`ticket-menu-${ticket.id}`}>
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
