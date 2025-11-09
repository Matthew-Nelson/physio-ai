# 20-Week Implementation Strategy
## FHIR-Aligned PT EMR with Integrated AI ROM

**Status**: APPROVED 2025-11-09
**Timeline**: 20 weeks (~5 months)
**Regulatory Deadline**: USCDI v3 compliance by December 31, 2025
**Strategic Decision**: Build Forward with Clean Slate Migration + ROM Integration

---

## Strategic Decisions Made

### 1. Clean Slate Migration (Migration 006) ✅ APPROVED
- Refactor ROM: rom_sessions → observations (generic, FHIR-aligned)
- Refactor ROM: rom_keyframes → media_attachments (generic)
- Add 9 baseline FHIR structures in single migration
- **Why NOW**: MVP phase, no production data, perfect timing

### 2. Keep ROM + Integrate Properly ✅ APPROVED
- ROM is our competitive moat (AI-powered objective measurement)
- Integration strategy: Link ROM to Encounters, Conditions, Goals
- **NOT backlogs** - ROM differentiates us from commodity PT EMRs

### 3. Keep Frontend, Refactor Incrementally ✅ APPROVED
- Current frontend works (patient management, ROM capture, auth)
- Refactor as we build baseline structures
- Strict testing discipline: 80%+ coverage for all new code
- **NOT rebuilding** - would waste 6-8 weeks with zero progress

### 4. Clinical Domain Epic Organization ✅ APPROVED
- Organize by clinical domain (Conditions, Medications, Goals)
- **NOT by technical layer** (backend, frontend, GraphQL)
- Enables regulatory compliance tracking, stakeholder communication

---

## 20-Week Roadmap

### Phase 1: Baseline EMR Foundation (Weeks 1-3)

**Goal**: Run Migration 006, implement core backend domains

#### Week 1: Database & Core Domains
- ✅ Run Migration 006 locally (FHIR Baseline Schema)
- Implement Conditions domain (repository, resolvers, tests)
- Implement Allergies domain (repository, resolvers, tests)
- **Deliverable**: Conditions + Allergies backends complete, tests passing

#### Week 2: Patient Safety Domains
- Implement Medications domain (repository, resolvers, tests)
- Implement Encounters domain (repository, resolvers, tests)
- Zod validation schemas for all domains
- **Deliverable**: 4 domains complete (Conditions, Allergies, Meds, Encounters)

#### Week 3: Goals & Coverage
- Implement Goals domain (repository, resolvers, tests)
- Implement Coverage domain (repository, resolvers, tests)
- Data migration script (cases insurance → coverage table)
- **Deliverable**: 6 domains complete, data migrated

**Phase 1 Milestones**:
- ✅ Migration 006 applied
- ✅ 6 backend domains implemented
- ✅ 150+ backend tests passing
- ✅ USCDI compliance: 38% → 56%

---

### Phase 2: Frontend Implementation (Weeks 4-10)

**Goal**: Build UI for all baseline structures with testing discipline

#### Week 4: Conditions & Allergies UI
- Problem List view with ICD-10 search
- Add Condition modal with body site, laterality
- Allergy List with HIGH CRITICALITY warnings (red banners)
- Add Allergy modal with RxNorm search, reaction manifestation
- **Deliverable**: Conditions + Allergies UIs complete
- **Testing**: 80%+ component test coverage

#### Week 5: Medications UI
- Medication List with dosage display
- Add Medication modal with RxNorm search, dosage fields
- Update patient intake forms (allergies + medications)
- **Deliverable**: Medications UI complete
- **Testing**: 80%+ component test coverage

#### Week 6-7: Encounters & SOAP Notes
- EncounterView page with tabbed interface
- SOAP Note Editor with auto-save (30-sec debounce)
- Encounter Timeline component
- Integration into patient detail page
- **Deliverable**: Encounter system UI complete
- **Testing**: 80%+ component test coverage
- **USCDI compliance**: 56% → 62%

