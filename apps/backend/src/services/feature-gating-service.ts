import { Pool } from 'pg';

export interface PlatformFeatures {
  patient_records_emr: boolean;
  exercise_prescription: boolean;
  clinician_dashboard: boolean;
  scheduling: boolean;
  patient_calendar_dashboard: boolean;
  billing: boolean;
  insurance_interfacing: boolean;
  rom_analysis: boolean;
  soap_notes: boolean;
  session_summaries: boolean;
}

export interface FeaturePermission {
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_export: boolean;
}

export interface OrganizationSubscription {
  id: string;
  organization_id: string;
  subscription_tier: string;
  features: PlatformFeatures;
  billing_cycle: string;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface RoleFeaturePermission {
  id: string;
  role: string;
  feature: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_export: boolean;
}

export interface UserFeatureOverride {
  id: string;
  user_id: string;
  feature: string;
  is_enabled: boolean;
  reason?: string;
  expires_at?: Date;
  created_by: string;
  created_at: Date;
}

export interface OnboardingData {
  organization_name: string;
  organization_type: string;
  selected_features: PlatformFeatures;
  roles: Array<{
    name: string;
    description: string;
    permissions: Record<string, FeaturePermission>;
  }>;
  admin_user: {
    email: string;
    first_name: string;
    last_name: string;
    password: string;
  };
}

export class FeatureGatingService {
  constructor(private db: Pool) {}

  /**
   * Check if a user can access a specific feature
   */
  async canAccessFeature(
    userId: string,
    feature: keyof PlatformFeatures,
    action: 'view' | 'create' | 'edit' | 'delete' | 'export' = 'view'
  ): Promise<boolean> {
    try {
      // Get user and organization info
      const userResult = await this.db.query(`
        SELECT u.id, u.primary_role, u.organization_id, o.name as org_name
        FROM users u
        JOIN organizations o ON u.organization_id = o.id
        WHERE u.id = $1
      `, [userId]);

      if (userResult.rows.length === 0) {
        return false;
      }

      const user = userResult.rows[0];

      // Check organization-level access
      const orgAccess = await this.hasOrganizationFeature(user.organization_id, feature);
      if (!orgAccess) {
        return false;
      }

      // Check user-specific override
      const override = await this.getUserOverride(userId, feature);
      if (override !== null) {
        return override;
      }

      // Check role-level access
      const roleAccess = await this.hasRolePermission(user.primary_role, feature, action);
      return roleAccess;

    } catch (error) {
      console.error('Error checking feature access:', error);
      return false;
    }
  }

  /**
   * Check if organization has a feature enabled
   */
  async hasOrganizationFeature(organizationId: string, feature: keyof PlatformFeatures): Promise<boolean> {
    try {
      const result = await this.db.query(`
        SELECT features
        FROM organization_subscriptions
        WHERE organization_id = $1 AND status = 'active'
      `, [organizationId]);

      if (result.rows.length === 0) {
        return false;
      }

      const features = result.rows[0].features as PlatformFeatures;
      return features[feature] === true;

    } catch (error) {
      console.error('Error checking organization feature:', error);
      return false;
    }
  }

  /**
   * Check if role has permission for a feature and action
   */
  async hasRolePermission(
    role: string,
    feature: keyof PlatformFeatures,
    action: 'view' | 'create' | 'edit' | 'delete' | 'export'
  ): Promise<boolean> {
    try {
      const result = await this.db.query(`
        SELECT ${action === 'view' ? 'can_view' :
                 action === 'create' ? 'can_create' :
                 action === 'edit' ? 'can_edit' :
                 action === 'delete' ? 'can_delete' : 'can_export'}
        FROM role_feature_permissions
        WHERE role = $1 AND feature = $2
      `, [role, feature]);

      if (result.rows.length === 0) {
        return false;
      }

      return result.rows[0][action === 'view' ? 'can_view' :
                           action === 'create' ? 'can_create' :
                           action === 'edit' ? 'can_edit' :
                           action === 'delete' ? 'can_delete' : 'can_export'];

    } catch (error) {
      console.error('Error checking role permission:', error);
      return false;
    }
  }

  /**
   * Get user-specific feature override
   */
  async getUserOverride(userId: string, feature: keyof PlatformFeatures): Promise<boolean | null> {
    try {
      const result = await this.db.query(`
        SELECT is_enabled, expires_at
        FROM user_feature_overrides
        WHERE user_id = $1 AND feature = $2
        AND (expires_at IS NULL OR expires_at > NOW())
        ORDER BY created_at DESC
        LIMIT 1
      `, [userId, feature]);

      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0].is_enabled;

    } catch (error) {
      console.error('Error getting user override:', error);
      return null;
    }
  }

