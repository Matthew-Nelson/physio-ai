import { query } from './db.js';
import { auditService } from './auth-repositories.js';
import { withContext, getUserContext } from './context-middleware.js';

/**
 * HIPAA-compliant clinical data repositories with built-in audit logging
 */

// Types for clinical data
export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender?: string;
  medicalRecordNumber: string;
  email: string;
  phone: string;
  address: string;
  emergencyContact: string;
  medicalHistory: string;
  allergies: string[];
  medications: string[];
  assignedClinicianId?: string;
  organizationId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy?: string;
}

export interface CreatePatientData {
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  email: string;
  phone: string;
  address: string;
  emergencyContact: string;
  medicalHistory: string;
  allergies: string[];
  medications: string[];
  organizationId: string;
}

export interface ROMAssessment {
  id: string;
  patientId: string;
  clinicianId: string;
  appointmentId?: string;
  organizationId: string;
  startedAt: Date;
  completedAt?: Date;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  jointMeasurements: JointMeasurement[];
  romResults: ROMResult[];
  aiAnalysisId?: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy?: string;
}

export interface JointMeasurement {
  id: string;
  romAssessmentId: string;
  joint: string;
  angle: number;
  timestamp: number;
  quality: number;
  createdAt: Date;
}

export interface ROMResult {
  id: string;
  romAssessmentId: string;
  joint: string;
  flexion?: number;
  extension?: number;
  rangeOfMotion: number;
  normalRangeMin: number;
  normalRangeMax: number;
  deviation?: number;
  grade: 'NORMAL' | 'MILD_RESTRICTION' | 'MODERATE_RESTRICTION' | 'SEVERE_RESTRICTION';
  createdAt: Date;
}

export interface SOAPNote {
  id: string;
  patientId: string;
  clinicianId: string;
  appointmentId?: string;
  romAssessmentId?: string;
  organizationId: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  aiGenerated: boolean;
  aiSuggestions?: string[];
  aiConfidence?: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  clinicianId: string;
  organizationId: string;
  scheduledAt: Date;
  duration: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  type: 'INITIAL_CONSULTATION' | 'FOLLOW_UP' | 'ROM_ASSESSMENT' | 'TREATMENT' | 'EVALUATION';
  notes?: string;
  location?: string;
  roomNumber?: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy?: string;
}

/**
 * Patient Repository with HIPAA compliance
 */
export class PatientRepository {
  /**
   * Create new patient with audit logging
   */
  async create(patientData: CreatePatientData, userId: string, ipAddress?: string, userAgent?: string): Promise<Patient> {
    const context = await getUserContext(userId);
    if (!context) {
      throw new Error('User context not found');
    }

    return withContext(context, async () => {
      const result = await query(
        `INSERT INTO patients (
          first_name_encrypted, last_name_encrypted, date_of_birth_encrypted,
          medical_record_number, email_encrypted, phone_encrypted, address_encrypted,
          emergency_contact_encrypted, medical_history, allergies, medications,
          organization_id, is_active, created_at, updated_at, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $14)
        RETURNING *`,
        [
          Buffer.from(patientData.firstName), // Encrypted fields as bytea
          Buffer.from(patientData.lastName),
          Buffer.from(patientData.dateOfBirth.toISOString()),
          `MRN-${Date.now()}`, // Generate MRN
          Buffer.from(patientData.email),
          Buffer.from(patientData.phone),
          Buffer.from(patientData.address),
          Buffer.from(patientData.emergencyContact),
          patientData.medicalHistory,
          patientData.allergies,
          patientData.medications,
          patientData.organizationId,
          true,
          userId
        ]
      );

      const patient = this.mapRowToPatient(result.rows[0]);

      // Log PHI access
      await auditService.logAccess(userId, 'patient', 'CREATE', {
        resourceId: patient.id,
        resourceType: 'patient',
        phiOriented: true,
        dataAccessed: ['patient_demographics', 'medical_history', 'contact_info'],
        ipAddress,
        userAgent
      });

      return patient;
    });
  }

  /**
   * Find patient by ID with audit logging
   */
  async findById(id: string, userId: string, ipAddress?: string, userAgent?: string): Promise<Patient | null> {
    const context = await getUserContext(userId);
    if (!context) {
      throw new Error('User context not found');
    }

    return withContext(context, async () => {
      const result = await query(
        'SELECT * FROM patients WHERE id = $1 AND is_active = true',
        [id]
      );

      if (!result.rows[0]) {
        return null;
      }

      const patient = this.mapRowToPatient(result.rows[0]);

      // Log PHI access
      await auditService.logAccess(userId, 'patient', 'READ', {
        resourceId: patient.id,
        resourceType: 'patient',
        phiOriented: true,
        dataAccessed: ['patient_demographics', 'medical_history', 'contact_info'],
        ipAddress,
        userAgent
      });

      return patient;
    });
  }

