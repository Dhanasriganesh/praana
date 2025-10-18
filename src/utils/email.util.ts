import nodemailer, { Transporter } from 'nodemailer';
import config from '../config';

/**
 * Email Utility
 * Centralized email sending service for all application emails
 */

interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

const transporter: Transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port === 465,
  auth: {
    user: config.email.user,
    pass: config.email.password
  }
});

export const sendWelcomeEmail = async (email: string, name: string): Promise<EmailResult> => {
  try {
    const mailOptions = {
      from: { name: 'Praana', address: config.email.from },
      to: email,
      subject: 'Welcome to Praana!',
      text: `Hi ${name},\n\nWelcome to Praana! We're excited to have you on board.\n\nStart tracking your wellness journey today.\n\nBest regards,\nThe Praana Team`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4CAF50;">Welcome to Praana!</h2>
          <p>Hi ${name},</p>
          <p>Welcome to Praana! We're excited to have you on board.</p>
          <p>Start tracking your wellness journey today.</p>
          <br>
          <p>Best regards,<br><strong>The Praana Team</strong></p>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

export const sendPasswordResetEmail = async (email: string, name: string, resetLink: string): Promise<EmailResult> => {
  try {
    await transporter.verify();
    
    const mailOptions = {
      from: { name: 'Praana', address: config.email.from },
      to: email,
      subject: 'Reset Your Praana Password',
      text: `Hello ${name},\n\nWe received a request to reset your password for your Praana account.\n\nTo reset your password, click the link below:\n${resetLink}\n\nThis link will expire in 1 hour.\n\nIf you didn't request this password reset, please ignore this email.\n\nBest regards,\nThe Praana Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 700px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: #ffffff; padding: 0; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); overflow: hidden;">
            <div style="background: linear-gradient(135deg, #4CAF50 0%, #2E7D32 100%); padding: 30px; text-align: center; color: white;">
              <div style="font-size: 28px; font-weight: bold; margin-bottom: 15px;">🌱 Praana</div>
              <h1 style="margin: 0; font-size: 24px;">Reset Your Password</h1>
            </div>
            <div style="padding: 30px;">
              <div style="font-size: 18px; font-weight: bold; color: #2c3e50; margin-bottom: 20px;">Hello ${name},</div>
              <p>We received a request to reset your password for your Praana account. If you made this request, click the button below to reset your password.</p>
              <div style="background: linear-gradient(135deg, #e8f5e8 0%, #d4f4d4 100%); padding: 25px; border-radius: 8px; margin: 25px 0; text-align: center; border: 2px solid #4CAF50;">
                <h3 style="color: #4CAF50; margin: 0 0 15px 0;">Reset Your Password</h3>
                <p style="margin: 10px 0; color: #666;">Click the button below to create a new password</p>
                <a href="${resetLink}" style="display: inline-block; background-color: #4CAF50; color: white; padding: 15px 40px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 15px 0; font-size: 16px;">Reset Password</a>
                <p style="margin: 15px 0 0 0; font-size: 12px; color: #666;">This link will expire in 1 hour</p>
              </div>
              <div style="background-color: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 15px; margin: 20px 0; font-size: 14px;">
                <strong>🔒 Security Note:</strong> If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
              </div>
              <div style="background-color: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 15px; margin: 20px 0; font-size: 14px; word-break: break-all;">
                <strong>Can't click the button?</strong><br>
                Copy and paste this link into your browser:<br>
                <a href="${resetLink}" style="color: #4CAF50;">${resetLink}</a>
              </div>
            </div>
            <div style="text-align: center; padding: 20px; background-color: #f8f9fa; color: #666; font-size: 14px;">
              <p><strong>Praana - Your Wellness Journey</strong></p>
              <p>Email: <a href="mailto:support@praana.app" style="color: #4CAF50; text-decoration: none;">support@praana.app</a></p>
              <p style="margin-top: 15px; color: #999; font-size: 12px;">© ${new Date().getFullYear()} Praana. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