#### Week 8: Goals UI
- Goal List Table with progress bars
- Add Goal modal with target measure, baseline/target values
- Goal Detail View with progress chart
- Integration into case creation workflow
- **Deliverable**: Goals UI complete
- **Testing**: 80%+ component test coverage

#### Week 9: Coverage UI
- Coverage List with authorization tracking
- Add Coverage modal with payer search
- Authorization progress bars (visits used/allowed)
- Expiry warnings
- Integration into case workflow
- **Deliverable**: Coverage UI complete
- **Testing**: 80%+ component test coverage
- **USCDI compliance**: 62% → 68%

#### Week 10: Functional Assessments UI (Part 1)
- ODI Questionnaire (10 questions, auto-scoring)
- LEFS Questionnaire (20 activities)
- QuickDASH Questionnaire (11 items)
- NPRS Slider (0-10 pain scale)
- **Deliverable**: Assessment forms complete
- **Testing**: 80%+ component test coverage

**Phase 2 Milestones**:
- ✅ All baseline structure UIs implemented
- ✅ 200+ frontend tests passing
- ✅ 80%+ test coverage on new code
- ✅ USCDI compliance: 68% → 75%

---

### Phase 3: ROM Integration & Advanced Features (Weeks 11-14)

**Goal**: Integrate ROM with FHIR-aligned baseline structures

#### Week 11: ROM → Observations Refactor
- Refactor ROM capture to use observations table
- Refactor ROM replay to query observations + media_attachments
- Update ROM analysis to create FHIR-compliant observation records
- Link ROM observations to encounters
- **IMPORTANT**: Implement application-level cleanup in ObservationRepository.delete() to prevent orphaned media_attachments (see migration 006 TODO comment)
- **Deliverable**: ROM integrated with new schema
- **Testing**: ROM capture/replay tests updated, passing

#### Week 12: ROM-to-Conditions & ROM-to-Goals
- Link ROM deficits to Conditions (evidence for diagnosis)
- Automatic goal progress from ROM measurements
- Goal progress service (calculates progress from observations)
- UI: Suggest creating goal when limited ROM detected
- **Deliverable**: ROM-based goal tracking functional
- **Testing**: Automatic progress calculation tests passing

#### Week 13: Functional Assessments (Part 2)
- Assessment History component (table of all assessments)
- Assessment Trending Chart (line chart showing scores over time)
- Integration with Encounters (administer during visit)
- Integration with Goals (assessment scores as goal targets)
- **Deliverable**: Complete functional assessment tracking
- **Testing**: Trending chart tests, integration tests
- **USCDI compliance**: 75% → 82%

#### Week 14: CarePlan & CareTeam
- CarePlan Editor (link goals + conditions)
- CareTeam Manager (internal/external providers with roles)
- Integration into patient detail page
- **Deliverable**: Care coordination features complete
- **Testing**: Component tests, integration tests
- **USCDI compliance**: 82% → 85%+

**Phase 3 Milestones**:
- ✅ ROM fully integrated with Encounters, Conditions, Goals
- ✅ Automatic goal progress from ROM measurements (killer feature!)
- ✅ Functional assessments with trending (competitive parity with WebPT)
- ✅ Care coordination (multi-disciplinary teams)
- ✅ USCDI compliance: **85%+** ✅

---

### Phase 4: Testing, Polish & Production Readiness (Weeks 15-20)

**Goal**: Comprehensive testing, performance optimization, beta readiness

#### Week 15-16: Integration & E2E Testing
- E2E tests: Complete patient journey (intake → evaluation → progress → discharge)
- E2E tests: Goal tracking workflow (create goal → link ROM → auto-progress → achieve)
- E2E tests: Functional assessment workflow (baseline → progress → discharge)
- Integration tests: Conditions ↔ Encounters ↔ Goals ↔ ROM
- Performance tests: API response times, UI load times, DataLoader batching
- **Deliverable**: Comprehensive test suite
- **Testing**: E2E tests covering all workflows

