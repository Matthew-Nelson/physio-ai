import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { expressMiddleware } from '@as-integrations/express4';
import express from 'express';
import http from 'http';
import { typeDefs, resolvers } from './schema';
import { createAuthMiddleware, createGraphQLContext } from './auth';
import { testConnection } from './database/db';
import cors from 'cors';
import dotenv from 'dotenv';
import { getCurrentTime } from '@physio-ai/sample-lib';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = http.createServer(app);
const server = new ApolloServer({
  typeDefs,
  resolvers,
  csrfPrevention: false, // Disable CSRF protection for development
  plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
});

async function startServer() {
  // Test database connection first
  console.log('🔍 Testing database connection...');
  const currentTime = getCurrentTime();
  console.log('⏰ currentTime ::', currentTime);
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.error('Failed to connect to database. Please check your PostgreSQL setup.');
    process.exit(1);
  }

  await server.start();

  app.use(
    '/graphql',
    cors<cors.CorsRequest>({
      origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or Postman)
        if (!origin) return callback(null, true);

        // List of allowed origins
        const allowedOrigins = [
          'https://physio-ai-backend.onrender.com',
          'https://studio.apollographql.com',
          'http://localhost:3000',
          'http://localhost:3001',
          'http://localhost:19006',
          // Add your Vercel frontend URL here (e.g., 'https://your-project.vercel.app')
          ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
        ];

        // Check if origin is in allowed list
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }

        // Allow any expo:// URLs (for Expo development)
        if (origin.startsWith('exp://')) {
          return callback(null, true);
        }

        // Allow any http://192.168.*.* URLs (for local network testing)
        if (/^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }

        // Reject other origins
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
    express.json({ limit: '50mb' }), // Video uploads: Native quality = ~15-45 MB raw, ~20-60 MB base64 (will compress in post-MVP)
    createAuthMiddleware(), // Add authentication middleware
    expressMiddleware(server, {
      context: createGraphQLContext, // Add GraphQL context with auth
    }),
  );

  await new Promise<void>((resolve) => httpServer.listen({ port: 4000 }, resolve));
  console.log(`🚀 Server ready at http://localhost:4000/graphql`);
}

startServer().catch(console.error);
