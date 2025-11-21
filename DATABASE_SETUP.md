# 🗄️ Database Setup Guide

## Recommended: Single Cloud Database Approach

Instead of managing multiple databases locally, use **MongoDB Atlas** (free tier available) for everything:

### 1. MongoDB Atlas (Recommended - FREE)
- **What**: Cloud-hosted MongoDB
- **Cost**: Free tier with 512MB storage
- **Setup**: 
  1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
  2. Create free account
  3. Create new cluster (free M0 tier)
  4. Get connection string
  5. Use for ALL data storage

**Connection String Example:**
```
MONGODB_URL=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/hawk_ear_db?retryWrites=true&w=majority
```

### 2. Alternative Cloud Databases (if you prefer SQL)

#### Supabase (PostgreSQL) - FREE
- **What**: Cloud PostgreSQL with real-time features
- **Setup**: [supabase.com](https://supabase.com)
- **Connection**: 
```
DATABASE_URL=postgresql://username:password@db.xxxxx.supabase.co:5432/postgres
```

#### Railway (PostgreSQL) - FREE
- **What**: Simple cloud PostgreSQL
- **Setup**: [railway.app](https://railway.app)

#### PlanetScale (MySQL) - FREE
- **What**: Serverless MySQL
- **Setup**: [planetscale.com](https://planetscale.com)

### 3. File Storage (for audio files)

#### Cloudinary - FREE
- **What**: Media storage and processing
- **Setup**: [cloudinary.com](https://cloudinary.com)
- **Perfect for**: Audio file storage and processing

#### AWS S3 - Pay per use
- **What**: Object storage
- **Setup**: AWS account required

## Simple Single Database Architecture

```python
# Use MongoDB Atlas for everything:
# ✅ User accounts
# ✅ Audio transcripts  
# ✅ Alerts and logs
# ✅ Settings and configuration
# ✅ Session data (instead of Redis)
```

## Environment Variables (.env file)

```env
# Single Database Approach
MONGODB_URL=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/hawk_ear_db

# File Storage
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name

# App Settings
SECRET_KEY=your-secret-key-here
JWT_SECRET_KEY=your-jwt-secret
```

## Benefits of Single Database:
- ✅ **Simpler deployment**
- ✅ **No local setup needed**
- ✅ **Free hosting available**
- ✅ **Automatic backups**
- ✅ **Scalable**
- ✅ **No Redis/PostgreSQL complexity**

This approach is much more suitable for FYP projects and deployment!