#### Week 17: Frontend Test Coverage Sprint
- Backfill component tests for existing components
- Integration tests for GraphQL mutations
- Accessibility tests (a11y)
- **Target**: 70%+ overall frontend coverage (up from ~2 tests currently)
- **Deliverable**: Strong test coverage across frontend

#### Week 18: Performance Optimization & Bug Fixes
- Profile API endpoints, optimize slow queries
- Add database indexes for common queries
- Optimize ROM replay rendering (Three.js performance)
- Fix bugs discovered during testing
- **Deliverable**: Production-ready performance

#### Week 19: HIPAA Compliance Audit
- Audit log completeness review (all PHI access logged?)
- Encryption verification (ROM keyframes encrypted?)
- Access control review (multi-tenancy enforced everywhere?)
- USCDI v3 compliance verification (all 85%+ data elements working?)
- **Deliverable**: HIPAA audit report, compliance verification

#### Week 20: Documentation & Beta Prep
- User documentation (clinician guides for each feature)
- API documentation (GraphQL schema docs)
- Deployment documentation (production deployment checklist)
- Beta user onboarding materials
- **Deliverable**: Production deployment ready, beta users can onboard

**Phase 4 Milestones**:
- ✅ 350+ total tests passing (backend + frontend + E2E)
- ✅ 70%+ frontend test coverage, 80%+ backend coverage
- ✅ Production-ready performance
- ✅ HIPAA compliance verified
- ✅ USCDI v3 **85%+** compliance achieved
- ✅ **8 months buffer** before Dec 2025 deadline

---

## Success Metrics

### By Week 3 (Phase 1 Complete)
- ✅ Migration 006 applied successfully
- ✅ 6 backend domains implemented (Conditions, Allergies, Meds, Encounters, Goals, Coverage)
- ✅ 150+ backend tests passing
- ✅ USCDI compliance: 38% → 56%
- ✅ Foundation ready for frontend implementation

### By Week 10 (Phase 2 Complete)
- ✅ All baseline structure UIs implemented
- ✅ 200+ frontend tests passing
- ✅ 80%+ test coverage on all new code
- ✅ USCDI compliance: 68% → 75%
- ✅ Functional baseline EMR with patient safety features (allergy warnings)

### By Week 14 (Phase 3 Complete)
- ✅ ROM integrated with Encounters, Conditions, Goals
- ✅ Automatic goal progress from ROM measurements (differentiated feature!)
- ✅ Functional assessments with trending (ODI, LEFS, QuickDASH, NPRS)
- ✅ Care coordination (CarePlan, CareTeam)
- ✅ USCDI compliance: **85%+** 🎯
- ✅ Competitive parity with WebPT + differentiated with AI ROM

### By Week 20 (Phase 4 Complete)
- ✅ Production-ready, USCDI-compliant PT EMR
- ✅ Differentiated with integrated AI ROM analysis
- ✅ 350+ tests (backend + frontend + E2E)
- ✅ 70%+ frontend coverage, 80%+ backend coverage
- ✅ HIPAA compliance verified
- ✅ Beta users ready to onboard
- ✅ **8 months buffer** before USCDI deadline (Dec 31, 2025)

---

## Epic Execution Plan

**7 Epics** (clinical domain organization):

1. **Encounters - Clinical Documentation System** (P0, Weeks 6-7, 14 stories)
2. **Conditions - Problem List & Diagnosis Tracking** (P0, Week 4, 5 stories)
3. **Allergies & Medications - Patient Safety** (P0, Weeks 4-5, 7 stories)
4. **Goals - Treatment Goal Tracking** (P1, Week 8, 6 stories)
5. **Coverage - Insurance Information** (P1, Week 9, 6 stories)
6. **Functional Assessments - Outcome Measures** (P1, Weeks 10 & 13, 7 stories)
7. **CarePlan & CareTeam - Care Coordination** (P2, Week 14, 4 stories)

**Total Stories**: ~49 stories across 7 epics

---

## Risk Mitigation

### Risk 1: Migration 006 Fails in Testing
**Mitigation**: Backup strategy in migration, comprehensive testing locally before production
**Rollback**: Restore from backup tables (rom_sessions_backup_20251109)

