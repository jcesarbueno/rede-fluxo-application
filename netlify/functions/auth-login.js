import { executeQuery } from '../../src/infrastructure/database/mysql-connection.js';
import tokenService from '../../src/infrastructure/services/TokenService.js';
import { sanitizeInput } from '../../src/infrastructure/middleware/auth.js';

export const handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { email } = JSON.parse(event.body);

    if (!email) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Email is required' })
      };
    }

    const sanitizedEmail = sanitizeInput(email);

    // Check if user exists and is verified
    const users = await executeQuery(
      `SELECT id, discord_username, email, is_verified
       FROM users
       WHERE email = ? AND is_verified = TRUE`,
      [sanitizedEmail]
    );

    if (users.length === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'User not found or not verified' })
      };
    }

    const user = users[0];

    // Generate access token
    const accessToken = tokenService.generateAccessToken();
    const tokenExpiry = tokenService.getTokenExpiry(24); // 24 hours

    // Save token to database
    await executeQuery(
      `UPDATE users 
       SET access_token = ?, token_expires_at = ?
       WHERE id = ?`,
      [accessToken, tokenExpiry, user.id]
    );

    // Generate JWT
    const jwt = tokenService.generateJWT({
      userId: user.id,
      email: user.email
    });

    // TODO: Send email with access token
    // For now, return it in response (in production, send via email)

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Access token generated. Check your email.',
        // Remove these in production - send via email instead
        accessToken,
        jwt
      })
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to generate access token' })
    };
  }
};