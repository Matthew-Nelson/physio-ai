# Feature Gating System

This document describes the feature gating system implemented for the Physio AI platform, allowing organizations to select which features they want to use and control access based on user roles.

## 🏗️ Architecture

### Database Schema

The feature gating system uses several database tables:

- **`organization_subscriptions`**: Controls which features each organization has access to
- **`role_feature_permissions`**: Controls which features each role can access
- **`user_feature_overrides`**: Allows individual user overrides for specific features
- **`organization_onboarding`**: Tracks onboarding progress and stores configuration data

### Service Layer

- **`FeatureGatingService`**: Core service for checking feature access and managing permissions
- **`featureGatingResolvers`**: GraphQL resolvers for feature gating operations

## 🚀 Getting Started

### 1. Run Database Migrations

The feature gating tables are automatically created when you run the database migration:

```bash
node apps/backend/migrate-database.js
```

### 2. Create Mock Data

To test the system with sample data:

```bash
node scripts/create-mock-data.js
```

This creates:
- A mock organization with all features enabled
- 5 test users with different roles
- 3 mock patients
- Complete onboarding configuration

### 3. Test Users

After running the mock data script, you can log in with these test accounts:

- **Admin**: `admin@mockclinic.com` / `password123`
- **Therapist**: `therapist@mockclinic.com` / `password123`
- **Billing**: `billing@mockclinic.com` / `password123`
- **Reception**: `reception@mockclinic.com` / `password123`
- **Director**: `director@mockclinic.com` / `password123`

## 📊 Available Features

The platform includes these features that can be enabled/disabled:

### Core Features
- **Patient Records EMR**: Electronic medical records and patient management
- **Clinician Dashboard**: Overview dashboard for clinicians
- **Scheduling**: Appointment scheduling and calendar management

### Clinical Tools
- **Exercise Prescription**: Create and manage exercise programs for patients

### Business Management
- **Billing**: Billing and payment management
- **Insurance Interfacing**: Insurance verification and claims processing

### AI-Enhanced Features
- **ROM Analysis**: AI-powered range of motion analysis
- **SOAP Notes**: AI-generated SOAP notes
- **Session Summaries**: AI-generated session summaries

### Patient Features
- **Patient Calendar/Dashboard**: Patient-facing calendar and dashboard

## 🔧 GraphQL API

### Queries

```graphql
# Get user's available features
query GetUserFeatures {
  userFeatures {
    patient_records_emr
    exercise_prescription
    clinician_dashboard
    scheduling
    patient_calendar_dashboard
    billing
    insurance_interfacing
    rom_analysis
    soap_notes
    session_summaries
  }
}

# Check if user can access a specific feature
query CanAccessFeature($feature: String!, $action: String) {
  canAccessFeature(feature: $feature, action: $action)
}

# Get onboarding progress
query GetOnboardingProgress {
  onboardingProgress {
    current_step
    completed_steps
    onboarding_data
    is_completed
    started_at
    completed_at
  }
}

# Get available features for selection
query GetAvailableFeatures {
  availableFeatures {
    name
    description
    category
  }
}
```

### Mutations

```graphql
# Update organization features (Admin only)
mutation UpdateOrganizationFeatures($features: PlatformFeaturesInput!, $subscriptionTier: String) {
  updateOrganizationFeatures(features: $features, subscriptionTier: $subscriptionTier) {
    success
    message
  }
}

# Set user feature override (Admin only)
mutation SetUserFeatureOverride($userId: ID!, $feature: String!, $isEnabled: Boolean!, $reason: String, $expiresAt: String) {
  setUserFeatureOverride(userId: $userId, feature: $feature, isEnabled: $isEnabled, reason: $reason, expiresAt: $expiresAt) {
    success
    message
  }
}

# Update onboarding progress
mutation UpdateOnboardingProgress($step: Int!, $data: String!, $isCompleted: Boolean) {
  updateOnboardingProgress(step: $step, data: $data, isCompleted: $isCompleted) {
    success
    message
  }
}

# Complete onboarding (Admin only)
mutation CompleteOnboarding($onboardingData: OnboardingDataInput!) {
  completeOnboarding(onboardingData: $onboardingData) {
    success
    message
  }
}
```

## 🎯 Onboarding Wizard

The onboarding wizard (`/onboarding`) guides new organizations through:

1. **Organization Setup**: Basic organization information
2. **Feature Selection**: Choose which features to enable
3. **Role Configuration**: Set up roles and permissions
4. **User Invitation**: Invite team members (coming soon)
5. **Complete Setup**: Review and finalize configuration

## 🔒 Access Control

### Three Levels of Access Control

1. **Organization Level**: What features the organization pays for
2. **Role Level**: What features each role can access
3. **User Level**: Individual user overrides (admin only)

### Permission Actions

Each feature can have different permission levels:
- **view**: Can see the feature
- **create**: Can create new items
- **edit**: Can modify existing items
- **delete**: Can delete items
- **export**: Can export data

## 🧪 Testing

### Manual Testing

1. Run the mock data script to create test data
2. Log in with different user roles
3. Test feature access through the GraphQL API
4. Try the onboarding wizard

### Automated Testing

The system includes HIPAA compliance tests that verify:
- Feature access controls work correctly
- Role-based permissions are enforced
- User overrides function properly
- Onboarding data is stored securely

## 🔮 Future Enhancements

- **Feature Packages**: Pre-defined bundles of features
- **Pricing Integration**: Connect feature selection to billing
- **Advanced Analytics**: Track feature usage and adoption
- **A/B Testing**: Test different feature configurations
- **Dynamic Feature Loading**: Load features on-demand

## 📝 Notes

- The `clinician_dashboard` feature is always enabled for all users
- Feature gating is enforced at both the API and UI levels
- All feature access is logged for audit purposes
- The system is designed to be HIPAA compliant
- Mock data is safe to use in development environments
