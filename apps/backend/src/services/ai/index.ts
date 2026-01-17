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
 *   OPENAI_API_KEY - Required for development (OpenAI provider)
 *   OPENAI_MODEL - Model to use (default: gpt-4-turbo-preview)
 *   OPENAI_MAX_TOKENS - Max tokens to generate (default: 2000)
 *   OPENAI_TEMPERATURE - Temperature 0-2 (default: 0.7)
 *   OPENAI_TIMEOUT_MS - Request timeout (default: 30000)
 *   AI_FEATURES_ENABLED - Set to 'false' to disable AI features
 *   ENFORCE_HIPAA_AI - Set to 'true' to require HIPAA-compliant provider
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
export { OpenAIProvider, createOpenAIProviderFromEnv } from './openai-provider';
export { AnthropicProvider, createAnthropicProviderFromEnv } from './anthropic-provider';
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
