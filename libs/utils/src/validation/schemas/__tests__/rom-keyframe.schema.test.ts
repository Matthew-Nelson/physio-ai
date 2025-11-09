/**
 * ROM Keyframe Schema Tests
 */

import { describe, it, expect } from '@jest/globals';
import { CreateROMKeyframesSchema } from '../rom-keyframe.schema';

// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
describe.skip('CreateROMKeyframesSchema', () => {
  const validInput = {
    romSessionId: '123e4567-e89b-12d3-a456-426614174000',
    encryptedPayload: {
      encryptedData: 'base64-encrypted-data-here',
      iv: 'initialization-vector-base64',
      salt: 'salt-base64',
      version: 'v1.0',
    },
    frameCount: 120,
    durationMs: 5000,
    movementType: 'shoulder-flexion',
  };

  it('should accept valid keyframe creation with all fields', () => {
    const fullInput = {
      ...validInput,
      peakAngle: 145.5,
      avgConfidence: 0.95,
      qualityScore: 'EXCELLENT',
      encryptionVersion: 'v1.0',
      encryptionKeyId: 'key-123',
      iv: 'initialization-vector-here',
    };
    expect(() => CreateROMKeyframesSchema.parse(fullInput)).not.toThrow();
  });

  it('should accept valid keyframe with required fields only', () => {
    expect(() => CreateROMKeyframesSchema.parse(validInput)).not.toThrow();
  });

  it('should reject missing romSessionId', () => {
    const { romSessionId, ...input } = validInput;
    expect(() => CreateROMKeyframesSchema.parse(input)).toThrow();
  });

  it('should reject missing encryptedPayload', () => {
    const { encryptedPayload, ...input } = validInput;
    expect(() => CreateROMKeyframesSchema.parse(input)).toThrow();
  });

  it('should reject missing frameCount', () => {
    const { frameCount, ...input } = validInput;
    expect(() => CreateROMKeyframesSchema.parse(input)).toThrow();
  });

  it('should reject missing durationMs', () => {
    const { durationMs, ...input } = validInput;
    expect(() => CreateROMKeyframesSchema.parse(input)).toThrow();
  });

  it('should reject missing movementType', () => {
    const { movementType, ...input } = validInput;
    expect(() => CreateROMKeyframesSchema.parse(input)).toThrow();
  });

  it('should reject invalid UUID for romSessionId', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, romSessionId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject encryptedPayload that is not an object', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, encryptedPayload: 'not-an-object' })
    ).toThrow();
  });

  it('should reject frameCount zero or negative', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, frameCount: 0 })
    ).toThrow('Frame count must be a positive integer');
  });

  it('should reject negative frameCount', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, frameCount: -10 })
    ).toThrow('Frame count must be a positive integer');
  });

  it('should reject durationMs zero or negative', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, durationMs: 0 })
    ).toThrow('Duration must be a positive integer');
  });

  it('should reject empty movementType after trim', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, movementType: '   ' })
    ).toThrow('Movement type is required');
  });

  it('should reject peakAngle negative', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, peakAngle: -10 })
    ).toThrow('Peak angle must be between 0 and 360 degrees');
  });

  it('should reject peakAngle greater than 360', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, peakAngle: 361 })
    ).toThrow();
  });

  it('should reject avgConfidence negative', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, avgConfidence: -0.1 })
    ).toThrow('Average confidence must be between 0 and 1');
  });

  it('should reject avgConfidence greater than 1', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, avgConfidence: 1.1 })
    ).toThrow();
  });

  it('should accept encryption metadata strings within limits', () => {
    const input = {
      ...validInput,
      qualityScore: 'GOOD',
      encryptionVersion: 'v2.0',
      encryptionKeyId: 'key-id-456',
      iv: 'iv-string',
    };
    expect(() => CreateROMKeyframesSchema.parse(input)).not.toThrow();
  });

  it('should reject movementType exceeding max length', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, movementType: 'a'.repeat(101) })
    ).toThrow();
  });

  it('should reject qualityScore exceeding max length', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, qualityScore: 'a'.repeat(51) })
    ).toThrow();
  });

  // Tests for encrypted payload structure validation
  it('should reject encryptedPayload missing encryptedData', () => {
    const { encryptedData, ...payload } = validInput.encryptedPayload;
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, encryptedPayload: payload })
    ).toThrow(); // Zod will throw "expected string, received undefined"
  });

  it('should reject encryptedPayload missing iv', () => {
    const { iv, ...payload } = validInput.encryptedPayload;
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, encryptedPayload: payload })
    ).toThrow(); // Zod will throw "expected string, received undefined"
  });

  it('should reject encryptedPayload missing salt', () => {
    const { salt, ...payload } = validInput.encryptedPayload;
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, encryptedPayload: payload })
    ).toThrow(); // Zod will throw "expected string, received undefined"
  });

  it('should reject encryptedPayload missing version', () => {
    const { version, ...payload } = validInput.encryptedPayload;
    expect(() =>
      CreateROMKeyframesSchema.parse({ ...validInput, encryptedPayload: payload })
    ).toThrow(); // Zod will throw "expected string, received undefined"
  });

  it('should reject encryptedPayload with empty encryptedData', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({
        ...validInput,
        encryptedPayload: { ...validInput.encryptedPayload, encryptedData: '' },
      })
    ).toThrow('Encrypted data is required');
  });

  it('should reject encryptedPayload with empty iv', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({
        ...validInput,
        encryptedPayload: { ...validInput.encryptedPayload, iv: '' },
      })
    ).toThrow('Initialization vector is required');
  });

  it('should reject encryptedPayload with empty salt', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({
        ...validInput,
        encryptedPayload: { ...validInput.encryptedPayload, salt: '' },
      })
    ).toThrow('Salt is required');
  });

  it('should reject encryptedPayload with empty version', () => {
    expect(() =>
      CreateROMKeyframesSchema.parse({
        ...validInput,
        encryptedPayload: { ...validInput.encryptedPayload, version: '' },
      })
    ).toThrow('Encryption version is required');
  });
});
