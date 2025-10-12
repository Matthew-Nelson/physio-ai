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
  console.log('Testing database connection...');
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.error('Failed to connect to database. Please check your PostgreSQL setup.');
    process.exit(1);
  }

  await server.start();

  app.use(
    '/graphql',
    cors<cors.CorsRequest>({
      origin: [
        'https://www.your-app.example',
        'https://studio.apollographql.com',
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:19006',
        'exp://192.168.1.81:19000',
        'http://192.168.1.81:19000'
      ]
    }),
    express.json(),
    createAuthMiddleware(), // Add authentication middleware
    expressMiddleware(server, {
      context: createGraphQLContext, // Add GraphQL context with auth
    }),
  );

  await new Promise<void>((resolve) => httpServer.listen({ port: 4000 }, resolve));
  console.log(`🚀 Server ready at http://localhost:4000/graphql`);
}

startServer().catch(console.error);
