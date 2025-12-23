// netlify/functions/submit-application.js
import { executeQuery, executeTransaction } from '../../src/infrastructure/database/mysql-connection.js';
import discordService from '../../src/infrastructure/services/DiscordService.js';
import tokenService from '../../src/infrastructure/services/TokenService.js';
import { sanitizeInput, validateInput, rateLimit } from '../../src/infrastructure/middleware/auth.js';

const rateLimiter = rateLimit(5, 3600000); // 5 applications per hour

export const handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  // Handle preflight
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
    const data = JSON.parse(event.body);
    const clientIp = event.headers['x-forwarded-for'] || 'unknown';

    // Rate limiting by IP
    rateLimiter(clientIp);

    // Get active form fields
    const formFields = await executeQuery(
      `SELECT id, field_name, field_label, field_type, is_required, validation_rules
       FROM form_fields
       WHERE is_active = TRUE
       ORDER BY field_order`
    );

    if (formFields.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'No active form fields configured' })
      };
    }

    // Validate all required fields
    const validationSchema = {};
    const fieldValues = [];

    for (const field of formFields) {
      const value = data[field.field_name];
      
      // Build validation schema
      const rules = field.validation_rules ? JSON.parse(field.validation_rules) : {};
      if (field.is_required) {
        rules.required = true;
      }
      validationSchema[field.field_name] = rules;

      // Sanitize and store field value
      if (value !== undefined && value !== null) {
        const sanitizedValue = sanitizeInput(String(value));
        fieldValues.push({
          field_id: field.id,
          field_name: field.field_name,
          field_label: field.field_label,
          field_type: field.field_type,
          field_value: sanitizedValue
        });
      }
    }

    // Validate input
    const validator = validateInput(validationSchema);
    validator(data);

    // Check for duplicate applications (by email)
    const emailField = fieldValues.find(f => f.field_name === 'email');
    if (emailField) {
      const existingApplications = await executeQuery(
        `SELECT a.id, a.status
         FROM applications a
         JOIN application_field_values afv ON a.id = afv.application_id
         JOIN form_fields ff ON afv.form_field_id = ff.id
         WHERE ff.field_name = 'email' 
         AND afv.field_value = ?
         AND a.status IN ('pending', 'under_review')`,
        [emailField.field_value]
      );

      if (existingApplications.length > 0) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ 
            error: 'An active application with this email already exists',
            applicationUuid: existingApplications[0].uuid
          })
        };
      }
    }

    // Create application in transaction
    const result = await executeTransaction(async (connection) => {
      const uuid = tokenService.generateUUID();

      // Insert application
      const [applicationResult] = await connection.execute(
        `INSERT INTO applications (uuid, status, total_votes, approval_votes, rejection_votes)
         VALUES (?, 'pending', 0, 0, 0)`,
        [uuid]
      );

      const applicationId = applicationResult.insertId;

      // Insert field values
      for (const fieldValue of fieldValues) {
        await connection.execute(
          `INSERT INTO application_field_values (application_id, form_field_id, field_value)
           VALUES (?, ?, ?)`,
          [applicationId, fieldValue.field_id, fieldValue.field_value]
        );
      }

      return { applicationId, uuid };
    });

    // Send Discord notification
    let discordMessageId = null;
    try {
      discordMessageId = await discordService.sendApplicationNotification(
        { uuid: result.uuid },
        fieldValues
      );

      // Update application with Discord message ID
      if (discordMessageId) {
        await executeQuery(
          `UPDATE applications SET discord_message_id = ? WHERE id = ?`,
          [discordMessageId, result.applicationId]
        );
      }
    } catch (discordError) {
      console.error('Discord notification failed:', discordError);
      // Don't fail the application if Discord fails
    }

    // Log audit
    await executeQuery(
      `INSERT INTO audit_log (action, entity_type, entity_id, ip_address)
       VALUES ('application_submitted', 'application', ?, ?)`,
      [result.applicationId, clientIp]
    );

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Application submitted successfully',
        applicationUuid: result.uuid,
        statusUrl: `${process.env.APP_URL}/status/${result.uuid}`
      })
    };

  } catch (error) {
    console.error('Application submission error:', error);

    return {
      statusCode: error.message.includes('Rate limit') ? 429 : 400,
      headers,
      body: JSON.stringify({
        error: error.message || 'Failed to submit application'
      })
    };
  }
};