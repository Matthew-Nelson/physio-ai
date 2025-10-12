import { ApolloClient, InMemoryCache, createHttpLink, from } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_TOKEN_KEY = '@physio_ai:auth_token';

// API URL configuration
// For production: use your Render URL
// For local development: use localhost
// const API_URL = __DEV__
//   ? 'http://localhost:4000/graphql'
//   : 'https://physio-ai-backend.onrender.com/graphql';

const API_URL = 'https://physio-ai-backend.onrender.com/graphql';

// Create HTTP link to your GraphQL endpoint
const httpLink = createHttpLink({
  uri: API_URL,
});

// Auth link to add JWT token to headers
const authLink = setContext(async (_, { headers }) => {
  // Get the authentication token from local storage if it exists
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);

  // Return the headers to the context so httpLink can read them
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    },
  };
});

// Create Apollo Client instance
export const apolloClient = new ApolloClient({
  link: from([authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      errorPolicy: 'all',
    },
    query: {
      errorPolicy: 'all',
    },
    mutate: {
      errorPolicy: 'all',
    },
  },
});
