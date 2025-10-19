import { Response, NextFunction } from 'express';
import authService from '../services/auth.service';
import passwordResetService from '../services/passwordReset.service';
import { createResponse } from '../utils/response.util';
import { AuthRequest } from '../types';

/**
 * Authentication Controller
 * Handles registration, login, and authentication-related requests
 */

class AuthController {
  /**
   * Register a new user
   * POST /api/v1/auth/register
   */
  async register(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, name } = req.body;

      // Validate required fields
      if (!email || !password || !name) {
        res.status(400).json(
          createResponse(false, 'Email, password, and name are required', null)
        );
        return;
      }

      // Register user
      const result = await authService.register({ email, password, name });

      res.status(201).json(
        createResponse(true, result.message, {
          user: result.user,
          tokens: result.tokens,
          next_step: 'onboarding_step_2' // Now refers to Age step, not Name
        })
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Login user
   * POST /api/v1/auth/login
   */
  async login(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;

      // Validate required fields
      if (!email || !password) {
        res.status(400).json(
          createResponse(false, 'Email and password are required', null)
        );
        return;
      }

      // Get request information for tracking
      const requestInfo = {
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.get('User-Agent')
      };

      // Login user
      const result = await authService.login({ email, password }, requestInfo);

      res.status(200).json(
        createResponse(true, result.message, result)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Refresh access token
   * POST /api/v1/auth/refresh
   */
  async refreshToken(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        res.status(400).json(
          createResponse(false, 'Refresh token is required', null)
        );
        return;
      }

      // Refresh token
      const result = await authService.refreshToken(refreshToken);

      res.status(200).json(
        createResponse(true, result.message, result)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Change password
   * PUT /api/v1/auth/change-password
   */
  async changePassword(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      // Validate required fields
      if (!currentPassword || !newPassword) {
        res.status(400).json(
          createResponse(false, 'Current password and new password are required', null)
        );
        return;
      }

      // Change password
      const result = await authService.changePassword(userId, { 
        currentPassword, 
        newPassword 
      });

      res.status(200).json(
        createResponse(true, result.message, null)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user profile
   * GET /api/v1/auth/profile
   */
  async getProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      // Get profile
      const profile = await authService.getProfile(userId);

      res.status(200).json(
        createResponse(true, 'Profile retrieved successfully', profile)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user profile
   * PUT /api/v1/auth/profile
   */
  async updateProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const updateData = req.body;

      // Update profile
      const updatedProfile = await authService.updateProfile(userId, updateData);

      res.status(200).json(
        createResponse(true, 'Profile updated successfully', updatedProfile)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Logout user (client-side token removal)
   * POST /api/v1/auth/logout
   */
  async logout(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      res.status(200).json(createResponse(true, 'Logged out successfully', null));
    } catch (error) {
      next(error);
    }
  }

  /**
   * Request password reset
   * POST /api/v1/auth/forgot-password
   */
  async forgotPassword(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body;

      // Validate required fields
      if (!email) {
        res.status(400).json(
          createResponse(false, 'Email is required', null)
        );
        return;
      }

      // Request password reset
      const result = await passwordResetService.requestPasswordReset(email);

      res.status(200).json(
        createResponse(true, result.message, null)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reset password with token
   * POST /api/v1/auth/reset-password
   */
  async resetPassword(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, password } = req.body;

      // Validate required fields
      if (!token || !password) {
        res.status(400).json(
          createResponse(false, 'Token and password are required', null)
        );
        return;
      }

      // Reset password
      const result = await passwordResetService.resetPassword(token, password);

      res.status(200).json(
        createResponse(true, result.message, null)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Validate reset token
   * GET /api/v1/auth/validate-reset-token/:token
   */
  async validateResetToken(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token } = req.params;

      if (!token) {
        res.status(400).json(createResponse(false, 'Token is required', null));
        return;
      }

      const result = await passwordResetService.validateResetToken(token);
      res.status(200).json(createResponse(result.valid, result.message, result));
    } catch (error) {
      next(error);
    }
  }

  /**
   * Google Sign-In
   * POST /api/v1/auth/google-signin
   */
  async googleSignIn(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { idToken, provider } = req.body;

      // Validate required fields
      if (!idToken || !provider) {
        res.status(400).json(
          createResponse(false, 'ID token and provider are required', null)
        );
        return;
      }

      if (provider !== 'google') {
        res.status(400).json(
          createResponse(false, 'Invalid provider. Expected "google"', null)
        );
        return;
      }

      // Get request information for tracking
      const requestInfo = {
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.get('User-Agent')
      };

      // Process Google sign-in
      const result = await authService.socialSignIn({ idToken, provider }, requestInfo);

      // Determine response status and next step
      const isNewUser = result.isNewUser;
      const statusCode = isNewUser ? 201 : 200;
      const nextStep = isNewUser ? 'onboarding_step_2' : 'dashboard'; // Step 2 is now Age, not Name

      res.status(statusCode).json(
        createResponse(true, result.message, {
          user: result.user,
          tokens: result.tokens,
          next_step: nextStep,
          is_new_user: isNewUser
        })
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Apple Sign-In
   * POST /api/v1/auth/apple-signin
   */
  async appleSignIn(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { identityToken, authorizationCode, provider } = req.body;

      // Validate required fields
      if (!identityToken || !authorizationCode || !provider) {
        res.status(400).json(
          createResponse(false, 'Identity token, authorization code, and provider are required', null)
        );
        return;
      }

      if (provider !== 'apple') {
        res.status(400).json(
          createResponse(false, 'Invalid provider. Expected "apple"', null)
        );
        return;
      }

      // Get request information for tracking
      const requestInfo = {
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.get('User-Agent')
      };

      // Process Apple sign-in
      const result = await authService.socialSignIn({ 
        idToken: identityToken, 
        authorizationCode,
        provider 
      }, requestInfo);

      // Determine response status and next step
      const isNewUser = result.isNewUser;
      const statusCode = isNewUser ? 201 : 200;
      const nextStep = isNewUser ? 'onboarding_step_2' : 'dashboard'; // Step 2 is now Age, not Name

      res.status(statusCode).json(
        createResponse(true, result.message, {
          user: result.user,
          tokens: result.tokens,
          next_step: nextStep,
          is_new_user: isNewUser
        })
      );
    } catch (error) {
      next(error);
    }
  }

}

export default new AuthController();

