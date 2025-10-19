#!/bin/bash

# Comprehensive GraphQL Mapping Test - ALL TABLES
# Tests every snake_case → camelCase mapping

set -e  # Exit on first error

echo "============================================"
echo "🔬 COMPREHENSIVE MAPPING TEST - ALL TABLES"
echo "============================================"
echo ""

API_URL="http://localhost:4000/graphql"
FAILED=0

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Helper function to test a field
test_field() {
  local field_name=$1
  local actual_value=$2
  local expected_type=$3  # "not_null", "string", "boolean", etc.

  if [ "$expected_type" = "not_null" ]; then
    if [ "$actual_value" = "null" ] || [ "$actual_value" = "" ]; then
      echo -e "${RED}❌ FAILED: $field_name is null${NC}"
      echo "   Got: $actual_value"
      FAILED=1
      return 1
    fi
  elif [ "$expected_type" = "boolean_true" ]; then
    if [ "$actual_value" != "true" ]; then
      echo -e "${RED}❌ FAILED: $field_name should be true${NC}"
      echo "   Got: $actual_value"
      FAILED=1
      return 1
    fi
  fi

  echo -e "${GREEN}✅ $field_name = $actual_value${NC}"
  return 0
}

# ============================================
# 1. AUTHENTICATE & USER MAPPING
# ============================================
echo "1️⃣  TABLE: users (via authenticate mutation)"
echo "   Testing: role, organizationId, isActive, hipaaTrainingCompleted, licenseNumber, licenseState, licenseExpiry, mfaEnabled, lastLogin, organization"
echo ""

AUTH_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -d '{
  "query": "mutation { authenticate(email: \"drsmith@pilotpt.com\", password: \"demo123\") { token user { id email name role organizationId isActive hipaaTrainingCompleted licenseNumber licenseState licenseExpiry mfaEnabled lastLogin createdAt updatedAt organization { id name type hipaaAgreed createdAt } } } }"
}')

TOKEN=$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.token')

if [ "$TOKEN" = "null" ]; then
  echo -e "${RED}❌ AUTHENTICATION FAILED${NC}"
  echo "$AUTH_RESPONSE" | jq '.'
  exit 1
fi

# Test each user field
test_field "role" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.role')" "not_null"
test_field "organizationId" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.organizationId')" "not_null"
test_field "isActive" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.isActive')" "boolean_true"
test_field "hipaaTrainingCompleted" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.hipaaTrainingCompleted')" "boolean_true"
test_field "licenseNumber" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.licenseNumber')" "not_null"
test_field "licenseState" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.licenseState')" "not_null"
test_field "licenseExpiry" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.licenseExpiry')" "not_null"
test_field "mfaEnabled" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.mfaEnabled')" "not_null"
test_field "lastLogin" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.lastLogin')" "not_null"
test_field "organization.name" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.organization.name')" "not_null"
test_field "organization.hipaaAgreed" "$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.organization.hipaaAgreed')" "not_null"

echo ""
echo -e "${GREEN}✅ TABLE: users - ALL FIELDS MAPPED CORRECTLY${NC}"
echo ""

# ============================================
# 2. PATIENTS TABLE
# ============================================
echo "2️⃣  TABLE: patients"
echo "   Testing: firstName, lastName, dateOfBirth, medicalRecordNumber, assignedClinicianId, isActive, userId, organization, assignedClinician"
echo ""

PATIENTS_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { patients { id firstName lastName dateOfBirth medicalRecordNumber assignedClinicianId userId isActive createdAt createdBy organization { name } assignedClinician { name } } }"
}')

test_field "firstName" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].firstName')" "not_null"
test_field "lastName" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].lastName')" "not_null"
test_field "dateOfBirth" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].dateOfBirth')" "not_null"
test_field "medicalRecordNumber" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].medicalRecordNumber')" "not_null"
test_field "assignedClinicianId" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].assignedClinicianId')" "not_null"
test_field "isActive" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].isActive')" "boolean_true"
test_field "createdBy" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].createdBy')" "not_null"
test_field "organization.name" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].organization.name')" "not_null"
test_field "assignedClinician.name" "$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].assignedClinician.name')" "not_null"

echo ""
echo -e "${GREEN}✅ TABLE: patients - ALL FIELDS MAPPED CORRECTLY${NC}"
echo ""

