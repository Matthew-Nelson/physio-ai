/**
 * Google Gemini Provider
 *
 * Provider using Google's Gemini API.
 * FREE TIER: 15 requests/minute, 1M tokens/month
 *
 * Get API key at: https://aistudio.google.com/app/apikey
 */

import {
  AIProvider,
  AIProviderConfig,
  AIGenerationContext,
  AIGenerationResult,
  ProviderHealthCheck,
} from './ai-provider.interface';

/**
 * Rate limiter for Gemini free tier (15 req/min)
 */
class RateLimiter {
  private requests: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number = 15, windowMs: number = 60000) {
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
 * Gemini API response types
 */
interface GeminiCandidate {
  content: {
    parts: Array<{ text: string }>;
    role: string;
  };
  finishReason: string;
}

interface GeminiUsageMetadata {
  promptTokenCount: number;
  candidatesTokenCount: number;
  totalTokenCount: number;
}

interface GeminiResponse {
  candidates: GeminiCandidate[];
  usageMetadata: GeminiUsageMetadata;
  modelVersion: string;
}

/**
 * Gemini Provider Implementation
 */
export class GeminiProvider implements AIProvider {
  readonly name = 'Google Gemini';
  readonly isHipaaCompliant = false; // Standard Gemini API

  private readonly config: Required<AIProviderConfig>;
  private readonly rateLimiter: RateLimiter;

  constructor(config: AIProviderConfig) {
    this.config = {
      apiKey: config.apiKey,
      baseUrl: config.baseUrl || 'https://generativelanguage.googleapis.com/v1beta',
      model: config.model || 'gemini-1.5-flash', // Fast and free-tier friendly
      maxTokens: config.maxTokens || 2000,
      temperature: config.temperature ?? 0.7,
      timeoutMs: config.timeoutMs || 30000,
    };

    // Free tier: 15 requests per minute
    this.rateLimiter = new RateLimiter(15, 60000);
  }

  /**
   * Generate text using Gemini API
   */
  async generateText(prompt: string, context: AIGenerationContext): Promise<AIGenerationResult> {
    if (!this.rateLimiter.isAllowed()) {
      const waitTime = this.rateLimiter.getWaitTime();
      throw new Error(`Rate limited. Try again in ${Math.ceil(waitTime / 1000)} seconds.`);
    }

    const requestId = `gemini-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const startTime = Date.now();

    this.logRequest(requestId, context);

    try {
      const systemPrompt = this.buildSystemPrompt(context);
      const fullPrompt = `${systemPrompt}\n\n${prompt}`;

      const response = await this.callGemini(fullPrompt);

      const content = response.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .join('\n') || '';

      const result: AIGenerationResult = {
        content,
        usage: {
          promptTokens: response.usageMetadata?.promptTokenCount || 0,
          completionTokens: response.usageMetadata?.candidatesTokenCount || 0,
          totalTokens: response.usageMetadata?.totalTokenCount || 0,
        },
        model: this.config.model,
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
   * Health check
   */
  async healthCheck(): Promise<ProviderHealthCheck> {
    const startTime = Date.now();

    try {
      const response = await fetch(
        `${this.config.baseUrl}/models/${this.config.model}?key=${this.config.apiKey}`,
        {
          method: 'GET',
          signal: AbortSignal.timeout(5000),
        }
      );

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
   * Build system prompt for SOAP notes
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
   * Call Gemini API
   */
  private async callGemini(prompt: string): Promise<GeminiResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const url = `${this.config.baseUrl}/models/${this.config.model}:generateContent?key=${this.config.apiKey}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: this.config.temperature,
            maxOutputTokens: this.config.maxTokens,
          },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Gemini API error: ${response.status} - ${errorBody}`);
      }

      return (await response.json()) as GeminiResponse;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Handle errors
   */
  private handleError(error: unknown): Error {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return new Error('AI generation timed out. Please try again.');
      }

      if (error.message.includes('429') || error.message.includes('quota')) {
        return new Error('AI service rate limit reached. Please try again in a minute.');
      }

      if (error.message.includes('401') || error.message.includes('403') || error.message.includes('API_KEY')) {
        return new Error('AI service configuration error. Please check your API key.');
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
 * Create Gemini provider from environment variables
 */
export function createGeminiProviderFromEnv(): GeminiProvider | null {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return null;
  }

  return new GeminiProvider({
    apiKey,
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    maxTokens: parseInt(process.env.GEMINI_MAX_TOKENS || '2000', 10),
    temperature: parseFloat(process.env.GEMINI_TEMPERATURE || '0.7'),
    timeoutMs: parseInt(process.env.GEMINI_TIMEOUT_MS || '30000', 10),
  });
}
