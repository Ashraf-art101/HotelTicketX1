import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { 
  LayoutDashboard, 
  Ticket, 
  Users, 
  Monitor, 
  Wrench, 
  SprayCan, 
  Phone, 
  BarChart, 
  FileText, 
  Settings 
} from "lucide-react";

const navigationItems = [
  {
    title: "Menu",
    items: [
      { icon: LayoutDashboard, label: "Dashboard", path: "/" },
      { icon: Ticket, label: "My Tickets", path: "/tickets" },
      { icon: Users, label: "All Tickets", path: "/tickets" },
    ]
  },
  {
    title: "Departments",
    items: [
      { icon: Monitor, label: "IT", path: "/tickets?section=IT", badge: "5", badgeVariant: "destructive" },
      { icon: Wrench, label: "Engineering", path: "/tickets?section=Engineering", badge: "2", badgeVariant: "secondary" },
      { icon: SprayCan, label: "Housekeeping", path: "/tickets?section=Housekeeping", badge: "3", badgeVariant: "default" },
      { icon: Phone, label: "Reception", path: "/tickets?section=Reception" },
    ]
  },
  {
    title: "Administration",
    items: [
      { icon: BarChart, label: "Analytics", path: "/reports" },
      { icon: FileText, label: "Reports", path: "/reports" },
      { icon: Settings, label: "Settings", path: "/settings" },
    ]
  }
];

export function Sidebar() {
  const [location] = useLocation();

  const isActive = (path: string) => {
    if (path === "/") {
      return location === "/";
    }
    return location.startsWith(path);
  };

  return (
    <aside className="w-64 bg-card border-r border-border" data-testid="sidebar">
      <div className="p-4">
        {navigationItems.map((section, sectionIndex) => (
          <div key={section.title} className={sectionIndex > 0 ? "mt-8 space-y-2" : "space-y-2"}>
            <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {section.title}
            </div>
            <nav className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.path} href={item.path}>
                    <div
                      className={cn(
                        "flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer",
                        isActive(item.path)
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                      data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                    >
                      <Icon className="w-4 h-4 mr-3" />
                      <span className="flex-1">{item.label}</span>
                      {item.badge && (
                        <Badge 
                          variant={item.badgeVariant as any || "secondary"} 
                          className="text-xs px-2 py-1"
                          data-testid={`badge-${item.label.toLowerCase().replace(' ', '-')}`}
                        >
                          {item.badge}
                        </Badge>
                      )}
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>
    </aside>
  );
}
