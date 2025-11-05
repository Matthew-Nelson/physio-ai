import { PlatformFeatures, OnboardingData } from '../services-archive/feature-gating-service';

export const featureGatingResolvers = {
  Query: {
    // Get user's available features
    async userFeatures(parent: any, args: any, context: any) {
      const { user, featureGatingService } = context;
      if (!user) {
        throw new Error('Authentication required');
      }

      return await featureGatingService.getUserFeatures(user.id);
    },

    // Check if user can access a specific feature
    async canAccessFeature(parent: any, args: { feature: string; action?: string }, context: any) {
      const { user, featureGatingService } = context;
      if (!user) {
        throw new Error('Authentication required');
      }

      const action = (args.action as 'view' | 'create' | 'edit' | 'delete' | 'export') || 'view';
      return await featureGatingService.canAccessFeature(user.id, args.feature as keyof PlatformFeatures, action);
    },

    // Get onboarding progress
    async onboardingProgress(parent: any, args: any, context: any) {
      const { user, featureGatingService, db } = context;
      if (!user) {
        throw new Error('Authentication required');
      }

      // Get user's organization
      const userResult = await db.query(`
        SELECT organization_id FROM users WHERE id = $1
      `, [user.id]);

      if (userResult.rows.length === 0) {
        throw new Error('User not found');
      }

      const organizationId = userResult.rows[0].organization_id;
      return await featureGatingService.getOnboardingProgress(organizationId);
    },

    // Get available features for selection
    async availableFeatures(parent: any, args: any, context: any) {
      return {
        patient_records_emr: {
          name: 'Patient Records EMR',
          description: 'Electronic medical records and patient management',
          category: 'core'
        },
        exercise_prescription: {
          name: 'Exercise Prescription',
          description: 'Create and manage exercise programs for patients',
          category: 'clinical'
        },
        clinician_dashboard: {
          name: 'Clinician Dashboard',
          description: 'Overview dashboard for clinicians',
          category: 'core'
        },
        scheduling: {
          name: 'Scheduling',
          description: 'Appointment scheduling and calendar management',
          category: 'core'
        },
        patient_calendar_dashboard: {
          name: 'Patient Calendar/Dashboard',
          description: 'Patient-facing calendar and dashboard',
          category: 'patient'
        },
        billing: {
          name: 'Billing',
          description: 'Billing and payment management',
          category: 'business'
        },
        insurance_interfacing: {
          name: 'Insurance Interfacing',
          description: 'Insurance verification and claims processing',
          category: 'business'
        },
        rom_analysis: {
          name: 'ROM Analysis',
          description: 'AI-powered range of motion analysis',
          category: 'ai'
        },
        soap_notes: {
          name: 'SOAP Notes',
          description: 'AI-generated SOAP notes',
          category: 'ai'
        },
        session_summaries: {
          name: 'Session Summaries',
          description: 'AI-generated session summaries',
          category: 'ai'
        }
      };
    }
  },

  Mutation: {
    // Update organization features
    async updateOrganizationFeatures(
      parent: any,
      args: { features: PlatformFeatures; subscriptionTier?: string },
      context: any
    ) {
      const { user, featureGatingService, db } = context;
      if (!user) {
        throw new Error('Authentication required');
      }

      // Check if user is admin
      const userResult = await db.query(`
        SELECT primary_role FROM users WHERE id = $1
      `, [user.id]);

      if (userResult.rows.length === 0 || userResult.rows[0].primary_role !== 'ADMIN') {
        throw new Error('Admin access required');
      }

      // Get user's organization
      const orgResult = await db.query(`
        SELECT organization_id FROM users WHERE id = $1
      `, [user.id]);

      const organizationId = orgResult.rows[0].organization_id;

      await featureGatingService.setOrganizationFeatures(
        organizationId,
        args.features,
        args.subscriptionTier
      );

      return { success: true };
    },

    // Set user feature override
    async setUserFeatureOverride(
      parent: any,
      args: {
        userId: string;
        feature: string;
        isEnabled: boolean;
        reason?: string;
        expiresAt?: string;
      },
      context: any
    ) {
      const { user: currentUser, featureGatingService, db } = context;
      if (!currentUser) {
        throw new Error('Authentication required');
      }

      // Check if current user is admin
      const userResult = await db.query(`
        SELECT primary_role FROM users WHERE id = $1
      `, [currentUser.id]);

      if (userResult.rows.length === 0 || userResult.rows[0].primary_role !== 'ADMIN') {
        throw new Error('Admin access required');
      }

      const expiresAt = args.expiresAt ? new Date(args.expiresAt) : undefined;

      await featureGatingService.setUserOverride(
        args.userId,
        args.feature as keyof PlatformFeatures,
        args.isEnabled,
        args.reason,
        expiresAt,
        currentUser.id
      );

      return { success: true };
    },

    // Update onboarding progress
    async updateOnboardingProgress(
      parent: any,
      args: { step: number; data: any; isCompleted?: boolean },
      context: any
    ) {
      const { user, featureGatingService, db } = context;
      if (!user) {
        throw new Error('Authentication required');
      }

      // Get user's organization
      const userResult = await db.query(`
        SELECT organization_id FROM users WHERE id = $1
      `, [user.id]);

      if (userResult.rows.length === 0) {
        throw new Error('User not found');
      }

      const organizationId = userResult.rows[0].organization_id;

      await featureGatingService.updateOnboardingProgress(
        organizationId,
        args.step,
        args.data,
        args.isCompleted || false
      );

      return { success: true };
    },

    // Complete onboarding
    async completeOnboarding(
      parent: any,
      args: { onboardingData: OnboardingData },
      context: any
    ) {
      const { user, featureGatingService, db } = context;
      if (!user) {
        throw new Error('Authentication required');
      }

      // Check if user is admin
      const userResult = await db.query(`
        SELECT primary_role FROM users WHERE id = $1
      `, [user.id]);

      if (userResult.rows.length === 0 || userResult.rows[0].primary_role !== 'ADMIN') {
        throw new Error('Admin access required');
      }

      // Get user's organization
      const orgResult = await db.query(`
        SELECT organization_id FROM users WHERE id = $1
      `, [user.id]);

      const organizationId = orgResult.rows[0].organization_id;

      await featureGatingService.completeOnboarding(organizationId, args.onboardingData);

      return { success: true };
    }
  }
};
