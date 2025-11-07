# Environment Variables Setup Instructions

## 📋 What You Need to Fill In

I've created `.env` files for both backend and frontend. Here's what you need to replace:

---

## 🔧 Backend `.env` File (`backend/.env`)

### ✅ Already Set (No Changes Needed):
- `PORT=5001` - Backend port
- `NODE_ENV=development` - Development mode
- `JWT_EXPIRE=30d` - Token expiration
- `JWT_COOKIE_EXPIRE=30` - Cookie expiration
- `EMAIL_HOST=smtp.gmail.com` - Gmail SMTP
- `EMAIL_PORT=587` - Gmail port
- `EMAIL_SECURE=false` - TLS setting
- `CLIENT_URL=http://localhost:3000` - Local frontend URL

### ⚠️ **YOU MUST REPLACE THESE:**

#### 1. **MONGO_URI** (MongoDB Connection String)

**For Local Development (if you have MongoDB installed locally):**
```
MONGO_URI=mongodb://localhost:27017/project-tracking-system
```
✅ This is already set - keep it if using local MongoDB

**For Hosting (MongoDB Atlas):**
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create account and cluster
3. Get connection string (format: `mongodb+srv://username:password@cluster.mongodb.net/database-name`)
4. Replace the MONGO_URI line:
```
MONGO_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/project-tracking-system?retryWrites=true&w=majority
```

#### 2. **JWT_SECRET** (Security Key)

Generate a strong random secret:
- **Option 1 (Windows PowerShell):**
  ```powershell
  -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
  ```
- **Option 2 (Online):** Use [randomkeygen.com](https://randomkeygen.com/)
- **Option 3:** Use any random 32+ character string

Replace:
```
JWT_SECRET=your_generated_secret_key_here
```

#### 3. **Email Configuration** (If you want email features)

**EMAIL_USER** and **EMAIL_FROM:**
```
EMAIL_USER=your_actual_email@gmail.com
EMAIL_FROM=your_actual_email@gmail.com
```

**EMAIL_PASSWORD** (Gmail App Password):
1. Go to [Google Account](https://myaccount.google.com/)
2. Security → 2-Step Verification (enable if not enabled)
3. Security → App Passwords
4. Generate password for "Mail"
5. Copy the 16-character password
6. Replace:
```
EMAIL_PASSWORD=xxxx xxxx xxxx xxxx
```
(Remove spaces - it should be: `xxxxxxxxxxxxxxxx`)

---

## 🎨 Frontend `.env` File (`frontend/.env`)

### ✅ Already Set for Local Development:
```
REACT_APP_API_URL=http://localhost:5001/api
```
✅ Keep this for local development

### ⚠️ **UPDATE FOR PRODUCTION:**

When you deploy, change to your backend URL:
```
REACT_APP_API_URL=https://your-backend-url.onrender.com/api
```

---

## 📝 Quick Setup Checklist

### For Local Development:

**Backend:**
- [ ] Keep `MONGO_URI` as local if you have MongoDB installed
- [ ] OR replace with MongoDB Atlas connection string
- [ ] Generate and replace `JWT_SECRET`
- [ ] (Optional) Add email credentials if needed

**Frontend:**
- [ ] Keep `REACT_APP_API_URL=http://localhost:5001/api` (already set)

### For Production/Hosting:

**Backend:**
- [ ] Replace `MONGO_URI` with MongoDB Atlas connection string
- [ ] Generate strong `JWT_SECRET`
- [ ] Update `CLIENT_URL` to your frontend URL
- [ ] Add email credentials
- [ ] Set `NODE_ENV=production`

**Frontend:**
- [ ] Update `REACT_APP_API_URL` to your backend URL

---

## 🔒 Security Notes

1. **Never commit `.env` files to GitHub** - They should be in `.gitignore`
2. **Use different JWT_SECRET for production** - Don't use the same one as development
3. **Keep MongoDB credentials secure** - Don't share your connection string
4. **Use App Passwords for Gmail** - Never use your regular Gmail password

---

## 🧪 Testing Your Setup

After filling in the values:

1. **Test Backend:**
   ```bash
   cd backend
   npm start
   ```
   Should see: `MongoDB Connected: ...`

2. **Test Frontend:**
   ```bash
   cd frontend
   npm start
   ```
   Should connect to backend at `http://localhost:5001/api`

---

## ❓ Need Help?

- See `backend/ENV_SETUP.md` for detailed variable descriptions
- See `DEPLOYMENT.md` for hosting setup
- Check MongoDB Atlas connection: Make sure IP whitelist includes your IP

