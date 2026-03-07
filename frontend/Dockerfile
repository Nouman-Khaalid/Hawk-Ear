# =================================================================
# Frontend Dockerfile (React/Vite)
# =================================================================

FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Expose Vite dev server port
EXPOSE 5173

# Start development server
# In production, you'd build and serve with nginx
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
