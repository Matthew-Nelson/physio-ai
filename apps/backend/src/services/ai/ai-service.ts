/**
 * AI Service
 *
 * Main service for AI text generation that:
 * - Selects appropriate provider based on environment
 * - Enforces HIPAA compliance in production
 * - Provides centralized error handling
 * - Logs usage for analytics/billing
 *
 * Usage:
 *   const aiService = getAIService();
 *   const result = await aiService.generateSOAPNote(prompt, context);
 */

import {
  AIProvider,
  AIGenerationContext,
  AIGenerationResult,
  ProviderHealthCheck,
} from './ai-provider.interface';
import { createOpenAIProviderFromEnv } from './openai-provider';

/**
 * Environment types for provider selection
 */
type Environment = 'development' | 'staging' | 'production';

/**
 * AI Service configuration
 */
interface AIServiceConfig {
  /** Current environment */
  environment: Environment;

  /** Whether to enforce HIPAA compliance (block non-compliant providers) */
  enforceHipaaCompliance: boolean;

  /** Whether AI features are enabled */
  enabled: boolean;
}

/**
 * AI Service Error
 */
export class AIServiceError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_CONFIGURED' | 'HIPAA_VIOLATION' | 'PROVIDER_ERROR' | 'DISABLED',
    public readonly retryable: boolean = false
  ) {
    super(message);
    this.name = 'AIServiceError';
  }
}

/**
 * AI Service
 */
export class AIService {
  private provider: AIProvider | null = null;
  private readonly config: AIServiceConfig;

  constructor(config: Partial<AIServiceConfig> = {}) {
    this.config = {
      environment: (process.env.NODE_ENV as Environment) || 'development',
      enforceHipaaCompliance: process.env.ENFORCE_HIPAA_AI === 'true',
      enabled: process.env.AI_FEATURES_ENABLED !== 'false',
      ...config,
    };

    this.initializeProvider();
  }

  /**
   * Initialize the appropriate provider based on environment
   */
  private initializeProvider(): void {
    if (!this.config.enabled) {
      console.log('[AI Service] AI features are disabled');
      return;
    }

    // In development, use OpenAI directly
    if (this.config.environment === 'development') {
      this.provider = createOpenAIProviderFromEnv();

      if (this.provider) {
        console.log('[AI Service] Initialized with OpenAI provider (development mode)');
      }
      return;
    }

    // In production/staging, we need HIPAA-compliant providers
    if (this.config.enforceHipaaCompliance) {
      // TODO: Initialize Azure OpenAI or AWS Bedrock provider
      // For now, log warning and leave disabled
      console.warn(
        '[AI Service] HIPAA compliance enforced but no compliant provider configured. ' +
          'AI features will be disabled until Azure OpenAI or AWS Bedrock is configured.'
      );
      this.provider = null;
      return;
    }

    // Non-enforced production (testing/preview) - allow OpenAI with warning
    this.provider = createOpenAIProviderFromEnv();

    if (this.provider) {
      console.warn(
        '[AI Service] WARNING: Using non-HIPAA-compliant OpenAI provider in production. ' +
          'Set ENFORCE_HIPAA_AI=true for production use.'
      );
    }
  }

  /**
   * Check if AI features are available
   */
  isAvailable(): boolean {
    return this.config.enabled && this.provider !== null;
  }

  /**
   * Get current provider name (for diagnostics)
   */
  getProviderName(): string | null {
    return this.provider?.name || null;
  }

