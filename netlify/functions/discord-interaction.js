// netlify/functions/discord-interaction.js
import { executeQuery, executeTransaction } from '../../src/infrastructure/database/mysql-connection.js';
import crypto from 'crypto';
import discordService from '../../src/infrastructure/services/DiscordService.js';

// Verify Discord request signature
function verifyDiscordSignature(body, signature, timestamp) {
  const publicKey = process.env.DISCORD_PUBLIC_KEY;
  
  try {
    const isVerified = crypto.verify(
      'sha256',
      Buffer.from(timestamp + body),
      {
        key: Buffer.from(publicKey, 'hex'),
        format: 'der',
        type: 'spki'
      },
      Buffer.from(signature, 'hex')
    );
    
    return isVerified;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

export const handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json'
  };

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    // Verify Discord signature
    const signature = event.headers['x-signature-ed25519'];
    const timestamp = event.headers['x-signature-timestamp'];
    
    if (!verifyDiscordSignature(event.body, signature, timestamp)) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Invalid signature' })
      };
    }

    const interaction = JSON.parse(event.body);

    // Handle PING (Discord verification)
    if (interaction.type === 1) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ type: 1 })
      };
    }

    // Handle button interactions
    if (interaction.type === 3) { // MESSAGE_COMPONENT
      const customId = interaction.data.custom_id;
      const [action, applicationUuid] = customId.split('_');

      // Get Discord user info
      const discordUser = interaction.member || interaction.user;
      
      // Find staff user by Discord ID
      const staffUsers = await executeQuery(
        `SELECT u.*, pg.display_name as group_name, pg.vote_weight
         FROM users u
         JOIN permission_groups pg ON u.permission_group_id = pg.id
         WHERE u.discord_id = ? AND u.is_verified = TRUE AND pg.can_vote = TRUE`,
        [discordUser.id]
      );

      if (staffUsers.length === 0) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            type: 4, // CHANNEL_MESSAGE_WITH_SOURCE
            data: {
              content: '❌ You are not authorized to vote. Please contact an administrator.',
              flags: 64 // EPHEMERAL
            }
          })
        };
      }

      const staffUser = staffUsers[0];

      if (action === 'details') {
        // Show application details
        const statusUrl = `${process.env.APP_URL}/status/${applicationUuid}`;
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            type: 4,
            data: {
              content: `📊 View full application details: ${statusUrl}`,
              flags: 64
            }
          })
        };
      }

      // Get application
      const applications = await executeQuery(
        `SELECT id, uuid, status FROM applications WHERE uuid = ?`,
        [applicationUuid]
      );

      if (applications.length === 0) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            type: 4,
            data: {
              content: '❌ Application not found.',
              flags: 64
            }
          })
        };
      }

      const application = applications[0];

      if (application.status !== 'pending' && application.status !== 'under_review') {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            type: 4,
            data: {
              content: `❌ This application is already ${application.status}.`,
              flags: 64
            }
          })
        };
      }

      // Process vote
      const voteType = action === 'approve' ? 'approve' : 'reject';
      
      await executeTransaction(async (connection) => {
        // Check if user already voted
        const [existingVotes] = await connection.execute(
          `SELECT id FROM votes WHERE application_id = ? AND user_id = ?`,
          [application.id, staffUser.id]
        );

        if (existingVotes.length > 0) {
          // Update vote
          await connection.execute(
            `UPDATE votes 
             SET vote_type = ?, vote_weight = ?, voted_at = CURRENT_TIMESTAMP
             WHERE application_id = ? AND user_id = ?`,
            [voteType, staffUser.vote_weight, application.id, staffUser.id]
          );
        } else {
          // Insert vote
          await connection.execute(
            `INSERT INTO votes (application_id, user_id, vote_type, vote_weight)
             VALUES (?, ?, ?, ?)`,
            [application.id, staffUser.id, voteType, staffUser.vote_weight]
          );
        }
      });

      // Get updated stats
      const [updatedApp] = await executeQuery(
        `SELECT total_votes, approval_votes, rejection_votes FROM applications WHERE id = ?`,
        [application.id]
      );

      const voteStats = await executeQuery(
        `SELECT 
           pg.display_name as group_name,
           vs.approval_count,
           vs.rejection_count
         FROM vote_statistics vs
         JOIN permission_groups pg ON vs.permission_group_id = pg.id
         WHERE vs.application_id = ?`,
        [application.id]
      );

      // Update Discord message
      await discordService.updateApplicationMessage(
        interaction.message.id,
        { ...application, ...updatedApp[0] },
        voteStats
      );

      const emoji = voteType === 'approve' ? '✅' : '❌';
      const actionText = voteType === 'approve' ? 'approved' : 'rejected';

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          type: 4,
          data: {
            content: `${emoji} You have ${actionText} this application as **${staffUser.group_name}** (weight: ${staffUser.vote_weight})`,
            flags: 64
          }
        })
      };
    }

    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Unknown interaction type' })
    };

  } catch (error) {
    console.error('Discord interaction error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};