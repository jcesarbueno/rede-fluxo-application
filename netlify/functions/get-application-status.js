import { executeQuery } from '../../src/infrastructure/database/mysql-connection.js';

export const handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const uuid = event.queryStringParameters?.uuid;

    if (!uuid) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Application UUID is required' })
      };
    }

    // Get application
    const applications = await executeQuery(
      `SELECT id, uuid, status, total_votes, approval_votes, 
              rejection_votes, submitted_at, updated_at
       FROM applications
       WHERE uuid = ?`,
      [uuid]
    );

    if (applications.length === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Application not found' })
      };
    }

    const application = applications[0];

    // Get vote statistics by group
    const voteStats = await executeQuery(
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
      statusCode: 200,
      headers,
      body: JSON.stringify({
        application,
        voteStats
      })
    };
  } catch (error) {
    console.error('Get application status error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to get application status' })
    };
  }
};