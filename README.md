# Project Tracking System

A comprehensive system for tracking and managing student projects, meetings, submissions, and discussions.

## Features

- **User Management**: Student, Guide, and Coordinator roles
- **Project Management**: Create and track projects with milestones
- **Group Management**: Organize students into project groups with assigned guides
- **Submission Tracking**: Track project submissions with feedback
- **Meeting Management**: Schedule and manage project meetings
- **Discussion Forum**: Platform for discussions, questions, and announcements

## Tech Stack

- **Backend**: Node.js, Express.js, MongoDB
- **Frontend**: React, Material-UI

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:

```bash
cd backend
```

2. Install dependencies:

```bash
npm install
```

3. Configure environment variables:
   - Rename `.env.example` to `.env` (if it exists)
   - Otherwise, create a `.env` file with the following variables:

```
PORT=5001
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/project-tracking-system
# For MongoDB Atlas, use: mongodb+srv://username:password@cluster.mongodb.net/database-name?retryWrites=true&w=majority

JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=30d
JWT_COOKIE_EXPIRE=30

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=your_email@gmail.com

CLIENT_URL=http://localhost:3000
```

> **Note**: For production deployment, see [DEPLOYMENT.md](./DEPLOYMENT.md) for environment variable configuration.

4. Start the backend server:

```bash
cd backend
npm run dev
```

### Frontend Setup

1. Navigate to the frontend directory:

```bash
cd frontend
```

2. Install dependencies:

```bash
npm install
```

3. Start the frontend development server:

```bash
cd frontend
npm start
```

The frontend will be available at `http://localhost:3000`.

### MongoDB Setup

#### Option 1: Local MongoDB

1. Install MongoDB on your system
2. Start MongoDB service
3. Create a database named `project-tracking-system`

#### Option 2: MongoDB Atlas

1. Create a free MongoDB Atlas account
2. Create a new cluster
3. Create a database user
4. Get your connection string and update it in the `.env` file

## Deployment / Hosting

Ready to host your application? See the comprehensive **[DEPLOYMENT.md](./DEPLOYMENT.md)** guide for step-by-step instructions.

### Quick Start for Hosting

1. **Set up MongoDB Atlas** (cloud database)
   - Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Create a cluster and get your connection string
   - See [DEPLOYMENT.md](./DEPLOYMENT.md#setting-up-mongodb-atlas) for detailed steps

2. **Choose a hosting platform**:
   - **Render** (Recommended for beginners) - Free tier available
   - **Railway** - Great free tier
   - **Vercel** (Frontend) + **Render/Railway** (Backend) - Popular combination
   - **Heroku** - Requires credit card but has free tier

3. **Configure environment variables** on your hosting platform:
   - `MONGO_URI` - Your MongoDB Atlas connection string
   - `JWT_SECRET` - A strong secret key
   - `CLIENT_URL` - Your frontend URL
   - `REACT_APP_API_URL` - Your backend API URL (for frontend)

4. **Deploy**:
   - Backend: Deploy from `backend` directory
   - Frontend: Build and deploy from `frontend` directory

📖 **For detailed deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md)**

### API Routes

- **Authentication**: `/api/auth`
- **Users**: `/api/users`
- **Projects**: `/api/projects`
- **Groups**: `/api/groups`
- **Submissions**: `/api/submissions`
- **Meetings**: `/api/meetings`
- **Forum**: `/api/forum`

## License

MIT 