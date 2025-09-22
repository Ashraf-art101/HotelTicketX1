import { MailService } from '@sendgrid/mail';
import type { Ticket } from '@shared/schema';

const mailService = new MailService();

if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

interface EmailParams {
  to: string;
  from?: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  try {
    if (!process.env.SENDGRID_API_KEY) {
      console.warn("SendGrid API key not configured, skipping email");
      return false;
    }

    await mailService.send({
      to: params.to,
      from: params.from || process.env.FROM_EMAIL || "noreply@hotelticketx.com",
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export async function sendTicketNotification(ticket: Ticket, action: 'created' | 'updated' | 'assigned' | 'resolved'): Promise<boolean> {
  try {
    const subject = `Hotel Ticket #${ticket.ticketNumber} - ${action.charAt(0).toUpperCase() + action.slice(1)}`;
    
    const html = `
      <h2>Hotel Ticket Update</h2>
      <p><strong>Ticket #:</strong> ${ticket.ticketNumber}</p>
      <p><strong>Title:</strong> ${ticket.title}</p>
      <p><strong>Section:</strong> ${ticket.section}</p>
      <p><strong>Priority:</strong> ${ticket.priority}</p>
      <p><strong>Status:</strong> ${ticket.status}</p>
      <p><strong>Action:</strong> ${action}</p>
      <p><strong>Description:</strong></p>
      <p>${ticket.description}</p>
      <hr>
      <p>View this ticket in the Hotel TicketX system.</p>
    `;

    const text = `
      Hotel Ticket #${ticket.ticketNumber} - ${action}
      
      Title: ${ticket.title}
      Section: ${ticket.section}
      Priority: ${ticket.priority}
      Status: ${ticket.status}
      
      Description: ${ticket.description}
    `;

    // In a real implementation, you would determine the recipient email
    // based on the ticket assignment, department, or notification preferences
    const recipientEmail = process.env.ADMIN_EMAIL || "admin@hotelticketx.com";

    return await sendEmail({
      to: recipientEmail,
      from: process.env.FROM_EMAIL || "notifications@hotelticketx.com",
      subject,
      text,
      html
    });
  } catch (error) {
    console.error("Failed to send ticket notification:", error);
    return false;
  }
}

export async function sendWelcomeEmail(userEmail: string, userName: string): Promise<boolean> {
  const subject = "Welcome to Hotel TicketX";
  
  const html = `
    <h2>Welcome to Hotel TicketX!</h2>
    <p>Hello ${userName},</p>
    <p>Your account has been created successfully. You can now access the hotel ticketing system.</p>
    <p>If you have any questions, please contact the IT department.</p>
    <p>Best regards,<br>Hotel TicketX Team</p>
  `;

  const text = `
    Welcome to Hotel TicketX!
    
    Hello ${userName},
    
    Your account has been created successfully. You can now access the hotel ticketing system.
    
    If you have any questions, please contact the IT department.
    
    Best regards,
    Hotel TicketX Team
  `;

  return await sendEmail({
    to: userEmail,
    from: process.env.FROM_EMAIL || "welcome@hotelticketx.com",
    subject,
    text,
    html
  });
}
