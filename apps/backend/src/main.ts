import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { expressMiddleware } from '@as-integrations/express4';
import express from 'express';
import http from 'http';
// Integrated modular schema and resolvers (Phase 2 architecture)
import { typeDefs } from './schema';
import { resolvers } from './resolvers';
import { createAuthMiddleware, createGraphQLContext } from './auth';
import { testConnection } from './database/db';
import { formatError } from './error-formatter';
import cors from 'cors';
import dotenv from 'dotenv';
import { getCurrentTime } from '@physio-ai/sample-lib';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = http.createServer(app);

console.log('🔧 Initializing Apollo Server...');
console.log('📝 Resolvers:', Object.keys(resolvers));
console.log('📝 Mutations:', Object.keys(resolvers.Mutation || {}));

const server = new ApolloServer({
  typeDefs,
  resolvers,
  formatError, // Format errors (including Zod validation errors)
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
        console.log('🌐 CORS request from origin:', origin);

        // Allow requests with no origin (like mobile apps or Postman)
        if (!origin) {
          console.log('✅ CORS: Allowing request with no origin');
          return callback(null, true);
        }

        // In development, allow all localhost origins
        if (process.env.NODE_ENV !== 'production' && origin.includes('localhost')) {
          console.log('✅ CORS: Allowing localhost origin in development');
          return callback(null, true);
        }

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
          console.log('✅ CORS: Allowing origin from allowlist');
          return callback(null, true);
        }

        // Allow any expo:// URLs (for Expo development)
        if (origin.startsWith('exp://')) {
          console.log('✅ CORS: Allowing Expo origin');
          return callback(null, true);
        }

        // Allow any http://192.168.*.* URLs (for local network testing)
        if (/^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin)) {
          console.log('✅ CORS: Allowing local network origin');
          return callback(null, true);
        }

        // Reject other origins
        console.error('❌ CORS: Rejecting origin:', origin);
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
