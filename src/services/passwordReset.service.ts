import userModel from '../models/user.model';
import passwordResetModel from '../models/passwordReset.model';
import { hashPassword, validatePasswordStrength } from '../utils/password.util';
import { sendPasswordResetEmail } from '../utils/email.util';
import crypto from 'crypto';

/**
 * Password Reset Service
 * Handles password reset logic and token management
 */

class PasswordResetService {
  /**
   * Request password reset
   * @param email - User email
   * @returns Reset request result
   */
  async requestPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
    // Find user by email
    const user = await userModel.findByEmail(email);
    if (!user) {
      // Don't reveal if email exists or not for security
      return {
        success: true,
        message: 'If an account with that email exists, a password reset link has been sent.'
      };
    }

    // Generate secure random token
    const token = crypto.randomBytes(32).toString('hex');
    
    // Set expiration time (1 hour from now)
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    // Clean up any existing tokens for this user
    await passwordResetModel.deleteExpiredTokens(user.id);

    // Create new reset token
    await passwordResetModel.create({
      user_id: user.id,
      token: token,
      expires_at: expiresAt.toISOString(),
      used: false,
      created_at: new Date().toISOString()
    });

    // Create reset link
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${token}`;

    // Send reset email (non-blocking)
    sendPasswordResetEmail(user.email, user.name, resetLink).catch(() => {
      // Don't fail the request if email fails
    });

    return {
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.'
    };
  }

  /**
   * Reset password with token
   * @param token - Reset token
   * @param newPassword - New password
   * @returns Reset result
   */
  async resetPassword(token: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    // Validate password strength
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Find valid token
    const tokenRecord = await passwordResetModel.findByToken(token);
    if (!tokenRecord) {
      throw new Error('Invalid or expired reset token');
    }

    // Check if token is expired
    if (new Date() > new Date(tokenRecord.expires_at)) {
      throw new Error('Reset token has expired');
    }

    // Check if token is already used
    if (tokenRecord.used) {
      throw new Error('Reset token has already been used');
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update user password
    await userModel.updatePassword(tokenRecord.user_id, hashedPassword);

    // Mark token as used
    await passwordResetModel.markAsUsed(token);

    // Clean up expired tokens for this user
    await passwordResetModel.deleteExpiredTokens(tokenRecord.user_id);

    return {
      success: true,
      message: 'Password has been reset successfully. You can now login with your new password.'
    };
  }

  /**
   * Validate reset token
   * @param token - Reset token
   * @returns Validation result
   */
  async validateResetToken(token: string): Promise<{ valid: boolean; message: string; user_id?: string; expires_at?: string }> {
    const tokenRecord = await passwordResetModel.findByToken(token);
    
    if (!tokenRecord) {
      return {
        valid: false,
        message: 'Invalid or expired reset token'
      };
    }

    // Check if token is expired
    if (new Date() > new Date(tokenRecord.expires_at)) {
      return {
        valid: false,
        message: 'Reset token has expired'
      };
    }

    // Check if token is already used
    if (tokenRecord.used) {
      return {
        valid: false,
        message: 'Reset token has already been used'
      };
    }

    return {
      valid: true,
      message: 'Token is valid',
      user_id: tokenRecord.user_id,
      expires_at: tokenRecord.expires_at
    };
  }

}

export default new PasswordResetService();

