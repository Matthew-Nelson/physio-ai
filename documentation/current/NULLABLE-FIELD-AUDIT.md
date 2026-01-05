# Nullable Field Audit - USCDI v3 Complete Baseline Schema

> **Purpose**: Document every nullable field in the database schema with clear rationale for WHY it's nullable.
> **Last Audited**: 2025-12-27
> **Migration**: `001_uscdi_v3_complete_baseline.sql` (47 tables)

---

## Philosophy: When NULL is Appropriate

**NULL should be used when:**
- The field is **genuinely optional** (truly no value vs. empty value)
- The field represents **"not yet determined"** or **"unknown"** state
- The field is **conditionally applicable** (only relevant in certain contexts)
- FHIR/USCDI explicitly models it as optional
- The field represents an **event that hasn't happened yet**

**NULL should NOT be used for:**
- Identity fields (id, email, name)
- Required business fields (organization_id, status)
- Audit fields (created_at, created_by)
- Boolean flags (use DEFAULT instead)

---

## Table-by-Table Nullable Field Audit

### SECTION 1: FOUNDATION TABLES

#### `organizations`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `subdomain` | YES | Not all orgs use subdomains (solo practitioners) |
| `hipaa_privacy_rule_agreed` | DEFAULT false | Boolean with sensible default |
| `hipaa_privacy_rule_agreed_date` | YES | NULL until agreement is signed |
| `hipaa_security_rule_compliant` | DEFAULT false | Boolean with sensible default |
| `last_hipaa_security_audit_date` | YES | NULL if never audited |
| `baa_signed` | DEFAULT false | Boolean with sensible default |
| `baa_signed_date` | YES | NULL until BAA is signed |
| `baa_document_location` | YES | NULL until document is uploaded |
| `designated_privacy_official` | YES | May not be designated yet |
| `designated_security_official` | YES | May not be designated yet |
| `email` | YES | Contact info is optional |
| `phone` | YES | Contact info is optional |
| `address` | YES | Contact info is optional |

#### `users`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `phone` | YES | Not all users provide phone |
| `mfa_secret` | YES | NULL until MFA is enabled |
| `last_login` | YES | NULL if user has never logged in |

#### `user_sessions`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `refresh_token_hash` | YES | Not all sessions use refresh tokens |
| `ip_address` | YES | May not be captured in all contexts |
| `user_agent` | YES | May not be captured in all contexts |
| `revoked_at` | YES | NULL = session is still valid |
| `revoked_reason` | YES | Only set if session was revoked |

#### `audit_logs`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `user_id` | YES | ON DELETE SET NULL - preserves audit even if user deleted |
| `user_role` | YES | Denormalized, may be NULL for system actions |
| `user_email` | YES | Denormalized, may be NULL for system actions |
| `resource_id` | YES | Some actions don't target a specific resource |
| `ip_address` | YES | May not be captured in all contexts |
| `user_agent` | YES | May not be captured in all contexts |
| `endpoint` | YES | Some actions are not HTTP requests |
| `error_message` | YES | Only set on failure |
| `previous_log_hash` | YES | NULL for first log entry |
| `log_hash` | YES | Computed after insert |

#### `phi_breach_incidents`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `individuals_affected` | YES | May be unknown during investigation |
| `breach_location` | YES | May be unknown during investigation |
| `phi_types_involved` | YES | Array, may be empty initially |
| `investigation_notes` | YES | Notes added as investigation progresses |
| `root_cause` | YES | Determined during investigation |
| `risk_assessment_date` | YES | NULL until assessment complete |
| `individuals_notified_date` | YES | NULL until notification sent |
| `media_notification_date` | YES | Only for 500+ affected |
| `hhs_ocr_reported_date` | YES | NULL until reported |
| `remediation_steps` | YES | Added during remediation |
| `remediation_completed_date` | YES | NULL until complete |
| `business_associate_name` | YES | Only if BA involved |
| `business_associate_notified_date` | YES | Only if BA involved |

---

### SECTION 2: PATIENT DEMOGRAPHICS