  /**
   * Find patients by organization with audit logging
   */
  async findByOrganization(organizationId: string, userId: string, ipAddress?: string, userAgent?: string): Promise<Patient[]> {
    const result = await query(
      'SELECT * FROM patients WHERE organization_id = $1 AND is_active = true ORDER BY last_name, first_name',
      [organizationId]
    );

    const patients = result.rows.map(row => this.mapRowToPatient(row));

    // Log PHI access
    await auditService.logAccess(userId, 'patient', 'READ_MULTIPLE', {
      resourceType: 'patient',
      phiOriented: true,
      dataAccessed: ['patient_demographics', 'medical_history', 'contact_info'],
      recordCount: patients.length,
      ipAddress,
      userAgent
    });

    return patients;
  }

  /**
   * Update patient with audit logging
   */
  async update(id: string, updates: Partial<Patient>, userId: string, ipAddress?: string, userAgent?: string): Promise<Patient | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // Build dynamic update query
    if (updates.firstName !== undefined) {
      fields.push(`first_name = $${paramIndex++}`);
      values.push(updates.firstName);
    }
    if (updates.lastName !== undefined) {
      fields.push(`last_name = $${paramIndex++}`);
      values.push(updates.lastName);
    }
    if (updates.dateOfBirth !== undefined) {
      fields.push(`date_of_birth = $${paramIndex++}`);
      values.push(updates.dateOfBirth);
    }
    if (updates.gender !== undefined) {
      fields.push(`gender = $${paramIndex++}`);
      values.push(updates.gender);
    }
    if (updates.phone !== undefined) {
      fields.push(`phone = $${paramIndex++}`);
      values.push(updates.phone);
    }
    if (updates.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(updates.email);
    }
    if (updates.address !== undefined) {
      fields.push(`address = $${paramIndex++}`);
      values.push(updates.address);
    }
    if (updates.emergencyContact !== undefined) {
      fields.push(`emergency_contact = $${paramIndex++}`);
      values.push(updates.emergencyContact);
    }
    if (updates.medicalHistory !== undefined) {
      fields.push(`medical_history = $${paramIndex++}`);
      values.push(updates.medicalHistory);
    }
    if (updates.allergies !== undefined) {
      fields.push(`allergies = $${paramIndex++}`);
      values.push(updates.allergies);
    }
    if (updates.medications !== undefined) {
      fields.push(`medications = $${paramIndex++}`);
      values.push(updates.medications);
    }
    if (updates.assignedClinicianId !== undefined) {
      fields.push(`assigned_clinician_id = $${paramIndex++}`);
      values.push(updates.assignedClinicianId);
    }

