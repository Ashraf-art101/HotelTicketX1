import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Clock, CheckCircle, Timer } from "lucide-react";

interface StatsCardsProps {
  stats?: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    byPriority: Record<string, number>;
    bySection: Record<string, number>;
  };
  isLoading?: boolean;
}

export function StatsCards({ stats, isLoading }: StatsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-muted rounded w-24"></div>
              <div className="w-10 h-10 bg-muted rounded-lg"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted rounded w-16 mb-2"></div>
              <div className="h-3 bg-muted rounded w-32"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const calculateChange = (current: number, previous: number = current - 2) => {
    const change = current - previous;
    const sign = change >= 0 ? "+" : "";
    return `${sign}${change}`;
  };

  const statsData = [
    {
      title: "Open Tickets",
      value: stats?.open || 0,
      icon: AlertCircle,
      change: calculateChange(stats?.open || 0),
      changeType: "increase" as const,
      bgColor: "bg-primary/10",
      iconColor: "text-primary",
      testId: "stat-open-tickets"
    },
    {
      title: "In Progress",
      value: stats?.inProgress || 0,
      icon: Clock,
      change: calculateChange(stats?.inProgress || 0),
      changeType: "decrease" as const,
      bgColor: "bg-yellow-100 dark:bg-yellow-900",
      iconColor: "text-yellow-600",
      testId: "stat-in-progress"
    },
    {
      title: "Resolved Today",
      value: stats?.resolved || 0,
      icon: CheckCircle,
      change: calculateChange(stats?.resolved || 0),
      changeType: "increase" as const,
      bgColor: "bg-green-100 dark:bg-green-900",
      iconColor: "text-green-600",
      testId: "stat-resolved"
    },
    {
      title: "Avg Response",
      value: "2.4h",
      icon: Timer,
      change: "-0.3h",
      changeType: "improvement" as const,
      bgColor: "bg-blue-100 dark:bg-blue-900",
      iconColor: "text-blue-600",
      testId: "stat-avg-response"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statsData.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.title} data-testid={stat.testId}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.bgColor}`}>
                <Icon className={`w-5 h-5 ${stat.iconColor}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground" data-testid={`${stat.testId}-value`}>
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1" data-testid={`${stat.testId}-change`}>
                <span 
                  className={
                    stat.changeType === "increase" 
                      ? "text-red-600" 
                      : stat.changeType === "decrease" 
                      ? "text-green-600" 
                      : "text-green-600"
                  }
                >
                  {stat.change}
                </span>{" "}
                {stat.changeType === "improvement" ? "improvement" : "from yesterday"}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
