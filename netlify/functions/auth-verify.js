import { executeQuery } from '../../src/infrastructure/database/mysql-connection.js';
import tokenService from '../../src/infrastructure/services/TokenService.js';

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
    const { accessToken } = JSON.parse(event.body);

    if (!accessToken) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Access token is required' })
      };
    }

    // Verify token
    const users = await executeQuery(
      `SELECT u.id, u.discord_username, u.email, 
              pg.name as group_name, pg.display_name,
              pg.can_vote, pg.can_manage_fields, pg.can_view_all_applications
       FROM users u
       JOIN permission_groups pg ON u.permission_group_id = pg.id
       WHERE u.access_token = ? 
       AND u.token_expires_at > NOW()
       AND u.is_verified = TRUE`,
      [accessToken]
    );

    if (users.length === 0) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Invalid or expired access token' })
      };
    }

    const user = users[0];

    // Generate JWT for session
    const jwt = tokenService.generateJWT({
      userId: user.id,
      email: user.email
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        jwt,
        user: {
          id: user.id,
          username: user.discord_username,
          email: user.email,
          role: user.display_name,
          permissions: {
            canVote: user.can_vote,
            canManageFields: user.can_manage_fields,
            canViewAll: user.can_view_all_applications
          }
        }
      })
    };
  } catch (error) {
    console.error('Token verification error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to verify token' })
    };
  }
};