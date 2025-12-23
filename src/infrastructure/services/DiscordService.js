// src/infrastructure/services/DiscordService.js
import fetch from 'node-fetch';

export class DiscordService {
  constructor() {
    this.webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    this.botToken = process.env.DISCORD_BOT_TOKEN;
    this.publicKey = process.env.DISCORD_PUBLIC_KEY;
  }

  async sendApplicationNotification(application, fieldValues) {
    const embed = {
      title: '📋 New Staff Application',
      color: 0x00D3EE, // Main theme color
      fields: [],
      timestamp: new Date().toISOString(),
      footer: {
        text: `Application ID: ${application.uuid}`
      }
    };

    // Add form field values to embed
    fieldValues.forEach(field => {
      const value = field.field_type === 'checkbox' 
        ? (field.field_value === 'true' ? '✅ Yes' : '❌ No')
        : field.field_value;

      embed.fields.push({
        name: field.field_label,
        value: value.length > 1024 ? value.substring(0, 1021) + '...' : value,
        inline: field.field_type !== 'textarea'
      });
    });

    const components = [
      {
        type: 1, // Action Row
        components: [
          {
            type: 2, // Button
            style: 3, // Success (Green)
            label: 'Approve',
            custom_id: `approve_${application.uuid}`,
            emoji: { name: '✅' }
          },
          {
            type: 2, // Button
            style: 4, // Danger (Red)
            label: 'Reject',
            custom_id: `reject_${application.uuid}`,
            emoji: { name: '❌' }
          },
          {
            type: 2, // Button
            style: 1, // Primary (Blue)
            label: 'View Details',
            custom_id: `details_${application.uuid}`,
            emoji: { name: '📊' }
          }
        ]
      }
    ];

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          embeds: [embed],
          components: components,
          content: `<@&${process.env.DISCORD_ADMIN_ROLE_ID}> New staff application submitted!`
        })
      });

      if (!response.ok) {
        throw new Error(`Discord webhook failed: ${response.statusText}`);
      }

      const data = await response.json();
      return data.id; // Return message ID
    } catch (error) {
      console.error('Discord notification error:', error);
      throw error;
    }
  }

  async updateApplicationMessage(messageId, application, voteStats) {
    if (!messageId) return;

    const embed = {
      title: '📋 Staff Application - Updated',
      color: this.getColorByStatus(application.status),
      fields: [
        {
          name: '📊 Vote Summary',
          value: `Total Votes: ${application.total_votes}\n✅ Approvals: ${application.approval_votes}\n❌ Rejections: ${application.rejection_votes}`,
          inline: true
        },
        {
          name: '📈 Status',
          value: this.getStatusEmoji(application.status) + ' ' + application.status.toUpperCase(),
          inline: true
        }
      ],
      timestamp: new Date().toISOString(),
      footer: {
        text: `Application ID: ${application.uuid}`
      }
    };

    // Add vote breakdown by group
    if (voteStats && voteStats.length > 0) {
      const voteBreakdown = voteStats.map(stat => 
        `**${stat.group_name}**: ${stat.approval_count}✅ / ${stat.rejection_count}❌`
      ).join('\n');

      embed.fields.push({
        name: '👥 Votes by Role',
        value: voteBreakdown,
        inline: false
      });
    }

    try {
      const webhookId = this.webhookUrl.split('/').slice(-2, -1)[0];
      const webhookToken = this.webhookUrl.split('/').slice(-1)[0];

      await fetch(`https://discord.com/api/webhooks/${webhookId}/${webhookToken}/messages/${messageId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          embeds: [embed]
        })
      });
    } catch (error) {
      console.error('Discord message update error:', error);
    }
  }

  async verifyDiscordUser(discordId) {
    try {
      const response = await fetch(`https://discord.com/api/v10/guilds/${process.env.DISCORD_GUILD_ID}/members/${discordId}`, {
        headers: {
          'Authorization': `Bot ${this.botToken}`
        }
      });

      if (!response.ok) {
        return null;
      }

      const member = await response.json();
      return {
        id: member.user.id,
        username: member.user.username,
        discriminator: member.user.discriminator,
        roles: member.roles
      };
    } catch (error) {
      console.error('Discord user verification error:', error);
      return null;
    }
  }

  async sendDirectMessage(userId, content) {
    try {
      // Create DM channel
      const dmResponse = await fetch('https://discord.com/api/v10/users/@me/channels', {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${this.botToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          recipient_id: userId
        })
      });

      const dmChannel = await dmResponse.json();

      // Send message
      await fetch(`https://discord.com/api/v10/channels/${dmChannel.id}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${this.botToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: content
        })
      });
    } catch (error) {
      console.error('Discord DM error:', error);
    }
  }

  getColorByStatus(status) {
    const colors = {
      pending: 0xFFA500,    // Orange
      approved: 0x00FF00,   // Green
      rejected: 0xFF0000,   // Red
      under_review: 0x00D3EE // Theme color
    };
    return colors[status] || 0x00D3EE;
  }

  getStatusEmoji(status) {
    const emojis = {
      pending: '⏳',
      approved: '✅',
      rejected: '❌',
      under_review: '🔍'
    };
    return emojis[status] || '📋';
  }
}

export default new DiscordService();