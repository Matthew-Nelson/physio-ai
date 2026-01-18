/**
 * AI Provider Interface
 *
 * Abstraction for AI text generation that allows swapping providers:
 * - Development: OpenAI API (openai-provider.ts)
 * - Production: HIPAA-compliant provider (Azure OpenAI or AWS Bedrock with BAA)
 *
 * All providers must implement this interface.
 */

/**
 * Context provided to the AI for generating responses
 * Structured to avoid including raw PHI in prompts where possible
 */
export interface AIGenerationContext {
  /** The type of generation request (e.g., 'soap_note', 'summary') */
  requestType: string;

  /** Note type for SOAP generation */
  noteType?: 'initial_evaluation' | 'daily_note' | 'progress_note' | 're_evaluation' | 'discharge_summary';

  /** Structured clinical context (anonymized where possible) */
  clinicalContext?: {
    /** Chief complaint or reason for visit */
    chiefComplaint?: string;
    /** Primary diagnosis (ICD-10 description, not PHI) */
    diagnosis?: string;
    /** Treatment goals (clinical, not patient-identifying) */
    goals?: string[];
    /** Visit number in treatment episode */
    visitNumber?: number;
    /** ROM or other measurements from this visit */
    measurements?: Array<{
      type: string;
      value: number;
      unit: string;
      previousValue?: number;
      changePercent?: number;
    }>;
    /** Previous encounter summaries for continuity (last 5 completed) */
    previousEncounters?: Array<{
      date: string;
      noteType: string;
      subjective?: string;
      objective?: string;
      assessment?: string;
      plan?: string;
    }>;
  };

  /** Additional metadata for logging/analytics (no PHI) */
  metadata?: {
    encounterId?: string;
    organizationId?: string;
    clinicianId?: string;
    timestamp?: string;
  };
}

/**
 * Result from AI generation
 */
export interface AIGenerationResult {
  /** The generated text content */
  content: string;

  /** Token usage for billing/monitoring */
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };

  /** Model used for generation */
  model?: string;

  /** Request ID for debugging/support */
  requestId?: string;
}

/**
 * Provider health check result
 */
export interface ProviderHealthCheck {
  healthy: boolean;
  provider: string;
  latencyMs?: number;
  error?: string;
}

/**
 * AI Provider Interface
 *
 * All AI providers (OpenAI, Azure, Bedrock) must implement this interface.
 */
export interface AIProvider {
  /**
   * Provider name for logging
   */
  readonly name: string;

  /**
   * Generate text based on prompt and context
   *
   * @param prompt - The user/system prompt for generation
   * @param context - Structured context for the generation
   * @returns Generated text and metadata
   */
  generateText(prompt: string, context: AIGenerationContext): Promise<AIGenerationResult>;

  /**
   * Check if the provider is healthy and reachable
   * Used for health checks and failover decisions
   */
  healthCheck(): Promise<ProviderHealthCheck>;

  /**
   * Whether this provider is HIPAA-compliant (has BAA)
   */
  readonly isHipaaCompliant: boolean;
}

/**
 * Configuration for AI providers
 */
export interface AIProviderConfig {
  /** API key for the provider */
  apiKey: string;

  /** Base URL for API (optional, for Azure/custom endpoints) */
  baseUrl?: string;

  /** Model to use (e.g., 'gpt-4', 'gpt-4-turbo') */
  model?: string;

  /** Maximum tokens to generate */
  maxTokens?: number;

  /** Temperature for generation (0-2, lower = more deterministic) */
  temperature?: number;

  /** Request timeout in milliseconds */
  timeoutMs?: number;
}
