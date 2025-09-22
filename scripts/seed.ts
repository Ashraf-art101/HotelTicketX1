import { db } from "../server/db";
import { 
  users, 
  roles, 
  permissions, 
  rolePermissions, 
  tickets, 
  messages,
  aiBriefs,
  scripts,
  emailTemplates
} from "../shared/schema";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function seedDatabase() {
  console.log("🌱 Starting database seeding...");

  try {
    // Create permissions
    console.log("Creating permissions...");
    const permissionsData = [
      { name: "view_tickets", description: "View tickets" },
      { name: "create_tickets", description: "Create new tickets" },
      { name: "assign_tickets", description: "Assign tickets to users" },
      { name: "close_tickets", description: "Close tickets" },
      { name: "manage_users", description: "Manage user accounts" },
      { name: "manage_roles", description: "Manage roles and permissions" },
      { name: "view_reports", description: "View analytics and reports" },
      { name: "manage_scripts", description: "Manage troubleshooting scripts" },
      { name: "view_ai_analysis", description: "View AI ticket analysis" },
    ];

    const createdPermissions = await db.insert(permissions).values(permissionsData).returning();
    console.log(`✅ Created ${createdPermissions.length} permissions`);

    // Create roles
    console.log("Creating roles...");
    const rolesData = [
      { name: "Super Admin", description: "Full system access" },
      { name: "IT Admin", description: "IT department administrator" },
      { name: "Engineering Manager", description: "Engineering department manager" },
      { name: "Housekeeping Manager", description: "Housekeeping department manager" },
      { name: "Reception Manager", description: "Reception department manager" },
      { name: "IT Staff", description: "IT department staff member" },
      { name: "Engineering Staff", description: "Engineering department staff member" },
      { name: "Housekeeping Staff", description: "Housekeeping department staff member" },
      { name: "Reception Staff", description: "Reception department staff member" },
    ];

    const createdRoles = await db.insert(roles).values(rolesData).returning();
    console.log(`✅ Created ${createdRoles.length} roles`);

    // Assign permissions to roles
    console.log("Assigning permissions to roles...");
    const superAdminRole = createdRoles.find(r => r.name === "Super Admin")!;
    const itAdminRole = createdRoles.find(r => r.name === "IT Admin")!;
    const engineeringManagerRole = createdRoles.find(r => r.name === "Engineering Manager")!;

    // Super Admin gets all permissions
    const superAdminPermissions = createdPermissions.map(p => ({
      roleId: superAdminRole.id,
      permissionId: p.id,
    }));

    // IT Admin gets most permissions
    const itAdminPermissions = createdPermissions
      .filter(p => !["manage_roles"].includes(p.name))
      .map(p => ({
        roleId: itAdminRole.id,
        permissionId: p.id,
      }));

    // Engineering Manager gets department-specific permissions
    const engineeringManagerPermissions = createdPermissions
      .filter(p => ["view_tickets", "create_tickets", "assign_tickets", "close_tickets", "view_reports", "view_ai_analysis"].includes(p.name))
      .map(p => ({
        roleId: engineeringManagerRole.id,
        permissionId: p.id,
      }));

    await db.insert(rolePermissions).values([
      ...superAdminPermissions,
      ...itAdminPermissions,
      ...engineeringManagerPermissions,
    ]);

    console.log("✅ Assigned permissions to roles");

    // Create users
    console.log("Creating users...");
    const hashedPassword = await hashPassword("password123");

    const usersData = [
      {
        name: "Admin User",
        email: "admin@hotelticketx.com",
        username: "admin",
        password: hashedPassword,
        roleId: superAdminRole.id,
        isActive: true,
      },
      {
        name: "John Smith",
        email: "john.smith@hotelticketx.com",
        username: "jsmith",
        password: hashedPassword,
        roleId: itAdminRole.id,
        isActive: true,
      },
      {
        name: "Maria Castro",
        email: "maria.castro@hotelticketx.com",
        username: "mcastro",
        password: hashedPassword,
        roleId: engineeringManagerRole.id,
        isActive: true,
      },
      {
        name: "Sarah Wilson",
        email: "sarah.wilson@hotelticketx.com",
        username: "swilson",
        password: hashedPassword,
        roleId: createdRoles.find(r => r.name === "Housekeeping Staff")!.id,
        isActive: true,
      },
      {
        name: "Robert Tech",
        email: "robert.tech@hotelticketx.com",
        username: "rtech",
        password: hashedPassword,
        roleId: createdRoles.find(r => r.name === "Engineering Staff")!.id,
        isActive: true,
      },
    ];

    const createdUsers = await db.insert(users).values(usersData).returning();
    console.log(`✅ Created ${createdUsers.length} users`);

    // Create sample tickets
    console.log("Creating sample tickets...");
    const adminUser = createdUsers.find(u => u.username === "admin")!;
    const johnSmith = createdUsers.find(u => u.username === "jsmith")!;
    const mariaCastro = createdUsers.find(u => u.username === "mcastro")!;
    const sarahWilson = createdUsers.find(u => u.username === "swilson")!;

    const ticketsData = [
      {
        section: "Engineering" as const,
        priority: "critical" as const,
        status: "open" as const,
        title: "AC unit not working in Room 205",
        description: "The air conditioning unit in room 205 has completely stopped working. Guests are complaining about the heat and demanding a room change. This needs immediate attention as it's affecting guest satisfaction.",
        estimatedTimeMinutes: 45,
        createdBy: mariaCastro.id,
        assignedTo: createdUsers.find(u => u.username === "rtech")!.id,
      },
      {
        section: "IT" as const,
        priority: "medium" as const,
        status: "in_progress" as const,
        title: "Wi-Fi password reset needed for conference room",
        description: "The conference room Wi-Fi password needs to be reset as it was compromised. Several business clients are unable to connect for their meetings.",
        estimatedTimeMinutes: 15,
        createdBy: johnSmith.id,
        assignedTo: johnSmith.id,
      },
      {
        section: "Housekeeping" as const,
        priority: "low" as const,
        status: "resolved" as const,
        title: "TV remote not responding in Room 312",
        description: "Guest reported that the TV remote in room 312 is not working. They cannot change channels or adjust volume.",
        estimatedTimeMinutes: 10,
        createdBy: sarahWilson.id,
        assignedTo: sarahWilson.id,
      },
      {
        section: "Reception" as const,
        priority: "important" as const,
        status: "open" as const,
        title: "Phone system issue at front desk",
        description: "The main phone line at the front desk is experiencing intermittent issues. Calls are dropping and some incoming calls are not going through.",
        estimatedTimeMinutes: 30,
        createdBy: adminUser.id,
        assignedTo: johnSmith.id,
      },
      {
        section: "Engineering" as const,
        priority: "medium" as const,
        status: "holding" as const,
        title: "Elevator making unusual noises",
        description: "The main elevator is making strange grinding noises between floors 3 and 4. While still functional, it may indicate a mechanical issue that needs inspection.",
        estimatedTimeMinutes: 120,
        createdBy: mariaCastro.id,
        assignedTo: createdUsers.find(u => u.username === "rtech")!.id,
      },
    ];

    const createdTickets = await db.insert(tickets).values(ticketsData).returning();
    console.log(`✅ Created ${createdTickets.length} tickets`);

    // Create sample messages
    console.log("Creating sample messages...");
    const firstTicket = createdTickets[0];
    const messagesData = [
      {
        ticketId: firstTicket.id,
        senderId: mariaCastro.id,
        message: "The AC unit in room 205 is completely dead. Guests are complaining about the heat. This needs immediate attention!",
        isSystem: false,
      },
      {
        ticketId: firstTicket.id,
        senderId: createdUsers.find(u => u.username === "rtech")!.id,
        message: "On my way to room 205. I'll check the circuit breaker and AC unit. Should be resolved within 30 minutes.",
        isSystem: false,
      },
      {
        ticketId: firstTicket.id,
        senderId: null,
        message: "Ticket assigned to Engineering Team",
        isSystem: true,
      },
    ];

    const createdMessages = await db.insert(messages).values(messagesData).returning();
    console.log(`✅ Created ${createdMessages.length} messages`);

    // Create AI analysis for the first ticket
    console.log("Creating AI analysis...");
    const aiBriefsData = [
      {
        ticketId: firstTicket.id,
        briefText: "Critical HVAC system failure in guest room requiring immediate attention. High priority due to guest satisfaction impact.",
        keywords: ["AC", "HVAC", "cooling", "guest room", "temperature"],
        confidenceScore: 0.95,
        aiModel: "gpt-5",
        suggestions: [
          "Check circuit breaker for AC unit",
          "Verify thermostat settings and battery",
          "Inspect AC unit for mechanical issues",
          "Test with backup cooling if available",
          "Arrange temporary guest relocation if repair takes longer than 1 hour"
        ],
      },
    ];

    await db.insert(aiBriefs).values(aiBriefsData);
    console.log("✅ Created AI analysis");

    // Create troubleshooting scripts
    console.log("Creating troubleshooting scripts...");
    const scriptsData = [
      {
        name: "AC Unit Basic Troubleshooting",
        content: `1. Check circuit breaker - ensure it's not tripped
2. Verify thermostat settings - temperature and mode
3. Check for clogged air filters
4. Inspect vents for blockages
5. Test manual controls on unit
6. Check for error codes on display
7. If issue persists, contact HVAC specialist`,
        triggerKeywords: ["AC", "air conditioning", "cooling", "temperature", "HVAC"],
        applicableSections: ["Engineering"],
        createdBy: mariaCastro.id,
      },
      {
        name: "TV Remote Troubleshooting",
        content: `1. Check battery levels in remote
2. Verify IR sensor alignment
3. Test with universal remote
4. Check TV power and input settings
5. Clean battery contacts if needed
6. Replace batteries if low
7. If remote still doesn't work, replace remote`,
        triggerKeywords: ["TV", "remote", "television", "channels"],
        applicableSections: ["Housekeeping"],
        createdBy: sarahWilson.id,
      },
      {
        name: "Wi-Fi Connection Issues",
        content: `1. Check router power and status lights
2. Verify network cables are connected
3. Restart router (power cycle)
4. Check for interference sources
5. Test with different devices
6. Verify network settings
7. Contact ISP if internet connection is down`,
        triggerKeywords: ["Wi-Fi", "internet", "network", "connection"],
        applicableSections: ["IT"],
        createdBy: johnSmith.id,
      },
    ];

    await db.insert(scripts).values(scriptsData);
    console.log("✅ Created troubleshooting scripts");

    // Create email templates
    console.log("Creating email templates...");
    const emailTemplatesData = [
      {
        name: "Ticket Created",
        subject: "New Ticket Created - #{ticketNumber}",
        htmlContent: `
          <h2>New Ticket Created</h2>
          <p><strong>Ticket #:</strong> {ticketNumber}</p>
          <p><strong>Title:</strong> {title}</p>
          <p><strong>Priority:</strong> {priority}</p>
          <p><strong>Section:</strong> {section}</p>
          <p><strong>Description:</strong></p>
          <p>{description}</p>
          <p>Please log in to the system to view and manage this ticket.</p>
        `,
        textContent: `New Ticket Created - #{ticketNumber}\n\nTitle: {title}\nPriority: {priority}\nSection: {section}\n\nDescription: {description}\n\nPlease log in to the system to view and manage this ticket.`,
        variables: ["ticketNumber", "title", "priority", "section", "description"],
        createdBy: adminUser.id,
      },
      {
        name: "Ticket Assigned",
        subject: "Ticket Assigned to You - #{ticketNumber}",
        htmlContent: `
          <h2>Ticket Assigned</h2>
          <p>A ticket has been assigned to you:</p>
          <p><strong>Ticket #:</strong> {ticketNumber}</p>
          <p><strong>Title:</strong> {title}</p>
          <p><strong>Priority:</strong> {priority}</p>
          <p><strong>Estimated Time:</strong> {estimatedTime} minutes</p>
          <p>Please log in to the system to start working on this ticket.</p>
        `,
        textContent: `Ticket Assigned - #{ticketNumber}\n\nA ticket has been assigned to you:\nTitle: {title}\nPriority: {priority}\nEstimated Time: {estimatedTime} minutes\n\nPlease log in to the system to start working on this ticket.`,
        variables: ["ticketNumber", "title", "priority", "estimatedTime"],
        createdBy: adminUser.id,
      },
    ];

    await db.insert(emailTemplates).values(emailTemplatesData);
    console.log("✅ Created email templates");

    console.log("\n🎉 Database seeding completed successfully!");
    console.log("\n📋 Summary:");
    console.log(`- ${createdPermissions.length} permissions created`);
    console.log(`- ${createdRoles.length} roles created`);
    console.log(`- ${createdUsers.length} users created`);
    console.log(`- ${createdTickets.length} tickets created`);
    console.log(`- ${createdMessages.length} messages created`);
    console.log("- 1 AI analysis created");
    console.log("- 3 troubleshooting scripts created");
    console.log("- 2 email templates created");

    console.log("\n👤 Test Accounts:");
    console.log("Username: admin | Password: password123 | Role: Super Admin");
    console.log("Username: jsmith | Password: password123 | Role: IT Admin");
    console.log("Username: mcastro | Password: password123 | Role: Engineering Manager");
    console.log("Username: swilson | Password: password123 | Role: Housekeeping Staff");
    console.log("Username: rtech | Password: password123 | Role: Engineering Staff");

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run the seeding function
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then(() => {
      console.log("✅ Seeding completed, exiting...");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Seeding failed:", error);
      process.exit(1);
    });
}

export { seedDatabase };