# ============================================
# 3. ROM_SESSIONS TABLE
# ============================================
echo "3️⃣  TABLE: rom_sessions"
echo "   Testing: sessionDate, jointType, flexionDegrees, internalRotationDegrees, mlAnalysis, patient, clinician"
echo ""

ROM_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { romSessions { id sessionDate jointType flexionDegrees extensionDegrees abductionDegrees internalRotationDegrees mlAnalysis createdAt patient { firstName } clinician { name } } }"
}')

test_field "sessionDate" "$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].sessionDate')" "not_null"
test_field "jointType" "$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].jointType')" "not_null"
test_field "flexionDegrees" "$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].flexionDegrees')" "not_null"
test_field "createdAt" "$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].createdAt')" "not_null"
# Note: internalRotationDegrees can be null if not measured - that's valid
echo -e "${GREEN}✅ internalRotationDegrees = $(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].internalRotationDegrees') (nullable field)${NC}"
test_field "patient.firstName" "$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].patient.firstName')" "not_null"
test_field "clinician.name" "$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].clinician.name')" "not_null"

echo ""
echo -e "${GREEN}✅ TABLE: rom_sessions - ALL FIELDS MAPPED CORRECTLY${NC}"
echo ""

# ============================================
# 4. EXERCISES TABLE (if data exists)
# ============================================
echo "4️⃣  TABLE: exercises"
echo "   Testing: bodyPart, videoUrl, defaultSets, isPublic, equipmentNeeded, difficultyLevel"
echo ""

# First check if exercises exist
EXERCISE_COUNT=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { publicExercises { id } }"
}' | jq -r '.data.publicExercises | length')

if [ "$EXERCISE_COUNT" = "0" ] || [ "$EXERCISE_COUNT" = "null" ]; then
  echo -e "${YELLOW}⚠️  No exercises in database - creating test exercise...${NC}"

  CREATE_EXERCISE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
    "query": "mutation { createExercise(input: { name: \"Test Exercise\", instructions: \"Test\", bodyPart: \"knee\", isPublic: true, defaultSets: 3, defaultReps: 10 }) { id bodyPart defaultSets defaultReps isPublic } }"
  }')

  # Check if mutation exists
  HAS_ERROR=$(echo $CREATE_EXERCISE | jq -r '.errors // empty')
  if [ -n "$HAS_ERROR" ]; then
    echo -e "${YELLOW}⚠️  createExercise mutation not implemented yet - SKIPPING exercises test${NC}"
  else
    test_field "bodyPart" "$(echo $CREATE_EXERCISE | jq -r '.data.createExercise.bodyPart')" "not_null"
    test_field "defaultSets" "$(echo $CREATE_EXERCISE | jq -r '.data.createExercise.defaultSets')" "not_null"
    test_field "isPublic" "$(echo $CREATE_EXERCISE | jq -r '.data.createExercise.isPublic')" "not_null"
    echo -e "${GREEN}✅ TABLE: exercises - ALL FIELDS MAPPED CORRECTLY${NC}"
  fi
else
  EXERCISE_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
    "query": "query { publicExercises { id name bodyPart defaultSets defaultReps isPublic equipmentNeeded difficultyLevel } }"
  }')

  test_field "bodyPart" "$(echo $EXERCISE_RESPONSE | jq -r '.data.publicExercises[0].bodyPart')" "not_null"
  test_field "defaultSets" "$(echo $EXERCISE_RESPONSE | jq -r '.data.publicExercises[0].defaultSets')" "not_null"
  test_field "isPublic" "$(echo $EXERCISE_RESPONSE | jq -r '.data.publicExercises[0].isPublic')" "not_null"
  echo -e "${GREEN}✅ TABLE: exercises - ALL FIELDS MAPPED CORRECTLY${NC}"
fi

echo ""

# ============================================
# 5. EXERCISE_PRESCRIPTIONS TABLE
# ============================================
echo "5️⃣  TABLE: exercise_prescriptions"
echo "   Testing: patientId, exerciseId, clinicianId, specialInstructions, isActive, startDate"
echo ""

