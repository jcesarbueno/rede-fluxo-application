// netlify/functions/vote-application.js
import { executeQuery, executeTransaction } from '../../src/infrastructure/database/mysql-connection.js';
import discordService from '../../src/infrastructure/services/DiscordService.js';
import { authenticateToken, requirePermission } from '../../src/infrastructure/middleware/auth.js';

export const handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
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
    // Authenticate and check permissions
    const user = await requirePermission('can_vote')(event);

    const data = JSON.parse(event.body);
    const { applicationUuid, voteType, comment } = data;

    // Validate vote type
    if (!['approve', 'reject'].includes(voteType)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid vote type' })
      };
    }

    // Get application
    const applications = await executeQuery(
      `SELECT id, uuid, status, discord_message_id 
       FROM applications 
       WHERE uuid = ?`,
      [applicationUuid]
    );

    if (applications.length === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Application not found' })
      };
    }

    const application = applications[0];

    // Check if application is still open for voting
    if (application.status === 'approved' || application.status === 'rejected') {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Application is already closed' })
      };
    }

    // Process vote in transaction
    const result = await executeTransaction(async (connection) => {
      // Check if user already voted
      const [existingVotes] = await connection.execute(
        `SELECT id, vote_type FROM votes 
         WHERE application_id = ? AND user_id = ?`,
        [application.id, user.id]
      );

      if (existingVotes.length > 0) {
        // Update existing vote
        await connection.execute(
          `UPDATE votes 
           SET vote_type = ?, comment = ?, vote_weight = ?, voted_at = CURRENT_TIMESTAMP
           WHERE application_id = ? AND user_id = ?`,
          [voteType, comment || null, user.vote_weight, application.id, user.id]
        );
      } else {
        // Insert new vote
        await connection.execute(
          `INSERT INTO votes (application_id, user_id, vote_type, comment, vote_weight)
           VALUES (?, ?, ?, ?, ?)`,
          [application.id, user.id, voteType, comment || null, user.vote_weight]
        );
      }

      // Get updated application stats
      const [updatedApp] = await connection.execute(
        `SELECT total_votes, approval_votes, rejection_votes, status
         FROM applications
         WHERE id = ?`,
        [application.id]
      );

      // Get vote statistics by group
      const voteStats = await connection.execute(
        `SELECT 
           pg.display_name as group_name,
           vs.approval_count,
           vs.rejection_count,
           vs.total_count
         FROM vote_statistics vs
         JOIN permission_groups pg ON vs.permission_group_id = pg.id
         WHERE vs.application_id = ?
         ORDER BY pg.vote_weight DESC`,
        [application.id]
      );

      return {
        application: updatedApp[0],
        voteStats: voteStats[0]
      };
    });

    // Update Discord message
    if (application.discord_message_id) {
      try {
        await discordService.updateApplicationMessage(
          application.discord_message_id,
          result.application,
          result.voteStats
        );
      } catch (discordError) {
        console.error('Discord update failed:', discordError);
      }
    }

    // Log audit
    await executeQuery(
      `INSERT INTO audit_log (user_id, action, entity_type, entity_id, changes)
       VALUES (?, 'vote_cast', 'application', ?, ?)`,
      [user.id, application.id, JSON.stringify({ voteType, comment })]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Vote recorded successfully',
        application: result.application,
        voteStats: result.voteStats
      })
    };

  } catch (error) {
    console.error('Vote error:', error);

    return {
      statusCode: error.message.includes('Authentication') ? 401 : 
                  error.message.includes('permissions') ? 403 : 500,
      headers,
      body: JSON.stringify({
        error: error.message || 'Failed to record vote'
      })
    };
  }
};