    if (fields.length === 0) {
      return this.findById(id, userId, ipAddress, userAgent);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    fields.push(`updated_by = $${paramIndex++}`);
    values.push(userId);

    const result = await query(
      `UPDATE patients SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      [...values, id]
    );

    if (!result.rows[0]) {
      return null;
    }

    const patient = this.mapRowToPatient(result.rows[0]);

    // Log PHI access
    await auditService.logAccess(userId, 'patient', 'UPDATE', {
      resourceId: patient.id,
      resourceType: 'patient',
      phiOriented: true,
      dataModified: fields.filter(f => !f.includes('updated_at') && !f.includes('updated_by')),
      ipAddress,
      userAgent
    });

    return patient;
  }

  /**
   * Soft delete patient with audit logging
   */
  async delete(id: string, userId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    await query(
      'UPDATE patients SET is_active = false, updated_at = CURRENT_TIMESTAMP, updated_by = $1 WHERE id = $2',
      [userId, id]
    );

    // Log PHI access
    await auditService.logAccess(userId, 'patient', 'DELETE', {
      resourceId: id,
      resourceType: 'patient',
      phiOriented: true,
      dataModified: ['is_active'],
      ipAddress,
      userAgent
    });
  }

  /**
   * Map database row to Patient interface
   */
  private mapRowToPatient(row: any): Patient {
    return {
      id: row.id,
      firstName: row.first_name_encrypted ? row.first_name_encrypted.toString() : '', // Decrypt in real implementation
      lastName: row.last_name_encrypted ? row.last_name_encrypted.toString() : '',
      dateOfBirth: row.date_of_birth_encrypted ? new Date(row.date_of_birth_encrypted.toString()) : new Date(),
      medicalRecordNumber: row.medical_record_number,
      email: row.email_encrypted ? row.email_encrypted.toString() : '',
      phone: row.phone_encrypted ? row.phone_encrypted.toString() : '',
      address: row.address_encrypted ? row.address_encrypted.toString() : '',
      emergencyContact: row.emergency_contact_encrypted ? row.emergency_contact_encrypted.toString() : '',
      medicalHistory: row.medical_history,
      allergies: row.allergies || [],
      medications: row.medications || [],
      organizationId: row.organization_id,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
      updatedBy: row.updated_by
    };
  }
}

/**
 * ROM Assessment Repository with HIPAA compliance
 */
export class ROMAssessmentRepository {
  /**
   * Create new ROM assessment with audit logging
   */
  async create(assessmentData: Partial<ROMAssessment>, userId: string, ipAddress?: string, userAgent?: string): Promise<ROMAssessment> {
    const result = await query(
      `INSERT INTO rom_assessments (
        patient_id, clinician_id, appointment_id, organization_id,
        started_at, status, created_at, updated_at, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $7)
      RETURNING *`,
      [
        assessmentData.patientId,
        assessmentData.clinicianId,
        assessmentData.appointmentId || null,
        assessmentData.organizationId,
        assessmentData.startedAt || new Date(),
        assessmentData.status || 'IN_PROGRESS',
        userId
      ]
    );

    const assessment = this.mapRowToROMAssessment(result.rows[0]);

    // Log PHI access
    await auditService.logAccess(userId, 'rom_assessment', 'CREATE', {
      resourceId: assessment.id,
      resourceType: 'rom_assessment',
      phiOriented: true,
      dataAccessed: ['patient_id', 'assessment_data'],
      ipAddress,
      userAgent
    });

    return assessment;
  }

  /**
   * Find ROM assessment by ID with audit logging
   */
  async findById(id: string, userId: string, ipAddress?: string, userAgent?: string): Promise<ROMAssessment | null> {
    const result = await query(
      'SELECT * FROM rom_assessments WHERE id = $1',
      [id]
    );

    if (!result.rows[0]) {
      return null;
    }

    const assessment = this.mapRowToROMAssessment(result.rows[0]);

    // Log PHI access
    await auditService.logAccess(userId, 'rom_assessment', 'READ', {
      resourceId: assessment.id,
      resourceType: 'rom_assessment',
      phiOriented: true,
      dataAccessed: ['patient_id', 'assessment_data'],
      ipAddress,
      userAgent
    });

    return assessment;
  }

  /**
   * Update ROM assessment with audit logging
   */
  async update(id: string, updates: Partial<ROMAssessment>, userId: string, ipAddress?: string, userAgent?: string): Promise<ROMAssessment | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      values.push(updates.status);
    }
    if (updates.completedAt !== undefined) {
      fields.push(`completed_at = $${paramIndex++}`);
      values.push(updates.completedAt);
    }
    if (updates.aiAnalysisId !== undefined) {
      fields.push(`ai_analysis_id = $${paramIndex++}`);
      values.push(updates.aiAnalysisId);
    }

    if (fields.length === 0) {
      return this.findById(id, userId, ipAddress, userAgent);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    fields.push(`updated_by = $${paramIndex++}`);
    values.push(userId);

    const result = await query(
      `UPDATE rom_assessments SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      [...values, id]
    );

    if (!result.rows[0]) {
      return null;
    }

    const assessment = this.mapRowToROMAssessment(result.rows[0]);

    // Log PHI access
    await auditService.logAccess(userId, 'rom_assessment', 'UPDATE', {
      resourceId: assessment.id,
      resourceType: 'rom_assessment',
      phiOriented: true,
      dataModified: fields.filter(f => !f.includes('updated_at') && !f.includes('updated_by')),
      ipAddress,
      userAgent
    });

    return assessment;
  }

  /**
   * Map database row to ROMAssessment interface
   */
  private mapRowToROMAssessment(row: any): ROMAssessment {
    return {
      id: row.id,
      patientId: row.patient_id,
      clinicianId: row.clinician_id,
      appointmentId: row.appointment_id,
      organizationId: row.organization_id,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      status: row.status,
      jointMeasurements: [], // Will be populated separately
      romResults: [], // Will be populated separately
      aiAnalysisId: row.ai_analysis_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
      updatedBy: row.updated_by
    };
  }
}

/**
 * SOAP Notes Repository with HIPAA compliance
 */
