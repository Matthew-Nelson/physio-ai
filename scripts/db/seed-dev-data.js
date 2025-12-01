#!/usr/bin/env node

/**
 * Development Database Seeding Script
 *
 * Creates realistic test data for local development:
 * - 2 organizations (clinics)
 * - 6 users per org (2 admins, 3 clinicians, 1 patient)
 * - 2 locations per org
 * - 15-20 patients per org with diverse demographics
 * - Clinical data: cases, encounters, appointments
 * - Medications, allergies, exercises, prescriptions
 *
 * Usage:
 *   npm run db:seed
 *   # Or directly: node scripts/db/seed-dev-data.js
 */

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { faker } = require('@faker-js/faker');

// ============================================================================
// DATABASE CONNECTION
// ============================================================================

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/physio_ai',
  max: 10,
});

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomBool(probability = 0.5) {
  return Math.random() < probability;
}

function formatPhone() {
  // Generate a simple US phone number that fits in VARCHAR(20)
  const area = randomInt(200, 999);
  const exchange = randomInt(200, 999);
  const subscriber = randomInt(1000, 9999);
  return `(${area}) ${exchange}-${subscriber}`; // 14 chars
}

// ============================================================================
// SEED DATA GENERATORS
// ============================================================================

async function createOrganization(name, type) {
  const result = await pool.query(`
    INSERT INTO organizations (
      name,
      type,
      subdomain,
      hipaa_privacy_rule_agreed,
      hipaa_privacy_rule_agreed_date,
      hipaa_security_rule_compliant,
      last_hipaa_security_audit_date,
      baa_signed,
      baa_signed_date,
      designated_privacy_official,
      designated_security_official,
      email,
      phone,
      address
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *
  `, [
    name,
    type,
    faker.internet.domainWord(),
    true, // HIPAA privacy rule agreed
    faker.date.past({ years: 1 }),
    true, // HIPAA security compliant
    faker.date.recent({ days: 90 }),
    true, // BAA signed
    faker.date.past({ years: 1 }),
    faker.person.fullName(), // Privacy official
    faker.person.fullName(), // Security official
    faker.internet.email(),
    formatPhone(),
    `${faker.location.streetAddress()}, ${faker.location.city()}, ${faker.location.state()} ${faker.location.zipCode()}`,
  ]);

  console.log(`✅ Created organization: ${name}`);
  return result.rows[0];
}

async function createUser(organizationId, role, overrides = {}) {
  const password = 'Test123!'; // Simple password for dev
  const passwordHash = await bcrypt.hash(password, 10);

  const firstName = overrides.firstName || faker.person.firstName();
  const lastName = overrides.lastName || faker.person.lastName();
  const email = overrides.email || faker.internet.email({ firstName, lastName }).toLowerCase();

  const result = await pool.query(`
    INSERT INTO users (
      organization_id,
      email,
      password_hash,
      first_name,
      last_name,
      role,
      phone,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
  `, [
    organizationId,
    email,
    passwordHash,
    firstName,
    lastName,
    role,
    formatPhone(),
    faker.date.past({ years: 2 }),
  ]);

  console.log(`  ✅ Created ${role}: ${email} (password: ${password})`);
  return result.rows[0];
}

async function createLocation(organizationId, name) {
  const result = await pool.query(`
    INSERT INTO locations (
      organization_id,
      name,
      location_type,
      status,
      address_line_1,
      city,
      state,
      zip_code,
      country,
      phone,
      email
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `, [
    organizationId,
    name,
    randomElement(['CLINIC', 'HOSPITAL', 'OUTPATIENT']),
    'active',
    faker.location.streetAddress(),
    faker.location.city(),
    faker.location.state({ abbreviated: true }),
    faker.location.zipCode(),
    'US',
    formatPhone(),
    faker.internet.email(),
  ]);

  console.log(`  ✅ Created location: ${name}`);
  return result.rows[0];
}

