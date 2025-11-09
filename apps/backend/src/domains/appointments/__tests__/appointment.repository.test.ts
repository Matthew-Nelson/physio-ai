/**
 * Appointment Repository Tests
 */

import { AppointmentRepository } from '../appointment.repository';
import { AppointmentStatus } from '../appointment.types';
import { query } from '../../../database/db';

describe('AppointmentRepository', () => {
  let repository: AppointmentRepository;

  beforeAll(() => {
    repository = new AppointmentRepository();
  });

  /**
   * Helper to create complete test data for appointments
   */
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_agreed)
       VALUES ('Test Clinic ' || gen_random_uuid(), 'SMALL_CLINIC', true)
       RETURNING id`
    );
    const orgId = orgResult.rows[0].id;

    // Create clinician user
    const userResult = await query(
      `INSERT INTO users (email, password_hash, name, role, organization_id)
       VALUES ('clinician-' || gen_random_uuid() || '@test.com', 'hash', 'Test Clinician', 'CLINICIAN', $1)
       RETURNING id`,
      [orgId]
    );
    const clinicianId = userResult.rows[0].id;

    // Create patient
    const patientResult = await query(
      `INSERT INTO patients (first_name, last_name, date_of_birth, organization_id, assigned_clinician_id, created_by)
       VALUES ('John', 'Doe', '1990-01-01', $1, $2, $2)
       RETURNING id`,
      [orgId, clinicianId]
    );
    const patientId = patientResult.rows[0].id;

    // Create case
    const caseResult = await query(
      `INSERT INTO cases (patient_id, organization_id, diagnosis, status, start_date, created_by)
       VALUES ($1, $2, 'Test diagnosis', 'ACTIVE', CURRENT_DATE, $3)
       RETURNING id`,
      [patientId, orgId, clinicianId]
    );
    const caseId = caseResult.rows[0].id;

    return { orgId, clinicianId, patientId, caseId };
  }

  describe('create', () => {
    it('should create appointment with all required fields', async () => {
      const { orgId, clinicianId, patientId, caseId } = await createTestData();
      const scheduledStart = new Date('2025-12-01T10:00:00Z').toISOString();
      const scheduledEnd = new Date('2025-12-01T11:00:00Z').toISOString();

      const appointment = await repository.create(
        {
          patientId,
          caseId,
          scheduledStart,
          scheduledEnd,
          appointmentType: 'initial_eval',
          notes: 'First appointment',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      expect(appointment.id).toBeDefined();
      expect(appointment.patientId).toBe(patientId);
      expect(appointment.clinicianId).toBe(clinicianId);
      expect(appointment.organizationId).toBe(orgId);
      expect(appointment.caseId).toBe(caseId);
      expect(appointment.appointmentType).toBe('initial_eval');
      expect(appointment.status).toBe(AppointmentStatus.SCHEDULED);
      expect(appointment.notes).toBe('First appointment');
      expect(appointment.scheduledStart).toBeDefined();
      expect(appointment.scheduledEnd).toBeDefined();
      expect(appointment.createdAt).toBeDefined();
    });

    it('should create appointment without optional case', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      const scheduledStart = new Date('2025-12-02T14:00:00Z').toISOString();
      const scheduledEnd = new Date('2025-12-02T15:00:00Z').toISOString();

      const appointment = await repository.create(
        {
          patientId,
          scheduledStart,
          scheduledEnd,
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      expect(appointment.id).toBeDefined();
      expect(appointment.caseId).toBeUndefined();
      expect(appointment.appointmentType).toBe('follow_up');
    });
  });

  describe('findById', () => {
    it('should find appointment by ID', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      const created = await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-03T09:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-03T10:00:00Z').toISOString(),
          appointmentType: 'rom_assessment',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.patientId).toBe(patientId);
    });

    it('should return null for non-existent appointment', async () => {
      const { orgId } = await createTestData();
      const found = await repository.findById(
        'ffffffff-ffff-ffff-ffff-ffffffffffff',
        orgId
      );

      expect(found).toBeNull();
    });

    it('should return null for wrong organization', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      const created = await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-04T09:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-04T10:00:00Z').toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const found = await repository.findById(
        created.id,
        'ffffffff-ffff-ffff-ffff-ffffffffffff'
      );

      expect(found).toBeNull();
    });
  });

  describe('findByFilters', () => {
    it('should find appointments by patient', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-10T10:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-10T11:00:00Z').toISOString(),
          appointmentType: 'initial_eval',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const appointments = await repository.findByFilters(orgId, {
        patientId,
      });

      expect(appointments.length).toBeGreaterThan(0);
      appointments.forEach((appt) => {
        expect(appt.patientId).toBe(patientId);
      });
    });

    it('should find appointments by clinician', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-11T10:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-11T11:00:00Z').toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const appointments = await repository.findByFilters(orgId, {
        clinicianId,
      });

      expect(appointments.length).toBeGreaterThan(0);
      appointments.forEach((appt) => {
        expect(appt.clinicianId).toBe(clinicianId);
      });
    });

    it('should find appointments by status', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-12T10:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-12T11:00:00Z').toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const appointments = await repository.findByFilters(orgId, {
        status: AppointmentStatus.SCHEDULED,
      });

      expect(appointments.length).toBeGreaterThan(0);
      appointments.forEach((appt) => {
        expect(appt.status).toBe(AppointmentStatus.SCHEDULED);
      });
    });
  });

  describe('findUpcoming', () => {
    it('should find upcoming scheduled appointments', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      // Create future appointment
      await repository.create(
        {
          patientId,
          scheduledStart: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
          scheduledEnd: new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000
          ).toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const upcoming = await repository.findUpcoming(clinicianId, orgId);

      expect(upcoming.length).toBeGreaterThan(0);
      upcoming.forEach((appt) => {
        expect([AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED]).toContain(
          appt.status
        );
      });
    });

    it('should find upcoming appointments without clinician filter', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      await repository.create(
        {
          patientId,
          scheduledStart: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
          scheduledEnd: new Date(
            Date.now() + 8 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000
          ).toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const upcoming = await repository.findUpcoming(undefined, orgId);

      expect(upcoming.length).toBeGreaterThan(0);
    });
  });

  describe('update', () => {
    it('should update appointment status', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      const created = await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-15T10:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-15T11:00:00Z').toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const updated = await repository.update(
        created.id,
        { status: AppointmentStatus.CONFIRMED },
        orgId,
        clinicianId
      );

      expect(updated.status).toBe(AppointmentStatus.CONFIRMED);
    });

    it('should update appointment times', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      const created = await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-16T10:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-16T11:00:00Z').toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const newStart = new Date('2025-12-16T11:00:00Z').toISOString();
      const newEnd = new Date('2025-12-16T12:00:00Z').toISOString();

      const updated = await repository.update(
        created.id,
        { scheduledStart: newStart, scheduledEnd: newEnd },
        orgId,
        clinicianId
      );

      // Verify times were updated (different from original)
      expect(updated.scheduledStart).not.toBe(created.scheduledStart);
      expect(updated.scheduledEnd).not.toBe(created.scheduledEnd);
      expect(updated.id).toBe(created.id);
    });
  });

  describe('cancel', () => {
    it('should cancel appointment with reason', async () => {
      const { orgId, clinicianId, patientId } = await createTestData();
      const created = await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-20T10:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-20T11:00:00Z').toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const cancelled = await repository.cancel(
        created.id,
        'Patient requested cancellation',
        orgId,
        clinicianId
      );

      expect(cancelled.status).toBe(AppointmentStatus.CANCELLED);
      expect(cancelled.cancellationReason).toBe('Patient requested cancellation');
    });
  });

  describe('findByCase', () => {
    it('should find appointments linked to a case', async () => {
      const { orgId, clinicianId, patientId, caseId } = await createTestData();
      await repository.create(
        {
          patientId,
          caseId,
          scheduledStart: new Date('2025-12-25T10:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-25T11:00:00Z').toISOString(),
          appointmentType: 'follow_up',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      const appointments = await repository.findByCase(caseId, orgId);

      expect(appointments.length).toBeGreaterThan(0);
      appointments.forEach((appt) => {
        expect(appt.caseId).toBe(caseId);
      });
    });
  });

  describe.skip('linkROMSession', () => {
    it('should link ROM session to appointment', async () => {
      const { orgId, clinicianId, patientId, caseId } = await createTestData();

      // Create ROM session
      const romResult = await query(
        `INSERT INTO rom_sessions (patient_id, clinician_id, organization_id, joint_type, created_by)
         VALUES ($1, $2, $3, 'shoulder', $2)
         RETURNING id`,
        [patientId, clinicianId, orgId]
      );
      const romSessionId = romResult.rows[0].id;

      // Create appointment
      const created = await repository.create(
        {
          patientId,
          scheduledStart: new Date('2025-12-26T10:00:00Z').toISOString(),
          scheduledEnd: new Date('2025-12-26T11:00:00Z').toISOString(),
          appointmentType: 'rom_assessment',
        },
        orgId,
        clinicianId,
        clinicianId
      );

      // Link ROM session
      const linked = await repository.linkROMSession(created.id, romSessionId, orgId);

      expect(linked.romSessionId).toBe(romSessionId);
    });
  });
});
