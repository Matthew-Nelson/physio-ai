/**
 * OpenAI Provider
 *
 * Development provider using OpenAI API directly.
 * NOT HIPAA-compliant - use only for development/testing.
 *
 * For production, use Azure OpenAI or AWS Bedrock with BAA.
 */

import {
  AIProvider,
  AIProviderConfig,
  AIGenerationContext,
  AIGenerationResult,
  ProviderHealthCheck,
} from './ai-provider.interface';

/**
 * Simple rate limiter to prevent API abuse
 */
class RateLimiter {
  private requests: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number = 60, windowMs: number = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  /**
   * Check if a request is allowed
   * @returns true if allowed, false if rate limited
   */
  isAllowed(): boolean {
    const now = Date.now();
    // Remove old requests outside the window
    this.requests = this.requests.filter((time) => now - time < this.windowMs);

    if (this.requests.length >= this.maxRequests) {
      return false;
    }

    this.requests.push(now);
    return true;
  }

  /**
   * Get time until next request is allowed (in ms)
   */
  getWaitTime(): number {
    if (this.requests.length < this.maxRequests) {
      return 0;
    }
    const oldestRequest = this.requests[0];
    return Math.max(0, this.windowMs - (Date.now() - oldestRequest));
  }
}

/**
 * OpenAI API response types (simplified)
 */
interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIChoice {
  message: OpenAIMessage;
  finish_reason: string;
}

interface OpenAIUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

interface OpenAIResponse {
  id: string;
  choices: OpenAIChoice[];
  usage: OpenAIUsage;
  model: string;
}

/**
 * OpenAI Provider Implementation
 */
export class OpenAIProvider implements AIProvider {
  readonly name = 'OpenAI';
  readonly isHipaaCompliant = false; // OpenAI direct API is NOT HIPAA-compliant

  private readonly config: Required<AIProviderConfig>;
  private readonly rateLimiter: RateLimiter;

  constructor(config: AIProviderConfig) {
    // Apply defaults
    this.config = {
      apiKey: config.apiKey,
      baseUrl: config.baseUrl || 'https://api.openai.com/v1',
      model: config.model || 'gpt-4-turbo-preview',
      maxTokens: config.maxTokens || 2000,
      temperature: config.temperature ?? 0.7,
      timeoutMs: config.timeoutMs || 30000,
    };

    // 60 requests per minute default
    this.rateLimiter = new RateLimiter(60, 60000);
  }