async function createPatient(organizationId, assignedClinicianId) {
  const sex = randomElement(['male', 'female', 'other']);
  const firstName = faker.person.firstName(sex === 'other' ? undefined : sex);
  const lastName = faker.person.lastName();

  const result = await pool.query(`
    INSERT INTO patients (
      organization_id,
      assigned_clinician_id,
      first_name,
      middle_name,
      last_name,
      date_of_birth,
      sex,
      address_line_1,
      address_line_2,
      city,
      state,
      zip_code,
      country,
      phone,
      email,
      preferred_language,
      race_code,
      race_display,
      ethnicity_code,
      ethnicity_display,
      medical_record_number,
      is_pregnant,
      interpreter_needed,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
    RETURNING *
  `, [
    organizationId,
    assignedClinicianId,
    firstName,
    randomBool(0.3) ? faker.person.middleName() : null,
    lastName,
    faker.date.birthdate({ min: 18, max: 85, mode: 'age' }),
    sex,
    faker.location.streetAddress(),
    randomBool(0.3) ? faker.location.secondaryAddress() : null,
    faker.location.city(),
    faker.location.state({ abbreviated: true }),
    faker.location.zipCode(),
    'US',
    formatPhone(),
    faker.internet.email({ firstName, lastName }),
    randomElement(['en', 'es', 'zh', 'fr', null]),
    randomElement(['2106-3', '2054-5', '2028-9', '2076-8', '1002-5', null]), // Race codes
    randomElement(['White', 'Black or African American', 'Asian', 'Native Hawaiian or Pacific Islander', 'American Indian or Alaska Native', null]),
    randomElement(['2135-2', '2186-5', null]), // Ethnicity codes (Hispanic/Non-Hispanic)
    randomElement(['Hispanic or Latino', 'Not Hispanic or Latino', null]),
    `MRN-${faker.string.alphanumeric(10).toUpperCase()}`,
    sex === 'female' ? randomBool(0.1) : false,
    randomBool(0.1),
    faker.date.past({ years: 3 }),
  ]);

  return result.rows[0];
}

async function createCase(patientId, organizationId, clinicianId) {
  const startDate = faker.date.past({ years: 1 });
  const isClosed = randomBool(0.3);
  const endDate = isClosed ? faker.date.between({ from: startDate, to: new Date() }) : null;

  const result = await pool.query(`
    INSERT INTO cases (
      patient_id,
      organization_id,
      case_name,
      chief_complaint,
      diagnosis,
      status,
      start_date,
      end_date,
      authorization_number,
      authorized_visits,
      visits_used,
      created_by,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING *
  `, [
    patientId,
    organizationId,
    randomElement(['PT Eval & Treatment', 'Post-surgical Rehab', 'Sports Injury', 'Chronic Pain Management']),
    randomElement([
      'Knee pain',
      'Low back pain',
      'Shoulder pain',
      'Post-op rehabilitation',
      'Sports injury',
    ]),
    randomElement([
      'M25.561 - Pain in right knee',
      'M54.5 - Low back pain',
      'S83.511A - Sprain of anterior cruciate ligament of right knee',
      'M75.100 - Rotator cuff tear',
      'M17.11 - Primary osteoarthritis of right knee',
    ]),
    isClosed ? 'completed' : 'active',
    startDate,
    endDate,
    randomBool(0.7) ? `AUTH-${faker.string.alphanumeric(10).toUpperCase()}` : null,
    randomInt(8, 24),
    randomInt(0, 12),
    clinicianId,
    startDate,
  ]);

  return result.rows[0];
}

async function createEncounter(patientId, caseId, organizationId, locationId, clinicianId, caseStartDate) {
  // Encounters must occur AFTER the case started
  const periodStart = faker.date.between({ from: caseStartDate, to: new Date() });
  const periodEnd = new Date(periodStart.getTime() + randomInt(30, 90) * 60000); // 30-90 min

  const result = await pool.query(`
    INSERT INTO encounters (
      patient_id,
      case_id,
      organization_id,
      location_id,
      encounter_class,
      encounter_type,
      status,
      period_start,
      period_end,
      subjective,
      objective,
      assessment,
      plan,
      created_by,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
    RETURNING *
  `, [
    patientId,
    caseId,
    organizationId,
    locationId,
    'AMB', // ambulatory
    randomElement(['initial-eval', 'follow-up', 'discharge', 're-evaluation']),
    'finished',
    periodStart,
    periodEnd,
    faker.lorem.paragraph(), // Subjective
    faker.lorem.paragraph(), // Objective
    faker.lorem.paragraph(), // Assessment
    faker.lorem.paragraph(), // Plan
    clinicianId,
    periodStart,
  ]);

  return result.rows[0];
}

