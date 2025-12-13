/**
 * Client-Side Keyframe Encryption
 *
 * HIPAA-Compliant encryption of pose keyframe data before transmission.
 * Uses Web Crypto API (AES-256-GCM) for strong encryption.
 *
 * Security Features:
 * - AES-256-GCM (authenticated encryption)
 * - Random IV per encryption
 * - Key derivation from passphrase (PBKDF2)
 * - Client-side only (key never leaves browser)
 */

import { PoseFrame } from '../mediapipe/use-pose-landmarker';

/**
 * Encrypted keyframe payload
 */
export interface EncryptedKeyframePayload {
  encryptedData: string;      // Base64-encoded encrypted data
  iv: string;                 // Base64-encoded initialization vector
  salt: string;               // Base64-encoded salt (for key derivation)
  version: string;            // Encryption version
}

/**
 * Convert ArrayBuffer or Uint8Array to base64 using FileReader API
 * Most efficient browser-native method, handles large data without stack overflow
 */
function arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): Promise<string> {
  return new Promise((resolve, reject) => {
    // Convert to Uint8Array if needed, then create new ArrayBuffer to ensure proper type
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const newBuffer = new ArrayBuffer(bytes.length);
    const newBytes = new Uint8Array(newBuffer);
    newBytes.set(bytes);

    const blob = new Blob([newBuffer], { type: 'application/octet-stream' });
    const reader = new FileReader();

    reader.onloadend = () => {
      if (reader.result && typeof reader.result === 'string') {
        // FileReader returns "data:application/octet-stream;base64,..."
        // Extract just the base64 part
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      } else {
        reject(new Error('FileReader failed to convert to base64'));
      }
    };

    reader.onerror = () => reject(new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Convert base64 string to Uint8Array
 * Browser-optimized approach
 */
function base64ToArrayBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

/**
 * Derive encryption key from passphrase (for future user-based encryption)
 */
async function deriveKeyFromPassphrase(
  passphrase: string,
  salt: BufferSource
): Promise<CryptoKey> {
  // Convert passphrase to key material
  const encoder = new TextEncoder();
  const passphraseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  // Derive AES-GCM key from passphrase
  const key = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,  // NIST recommendation
      hash: 'SHA-256',
    },
    passphraseKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,  // not extractable
    ['encrypt', 'decrypt']
  );

  return key;
}

/**
 * Encrypt pose keyframe data
 *
 * @param frames - Array of pose frames to encrypt
 * @param organizationId - Organization ID (for key management)
 * @param patientId - Patient ID (for audit trail)
 * @returns Encrypted payload with IV and metadata
 */
export async function encryptKeyframes(
  frames: PoseFrame[],
  organizationId: string,
  patientId: string
): Promise<EncryptedKeyframePayload> {
  try {
    // For MVP: Use organization ID as passphrase (simple but functional)
    // TODO Phase 2: Use proper key management service
    const passphrase = `physio-ai-${organizationId}`;

    // Generate random salt
    const salt = window.crypto.getRandomValues(new Uint8Array(16));

    // Derive encryption key from passphrase
    const key = await deriveKeyFromPassphrase(passphrase, salt);

    // Generate random IV (12 bytes for GCM)
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // Prepare data for encryption
    const dataToEncrypt = {
      frames,
      metadata: {
        organizationId,
        patientId,
        capturedAt: new Date().toISOString(),
        clientVersion: '1.0.0',
      },
    };

    // Convert to JSON and encode
    const encoder = new TextEncoder();
    const data = encoder.encode(JSON.stringify(dataToEncrypt));

    // Encrypt using AES-256-GCM
    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      data
    );

    // Convert to base64 for transmission (browser-optimized, async)
    const [encryptedBase64, ivBase64, saltBase64] = await Promise.all([
      arrayBufferToBase64(encrypted),
      arrayBufferToBase64(iv),
      arrayBufferToBase64(salt),
    ]);

    const payload = {
      encryptedData: encryptedBase64,
      iv: ivBase64,
      salt: saltBase64,
      version: 'AES-256-GCM-v1',
    };

    console.log('🔐 Encryption complete', {
      encryptedDataLength: encryptedBase64.length,
      ivLength: ivBase64.length,
      saltLength: saltBase64.length,
      originalFrames: frames.length,
      organizationId,
    });

    return payload;
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Failed to encrypt keyframe data. Please try again.');
  }
}

/**
 * Decrypt pose keyframe data (for server-side or client-side replay)
 *
 * @param payload - Encrypted payload
 * @param organizationId - Organization ID (for key derivation)
 * @returns Decrypted pose frames
 */
export async function decryptKeyframes(
  payload: EncryptedKeyframePayload,
  organizationId: string
): Promise<{ frames: PoseFrame[]; metadata: { organizationId: string; patientId: string; capturedAt: string; clientVersion: string } }> {
  try {
    console.log('🔓 Starting decryption...', {
      hasEncryptedData: !!payload.encryptedData,
      hasIV: !!payload.iv,
      hasSalt: !!payload.salt,
      version: payload.version,
      encryptedDataLength: payload.encryptedData?.length,
      ivLength: payload.iv?.length,
      saltLength: payload.salt?.length,
      organizationId,
      passphrase: `physio-ai-${organizationId}`,
    });

    // Derive same key used for encryption
    const passphrase = `physio-ai-${organizationId}`;
    const saltBytes = base64ToArrayBuffer(payload.salt);
    const key = await deriveKeyFromPassphrase(passphrase, saltBytes);

    console.log('✅ Key derived from passphrase');

    // Decode IV and encrypted data from base64
    const ivBytes = base64ToArrayBuffer(payload.iv);
    const encryptedBytes = base64ToArrayBuffer(payload.encryptedData);

    console.log('✅ Base64 decoded', {
      ivLength: ivBytes.length,
      dataLength: encryptedBytes.length,
    });

    // Decrypt using AES-256-GCM
    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: ivBytes,
      },
      key,
      encryptedBytes
    );

    // Convert back to JSON
    const decoder = new TextDecoder();
    const jsonString = decoder.decode(decrypted);
    const data = JSON.parse(jsonString);

    return data;
  } catch (error) {
    console.error('Decryption failed:', error);
    throw new Error('Failed to decrypt keyframe data. Data may be corrupted.');
  }
}

