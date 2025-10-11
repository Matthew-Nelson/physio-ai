// import { ApolloServer } from '@apollo/server';
// import { expressMiddleware } from '@apollo/server/express4';
// import express from 'express';
// import { typeDefs, resolvers } from './schema';
// import cors from 'cors';

// // The ApolloServer constructor requires two parameters: your schema
// // definition and your set of resolvers.
// const server = new ApolloServer({
//   typeDefs,
//   resolvers,
//   csrfPrevention: false, // Disable CSRF protection for development
// });

// // Create Express app and configure CORS
// const app = express();

// // Configure CORS to allow requests from your frontend
// app.use(cors({
//   origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:19006', 'exp://192.168.1.81:19000'], // Add your frontend URLs
//   credentials: true,
// }));

// // Apply Apollo Server middleware
// app.use('/graphql', expressMiddleware(server, {
//   context: async ({ req }) => {
//     // You can add context logic here if needed
//     return {};
//   },
// }));

// // Start the server
// async function startServer() {
//   await server.start();
  
//   const port = process.env.PORT || 4000;
//   app.listen(port, () => {
//     console.log(`🚀  Server ready at: http://localhost:${port}/graphql`);
//   });
// }

// startServer().catch(console.error);

import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { expressMiddleware } from '@as-integrations/express4';
import express from 'express';
import http from 'http';
import { typeDefs, resolvers } from './schema';
// highlight-start
import cors from 'cors';
// highlight-end

const app = express();
const httpServer = http.createServer(app);
const server = new ApolloServer({
  typeDefs,
  resolvers,
  csrfPrevention: false, // Disable CSRF protection for development
  plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
});

async function startServer() {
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
    expressMiddleware(server),
  );

  await new Promise<void>((resolve) => httpServer.listen({ port: 4000 }, resolve));
  console.log(`🚀 Server ready at http://localhost:4000/graphql`);
}

startServer().catch(console.error);