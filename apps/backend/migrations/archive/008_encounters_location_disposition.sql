-- ============================================================================
-- Migration 008: Encounters Enhancement - Location & Discharge Disposition
-- Date: 2025-11-09
-- Description: Add facility/location information and discharge disposition
--
-- USCDI v3 Data Classes:
--   - Data Class #7: Facility Information
--   - Data Class #5: Encounter Information (Discharge Disposition)
--
-- US Core Profiles:
--   - US Core Location Profile
--   - US Core Encounter Profile (serviceType, location, hospitalization.dischargeDisposition)
--
-- Reference: apps/backend/migrations/006_fhir_baseline.sql (encounters table)
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: CREATE LOCATIONS TABLE (FACILITY INFORMATION)
-- ============================================================================
-- USCDI v3 Data Class #7: Facility Information
-- US Core Profile: US Core Location Profile
-- FHIR Resource: Location

CREATE TABLE IF NOT EXISTS locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Facility identification (USCDI Required)
  name VARCHAR(255) NOT NULL, -- Facility name (e.g., "Main Physical Therapy Clinic")
  identifier_system VARCHAR(255), -- e.g., "http://hl7.org/fhir/sid/us-npi"
  identifier_value VARCHAR(100), -- NPI or other facility identifier

  -- Facility type
  location_type VARCHAR(100), -- 'clinic', 'hospital', 'home', 'telehealth'
  location_type_code VARCHAR(50), -- ValueSet: v3-ServiceDeliveryLocationRoleType

  -- Physical address (USCDI Required)
  address_line_1 VARCHAR(255),
  address_line_2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50), -- USPS 2-letter state codes
  zip_code VARCHAR(10),
  country VARCHAR(2) DEFAULT 'US', -- ISO 3166-1 alpha-2

  -- Contact information (USCDI Required)
  phone VARCHAR(20),
  email VARCHAR(255),
  fax VARCHAR(20),

  -- Status and availability
  status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'suspended', 'inactive'
  is_primary BOOLEAN DEFAULT false, -- Primary clinic location for organization

  -- Operating hours (JSON for flexibility)
  -- Example: {"monday": {"open": "08:00", "close": "17:00"}, ...}
  operating_hours JSONB,

  -- Accessibility features
  accessibility_features TEXT[], -- ['wheelchair-accessible', 'parking-available', 'elevator', etc.]

  -- Managing organization (for multi-location organizations)
  managing_organization_name VARCHAR(255),

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id),
  updated_by UUID REFERENCES users(id),

  CONSTRAINT fk_location_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT check_location_status CHECK (status IN ('active', 'suspended', 'inactive'))
);

CREATE INDEX idx_locations_organization ON locations(organization_id);
CREATE INDEX idx_locations_status ON locations(status);
CREATE INDEX idx_locations_is_primary ON locations(organization_id, is_primary) WHERE is_primary = true;

COMMENT ON TABLE locations IS 'Healthcare facility/location information. USCDI v3 Data Class #7 (Facility Information). US Core Location Profile. Represents physical places where services are provided.';
COMMENT ON COLUMN locations.name IS 'Facility name. USCDI v3 required. FHIR: Location.name';
COMMENT ON COLUMN locations.identifier_value IS 'Facility identifier (NPI, etc). USCDI v3 required. FHIR: Location.identifier';
COMMENT ON COLUMN locations.address_line_1 IS 'Facility address. USCDI v3 required. FHIR: Location.address';
COMMENT ON COLUMN locations.phone IS 'Facility contact phone. USCDI v3 required. FHIR: Location.telecom';
COMMENT ON COLUMN locations.location_type IS 'Type of facility. FHIR: Location.type';
COMMENT ON COLUMN locations.status IS 'Location operational status. FHIR: Location.status';
COMMENT ON COLUMN locations.is_primary IS 'Whether this is the primary location for the organization';
COMMENT ON COLUMN locations.operating_hours IS 'Operating hours by day of week. FHIR: Location.hoursOfOperation';

-- ============================================================================
-- STEP 2: ADD LOCATION REFERENCE TO ENCOUNTERS
-- ============================================================================
-- USCDI v3 Data Class #5: Encounter Information
-- US Core Profile: US Core Encounter Profile
-- FHIR: Encounter.location

ALTER TABLE encounters
  ADD COLUMN IF NOT EXISTS location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS service_type VARCHAR(100); -- Type of service provided (PT, OT, etc.)

CREATE INDEX IF NOT EXISTS idx_encounters_location ON encounters(location_id);

COMMENT ON COLUMN encounters.location_id IS 'Where the encounter occurred. USCDI v3. FHIR: Encounter.location.location (Reference to Location)';
COMMENT ON COLUMN encounters.service_type IS 'Type of service provided. FHIR: Encounter.serviceType (e.g., Physical Therapy, Occupational Therapy)';

-- ============================================================================
-- STEP 3: ADD DISCHARGE DISPOSITION TO ENCOUNTERS
-- ============================================================================
-- USCDI v3 Data Class #5: Encounter Information (Discharge Disposition)
-- US Core Profile: US Core Encounter Profile
-- FHIR: Encounter.hospitalization.dischargeDisposition

