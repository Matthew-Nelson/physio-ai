import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';

// Create HTTP link to your GraphQL endpoint
const httpLink = createHttpLink({
  uri: 'http://localhost:4000/graphql',
});

// Create Apollo Client instance
export const apolloClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache({
    // Suppress deprecation warnings
    canonizeResults: false,
    addTypename: true,
  }),
  defaultOptions: {
    watchQuery: {
      errorPolicy: 'all',
    },
    query: {
      errorPolicy: 'all',
    },
  },
});