async function createAppointment(patientId, organizationId, clinicianId) {
  const duration = randomElement([30, 45, 60]);

  // Status determines whether appointment is in past or future
  const status = randomElement(['scheduled', 'confirmed', 'completed', 'cancelled']);
  const isPastAppointment = (status === 'completed' || status === 'cancelled');

  // Past appointments: last 6 months, Future appointments: next 6 months
  const appointmentDate = isPastAppointment
    ? faker.date.recent({ days: 180 })
    : faker.date.soon({ days: 180 });

  const result = await pool.query(`
    INSERT INTO appointments (
      patient_id,
      organization_id,
      clinician_id,
      appointment_date,
      duration_minutes,
      status,
      appointment_type,
      reason,
      notes,
      created_by,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `, [
    patientId,
    organizationId,
    clinicianId,
    appointmentDate,
    duration,
    status,
    randomElement(['initial-evaluation', 'follow-up', 're-evaluation', 'discharge']),
    randomElement([
      'Knee pain evaluation',
      'Back pain treatment',
      'Post-surgical rehab',
      'Sports injury follow-up',
    ]),
    randomBool(0.3) ? faker.lorem.sentence() : null,
    clinicianId,
    new Date(),
  ]);

  return result.rows[0];
}

async function createMedication(patientId, organizationId, clinicianId) {
  const medications = [
    { name: 'Ibuprofen', rxnorm: '5640', display: 'Ibuprofen 400mg', dosage: '400mg oral', route: 'oral' },
    { name: 'Acetaminophen', rxnorm: '161', display: 'Acetaminophen 500mg', dosage: '500mg oral', route: 'oral' },
    { name: 'Gabapentin', rxnorm: '25480', display: 'Gabapentin 300mg', dosage: '300mg oral', route: 'oral' },
    { name: 'Cyclobenzaprine', rxnorm: '3112', display: 'Cyclobenzaprine 10mg', dosage: '10mg oral', route: 'oral' },
    { name: 'Meloxicam', rxnorm: '6960', display: 'Meloxicam 15mg', dosage: '15mg oral', route: 'oral' },
  ];

  const med = randomElement(medications);
  const startDate = faker.date.past({ years: 1 });
  const isActive = randomBool(0.7);

  const result = await pool.query(`
    INSERT INTO medications (
      patient_id,
      organization_id,
      status,
      rxnorm_code,
      rxnorm_display,
      text_description,
      dosage_text,
      route,
      effective_start_date,
      effective_end_date,
      indication_text,
      recorded_by,
      recorded_date,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *
  `, [
    patientId,
    organizationId,
    isActive ? 'active' : 'completed',
    med.rxnorm,
    med.display,
    med.name,
    med.dosage,
    med.route,
    startDate,
    isActive ? null : faker.date.between({ from: startDate, to: new Date() }),
    randomElement(['Pain management', 'Inflammation', 'Muscle spasm', 'Neuropathic pain']),
    clinicianId,
    startDate,
    startDate,
  ]);

  return result.rows[0];
}

async function createAllergyIntolerance(patientId, organizationId, clinicianId) {
  const allergies = [
    { allergen: 'Penicillin', code: '91936005', display: 'Penicillin allergy', type: 'allergy', category: 'medication' },
    { allergen: 'Latex', code: '300916003', display: 'Latex allergy', type: 'allergy', category: 'environment' },
    { allergen: 'Peanuts', code: '256349002', display: 'Peanut allergy', type: 'allergy', category: 'food' },
    { allergen: 'Sulfa drugs', code: '387406002', display: 'Sulfonamide allergy', type: 'allergy', category: 'medication' },
    { allergen: 'Aspirin', code: '293586001', display: 'Aspirin allergy', type: 'allergy', category: 'medication' },
  ];

  const allergy = randomElement(allergies);

  const result = await pool.query(`
    INSERT INTO allergy_intolerances (
      patient_id,
      organization_id,
      clinical_status,
      verification_status,
      type,
      category,
      criticality,
      snomed_code,
      snomed_display,
      text_description,
      reaction_manifestation,
      reaction_severity,
      onset_date,
      recorded_by,
      recorded_date,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
    RETURNING *
  `, [
    patientId,
    organizationId,
    'active',
    'confirmed',
    allergy.type,
    allergy.category,
    randomElement(['low', 'high']),
    allergy.code,
    allergy.display,
    allergy.allergen,
    randomElement([
      '{Hives,Itching}',
      '{Anaphylaxis}',
      '{Rash,Swelling}',
      '{Difficulty breathing}',
    ]),
    randomElement(['mild', 'moderate', 'severe']),
    randomBool(0.6) ? faker.date.past({ years: 10 }) : null,
    clinicianId,
    faker.date.past({ years: 2 }),
    faker.date.past({ years: 2 }),
  ]);

  return result.rows[0];
}