  /**
   * Generate text using the configured provider
   *
   * @param prompt - The prompt for generation
   * @param context - Structured context for the generation
   * @throws AIServiceError if service is not configured or provider fails
   */
  async generateText(prompt: string, context: AIGenerationContext): Promise<AIGenerationResult> {
    // Check if service is enabled
    if (!this.config.enabled) {
      throw new AIServiceError('AI features are disabled.', 'DISABLED', false);
    }

    // Check if provider is configured
    if (!this.provider) {
      throw new AIServiceError(
        'AI service is not configured. Please contact support.',
        'NOT_CONFIGURED',
        false
      );
    }

    // Check HIPAA compliance in production
    if (this.config.enforceHipaaCompliance && !this.provider.isHipaaCompliant) {
      throw new AIServiceError(
        'Cannot use non-HIPAA-compliant AI provider in production.',
        'HIPAA_VIOLATION',
        false
      );
    }

    try {
      return await this.provider.generateText(prompt, context);
    } catch (error) {
      // Wrap provider errors
      if (error instanceof AIServiceError) {
        throw error;
      }

      throw new AIServiceError(
        error instanceof Error ? error.message : 'AI generation failed.',
        'PROVIDER_ERROR',
        true // Provider errors are generally retryable
      );
    }
  }

  /**
   * Convenience method for generating SOAP notes
   *
   * @param quickNotes - Clinician's quick notes/observations
   * @param context - Clinical context for the note
   */
  async generateSOAPNote(
    quickNotes: string,
    context: Omit<AIGenerationContext, 'requestType'>
  ): Promise<AIGenerationResult> {
    const prompt = this.buildSOAPPrompt(quickNotes, context);

    return this.generateText(prompt, {
      ...context,
      requestType: 'soap_note',
    });
  }

  /**
   * Build the SOAP note prompt from quick notes and context
   */
  private buildSOAPPrompt(
    quickNotes: string,
    context: Omit<AIGenerationContext, 'requestType'>
  ): string {
    const parts: string[] = [];

    // Add clinical context if available
    if (context.clinicalContext) {
      const cc = context.clinicalContext;

      if (cc.diagnosis) {
        parts.push(`Diagnosis: ${cc.diagnosis}`);
      }

      if (cc.chiefComplaint) {
        parts.push(`Chief Complaint: ${cc.chiefComplaint}`);
      }

      if (cc.visitNumber) {
        parts.push(`Visit Number: ${cc.visitNumber}`);
      }

      if (cc.goals && cc.goals.length > 0) {
        parts.push(`Treatment Goals:\n${cc.goals.map((g) => `- ${g}`).join('\n')}`);
      }

      if (cc.measurements && cc.measurements.length > 0) {
        const measurementsText = cc.measurements
          .map((m) => {
            let text = `- ${m.type}: ${m.value}${m.unit}`;
            if (m.previousValue !== undefined) {
              const change = m.changePercent !== undefined ? ` (${m.changePercent > 0 ? '+' : ''}${m.changePercent}%)` : '';
              text += ` (previous: ${m.previousValue}${m.unit}${change})`;
            }
            return text;
          })
          .join('\n');
        parts.push(`Measurements:\n${measurementsText}`);
      }
    }

    // Add the clinician's quick notes
    parts.push(`\nClinician's Notes:\n${quickNotes}`);

    // Add instructions
    parts.push(`
Please generate a complete SOAP note based on the above information. Format your response as:

SUBJECTIVE:
[Patient's reported symptoms, concerns, and response to previous treatment]

OBJECTIVE:
[Measurable findings, ROM measurements, strength tests, palpation findings, etc.]

ASSESSMENT:
[Clinical interpretation, progress toward goals, barriers to recovery]

PLAN:
[Treatment performed today, home exercise program, frequency, next session focus]`);

    return parts.join('\n\n');
  }

  /**
   * Health check for the AI service
   */
  async healthCheck(): Promise<ProviderHealthCheck> {
    if (!this.provider) {
      return {
        healthy: false,
        provider: 'none',
        error: 'No provider configured',
      };
    }

    return this.provider.healthCheck();
  }
}

/**
 * Singleton instance
 */
let aiServiceInstance: AIService | null = null;

/**
 * Get the AI service singleton
 */
export function getAIService(): AIService {
  if (!aiServiceInstance) {
    aiServiceInstance = new AIService();
  }
  return aiServiceInstance;
}

/**
 * Reset the AI service (for testing)
 */
export function resetAIService(): void {
  aiServiceInstance = null;
}
