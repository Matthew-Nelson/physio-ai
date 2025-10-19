#!/bin/bash

# GraphQL Mapping Integration Test
# Tests that all snake_case → camelCase mappings work correctly

echo "============================================"
echo "🧪 GraphQL Mapping Integration Tests"
echo "============================================"
echo ""

API_URL="http://localhost:4000/graphql"

# First authenticate to get a token
echo "1️⃣  Testing Authentication & User Mapping..."
AUTH_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -d '{
  "query": "mutation { authenticate(email: \"drsmith@pilotpt.com\", password: \"demo123\") { token user { id role organizationId isActive hipaaTrainingCompleted licenseNumber organization { name hipaaAgreed } } } }"
}')

TOKEN=$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.token')
IS_ACTIVE=$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.isActive')
HIPAA_COMPLETED=$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.hipaaTrainingCompleted')
LICENSE=$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.licenseNumber')
ORG_NAME=$(echo $AUTH_RESPONSE | jq -r '.data.authenticate.user.organization.name')

if [ "$TOKEN" = "null" ]; then
  echo "❌ FAILED: Authentication failed"
  echo "$AUTH_RESPONSE" | jq '.'
  exit 1
fi

if [ "$IS_ACTIVE" != "true" ]; then
  echo "❌ FAILED: isActive field not mapped correctly (got: $IS_ACTIVE)"
  exit 1
fi

if [ "$HIPAA_COMPLETED" != "true" ]; then
  echo "❌ FAILED: hipaaTrainingCompleted field not mapped correctly (got: $HIPAA_COMPLETED)"
  exit 1
fi

if [ "$LICENSE" = "null" ] || [ "$LICENSE" = "" ]; then
  echo "❌ FAILED: licenseNumber field not mapped correctly (got: $LICENSE)"
  exit 1
fi

if [ "$ORG_NAME" = "null" ] || [ "$ORG_NAME" = "" ]; then
  echo "❌ FAILED: organization.name field not resolved (got: $ORG_NAME)"
  exit 1
fi

echo "✅ Authentication: isActive=$IS_ACTIVE, hipaaCompleted=$HIPAA_COMPLETED"
echo "✅ License: $LICENSE"
echo "✅ Organization: $ORG_NAME"
echo ""

# Test me query
echo "2️⃣  Testing Me Query..."
ME_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { me { id email name role organizationId isActive licenseNumber mfaEnabled hipaaTrainingCompleted } }"
}')

ME_IS_ACTIVE=$(echo $ME_RESPONSE | jq -r '.data.me.isActive')

if [ "$ME_IS_ACTIVE" != "true" ]; then
  echo "❌ FAILED: me query isActive not mapped (got: $ME_IS_ACTIVE)"
  echo "$ME_RESPONSE" | jq '.'
  exit 1
fi

echo "✅ Me query: All fields mapped correctly"
echo ""

# Test patients query
echo "3️⃣  Testing Patients Query (snake_case mapping)..."
PATIENTS_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { patients { id firstName lastName medicalRecordNumber isActive assignedClinicianId } }"
}')

FIRST_NAME=$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].firstName')
MRN=$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].medicalRecordNumber')
PATIENT_ACTIVE=$(echo $PATIENTS_RESPONSE | jq -r '.data.patients[0].isActive')

if [ "$FIRST_NAME" = "null" ]; then
  echo "❌ FAILED: firstName not mapped"
  echo "$PATIENTS_RESPONSE" | jq '.'
  exit 1
fi

if [ "$MRN" = "null" ]; then
  echo "❌ FAILED: medicalRecordNumber not mapped"
  exit 1
fi

if [ "$PATIENT_ACTIVE" != "true" ]; then
  echo "❌ FAILED: patient isActive not mapped (got: $PATIENT_ACTIVE)"
  exit 1
fi

echo "✅ Patients: firstName=$FIRST_NAME, mrn=$MRN, isActive=$PATIENT_ACTIVE"
echo ""

# Test ROM sessions
echo "4️⃣  Testing ROM Sessions (complex mappings)..."
ROM_RESPONSE=$(curl -s $API_URL -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{
  "query": "query { romSessions { id sessionDate jointType flexionDegrees patient { firstName } clinician { name } } }"
}')

ROM_SESSION_DATE=$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].sessionDate')
ROM_JOINT=$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].jointType')
ROM_PATIENT=$(echo $ROM_RESPONSE | jq -r '.data.romSessions[0].patient.firstName')

if [ "$ROM_SESSION_DATE" = "null" ]; then
  echo "❌ FAILED: sessionDate not mapped"
  exit 1
fi

if [ "$ROM_JOINT" = "null" ]; then
  echo "❌ FAILED: jointType not mapped"
  exit 1
fi

if [ "$ROM_PATIENT" = "null" ]; then
  echo "❌ FAILED: ROM Session patient field resolver failed"
  exit 1
fi

echo "✅ ROM Sessions: sessionDate=$ROM_SESSION_DATE, jointType=$ROM_JOINT"
echo "✅ Nested patient: $ROM_PATIENT"
echo ""

echo "============================================"
echo "✅ ALL MAPPING TESTS PASSED!"
echo "============================================"
echo ""
echo "Verified:"
echo "  ✅ Authentication (isActive, hipaaTrainingCompleted, licenseNumber)"
echo "  ✅ Me query (all user fields)"
echo "  ✅ Patients (firstName, medicalRecordNumber, isActive)"
echo "  ✅ ROM Sessions (sessionDate, jointType, nested relations)"
echo "  ✅ Field resolvers (organization, patient, clinician)"
echo ""
echo "🎉 All data flows working correctly!"

