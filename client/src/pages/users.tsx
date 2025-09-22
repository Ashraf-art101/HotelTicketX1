import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, UserPlus, Shield, Users, Mail, Calendar } from "lucide-react";
import { useState } from "react";

// Mock data for demo - in real app this would come from API
const mockUsers = [
  {
    id: "1",
    name: "John Doe",
    email: "john.doe@hotel.com",
    username: "johndoe",
    role: { name: "IT Admin", id: "1" },
    isActive: true,
    createdAt: "2024-01-15T00:00:00Z",
  },
  {
    id: "2",
    name: "Maria Castro",
    email: "maria.castro@hotel.com",
    username: "mcastro",
    role: { name: "Engineering Manager", id: "2" },
    isActive: true,
    createdAt: "2024-02-01T00:00:00Z",
  },
  {
    id: "3",
    name: "Sarah Wilson",
    email: "sarah.wilson@hotel.com",
    username: "swilson",
    role: { name: "Housekeeping Staff", id: "3" },
    isActive: true,
    createdAt: "2024-01-20T00:00:00Z",
  },
  {
    id: "4",
    name: "Robert Tech",
    email: "robert.tech@hotel.com",
    username: "rtech",
    role: { name: "Engineering Staff", id: "4" },
    isActive: false,
    createdAt: "2024-03-10T00:00:00Z",
  },
];

const roleColors = {
  "IT Admin": "bg-blue-100 text-blue-800 border-blue-200",
  "Engineering Manager": "bg-purple-100 text-purple-800 border-purple-200",
  "Housekeeping Staff": "bg-green-100 text-green-800 border-green-200",
  "Engineering Staff": "bg-orange-100 text-orange-800 border-orange-200",
  "Reception Staff": "bg-pink-100 text-pink-800 border-pink-200",
};

export default function Users() {
  const [searchTerm, setSearchTerm] = useState("");

  // Mock query - replace with real API call
  const { data: users = mockUsers, isLoading } = useQuery({
    queryKey: ["/api/users"],
    queryFn: () => Promise.resolve(mockUsers),
  });

  const filteredUsers = users.filter((user: any) => 
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="title-users">User Management</h1>
              <p className="text-muted-foreground">Manage hotel staff accounts and permissions</p>
            </div>
            <Button data-testid="button-add-user">
              <UserPlus className="w-4 h-4 mr-2" />
              Add User
            </Button>
          </div>

          {/* Search */}
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
                data-testid="input-search-users"
              />
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-total-users">{users.length}</div>
                <p className="text-xs text-muted-foreground">
                  Active staff members
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600" data-testid="text-active-users">
                  {users.filter((u: any) => u.isActive).length}
                </div>
                <p className="text-xs text-muted-foreground">
                  Currently enabled
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Departments</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-departments">5</div>
                <p className="text-xs text-muted-foreground">
                  Different roles
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">New This Month</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-new-users">2</div>
                <p className="text-xs text-muted-foreground">
                  Recent additions
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Users List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span data-testid="text-users-count">{filteredUsers.length} users found</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-16 bg-muted rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8" data-testid="text-no-users">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground">No users found</h3>
                  <p className="text-muted-foreground">Try adjusting your search criteria</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredUsers.map((user: any) => (
                    <div key={user.id} className="flex items-center space-x-4 p-4 rounded-lg border border-border hover:shadow-sm transition-shadow" data-testid={`card-user-${user.id}`}>
                      <Avatar>
                        <AvatarFallback data-testid={`avatar-${user.id}`}>
                          {getInitials(user.name)}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-grow min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className="font-medium text-foreground" data-testid={`text-user-name-${user.id}`}>
                            {user.name}
                          </h3>
                          <Badge 
                            className={roleColors[user.role.name as keyof typeof roleColors] || "bg-gray-100 text-gray-800 border-gray-200"}
                            data-testid={`badge-role-${user.id}`}
                          >
                            {user.role.name}
                          </Badge>
                          {user.isActive ? (
                            <Badge variant="outline" className="text-green-600 border-green-600" data-testid={`badge-status-${user.id}`}>
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-red-600 border-red-600" data-testid={`badge-status-${user.id}`}>
                              Inactive
                            </Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                          <span className="flex items-center space-x-1">
                            <Mail className="w-3 h-3" />
                            <span data-testid={`text-user-email-${user.id}`}>{user.email}</span>
                          </span>
                          <span data-testid={`text-user-username-${user.id}`}>@{user.username}</span>
                          <span data-testid={`text-user-created-${user.id}`}>
                            Joined {new Date(user.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      
                      <Button variant="outline" size="sm" data-testid={`button-edit-user-${user.id}`}>
                        Edit
                      </Button>
                    </div>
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
