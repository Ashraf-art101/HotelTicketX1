import { useState } from "react";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { TicketForm } from "@/components/tickets/ticket-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, Filter, MoreVertical, Clock, User, AlertCircle, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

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

export default function Tickets() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sectionFilter, setSectionFilter] = useState<string>("");

  const { data: tickets = [], isLoading, refetch } = useQuery({
    queryKey: ["/api/tickets", { status: statusFilter, section: sectionFilter }],
  });

  const filteredTickets = tickets?.filter((ticket: any) => {
    const matchesSearch = ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ticket.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  }) || [];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="title-tickets">All Tickets</h1>
              <p className="text-muted-foreground">Manage and track hotel maintenance requests</p>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button data-testid="button-create-ticket">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Ticket
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <TicketForm onSuccess={() => refetch()} />
              </DialogContent>
            </Dialog>
          </div>

          {/* Filters */}
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tickets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
                data-testid="input-search-tickets"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed_no_solution">Closed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sectionFilter} onValueChange={setSectionFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-section-filter">
                <SelectValue placeholder="Filter by section" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Sections</SelectItem>
                <SelectItem value="IT">IT</SelectItem>
                <SelectItem value="Engineering">Engineering</SelectItem>
                <SelectItem value="Housekeeping">Housekeeping</SelectItem>
                <SelectItem value="Reception">Reception</SelectItem>
                <SelectItem value="General">General</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tickets List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span data-testid="text-tickets-count">
                  {filteredTickets.length} tickets found
                </span>
                <Button variant="outline" size="sm">
                  <Filter className="w-4 h-4 mr-2" />
                  More Filters
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-20 bg-muted rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="text-center py-8" data-testid="text-no-tickets">
                  <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground">No tickets found</h3>
                  <p className="text-muted-foreground">Try adjusting your search or filter criteria</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredTickets.map((ticket: any) => (
                    <Link
                      key={ticket.id}
                      href={`/tickets/${ticket.id}`}
                      className="block"
                      data-testid={`link-ticket-${ticket.id}`}
                    >
                      <div className={`p-4 rounded-lg bg-background border border-border hover:shadow-md transition-shadow cursor-pointer border-l-4 ${priorityBorderColors[ticket.priority as keyof typeof priorityBorderColors]}`}>
                        <div className="flex items-start space-x-4">
                          <div className="flex-grow min-w-0">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                <h3 className="font-medium text-foreground" data-testid={`text-ticket-number-${ticket.id}`}>
                                  #{ticket.ticketNumber}
                                </h3>
                                <Badge className={statusColors[ticket.status as keyof typeof statusColors]} data-testid={`badge-status-${ticket.id}`}>
                                  {ticket.status.replace('_', ' ')}
                                </Badge>
                                <Badge className={priorityColors[ticket.priority as keyof typeof priorityColors]} data-testid={`badge-priority-${ticket.id}`}>
                                  {ticket.priority}
                                </Badge>
                              </div>
                              <span className="text-xs text-muted-foreground" data-testid={`text-ticket-time-${ticket.id}`}>
                                {format(new Date(ticket.createdAt), 'MMM d, HH:mm')}
                              </span>
                            </div>
                            
                            <p className="text-sm text-foreground mb-2" data-testid={`text-ticket-title-${ticket.id}`}>
                              {ticket.title}
                            </p>
                            
                            <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                              <span className="flex items-center space-x-1">
                                <User className="w-3 h-3" />
                                <span data-testid={`text-ticket-creator-${ticket.id}`}>Created by user</span>
                              </span>
                              <span className="flex items-center space-x-1">
                                <Clock className="w-3 h-3" />
                                <span data-testid={`text-ticket-section-${ticket.id}`}>{ticket.section}</span>
                              </span>
                              {ticket.estimatedTimeMinutes && (
                                <span className="flex items-center space-x-1">
                                  <AlertCircle className="w-3 h-3" />
                                  <span data-testid={`text-ticket-estimate-${ticket.id}`}>
                                    {ticket.estimatedTimeMinutes}min estimated
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <Button variant="ghost" size="sm" data-testid={`button-ticket-menu-${ticket.id}`}>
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
        </main>
      </div>
    </div>
  );
}
