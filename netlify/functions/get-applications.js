import { executeQuery } from '../../src/infrastructure/database/mysql-connection.js';
import { authenticateToken, requirePermission } from '../../src/infrastructure/middleware/auth.js';

export const handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    // Require authentication and view permission
    const user = await requirePermission('can_view_all_applications')(event);

    const status = event.queryStringParameters?.status || 'pending';
    const limit = parseInt(event.queryStringParameters?.limit || '50');
    const offset = parseInt(event.queryStringParameters?.offset || '0');

    // Get applications with field values
    const applications = await executeQuery(
      `SELECT 
         a.id, a.uuid, a.status, a.total_votes, 
         a.approval_votes, a.rejection_votes,
         a.submitted_at, a.updated_at,
         GROUP_CONCAT(
           CONCAT(ff.field_label, ':', afv.field_value)
           SEPARATOR '||'
         ) as field_values
       FROM applications a
       LEFT JOIN application_field_values afv ON a.id = afv.application_id
       LEFT JOIN form_fields ff ON afv.form_field_id = ff.id
       WHERE a.status = ?
       GROUP BY a.id
       ORDER BY a.submitted_at DESC
       LIMIT ? OFFSET ?`,
      [status, limit, offset]
    );

    // Parse field values
    const parsedApplications = applications.map(app => {
      const fieldValues = {};
      if (app.field_values) {
        app.field_values.split('||').forEach(pair => {
          const [key, value] = pair.split(':');
          fieldValues[key] = value;
        });
      }
      return {
        ...app,
        fieldValues,
        field_values: undefined
      };
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        applications: parsedApplications,
        total: parsedApplications.length
      })
    };
  } catch (error) {
    console.error('Get applications error:', error);
    return {
      statusCode: error.message.includes('Authentication') ? 401 : 500,
      headers,
      body: JSON.stringify({ error: error.message || 'Failed to get applications' })
    };
  }
};