FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Generate Prisma Client (build schema artifacts)
RUN npx prisma generate

# Build TypeScript source
RUN npm run build

EXPOSE 5000

# Run in production
ENV NODE_ENV=production
CMD ["npm", "start"]
