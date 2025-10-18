import jwt from 'jsonwebtoken';
import config from '../config';
import { JWTPayload, User, TokenPair } from '../types';

/**
 * JWT Utility
 * Handles token generation and verification
 */

/**
 * Generate access token
 * @param payload - Data to encode in token
 * @returns JWT token
 */
export const generateAccessToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as string
  } as jwt.SignOptions);
};

/**
 * Generate refresh token
 * @param payload - Data to encode in token
 * @returns Refresh token
 */
export const generateRefreshToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn as string
  } as jwt.SignOptions);
};

/**
 * Generate both access and refresh tokens
 * @param user - User object
 * @returns Object containing both tokens
 */
export const generateTokens = (user: User): TokenPair => {
  const payload: JWTPayload = {
    id: user.id,
    email: user.email,
    role: user.role || 'user'
  };

  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload)
  };
};

/**
 * Verify access token
 * @param token - JWT token to verify
 * @returns Decoded payload
 */
export const verifyAccessToken = (token: string): JWTPayload => {
  try {
    return jwt.verify(token, config.jwt.secret) as JWTPayload;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Verify refresh token
 * @param token - Refresh token to verify
 * @returns Decoded payload
 */
export const verifyRefreshToken = (token: string): JWTPayload => {
  try {
    return jwt.verify(token, config.jwt.refreshSecret) as JWTPayload;
  } catch (error) {
    throw new Error('Invalid or expired refresh token');
  }
};