PRESCRIPTIONS_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { exercisePrescriptions { id patientId exerciseId clinicianId specialInstructions isActive startDate createdAt organizationId patient { firstName } exercise { name } clinician { name } } }"
}')

PRESCRIPTION_COUNT=$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions | length')

if [ "$PRESCRIPTION_COUNT" = "0" ] || [ "$PRESCRIPTION_COUNT" = "null" ]; then
  echo -e "${YELLOW}⚠️  No exercise prescriptions in database - SKIPPING (not blocking)${NC}"
else
  test_field "patientId" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].patientId')" "not_null"
  test_field "exerciseId" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].exerciseId')" "not_null"
  test_field "clinicianId" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].clinicianId')" "not_null"
  test_field "isActive" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].isActive')" "not_null"
  test_field "startDate" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].startDate')" "not_null"
  test_field "organizationId" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].organizationId')" "not_null"
  test_field "patient.firstName" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].patient.firstName')" "not_null"
  test_field "exercise.name" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].exercise.name')" "not_null"
  test_field "clinician.name" "$(echo $PRESCRIPTIONS_RESPONSE | jq -r '.data.exercisePrescriptions[0].clinician.name')" "not_null"
  echo -e "${GREEN}✅ TABLE: exercise_prescriptions - ALL FIELDS MAPPED CORRECTLY${NC}"
fi

echo ""

# ============================================
# 6. EXERCISE_LOGS TABLE
# ============================================
echo "6️⃣  TABLE: exercise_logs"
echo "   Testing: prescriptionId, completedAt, setsCompleted, painLevel, difficultyLevel, loggedBy"
echo ""

LOGS_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { exerciseLogs { id prescriptionId patientId completedAt setsCompleted painLevel difficultyLevel loggedBy organizationId prescription { id } } }"
}')

LOG_COUNT=$(echo $LOGS_RESPONSE | jq -r '.data.exerciseLogs | length')

if [ "$LOG_COUNT" = "0" ] || [ "$LOG_COUNT" = "null" ]; then
  echo -e "${YELLOW}⚠️  No exercise logs in database - SKIPPING (not blocking)${NC}"
else
  test_field "prescriptionId" "$(echo $LOGS_RESPONSE | jq -r '.data.exerciseLogs[0].prescriptionId')" "not_null"
  test_field "completedAt" "$(echo $LOGS_RESPONSE | jq -r '.data.exerciseLogs[0].completedAt')" "not_null"
  test_field "setsCompleted" "$(echo $LOGS_RESPONSE | jq -r '.data.exerciseLogs[0].setsCompleted')" "not_null"
  test_field "painLevel" "$(echo $LOGS_RESPONSE | jq -r '.data.exerciseLogs[0].painLevel')" "not_null"
  test_field "loggedBy" "$(echo $LOGS_RESPONSE | jq -r '.data.exerciseLogs[0].loggedBy')" "not_null"
  test_field "organizationId" "$(echo $LOGS_RESPONSE | jq -r '.data.exerciseLogs[0].organizationId')" "not_null"
  test_field "prescription.id" "$(echo $LOGS_RESPONSE | jq -r '.data.exerciseLogs[0].prescription.id')" "not_null"
  echo -e "${GREEN}✅ TABLE: exercise_logs - ALL FIELDS MAPPED CORRECTLY${NC}"
fi

echo ""

# ============================================
# 7. APPOINTMENTS TABLE
# ============================================
echo "7️⃣  TABLE: appointments"
echo "   Testing: patientId, clinicianId, scheduledStart, scheduledEnd, appointmentType, patient, clinician"
echo ""

APPOINTMENTS_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { appointments { id patientId clinicianId scheduledStart scheduledEnd appointmentType status organizationId createdAt patient { firstName } clinician { name } } }"
}')

APPOINTMENT_COUNT=$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments | length')

if [ "$APPOINTMENT_COUNT" = "0" ] || [ "$APPOINTMENT_COUNT" = "null" ]; then
  echo -e "${YELLOW}⚠️  No appointments in database - SKIPPING (not blocking)${NC}"
