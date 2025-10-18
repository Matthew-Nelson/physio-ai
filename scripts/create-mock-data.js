#!/usr/bin/env node
const { Client } = require('pg');
const bcrypt = require('bcrypt');

async function createMockData() {
  console.log('Creating mock data for feature gating system...');

  if (!process.env.DATABASE_URL) {
    console.log('❌ DATABASE_URL not set. Please set your database URL.');
    process.exit(1);
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Create mock organization
    const orgResult = await client.query(`
      INSERT INTO organizations (name, type, address, city, state, zip_code, phone, website, description)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `, [
      'Mock Physical Therapy Clinic',
      'private_practice',
      '123 Main Street',
      'Anytown',
      'CA',
      '12345',
      '(555) 123-4567',
      'https://mockclinic.com',
      'A mock physical therapy clinic for testing'
    ]);

    const organizationId = orgResult.rows[0].id;
    console.log('✅ Created mock organization:', organizationId);

    // Create organization subscription with all features enabled
    await client.query(`
      INSERT INTO organization_subscriptions (organization_id, subscription_tier, features, status)
      VALUES ($1, $2, $3, 'active')
    `, [
      organizationId,
      'custom',
      JSON.stringify({
        patient_records_emr: true,
        exercise_prescription: true,
        clinician_dashboard: true,
        scheduling: true,
        patient_calendar_dashboard: true,
        billing: true,
        insurance_interfacing: true,
        rom_analysis: true,
        soap_notes: true,
        session_summaries: true
      })
    ]);
    console.log('✅ Created organization subscription with all features enabled');

    // Create mock users with different roles
    const mockUsers = [
      {
        email: 'admin@mockclinic.com',
        password: 'password123',
        first_name: 'Admin',
        last_name: 'User',
        primary_role: 'ADMIN'
      },
      {
        email: 'therapist@mockclinic.com',
        password: 'password123',
        first_name: 'Jane',
        last_name: 'Therapist',
        primary_role: 'PHYSICAL_THERAPIST'
      },
      {
        email: 'billing@mockclinic.com',
        password: 'password123',
        first_name: 'Bob',
        last_name: 'Billing',
        primary_role: 'BILLING_COORDINATOR'
      },
      {
        email: 'reception@mockclinic.com',
        password: 'password123',
        first_name: 'Alice',
        last_name: 'Reception',
        primary_role: 'RECEPTION_STAFF'
      },
      {
        email: 'director@mockclinic.com',
        password: 'password123',
        first_name: 'Dr. Smith',
        last_name: 'Director',
        primary_role: 'CLINICAL_DIRECTOR'
      }
    ];

    for (const userData of mockUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, 12);

      const userResult = await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, primary_role, organization_id, mfa_enabled)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `, [
        userData.email,
        hashedPassword,
        userData.first_name,
        userData.last_name,
        userData.primary_role,
        organizationId,
        false
      ]);

      console.log(`✅ Created user: ${userData.email} (${userData.primary_role})`);
    }

    // Create some mock patients
    const mockPatients = [
      {
        first_name: 'John',
        last_name: 'Doe',
        date_of_birth: '1980-01-15',
        gender: 'male',
        phone: '(555) 111-2222',
        email: 'john.doe@email.com',
        address: '456 Oak Street',
        city: 'Anytown',
        state: 'CA',
        zip_code: '12345'
      },
      {
        first_name: 'Jane',
        last_name: 'Smith',
        date_of_birth: '1975-05-20',
        gender: 'female',
        phone: '(555) 333-4444',
        email: 'jane.smith@email.com',
        address: '789 Pine Avenue',
        city: 'Anytown',
        state: 'CA',
        zip_code: '12345'
      },
      {
        first_name: 'Mike',
        last_name: 'Johnson',
        date_of_birth: '1990-12-10',
        gender: 'male',
        phone: '(555) 555-6666',
        email: 'mike.johnson@email.com',
        address: '321 Elm Drive',
        city: 'Anytown',
        state: 'CA',
        zip_code: '12345'
      }
    ];

    for (const patientData of mockPatients) {
      await client.query(`
        INSERT INTO patients (first_name, last_name, date_of_birth, gender, phone, email, address, city, state, zip_code, organization_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [
        patientData.first_name,
        patientData.last_name,
        patientData.date_of_birth,
        patientData.gender,
        patientData.phone,
        patientData.email,
        patientData.address,
        patientData.city,
        patientData.state,
        patientData.zip_code,
        organizationId
      ]);

      console.log(`✅ Created patient: ${patientData.first_name} ${patientData.last_name}`);
    }

    // Create onboarding progress
    await client.query(`
      INSERT INTO organization_onboarding (organization_id, current_step, completed_steps, onboarding_data, is_completed)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      organizationId,
      5,
      [1, 2, 3, 4, 5],
      JSON.stringify({
        organization_name: 'Mock Physical Therapy Clinic',
        organization_type: 'private_practice',
        selected_features: {
          patient_records_emr: true,
          exercise_prescription: true,
          clinician_dashboard: true,
          scheduling: true,
          patient_calendar_dashboard: true,
          billing: true,
          insurance_interfacing: true,
          rom_analysis: true,
          soap_notes: true,
          session_summaries: true
        },
        roles: [
          { name: 'ADMIN', label: 'Administrator', enabled: true },
          { name: 'PHYSICAL_THERAPIST', label: 'Physical Therapist', enabled: true },
          { name: 'BILLING_COORDINATOR', label: 'Billing Coordinator', enabled: true },
          { name: 'RECEPTION_STAFF', label: 'Reception Staff', enabled: true },
          { name: 'CLINICAL_DIRECTOR', label: 'Clinical Director', enabled: true }
        ]
      }),
      true
    ]);
    console.log('✅ Created onboarding progress');

    console.log('\n🎉 Mock data creation completed successfully!');
    console.log('\n📋 Test Users Created:');
    console.log('  Admin: admin@mockclinic.com / password123');
    console.log('  Therapist: therapist@mockclinic.com / password123');
    console.log('  Billing: billing@mockclinic.com / password123');
    console.log('  Reception: reception@mockclinic.com / password123');
    console.log('  Director: director@mockclinic.com / password123');
    console.log('\n🔧 All features are enabled for this organization');
    console.log('📊 Organization ID:', organizationId);

  } catch (error) {
    console.error('❌ Error creating mock data:', error);
  } finally {
    await client.end();
  }
}

createMockData();
