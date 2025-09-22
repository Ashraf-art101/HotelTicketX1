import { 
  users, tickets, messages, roles, permissions, rolePermissions, userPermissions,
  ticketPhotos, ticketHistory, aiBriefs, scripts, emailTemplates, emailLogs,
  type User, type InsertUser, type Ticket, type InsertTicket, type Message, 
  type InsertMessage, type Role, type InsertRole, type Permission, type AiBrief,
  type TicketPhoto, type TicketHistory
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, count, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // Session store
  sessionStore: session.SessionStore;
  
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  
  // Role operations
  getRole(id: string): Promise<Role | undefined>;
  getRoles(): Promise<Role[]>;
  createRole(role: InsertRole): Promise<Role>;
  
  // Permission operations
  getPermissions(): Promise<Permission[]>;
  getUserPermissions(userId: string): Promise<Permission[]>;
  hasPermission(userId: string, permissionName: string): Promise<boolean>;
  
  // Ticket operations
  getTicket(id: string): Promise<Ticket | undefined>;
  getTickets(filters?: any): Promise<Ticket[]>;
  createTicket(ticket: InsertTicket): Promise<Ticket>;
  updateTicket(id: string, updates: Partial<Ticket>): Promise<Ticket | undefined>;
  getTicketsByUser(userId: string): Promise<Ticket[]>;
  getTicketsByAssignee(assigneeId: string): Promise<Ticket[]>;
  
  // Message operations
  getTicketMessages(ticketId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  
  // Photo operations
  createTicketPhoto(photo: { ticketId: string; filename: string; url: string; uploadedBy: string }): Promise<TicketPhoto>;
  getTicketPhotos(ticketId: string): Promise<TicketPhoto[]>;
  
  // History operations
  createTicketHistory(history: { ticketId: string; userId: string; action: "created" | "updated" | "assigned" | "status_changed" | "commented" | "resolved" | "closed"; oldValue?: any; newValue?: any }): Promise<TicketHistory>;
  getTicketHistory(ticketId: string): Promise<TicketHistory[]>;
  
  // AI Brief operations
  createAiBrief(brief: { ticketId: string; briefText: string; keywords?: any; confidenceScore?: number; aiModel?: string; suggestions?: any }): Promise<AiBrief>;
  getAiBrief(ticketId: string): Promise<AiBrief | undefined>;
  
  // Statistics
  getTicketStats(): Promise<{
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    byPriority: Record<string, number>;
    bySection: Record<string, number>;
  }>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.SessionStore;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async getRole(id: string): Promise<Role | undefined> {
    const [role] = await db.select().from(roles).where(eq(roles.id, id));
    return role || undefined;
  }

  async getRoles(): Promise<Role[]> {
    return await db.select().from(roles).orderBy(asc(roles.name));
  }

  async createRole(role: InsertRole): Promise<Role> {
    const [newRole] = await db
      .insert(roles)
      .values(role)
      .returning();
    return newRole;
  }

  async getPermissions(): Promise<Permission[]> {
    return await db.select().from(permissions).orderBy(asc(permissions.name));
  }

  async getUserPermissions(userId: string): Promise<Permission[]> {
    const userWithRole = await db
      .select({ roleId: users.roleId })
      .from(users)
      .where(eq(users.id, userId));

    if (!userWithRole[0]?.roleId) return [];

    const rolePerms = await db
      .select({ permission: permissions })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, userWithRole[0].roleId));

    return rolePerms.map(rp => rp.permission);
  }

  async hasPermission(userId: string, permissionName: string): Promise<boolean> {
    const userPermissions = await this.getUserPermissions(userId);
    return userPermissions.some(p => p.name === permissionName);
  }

  async getTicket(id: string): Promise<Ticket | undefined> {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));
    return ticket || undefined;
  }

  async getTickets(filters?: any): Promise<Ticket[]> {
    let query = db.select().from(tickets);
    
    if (filters?.status) {
      query = query.where(eq(tickets.status, filters.status));
    }
    if (filters?.section) {
      query = query.where(eq(tickets.section, filters.section));
    }
    if (filters?.assignedTo) {
      query = query.where(eq(tickets.assignedTo, filters.assignedTo));
    }
    
    return await query.orderBy(desc(tickets.createdAt));
  }

  async createTicket(ticket: InsertTicket): Promise<Ticket> {
    const [newTicket] = await db
      .insert(tickets)
      .values(ticket)
      .returning();
    
    // Create history entry
    await this.createTicketHistory({
      ticketId: newTicket.id,
      userId: ticket.createdBy!,
      action: "created" as const,
      newValue: { status: newTicket.status, priority: newTicket.priority }
    });
    
    return newTicket;
  }

  async updateTicket(id: string, updates: Partial<Ticket>): Promise<Ticket | undefined> {
    const [ticket] = await db
      .update(tickets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(tickets.id, id))
      .returning();
    return ticket || undefined;
  }

  async getTicketsByUser(userId: string): Promise<Ticket[]> {
    return await db
      .select()
      .from(tickets)
      .where(eq(tickets.createdBy, userId))
      .orderBy(desc(tickets.createdAt));
  }

  async getTicketsByAssignee(assigneeId: string): Promise<Ticket[]> {
    return await db
      .select()
      .from(tickets)
      .where(eq(tickets.assignedTo, assigneeId))
      .orderBy(desc(tickets.createdAt));
  }

  async getTicketMessages(ticketId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.ticketId, ticketId))
      .orderBy(asc(messages.createdAt));
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db
      .insert(messages)
      .values(message)
      .returning();
    return newMessage;
  }

  async createTicketPhoto(photo: { ticketId: string; filename: string; url: string; uploadedBy: string }): Promise<TicketPhoto> {
    const [newPhoto] = await db
      .insert(ticketPhotos)
      .values(photo)
      .returning();
    return newPhoto;
  }

  async getTicketPhotos(ticketId: string): Promise<TicketPhoto[]> {
    return await db
      .select()
      .from(ticketPhotos)
      .where(eq(ticketPhotos.ticketId, ticketId))
      .orderBy(asc(ticketPhotos.uploadedAt));
  }

  async createTicketHistory(history: { ticketId: string; userId: string; action: "created" | "updated" | "assigned" | "status_changed" | "commented" | "resolved" | "closed"; oldValue?: any; newValue?: any }): Promise<TicketHistory> {
    const [newHistory] = await db
      .insert(ticketHistory)
      .values(history)
      .returning();
    return newHistory;
  }

  async getTicketHistory(ticketId: string): Promise<TicketHistory[]> {
    return await db
      .select()
      .from(ticketHistory)
      .where(eq(ticketHistory.ticketId, ticketId))
      .orderBy(desc(ticketHistory.timestamp));
  }

  async createAiBrief(brief: { ticketId: string; briefText: string; keywords?: any; confidenceScore?: number; aiModel?: string; suggestions?: any }): Promise<AiBrief> {
    const [newBrief] = await db
      .insert(aiBriefs)
      .values(brief)
      .returning();
    return newBrief;
  }

  async getAiBrief(ticketId: string): Promise<AiBrief | undefined> {
    const [brief] = await db
      .select()
      .from(aiBriefs)
      .where(eq(aiBriefs.ticketId, ticketId));
    return brief || undefined;
  }

  async getTicketStats(): Promise<{
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    byPriority: Record<string, number>;
    bySection: Record<string, number>;
  }> {
    const total = await db.select({ count: count() }).from(tickets);
    const openTickets = await db.select({ count: count() }).from(tickets).where(eq(tickets.status, "open"));
    const inProgressTickets = await db.select({ count: count() }).from(tickets).where(eq(tickets.status, "in_progress"));
    const resolvedTickets = await db.select({ count: count() }).from(tickets).where(eq(tickets.status, "resolved"));
    
    const priorityStats = await db
      .select({ priority: tickets.priority, count: count() })
      .from(tickets)
      .groupBy(tickets.priority);
      
    const sectionStats = await db
      .select({ section: tickets.section, count: count() })
      .from(tickets)
      .groupBy(tickets.section);

    return {
      total: total[0].count,
      open: openTickets[0].count,
      inProgress: inProgressTickets[0].count,
      resolved: resolvedTickets[0].count,
      byPriority: Object.fromEntries(priorityStats.map(s => [s.priority, s.count])),
      bySection: Object.fromEntries(sectionStats.map(s => [s.section, s.count]))
    };
  }
}

export const storage = new DatabaseStorage();