ALTER TABLE encounters
  ADD COLUMN IF NOT EXISTS discharge_disposition VARCHAR(100),
  ADD COLUMN IF NOT EXISTS discharge_disposition_code VARCHAR(50); -- ValueSet: NUBC Discharge Disposition

COMMENT ON COLUMN encounters.discharge_disposition IS 'Discharge disposition (where patient went after encounter). USCDI v3 required. FHIR: Encounter.hospitalization.dischargeDisposition.text';
COMMENT ON COLUMN encounters.discharge_disposition_code IS 'Discharge disposition code. USCDI v3 required. FHIR: Encounter.hospitalization.dischargeDisposition.coding.code (ValueSet: NUBC UB-04 Codes)';

-- ============================================================================
-- STEP 4: ADD COMMON DISCHARGE DISPOSITION VALUES (REFERENCE)
-- ============================================================================
-- Common NUBC discharge disposition codes:
-- '01' - Discharged to home or self-care (routine discharge)
-- '02' - Discharged/transferred to other short term hospital
-- '03' - Discharged/transferred to skilled nursing facility (SNF)
-- '04' - Discharged/transferred to intermediate care facility (ICF)
-- '05' - Discharged/transferred to another type of institution
-- '06' - Discharged/transferred to home care of organized home health service
-- '07' - Left against medical advice or discontinued care
-- '20' - Expired (died)
-- '30' - Still a patient
-- '43' - Discharged/transferred to federal hospital
-- '50' - Hospice - home
-- '51' - Hospice - medical facility

-- No default values inserted; values will be set by application logic

-- ============================================================================
-- STEP 5: CREATE DEFAULT LOCATION FOR EXISTING ENCOUNTERS
-- ============================================================================
-- For each organization, create a default "Primary Clinic" location
-- and associate existing encounters with it

DO $$
DECLARE
  org_record RECORD;
  new_location_id UUID;
BEGIN
  FOR org_record IN
    SELECT DISTINCT organization_id FROM encounters WHERE location_id IS NULL
  LOOP
    -- Create default location for this organization
    INSERT INTO locations (
      organization_id,
      name,
      location_type,
      status,
      is_primary
    )
    VALUES (
      org_record.organization_id,
      'Primary Clinic',
      'clinic',
      'active',
      true
    )
    RETURNING id INTO new_location_id;

    -- Update encounters to reference this location
    UPDATE encounters
    SET location_id = new_location_id
    WHERE organization_id = org_record.organization_id
      AND location_id IS NULL;

    RAISE NOTICE 'Migration 008: Created default location for organization % (location_id: %)',
      org_record.organization_id, new_location_id;
  END LOOP;
END $$;

-- ============================================================================
-- STEP 6: UPDATE ENCOUNTERS TABLE COMMENT
-- ============================================================================

COMMENT ON TABLE encounters IS 'Clinical encounters/visits. USCDI v3 Data Class #5 (Encounter Information). US Core Encounter Profile. Includes SOAP notes, encounter type, service type, location, discharge disposition, and timing information.';

-- ============================================================================
-- STEP 7: VERIFICATION
-- ============================================================================

DO $$
DECLARE
  missing_columns TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Check that locations table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'locations') THEN
    RAISE EXCEPTION 'Migration 008 failed: locations table not created';
  END IF;

  -- Check that location_id column was added to encounters
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'encounters' AND column_name = 'location_id') THEN
    missing_columns := array_append(missing_columns, 'encounters.location_id');
  END IF;

  -- Check that discharge_disposition column was added
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'encounters' AND column_name = 'discharge_disposition') THEN
    missing_columns := array_append(missing_columns, 'encounters.discharge_disposition');
  END IF;

  IF array_length(missing_columns, 1) > 0 THEN
    RAISE EXCEPTION 'Migration 008 failed: Missing columns: %', array_to_string(missing_columns, ', ');
  END IF;

  RAISE NOTICE 'Migration 008 verification: Locations table created, encounters enhanced with location and discharge disposition';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 008
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Create LocationTypes (apps/backend/src/domains/locations/locations.types.ts)
--    - LocationEntity, LocationDbRow, CreateLocationInput, UpdateLocationInput
-- 2. Create LocationRepository (apps/backend/src/domains/locations/locations.repository.ts)
--    - Extends BaseRepository
--    - Methods: findByOrganization(), findPrimary(), create(), update()
-- 3. Create LocationSchema (apps/backend/src/domains/locations/locations.schema.ts)
--    - GraphQL type definitions for Location
-- 4. Create LocationResolvers (apps/backend/src/domains/locations/locations.resolvers.ts)
--    - Queries: location(id), locations(organizationId)
--    - Mutations: createLocation, updateLocation, deleteLocation
-- 5. Update EncountersTypes to include location and discharge disposition
-- 6. Update EncountersRepository mapToEntity() to include new fields
-- 7. Update GraphQL schema to include Location type and encounter fields
-- 8. Create Zod validation schemas for location operations
-- 9. Update frontend:
--    - LocationsModal for managing clinic locations
--    - Update EncounterModal to select location and discharge disposition
--    - Add LocationsPage to view/manage all clinic locations