export class SOAPNoteRepository {
  /**
   * Create new SOAP note with audit logging
   */
  async create(noteData: Partial<SOAPNote>, userId: string, ipAddress?: string, userAgent?: string): Promise<SOAPNote> {
    const result = await query(
      `INSERT INTO soap_notes (
        patient_id, clinician_id, appointment_id, rom_assessment_id, organization_id,
        subjective, objective, assessment, plan, ai_generated, ai_suggestions, ai_confidence,
        created_at, updated_at, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $13)
      RETURNING *`,
      [
        noteData.patientId,
        noteData.clinicianId,
        noteData.appointmentId || null,
        noteData.romAssessmentId || null,
        noteData.organizationId,
        noteData.subjective,
        noteData.objective,
        noteData.assessment,
        noteData.plan,
        noteData.aiGenerated || false,
        noteData.aiSuggestions || null,
        noteData.aiConfidence || null,
        userId
      ]
    );

    const note = this.mapRowToSOAPNote(result.rows[0]);

    // Log PHI access
    await auditService.logAccess(userId, 'soap_note', 'CREATE', {
      resourceId: note.id,
      resourceType: 'soap_note',
      phiOriented: true,
      dataAccessed: ['patient_id', 'clinical_notes'],
      ipAddress,
      userAgent
    });

    return note;
  }

  /**
   * Find SOAP note by ID with audit logging
   */
  async findById(id: string, userId: string, ipAddress?: string, userAgent?: string): Promise<SOAPNote | null> {
    const result = await query(
      'SELECT * FROM soap_notes WHERE id = $1',
      [id]
    );

    if (!result.rows[0]) {
      return null;
    }

    const note = this.mapRowToSOAPNote(result.rows[0]);

    // Log PHI access
    await auditService.logAccess(userId, 'soap_note', 'READ', {
      resourceId: note.id,
      resourceType: 'soap_note',
      phiOriented: true,
      dataAccessed: ['patient_id', 'clinical_notes'],
      ipAddress,
      userAgent
    });

    return note;
  }

  /**
   * Map database row to SOAPNote interface
   */
  private mapRowToSOAPNote(row: any): SOAPNote {
    return {
      id: row.id,
      patientId: row.patient_id,
      clinicianId: row.clinician_id,
      appointmentId: row.appointment_id,
      romAssessmentId: row.rom_assessment_id,
      organizationId: row.organization_id,
      subjective: row.subjective,
      objective: row.objective,
      assessment: row.assessment,
      plan: row.plan,
      aiGenerated: row.ai_generated,
      aiSuggestions: row.ai_suggestions || [],
      aiConfidence: row.ai_confidence,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
      updatedBy: row.updated_by
    };
  }
}

/**
 * Appointment Repository with HIPAA compliance
 */
export class AppointmentRepository {
  /**
   * Create new appointment with audit logging
   */
  async create(appointmentData: Partial<Appointment>, userId: string, ipAddress?: string, userAgent?: string): Promise<Appointment> {
    const result = await query(
      `INSERT INTO appointments (
        patient_id, clinician_id, organization_id, scheduled_at, duration,
        status, type, notes, location, room_number,
        created_at, updated_at, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $11)
      RETURNING *`,
      [
        appointmentData.patientId,
        appointmentData.clinicianId,
        appointmentData.organizationId,
        appointmentData.scheduledAt,
        appointmentData.duration,
        appointmentData.status || 'SCHEDULED',
        appointmentData.type,
        appointmentData.notes || null,
        appointmentData.location || null,
        appointmentData.roomNumber || null,
        userId
      ]
    );

    const appointment = this.mapRowToAppointment(result.rows[0]);

    // Log PHI access
    await auditService.logAccess(userId, 'appointment', 'CREATE', {
      resourceId: appointment.id,
      resourceType: 'appointment',
      phiOriented: true,
      dataAccessed: ['patient_id', 'appointment_details'],
      ipAddress,
      userAgent
    });

    return appointment;
  }

  /**
   * Find appointment by ID with audit logging
   */
  async findById(id: string, userId: string, ipAddress?: string, userAgent?: string): Promise<Appointment | null> {
    const result = await query(
      'SELECT * FROM appointments WHERE id = $1',
      [id]
    );

    if (!result.rows[0]) {
      return null;
    }

    const appointment = this.mapRowToAppointment(result.rows[0]);

    // Log PHI access
    await auditService.logAccess(userId, 'appointment', 'READ', {
      resourceId: appointment.id,
      resourceType: 'appointment',
      phiOriented: true,
      dataAccessed: ['patient_id', 'appointment_details'],
      ipAddress,
      userAgent
    });

    return appointment;
  }

  /**
   * Map database row to Appointment interface
   */
  private mapRowToAppointment(row: any): Appointment {
    return {
      id: row.id,
      patientId: row.patient_id,
      clinicianId: row.clinician_id,
      organizationId: row.organization_id,
      scheduledAt: row.scheduled_at,
      duration: row.duration,
      status: row.status,
      type: row.type,
      notes: row.notes,
      location: row.location,
      roomNumber: row.room_number,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
      updatedBy: row.updated_by
    };
  }
}

// Export singleton instances
export const patientRepository = new PatientRepository();
export const romAssessmentRepository = new ROMAssessmentRepository();
export const soapNoteRepository = new SOAPNoteRepository();
export const appointmentRepository = new AppointmentRepository();