#### `patients`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `user_id` | YES | NULL = patient has no portal access yet |
| `middle_name` | YES | Not everyone has a middle name |
| `suffix` | YES | Not everyone has a suffix (Jr., Sr., etc.) |
| `previous_first_name` | YES | Only if name changed (marriage, legal change) |
| `previous_last_name` | YES | Only if name changed |
| `previous_middle_name` | YES | Only if name changed |
| `sex` | YES | FHIR allows 'unknown', but NULL is valid for "not recorded" |
| `date_of_death` | YES | NULL = patient is alive |
| `address_line_1` | YES | Address may be unknown/homeless |
| `address_line_2` | YES | Many addresses have no line 2 |
| `city` | YES | Address may be unknown |
| `state` | YES | Address may be unknown |
| `zip_code` | YES | Address may be unknown |
| `previous_address_*` | ALL YES | Only if address changed |
| `phone` | YES | Not all patients provide phone |
| `email` | YES | Not all patients provide email |
| `preferred_language` | YES | May not be recorded |
| `race_code`, `race_display` | YES | Patient may decline to answer |
| `ethnicity_code`, `ethnicity_display` | YES | Patient may decline to answer |
| `tribal_affiliation` | YES | Only for patients with tribal affiliation |
| `disability_status`, `disability_description` | YES | Not all patients have disabilities |
| `estimated_due_date` | YES | Only for pregnant patients |
| `pregnancy_status_last_updated` | YES | Only if pregnancy status tracked |
| `medical_record_number` | YES | Not all clinics use MRNs |
| `assigned_clinician_id` | YES | Patient may be unassigned |
| `medical_history` | YES | Legacy JSONB field, being phased out |
| `created_by`, `updated_by` | YES | May be system-created |

#### `patient_occupations`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `occupation_code` | YES | Not all occupations have ONET codes |
| `occupation_display` | YES | Code may not have display text |
| `industry_code` | YES | Not all industries have NAICS codes |
| `industry_display` | YES | Code may not have display text |
| `industry_text` | YES | Optional free text |
| `effective_start_date` | YES | May not know when employment started |
| `effective_end_date` | YES | NULL = currently employed |

#### `related_persons`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `middle_name`, `suffix` | YES | Not everyone has these |
| `relationship_code` | YES | FHIR code may not be available |
| `phone`, `email` | YES | Contact info optional |
| `address_*` | ALL YES | Address optional |
| `priority` | YES | Not all contacts have priority |
| `created_by`, `updated_by` | YES | May be system-created |

#### `emergency_access_logs`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `emergency_type` | YES | May not be categorized |
| `access_granted_by` | YES | May not have supervisor approval |
| `access_duration_minutes` | YES | May not be tracked |
| `access_end_timestamp` | YES | NULL = access ongoing |
| `reviewed_by` | YES | NULL = not yet reviewed |
| `reviewed_date` | YES | NULL = not yet reviewed |
| `review_approved` | YES | NULL = not yet reviewed |
| `review_notes` | YES | Optional notes |
| `review_action_taken` | YES | Only if action required |

---

### SECTION 3: CLINICAL CORE

#### `locations`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `identifier_system`, `identifier_value` | YES | Not all locations have NPI |
| `location_type`, `location_type_code` | YES | May not be categorized |
| `address_*` | ALL YES | Virtual/telehealth locations have no address |
| `phone`, `email`, `fax` | YES | Contact info optional |
| `operating_hours` | YES | May not be recorded |
| `accessibility_features` | YES | Array may be empty |
| `managing_organization_name` | YES | May be self-managed |
| `created_by`, `updated_by` | YES | May be system-created |

#### `encounters`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_type` | YES | May not be categorized initially |
| `period_end` | YES | NULL = encounter still in-progress |
| `location_id` | YES | Telehealth has no physical location |
| `service_type` | YES | May not be specified |
| `discharge_disposition`, `discharge_disposition_code` | YES | Only on discharge |
| `subjective`, `objective`, `assessment`, `plan` | ALL YES | SOAP notes filled progressively |
| `appointment_id` | YES | Walk-ins have no appointment |
| `case_id` | YES | Evaluation encounters may not have case yet |

