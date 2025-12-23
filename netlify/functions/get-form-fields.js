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
    const fields = await executeQuery(
      `SELECT id, field_name, field_label, field_type, field_order, 
              is_required, placeholder, options, validation_rules
       FROM form_fields
       WHERE is_active = TRUE
       ORDER BY field_order ASC`
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ fields })
    };
  } catch (error) {
    console.error('Get form fields error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to load form fields' })
    };
  }
};