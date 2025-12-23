// src/infrastructure/services/TokenService.js
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export class TokenService {
  constructor() {
    this.jwtSecret = process.env.JWT_SECRET;
    this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
  }

  generateAccessToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  generateJWT(payload) {
    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn,
      issuer: 'minecraft-staff-recruitment',
      audience: 'staff-members'
    });
  }

  verifyJWT(token) {
    try {
      return jwt.verify(token, this.jwtSecret, {
        issuer: 'minecraft-staff-recruitment',
        audience: 'staff-members'
      });
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Token has expired');
      }
      if (error.name === 'JsonWebTokenError') {
        throw new Error('Invalid token');
      }
      throw error;
    }
  }

  getTokenExpiry(hours = 24) {
    const now = new Date();
    return new Date(now.getTime() + hours * 60 * 60 * 1000);
  }

  hashToken(token) {
    return crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');
  }

  generateUUID() {
    return crypto.randomUUID();
  }
}

// src/infrastructure/middleware/auth.js
import { executeQuery } from '../database/mysql-connection.js';
import { TokenService } from '../services/TokenService.js';

const tokenService = new TokenService();

export const authenticateToken = async (request) => {
  const authHeader = request.headers.authorization || request.headers.Authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    throw new Error('Authentication token required');
  }

  try {
    const decoded = tokenService.verifyJWT(token);
    
    // Verify user still exists and is verified
    const users = await executeQuery(
      `SELECT u.*, pg.name as group_name, pg.can_vote, pg.can_manage_fields, 
              pg.can_view_all_applications, pg.vote_weight
       FROM users u
       JOIN permission_groups pg ON u.permission_group_id = pg.id
       WHERE u.id = ? AND u.is_verified = TRUE`,
      [decoded.userId]
    );

    if (users.length === 0) {
      throw new Error('User not found or not verified');
    }

    return users[0];
  } catch (error) {
    throw new Error(`Authentication failed: ${error.message}`);
  }
};

export const requirePermission = (permission) => {
  return async (request) => {
    const user = await authenticateToken(request);
    
    if (!user[permission]) {
      throw new Error('Insufficient permissions');
    }

    return user;
  };
};

// Validation middleware
export const validateInput = (schema) => {
  return (data) => {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = data[field];

      if (rules.required && (!value || value.trim() === '')) {
        errors.push(`${field} is required`);
        continue;
      }

      if (value) {
        if (rules.minLength && value.length < rules.minLength) {
          errors.push(`${field} must be at least ${rules.minLength} characters`);
        }

        if (rules.maxLength && value.length > rules.maxLength) {
          errors.push(`${field} must not exceed ${rules.maxLength} characters`);
        }

        if (rules.pattern === 'email' && !isValidEmail(value)) {
          errors.push(`${field} must be a valid email address`);
        }

        if (rules.pattern === 'discord' && !isValidDiscordUsername(value)) {
          errors.push(`${field} must be a valid Discord username`);
        }

        if (rules.pattern instanceof RegExp && !rules.pattern.test(value)) {
          errors.push(`${field} format is invalid`);
        }
      }
    }

    if (errors.length > 0) {
      throw new Error(errors.join(', '));
    }

    return true;
  };
};

const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const isValidDiscordUsername = (username) => {
  // Discord username can be username#0000 or just username
  const discordRegex = /^.{2,32}(#[0-9]{4})?$/;
  return discordRegex.test(username);
};

// Sanitize input to prevent XSS
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') {
    return input;
  }

  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

// Rate limiting helper
const requestCounts = new Map();

export const rateLimit = (maxRequests = 10, windowMs = 60000) => {
  return (identifier) => {
    const now = Date.now();
    const requestData = requestCounts.get(identifier) || { count: 0, resetTime: now + windowMs };

    if (now > requestData.resetTime) {
      requestData.count = 0;
      requestData.resetTime = now + windowMs;
    }

    requestData.count++;
    requestCounts.set(identifier, requestData);

    if (requestData.count > maxRequests) {
      const timeUntilReset = Math.ceil((requestData.resetTime - now) / 1000);
      throw new Error(`Rate limit exceeded. Try again in ${timeUntilReset} seconds`);
    }

    return true;
  };
};

export default new TokenService();