  /**
   * Get all features available to a user
   */
  async getUserFeatures(userId: string): Promise<PlatformFeatures> {
    try {
      const userResult = await this.db.query(`
        SELECT u.primary_role, u.organization_id
        FROM users u
        WHERE u.id = $1
      `, [userId]);

      if (userResult.rows.length === 0) {
        return this.getEmptyFeatures();
      }

      const user = userResult.rows[0];

      // Get organization features
      const orgResult = await this.db.query(`
        SELECT features
        FROM organization_subscriptions
        WHERE organization_id = $1 AND status = 'active'
      `, [user.organization_id]);

      if (orgResult.rows.length === 0) {
        return this.getEmptyFeatures();
      }

      const orgFeatures = orgResult.rows[0].features as PlatformFeatures;

      // Get role permissions
      const roleResult = await this.db.query(`
        SELECT feature, can_view
        FROM role_feature_permissions
        WHERE role = $1
      `, [user.primary_role]);

      const rolePermissions = roleResult.rows.reduce((acc, row) => {
        acc[row.feature] = row.can_view;
        return acc;
      }, {} as Record<string, boolean>);

      // Get user overrides
      const overrideResult = await this.db.query(`
        SELECT feature, is_enabled, expires_at
        FROM user_feature_overrides
        WHERE user_id = $1
        AND (expires_at IS NULL OR expires_at > NOW())
      `, [userId]);

      const userOverrides = overrideResult.rows.reduce((acc, row) => {
        acc[row.feature] = row.is_enabled;
        return acc;
      }, {} as Record<string, boolean>);

      // Combine all permissions
      const features = this.getEmptyFeatures();
      for (const feature of Object.keys(features) as Array<keyof PlatformFeatures>) {
        // Check if organization has feature enabled
        if (!orgFeatures[feature]) {
          continue;
        }

        // Check user override first
        if (userOverrides[feature] !== undefined) {
          features[feature] = userOverrides[feature];
          continue;
        }

        // Check role permission
        features[feature] = rolePermissions[feature] || false;
      }

      return features;

    } catch (error) {
      console.error('Error getting user features:', error);
      return this.getEmptyFeatures();
    }
  }

  /**
   * Set organization features
   */
  async setOrganizationFeatures(
    organizationId: string,
    features: PlatformFeatures,
    subscriptionTier: string = 'custom'
  ): Promise<void> {
    try {
      await this.db.query(`
        INSERT INTO organization_subscriptions (organization_id, subscription_tier, features, status)
        VALUES ($1, $2, $3, 'active')
        ON CONFLICT (organization_id)
        DO UPDATE SET
          features = EXCLUDED.features,
          subscription_tier = EXCLUDED.subscription_tier,
          updated_at = CURRENT_TIMESTAMP
      `, [organizationId, subscriptionTier, JSON.stringify(features)]);

    } catch (error) {
      console.error('Error setting organization features:', error);
      throw error;
    }
  }

  /**
   * Set user feature override
   */
  async setUserOverride(
    userId: string,
    feature: keyof PlatformFeatures,
    isEnabled: boolean,
    reason?: string,
    expiresAt?: Date,
    createdBy: string = userId
  ): Promise<void> {
    try {
      await this.db.query(`
        INSERT INTO user_feature_overrides (user_id, feature, is_enabled, reason, expires_at, created_by)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (user_id, feature)
        DO UPDATE SET
          is_enabled = EXCLUDED.is_enabled,
          reason = EXCLUDED.reason,
          expires_at = EXCLUDED.expires_at,
          created_by = EXCLUDED.created_by,
          created_at = CURRENT_TIMESTAMP
      `, [userId, feature, isEnabled, reason, expiresAt, createdBy]);

    } catch (error) {
      console.error('Error setting user override:', error);
      throw error;
    }
  }

  /**
   * Get onboarding progress
   */
  async getOnboardingProgress(organizationId: string): Promise<any> {
    try {
      const result = await this.db.query(`
        SELECT current_step, completed_steps, onboarding_data, is_completed, started_at, completed_at
        FROM organization_onboarding
        WHERE organization_id = $1
      `, [organizationId]);

      if (result.rows.length === 0) {
        return {
          current_step: 1,
          completed_steps: [],
          onboarding_data: {},
          is_completed: false,
          started_at: new Date(),
          completed_at: null
        };
      }

      return result.rows[0];

    } catch (error) {
      console.error('Error getting onboarding progress:', error);
      throw error;
    }
  }

  /**
   * Update onboarding progress
   */
  async updateOnboardingProgress(
    organizationId: string,
    step: number,
    data: any,
    isCompleted: boolean = false
  ): Promise<void> {
    try {
      const existing = await this.getOnboardingProgress(organizationId);
      const completedSteps = [...(existing.completed_steps || [])];

      if (!completedSteps.includes(step)) {
        completedSteps.push(step);
      }

      await this.db.query(`
        INSERT INTO organization_onboarding (organization_id, current_step, completed_steps, onboarding_data, is_completed)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (organization_id)
        DO UPDATE SET
          current_step = EXCLUDED.current_step,
          completed_steps = EXCLUDED.completed_steps,
          onboarding_data = EXCLUDED.onboarding_data,
          is_completed = EXCLUDED.is_completed,
          completed_at = CASE WHEN EXCLUDED.is_completed THEN CURRENT_TIMESTAMP ELSE organization_onboarding.completed_at END
      `, [organizationId, step, completedSteps, JSON.stringify(data), isCompleted]);

    } catch (error) {
      console.error('Error updating onboarding progress:', error);
      throw error;
    }
  }

  /**
   * Complete onboarding
   */
  async completeOnboarding(organizationId: string, onboardingData: OnboardingData): Promise<void> {
    try {
      // Set organization features
      await this.setOrganizationFeatures(organizationId, onboardingData.selected_features);

      // Update onboarding progress
      await this.updateOnboardingProgress(organizationId, 5, onboardingData, true);

    } catch (error) {
      console.error('Error completing onboarding:', error);
      throw error;
    }
  }

  /**
   * Get empty features object
   */
  private getEmptyFeatures(): PlatformFeatures {
    return {
      patient_records_emr: false,
      exercise_prescription: false,
      clinician_dashboard: false,
      scheduling: false,
      patient_calendar_dashboard: false,
      billing: false,
      insurance_interfacing: false,
      rom_analysis: false,
      soap_notes: false,
      session_summaries: false
    };
  }
}
