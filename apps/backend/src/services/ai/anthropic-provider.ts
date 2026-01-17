/**
 * Anthropic/Claude Provider
 *
 * Provider using Anthropic's Claude API for SOAP note generation.
 * Can use Claude 3.5 Sonnet, Claude 3 Opus, etc.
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

  isAllowed(): boolean {
    const now = Date.now();
    this.requests = this.requests.filter((time) => now - time < this.windowMs);

    if (this.requests.length >= this.maxRequests) {
      return false;
    }

    this.requests.push(now);
    return true;
  }

  getWaitTime(): number {
    if (this.requests.length < this.maxRequests) {
      return 0;
    }
    const oldestRequest = this.requests[0];
    return Math.max(0, this.windowMs - (Date.now() - oldestRequest));
  }
}

/**
 * Anthropic API response types
 */
interface AnthropicContentBlock {
  type: 'text';
  text: string;
}

interface AnthropicUsage {
  input_tokens: number;
  output_tokens: number;
}

interface AnthropicResponse {
  id: string;
  type: 'message';
  role: 'assistant';
  content: AnthropicContentBlock[];
  model: string;
  stop_reason: string;
  usage: AnthropicUsage;
}

/**
 * Anthropic Provider Implementation
 */
export class AnthropicProvider implements AIProvider {
  readonly name = 'Anthropic';
  readonly isHipaaCompliant = false; // Standard Anthropic API - need BAA for HIPAA

  private readonly config: Required<AIProviderConfig>;
  private readonly rateLimiter: RateLimiter;

  constructor(config: AIProviderConfig) {
    this.config = {
      apiKey: config.apiKey,
      baseUrl: config.baseUrl || 'https://api.anthropic.com',
      model: config.model || 'claude-sonnet-4-20250514',
      maxTokens: config.maxTokens || 2000,
      temperature: config.temperature ?? 0.7,
      timeoutMs: config.timeoutMs || 60000, // Claude can take longer
    };

    this.rateLimiter = new RateLimiter(60, 60000);
  }

  /**
   * Generate text using Anthropic Messages API
   */
  async generateText(prompt: string, context: AIGenerationContext): Promise<AIGenerationResult> {
    if (!this.rateLimiter.isAllowed()) {
      const waitTime = this.rateLimiter.getWaitTime();
      throw new Error(`Rate limited. Try again in ${Math.ceil(waitTime / 1000)} seconds.`);
    }

    const requestId = `anthropic-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const startTime = Date.now();

    this.logRequest(requestId, context);

    try {
      const systemPrompt = this.buildSystemPrompt(context);
      const response = await this.callAnthropic(systemPrompt, prompt);

      const content = response.content
        .filter((block): block is AnthropicContentBlock => block.type === 'text')
        .map((block) => block.text)
        .join('\n');

      const result: AIGenerationResult = {
        content,
        usage: {
          promptTokens: response.usage.input_tokens,
          completionTokens: response.usage.output_tokens,
          totalTokens: response.usage.input_tokens + response.usage.output_tokens,
        },
        model: response.model,
        requestId,
      };

      this.logSuccess(requestId, result, Date.now() - startTime);

      return result;
    } catch (error) {
      this.logError(requestId, error, Date.now() - startTime);
      throw this.handleError(error);
    }
  }

  /**
   * Health check - verify API connectivity
   */
  async healthCheck(): Promise<ProviderHealthCheck> {
    const startTime = Date.now();

    try {
      // Simple test message to verify connectivity
      const response = await fetch(`${this.config.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.config.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.config.model,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Hi' }],
        }),
        signal: AbortSignal.timeout(10000),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        const errorText = await response.text();
        return {
          healthy: false,
          provider: this.name,
          latencyMs,
          error: `API returned ${response.status}: ${errorText.substring(0, 100)}`,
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
   * Build system prompt for SOAP note generation
   */
  private buildSystemPrompt(context: AIGenerationContext): string {
    if (context.requestType === 'soap_note') {
      return `You are a professional physical therapy documentation assistant. Your role is to help clinicians create accurate, professional SOAP notes based on their quick notes and clinical observations.

Guidelines:
- Use professional medical terminology appropriate for physical therapy documentation
- Be concise but thorough - notes should be complete for billing and continuity of care
- Never fabricate information - only expand on what the clinician provides
- Format responses clearly with SUBJECTIVE, OBJECTIVE, ASSESSMENT, and PLAN sections
- Focus on objective, measurable observations where possible
- Include relevant clinical reasoning in the Assessment section
- Ensure the Plan includes specific, actionable next steps

Note Type: ${context.noteType || 'daily_note'}`;
    }

    return 'You are a helpful assistant for healthcare documentation.';
  }

  /**
   * Call Anthropic Messages API
   */
  private async callAnthropic(systemPrompt: string, userMessage: string): Promise<AnthropicResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await fetch(`${this.config.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.config.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.config.model,
          max_tokens: this.config.maxTokens,
          temperature: this.config.temperature,
          system: systemPrompt,
          messages: [{ role: 'user', content: userMessage }],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Anthropic API error: ${response.status} - ${errorBody}`);
      }

      return (await response.json()) as AnthropicResponse;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Handle and normalize errors
   */
  private handleError(error: unknown): Error {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return new Error('AI generation timed out. Please try again.');
      }

      if (error.message.includes('429')) {
        return new Error('AI service is busy. Please try again in a moment.');
      }

      if (error.message.includes('401') || error.message.includes('403')) {
        return new Error('AI service configuration error. Please contact support.');
      }

      if (error.message.includes('overloaded')) {
        return new Error('AI service is temporarily overloaded. Please try again.');
      }

      return error;
    }

    return new Error('An unexpected error occurred during AI generation.');
  }

  private logRequest(requestId: string, context: AIGenerationContext): void {
    console.log('[AI Request]', {
      requestId,
      provider: this.name,
      requestType: context.requestType,
      noteType: context.noteType,
      organizationId: context.metadata?.organizationId,
    });
  }

  private logSuccess(requestId: string, result: AIGenerationResult, durationMs: number): void {
    console.log('[AI Success]', {
      requestId,
      provider: this.name,
      model: result.model,
      durationMs,
      tokens: result.usage,
    });
  }

  private logError(requestId: string, error: unknown, durationMs: number): void {
    console.error('[AI Error]', {
      requestId,
      provider: this.name,
      durationMs,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Create Anthropic provider from environment variables
 */
export function createAnthropicProviderFromEnv(): AnthropicProvider | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return null;
  }

  return new AnthropicProvider({
    apiKey,
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
    maxTokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS || '2000', 10),
    temperature: parseFloat(process.env.ANTHROPIC_TEMPERATURE || '0.7'),
    timeoutMs: parseInt(process.env.ANTHROPIC_TIMEOUT_MS || '60000', 10),
  });
}
