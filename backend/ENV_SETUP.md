# Environment Variables Setup

This file documents all environment variables needed for the backend.

## Required Environment Variables

Create a `.env` file in the `backend` directory with the following variables:

```env
# Server Configuration
PORT=5001
NODE_ENV=development

# MongoDB Configuration
# For local MongoDB:
MONGO_URI=mongodb://localhost:27017/project-tracking-system

# For MongoDB Atlas (cloud):
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/database-name?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=30d
JWT_COOKIE_EXPIRE=30

# Email Configuration
# For Gmail, you'll need to use an App Password (not your regular password)
# Go to: Google Account > Security > 2-Step Verification > App Passwords
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password_here
EMAIL_FROM=your_email@gmail.com

# Client/Frontend URL (for CORS and Socket.io)
CLIENT_URL=http://localhost:3000
```

## Variable Descriptions

### Server Configuration
- **PORT**: Port number for the backend server (default: 5001)
- **NODE_ENV**: Environment mode (`development` or `production`)

### MongoDB Configuration
- **MONGO_URI**: MongoDB connection string
  - Local: `mongodb://localhost:27017/project-tracking-system`
  - Atlas: `mongodb+srv://username:password@cluster.mongodb.net/database-name?retryWrites=true&w=majority`

### JWT Configuration
- **JWT_SECRET**: Secret key for signing JWT tokens (use a strong, random string in production)
- **JWT_EXPIRE**: Token expiration time (e.g., `30d` for 30 days)
- **JWT_COOKIE_EXPIRE**: Cookie expiration in days

### Email Configuration
- **EMAIL_HOST**: SMTP server hostname (Gmail: `smtp.gmail.com`)
- **EMAIL_PORT**: SMTP server port (Gmail: `587` for TLS)
- **EMAIL_SECURE**: Use SSL/TLS (`true` or `false`)
- **EMAIL_USER**: Your email address
- **EMAIL_PASSWORD**: Your email password or app-specific password
- **EMAIL_FROM**: Email address to send from

### Client Configuration
- **CLIENT_URL**: Frontend URL (for CORS and Socket.io connections)

## Production Notes

1. **Never commit `.env` files** to version control
2. **Use strong, random JWT_SECRET** in production
3. **Use MongoDB Atlas** or another cloud database service
4. **Set NODE_ENV=production** in production
5. **Update CLIENT_URL** to your production frontend URL
6. **Use environment variables** provided by your hosting platform

## Getting Gmail App Password

If using Gmail for email service:

1. Go to your Google Account settings
2. Navigate to **Security**
3. Enable **2-Step Verification** (if not already enabled)
4. Go to **App Passwords**
5. Generate a new app password for "Mail"
6. Use this password in `EMAIL_PASSWORD` (not your regular Gmail password)