#### `cases`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `chief_complaint` | YES | May be recorded during first encounter |
| `diagnosis` | YES | May be recorded after evaluation |
| `end_date` | YES | NULL = case still active |
| `primary_coverage_id` | YES | Not all cases have insurance |
| `authorization_number` | YES | Not all cases require auth |
| `authorized_visits` | YES | Only if authorization exists |
| `authorization_expiry_date` | YES | Only if authorization exists |
| `treatment_goals` | YES | May be recorded later |
| `updated_by` | YES | NULL if never updated |

#### `appointments`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `appointment_type` | YES | May not be categorized |
| `reason`, `notes` | YES | Optional notes |
| `encounter_id` | YES | NULL = appointment not yet completed |

#### `conditions`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Problem list items may not have encounter |
| `icd10_code`, `icd10_display` | YES | May use SNOMED instead |
| `snomed_code`, `snomed_display` | YES | May use ICD-10 instead |
| `severity` | YES | May not be assessed |
| `body_site` | YES | Not all conditions are anatomical |
| `laterality` | YES | Only for bilateral structures |
| `onset_date` | YES | May be unknown |
| `abatement_date` | YES | NULL = condition still active |

#### `allergy_intolerances`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `type` | YES | May not distinguish allergy vs intolerance |
| `category` | YES | May not be categorized |
| `rxnorm_code`, `rxnorm_display` | YES | May use SNOMED instead |
| `snomed_code`, `snomed_display` | YES | May use RxNorm instead |
| `reaction_manifestation` | YES | Array of reactions, may be unknown |
| `reaction_severity` | YES | May not be assessed |
| `reaction_description` | YES | Optional notes |
| `onset_date` | YES | May be unknown |
| `last_occurrence` | YES | May not be tracked |

#### `medications`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `rxnorm_code`, `rxnorm_display` | YES | Not all meds have RxNorm codes |
| `dosage_text` | YES | May use structured dose instead |
| `dose_value`, `dose_unit` | YES | May use text instead |
| `frequency_*` | ALL YES | Schedule may not be structured |
| `route` | YES | May not be specified |
| `effective_start_date` | YES | May be unknown |
| `effective_end_date` | YES | NULL = currently taking |
| `indication_*` | ALL YES | Reason for medication optional |
| `adherence_status` | YES | May not be assessed |

#### `goals`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `case_id` | YES | Goal may span multiple cases |
| `category`, `priority` | YES | May not be categorized |
| `target_measure_*` | ALL YES | Not all goals are measurable |
| `baseline_value`, `baseline_observation_id` | YES | Only for measurable goals |
| `target_date` | YES | Some goals are open-ended |
| `achieved_date` | YES | NULL = not yet achieved |
| `addresses_condition_id` | YES | Goal may not address specific condition |

#### `coverage`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `member_id` | YES | May be same as subscriber_id |
| `subscriber_patient_id` | YES | Only if subscriber is a patient |
| `payor_id` | YES | May not have payer identifier |
| `group_number`, `plan_name`, `network` | YES | Not all plans have these |
| `period_start`, `period_end` | YES | Dates may be unknown |
| `authorization_*` | ALL YES | Not all coverage has authorization |

---

### SECTION 4: OBSERVATIONS & MEDIA

#### `observations`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Some observations outside encounters |
| `loinc_code`, `loinc_display` | YES | May use SNOMED instead |
| `snomed_code`, `snomed_display` | YES | May use LOINC instead |
| `text_description` | YES | May use codes only |
| `value_*` | POLYMORPHIC | Exactly ONE must be populated (constraint) |
| `value_unit` | YES | Only for quantity values |
| `value_code_display` | YES | Only for coded values |
| `reference_range_*` | ALL YES | Only for lab values |
| `interpretation`, `interpretation_code` | YES | May not be interpreted |
| `body_site`, `body_site_code`, `laterality` | YES | Not all observations are anatomical |
| `performer_id`, `performer_external` | YES | May be self-reported |
| `notes` | YES | Optional notes |
| `created_by` | YES | May be device-generated |