  /**
   * Generate text using OpenAI Chat Completions API
   */
  async generateText(prompt: string, context: AIGenerationContext): Promise<AIGenerationResult> {
    // Check rate limit
    if (!this.rateLimiter.isAllowed()) {
      const waitTime = this.rateLimiter.getWaitTime();
      throw new Error(`Rate limited. Try again in ${Math.ceil(waitTime / 1000)} seconds.`);
    }

    const requestId = `openai-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const startTime = Date.now();

    // Log request (without PHI)
    this.logRequest(requestId, context);

    try {
      const messages = this.buildMessages(prompt, context);

      const response = await this.callOpenAI(messages);

      const result: AIGenerationResult = {
        content: response.choices[0]?.message?.content || '',
        usage: {
          promptTokens: response.usage.prompt_tokens,
          completionTokens: response.usage.completion_tokens,
          totalTokens: response.usage.total_tokens,
        },
        model: response.model,
        requestId,
      };

      // Log success (without PHI)
      this.logSuccess(requestId, result, Date.now() - startTime);

      return result;
    } catch (error) {
      // Log failure (without PHI)
      this.logError(requestId, error, Date.now() - startTime);
      throw this.handleError(error);
    }
  }

  /**
   * Check if OpenAI API is reachable
   */
  async healthCheck(): Promise<ProviderHealthCheck> {
    const startTime = Date.now();

    try {
      // Simple models list call to verify connectivity
      const response = await fetch(`${this.config.baseUrl}/models`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        signal: AbortSignal.timeout(5000),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        return {
          healthy: false,
          provider: this.name,
          latencyMs,
          error: `API returned ${response.status}`,
        };
      }

      return {
        healthy: true,
        provider: this.name,
        latencyMs,
      };
    } catch (error) {
      return {
        healthy: false,
        provider: this.name,
        latencyMs: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Build messages array for OpenAI Chat Completions
   */
  private buildMessages(prompt: string, context: AIGenerationContext): OpenAIMessage[] {
    const messages: OpenAIMessage[] = [];

    // System message with role and instructions
    const systemMessage = this.buildSystemMessage(context);
    if (systemMessage) {
      messages.push({ role: 'system', content: systemMessage });
    }

    // User message with the prompt
    messages.push({ role: 'user', content: prompt });

    return messages;
  }

  /**
   * Build system message based on context
   */
  private buildSystemMessage(context: AIGenerationContext): string {
    if (context.requestType === 'soap_note') {
      return `You are a professional physical therapy documentation assistant. Your role is to help clinicians create accurate, professional SOAP notes based on their quick notes and clinical observations.

Guidelines:
- Use professional medical terminology appropriate for physical therapy documentation
- Be concise but thorough - notes should be complete for billing and continuity of care
- Never fabricate information - only expand on what the clinician provides
- Format responses clearly with appropriate sections
- Focus on objective, measurable observations where possible
- Include relevant clinical reasoning in the Assessment section
- Ensure the Plan includes specific, actionable next steps

Note Type: ${context.noteType || 'daily_note'}`;
    }

    // Default system message
    return 'You are a helpful assistant for healthcare documentation.';
  }

  /**
   * Make the actual API call to OpenAI
   */
  private async callOpenAI(messages: OpenAIMessage[]): Promise<OpenAIResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          max_tokens: this.config.maxTokens,
          temperature: this.config.temperature,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`OpenAI API error: ${response.status} - ${errorBody}`);
      }

      return (await response.json()) as OpenAIResponse;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Handle and normalize errors
   */
  private handleError(error: unknown): Error {
    if (error instanceof Error) {
      // Timeout
      if (error.name === 'AbortError') {
        return new Error('AI generation timed out. Please try again.');
      }

      // Rate limit from OpenAI
      if (error.message.includes('429')) {
        return new Error('AI service is busy. Please try again in a moment.');
      }

      // Auth error
      if (error.message.includes('401')) {
        return new Error('AI service configuration error. Please contact support.');
      }

      return error;
    }

    return new Error('An unexpected error occurred during AI generation.');
  }

  /**
   * Log request (without PHI)
   */
  private logRequest(requestId: string, context: AIGenerationContext): void {
    console.log('[AI Request]', {
      requestId,
      provider: this.name,
      requestType: context.requestType,
      noteType: context.noteType,
      organizationId: context.metadata?.organizationId,
      // Don't log: prompt content, patient info, clinical details
    });
  }

  /**
   * Log success (without PHI)
   */
  private logSuccess(requestId: string, result: AIGenerationResult, durationMs: number): void {
    console.log('[AI Success]', {
      requestId,
      provider: this.name,
      model: result.model,
      durationMs,
      tokens: result.usage,
      // Don't log: generated content (may contain PHI)
    });
  }

  /**
   * Log error (without PHI)
   */
  private logError(requestId: string, error: unknown, durationMs: number): void {
    console.error('[AI Error]', {
      requestId,
      provider: this.name,
      durationMs,
      error: error instanceof Error ? error.message : 'Unknown error',
      // Don't log: prompt content, patient info
    });
  }
}

/**
 * Create an OpenAI provider from environment variables
 */
export function createOpenAIProviderFromEnv(): OpenAIProvider | null {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    console.warn('[AI] OPENAI_API_KEY not set. AI features will be disabled.');
    return null;
  }

  return new OpenAIProvider({
    apiKey,
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '2000', 10),
    temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.7'),
    timeoutMs: parseInt(process.env.OPENAI_TIMEOUT_MS || '30000', 10),
  });
}
