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

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');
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

    // 5. Create Demo Exercises (insert one at a time to avoid parameter complexity)
    console.log('5/9 Creating demo exercises...');

    // Exercise 1: Knee Flexion (public)
    const ex1Result = await client.query(`
      INSERT INTO exercises (
        name, description, instructions, body_part, exercise_type,
        difficulty_level, equipment_needed, default_sets, default_reps,
        default_frequency, tags, is_public, organization_id,
        video_url, thumbnail_url, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING id, name, body_part
    `, [
      'Knee Flexion (Seated)',
      'Seated knee flexion exercise to improve range of motion post-ACL repair',
      'Sit in a chair with feet flat on floor. Slowly slide heel back, bending knee as far as comfortable. Hold for 5 seconds. Return to start.',
      'knee',
      'ROM',
      'beginner',
      ['chair'],  // PostgreSQL text[] array
      3,
      10,
      '2x daily',
      ['knee', 'post-op', 'ACL', 'ROM'],  // PostgreSQL text[] array
      true,
      orgId,
      'https://example.com/videos/knee-flexion.mp4',
      'https://example.com/thumbs/knee-flexion.jpg',
      clinician.id
    ]);

    // Exercise 2: Shoulder Pendulum (public)
    const ex2Result = await client.query(`
      INSERT INTO exercises (
        name, description, instructions, body_part, exercise_type,
        difficulty_level, equipment_needed, default_sets, default_reps,
        default_frequency, tags, is_public, organization_id,
        video_url, thumbnail_url, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING id, name, body_part
    `, [
      'Shoulder Pendulum',
      'Gentle pendulum exercise for frozen shoulder and adhesive capsulitis',
      'Lean forward supporting yourself with good arm. Let affected arm hang. Gently swing in small circles, then back-forth, then side-to-side. 1 minute each direction.',
      'shoulder',
      'mobility',
      'beginner',
      ['table or chair for support'],  // PostgreSQL text[] array
      3,
      60,
      '3x daily',
      ['shoulder', 'frozen shoulder', 'pendulum', 'mobility'],  // PostgreSQL text[] array
      true,
      orgId,
      'https://example.com/videos/shoulder-pendulum.mp4',
      'https://example.com/thumbs/shoulder-pendulum.jpg',
      clinician.id
    ]);

    // Exercise 3: Hip Bridges (org-specific)
    const ex3Result = await client.query(`
      INSERT INTO exercises (
        name, description, instructions, body_part, exercise_type,
        difficulty_level, equipment_needed, default_sets, default_reps,
        default_frequency, tags, is_public, organization_id,
        video_url, thumbnail_url, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING id, name, body_part
    `, [
      'Hip Bridges (Post-Replacement)',
      'Hip strengthening exercise modified for total hip replacement recovery',
      'Lie on back, knees bent, feet flat. Squeeze glutes and lift hips until body forms straight line. Hold 3 seconds. Lower slowly. Keep replacement precautions in mind.',
      'hip',
      'strengthening',
      'intermediate',
      ['exercise mat'],  // PostgreSQL text[] array
      2,
      12,
      'daily',
      ['hip', 'post-op', 'THR', 'strengthening', 'glutes'],  // PostgreSQL text[] array
      false,
      orgId,
      null,
      null,
      clinician.id
    ]);

    const exerciseIds = [ex1Result.rows[0].id, ex2Result.rows[0].id, ex3Result.rows[0].id];
    console.log(`   1. ${ex1Result.rows[0].name} (${ex1Result.rows[0].body_part})`);
    console.log(`   2. ${ex2Result.rows[0].name} (${ex2Result.rows[0].body_part})`);
    console.log(`   3. ${ex3Result.rows[0].name} (${ex3Result.rows[0].body_part})`);
    console.log('');

    // 6. Create Exercise Prescriptions
    console.log('6/9 Creating exercise prescriptions (linked to cases)...');
    const prescriptionsResult = await client.query(`
      INSERT INTO exercise_prescriptions (
        patient_id, exercise_id, clinician_id, organization_id, case_id,
        sets, reps, frequency, start_date, end_date,
        special_instructions, precautions, is_active, created_by
      ) VALUES
        -- Jane's knee exercise (ACL case)
        ($1, $2, $3, $4, $5, 3, 10, '2x daily', NOW() - INTERVAL '7 days', NOW() + INTERVAL '30 days',
         'Start gently. Ice after if any swelling. Should feel stretch, not sharp pain.',
         'Do not push past 120° until week 8 post-op. Stop if sharp pain occurs.',
         true, $3),
        -- Robert's shoulder exercise (Frozen shoulder case)
        ($6, $7, $3, $4, $8, 3, 60, '3x daily', NOW() - INTERVAL '10 days', NOW() + INTERVAL '45 days',
         'Perform after warm shower for better results. Gravity assists - do not force motion.',
         'Avoid overhead reaching. Stay within pain-free range.',
         true, $3),
        -- Maria's hip exercise (Hip replacement case)
        ($9, $10, $3, $4, $11, 2, 12, 'daily', NOW() - INTERVAL '3 days', NOW() + INTERVAL '60 days',
         'Quality over quantity. Focus on glute activation, not height of lift.',
         'Follow hip precautions: no hip flexion >90°, no adduction past midline, no internal rotation.',
         true, $3)
      RETURNING id, patient_id, exercise_id
    `, [
      patientIds[0], exerciseIds[0], clinician.id, orgId, caseIds[0],  // Jane - ACL
      patientIds[1], exerciseIds[1], caseIds[1],  // Robert - Frozen shoulder
      patientIds[2], exerciseIds[2], caseIds[2]   // Maria - Hip replacement
    ]);

    const prescriptionIds = prescriptionsResult.rows.map(r => r.id);
    console.log(`   ✅ Created ${prescriptionsResult.rows.length} exercise prescriptions`);
    console.log('');

    // 7. Create Exercise Logs (compliance tracking)
    console.log('7/9 Creating exercise logs...');
    await client.query(`
      INSERT INTO exercise_logs (
        prescription_id, patient_id, organization_id,
        completed_at, scheduled_date, sets_completed, reps_completed,
        duration_seconds, pain_level, difficulty_level, notes, logged_by
      ) VALUES
        -- Jane's logs (patient self-reported via portal)
        ($1, $2, $3, NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days', 3, 10, 180, 2, 3, 'Felt good, slight pulling sensation', $4),
        ($1, $2, $3, NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days', 3, 10, 180, 2, 2, 'Easier today', $4),
        ($1, $2, $3, NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days', 3, 10, 180, 1, 2, 'No pain!', $4),
        ($1, $2, $3, NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days', 3, 12, 190, 1, 1, 'Increased reps, felt great', $4),

        -- Robert's logs (logged by clinician during visits)
        ($5, $6, $3, NOW() - INTERVAL '9 days', NOW() - INTERVAL '9 days', 2, 45, 240, 4, 4, 'Difficult at first', $7),
        ($5, $6, $3, NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days', 3, 60, 300, 3, 3, 'Getting easier', $7),
        ($5, $6, $3, NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days', 3, 60, 300, 3, 2, 'Much less stiffness', $7),

        -- Maria's logs (logged by clinician during visits)
        ($8, $9, $3, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days', 2, 12, 150, 2, 3, 'Good glute activation', $7),
        ($8, $9, $3, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', 2, 12, 150, 1, 2, 'Felt stronger today', $7)
    `, [
      prescriptionIds[0], patientIds[0], orgId, patientUser.id,  // $1-$4: Jane (patient self-logs)
      prescriptionIds[1], patientIds[1], clinician.id,            // $5-$7: Robert (clinician logs)
      prescriptionIds[2], patientIds[2]                          // $8-$9: Maria (reuses $3 orgId, $7 clinician)
    ]);

    console.log('   ✅ Created 9 exercise logs (compliance tracking)');
    console.log('      - Jane: 4 logs (excellent compliance)');
    console.log('      - Robert: 3 logs (moderate compliance)');
    console.log('      - Maria: 2 logs (recent, on track)');
    console.log('');

    // 8. Create Appointments
    console.log('8/9 Creating appointments (linked to cases)...');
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

    // 9. Create Audit Logs
    console.log('9/9 Creating audit logs...');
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
    console.log('   - 4 ROM sessions (all linked to cases with SOAP notes)');
    console.log('   - 3 exercises (2 public, 1 org-specific)');
    console.log('   - 3 exercise prescriptions (linked to cases)');
    console.log('   - 9 exercise logs (patient compliance tracking)');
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

