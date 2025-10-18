# Billing

## 🎯 **Feature Overview**

Comprehensive billing system for managing invoices, payments, CPT code integration, credit card processing, and tracking paid/unpaid sessions with HIPAA-compliant financial data handling.

## 🏗️ **Technical Architecture**

### **Frontend Components**
- **Billing Dashboard** (`apps/clinician-web/src/components/billing/`)
  - Invoice management interface
  - Payment processing forms
  - CPT code lookup and selection
  - Financial reporting dashboard

### **Backend Services**
- **Billing Service** (`apps/backend/src/services/billing-service.ts`)
  - Invoice generation and management
  - Payment processing integration
  - CPT code validation
  - Financial reporting

### **Third-Party Integrations**
- **Stripe** - Credit card processing
- **Square** - Alternative payment processing
- **CPT Code API** - Medical billing code validation
- **Tax Services** - Sales tax calculation

### **Database Schema**
```sql
-- Invoices
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'overdue', 'cancelled'
  subtotal DECIMAL(10,2) NOT NULL,
  tax_amount DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  paid_amount DECIMAL(10,2) DEFAULT 0,
  balance_due DECIMAL(10,2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Invoice Line Items
CREATE TABLE invoice_line_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id),
  appointment_id UUID REFERENCES appointments(id),
  cpt_code VARCHAR(10) NOT NULL,
  description VARCHAR(200) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payments
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  payment_method VARCHAR(20) NOT NULL, -- 'credit_card', 'cash', 'check', 'insurance'
  payment_amount DECIMAL(10,2) NOT NULL,
  payment_date TIMESTAMP NOT NULL,
  transaction_id VARCHAR(100), -- Stripe/Square transaction ID
  status VARCHAR(20) NOT NULL DEFAULT 'completed', -- 'pending', 'completed', 'failed', 'refunded'
  notes TEXT,
  processed_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- CPT Codes
CREATE TABLE cpt_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(10) UNIQUE NOT NULL,
  description VARCHAR(500) NOT NULL,
  category VARCHAR(100),
  typical_duration_minutes INTEGER,
  typical_fee DECIMAL(10,2),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insurance Claims
CREATE TABLE insurance_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  invoice_id UUID NOT NULL REFERENCES invoices(id),
  insurance_provider VARCHAR(100) NOT NULL,
  policy_number VARCHAR(100),
  claim_number VARCHAR(100),
  submitted_date DATE,
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'denied', 'partial'
  approved_amount DECIMAL(10,2),
  denied_amount DECIMAL(10,2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 📊 **Key Features**

### **Invoice Management**

#### **Invoice Generation**
- **Automatic Creation** - Generate from completed appointments
- **Manual Invoicing** - Create custom invoices
- **Batch Processing** - Generate multiple invoices at once
- **Template System** - Customizable invoice templates
- **PDF Generation** - Professional invoice documents

#### **Invoice Components**
- **Patient Information** - Demographics and contact details
- **Service Details** - CPT codes and descriptions
- **Pricing** - Unit prices and totals
- **Tax Calculation** - Automatic sales tax computation
- **Payment Terms** - Due dates and late fees

### **Payment Processing**

#### **Payment Methods**
- **Credit Cards** - Stripe/Square integration
- **Cash Payments** - Manual cash entry
- **Check Payments** - Check number and bank tracking
- **Insurance Payments** - Insurance claim processing
- **Payment Plans** - Installment payment options

#### **Payment Features**
- **Online Payments** - Patient portal payment processing
- **Recurring Payments** - Automatic payment setup
- **Payment Reminders** - Automated overdue notifications
- **Refund Processing** - Credit and refund management
- **Payment History** - Complete payment tracking

### **CPT Code Integration**

#### **Code Management**
- **Code Lookup** - Search and validate CPT codes
- **Description Library** - Standard procedure descriptions
- **Fee Schedules** - Organization-specific pricing
- **Code Updates** - Annual CPT code updates
- **Custom Codes** - Organization-specific procedures

#### **Billing Integration**
- **Automatic Coding** - AI-suggested CPT codes
- **Validation** - Ensure code accuracy
- **Compliance** - Medicare/Medicaid requirements
- **Audit Trail** - Code change tracking
- **Reporting** - Code usage analytics

### **Financial Reporting**

#### **Revenue Reports**
- **Daily/Weekly/Monthly** - Revenue summaries
- **Provider Performance** - Clinician revenue tracking
- **Service Analysis** - Most profitable services
- **Collection Rates** - Payment success metrics
- **Aging Reports** - Outstanding receivables

#### **Analytics Dashboard**
- **Revenue Trends** - Growth and decline analysis
- **Payment Patterns** - Payment method preferences
- **Collection Efficiency** - Days to payment metrics
- **Profit Margins** - Service profitability analysis
- **Forecasting** - Revenue predictions

## 🔒 **HIPAA Compliance**

### **Financial Data Protection**
- **Encryption** - All billing data encrypted at rest
- **Access Controls** - Role-based billing access
- **Audit Logging** - All financial transactions logged
- **Data Minimization** - Only necessary billing data stored

### **Payment Security**
- **PCI Compliance** - Credit card data security
- **Tokenization** - Secure payment token storage
- **Fraud Prevention** - Transaction monitoring
- **Secure Transmission** - Encrypted payment processing

## 🚀 **Implementation Phases**

### **Phase 1: Basic Billing (MVP)**
- Simple invoice creation
- Basic payment processing
- CPT code lookup
- Manual payment entry

### **Phase 2: Advanced Features**
- Automated invoice generation
- Online payment processing
- Insurance claim submission
- Advanced reporting

### **Phase 3: Full Integration**
- EMR integration
- Advanced analytics
- Automated collections
- Multi-location support

## 📱 **User Experience**

### **Clinician Interface**
- **Billing Dashboard** - Overview of all billing activities
- **Invoice Creation** - Quick invoice generation
- **Payment Processing** - Easy payment entry
- **Report Generation** - Financial report access

### **Patient Interface** (Future)
- **Online Payments** - Secure payment processing
- **Invoice History** - Past and current invoices
- **Payment Plans** - Installment setup
- **Insurance Claims** - Claim status tracking

## 🔧 **Technical Requirements**

### **Payment Processing**
- **Stripe API** - Credit card processing
- **Square API** - Alternative payment processing
- **PCI Compliance** - Secure card data handling
- **Webhook Handling** - Payment status updates

### **Financial Calculations**
- **Tax Engine** - Sales tax calculation
- **Pricing Engine** - Dynamic pricing rules
- **Discount System** - Promotional pricing
- **Currency Support** - Multi-currency billing

## 📈 **Success Metrics**

- **Collection Rate** - 95%+ payment collection
- **Payment Speed** - <30 days average collection
- **Processing Time** - <5 minutes per invoice
- **Error Rate** - <1% billing errors
- **User Satisfaction** - 4.5+ star rating

## 🔮 **Future Enhancements**

### **Advanced Features**
- **AI-Powered Pricing** - Dynamic pricing optimization
- **Predictive Analytics** - Revenue forecasting
- **Automated Collections** - AI-powered follow-up
- **Multi-Location** - Franchise billing support

### **Integration Capabilities**
- **EMR Systems** - Epic, Cerner integration
- **Accounting Software** - QuickBooks, Xero
- **Insurance Networks** - Direct claim submission
- **Banking** - Direct deposit integration

## 💡 **Clinical Value**

### **Revenue Optimization**
- **Faster Collections** - Automated payment processing
- **Reduced Errors** - Automated billing accuracy
- **Better Cash Flow** - Predictable revenue streams
- **Cost Savings** - Reduced administrative overhead

### **Patient Experience**
- **Convenience** - Online payment options
- **Transparency** - Clear billing information
- **Flexibility** - Multiple payment methods
- **Support** - Easy payment assistance

### **Practice Management**
- **Financial Control** - Complete revenue visibility
- **Compliance** - Automated regulatory compliance
- **Efficiency** - Streamlined billing processes
- **Growth** - Scalable billing infrastructure
