# Patient Records / EMR

## 🎯 **Feature Overview**

Comprehensive Electronic Medical Records (EMR) system for managing patient demographics, medical history, diagnoses, treatment plans, and clinical documentation in a HIPAA-compliant environment.

## 🏗️ **Technical Architecture**

### **Frontend Components**
- **Patient Dashboard** (`apps/clinician-web/src/components/patients/`)
  - Patient search and filtering
  - Demographics management
  - Medical history timeline
  - Document management

### **Backend Services**
- **Patient Service** (`apps/backend/src/services/patient-service.ts`)
  - Patient CRUD operations
  - Medical history management
  - Document storage and retrieval
  - Search and filtering

### **Database Schema**
```sql
-- Patients
CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  mrn VARCHAR(50) UNIQUE NOT NULL, -- Medical Record Number
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(20),
  phone VARCHAR(20),
  email VARCHAR(255),
  address_line1 VARCHAR(255),
  address_line2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  emergency_contact_name VARCHAR(200),
  emergency_contact_phone VARCHAR(20),
  emergency_contact_relationship VARCHAR(100),
  insurance_provider VARCHAR(100),
  insurance_policy_number VARCHAR(100),
  primary_care_physician VARCHAR(200),
  referring_physician VARCHAR(200),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Medical History
CREATE TABLE medical_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  condition VARCHAR(200) NOT NULL,
  diagnosis_date DATE,
  status VARCHAR(50) NOT NULL, -- 'active', 'resolved', 'chronic'
  severity VARCHAR(50), -- 'mild', 'moderate', 'severe'
  notes TEXT,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Diagnoses
CREATE TABLE diagnoses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  icd_10_code VARCHAR(10),
  diagnosis_name VARCHAR(200) NOT NULL,
  diagnosis_date DATE NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'active',
  notes TEXT,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Treatment Plans
CREATE TABLE treatment_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  clinician_id UUID NOT NULL REFERENCES users(id),
  plan_name VARCHAR(200) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  status VARCHAR(50) NOT NULL DEFAULT 'active',
  goals TEXT[] NOT NULL,
  interventions TEXT[] NOT NULL,
  frequency VARCHAR(100),
  duration_weeks INTEGER,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Patient Documents (metadata only - files stored externally for security)
CREATE TABLE patient_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  document_type VARCHAR(50) NOT NULL, -- 'consent', 'referral', 'imaging', 'lab', 'pdf', 'text'
  file_name VARCHAR(255) NOT NULL,
  file_size BIGINT,
  mime_type VARCHAR(100),
  -- External storage configuration
  external_storage_url VARCHAR(500) NOT NULL, -- Encrypted URL to cloud storage
  encryption_key_id VARCHAR(100), -- Key management reference
  storage_provider VARCHAR(20) NOT NULL, -- 'aws_s3', 'google_cloud', 'azure'
  -- Security and compliance
  contains_phi BOOLEAN DEFAULT TRUE,
  requires_audit BOOLEAN DEFAULT TRUE,
  security_level VARCHAR(20) DEFAULT 'standard', -- 'standard', 'high', 'restricted'
  retention_policy VARCHAR(50) DEFAULT 'standard', -- 'standard', 'extended', 'permanent'
  -- Access tracking
  access_log_id UUID,
  last_accessed TIMESTAMP,
  access_count INTEGER DEFAULT 0,
  -- Audit fields
  uploaded_by UUID NOT NULL REFERENCES users(id),
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Document Access Log (HIPAA audit trail)
CREATE TABLE document_access_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES patient_documents(id),
  user_id UUID NOT NULL REFERENCES users(id),
  access_type VARCHAR(20) NOT NULL, -- 'view', 'download', 'upload', 'delete'
  access_method VARCHAR(20) NOT NULL, -- 'web', 'api', 'mobile'
  ip_address INET,
  user_agent TEXT,
  access_duration_seconds INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 📊 **Key Features**

### **Patient Management**

#### **Demographics**
- **Personal Information** - Name, DOB, contact details
- **Address Management** - Current and previous addresses
- **Emergency Contacts** - Primary and secondary contacts
- **Insurance Information** - Provider and policy details
- **Physician Information** - PCP and referring physicians

#### **Medical History**
- **Condition Timeline** - Chronological medical history
- **Diagnosis Management** - ICD-10 coded diagnoses
- **Allergy Tracking** - Medication and environmental allergies
- **Medication History** - Current and past medications
- **Surgical History** - Previous surgeries and procedures

#### **Treatment Planning**
- **Goal Setting** - Short and long-term treatment goals
- **Intervention Planning** - Specific treatment interventions
- **Progress Tracking** - Treatment plan adherence and outcomes
- **Plan Modifications** - Updates and adjustments over time

### **Document Management**

#### **Document Types (Security-First Approach)**
- **Phase 1 (MVP)**: PDFs only - Consent forms, referrals, insurance cards
- **Phase 2 (3 months)**: + Text files, basic images
- **Phase 3 (6 months)**: + Medical images (X-rays, MRIs) with enhanced security
- **Phase 4 (12+ months)**: + Videos with maximum security controls

#### **Document Security Features**
- **External Storage** - Files stored in HIPAA-compliant cloud storage (AWS S3, Google Cloud)
- **Client-Side Encryption** - Files encrypted before upload
- **Access Logging** - Complete audit trail of all document access
- **Retention Policies** - Automatic document lifecycle management
- **Watermarking** - User ID embedded in downloaded documents
- **Access Controls** - Role-based document permissions

#### **Security Levels**
- **Standard** - General documents (consent forms, insurance cards)
- **High** - Medical documents (lab results, imaging metadata)
- **Restricted** - Sensitive documents (psychiatric notes, legal documents)

## 🔒 **HIPAA Compliance**

### **Data Protection**
- **Encryption** - All patient data encrypted at rest and in transit
- **Access Controls** - Role-based access to patient records
- **Audit Logging** - Complete audit trail of all access
- **Data Minimization** - Only necessary data collected and stored

### **Privacy Controls**
- **Patient Consent** - Explicit consent for data collection
- **Right to Access** - Patients can view their own records
- **Right to Amend** - Patients can request corrections
- **Right to Portability** - Data export capabilities

### **Security Measures**
- **Authentication** - Multi-factor authentication required
- **Authorization** - Granular permission system
- **Session Management** - Automatic session timeout
- **Network Security** - VPN and secure connections

## 🚀 **Implementation Phases**

### **Phase 1: Basic EMR (MVP)**
- Patient demographics and contact information
- Basic medical history tracking
- **Document Storage**: PDFs only with external cloud storage
- Basic search and filtering
- **Security**: Client-side encryption, access logging

### **Phase 2: Advanced Features (3-6 months)**
- ICD-10 diagnosis coding
- Treatment plan management
- **Document Storage**: + Text files, basic images
- Patient portal integration
- **Security**: Enhanced access controls, watermarking

### **Phase 3: Medical Documents (6-12 months)**
- EMR system integration
- **Document Storage**: + Medical images (X-rays, MRIs)
- Insurance verification
- **Security**: Advanced encryption, restricted access levels

### **Phase 4: Full Integration (12+ months)**
- Advanced reporting
- **Document Storage**: + Videos with maximum security
- Mobile app integration
- **Security**: Complete audit trail, automated compliance

## 📈 **Document Storage Upgrade Strategy**

### **Phase 1: Foundation (MVP) - PDFs Only**
#### **Security Requirements**
- ✅ **External Storage**: AWS S3 or Google Cloud Storage
- ✅ **Client-Side Encryption**: AES-256 before upload
- ✅ **Access Logging**: Every document access tracked
- ✅ **Role-Based Access**: Clinician-only document access
- ✅ **Audit Trail**: Complete access history

#### **Supported Document Types**
- Consent forms (treatment, privacy)
- Insurance cards and documentation
- Referral letters
- Basic patient forms

#### **Technical Implementation**
```typescript
// Document upload service
class DocumentUploadService {
  async uploadDocument(file: File, patientId: string, documentType: string) {
    // 1. Client-side encryption
    const encryptedFile = await this.encryptFile(file);
    
    // 2. Upload to external storage
    const storageUrl = await this.uploadToCloud(encryptedFile);
    
    // 3. Store metadata in database
    await this.storeDocumentMetadata({
      patientId,
      documentType,
      storageUrl,
      securityLevel: 'standard'
    });
  }
}
```

### **Phase 2: Text & Images (3 months)**
#### **New Security Features**
- ✅ **File Type Validation**: Strict MIME type checking
- ✅ **Content Scanning**: Basic malware detection
- ✅ **Watermarking**: User ID embedded in downloads
- ✅ **Access Duration Tracking**: Monitor how long documents are viewed

#### **New Document Types**
- Text files (notes, reports)
- Basic images (insurance cards, ID photos)
- Scanned documents (PDFs with embedded images)

#### **Security Enhancements**
```sql
-- Add content validation
ALTER TABLE patient_documents ADD COLUMN content_hash VARCHAR(64);
ALTER TABLE patient_documents ADD COLUMN virus_scan_status VARCHAR(20);
ALTER TABLE patient_documents ADD COLUMN watermark_data JSONB;
```

### **Phase 3: Medical Images (6 months)**
#### **Enhanced Security Requirements**
- ✅ **High-Level Encryption**: Additional encryption layer
- ✅ **Restricted Access**: Special permissions for medical images
- ✅ **Metadata Stripping**: Remove EXIF data and metadata
- ✅ **Access Notifications**: Alert when medical images are accessed

#### **New Document Types**
- X-ray images
- MRI/CT scans
- Lab result images
- Medical photographs

#### **Security Implementation**
```typescript
// Medical image security
class MedicalImageSecurity {
  async processMedicalImage(file: File) {
    // 1. Strip metadata
    const cleanFile = await this.stripMetadata(file);
    
    // 2. Apply high-level encryption
    const encryptedFile = await this.encryptWithHighSecurity(cleanFile);
    
    // 3. Set restricted access
    await this.setRestrictedAccess(encryptedFile);
    
    // 4. Enable access notifications
    await this.enableAccessAlerts(encryptedFile);
  }
}
```

### **Phase 4: Videos (12+ months)**
#### **Maximum Security Requirements**
- ✅ **Multi-Layer Encryption**: Multiple encryption layers
- ✅ **Streaming Security**: Secure video streaming
- ✅ **Access Time Limits**: Automatic session timeouts
- ✅ **Real-Time Monitoring**: Live access monitoring

#### **New Document Types**
- Exercise demonstration videos
- Patient progress videos
- Treatment session recordings

#### **Advanced Security Features**
```typescript
// Video security implementation
class VideoSecurityService {
  async processVideo(file: File) {
    // 1. Multi-layer encryption
    const encryptedVideo = await this.multiLayerEncrypt(file);
    
    // 2. Secure streaming setup
    const streamingConfig = await this.setupSecureStreaming(encryptedVideo);
    
    // 3. Access time limits
    await this.setAccessTimeLimits(streamingConfig);
    
    // 4. Real-time monitoring
    await this.enableRealTimeMonitoring(streamingConfig);
  }
}
```

### **Security Compliance Checklist**

#### **Phase 1 (PDFs) - Required**
- [ ] External cloud storage (AWS S3/Google Cloud)
- [ ] Client-side encryption (AES-256)
- [ ] Access logging and audit trail
- [ ] Role-based access controls
- [ ] HIPAA BAA with cloud provider

#### **Phase 2 (Text/Images) - Additional**
- [ ] File type validation
- [ ] Content scanning
- [ ] Watermarking system
- [ ] Access duration tracking
- [ ] Enhanced audit logging

#### **Phase 3 (Medical Images) - Additional**
- [ ] High-level encryption
- [ ] Metadata stripping
- [ ] Restricted access controls
- [ ] Access notifications
- [ ] Content analysis

#### **Phase 4 (Videos) - Additional**
- [ ] Multi-layer encryption
- [ ] Secure streaming
- [ ] Access time limits
- [ ] Real-time monitoring
- [ ] Advanced threat detection

### **Risk Mitigation Strategy**

#### **Data Breach Prevention**
- **Encryption Everywhere**: All documents encrypted at rest and in transit
- **Access Controls**: Granular permissions and role-based access
- **Audit Logging**: Complete trail of all document access
- **Regular Security Reviews**: Quarterly security assessments

#### **Compliance Monitoring**
- **Automated Alerts**: Unusual access pattern detection
- **Regular Audits**: Monthly access log reviews
- **Penetration Testing**: Annual security testing
- **Staff Training**: Ongoing HIPAA security education

#### **Incident Response**
- **Breach Detection**: Automated monitoring and alerting
- **Response Plan**: Documented incident response procedures
- **Notification Process**: HIPAA breach notification requirements
- **Recovery Procedures**: Data recovery and system restoration

## 🛡️ **Conservative Security-First Approach**

### **Why Start with PDFs Only?**
1. **Lower Risk**: PDFs are well-understood, stable file format
2. **Proven Security**: Established encryption and access control patterns
3. **HIPAA Compliance**: Easier to audit and maintain compliance
4. **User Training**: Simpler for clinicians to understand and use
5. **Technical Simplicity**: Fewer attack vectors and security concerns

### **Security Benefits of Phased Approach**
- **Gradual Learning**: Team builds security expertise incrementally
- **Risk Mitigation**: Each phase adds complexity only after mastering previous
- **Compliance Confidence**: Each phase can be fully audited before proceeding
- **User Adoption**: Clinicians become comfortable with security practices
- **Technical Debt Prevention**: Avoid over-engineering early phases

### **Document Storage Decision Matrix**

| Document Type | Phase | Risk Level | Security Level | Storage Method |
|---------------|-------|------------|----------------|----------------|
| **PDFs** | 1 (MVP) | Low | Standard | External Cloud + Encryption |
| **Text Files** | 2 (3mo) | Low-Medium | Standard+ | + Content Scanning |
| **Basic Images** | 2 (3mo) | Medium | High | + Watermarking |
| **Medical Images** | 3 (6mo) | High | Restricted | + Metadata Stripping |
| **Videos** | 4 (12mo) | Very High | Maximum | + Multi-layer Encryption |

### **Success Metrics for Each Phase**
- **Phase 1**: 100% PDF upload success, zero security incidents
- **Phase 2**: 99%+ file validation success, complete audit trail
- **Phase 3**: Zero unauthorized medical image access
- **Phase 4**: Real-time threat detection, automated compliance

## 📱 **User Experience**

### **Clinician Interface**
- **Patient Search** - Quick search by name, MRN, or phone
- **Patient Dashboard** - Overview of all patient information
- **Medical History** - Timeline view of patient conditions
- **Document Center** - Secure document management
- **Treatment Plans** - Active and historical treatment plans

### **Patient Portal** (Future)
- **Personal Information** - View and update demographics
- **Medical History** - Access to own medical records
- **Document Access** - Download own documents
- **Appointment History** - View past and upcoming appointments

## 🔧 **Technical Requirements**

### **Data Storage**
- **PostgreSQL** - Primary database for structured data
- **Encrypted Storage** - Secure file storage for documents
- **Backup Systems** - Regular encrypted backups
- **Disaster Recovery** - Business continuity planning

### **Security**
- **TLS 1.3** - All data transmission encrypted
- **AES-256** - Data encryption at rest
- **RBAC** - Role-based access control
- **Audit Logging** - Comprehensive activity logging

## 📈 **Success Metrics**

- **Data Accuracy** - 99.9% data integrity
- **Access Speed** - <2 seconds for patient lookup
- **Compliance** - 100% HIPAA compliance
- **User Adoption** - 95% clinician adoption rate
- **Data Security** - Zero security breaches

## 🔮 **Future Enhancements**

### **Advanced Features**
- **Clinical Decision Support** - AI-powered treatment suggestions
- **Population Health** - Analytics across patient populations
- **Interoperability** - FHIR standard integration
- **Mobile Access** - Full mobile EMR capabilities

### **Integration Capabilities**
- **EMR Systems** - Epic, Cerner, Allscripts integration
- **Lab Systems** - Direct lab result integration
- **Imaging Systems** - PACS integration
- **Pharmacy Systems** - Medication management integration

## 💡 **Clinical Value**

### **Efficiency Gains**
- **Quick Access** - Instant patient information retrieval
- **Comprehensive View** - All patient data in one place
- **Documentation** - Streamlined clinical documentation
- **Communication** - Better care team coordination

### **Patient Care**
- **Continuity** - Complete patient history available
- **Safety** - Allergy and medication alerts
- **Coordination** - Better care team communication
- **Outcomes** - Data-driven treatment decisions

### **Compliance**
- **Regulatory** - Full HIPAA compliance
- **Audit Ready** - Complete audit trail
- **Documentation** - Comprehensive record keeping
- **Quality** - Standardized data collection
