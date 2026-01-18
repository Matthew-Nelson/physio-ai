/**
 * AI Services Module
 *
 * Provides AI text generation capabilities for clinical documentation.
 *
 * Usage:
 *   import { getAIService } from '@/services/ai';
 *
 *   const aiService = getAIService();
 *   if (aiService.isAvailable()) {
 *     const result = await aiService.generateSOAPNote(quickNotes, context);
 *   }
 *
 * Environment Variables:
 *   GEMINI_API_KEY - API key for Google Gemini (required for AI features)
 *   GEMINI_MODEL - Model to use (default: gemini-2.0-flash)
 *   GEMINI_MAX_TOKENS - Max tokens to generate (default: 2000)
 *   GEMINI_TEMPERATURE - Temperature 0-2 (default: 0.7)
 *   GEMINI_TIMEOUT_MS - Request timeout (default: 30000)
 *   AI_PROVIDER - Set to 'mock' for testing without API calls
 *   AI_FEATURES_ENABLED - Set to 'false' to disable AI features
 *   ENFORCE_HIPAA_AI - Set to 'true' to require HIPAA-compliant provider
 *
 * HIPAA Note:
 *   The free Gemini API (ai.google.dev) is NOT HIPAA compliant.
 *   For production with PHI, use Google Cloud Vertex AI with a signed BAA.
 *   See gemini-provider.ts for detailed compliance information.
 */

// Types
export type {
  AIProvider,
  AIProviderConfig,
  AIGenerationContext,
  AIGenerationResult,
  ProviderHealthCheck,
} from './ai-provider.interface';

// Providers
export { GeminiProvider, createGeminiProviderFromEnv } from './gemini-provider';
export { MockProvider, createMockProvider } from './mock-provider';

// Main service
export { AIService, AIServiceError, getAIService, resetAIService } from './ai-service';

// SOAP Context Service
export type {
  SoapMeasurement,
  SoapGoal,
  PreviousEncounterSummary,
  SoapContext,
} from './soap-context.service';
export { SoapContextService, getSoapContextService } from './soap-context.service';
