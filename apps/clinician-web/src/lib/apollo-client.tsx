"use client";

import { ApolloClient, InMemoryCache, createHttpLink, ApolloProvider, from } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { toast } from 'sonner';
import { ReactNode } from 'react';

// Create HTTP link to GraphQL API
const httpLink = createHttpLink({
  uri: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/graphql',
});

// Auth link to add JWT token to requests
const authLink = setContext((_, { headers }) => {
  // Get token from localStorage
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    }
  };
});

// Error link for global error handling
// Note: Individual mutations with onError handlers will handle their own errors.
// This link provides a fallback for unhandled errors and network issues.
const errorLink = onError(({ graphQLErrors, networkError, operation }) => {
  // Skip if the operation has its own error handler (indicated by context)
  const context = operation.getContext();
  if (context.skipGlobalErrorHandling) {
    return;
  }

  if (graphQLErrors) {
    graphQLErrors.forEach(({ message, extensions }) => {
      // Don't toast auth errors - they're handled by redirect logic
      const code = extensions?.code as string | undefined;
      if (code === 'UNAUTHENTICATED' || message.toLowerCase().includes('authentication')) {
        return;
      }

      // Don't toast validation errors - they're shown in forms
      if (code === 'BAD_USER_INPUT' || code === 'VALIDATION_ERROR') {
        return;
      }

      // Toast other GraphQL errors that weren't caught locally
      console.error('[GraphQL Error]:', message);
      toast.error('Error', {
        description: message,
      });
    });
  }

  if (networkError) {
    console.error('[Network Error]:', networkError);
    toast.error('Network error', {
      description: 'Please check your connection and try again.',
    });
  }
});

// Create Apollo Client with error link
const client = new ApolloClient({
  link: from([errorLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
    },
    query: {
      fetchPolicy: 'network-only',
    },
  },
});

// Apollo Provider Component
export function GraphQLProvider({ children }: { children: ReactNode }) {
  return (
    <ApolloProvider client={client}>
      {children}
    </ApolloProvider>
  );
}

export { client };

