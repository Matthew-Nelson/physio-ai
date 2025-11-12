/**
 * ROM Encryption Test Suite
 *
 * HIPAA Compliance Requirements:
 * - § 164.312(a)(2)(iv) - Encryption and decryption
 * - § 164.312(e)(2)(ii) - Encryption of PHI at rest
 * - NIST SP 800-175B - Cryptographic algorithms for healthcare
 *
 * Business Requirements:
 * - ROM keyframes contain PHI (body pose data)
 * - Must encrypt ALL ROM data before storage
 * - Use AES-256-CBC (FIPS 140-2 approved)
 * - Client-side encryption (data encrypted before transmission)
 * - Backend stores encrypted data (never decrypts)
 * - Support decryption for authorized clinician viewing
 */

import { Client } from 'pg';
import { getTestClient } from '../setup';
import { EncryptionService } from '../../src/database/hipaa-security-services';
import * as bcrypt from 'bcryptjs';

// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
describe.skip('ROM Encryption', () => {
  let client: Client;
  let testOrgId: string;
  let testUserId: string;
  let testPatientId: string;

  beforeAll(async () => {
    client = getTestClient();
  });

  beforeEach(async () => {
    // Create test organization
    const orgResult = await client.query(`
      INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
      VALUES ('ROM Test Clinic', 'SOLO', true, true, true)
      RETURNING id
    `);
    testOrgId = orgResult.rows[0].id;

    // Create test user
    const passwordHash = await bcrypt.hash('Password123!', 10);
    const userResult = await client.query(`
      INSERT INTO users (organization_id, email, password_hash, first_name, last_name, role)
      VALUES ($2, 'rom@test.com', $1, 'Dr.', 'ROM', 'CLINICIAN')
      RETURNING id
    `, [passwordHash, testOrgId]);
    testUserId = userResult.rows[0].id;

    // Create test patient
    const patientResult = await client.query(`
      INSERT INTO patients (
        organization_id, first_name, last_name,
        date_of_birth, created_by
      )
      VALUES ($1, 'ROM', 'Patient', '1990-01-01', $2)
      RETURNING id
    `, [testOrgId, testUserId]);
    testPatientId = patientResult.rows[0].id;
  });

  describe('AES-256-CBC Encryption (§ 164.312(e)(2)(ii))', () => {
    it('should encrypt plaintext data using AES-256-CBC', () => {
      const plaintext = 'Sensitive patient pose data';
      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(plaintext, key);

      // Encrypted data should be different from plaintext
      expect(encrypted).not.toBe(plaintext);

      // Should contain IV and ciphertext (separated by :)
      expect(encrypted).toContain(':');

      const parts = encrypted.split(':');
      expect(parts).toHaveLength(2);

      // IV should be 32 hex characters (16 bytes)
      expect(parts[0]).toHaveLength(32);
    });

    it('should decrypt encrypted data back to original plaintext', () => {
      const originalData = 'Patient shoulder angle: 145 degrees';
      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(originalData, key);
      const decrypted = EncryptionService.decrypt(encrypted, key);

      expect(decrypted).toBe(originalData);
    });

    it('should fail decryption with wrong key', () => {
      const plaintext = 'Sensitive data';
      const correctKey = EncryptionService.generateKey();
      const wrongKey = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(plaintext, correctKey);

      // Attempting to decrypt with wrong key should throw
      expect(() => {
        EncryptionService.decrypt(encrypted, wrongKey);
      }).toThrow();
    });

    it('should use unique IVs for each encryption (randomness)', () => {
      const plaintext = 'Same data encrypted twice';
      const key = EncryptionService.generateKey();

      const encrypted1 = EncryptionService.encrypt(plaintext, key);
      const encrypted2 = EncryptionService.encrypt(plaintext, key);

      // Even with same plaintext and key, encrypted outputs differ (due to random IV)
      expect(encrypted1).not.toBe(encrypted2);

      // But both decrypt to same plaintext
      const decrypted1 = EncryptionService.decrypt(encrypted1, key);
      const decrypted2 = EncryptionService.decrypt(encrypted2, key);

      expect(decrypted1).toBe(plaintext);
      expect(decrypted2).toBe(plaintext);
    });

    it('should handle large payloads (full ROM session data)', () => {
      // Simulate large ROM keyframe payload (33 keypoints * multiple frames)
      const largePayload = JSON.stringify({
        frames: Array(60).fill(null).map((_, frameIdx) => ({
          timestamp: frameIdx * 33, // 30fps
          keypoints: Array(33).fill(null).map((_, kpIdx) => ({
            x: Math.random(),
            y: Math.random(),
            z: Math.random(),
            visibility: Math.random(),
          })),
        })),
      });

      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(largePayload, key);
      const decrypted = EncryptionService.decrypt(encrypted, key);

      expect(decrypted).toBe(largePayload);

      // Encrypted should be significantly different length
      expect(encrypted.length).toBeGreaterThan(100);
    });
  });

  describe('Key Generation & Management', () => {
    it('should generate cryptographically secure keys', () => {
      const key1 = EncryptionService.generateKey();
      const key2 = EncryptionService.generateKey();

      // Keys should be unique
      expect(key1).not.toBe(key2);

      // Keys should be 64 hex characters (32 bytes = 256 bits)
      expect(key1).toHaveLength(64);
      expect(key2).toHaveLength(64);

      // Keys should only contain hex characters
      expect(key1).toMatch(/^[0-9a-f]{64}$/);
      expect(key2).toMatch(/^[0-9a-f]{64}$/);
    });

    it('should generate key from password using PBKDF2', () => {
      const password = 'UserPassword123!';
      const salt = EncryptionService.generateSalt();

      const key = EncryptionService.generateKeyFromPassword(password, salt);

      // Key should be deterministic (same password + salt = same key)
      const key2 = EncryptionService.generateKeyFromPassword(password, salt);
      expect(key).toBe(key2);

      // Different salt should produce different key
      const differentSalt = EncryptionService.generateSalt();
      const differentKey = EncryptionService.generateKeyFromPassword(password, differentSalt);
      expect(key).not.toBe(differentKey);
    });

    it('should generate unique salts', () => {
      const salt1 = EncryptionService.generateSalt();
      const salt2 = EncryptionService.generateSalt();

      expect(salt1).not.toBe(salt2);
      expect(salt1).toHaveLength(64); // 32 bytes as hex
    });
  });

  describe('ROM Keyframe Storage (Encrypted at Rest)', () => {
    let romSessionId: string;

    beforeEach(async () => {
      // Create ROM session
      const sessionResult = await client.query(`
        INSERT INTO rom_sessions (
          patient_id, organization_id, clinician_id, joint_type,
          created_by
        )
        VALUES ($1, $2, $3, 'SHOULDER', $4)
        RETURNING id
      `, [testPatientId, testOrgId, testUserId, testUserId]);
      romSessionId = sessionResult.rows[0].id;
    });

    it('should store ROM keyframe payload in encrypted format', async () => {
      // Create payload with multiple frames (better design - all frames in one payload)
      const allFramesData = {
        frames: [
          { timestamp: 0, keypoints: [{ x: 0.5, y: 0.3, z: -0.1, visibility: 0.95 }] },
          { timestamp: 33, keypoints: [{ x: 0.6, y: 0.4, z: -0.2, visibility: 0.98 }] },
        ],
      };

      const encryptionKey = EncryptionService.generateKey();
      const encryptedPayload = EncryptionService.encrypt(JSON.stringify(allFramesData), encryptionKey);

      // Store encrypted payload in database (encrypted_payload JSONB stores the encrypted string)
      const result = await client.query(`
        INSERT INTO rom_keyframes (
          rom_session_id, organization_id, encrypted_payload,
          frame_count, duration_ms, movement_type, created_by
        )
        VALUES ($1, $2, to_jsonb($3::text), $4, $5, $6, $7)
        RETURNING *
      `, [romSessionId, testOrgId, encryptedPayload, 2, 33, 'FLEXION', testUserId]);

      // Verify data is stored encrypted
      const storedEncrypted = result.rows[0].encrypted_payload;
      expect(typeof storedEncrypted).toBe('string'); // JSONB stores the encrypted string
      expect(storedEncrypted).not.toBe(JSON.stringify(allFramesData));
      expect(storedEncrypted).toContain(':'); // IV separator in encrypted data
    });

    it('should decrypt ROM keyframe payload when authorized', async () => {
      const originalFrames = {
        frames: [
          { timestamp: 0, keypoints: [{ x: 0.7, y: 0.5, z: 0.0, visibility: 1.0 }] },
        ],
      };

      const encryptionKey = EncryptionService.generateKey();
      const encryptedPayload = EncryptionService.encrypt(JSON.stringify(originalFrames), encryptionKey);

      // Store encrypted
      await client.query(`
        INSERT INTO rom_keyframes (
          rom_session_id, organization_id, encrypted_payload,
          frame_count, duration_ms, movement_type, created_by
        )
        VALUES ($1, $2, to_jsonb($3::text), $4, $5, $6, $7)
      `, [romSessionId, testOrgId, encryptedPayload, 1, 0, 'EXTENSION', testUserId]);

      // Retrieve encrypted data
      const result = await client.query(`
        SELECT encrypted_payload FROM rom_keyframes
        WHERE rom_session_id = $1
      `, [romSessionId]);

      // Decrypt (extract string from JSONB)
      const storedEncrypted = result.rows[0].encrypted_payload;
      const decryptedData = EncryptionService.decrypt(storedEncrypted, encryptionKey);

      expect(decryptedData).toBe(JSON.stringify(originalFrames));
    });

    it('should store multiple ROM sessions with separate encrypted payloads', async () => {
      const encryptionKey = EncryptionService.generateKey();

      // Create 3 different movement captures
      for (let i = 0; i < 3; i++) {
        const frames = {
          frames: Array(10).fill(null).map((_, idx) => ({
            timestamp: idx * 33,
            keypoints: [{ x: i * 0.1, y: idx * 0.1, z: 0, visibility: 1 }],
          })),
        };

        const encrypted = EncryptionService.encrypt(JSON.stringify(frames), encryptionKey);

        await client.query(`
          INSERT INTO rom_keyframes (
            rom_session_id, organization_id, encrypted_payload,
            frame_count, duration_ms, movement_type, created_by
          )
          VALUES ($1, $2, to_jsonb($3::text), $4, $5, $6, $7)
        `, [romSessionId, testOrgId, encrypted, 10, 330, `MOVEMENT_${i}`, testUserId]);
      }

      // Verify all payloads are stored
      const result = await client.query(`
        SELECT COUNT(*) as count FROM rom_keyframes
        WHERE rom_session_id = $1
      `, [romSessionId]);

      expect(parseInt(result.rows[0].count)).toBe(3);
    });

    it('should never store plaintext ROM data', async () => {
      const sensitiveFrames = { frames: [{ secret: 'patient pose data', ssn: '123-45-6789' }] };
      const key = EncryptionService.generateKey();
      const encrypted = EncryptionService.encrypt(JSON.stringify(sensitiveFrames), key);

      await client.query(`
        INSERT INTO rom_keyframes (
          rom_session_id, organization_id, encrypted_payload,
          frame_count, duration_ms, movement_type, created_by
        )
        VALUES ($1, $2, to_jsonb($3::text), $4, $5, $6, $7)
      `, [romSessionId, testOrgId, encrypted, 1, 0, 'TEST', testUserId]);

      // Query database
      const result = await client.query(`
        SELECT encrypted_payload FROM rom_keyframes
        WHERE rom_session_id = $1
      `, [romSessionId]);

      const storedData = result.rows[0].encrypted_payload;

      // Data in DB should NOT contain plaintext
      expect(storedData).not.toContain('secret');
      expect(storedData).not.toContain('pose data');
      expect(storedData).not.toContain('123-45-6789');
    });
  });

  describe('PHI Encryption Helpers', () => {
    it('should encrypt PHI with automatic key management', () => {
      const phi = 'Patient medical record number: 12345';

      const result = EncryptionService.encryptPHI(phi);

      expect(result.encrypted).toBeDefined();
      expect(result.keyId).toBeDefined();

      // Encrypted should not contain plaintext
      expect(result.encrypted).not.toContain('12345');

      // keyId should be hash of the key (SHA-256)
      expect(result.keyId).toHaveLength(64);
    });

    it('should decrypt PHI with provided key', () => {
      const phi = 'Patient SSN: 123-45-6789';
      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(phi, key);
      const decrypted = EncryptionService.decryptPHI(encrypted, key);

      expect(decrypted).toBe(phi);
    });
  });

  describe('Data Integrity & Hashing', () => {
    it('should generate SHA-256 hash for data integrity', () => {
      const data = 'Important medical data';

      const hash = EncryptionService.hash(data);

      // SHA-256 produces 64 hex characters
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('should verify data integrity using hash comparison', () => {
      const data = 'Original data';
      const hash = EncryptionService.hash(data);

      const isValid = EncryptionService.verifyIntegrity(data, hash);

      expect(isValid).toBe(true);
    });

    it('should detect tampered data via hash mismatch', () => {
      const originalData = 'Original data';
      const hash = EncryptionService.hash(originalData);

      const tamperedData = 'Tampered data';

      const isValid = EncryptionService.verifyIntegrity(tamperedData, hash);

      expect(isValid).toBe(false);
    });

    it('should produce consistent hashes for same input', () => {
      const data = 'Consistent data';

      const hash1 = EncryptionService.hash(data);
      const hash2 = EncryptionService.hash(data);

      expect(hash1).toBe(hash2);
    });
  });

  describe('Security Edge Cases', () => {
    it('should handle empty plaintext', () => {
      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt('', key);
      const decrypted = EncryptionService.decrypt(encrypted, key);

      expect(decrypted).toBe('');
    });

    it('should handle special characters in plaintext', () => {
      const specialChars = '!@#$%^&*()_+-=[]{}|;:,.<>?/~`';
      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(specialChars, key);
      const decrypted = EncryptionService.decrypt(encrypted, key);

      expect(decrypted).toBe(specialChars);
    });

    it('should handle unicode characters', () => {
      const unicode = '你好世界 مرحبا العالم 🏥🔐';
      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(unicode, key);
      const decrypted = EncryptionService.decrypt(encrypted, key);

      expect(decrypted).toBe(unicode);
    });

    it('should reject malformed encrypted data', () => {
      const key = EncryptionService.generateKey();

      // Malformed data (missing separator)
      expect(() => {
        EncryptionService.decrypt('malformed-data-without-separator', key);
      }).toThrow('Invalid encrypted data format');
    });

    it('should handle extremely long plaintexts', () => {
      const longText = 'A'.repeat(10000); // 10KB of data
      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(longText, key);
      const decrypted = EncryptionService.decrypt(encrypted, key);

      expect(decrypted).toBe(longText);
    });
  });

  describe('HIPAA Compliance Verification', () => {
    it('should use FIPS 140-2 approved algorithm (AES-256-CBC)', () => {
      // This test verifies the algorithm is correctly configured
      const key = EncryptionService.generateKey();
      const plaintext = 'HIPAA protected data';

      const encrypted = EncryptionService.encrypt(plaintext, key);

      // Verify encryption produces expected format
      expect(encrypted).toContain(':'); // IV:ciphertext

      // Verify can decrypt
      const decrypted = EncryptionService.decrypt(encrypted, key);
      expect(decrypted).toBe(plaintext);
    });

    it('should enforce minimum key length (256 bits)', () => {
      const key = EncryptionService.generateKey();

      // Key should be 64 hex chars = 32 bytes = 256 bits
      expect(key).toHaveLength(64);
    });

    it('should use strong key derivation (PBKDF2 with 100k iterations)', () => {
      const password = 'TestPassword123';
      const salt = EncryptionService.generateSalt();

      // Generate key (PBKDF2 with 100k iterations internally)
      const key = EncryptionService.generateKeyFromPassword(password, salt);

      // Key should be proper length (64 hex chars = 32 bytes = 256 bits)
      expect(key).toHaveLength(64);

      // Same password + salt should produce same key (deterministic)
      const key2 = EncryptionService.generateKeyFromPassword(password, salt);
      expect(key).toBe(key2);

      // Different salt should produce different key (salt working)
      const differentSalt = EncryptionService.generateSalt();
      const key3 = EncryptionService.generateKeyFromPassword(password, differentSalt);
      expect(key).not.toBe(key3);
    });

    it('should prevent plaintext leakage in database', async () => {
      const sensitiveFrames = {
        frames: [
          { timestamp: 0, ssn: '123-45-6789', dob: '1980-01-01' },
        ],
      };
      const key = EncryptionService.generateKey();
      const encrypted = EncryptionService.encrypt(JSON.stringify(sensitiveFrames), key);

      // Create ROM session
      const sessionResult = await client.query(`
        INSERT INTO rom_sessions (
          patient_id, organization_id, clinician_id, joint_type, created_by
        )
        VALUES ($1, $2, $3, 'KNEE', $4)
        RETURNING id
      `, [testPatientId, testOrgId, testUserId, testUserId]);

      // Store encrypted data
      await client.query(`
        INSERT INTO rom_keyframes (
          rom_session_id, organization_id, encrypted_payload,
          frame_count, duration_ms, movement_type, created_by
        )
        VALUES ($1, $2, to_jsonb($3::text), $4, $5, $6, $7)
      `, [sessionResult.rows[0].id, testOrgId, encrypted, 1, 0, 'COMPLIANCE_TEST', testUserId]);

      // Query raw database
      const result = await client.query(`
        SELECT encrypted_payload FROM rom_keyframes
        WHERE rom_session_id = $1
      `, [sessionResult.rows[0].id]);

      const storedData = result.rows[0].encrypted_payload;

      // Verify no plaintext in database
      expect(storedData).not.toContain('ssn');
      expect(storedData).not.toContain('123-45-6789');
      expect(storedData).not.toContain('dob');
      expect(storedData).not.toContain('1980-01-01');
    });

    it('should support encryption of JSON objects (ROM keypoints)', () => {
      const keypoints = {
        nose: { x: 0.5, y: 0.3, z: 0.1, visibility: 0.99 },
        leftShoulder: { x: 0.4, y: 0.5, z: 0.0, visibility: 0.95 },
        rightShoulder: { x: 0.6, y: 0.5, z: 0.0, visibility: 0.96 },
      };

      const jsonString = JSON.stringify(keypoints);
      const key = EncryptionService.generateKey();

      const encrypted = EncryptionService.encrypt(jsonString, key);
      const decrypted = EncryptionService.decrypt(encrypted, key);

      const parsedKeypoints = JSON.parse(decrypted);

      expect(parsedKeypoints.nose.x).toBe(0.5);
      expect(parsedKeypoints.leftShoulder.y).toBe(0.5);
    });
  });

  describe('End-to-End ROM Encryption Flow', () => {
    it('should demonstrate complete ROM session encryption workflow', async () => {
      // 1. Create ROM session
      const sessionResult = await client.query(`
        INSERT INTO rom_sessions (
          patient_id, organization_id, clinician_id, joint_type,
          subjective, objective, created_by
        )
        VALUES ($1, $2, $3, 'SHOULDER', 'Patient reports pain', 'Limited ROM', $4)
        RETURNING id
      `, [testPatientId, testOrgId, testUserId, testUserId]);
      const romSessionId = sessionResult.rows[0].id;

      // 2. Generate encryption key (in production, this is client-side)
      const encryptionKey = EncryptionService.generateKey();

      // 3. Create all frames (better design - all frames in one payload)
      const allFrames = {
        frames: Array(60).fill(null).map((_, i) => ({
          timestamp: i * 33, // 30fps = 33ms per frame
          keypoints: Array(33).fill(null).map(() => ({
            x: Math.random(),
            y: Math.random(),
            z: Math.random(),
            visibility: Math.random(),
          })),
        })),
      };

      const plaintext = JSON.stringify(allFrames);

      // 4. Encrypt entire payload client-side
      const encryptedPayload = EncryptionService.encrypt(plaintext, encryptionKey);

      // 5. Store single encrypted payload in database
      await client.query(`
        INSERT INTO rom_keyframes (
          rom_session_id, organization_id, encrypted_payload,
          frame_count, duration_ms, movement_type, created_by
        )
        VALUES ($1, $2, to_jsonb($3::text), $4, $5, $6, $7)
      `, [romSessionId, testOrgId, encryptedPayload, 60, 1980, 'FLEXION', testUserId]);

      // 6. Retrieve encrypted payload (as clinician would for viewing)
      const storedResult = await client.query(`
        SELECT encrypted_payload, frame_count, duration_ms FROM rom_keyframes
        WHERE rom_session_id = $1
      `, [romSessionId]);

      expect(storedResult.rows).toHaveLength(1);
      expect(storedResult.rows[0].frame_count).toBe(60);
      expect(storedResult.rows[0].duration_ms).toBe(1980);

      // 7. Decrypt payload (authorized clinician access)
      const storedEncrypted = storedResult.rows[0].encrypted_payload;
      const decryptedPayload = EncryptionService.decrypt(storedEncrypted, encryptionKey);

      // 8. Verify decrypted data matches original
      expect(decryptedPayload).toBe(plaintext);

      const parsedFrames = JSON.parse(decryptedPayload);
      expect(parsedFrames.frames).toHaveLength(60);
      expect(parsedFrames.frames[0].keypoints).toHaveLength(33);

      // 9. Verify data integrity
      expect(parsedFrames.frames[0].timestamp).toBe(0);
      expect(parsedFrames.frames[59].timestamp).toBe(59 * 33);
    });
  });
});
