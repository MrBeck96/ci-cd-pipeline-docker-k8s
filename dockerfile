# Use Node.js LTS version
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files first for better caching
COPY package*.json ./

# Install all dependencies (including dev dependencies for build)
RUN npm install

# Copy source code
COPY . .

# Build the application (both client and server) 
RUN npm run build

# Expose port  
EXPOSE 5000

# Start the production server
CMD ["npm", "start"]