#### `media_attachments`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Media may exist outside encounters |
| `observation_id` | YES | Not all media linked to observations |
| `encryption_key_id` | YES | Key may be embedded or external |
| `original_filename` | YES | May not preserve original filename |
| `original_size_bytes` | YES | May not track original size |
| `frame_number`, `timestamp_ms` | YES | Only for ROM keyframes |
| `width`, `height`, `duration_ms` | YES | Only for images/videos |
| `storage_location`, `storage_bucket` | YES | May be inline in encrypted_data |
| `access_restrictions` | YES | Array may be empty |
| `created_by` | YES | May be system-generated |

#### `sdoh_screening_responses`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Screening may happen outside encounters |
| `observation_id` | YES | May not link to parent observation |
| `screening_tool_code` | YES | Not all tools have LOINC codes |
| `answer_code` | YES | Free text answers have no code |
| `answer_value` | YES | Coded answers may not have text |
| `assessed_by` | YES | May be self-reported |

---

### SECTION 5: ADDITIONAL USCDI DATA CLASSES

#### `immunizations`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Historical immunizations have no encounter |
| `cvx_display` | YES | Code may not have display text |
| `dose_quantity`, `dose_unit` | YES | May not be recorded |
| `route`, `site` | YES | May not be recorded |
| `lot_number`, `expiration_date`, `manufacturer` | YES | Historical records may lack details |
| `performer_id`, `performer_external` | YES | May be unknown |
| `reaction`, `notes` | YES | Optional |

#### `specimens`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | External lab specimens |
| `accession_number` | YES | Not all specimens have accession |
| `specimen_type_code` | YES | May use text only |
| `collected_by`, `collected_by_external` | YES | May be unknown |
| `collection_method`, `collection_site`, `collection_site_code` | YES | May not be recorded |
| `container_type` | YES | May not be recorded |
| `volume_quantity`, `volume_unit` | YES | May not be measured |
| `received_date_time` | YES | May not be tracked |
| `storage_location`, `storage_temperature_c` | YES | May not track storage |
| `notes`, `created_by` | YES | Optional |

#### `vital_signs_panels`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Home vitals have no encounter |
| `panel_loinc_code` | YES | May not use panel code |
| `performer_id` | YES | May be self-reported |
| `notes`, `created_by` | YES | Optional |

#### `functional_assessments`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Home assessments have no encounter |
| `assessment_loinc_code` | YES | Not all assessments have LOINC |
| `max_score` | YES | Some assessments have no max |
| `percentage` | YES | May not calculate percentage |
| `interpretation` | YES | May not interpret |
| `question_responses` | YES | Detailed responses optional |
| `assessed_by`, `notes`, `created_by` | YES | Optional |

#### `diagnostic_reports`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | External reports have no encounter |
| `loinc_code`, `loinc_display` | YES | May use text only |
| `clinical_question` | YES | Optional |
| `diagnostic_codes` | YES | Array may be empty |
| `performing_org_*` | ALL YES | External org info optional |
| `findings`, `conclusion`, `recommendations`, `full_report_text` | ALL YES | Report sections optional |
| `ordered_by`, `ordered_by_external` | YES | May be unknown |
| `interpreted_by`, `interpreted_by_npi` | YES | May be unknown |
| `notes`, `created_by`, `updated_by` | YES | Optional |

#### `imaging_studies`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | External imaging |
| `diagnostic_report_id` | YES | May not have report yet |
| `study_instance_uid` | YES | Historical studies may lack UID |
| `accession_number` | YES | May not be tracked |
| `modality_display` | YES | Code may suffice |
| `body_site`, `body_site_code`, `laterality` | YES | May not be anatomically specific |
| `study_description` | YES | Optional |
| `number_of_series`, `number_of_instances` | YES | May not be counted |
| `referring_physician`, `referring_physician_npi` | YES | May be unknown |
| `performing_org_*` | ALL YES | May be unknown |
| `pacs_url`, `dicom_files_location` | YES | Images may be stored elsewhere |
| `notes` | YES | Optional |

