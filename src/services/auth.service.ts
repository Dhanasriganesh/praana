import userModel from '../models/user.model';
import onboardingModel from '../models/onboarding.model';
import loggedInUserModel from '../models/loggedinUser.model';
import { hashPassword, comparePassword, validatePasswordStrength } from '../utils/password.util';
import { generateTokens, verifyRefreshToken, generateAccessToken } from '../utils/jwt.util';
import { sendWelcomeEmail } from '../utils/email.util';
import { RegisterData, LoginData, RequestInfo, PasswordChangeData, User, UserWithoutPassword, TokenPair, SocialSignInData } from '../types';

/**
 * Authentication Service
 * Handles user registration, login, and authentication logic
 */

class AuthService {
  /**
   * Register a new user
   * @param userData - User registration data
   * @returns Registration result
   */
  async register(userData: RegisterData): Promise<{ user: UserWithoutPassword; tokens: TokenPair; message: string }> {
    const { email, password, name } = userData;

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Check if email already exists
    const emailExists = await userModel.emailExists(email);
    if (emailExists) {
      throw new Error('Email already registered');
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Prepare user data
    const newUserData: Partial<User> = {
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      name: name.trim(),
      role: 'user',
      email_verified: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Create user
    const user = await userModel.create(newUserData);

    // Initialize onboarding record
    await onboardingModel.create({
      user_id: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    // Generate tokens for immediate login
    const tokens = generateTokens(user);

    // Track registration login (non-blocking)
    loggedInUserModel.create({
      user_id: user.id,
      email: user.email,
      name: user.name,
      login_method: 'registration',
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).catch(() => {});

    // Send welcome email (non-blocking)
    sendWelcomeEmail(user.email, user.name).catch(() => {});

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword as UserWithoutPassword,
      tokens,
      message: 'Registration successful. You are now logged in.'
    };
  }

  /**
   * Login user
   * @param loginData - Login credentials
   * @param requestInfo - Request information (IP, User-Agent)
   * @returns Login result
   */
  async login(loginData: LoginData, requestInfo: RequestInfo = {}): Promise<{ user: UserWithoutPassword; tokens: TokenPair; message: string }> {
    const { email, password } = loginData;

    // Find user by email
    const user = await userModel.findByEmail(email.toLowerCase().trim());
    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Generate tokens
    const tokens = generateTokens(user);

    // Track successful login (non-blocking)
    loggedInUserModel.create({
      user_id: user.id,
      email: user.email,
      name: user.name,
      ip_address: requestInfo.ip,
      user_agent: requestInfo.userAgent,
      login_method: 'email_password',
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).catch(() => {
      // Don't fail login if tracking fails
    });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword as UserWithoutPassword,
      tokens,
      message: 'Login successful'
    };
  }

  /**
   * Refresh access token
   * @param refreshToken - Refresh token
   * @returns New tokens
   */
  async refreshToken(refreshToken: string): Promise<{ accessToken: string; message: string }> {
    try {
      // Verify refresh token
      const decoded = verifyRefreshToken(refreshToken);
      
      // Find user
      const user = await userModel.findById(decoded.id);
      if (!user) {
        throw new Error('User not found');
      }

      // Generate new access token
      const newAccessToken = generateAccessToken({
        id: user.id,
        email: user.email,
        role: user.role
      });

      return {
        accessToken: newAccessToken,
        message: 'Token refreshed successfully'
      };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Change user password
   * @param userId - User ID
   * @param passwordData - Password change data
   * @returns Password change result
   */
  async changePassword(userId: string, passwordData: PasswordChangeData): Promise<{ message: string }> {
    const { currentPassword, newPassword } = passwordData;

    // Get user
    const user = await userModel.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await comparePassword(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Validate new password
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);

    // Update password
    await userModel.updatePassword(userId, hashedNewPassword);

    return {
      message: 'Password changed successfully'
    };
  }

  /**
   * Get user profile
   * @param userId - User ID
   * @returns User profile
   */
  async getProfile(userId: string): Promise<UserWithoutPassword> {
    const user = await userModel.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    return userWithoutPassword as UserWithoutPassword;
  }

  /**
   * Update user profile
   * @param userId - User ID
   * @param updateData - Profile update data
   * @returns Updated profile
   */
  async updateProfile(userId: string, updateData: Partial<User>): Promise<UserWithoutPassword> {
    // Remove sensitive fields
    const { password, email, id, ...allowedUpdates } = updateData;

    const updatedUser = await userModel.updateProfile(userId, {
      ...allowedUpdates,
      updated_at: new Date().toISOString()
    });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = updatedUser;

    return userWithoutPassword as UserWithoutPassword;
  }

  /**
   * Social Sign-In (Google/Apple)
   * @param socialData - Social sign-in data
   * @param requestInfo - Request information (IP, User-Agent)
   * @returns Social sign-in result
   */
  async socialSignIn(socialData: SocialSignInData, requestInfo: RequestInfo = {}): Promise<{ 
    user: UserWithoutPassword; 
    tokens: TokenPair; 
    message: string; 
    isNewUser: boolean 
  }> {
    const { idToken, provider, authorizationCode } = socialData;

    // Verify social token and extract user info
    const socialUserInfo = await this.verifySocialToken(idToken, provider, authorizationCode);

    // Check if user exists by email
    let user = await userModel.findByEmail(socialUserInfo.email.toLowerCase().trim());
    let isNewUser = false;

    if (!user) {
      // Create new user
      isNewUser = true;
      const newUserData: Partial<User> = {
        email: socialUserInfo.email.toLowerCase().trim(),
        name: socialUserInfo.name,
        role: 'user',
        email_verified: true, // Social sign-in emails are pre-verified
        social_provider: provider,
        social_id: socialUserInfo.socialId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      user = await userModel.create(newUserData);

      // Initialize onboarding record for new users
      await onboardingModel.create({
        user_id: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      // Send welcome email (non-blocking)
      sendWelcomeEmail(user.email, user.name).catch(() => {});
    } else {
      // Update existing user's social info if not already set
      if (!user.social_provider || !user.social_id) {
        await userModel.updateProfile(user.id, {
          social_provider: provider,
          social_id: socialUserInfo.socialId,
          updated_at: new Date().toISOString()
        });
      }
    }

    // Generate tokens
    const tokens = generateTokens(user);

    // Track social sign-in (non-blocking)
    loggedInUserModel.create({
      user_id: user.id,
      email: user.email,
      name: user.name,
      ip_address: requestInfo.ip,
      user_agent: requestInfo.userAgent,
      login_method: `social_${provider}`,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).catch(() => {
      // Don't fail sign-in if tracking fails
    });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    const message = isNewUser 
      ? `Welcome to Praana! Your ${provider} account has been created.` 
      : `Welcome back! You've signed in with ${provider}.`;

    return {
      user: userWithoutPassword as UserWithoutPassword,
      tokens,
      message,
      isNewUser
    };
  }

  /**
   * Verify social token and extract user information
   * @param idToken - Social ID token
   * @param provider - Social provider (google/apple)
   * @param authorizationCode - Apple authorization code (optional)
   * @returns User information from social provider
   */
  private async verifySocialToken(idToken: string, provider: string, authorizationCode?: string): Promise<{
    email: string;
    name: string;
    socialId: string;
  }> {
    try {
      if (provider === 'google') {
        return await this.verifyGoogleToken(idToken);
      } else if (provider === 'apple') {
        return await this.verifyAppleToken(idToken, authorizationCode);
      } else {
        throw new Error('Unsupported social provider');
      }
    } catch (error) {
      throw new Error(`Failed to verify ${provider} token: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Verify Google ID token
   * @param idToken - Google ID token
   * @returns Google user information
   */
  private async verifyGoogleToken(idToken: string): Promise<{
    email: string;
    name: string;
    socialId: string;
  }> {
    // Note: In production, you should verify the token with Google's servers
    // For now, we'll decode the JWT token (this is not secure for production)
    // You should use google-auth-library or similar to verify the token
    
    try {
      // This is a simplified version - in production, verify with Google
      const decoded = JSON.parse(Buffer.from(idToken.split('.')[1], 'base64').toString());
      
      if (!decoded.email || !decoded.name || !decoded.sub) {
        throw new Error('Invalid Google token: missing required fields');
      }

      return {
        email: decoded.email,
        name: decoded.name,
        socialId: decoded.sub
      };
    } catch (error) {
      throw new Error('Invalid Google token format');
    }
  }

  /**
   * Verify Apple ID token
   * @param identityToken - Apple identity token
   * @param authorizationCode - Apple authorization code
   * @returns Apple user information
   */
  private async verifyAppleToken(identityToken: string, authorizationCode?: string): Promise<{
    email: string;
    name: string;
    socialId: string;
  }> {
    // Note: In production, you should verify the token with Apple's servers
    // For now, we'll decode the JWT token (this is not secure for production)
    // You should use apple-auth-library or similar to verify the token
    
    try {
      // This is a simplified version - in production, verify with Apple
      const decoded = JSON.parse(Buffer.from(identityToken.split('.')[1], 'base64').toString());
      
      if (!decoded.email || !decoded.sub) {
        throw new Error('Invalid Apple token: missing required fields');
      }

      // Apple might not always provide name in subsequent sign-ins
      const name = decoded.name || decoded.email.split('@')[0];

      return {
        email: decoded.email,
        name: name,
        socialId: decoded.sub
      };
    } catch (error) {
      throw new Error('Invalid Apple token format');
    }
  }
}

export default new AuthService();

