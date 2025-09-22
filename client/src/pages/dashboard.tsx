import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { RecentTickets } from "@/components/dashboard/recent-tickets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Plus, Brain, Download, Monitor, Wrench, SprayCan, Phone } from "lucide-react";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/stats/tickets"],
  });

  const { data: tickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: ["/api/tickets"],
  });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground" data-testid="title-dashboard">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back! Here's what's happening at your hotel.</p>
          </div>

          <StatsCards stats={stats as any} isLoading={statsLoading} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
            {/* Recent Tickets */}
            <div className="lg:col-span-2">
              <RecentTickets tickets={tickets as any} isLoading={ticketsLoading} />
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle data-testid="title-quick-actions">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button className="w-full" data-testid="button-create-ticket">
                    <Plus className="w-4 h-4 mr-2" />
                    Create New Ticket
                  </Button>
                  <Button variant="secondary" className="w-full" data-testid="button-ai-analysis">
                    <Brain className="w-4 h-4 mr-2" />
                    AI Analysis
                  </Button>
                  <Button variant="outline" className="w-full" data-testid="button-export-report">
                    <Download className="w-4 h-4 mr-2" />
                    Export Report
                  </Button>
                </CardContent>
              </Card>

              {/* Department Status */}
              <Card>
                <CardHeader>
                  <CardTitle data-testid="title-department-status">Department Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-800">
                    <div className="flex items-center space-x-2">
                      <Monitor className="w-4 h-4 text-red-600" />
                      <span className="font-medium text-red-700 dark:text-red-300" data-testid="text-department-it">IT</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-red-600" data-testid="text-it-status">5 urgent</span>
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-950 rounded-lg border border-yellow-200 dark:border-yellow-800">
                    <div className="flex items-center space-x-2">
                      <Wrench className="w-4 h-4 text-yellow-600" />
                      <span className="font-medium text-yellow-700 dark:text-yellow-300" data-testid="text-department-engineering">Engineering</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-yellow-600" data-testid="text-engineering-status">2 active</span>
                      <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center space-x-2">
                      <SprayCan className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-green-700 dark:text-green-300" data-testid="text-department-housekeeping">Housekeeping</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-green-600" data-testid="text-housekeeping-status">All clear</span>
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center space-x-2">
                      <Phone className="w-4 h-4 text-blue-600" />
                      <span className="font-medium text-blue-700 dark:text-blue-300" data-testid="text-department-reception">Reception</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-blue-600" data-testid="text-reception-status">1 pending</span>
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