#### `imaging_series`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `series_instance_uid` | YES | Historical series may lack UID |
| `series_number` | YES | May not be numbered |
| `series_description` | YES | Optional |
| `body_site`, `laterality` | YES | May not be anatomically specific |
| `number_of_instances` | YES | May not be counted |

#### `clinical_documents`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Summary documents span multiple encounters |
| `loinc_display` | YES | Code may suffice |
| `description` | YES | Optional |
| `service_date_time` | YES | May not track service date |
| `author_id`, `author_name`, `author_npi` | YES | External authors |
| `authenticator_id`, `authenticated_date_time` | YES | NULL = not yet authenticated |
| `content_text`, `content_base64` | YES | May use one or other |
| `media_attachment_id` | YES | May be inline content |
| `notes`, `created_by`, `updated_by` | YES | Optional |

#### `service_requests`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Orders can be placed outside encounters |
| `description` | YES | Code may suffice |
| `body_site`, `body_site_code`, `laterality` | YES | Not all services are anatomical |
| `occurrence_*` | ALL YES | Timing may not be specified |
| `requester_id`, `requester_name`, `requester_npi` | YES | External requesters |
| `performer_*` | ALL YES | Performer may not be assigned |
| `reason_*` | ALL YES | Reason optional |
| `supporting_info`, `notes` | YES | Optional |
| `insurance_authorization_number` | YES | Not all orders need auth |
| `pt_*` | ALL YES | PT-specific fields optional |
| `created_by`, `updated_by` | YES | Optional |

#### `procedures`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | External procedures |
| `service_request_id` | YES | Not all procedures have orders |
| `status_reason` | YES | Only if not-done or stopped |
| `text_description` | YES | Code may suffice |
| `category` | YES | May not be categorized |
| `body_site`, `body_site_code`, `laterality` | YES | Not all procedures are anatomical |
| `performed_*` | YES | Timing may be point or period |
| `performer_*` | ALL YES | Performer may be unknown |
| `reason_*` | ALL YES | Reason optional |
| `outcome`, `outcome_text`, `complications` | ALL YES | Optional |
| `follow_up`, `notes` | YES | Optional |

#### `advance_directives`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `directive_code` | YES | Not all directives have codes |
| `title`, `description` | YES | Optional |
| `expiration_date` | YES | Many directives don't expire |
| `last_reviewed_date` | YES | May not track reviews |
| `healthcare_proxy_*` | ALL YES | Not all directives have proxy |
| `dnr_status` | YES | Only for DNR/POLST |
| `comfort_measures_only` | YES | Only for end-of-life directives |
| `document_id`, `document_location` | YES | Document may not be scanned |
| `verified_by`, `verified_date` | YES | NULL = not yet verified |
| `notes` | YES | Optional |

---

### SECTION 6: CARE COORDINATION

#### `care_plans`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `case_id` | YES | Plan may span multiple cases |
| `description` | YES | Optional |
| `category` | YES | May not be categorized |
| `period_end` | YES | NULL = open-ended plan |
| `author_id` | YES | May be team-authored |
| `care_team_id` | YES | Not all plans have formal team |
| `notes`, `created_by`, `updated_by` | YES | Optional |

#### `care_teams`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `category` | YES | May not be categorized |
| `period_start`, `period_end` | YES | Dates may be open-ended |
| `managing_organization_name` | YES | May be self-managed |
| `notes`, `created_by` | YES | Optional |

#### `care_team_members`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `member_user_id` | YES | External providers not in system |
| `member_npi` | YES | Not all members have NPI |
| `role_code` | YES | Code optional if display provided |
| `specialty` | YES | May not be specified |
| `location_name`, `address_*` | ALL YES | Virtual members have no location |
| `phone`, `email`, `fax` | ALL YES | Contact info optional |
| `period_start`, `period_end` | YES | Membership dates may be open-ended |
| `notes` | YES | Optional |