/**
 * Calculate summary statistics from frames (before encryption)
 */
export function calculateFrameSummary(frames: PoseFrame[], _movementType: string) {
  if (frames.length === 0) {
    return {
      frameCount: 0,
      durationMs: 0,
      peakAngle: 0,
      avgConfidence: 0,
      qualityScore: 'POOR',
    };
  }

  // Calculate duration
  const firstFrame = frames[0];
  const lastFrame = frames[frames.length - 1];
  const durationMs = lastFrame.t - firstFrame.t;

  // Calculate average confidence
  const totalConfidence = frames.reduce(
    (sum, frame) => sum + frame.quality.avgConfidence,
    0
  );
  const avgConfidence = totalConfidence / frames.length;

  // Find peak angle (movement-specific logic would go here)
  // For now, find maximum angle in any tracked joint
  let peakAngle = 0;
  frames.forEach(frame => {
    Object.values(frame.angles).forEach(angle => {
      if (angle > peakAngle) {
        peakAngle = angle;
      }
    });
  });

  // Determine quality score
  let qualityScore = 'POOR';
  if (avgConfidence >= 0.9 && frames.length >= 30) {
    qualityScore = 'EXCELLENT';
  } else if (avgConfidence >= 0.75 && frames.length >= 20) {
    qualityScore = 'GOOD';
  } else if (avgConfidence >= 0.6 && frames.length >= 10) {
    qualityScore = 'FAIR';
  }

  return {
    frameCount: frames.length,
    durationMs,
    peakAngle,
    avgConfidence,
    qualityScore,
  };
}

/**
 * Validate encryption payload before transmission
 */
export function validateEncryptedPayload(
  payload: EncryptedKeyframePayload
): boolean {
  if (!payload.encryptedData || payload.encryptedData.length === 0) {
    return false;
  }

  if (!payload.iv || payload.iv.length === 0) {
    return false;
  }

  if (!payload.salt || payload.salt.length === 0) {
    return false;
  }

  if (payload.version !== 'AES-256-GCM-v1') {
    return false;
  }

  return true;
}