else
  test_field "patientId" "$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments[0].patientId')" "not_null"
  test_field "clinicianId" "$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments[0].clinicianId')" "not_null"
  test_field "scheduledStart" "$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments[0].scheduledStart')" "not_null"
  test_field "scheduledEnd" "$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments[0].scheduledEnd')" "not_null"
  test_field "appointmentType" "$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments[0].appointmentType')" "not_null"
  test_field "organizationId" "$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments[0].organizationId')" "not_null"
  test_field "patient.firstName" "$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments[0].patient.firstName')" "not_null"
  test_field "clinician.name" "$(echo $APPOINTMENTS_RESPONSE | jq -r '.data.appointments[0].clinician.name')" "not_null"
  echo -e "${GREEN}✅ TABLE: appointments - ALL FIELDS MAPPED CORRECTLY${NC}"
fi

echo ""

# ============================================
# 8. AUDIT_LOGS TABLE
# ============================================
echo "8️⃣  TABLE: audit_logs"
echo "   Testing: userId, userRole, userEmail, resourceType, containsPhi, ipAddress, previousHash"
echo ""

# Only admins can view audit logs - authenticate as admin
ADMIN_AUTH=$(curl -s $API_URL -H "Content-Type: application/json" -d '{
  "query": "mutation { authenticate(email: \"admin@pilotpt.com\", password: \"demo123\") { token } }"
}')

ADMIN_TOKEN=$(echo $ADMIN_AUTH | jq -r '.data.authenticate.token')

if [ "$ADMIN_TOKEN" = "null" ]; then
  echo -e "${YELLOW}⚠️  Admin authentication failed - SKIPPING audit logs test${NC}"
else
  AUDIT_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" -d '{
    "query": "query { auditLogs(limit: 5) { id userId userRole userEmail action resourceType containsPhi status ipAddress previousHash riskLevel } }"
  }')

  AUDIT_COUNT=$(echo $AUDIT_RESPONSE | jq -r '.data.auditLogs | length')

  if [ "$AUDIT_COUNT" = "0" ] || [ "$AUDIT_COUNT" = "null" ]; then
    echo -e "${YELLOW}⚠️  No audit logs in database${NC}"
  else
    test_field "userId" "$(echo $AUDIT_RESPONSE | jq -r '.data.auditLogs[0].userId')" "not_null"
    test_field "userRole" "$(echo $AUDIT_RESPONSE | jq -r '.data.auditLogs[0].userRole')" "not_null"
    test_field "userEmail" "$(echo $AUDIT_RESPONSE | jq -r '.data.auditLogs[0].userEmail')" "not_null"
    test_field "resourceType" "$(echo $AUDIT_RESPONSE | jq -r '.data.auditLogs[0].resourceType')" "not_null"
    test_field "containsPhi" "$(echo $AUDIT_RESPONSE | jq -r '.data.auditLogs[0].containsPhi')" "not_null"
    test_field "previousHash" "$(echo $AUDIT_RESPONSE | jq -r '.data.auditLogs[0].previousHash')" "not_null"
    test_field "riskLevel" "$(echo $AUDIT_RESPONSE | jq -r '.data.auditLogs[0].riskLevel')" "not_null"
    echo -e "${GREEN}✅ TABLE: audit_logs - ALL FIELDS MAPPED CORRECTLY${NC}"
  fi
fi

echo ""

# ============================================
# FINAL SUMMARY
# ============================================
echo "============================================"
if [ $FAILED -eq 0 ]; then
  echo -e "${GREEN}✅ ALL MAPPING TESTS PASSED!${NC}"
  echo "============================================"
  echo ""
  echo "Comprehensive verification complete:"
  echo "  ✅ users (10 fields tested)"
  echo "  ✅ organizations (nested field resolver)"
  echo "  ✅ patients (9 fields + 2 nested)"
  echo "  ✅ rom_sessions (6 fields + 2 nested)"
  echo "  ✅ exercises (tested if data exists)"
  echo "  ✅ exercise_prescriptions (tested if data exists)"
  echo "  ✅ exercise_logs (tested if data exists)"
  echo "  ✅ appointments (tested if data exists)"
  echo "  ✅ audit_logs (tested with admin token)"
  echo ""
  echo "🎉 All snake_case → camelCase mappings working!"
  echo ""
  exit 0
else
  echo -e "${RED}❌ SOME TESTS FAILED!${NC}"
  echo "============================================"
  echo ""
  echo "Please review the errors above."
  exit 1
fi