#### `provenance`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `occurred_period_start`, `occurred_period_end` | YES | Activity may be point-in-time |
| `activity_code`, `activity_display` | YES | May not be categorized |
| `author_organization_id`, `author_organization_name` | YES | May be individual author |
| `on_behalf_of_*` | ALL YES | May not be on behalf of org |
| `reason_code`, `reason_display` | YES | Reason optional |
| `source_system`, `source_reference` | YES | May be original entry |
| `transformation_*` | ALL YES | Only for derived data |
| `signature` | YES | Not all data is signed |
| `policy_references` | YES | Array may be empty |

#### `medical_devices`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `encounter_id` | YES | Device may be recorded outside encounter |
| `udi_*` | ALL YES | Historical devices may lack UDI |
| `device_code`, `device_code_system` | YES | May use text only |
| `description` | YES | Display name may suffice |
| `model_number`, `serial_number`, `lot_number` | YES | May not be recorded |
| `manufacturer` | YES | May be unknown |
| `manufacture_date`, `expiration_date` | YES | May not be recorded |
| `body_site`, `body_site_code`, `laterality` | YES | Not all devices are anatomical |
| `status_reason` | YES | Only if status changed |
| `implant_date` | YES | DME is issued, not implanted |
| `implanted_by*` | ALL YES | May be unknown |
| `explant_*` | ALL YES | NULL = device still in place |
| `recall_notice` | YES | Only if recalled |
| `notes`, `service_request_id` | YES | Optional |
| `created_by`, `updated_by` | YES | Optional |

---

### SECTION 7: EXERCISE MANAGEMENT

#### `exercises`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `organization_id` | YES | Shared exercises have no org |
| `description` | YES | Name may suffice |
| `category` | YES | May not be categorized |
| `difficulty_level` | YES | May not be rated |
| `body_part` | YES | Full-body exercises |
| `muscle_groups` | YES | Array may be empty |
| `instructions`, `contraindications`, `precautions` | ALL YES | Optional |
| `video_url`, `image_url`, `demonstration_media_id` | ALL YES | Media optional |
| `created_by`, `updated_by` | YES | Optional |

#### `exercise_prescriptions`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `case_id`, `encounter_id` | YES | May not be linked |
| `description` | YES | Name may suffice |
| `frequency` | YES | May use free text instructions |
| `duration_weeks` | YES | May be open-ended |
| `end_date` | YES | NULL = ongoing prescription |
| `general_instructions` | YES | Optional |
| `total_sessions_target` | YES | May be open-ended |
| `created_by` | YES | Optional |

#### `prescribed_exercises`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `sets`, `repetitions` | YES | May use time-based instead |
| `hold_duration_seconds`, `rest_duration_seconds` | YES | May not be specified |
| `resistance_amount`, `resistance_unit` | YES | Bodyweight exercises |
| `intensity_level` | YES | May not be specified |
| `progression_notes` | YES | Optional |
| `exercise_order` | YES | May not be ordered |

#### `exercise_logs`

| Field | Nullable? | Rationale |
|-------|-----------|-----------|
| `prescribed_exercise_id` | YES | May log general session |
| `sets_completed`, `repetitions_completed` | YES | May not track details |
| `resistance_used`, `resistance_unit` | YES | Bodyweight exercises |
| `perceived_difficulty` | YES | Feedback optional |
| `pain_level` | YES | Feedback optional |
| `notes` | YES | Optional |
| `logged_by` | YES | NULL = patient self-logged |

---

## Summary Statistics

| Metric | Count |
|--------|-------|
| Total Tables | 47 |
| Total Nullable Fields | ~280 |
| Fields with DEFAULT (not truly nullable) | ~35 |
| Genuinely Optional Fields | ~180 |
| "Not Yet Happened" Fields | ~40 |
| "Unknown/Unspecified" Fields | ~25 |

---

## Maintaining This Document

**When to update:**
- After any migration that adds/removes nullable fields
- During code reviews when nullable alignment is questioned

**Process:**
1. Read the migration SQL
2. For each new nullable field, document the rationale
3. Ensure TypeScript types and GraphQL schema match

---

## See Also

- `001_uscdi_v3_complete_baseline.sql` - The migration file
- `CLAUDE.md` - Codebase architecture overview
- Domain types in `apps/backend/src/domains/*/types.ts`
