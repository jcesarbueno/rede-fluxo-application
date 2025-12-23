🎮 Minecraft Staff Recruitment System
A complete staff recruitment and voting system for Minecraft servers with Discord integration, built with React and Netlify Functions.

✨ Features
Dynamic Form Builder: Admins can create and modify form fields without code changes
Multi-Role Voting System: Weighted voting system for different staff roles (Dev, Admin, Moderator, Helper)
Discord Integration:
Automatic notifications with interactive buttons
Vote directly from Discord
Real-time status updates
Application Tracking: Public status page for applicants to track their progress
Clean Architecture: Separation of concerns with domain, infrastructure, and presentation layers
Security First:
SQL injection protection with prepared statements
JWT authentication
Rate limiting
Input sanitization
Discord Theme: Beautiful UI matching Discord's design (
#00D3EE accent color)
🏗️ Architecture
Domain Layer (Business Logic)
    ├── Entities
    ├── Use Cases
    └── Repository Interfaces

Infrastructure Layer (External Services)
    ├── MySQL Database
    ├── Discord Service
    ├── Email Service
    └── Token Service

Presentation Layer (UI)
    ├── React Components
    └── Netlify Functions (API)
📋 Prerequisites
Node.js 18+
MySQL 8.0+
Discord Bot (for interactive buttons)
Netlify Account (free tier works)
🚀 Installation
1. Clone and Install
bash
git clone <your-repo>
cd minecraft-staff-recruitment
npm install
2. Database Setup
bash
# Create database and tables
mysql -u root -p < database/schema.sql
Or import via MySQL Workbench/phpMyAdmin.

3. Environment Configuration
Create .env file in root:

env
# Database
DB_HOST=your-mysql-host.com
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=minecraft_staff_recruitment
DB_PORT=3306
DB_SSL=false

# JWT Authentication
JWT_SECRET=change-this-to-random-string-min-32-chars
JWT_EXPIRES_IN=7d

# Discord Bot
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN
DISCORD_BOT_TOKEN=YOUR_BOT_TOKEN
DISCORD_PUBLIC_KEY=YOUR_PUBLIC_KEY
DISCORD_GUILD_ID=YOUR_SERVER_ID
DISCORD_ADMIN_ROLE_ID=YOUR_ADMIN_ROLE_ID

# Application
APP_URL=http://localhost:8888

# Encryption
ENCRYPTION_KEY=random-32-character-string-here
4. Discord Bot Setup
Go to Discord Developer Portal
Create New Application
Go to Bot tab → Create Bot
Copy Bot Token to DISCORD_BOT_TOKEN
Enable "Message Content Intent"
Go to OAuth2 → URL Generator
Select scopes: bot, applications.commands
Select permissions: Send Messages, Use Slash Commands, View Channels
Copy URL and add bot to your server
Configure Interactions Endpoint:
In Discord Developer Portal → General Information
Set Interactions Endpoint URL: https://your-app.netlify.app/api/discord-interaction
Copy Public Key to DISCORD_PUBLIC_KEY
Create Webhook:
In Discord Server → Channel Settings → Integrations
Create Webhook → Copy URL to DISCORD_WEBHOOK_URL
5. Add Initial Admin User
sql
-- Insert your Discord user as admin
INSERT INTO users (discord_id, discord_username, email, permission_group_id, is_verified)
VALUES (
  'YOUR_DISCORD_ID',
  'YourUsername#0000',
  'your@email.com',
  (SELECT id FROM permission_groups WHERE name = 'admin'),
  TRUE
);
To find your Discord ID: Enable Developer Mode in Discord → Right-click your name → Copy ID

💻 Development
bash
# Run locally with Netlify Dev
netlify dev

# Access at: http://localhost:8888
The application will run on port 8888 (Netlify default).

🌐 Deployment to Netlify
Option 1: Netlify CLI
bash
# Login to Netlify
netlify login

# Initialize site
netlify init

# Deploy
netlify deploy --prod
Option 2: GitHub Integration
Push code to GitHub
Go to Netlify Dashboard
Click "New site from Git"
Connect to your repository
Build settings:
Build command: npm run build
Publish directory: dist
Functions directory: netlify/functions
Environment Variables in Netlify
Go to Site Settings → Environment Variables
Add all variables from your .env file
Redeploy site
📊 Database Schema
Main Tables
users: Staff members who can vote
permission_groups: Role-based permissions (dev, admin, moderator, helper)
form_fields: Dynamic form configuration
applications: Submitted applications
application_field_values: Dynamic form data storage
votes: Vote records with weights
vote_statistics: Aggregated vote data by role
audit_log: Change tracking
Automatic Updates
Database triggers automatically:

Update vote counts on applications
Maintain vote statistics by group
Calculate weighted voting results
🎯 Usage
For Applicants
Visit application form
Fill out fields
Submit application
Save application UUID
Track status at /status/{uuid}
For Staff Members
Voting via Discord:
Receive notification in Discord
Click ✅ Approve or ❌ Reject
System records vote with your role's weight
Voting via Admin Panel:
Login with access token (sent to email)
View all pending applications
Cast vote with optional comment
See real-time statistics
For Administrators
Managing Form Fields:
bash
# Access admin panel at /admin
# Login with admin credentials
# Navigate to Form Fields Manager
You can:

Add new fields
Edit existing fields
Reorder fields
Set field types (text, email, textarea, checkbox, etc.)
Configure validation rules
Set required/optional status
Managing Staff Users:
sql
-- Add new staff member
INSERT INTO users (discord_id, discord_username, email, permission_group_id)
VALUES ('DISCORD_ID', 'Username#0000', 'email@example.com', 
        (SELECT id FROM permission_groups WHERE name = 'moderator'));

-- Update user role
UPDATE users 
SET permission_group_id = (SELECT id FROM permission_groups WHERE name = 'admin')
WHERE discord_id = 'DISCORD_ID';
🔒 Security Features
SQL Injection Protection: All queries use prepared statements
XSS Prevention: Input sanitization on all user data
Authentication: JWT tokens with expiration
Rate Limiting: Prevent spam submissions
Discord Verification: Signature validation on webhooks
CORS Configuration: Restricted origins in production
Audit Logging: Track all important actions
📱 API Endpoints
Public Endpoints
POST /api/submit-application - Submit new application
GET /api/get-form-fields - Get active form fields
GET /api/get-application-status?uuid={uuid} - Get application status
Protected Endpoints (Require Authentication)
GET /api/get-applications - List all applications (admin only)
POST /api/vote-application - Cast vote
POST /api/manage-form-fields - Create/update form fields (admin only)
POST /api/auth-login - Generate access token
POST /api/auth-verify - Verify access token
Discord Webhook
POST /api/discord-interaction - Handle Discord button clicks
🎨 Customization
Theme Colors
Edit src/presentation/styles/discord-theme.css:

css
:root {
  --primary-color: #00D3EE;  /* Main theme color */
  --bg-primary: #1e1f22;     /* Main background */
  --bg-secondary: #2b2d31;   /* Card background */
}
Vote Weights
Adjust in database:

sql
UPDATE permission_groups SET vote_weight = 10 WHERE name = 'dev';
UPDATE permission_groups SET vote_weight = 5 WHERE name = 'admin';
🐛 Troubleshooting
Database Connection Failed
Check MySQL is running
Verify credentials in .env
Check firewall rules
For remote MySQL, enable SSL with DB_SSL=true
Discord Integration Not Working
Verify bot token is correct
Check bot has proper permissions
Ensure Interactions Endpoint URL is set in Discord Developer Portal
Check webhook URL format
Functions Not Deploying
bash
# Check Netlify build logs
netlify deploy --build

# Test functions locally
netlify dev
Rate Limit Errors
Adjust limits in code or wait for reset window (default 1 hour).

📈 Monitoring
View application analytics:

sql
-- Application statistics
SELECT status, COUNT(*) as count
FROM applications
GROUP BY status;

-- Vote participation by role
SELECT pg.display_name, COUNT(DISTINCT v.user_id) as voters
FROM votes v
JOIN users u ON v.user_id = u.id
JOIN permission_groups pg ON u.permission_group_id = pg.id
GROUP BY pg.display_name;

-- Recent applications
SELECT uuid, status, total_votes, submitted_at
FROM applications
ORDER BY submitted_at DESC
LIMIT 10;
🤝 Contributing
Fork repository
Create feature branch
Follow clean architecture principles
Add tests for new features
Submit pull request
📄 License
MIT License - feel free to use for your Minecraft server!

🆘 Support
Need help? Open an issue or contact the development team.

Built with ❤️ for the Minecraft community