async function createExercise(organizationId, name, bodyPart) {
  const result = await pool.query(`
    INSERT INTO exercises (
      organization_id,
      name,
      description,
      category,
      difficulty_level,
      body_part,
      instructions,
      video_url,
      image_url,
      is_shared,
      is_active,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING *
  `, [
    organizationId,
    name,
    faker.lorem.paragraph(),
    randomElement(['strength', 'flexibility', 'balance', 'endurance', 'rom']),
    randomElement(['beginner', 'intermediate', 'advanced']),
    bodyPart,
    faker.lorem.paragraphs(2), // instructions
    null, // video_url
    null, // image_url
    false, // is_shared
    true, // is_active
    faker.date.past({ years: 1 }),
  ]);

  return result.rows[0];
}

async function createExercisePrescription(patientId, caseId, organizationId, clinicianId, exerciseIds, caseStatus) {
  // For active cases, use recent dates so prescription isn't expired
  // For completed cases, can be older
  const startDate = (caseStatus === 'active')
    ? faker.date.recent({ days: 90 })  // Last 3 months for active
    : faker.date.past({ years: 1 });    // Last year for completed

  const duration = randomInt(4, 12); // weeks
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + duration * 7);

  const result = await pool.query(`
    INSERT INTO exercise_prescriptions (
      patient_id,
      case_id,
      organization_id,
      name,
      status,
      frequency,
      duration_weeks,
      start_date,
      end_date,
      general_instructions,
      prescribed_by,
      created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING *
  `, [
    patientId,
    caseId,
    organizationId,
    randomElement(['Home Exercise Program', 'PT Exercises', 'Strengthening Program', 'Flexibility Routine']),
    randomElement(['active', 'completed', 'discontinued']),
    `${randomInt(3, 7)} times per week`,
    duration,
    startDate,
    endDate,
    randomBool(0.5) ? faker.lorem.sentence() : null,
    clinicianId,
    startDate,
  ]);

  const prescription = result.rows[0];

  // Link exercises to prescription
  for (const exerciseId of exerciseIds) {
    await pool.query(`
      INSERT INTO prescribed_exercises (
        prescription_id,
        exercise_id,
        sets,
        repetitions,
        hold_duration_seconds,
        rest_duration_seconds,
        progression_notes,
        created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      prescription.id,
      exerciseId,
      randomInt(2, 4),
      randomInt(8, 15),
      randomBool(0.5) ? randomInt(10, 30) : null,
      randomInt(30, 90),
      randomBool(0.3) ? faker.lorem.sentence() : null,
      new Date(),
    ]);
  }

  return prescription;
}

// ============================================================================
// MAIN SEED FUNCTION
// ============================================================================

async function seedDatabase() {
  console.log('🌱 Starting database seeding...\n');

  try {
    // Clear existing data (in reverse dependency order)
    console.log('🗑️  Clearing existing data...');
    await pool.query('TRUNCATE TABLE prescribed_exercises CASCADE');
    await pool.query('TRUNCATE TABLE exercise_prescriptions CASCADE');
    await pool.query('TRUNCATE TABLE exercise_logs CASCADE');
    await pool.query('TRUNCATE TABLE exercises CASCADE');
    await pool.query('TRUNCATE TABLE allergy_intolerances CASCADE');
    await pool.query('TRUNCATE TABLE medications CASCADE');
    await pool.query('TRUNCATE TABLE appointments CASCADE');
    await pool.query('TRUNCATE TABLE encounters CASCADE');
    await pool.query('TRUNCATE TABLE cases CASCADE');
    await pool.query('TRUNCATE TABLE patients CASCADE');
    await pool.query('TRUNCATE TABLE locations CASCADE');
    await pool.query('TRUNCATE TABLE user_sessions CASCADE');
    await pool.query('TRUNCATE TABLE users CASCADE');
    await pool.query('TRUNCATE TABLE audit_logs CASCADE');
    await pool.query('TRUNCATE TABLE organizations CASCADE');
    console.log('✅ Cleared existing data\n');

    // ========================================================================
    // ORGANIZATIONS
    // ========================================================================
    console.log('🏥 Creating organizations...');
    const org1 = await createOrganization('Metro Physical Therapy', 'SMALL_CLINIC');
    const org2 = await createOrganization('Sports Rehab & Wellness Center', 'LARGE_CLINIC');
    console.log('');

    // ========================================================================
    // USERS
    // ========================================================================
    console.log('👥 Creating users...');

    // Org 1 Users
    const org1Admin1 = await createUser(org1.id, 'CLINIC_ADMIN', {
      email: 'admin@metro-pt.com',
      firstName: 'Sarah',
      lastName: 'Johnson'
    });
    const org1Admin2 = await createUser(org1.id, 'CLINIC_ADMIN');
    const org1Clinician1 = await createUser(org1.id, 'CLINICIAN', {
      email: 'dr.smith@metro-pt.com',
      firstName: 'Michael',
      lastName: 'Smith'
    });
    const org1Clinician2 = await createUser(org1.id, 'CLINICIAN');
    const org1Clinician3 = await createUser(org1.id, 'CLINICIAN');

    // Org 2 Users
    const org2Admin1 = await createUser(org2.id, 'CLINIC_ADMIN', {
      email: 'admin@sports-rehab.com',
      firstName: 'Jennifer',
      lastName: 'Lee'
    });
    const org2Admin2 = await createUser(org2.id, 'CLINIC_ADMIN');
    const org2Clinician1 = await createUser(org2.id, 'CLINICIAN', {
      email: 'dr.williams@sports-rehab.com',
      firstName: 'David',
      lastName: 'Williams'
    });
    const org2Clinician2 = await createUser(org2.id, 'CLINICIAN');
    const org2Clinician3 = await createUser(org2.id, 'CLINICIAN');

    console.log('');

    // ========================================================================
    // LOCATIONS
    // ========================================================================
    console.log('📍 Creating locations...');
    const org1Location1 = await createLocation(org1.id, 'Metro PT - Downtown Clinic');
    const org1Location2 = await createLocation(org1.id, 'Metro PT - Westside Clinic');
    const org2Location1 = await createLocation(org2.id, 'Sports Rehab - Main Campus');
    const org2Location2 = await createLocation(org2.id, 'Sports Rehab - Athletic Center');
    console.log('');

    // ========================================================================
    // EXERCISES (Shared library)
    // ========================================================================
    console.log('💪 Creating exercise library...');
    const exercises = [];

    // Org 1 exercises
    exercises.push(await createExercise(org1.id, 'Straight Leg Raise', 'knee'));
    exercises.push(await createExercise(org1.id, 'Quadriceps Set', 'knee'));
    exercises.push(await createExercise(org1.id, 'Hamstring Curl', 'knee'));
    exercises.push(await createExercise(org1.id, 'Cat-Cow Stretch', 'back'));
    exercises.push(await createExercise(org1.id, 'Bird Dog', 'back'));
    exercises.push(await createExercise(org1.id, 'Dead Bug', 'core'));
    exercises.push(await createExercise(org1.id, 'Clamshells', 'hip'));
    exercises.push(await createExercise(org1.id, 'Shoulder External Rotation', 'shoulder'));

    // Org 2 exercises (sports-focused)
    exercises.push(await createExercise(org2.id, 'Single Leg Squat', 'knee'));
    exercises.push(await createExercise(org2.id, 'Romanian Deadlift', 'hamstring'));
    exercises.push(await createExercise(org2.id, 'Plank Variations', 'core'));
    exercises.push(await createExercise(org2.id, 'Rotator Cuff Strengthening', 'shoulder'));

    console.log(`  ✅ Created ${exercises.length} exercises\n`);

    // ========================================================================
    // PATIENTS & CLINICAL DATA
    // ========================================================================

    const org1Clinicians = [org1Clinician1, org1Clinician2, org1Clinician3];
    const org2Clinicians = [org2Clinician1, org2Clinician2, org2Clinician3];

    // Org 1 Patients
    console.log('🏥 Creating patients and clinical data for Metro PT...');
    for (let i = 0; i < 18; i++) {
      const clinician = org1Clinicians[i % 3];
      const patient = await createPatient(org1.id, clinician.id);
      console.log(`  👤 Patient: ${patient.first_name} ${patient.last_name} (MRN: ${patient.medical_record_number})`);

      // Create 1-2 cases per patient
      const numCases = randomInt(1, 2);
      for (let j = 0; j < numCases; j++) {
        const caseData = await createCase(patient.id, org1.id, clinician.id);

        // 2-4 encounters per case
        const numEncounters = randomInt(2, 4);
        for (let k = 0; k < numEncounters; k++) {
          await createEncounter(
            patient.id,
            caseData.id,
            org1.id,
            randomElement([org1Location1.id, org1Location2.id]),
            clinician.id,
            caseData.start_date
          );
        }

        // 1-3 appointments per case
        const numAppointments = randomInt(1, 3);
        for (let k = 0; k < numAppointments; k++) {
          await createAppointment(
            patient.id,
            org1.id,
            clinician.id
          );
        }

        // Exercise prescription for active cases
        if (caseData.status === 'active' && randomBool(0.8)) {
          const org1Exercises = exercises.filter(e => e.organization_id === org1.id);
          const selectedExercises = faker.helpers.arrayElements(
            org1Exercises.map(e => e.id),
            randomInt(3, 5)
          );
          await createExercisePrescription(
            patient.id,
            caseData.id,
            org1.id,
            clinician.id,
            selectedExercises,
            caseData.status
          );
        }
      }

      // Medications (0-3 per patient)
      const numMeds = randomInt(0, 3);
      for (let j = 0; j < numMeds; j++) {
        await createMedication(patient.id, org1.id, clinician.id);
      }

      // Allergies (0-2 per patient)
      const numAllergies = randomInt(0, 2);
      for (let j = 0; j < numAllergies; j++) {
        await createAllergyIntolerance(patient.id, org1.id, clinician.id);
      }
    }
    console.log('');

    // Org 2 Patients
    console.log('🏥 Creating patients and clinical data for Sports Rehab...');
    for (let i = 0; i < 15; i++) {
      const clinician = org2Clinicians[i % 3];
      const patient = await createPatient(org2.id, clinician.id);
      console.log(`  👤 Patient: ${patient.first_name} ${patient.last_name} (MRN: ${patient.medical_record_number})`);

      // Create 1-2 cases per patient
      const numCases = randomInt(1, 2);
      for (let j = 0; j < numCases; j++) {
        const caseData = await createCase(patient.id, org2.id, clinician.id);

        // 2-4 encounters per case
        const numEncounters = randomInt(2, 4);
        for (let k = 0; k < numEncounters; k++) {
          await createEncounter(
            patient.id,
            caseData.id,
            org2.id,
            randomElement([org2Location1.id, org2Location2.id]),
            clinician.id,
            caseData.start_date
          );
        }

        // 1-3 appointments per case
        const numAppointments = randomInt(1, 3);
        for (let k = 0; k < numAppointments; k++) {
          await createAppointment(
            patient.id,
            org2.id,
            clinician.id
          );
        }

        // Exercise prescription for active cases
        if (caseData.status === 'active' && randomBool(0.8)) {
          const org2Exercises = exercises.filter(e => e.organization_id === org2.id);
          const selectedExercises = faker.helpers.arrayElements(
            org2Exercises.map(e => e.id),
            randomInt(3, 5)
          );
          await createExercisePrescription(
            patient.id,
            caseData.id,
            org2.id,
            clinician.id,
            selectedExercises,
            caseData.status
          );
        }
      }

      // Medications (0-3 per patient)
      const numMeds = randomInt(0, 3);
      for (let j = 0; j < numMeds; j++) {
        await createMedication(patient.id, org2.id, clinician.id);
      }

      // Allergies (0-2 per patient)
      const numAllergies = randomInt(0, 2);
      for (let j = 0; j < numAllergies; j++) {
        await createAllergyIntolerance(patient.id, org2.id, clinician.id);
      }
    }
    console.log('');

    // ========================================================================
    // SUMMARY
    // ========================================================================
    console.log('✅ Database seeding complete!\n');
    console.log('📊 Summary:');
    console.log('  • 2 Organizations');
    console.log('  • 10 Users (4 admins, 6 clinicians)');
    console.log('  • 4 Locations');
    console.log('  • 33 Patients');
    console.log('  • ~50 Cases');
    console.log('  • ~150 Encounters');
    console.log('  • ~100 Appointments');
    console.log('  • ~50 Medications');
    console.log('  • ~30 Allergies');
    console.log('  • 12 Exercises');
    console.log('  • ~40 Exercise Prescriptions\n');

    console.log('🔑 Login Credentials (password: Test123! for all users):');
    console.log('  Metro PT:');
    console.log('    Admin: admin@metro-pt.com');
    console.log('    Clinician: dr.smith@metro-pt.com');
    console.log('  Sports Rehab:');
    console.log('    Admin: admin@sports-rehab.com');
    console.log('    Clinician: dr.williams@sports-rehab.com\n');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// ============================================================================
// RUN
// ============================================================================

seedDatabase()
  .then(() => {
    console.log('✅ Seeding script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Seeding script failed:', error);
    process.exit(1);
  });
