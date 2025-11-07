# Deployment Guide

This guide will help you deploy your Project Tracking System to a hosting platform.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Setting Up MongoDB Atlas](#setting-up-mongodb-atlas)
3. [Deployment Options](#deployment-options)
   - [Option 1: Render (Recommended for Beginners)](#option-1-render-recommended-for-beginners)
   - [Option 2: Railway](#option-2-railway)
   - [Option 3: Heroku](#option-3-heroku)
   - [Option 4: Vercel (Frontend) + Render/Railway (Backend)](#option-4-vercel-frontend--renderrailway-backend)
4. [Post-Deployment Steps](#post-deployment-steps)
5. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before deploying, make sure you have:

- ✅ A GitHub account (for version control)
- ✅ Your code pushed to a GitHub repository
- ✅ Node.js installed locally (for building)
- ✅ All environment variables documented

---

## Setting Up MongoDB Atlas

Since you're moving from local MongoDB to a hosted solution, you'll need to set up MongoDB Atlas (free tier available).

### Step 1: Create MongoDB Atlas Account

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
2. Sign up for a free account
3. Verify your email

### Step 2: Create a Cluster

1. Click **"Build a Database"**
2. Choose **"M0 FREE"** (Free tier)
3. Select your preferred cloud provider and region (choose closest to your deployment location)
4. Click **"Create"** (cluster creation takes 3-5 minutes)

### Step 3: Create Database User

1. Go to **"Database Access"** in the left sidebar
2. Click **"Add New Database User"**
3. Choose **"Password"** authentication
4. Enter a username and generate a secure password (save this!)
5. Set user privileges to **"Atlas admin"** (or create a custom role with read/write access)
6. Click **"Add User"**

### Step 4: Configure Network Access

1. Go to **"Network Access"** in the left sidebar
2. Click **"Add IP Address"**
3. For initial setup, click **"Allow Access from Anywhere"** (0.0.0.0/0)
   - ⚠️ **Security Note**: In production, restrict this to your hosting platform's IP ranges
4. Click **"Confirm"**

### Step 5: Get Connection String

1. Go to **"Database"** in the left sidebar
2. Click **"Connect"** on your cluster
3. Choose **"Connect your application"**
4. Select **"Node.js"** and version **"5.5 or later"**
5. Copy the connection string (it will look like this):
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/<database>?retryWrites=true&w=majority
   ```

6. **Replace the placeholders in the connection string:**
   - Replace `<password>` with your database user password (the one you created in Step 3)
   - Replace `<database>` with your database name (e.g., `project-tracking-system`)
   - **Note**: If your password contains special characters like `@`, `#`, `%`, etc., you need to URL-encode them:
     - `@` becomes `%40`
     - `#` becomes `%23`
     - `%` becomes `%25`
     - Or use a password without special characters

**Example:**
- **Before** (what you copy from Atlas):
  ```
  mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/<database>?retryWrites=true&w=majority
  ```
- **After** (what you use in your .env file):
  ```
  mongodb+srv://myuser:MySecurePass123@cluster0.xxxxx.mongodb.net/project-tracking-system?retryWrites=true&w=majority
  ```

**Where to use this:** Put the final connection string (after replacing placeholders) in your `backend/.env` file as the `MONGO_URI` value.

### Step 6: Test Connection Locally

1. Create a `.env` file in your `backend` directory (copy from `.env.example`)
2. Add your MongoDB Atlas connection string:
   ```
   MONGO_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/project-tracking-system?retryWrites=true&w=majority
   ```
3. Test the connection:
   ```bash
   cd backend
   npm start
   ```
4. You should see: `MongoDB Connected: cluster0.xxxxx.mongodb.net`

---

## Deployment Options

### Option 1: Render (Recommended for Beginners)

Render offers a free tier and is very beginner-friendly.

#### Backend Deployment on Render

1. **Sign up**: Go to [Render](https://render.com) and sign up with GitHub

2. **Create New Web Service**:
   - Click **"New +"** → **"Web Service"**
   - Connect your GitHub repository
   - Select your repository

3. **Configure Backend Service**:
   - **Name**: `project-tracking-backend` (or your choice)
   - **Region**: Choose closest to your users
   - **Branch**: `main` (or your default branch)
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

4. **Environment Variables**:
   Add these in the Render dashboard:
   ```
   NODE_ENV=production
   PORT=10000
   MONGO_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=your_super_secret_jwt_key
   JWT_EXPIRE=30d
   CLIENT_URL=https://your-frontend-url.onrender.com
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_SECURE=false
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASSWORD=your_app_password
   EMAIL_FROM=your_email@gmail.com
   ```

5. **Deploy**: Click **"Create Web Service"**

6. **Note the Backend URL**: Render will provide a URL like `https://your-backend.onrender.com`

#### Frontend Deployment on Render

1. **Create New Static Site**:
   - Click **"New +"** → **"Static Site"**
   - Connect your GitHub repository

2. **Configure Frontend**:
   - **Name**: `project-tracking-frontend`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `build`

3. **Environment Variables** (for build):
   ```
   REACT_APP_API_URL=https://your-backend.onrender.com/api
   ```

4. **Update Frontend API Configuration**:
   - In `frontend/src/services/api.js`, ensure it uses `process.env.REACT_APP_API_URL`
   - In `frontend/src/utils/api.js`, ensure it uses `process.env.REACT_APP_API_URL`

5. **Deploy**: Click **"Create Static Site"**

6. **Update Backend CLIENT_URL**: 
   - Go back to your backend service settings
   - Update `CLIENT_URL` to your frontend URL

---

### Option 2: Railway

Railway is another excellent option with a generous free tier.

#### Backend Deployment

1. **Sign up**: Go to [Railway](https://railway.app) and sign up with GitHub

2. **Create New Project**:
   - Click **"New Project"**
   - Select **"Deploy from GitHub repo"**
   - Choose your repository

3. **Configure Service**:
   - Railway will auto-detect Node.js
   - Set **Root Directory** to `backend`
   - Add environment variables (same as Render)

4. **Environment Variables**: Add all variables from `.env.example`

5. **Deploy**: Railway will automatically deploy

#### Frontend Deployment

1. **Add Another Service**:
   - In the same project, click **"+ New"**
   - Select **"GitHub Repo"** → your repository

2. **Configure**:
   - Set **Root Directory** to `frontend`
   - Set **Build Command**: `npm install && npm run build`
   - Set **Start Command**: `npx serve -s build -l 3000`

3. **Environment Variables**:
   ```
   REACT_APP_API_URL=https://your-backend.railway.app/api
   ```

---

### Option 3: Heroku

Heroku requires a credit card for verification (but free tier available).

#### Backend Deployment

1. **Install Heroku CLI**: [Download here](https://devcenter.heroku.com/articles/heroku-cli)

2. **Login**:
   ```bash
   heroku login
   ```

3. **Create App**:
   ```bash
   cd backend
   heroku create your-backend-app-name
   ```

4. **Add Buildpack** (if needed):
   ```bash
   heroku buildpacks:set heroku/nodejs
   ```

5. **Set Environment Variables**:
   ```bash
   heroku config:set NODE_ENV=production
   heroku config:set MONGO_URI=your_mongodb_atlas_connection_string
   heroku config:set JWT_SECRET=your_secret
   # ... add all other variables
   ```

6. **Deploy**:
   ```bash
   git push heroku main
   ```

#### Frontend Deployment

1. **Create App**:
   ```bash
   cd frontend
   heroku create your-frontend-app-name
   ```

2. **Use Buildpack**:
   ```bash
   heroku buildpacks:set mars/create-react-app
   ```

3. **Set Environment Variables**:
   ```bash
   heroku config:set REACT_APP_API_URL=https://your-backend-app-name.herokuapp.com/api
   ```

4. **Deploy**:
   ```bash
   git push heroku main
   ```

---

### Option 4: Vercel (Frontend) + Render/Railway (Backend)

This is a popular combination: Vercel for frontend (excellent for React) and Render/Railway for backend.

#### Frontend on Vercel

1. **Sign up**: Go to [Vercel](https://vercel.com) and sign up with GitHub

2. **Import Project**:
   - Click **"Add New"** → **"Project"**
   - Import your GitHub repository

3. **Configure**:
   - **Framework Preset**: Create React App
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`

4. **Environment Variables**:
   ```
   REACT_APP_API_URL=https://your-backend.onrender.com/api
   ```

5. **Deploy**: Click **"Deploy"**

#### Backend on Render/Railway

Follow the backend deployment steps from Option 1 or 2 above.

---

## Post-Deployment Steps

### 1. Update CORS Settings

Make sure your backend allows requests from your frontend domain:

In `backend/src/server.js`, the CORS is already configured to use `CLIENT_URL`. Ensure this environment variable is set correctly.

### 2. Test Your Deployment

1. **Test Backend**:
   - Visit: `https://your-backend-url.com/api/test`
   - Should return: `{"message":"API is working"}`

2. **Test Frontend**:
   - Visit your frontend URL
   - Try logging in
   - Check browser console for errors

3. **Test Database Connection**:
   - Try creating a user or project
   - Check MongoDB Atlas dashboard to see if data is being saved

### 3. Set Up Custom Domain (Optional)

Most platforms allow you to add custom domains:
- **Render**: Settings → Custom Domains
- **Railway**: Settings → Domains
- **Vercel**: Settings → Domains

### 4. Enable HTTPS

All modern hosting platforms provide HTTPS automatically. Make sure your app uses HTTPS URLs in production.

### 5. Monitor Your Application

- Check platform logs regularly
- Set up error monitoring (consider Sentry)
- Monitor MongoDB Atlas for connection issues

---

## Troubleshooting

### Backend Won't Start

**Issue**: Application crashes on startup

**Solutions**:
1. Check environment variables are all set
2. Verify MongoDB connection string is correct
3. Check platform logs for specific error messages
4. Ensure `PORT` is set (some platforms set this automatically)

### Database Connection Fails

**Issue**: `MongoDB connection error`

**Solutions**:
1. Verify MongoDB Atlas IP whitelist includes `0.0.0.0/0` (or your platform's IP)
2. Check username/password in connection string
3. Ensure database name is correct
4. Try connection string format: `mongodb+srv://user:pass@cluster.net/dbname`

### Frontend Can't Connect to Backend

**Issue**: API calls fail with CORS errors or 404

**Solutions**:
1. Verify `REACT_APP_API_URL` is set correctly in frontend build
2. Check `CLIENT_URL` in backend matches frontend URL
3. Ensure backend is running and accessible
4. Check browser console for specific error messages

### Environment Variables Not Working

**Issue**: Variables not being read

**Solutions**:
1. Restart your services after adding variables
2. For React apps, variables must start with `REACT_APP_`
3. Rebuild frontend after changing environment variables
4. Check for typos in variable names

### File Uploads Not Working

**Issue**: Files not saving or accessible

**Solutions**:
1. Check if platform supports persistent file storage (some don't)
2. Consider using cloud storage (AWS S3, Cloudinary) for production
3. Verify upload directory permissions
4. Check file size limits

---

## Security Checklist

Before going live, ensure:

- [ ] `JWT_SECRET` is a strong, random string
- [ ] MongoDB Atlas IP whitelist is restricted (not `0.0.0.0/0`)
- [ ] Database user has minimal required permissions
- [ ] All environment variables are set (no defaults in production)
- [ ] HTTPS is enabled
- [ ] CORS is properly configured
- [ ] Email credentials are secure (use app passwords, not regular passwords)

---

## Need Help?

If you encounter issues:

1. Check platform-specific documentation
2. Review application logs
3. Test locally with production environment variables
4. Check MongoDB Atlas connection status
5. Verify all environment variables are set correctly

---

## Quick Reference: Environment Variables

### Backend (.env)
```env
NODE_ENV=production
PORT=10000
MONGO_URI=mongodb+srv://...
JWT_SECRET=...
JWT_EXPIRE=30d
CLIENT_URL=https://your-frontend-url.com
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=...
EMAIL_PASSWORD=...
EMAIL_FROM=...
```

### Frontend (Build-time)
```env
REACT_APP_API_URL=https://your-backend-url.com/api
```

---

Good luck with your deployment! 🚀