### Risk 2: ROM Integration Breaks Existing Functionality
**Mitigation**: Feature flags during transition (dual-write to old + new schema)
**Testing**: Comprehensive E2E tests for ROM capture/replay before removing old code

### Risk 3: Testing Sprint Takes Longer (Week 15-17)
**Mitigation**: Start writing tests alongside implementation (not batched at end)
**Buffer**: Built-in 8-month buffer before USCDI deadline

### Risk 4: Clinician Feedback Requires Changes
**Mitigation**: Story 1 of Encounters Epic validates mental model early
**Adaptation**: Agile - can adjust based on feedback without derailing timeline

### Risk 5: USCDI Compliance Verification Issues
**Mitigation**: Track compliance incrementally (38% → 56% → 68% → 75% → 85%)
**Checkpoints**: Verify at each phase, not just at end

---

## What Success Looks Like (Week 20)

**Product**:
- ✅ Production-ready PT EMR with USCDI v3 compliance (85%+)
- ✅ Differentiated with integrated AI ROM analysis
- ✅ Patient safety features (allergy warnings, medication tracking)
- ✅ Evidence-based practice (functional outcome measures with trending)
- ✅ Care coordination (multi-disciplinary teams, formal care plans)

**Engineering**:
- ✅ FHIR-aligned architecture (future-proof for interoperability)
- ✅ Clean codebase (80%+ backend coverage, 70%+ frontend coverage)
- ✅ Comprehensive test suite (350+ tests, E2E workflows)
- ✅ Production-ready performance (< 2s page loads, DataLoader N+1 prevention)

**Business**:
- ✅ Competitive parity with WebPT/Epic (outcome measures, care coordination)
- ✅ Differentiation with AI ROM (automatic goal progress, objective measurement)
- ✅ Regulatory compliance (ready for December 2025 deadline with 8-month buffer)
- ✅ Revenue-ready (ICD-10 codes for insurance claims, authorization tracking)
- ✅ Market positioning: "USCDI-compliant PT EMR with AI ROM analysis"

---

## Strategic Context

### Why Build Forward (Not Start Fresh)

**Starting Fresh Would Cost**:
- 22-30 weeks to get back to current state
- 42-50 weeks total to get to Week 20 deliverable
- **6-12 months burned** with same end result

**Building Forward Wins**:
- 20 weeks to USCDI-compliant, differentiated product
- No rework (already have working MVP)
- **6-12 months saved**

### Why Keep ROM (Not Backlog)

**Without ROM**:
- Generic PT EMR #247
- Competing with 50+ established players
- Differentiation: Execution quality (subjective)
- Market share: 0.5-1%
- Fundraising: "Another PT EMR" (investors: hard pass)

**With ROM**:
- "PT EMR with AI-powered objective ROM analysis"
- Unique value proposition
- Quantifiable clinical value
- Market share: 5-10%
- Fundraising: "AI-powered PT platform in $30B market"

**ROM is our moat. It's the difference between $5M ARR and $50M ARR.**

---

## Next Immediate Actions

### This Week (Week 1)
1. ✅ Run Migration 006 locally
2. ✅ Review epic JSON files
3. 🔄 Start Conditions Epic (Story 1: Backend repository & GraphQL)
4. 🔄 Start Allergies Epic (Story 1: Backend repository & GraphQL)
5. 🔄 Implement Zod schemas for Conditions & Allergies

### Week 2
1. Implement Medications domain
2. Implement Encounters domain
3. Complete all Zod validation schemas
4. Backend tests passing (150+ tests)

### Week 3
1. Implement Goals domain
2. Implement Coverage domain
3. Data migration script (insurance data)
4. Phase 1 complete checkpoint

**Let's build!** 🚀

---

**Document Control**:
- **Created**: 2025-11-09
- **Status**: APPROVED
- **Owner**: Matthew (Product) + AI Architects
- **Next Review**: Week 10 (Phase 2 complete)
