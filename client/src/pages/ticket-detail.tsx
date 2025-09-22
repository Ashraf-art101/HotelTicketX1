import { useParams } from "wouter";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { TicketChat } from "@/components/tickets/ticket-chat";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { ArrowLeft, Clock, User, Calendar, Brain, Image, Edit, Save } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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

export default function TicketDetail() {
  const { id } = useParams();
  const [isEditing, setIsEditing] = useState(false);
  const [editStatus, setEditStatus] = useState("");
  const [editPriority, setEditPriority] = useState("");

  const { data: ticket, isLoading } = useQuery({
    queryKey: ["/api/tickets", id],
  });

  const { data: aiAnalysis } = useQuery({
    queryKey: ["/api/tickets", id, "ai-analysis"],
    enabled: !!ticket,
  });

  const { data: photos } = useQuery({
    queryKey: ["/api/tickets", id, "photos"],
    enabled: !!ticket,
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: any) => {
      const response = await fetch(`/api/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update ticket");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets", id] });
      setIsEditing(false);
    },
  });

  const handleSave = () => {
    const updates: any = {};
    if (editStatus && editStatus !== ticket?.status) {
      updates.status = editStatus;
    }
    if (editPriority && editPriority !== ticket?.priority) {
      updates.priority = editPriority;
    }
    
    if (Object.keys(updates).length > 0) {
      updateMutation.mutate(updates);
    } else {
      setIsEditing(false);
    }
  };

  if (isLoading || !ticket) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex">
          <Sidebar />
          <main className="flex-1 p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-muted rounded w-1/4"></div>
              <div className="h-32 bg-muted rounded"></div>
              <div className="h-64 bg-muted rounded"></div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="mb-6">
            <Link href="/tickets" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4" data-testid="link-back-to-tickets">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back to tickets
            </Link>
            
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground" data-testid="title-ticket-detail">
                  Ticket #{ticket.ticketNumber}
                </h1>
                <p className="text-muted-foreground" data-testid="text-ticket-title">{ticket.title}</p>
              </div>
              
              <div className="flex items-center space-x-2">
                {isEditing ? (
                  <>
                    <Button variant="outline" onClick={() => setIsEditing(false)} data-testid="button-cancel-edit">
                      Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={updateMutation.isPending} data-testid="button-save-changes">
                      <Save className="w-4 h-4 mr-2" />
                      {updateMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                  </>
                ) : (
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setIsEditing(true);
                      setEditStatus(ticket.status);
                      setEditPriority(ticket.priority);
                    }}
                    data-testid="button-edit-ticket"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Ticket Details */}
              <Card>
                <CardHeader>
                  <CardTitle data-testid="title-ticket-info">Ticket Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-4">
                    {isEditing ? (
                      <Select value={editStatus} onValueChange={setEditStatus}>
                        <SelectTrigger className="w-[200px]" data-testid="select-edit-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="closed_no_solution">Closed</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge className={statusColors[ticket.status as keyof typeof statusColors]} data-testid="badge-ticket-status">
                        {ticket.status.replace('_', ' ')}
                      </Badge>
                    )}
                    
                    {isEditing ? (
                      <Select value={editPriority} onValueChange={setEditPriority}>
                        <SelectTrigger className="w-[200px]" data-testid="select-edit-priority">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="important">Important</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge className={priorityColors[ticket.priority as keyof typeof priorityColors]} data-testid="badge-ticket-priority">
                        {ticket.priority}
                      </Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="flex items-center space-x-1 text-muted-foreground mb-1">
                        <Calendar className="w-3 h-3" />
                        <span>Created</span>
                      </div>
                      <span className="font-medium" data-testid="text-ticket-created">
                        {format(new Date(ticket.createdAt), 'MMM d, yyyy')}
                      </span>
                    </div>
                    
                    <div>
                      <div className="flex items-center space-x-1 text-muted-foreground mb-1">
                        <User className="w-3 h-3" />
                        <span>Section</span>
                      </div>
                      <span className="font-medium" data-testid="text-ticket-section">{ticket.section}</span>
                    </div>
                    
                    {ticket.estimatedTimeMinutes && (
                      <div>
                        <div className="flex items-center space-x-1 text-muted-foreground mb-1">
                          <Clock className="w-3 h-3" />
                          <span>Estimate</span>
                        </div>
                        <span className="font-medium" data-testid="text-ticket-estimate">
                          {ticket.estimatedTimeMinutes} min
                        </span>
                      </div>
                    )}
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-semibold mb-2">Description</h4>
                    <p className="text-sm leading-relaxed" data-testid="text-ticket-description">
                      {ticket.description}
                    </p>
                  </div>

                  {/* Photos */}
                  {photos && photos.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="font-semibold mb-2 flex items-center">
                          <Image className="w-4 h-4 mr-2" />
                          Attachments
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {photos.map((photo: any) => (
                            <div key={photo.id} className="border rounded-lg overflow-hidden" data-testid={`img-attachment-${photo.id}`}>
                              <img 
                                src={photo.url} 
                                alt={photo.filename}
                                className="w-full h-32 object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* AI Analysis */}
              {aiAnalysis && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center" data-testid="title-ai-analysis">
                      <Brain className="w-5 h-5 mr-2 text-purple-600" />
                      AI Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2">Summary</h4>
                      <p className="text-sm" data-testid="text-ai-summary">{aiAnalysis.briefText}</p>
                    </div>
                    
                    {aiAnalysis.suggestions && aiAnalysis.suggestions.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-2">Suggestions</h4>
                        <ul className="text-sm space-y-1">
                          {aiAnalysis.suggestions.map((suggestion: string, index: number) => (
                            <li key={index} className="flex items-start space-x-2" data-testid={`text-ai-suggestion-${index}`}>
                              <span className="text-purple-600">•</span>
                              <span>{suggestion}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {aiAnalysis.keywords && aiAnalysis.keywords.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-2">Keywords</h4>
                        <div className="flex flex-wrap gap-1">
                          {aiAnalysis.keywords.map((keyword: string, index: number) => (
                            <Badge key={index} variant="outline" className="text-xs" data-testid={`badge-keyword-${index}`}>
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {aiAnalysis.confidenceScore && (
                      <div className="text-xs text-muted-foreground" data-testid="text-ai-confidence">
                        Confidence: {Math.round(aiAnalysis.confidenceScore * 100)}%
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column - Chat */}
            <div>
              <TicketChat ticketId={id!} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
