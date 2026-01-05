#!/usr/bin/env node
const { Client } = require('pg');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

async function generateMockData() {
  console.log('============================================');
  console.log('🎭 Generating MVP Mock Data');
  console.log('============================================');
  console.log('');

  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL not set!');
    console.error('   Set it with: export DATABASE_URL="postgresql://user:pass@host:port/dbname"');
    process.exit(1);
  }

  // Configure SSL for production databases (required by Render, etc.)
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL?.includes('localhost') ? false : {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');
    console.log('');

    // Check if mock data already exists
    console.log('🔍 Checking for existing demo data...');
    const existingOrg = await client.query(
      `SELECT id FROM organizations WHERE email = $1`,
      ['admin@pilotpt.com']
    );

    if (existingOrg.rows.length > 0) {
      console.log('   ℹ️  Demo organization already exists');
      console.log('   ℹ️  Mock data appears to be already generated');
      console.log('');
      console.log('✅ Skipping mock data generation (data already exists)');
      console.log('');
      console.log('To regenerate mock data:');
      console.log('  1. Delete existing demo data first, OR');
      console.log('  2. Use scripts/reset-local-database.sh (LOCAL ONLY!)');
      console.log('');
      return;
    }
    console.log('   ✅ No existing demo data found - proceeding with generation');
    console.log('');

    // 1. Create Demo Organization
    console.log('1/5 Creating demo organization...');
    const orgResult = await client.query(`
      INSERT INTO organizations (name, type, email, phone, hipaa_agreed, hipaa_agreed_date)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING id, name
    `, [
      'Pilot Physical Therapy',
      'SMALL_CLINIC',
      'admin@pilotpt.com',
      '555-0100',
      true
    ]);
    const orgId = orgResult.rows[0].id;
    console.log(`   ✅ Organization: ${orgResult.rows[0].name}`);
    console.log(`      ID: ${orgId}`);
    console.log('');

    // 2. Create Demo Users
    console.log('2/5 Creating demo users...');
    const passwordHash = await bcrypt.hash('demo123', 10);

    // Clinic Admin
    const adminResult = await client.query(`
      INSERT INTO users (
        email, password_hash, name, role, organization_id,
        hipaa_training_completed, hipaa_training_date, is_active
      ) VALUES ($1, $2, $3, $4, $5, true, NOW(), true)
      RETURNING id, name, email, role
    `, [
      'admin@pilotpt.com',
      passwordHash,
      'Sarah Admin',
      'CLINIC_ADMIN',
      orgId
    ]);
    const admin = adminResult.rows[0];
    console.log(`   ✅ ${admin.role}: ${admin.name}`);
    console.log(`      Email: ${admin.email}`);
    console.log(`      Password: demo123`);

    // Clinician
    const clinicianResult = await client.query(`
      INSERT INTO users (
        email, password_hash, name, role, organization_id,
        license_number, license_state, license_expiry,
        hipaa_training_completed, hipaa_training_date, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, NOW(), true)
      RETURNING id, name, email, role
    `, [
      'drsmith@pilotpt.com',
      passwordHash,
      'Dr. John Smith, PT, DPT',
      'CLINICIAN',
      orgId,
      'PT-12345',
      'CA',
      new Date('2026-12-31')
    ]);
    const clinician = clinicianResult.rows[0];
    console.log(`   ✅ ${clinician.role}: ${clinician.name}`);
    console.log(`      Email: ${clinician.email}`);
    console.log(`      Password: demo123`);

    // Patient User (for portal access)
    const patientUserResult = await client.query(`
      INSERT INTO users (
        email, password_hash, name, role, organization_id, is_active
      ) VALUES ($1, $2, $3, $4, $5, true)
      RETURNING id, name, email, role
    `, [
      'jane.doe@example.com',
      passwordHash,
      'Jane Doe',
      'PATIENT',
      orgId
    ]);
    const patientUser = patientUserResult.rows[0];
    console.log(`   ✅ ${patientUser.role}: ${patientUser.name}`);
    console.log(`      Email: ${patientUser.email}`);
    console.log(`      Password: demo123`);
    console.log('');

    // Update organization hipaa_agreed_by
    await client.query(`
      UPDATE organizations SET hipaa_agreed_by = $1 WHERE id = $2
    `, [admin.id, orgId]);

    // 3. Create Demo Patients
    console.log('3/5 Creating demo patients...');
    const patientResult = await client.query(`
      INSERT INTO patients (
        organization_id, first_name, last_name, date_of_birth, gender,
        email, phone, medical_record_number, assigned_clinician_id,
        medical_history, is_active, created_by
      ) VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, $11),
        ($1, $12, $13, $14, $15, $16, $17, $18, $9, $19, true, $11),
        ($1, $20, $21, $22, $23, $24, $25, $26, $9, $27, true, $11)
      RETURNING id, first_name, last_name, medical_record_number
    `, [
      orgId,
      // Patient 1
      'Jane', 'Doe', new Date('1985-05-15'), 'Female',
      'jane.doe@example.com', '555-0101', 'MRN-001', clinician.id,
      JSON.stringify({
        conditions: ['Post-op ACL repair'],
        surgeryDate: '2024-09-15',
        allergies: [],
        medications: []
      }),
      clinician.id,
      // Patient 2
      'Robert', 'Johnson', new Date('1972-08-22'), 'Male',
      'robert.j@example.com', '555-0102', 'MRN-002',
      JSON.stringify({
        conditions: ['Chronic shoulder pain', 'Adhesive capsulitis'],
        allergies: ['Penicillin'],
        medications: ['Ibuprofen 400mg PRN']
      }),
      // Patient 3
      'Maria', 'Garcia', new Date('1990-03-10'), 'Female',
      'maria.garcia@example.com', '555-0103', 'MRN-003',
      JSON.stringify({
        conditions: ['Hip replacement recovery'],
        surgeryDate: '2024-08-01',
        allergies: [],
        medications: ['Aspirin 81mg daily']
      })
    ]);

    patientResult.rows.forEach((patient, idx) => {
      console.log(`   ${idx + 1}. ${patient.first_name} ${patient.last_name} (${patient.medical_record_number})`);
    });
    const patientIds = patientResult.rows.map(r => r.id);

    // Link Jane Doe's patient record to her user account (for portal access)
    await client.query(`
      UPDATE patients
      SET user_id = $1
      WHERE id = $2
    `, [patientUser.id, patientIds[0]]); // Jane Doe is first patient
    console.log(`   🔗 Linked Jane Doe to user account (portal access enabled)`);
    console.log('');

    // 4. Create Cases (Episodes of Care)
    console.log('4/9 Creating cases (episodes of care)...');
    const casesResult = await client.query(`
      INSERT INTO cases (
        patient_id, organization_id, assigned_clinician_id,
        case_number, diagnosis, icd_10_code, chief_complaint, injury_date,
        status, start_date, expected_duration_weeks,
        patient_goals, functional_goals,
        insurance_authorization, authorized_visits, visits_used,
        created_by
      ) VALUES
        -- Jane's ACL repair case (ACTIVE)
        ($1, $2, $3, 'ACL-2024-001',
         'Post-operative ACL reconstruction (right knee)', 'S83.511A',
         'Knee instability and pain following soccer injury',
         '2024-09-15',
         'ACTIVE', NOW() - INTERVAL '8 weeks', 12,
         'Return to soccer, full knee ROM, no pain with daily activities',
         'Achieve 0-135° knee ROM, quad strength 5/5, pass hop test',
         'AUTH-2024-ACL-001', 24, 8,
         $3),

        -- Robert's frozen shoulder case (ACTIVE)
        ($4, $2, $3, 'FS-2024-002',
         'Adhesive capsulitis (frozen shoulder) - left shoulder', 'M75.00',
         'Progressive shoulder stiffness and pain, difficulty with overhead activities',
         '2023-12-01',
         'ACTIVE', NOW() - INTERVAL '10 weeks', 16,
         'Full overhead reach, pain-free daily activities, return to work',
         'Achieve 160° flexion, 40° extension, functional overhead motion',
         'AUTH-2024-FS-002', 30, 10,
         $3),

        -- Maria's hip replacement case (ACTIVE, close to discharge)
        ($5, $2, $3, 'THR-2024-003',
         'Status post total hip replacement (right hip)', 'Z96.641',
         'Hip replacement for severe osteoarthritis',
         '2024-08-01',
         'ACTIVE', NOW() - INTERVAL '12 weeks', 16,
         'Independent ambulation, return to gardening, no assistive device',
         'Achieve normal gait, 100° hip flexion, stairs independence',
         'AUTH-2024-THR-003', 20, 12,
         $3)
      RETURNING id, patient_id, case_number, diagnosis
    `, [
      patientIds[0], orgId, clinician.id,  // Jane - ACL
      patientIds[1],                       // Robert - Frozen shoulder
      patientIds[2]                        // Maria - Hip replacement
    ]);

    const caseIds = casesResult.rows.map(r => r.id);
    casesResult.rows.forEach((c, idx) => {
      console.log(`   ${idx + 1}. ${c.case_number}: ${c.diagnosis}`);
    });
    console.log('');

    // 5. Create Demo ROM Sessions (linked to cases)
    console.log('5/9 Creating demo ROM sessions...');

    // Jane's ROM sessions (ACL case)
    await client.query(`
      INSERT INTO rom_sessions (
        organization_id, patient_id, clinician_id, case_id,
        session_date, joint_type,
        flexion_degrees, extension_degrees,
        keypoints, ml_analysis,
        subjective, objective, assessment, plan, created_by
      ) VALUES
        ($1, $2, $3, $4, NOW() - INTERVAL '7 days', 'knee', 120.5, 5.0,
         $5, $6,
         'Patient reports decreased pain this week. Pain 4/10 with activity, 1/10 at rest.',
         'ROM: Flexion 120°, Extension -5°. Gait improving, decreased limp. Quad strength 4/5. Swelling minimal.',
         'Progressing well post-op. Ahead of typical 6-week timeline.',
         'Continue current exercise regimen. Add mini squats. Progress to resistance band exercises. Follow-up in 3 days.',
         $3),
        ($1, $2, $3, $4, NOW() - INTERVAL '3 days', 'knee', 125.0, 3.0,
         $7, $8,
         'Minimal pain during exercises. Pain 2/10 with activity. Patient reports increased confidence.',
         'ROM: Flexion 125°, Extension -3° (improved). Quad strength 4+/5. Gait normalized. No swelling.',
         'Ahead of typical recovery timeline. Ready for advanced strengthening.',
         'Advance to resistance exercises: leg press, hamstring curls. Begin step-ups. RTS protocol initiated.',
         $3)
    `, [
      orgId, patientIds[0], clinician.id, caseIds[0],  // Jane's ACL case
      JSON.stringify({ landmarks: ['knee', 'ankle', 'hip'], confidence: 0.95 }),
      JSON.stringify({ overallScore: 85, formFeedback: ['Good knee alignment', 'Maintain straight back'] }),
      JSON.stringify({ landmarks: ['knee', 'ankle', 'hip'], confidence: 0.97 }),
      JSON.stringify({ overallScore: 92, formFeedback: ['Excellent form', 'Full ROM achieved'] })
    ]);

    // Robert's ROM session (Frozen shoulder case)
    await client.query(`
      INSERT INTO rom_sessions (
        organization_id, patient_id, clinician_id, case_id,
        session_date, joint_type,
        flexion_degrees, extension_degrees, abduction_degrees,
        keypoints, ml_analysis,
        subjective, objective, assessment, plan, created_by
      ) VALUES
        ($1, $2, $3, $4, NOW() - INTERVAL '5 days', 'shoulder', 150.0, 40.0, 140.0,
         $5, $6,
         'Shoulder stiffness in morning, improves throughout day. Pain 5/10 with overhead reaching.',
         'ROM: Flexion 150°, Extension 40°, Abduction 140°. Limited overhead reach. Capsular pattern present.',
         'Frozen shoulder phase 2 (freezing stage). Symptoms improving with mobilization.',
         'Continue Grade III-IV mobilizations. Add pendulum exercises. Heat before therapy. Follow-up in 1 week.',
         $3)
    `, [
      orgId, patientIds[1], clinician.id, caseIds[1],  // Robert's frozen shoulder case
      JSON.stringify({ landmarks: ['shoulder', 'elbow', 'wrist'], confidence: 0.93 }),
      JSON.stringify({ overallScore: 72, formFeedback: ['Limited overhead motion', 'Good scapular stability'] })
    ]);

    // Maria's ROM session (Hip replacement case)
    await client.query(`
      INSERT INTO rom_sessions (
        organization_id, patient_id, clinician_id, case_id,
        session_date, joint_type,
        flexion_degrees, extension_degrees, abduction_degrees,
        keypoints, ml_analysis,
        subjective, objective, assessment, plan, created_by
      ) VALUES
        ($1, $2, $3, $4, NOW() - INTERVAL '2 days', 'hip', 105.0, 10.0, 35.0,
         $5, $6,
         'Patient reports good progress. Able to ambulate without assistive device. Pain 3/10.',
         'ROM: Flexion 105°, Extension 10°, Abduction 35°. Gait normalized. Trendelenburg sign negative.',
         'Excellent progress post-op hip replacement. Meeting all milestones.',
         'Progress to advanced strengthening: hip bridges, clamshells. Begin stairs training. Discharge planning in 2 weeks.',
         $3)
    `, [
      orgId, patientIds[2], clinician.id, caseIds[2],  // Maria's hip replacement case
      JSON.stringify({ landmarks: ['hip', 'knee', 'ankle'], confidence: 0.96 }),
      JSON.stringify({ overallScore: 88, formFeedback: ['Symmetric hip motion', 'Good balance'] })
    ]);

    console.log(`   ✅ Created 4 ROM sessions (linked to cases)`);
    console.log('      - Jane (ACL case): 2 knee ROM sessions');
    console.log('      - Robert (Frozen shoulder case): 1 shoulder ROM session');
    console.log('      - Maria (Hip replacement case): 1 hip ROM session');
    console.log('');

    // 5. Verify Shared Exercises and Create Organization-Specific Exercises
    console.log('5/9 Verifying shared exercises and creating org-specific exercises...');

    // Get shared exercises from migration (Air Squat, Forward Lunge)
    const sharedExercisesResult = await client.query(`
      SELECT id, name, body_part, difficulty_level
      FROM exercises
      WHERE is_shared = true
      ORDER BY name
    `);

    const airSquatId = sharedExercisesResult.rows.find(e => e.name === 'Air Squat')?.id;
    const lungeId = sharedExercisesResult.rows.find(e => e.name === 'Forward Lunge')?.id;

    console.log('   📚 Shared library exercises:');
    sharedExercisesResult.rows.forEach((ex, idx) => {
      console.log(`      ${idx + 1}. ${ex.name} (${ex.body_part}) - ${ex.difficulty_level}`);
    });

    console.log('   Creating organization-specific exercises...');

    // Exercise 1: Seated Knee Flexion (org-specific for ACL recovery)
    const ex1Result = await client.query(`
      INSERT INTO exercises (
        name, description, category, joint, movement, movement_type, body_part,
        difficulty_level, equipment_needed, instructions, precautions,
        contraindications, duration_minutes, is_shared, organization_id, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING id, name, body_part
    `, [
      'Seated Knee Flexion',
      'Seated knee flexion exercise to improve range of motion post-ACL repair',
      'flexibility',
      'knee',
      'flexion',
      'single_joint',
      'knee',
      'beginner',
      ['chair'],
      ['Sit in a chair with feet flat on floor', 'Slowly slide heel back, bending knee as far as comfortable', 'Hold for 5 seconds', 'Return to starting position', 'Repeat for prescribed repetitions'],
      ['Stop if sharp pain occurs', 'Should feel gentle stretch, not pain', 'Do not force range of motion'],
      ['Acute knee injury with swelling', 'Recent knee surgery (until cleared by surgeon)', 'Severe knee pain at rest'],
      10,
      false,  // Organization-specific
      orgId,
      clinician.id
    ]);

    // Exercise 2: Shoulder Pendulum (org-specific)
    const ex2Result = await client.query(`
      INSERT INTO exercises (
        name, description, category, joint, movement, movement_type, body_part,
        difficulty_level, equipment_needed, instructions, precautions,
        contraindications, duration_minutes, is_shared, organization_id, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING id, name, body_part
    `, [
      'Shoulder Pendulum',
      'Gentle pendulum exercise for frozen shoulder and adhesive capsulitis',
      'flexibility',
      'shoulder',
      'flexion',
      'single_joint',
      'shoulder',
      'beginner',
      ['table or chair for support'],
      ['Stand and lean forward, supporting yourself with good arm on table', 'Let affected arm hang straight down', 'Gently swing arm in small circles (10 clockwise, 10 counterclockwise)', 'Then swing forward and back (20 times)', 'Finally swing side to side (20 times)', 'Use body weight to create movement, not shoulder muscles'],
      ['Do not force motion - gravity should do the work', 'Stay in pain-free range', 'Stop if sharp pain occurs'],
      ['Acute shoulder fracture', 'Recent shoulder surgery (until cleared)', 'Shoulder dislocation'],
      10,
      false,  // Organization-specific
      orgId,
      clinician.id
    ]);

    const kneeFlexionId = ex1Result.rows[0].id;
    const shoulderPendulumId = ex2Result.rows[0].id;

    console.log(`   ✅ Created 2 organization-specific exercises:`);
    console.log(`      ${sharedExercisesResult.rows.length + 1}. ${ex1Result.rows[0].name} (${ex1Result.rows[0].body_part})`);
    console.log(`      ${sharedExercisesResult.rows.length + 2}. ${ex2Result.rows[0].name} (${ex2Result.rows[0].body_part})`);
    console.log(`   📚 Total available: ${sharedExercisesResult.rows.length + 2} exercises`);
    console.log('');

    // 6. Create Exercise Prescriptions (Programs)
    console.log('6/9 Creating exercise prescriptions (programs)...');

    // Prescription 1: Jane's Post-ACL Program
    const janePrescriptionResult = await client.query(`
      INSERT INTO exercise_prescriptions (
        organization_id, patient_id, clinician_id, case_id,
        prescription_name, start_date, end_date, status, frequency_per_week, notes
      ) VALUES ($1, $2, $3, $4, $5, NOW() - INTERVAL '2 weeks', NOW() + INTERVAL '4 weeks', 'active', 5, $6)
      RETURNING id, prescription_name
    `, [
      orgId,
      patientIds[0],  // Jane Doe
      clinician.id,
      caseIds[0],  // ACL case
      'Post-ACL Reconstruction - Phase 2',
      'Focus on ROM and gentle strengthening. Should see steady improvement in flexion. Ice after exercises if any swelling.'
    ]);

    // Prescription 2: Robert's Frozen Shoulder Program
    const robertPrescriptionResult = await client.query(`
      INSERT INTO exercise_prescriptions (
        organization_id, patient_id, clinician_id, case_id,
        prescription_name, start_date, end_date, status, frequency_per_week, notes
      ) VALUES ($1, $2, $3, $4, $5, NOW() - INTERVAL '3 weeks', NOW() + INTERVAL '8 weeks', 'active', 7, $6)
      RETURNING id, prescription_name
    `, [
      orgId,
      patientIds[1],  // Robert Johnson
      clinician.id,
      caseIds[1],  // Frozen shoulder case
      'Adhesive Capsulitis - Mobility Program',
      'High frequency program (daily preferred). Warmth before exercises helps. Patient will be sore - reassure this is normal.'
    ]);

    // Prescription 3: Maria's Hip Replacement Program
    const mariaPrescriptionResult = await client.query(`
      INSERT INTO exercise_prescriptions (
        organization_id, patient_id, clinician_id, case_id,
        prescription_name, start_date, end_date, status, frequency_per_week, notes
      ) VALUES ($1, $2, $3, $4, $5, NOW() - INTERVAL '1 week', NOW() + INTERVAL '11 weeks', 'active', 6, $6)
      RETURNING id, prescription_name
    `, [
      orgId,
      patientIds[2],  // Maria Garcia
      clinician.id,
      caseIds[2],  // Hip replacement case
      'Post-THR Strengthening - Week 12+',
      'Now cleared for full weight-bearing exercises. Hip precautions still apply. Focus on glute strength and balance.'
    ]);

    const prescriptionIds = [
      janePrescriptionResult.rows[0].id,
      robertPrescriptionResult.rows[0].id,
      mariaPrescriptionResult.rows[0].id
    ];

    console.log('   ✅ Created 3 exercise prescriptions:');
    console.log(`      1. ${janePrescriptionResult.rows[0].prescription_name} (Jane)`);
    console.log(`      2. ${robertPrescriptionResult.rows[0].prescription_name} (Robert)`);
    console.log(`      3. ${mariaPrescriptionResult.rows[0].prescription_name} (Maria)`);
    console.log('');

    // 7. Add Prescribed Exercises to Programs
    console.log('7/9 Adding exercises to programs...');

    // Jane's Program: 3 exercises
    await client.query(`
      INSERT INTO prescribed_exercises (
        prescription_id, exercise_id, sets, reps, duration_seconds, rest_seconds,
        intensity, clinician_notes, order_index, created_by
      ) VALUES
        ($1, $2, 3, 10, NULL, 60, 'low', 'Start gently, ice after if swelling', 1, $3),
        ($1, $4, 2, 8, NULL, 60, 'low', 'Focus on control, not depth. Keep shallow for now!', 2, $3),
        ($1, $5, 2, 10, NULL, 45, 'low', 'Should feel stretch in front of thigh', 3, $3)
    `, [
      prescriptionIds[0],  // Jane's prescription
      kneeFlexionId,       // Exercise 1
      clinician.id,
      airSquatId,          // Exercise 2 (from shared library)
      lungeId              // Exercise 3 (from shared library)
    ]);

    // Robert's Program: 2 exercises plus 1 custom
    await client.query(`
      INSERT INTO prescribed_exercises (
        prescription_id, exercise_id, sets, reps, duration_seconds, rest_seconds,
        intensity, clinician_notes, order_index, created_by
      ) VALUES
        ($1, $2, 3, NULL, 180, 120, 'low', 'Do after hot shower or heating pad. Let gravity do the work!', 1, $3),
        ($1, $2, NULL, NULL, 120, NULL, 'low', 'Stretch to comfortable tension, hold steady', 2, $3)
    `, [
      prescriptionIds[1],  // Robert's prescription
      shoulderPendulumId,  // Exercise 1
      clinician.id
    ]);

    // Add a custom exercise to Robert's program (no exercise_id)
    await client.query(`
      INSERT INTO prescribed_exercises (
        prescription_id, exercise_id, custom_exercise_name, custom_exercise_description,
        custom_exercise_instructions, sets, reps, duration_seconds, intensity,
        clinician_notes, order_index, created_by
      ) VALUES ($1, NULL, $2, $3, $4, 3, 10, NULL, 'low', $5, 3, $6)
    `, [
      prescriptionIds[1],  // Robert's prescription
      'Shoulder Wall Slides',
      'Wall-assisted shoulder flexion to improve overhead range of motion',
      ['Stand facing wall with arms at sides', 'Place both palms flat on wall at shoulder height', 'Slowly slide hands up wall as high as comfortable', 'Hold for 3 seconds', 'Slide back down slowly'],
      'Try to go a little higher each day. Mark your progress on the wall!',
      clinician.id
    ]);

    // Maria's Program: 3 exercises
    await client.query(`
      INSERT INTO prescribed_exercises (
        prescription_id, exercise_id, sets, reps, duration_seconds, rest_seconds,
        intensity, clinician_notes, order_index, created_by
      ) VALUES
        ($1, $2, 3, 12, NULL, 60, 'moderate', 'Full depth squats OK now! Keep good form.', 1, $3),
        ($1, $4, 2, 10, NULL, 45, 'moderate', 'Can increase depth now. Focus on balance.', 2, $3),
        ($1, $2, 3, 15, NULL, 45, 'moderate', 'Add challenge: pause at bottom for 2 seconds', 3, $3)
    `, [
      prescriptionIds[2],  // Maria's prescription
      airSquatId,          // Exercise 1
      clinician.id,
      lungeId              // Exercise 2
    ]);

    console.log('   ✅ Added exercises to programs:');
    console.log('      - Jane: 3 exercises (knee flexion, squats, lunges)');
    console.log('      - Robert: 3 exercises (2 pendulum variations + 1 custom wall slide)');
    console.log('      - Maria: 3 exercises (squats and lunges with progression)');
    console.log('');

    // 8. Create Exercise Session Logs (Compliance Data)
    console.log('8/9 Creating exercise session logs (compliance tracking)...');

    // Get prescribed exercise IDs
    const janeExercisesResult = await client.query(`
      SELECT id FROM prescribed_exercises WHERE prescription_id = $1 ORDER BY order_index
    `, [prescriptionIds[0]]);

    const robertExercisesResult = await client.query(`
      SELECT id FROM prescribed_exercises WHERE prescription_id = $1 ORDER BY order_index
    `, [prescriptionIds[1]]);

    const mariaExercisesResult = await client.query(`
      SELECT id FROM prescribed_exercises WHERE prescription_id = $1 ORDER BY order_index
    `, [prescriptionIds[2]]);

    // Jane's logs (excellent compliance - logs regularly)
    await client.query(`
      INSERT INTO exercise_sessions (
        organization_id, prescribed_exercise_id, patient_id, session_date,
        completed, sets_completed, reps_completed, pain_level, perceived_exertion, notes,
        created_by
      ) VALUES
        -- Exercise 1: Knee Flexion
        ($1, $2, $3, NOW() - INTERVAL '14 days', true, 3, 10, 4, 12, 'Knee felt tight, iced after', $4),
        ($1, $2, $3, NOW() - INTERVAL '12 days', true, 3, 10, 3, 11, 'Better today, less stiffness', $4),
        ($1, $2, $3, NOW() - INTERVAL '10 days', true, 3, 10, 3, 10, 'Felt good!', $4),
        ($1, $2, $3, NOW() - INTERVAL '8 days', true, 3, 12, 2, 10, 'Added 2 extra reps, felt strong', $4),
        -- Exercise 2: Air Squats
        ($1, $5, $3, NOW() - INTERVAL '7 days', true, 2, 8, 2, 11, 'Kept shallow as instructed', $4),
        ($1, $5, $3, NOW() - INTERVAL '5 days', true, 2, 8, 1, 10, 'Getting easier!', $4)
    `, [
      orgId,
      janeExercisesResult.rows[0].id,  // Knee flexion exercise
      patientIds[0],  // Jane
      clinician.id,
      janeExercisesResult.rows[1].id   // Air squat exercise
    ]);

    // Robert's logs (moderate compliance - some missed sessions)
    await client.query(`
      INSERT INTO exercise_sessions (
        organization_id, prescribed_exercise_id, patient_id, session_date,
        completed, sets_completed, duration_completed_seconds, pain_level, perceived_exertion, notes,
        created_by
      ) VALUES
        ($1, $2, $3, NOW() - INTERVAL '20 days', true, 3, 180, 5, 14, 'Very stiff, difficult', $4),
        ($1, $2, $3, NOW() - INTERVAL '18 days', true, 2, 120, 5, 13, 'Could only do 2 sets, shoulder very sore', $4),
        ($1, $2, $3, NOW() - INTERVAL '15 days', true, 3, 180, 4, 13, 'Slightly better ROM', $4),
        ($1, $2, $3, NOW() - INTERVAL '10 days', true, 3, 200, 4, 12, 'Heating pad helped a lot', $4),
        ($1, $2, $3, NOW() - INTERVAL '5 days', true, 3, 180, 3, 11, 'Much less pain now!', $4)
    `, [
      orgId,
      robertExercisesResult.rows[0].id,  // Shoulder pendulum
      patientIds[1],  // Robert
      clinician.id
    ]);

    // Maria's logs (good compliance - recent start)
    await client.query(`
      INSERT INTO exercise_sessions (
        organization_id, prescribed_exercise_id, patient_id, session_date,
        completed, sets_completed, reps_completed, pain_level, perceived_exertion, notes,
        created_by
      ) VALUES
        ($1, $2, $3, NOW() - INTERVAL '6 days', true, 3, 12, 2, 10, 'Full depth felt great', $4),
        ($1, $2, $3, NOW() - INTERVAL '4 days', true, 3, 12, 1, 10, 'Strong day!', $4),
        ($1, $5, $3, NOW() - INTERVAL '6 days', true, 2, 10, 2, 11, 'Balance getting better', $4),
        ($1, $5, $3, NOW() - INTERVAL '3 days', true, 2, 10, 1, 10, 'Very stable today', $4)
    `, [
      orgId,
      mariaExercisesResult.rows[0].id,  // Air squats
      patientIds[2],  // Maria
      clinician.id,
      mariaExercisesResult.rows[1].id   // Lunges
    ]);

    console.log('   ✅ Created exercise session logs:');
    console.log('      - Jane: 6 sessions (excellent compliance)');
    console.log('      - Robert: 5 sessions (moderate compliance, improving)');
    console.log('      - Maria: 4 sessions (good compliance, strong performance)');
    console.log('');

    // 9. Create Encounters (Visit Notes)
    console.log('9/10 Creating encounters (visit notes)...');

    // Get location for encounters
    const locationResult = await client.query(`
      INSERT INTO locations (organization_id, name, location_type, created_by)
      VALUES ($1, 'Main Clinic', 'outpatient-clinic', $2)
      RETURNING id
    `, [orgId, clinician.id]);
    const locationId = locationResult.rows[0].id;

    // Create encounters with various note types and statuses
    await client.query(`
      INSERT INTO encounters (
        organization_id, patient_id, case_id, location_id,
        encounter_class, encounter_type, note_type, status,
        period_start, period_end,
        subjective, objective, assessment, plan,
        documentation_status, created_by
      ) VALUES
        -- Jane's initial evaluation (completed, signed)
        ($1, $2, $3, $10, 'outpatient', 'evaluation', 'initial_evaluation', 'completed',
         NOW() - INTERVAL '8 weeks', NOW() - INTERVAL '8 weeks' + INTERVAL '60 minutes',
         'Patient presents 2 weeks post-op ACL reconstruction (right knee). Reports pain level 6/10 at rest, 8/10 with movement. Unable to bear full weight. Goals: return to soccer, full knee ROM, no pain with daily activities.',
         'ROM: Flexion 85°, Extension -10°. Swelling: moderate. Gait: antalgic with crutches. Quad atrophy noted. Strength: unable to test secondary to pain. Incision healing well.',
         'Patient is 2 weeks status post ACL reconstruction. Currently in acute/subacute phase of recovery. Limited ROM and strength as expected at this stage. Good healing, appropriate pain levels.',
         'Begin phase 1 PT protocol: PROM, quad sets, ankle pumps, ice 20min after sessions. Continue crutch ambulation with weight bearing as tolerated. Follow-up 2x/week. Progress to phase 2 when ROM >90° flexion.',
         'signed', $11),

        -- Jane's most recent daily note (needs documentation)
        ($1, $2, $3, $10, 'outpatient', 'follow-up', 'daily_note', 'needs_documentation',
         NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '45 minutes',
         'Patient reports pain improved to 2/10. Able to walk without limp. Stairs getting easier.',
         'ROM: Flexion 125°, Extension -3°. Quad strength 4+/5. Gait normalized. No swelling.',
         NULL, NULL,
         'draft', $11),

        -- Robert's initial eval (completed)
        ($1, $4, $5, $10, 'outpatient', 'evaluation', 'initial_evaluation', 'completed',
         NOW() - INTERVAL '10 weeks', NOW() - INTERVAL '10 weeks' + INTERVAL '60 minutes',
         'Patient presents with 6-month history of progressive left shoulder stiffness and pain. Difficulty with overhead activities, putting on jacket, reaching behind back. Pain level 7/10 with movement. Works as office manager - significant impact on work tasks.',
         'ROM: Flexion 120°, Abduction 80°, External rotation 15°, Internal rotation to sacrum. Capsular pattern present. Pain at end ranges. No neurological deficits. Cervical spine screen negative.',
         'Adhesive capsulitis (frozen shoulder) left shoulder, freezing stage. Classic capsular pattern restriction. Recommend aggressive conservative management before considering manipulation under anesthesia.',
         'Physical therapy 2-3x/week for 16 weeks. Grade III-IV joint mobilizations. PROM stretching. Heat before, ice after. Home exercise program: pendulum exercises, wall slides. Consider referral for corticosteroid injection if no progress in 4 weeks.',
         'signed', $11),

        -- Robert's progress note (completed)
        ($1, $4, $5, $10, 'outpatient', 're-evaluation', 'progress_note', 'completed',
         NOW() - INTERVAL '5 weeks', NOW() - INTERVAL '5 weeks' + INTERVAL '45 minutes',
         'Midpoint progress evaluation. Patient reports significant improvement in shoulder mobility. Pain now 4/10 with activity, 1/10 at rest. Able to put on jacket, reach overhead for light objects. Compliant with HEP.',
         'ROM: Flexion 145° (improved from 120°), Abduction 110° (from 80°), External rotation 30° (from 15°). Capsular end-feel less restrictive. Strength: 4/5 all planes.',
         'Adhesive capsulitis progressing from freezing to thawing stage. Good response to conservative management. Functional improvements noted. Continue current plan.',
         'Continue PT 2x/week for remaining 8 weeks. Progress mobilization intensity. Add strengthening: resistance bands, light weights. Update HEP with active ROM exercises. Discharge anticipated in 8 weeks if progress continues.',
         'signed', $11),

        -- Maria's daily note (in progress - clinician currently documenting)
        ($1, $6, $7, $10, 'outpatient', 'follow-up', 'daily_note', 'in_progress',
         NOW() - INTERVAL '2 hours', NULL,
         'Week 12 post-THR follow-up. Patient reports feeling very strong. No pain at rest. Mild soreness after long walks (3/10). Walking 2 miles daily. Doing home exercises 6x/week.',
         'ROM: Flexion 110°, Extension 10°, Abduction 40°. Gait: normalized, no Trendelenburg. Stairs: independent both up and down. Balance: single leg stance 30+ seconds.',
         NULL, NULL,
         'draft', $11),

        -- Maria's re-evaluation (completed)
        ($1, $6, $7, $10, 'outpatient', 're-evaluation', 're_evaluation', 'completed',
         NOW() - INTERVAL '2 weeks', NOW() - INTERVAL '2 weeks' + INTERVAL '45 minutes',
         'Week 10 formal re-evaluation. Patient progressing well. Ambulating independently without assistive device. Pain minimal (2/10 only after prolonged activity). Ready for advanced strengthening phase.',
         'ROM: Flexion 105°, Extension 8°, Abduction 35°. Strength: Hip flexors 4/5, abductors 4/5, extensors 4/5. Balance: good static and dynamic. Gait: symmetric, normalized stride length.',
         'Status post right THR meeting all 10-week milestones. Ready to progress to phase 3 (advanced strengthening and return to activity preparation). Excellent rehabilitation potential.',
         'Progress to advanced strengthening: hip bridges, clamshells with resistance, step-ups, lateral band walks. Begin return-to-activity protocol. PT 2x/week for 4 more weeks. Discuss discharge planning at next visit.',
         'signed', $11),

        -- Jane's telehealth follow-up (completed)
        ($1, $2, $3, NULL, 'telehealth', 'follow-up', 'daily_note', 'completed',
         NOW() - INTERVAL '2 weeks', NOW() - INTERVAL '2 weeks' + INTERVAL '30 minutes',
         'Telehealth check-in. Patient at home, able to demonstrate exercises on camera. Reports pain 3/10 during exercises. No new concerns.',
         'Via telehealth video: Patient demonstrated air squats with good form. Knee tracking over toes. No valgus collapse. Able to show ROM - appears >120° flexion. Movement quality improved.',
         'Progressing well. Telehealth effective for monitoring progress and modifying home program. Ready for in-person assessment next session to test strength.',
         'Continue current HEP. Add single-leg balance exercises. Return to clinic in 3 days for strength assessment and potential progression to resistance exercises.',
         'signed', $11)
    `, [
      orgId,                     // $1
      patientIds[0],             // $2 - Jane
      caseIds[0],                // $3 - Jane's ACL case
      patientIds[1],             // $4 - Robert
      caseIds[1],                // $5 - Robert's frozen shoulder case
      patientIds[2],             // $6 - Maria
      caseIds[2],                // $7 - Maria's hip replacement case
      null,                      // $8 - unused
      null,                      // $9 - unused
      locationId,                // $10
      clinician.id               // $11
    ]);

    console.log('   ✅ Created 7 encounters (visit notes):');
    console.log('      - Jane: 1 initial eval (signed), 1 daily note (needs docs), 1 telehealth (signed)');
    console.log('      - Robert: 1 initial eval (signed), 1 progress note (signed)');
    console.log('      - Maria: 1 daily note (in progress), 1 re-eval (signed)');
    console.log('      - Note types used: initial_evaluation, daily_note, progress_note, re_evaluation');
    console.log('');

    // 10. Create Appointments
    console.log('10/10 Creating appointments (linked to cases)...');
    await client.query(`
      INSERT INTO appointments (
        patient_id, clinician_id, organization_id, case_id,
        scheduled_start, scheduled_end, appointment_type, status, notes, created_by
      ) VALUES
        -- Jane's upcoming follow-up (ACL case)
        ($1, $2, $3, $4, NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days' + INTERVAL '45 minutes',
         'Follow-up', 'SCHEDULED', 'Week 8 post-op check. Assess ROM, strength. Progress exercises.', $2),

        -- Robert's treatment session (Frozen shoulder case)
        ($5, $2, $3, $6, NOW() + INTERVAL '3 hours', NOW() + INTERVAL '3 hours' + INTERVAL '60 minutes',
         'Treatment', 'CONFIRMED', 'Joint mobilization, PROM exercises, modalities as needed.', $2),

        -- Maria's discharge planning (Hip replacement case)
        ($7, $2, $3, $8, NOW() + INTERVAL '5 days', NOW() + INTERVAL '5 days' + INTERVAL '30 minutes',
         'Discharge Planning', 'SCHEDULED', 'Final assessment. Home exercise program. Return to activity clearance.', $2),

        -- Jane's completed session (ACL case, linked to ROM)
        ($1, $2, $3, $4, NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days' + INTERVAL '45 minutes',
         'Evaluation', 'COMPLETED', 'ROM assessment completed. Progress excellent.', $2)
    `, [
      patientIds[0], clinician.id, orgId, caseIds[0],  // Jane - ACL case
      patientIds[1], caseIds[1],                       // Robert - Frozen shoulder case
      patientIds[2], caseIds[2]                        // Maria - Hip replacement case
    ]);

    console.log('   ✅ Created 4 appointments');
    console.log('      - 2 upcoming (scheduled/confirmed)');
    console.log('      - 1 completed (linked to ROM session)');
    console.log('      - Mix of follow-ups and treatments');
    console.log('');

    // 11. Create Audit Logs
    console.log('11/11 Creating audit logs...');
    const auditHash = crypto.createHash('sha256')
      .update(JSON.stringify({ action: 'mock_data_generated', timestamp: new Date(), orgId }))
      .digest('hex');

    await client.query(`
      INSERT INTO audit_logs (
        user_id, user_role, user_email, action, resource_type,
        organization_id, contains_phi, status, hash, previous_hash, risk_level
      ) VALUES ($1, $2, $3, $4, $5, $6, false, 'SUCCESS', $7, 'GENESIS', 'LOW')
    `, [
      admin.id,
      'CLINIC_ADMIN',
      admin.email,
      'mock_data:generate',
      'system',
      orgId,
      auditHash
    ]);
    console.log('   ✅ Audit log created (immutable chain started)');
    console.log('');

    console.log('============================================');
    console.log('✅ MVP Mock Data Generation Complete!');
    console.log('============================================');
    console.log('');
    console.log('📋 Demo Credentials:');
    console.log('');
    console.log('   👔 Clinic Admin:');
    console.log('      Email:    admin@pilotpt.com');
    console.log('      Password: demo123');
    console.log('');
    console.log('   🩺 Clinician:');
    console.log('      Email:    drsmith@pilotpt.com');
    console.log('      Password: demo123');
    console.log('');
    console.log('   🏥 Patient (Portal Access):');
    console.log('      Email:    jane.doe@example.com');
    console.log('      Password: demo123');
    console.log('');
    console.log('📊 Summary:');
    console.log('   - 1 organization (Pilot Physical Therapy)');
    console.log('   - 3 users (1 admin, 1 clinician, 1 patient portal user)');
    console.log('   - 3 patients (Jane, Robert, Maria)');
    console.log('   - 3 cases (ACL repair, frozen shoulder, hip replacement)');
    console.log('   - 7 encounters (initial evals, daily notes, progress notes, re-evals)');
    console.log('   - 4 ROM sessions (all linked to cases with SOAP notes)');
    console.log('   - 4 exercises (2 shared + 2 org-specific)');
    console.log('   - 3 exercise prescriptions (multi-exercise programs)');
    console.log('   - 9 prescribed exercises (3 per program)');
    console.log('   - 15 exercise sessions (patient compliance logs)');
    console.log('   - 4 appointments (linked to cases, mix of upcoming/completed)');
    console.log('   - HIPAA audit log initialized');
    console.log('');
    console.log('🔐 HIPAA Features:');
    console.log('   ✅ All users have completed HIPAA training');
    console.log('   ✅ Organization has agreed to HIPAA terms');
    console.log('   ✅ Audit logging active and immutable');
    console.log('   ✅ Organization isolation enforced');
    console.log('');
    console.log('🚀 Ready to build your MVP!');
    console.log('');

  } catch (error) {
    console.error('');
    console.error('❌ Mock data generation failed!');
    console.error('');
    console.error('Error:', error.message);
    console.error('');
    if (error.code) {
      console.error('Error code:', error.code);
    }
    if (error.detail) {
      console.error('Detail:', error.detail);
    }
    if (error.stack) {
      console.error('');
      console.error('Stack trace:');
      console.error(error.stack);
    }
    throw error;
  } finally {
    await client.end();
  }
}

// Run if called directly
if (require.main === module) {
  generateMockData()
    .then(() => {
      console.log('✅ Mock data generation script completed successfully');
      process.exit(0);
    })
    .catch(() => {
      console.error('❌ Mock data generation script failed');
      process.exit(1);
    });
}

module.exports = { generateMockData };

