/**
 * Mock AI Provider
 *
 * Returns realistic SOAP notes without calling any external API.
 * Perfect for POC testing and development.
 *
 * Enable with: AI_PROVIDER=mock in .env
 */

import {
  AIProvider,
  AIGenerationContext,
  AIGenerationResult,
  ProviderHealthCheck,
} from './ai-provider.interface';

/**
 * Sample SOAP note templates by note type
 */
const SOAP_TEMPLATES: Record<string, string> = {
  daily_note: `SUBJECTIVE:
Patient reports [PAIN_LEVEL] pain today, [CHANGE] from last session. States they have been [COMPLIANCE] with home exercise program. [ADDITIONAL_SUBJECTIVE]

OBJECTIVE:
Vitals: Within normal limits
ROM: [ROM_MEASUREMENTS]
Strength: [STRENGTH_FINDINGS]
Palpation: [PALPATION_FINDINGS]
Special Tests: [SPECIAL_TESTS]
Gait/Mobility: [MOBILITY_FINDINGS]

ASSESSMENT:
Patient is making [PROGRESS_LEVEL] progress toward established goals. [CLINICAL_REASONING] Treatment tolerance was [TOLERANCE].

PLAN:
1. Continue current treatment plan with [MODIFICATIONS]
2. Home exercise program: [HEP_INSTRUCTIONS]
3. Next visit: [NEXT_VISIT]
4. Patient educated on [EDUCATION_TOPICS]`,

  initial_evaluation: `SUBJECTIVE:
Chief Complaint: [CHIEF_COMPLAINT]
History of Present Illness: Patient presents with [CONDITION_DESCRIPTION]. Onset was [ONSET]. Mechanism of injury: [MOI].
Pain: [PAIN_DESCRIPTION]
Aggravating Factors: [AGGRAVATING]
Relieving Factors: [RELIEVING]
Prior Treatment: [PRIOR_TX]
Goals: Patient goals include [PATIENT_GOALS]

OBJECTIVE:
Posture: [POSTURE_FINDINGS]
ROM: [ROM_MEASUREMENTS]
Strength: [STRENGTH_FINDINGS]
Palpation: [PALPATION_FINDINGS]
Special Tests: [SPECIAL_TESTS]
Neurological Screen: [NEURO_SCREEN]
Functional Assessment: [FUNCTIONAL]

ASSESSMENT:
Patient presents with [DIAGNOSIS_DESCRIPTION]. Prognosis is [PROGNOSIS] based on [PROGNOSTIC_FACTORS]. Patient is appropriate for skilled physical therapy intervention.

PLAN:
1. Treatment frequency: [FREQUENCY] for [DURATION]
2. Short-term goals (2-4 weeks): [STG]
3. Long-term goals (6-8 weeks): [LTG]
4. Treatment to include: [TREATMENT_PLAN]
5. Home exercise program initiated
6. Patient educated on condition, prognosis, and plan of care`,

  progress_note: `SUBJECTIVE:
Patient reports overall [OVERALL_STATUS] since beginning treatment. Current pain level is [PAIN_LEVEL], compared to [INITIAL_PAIN] at initial evaluation. [FUNCTIONAL_IMPROVEMENTS]

OBJECTIVE:
ROM: [ROM_MEASUREMENTS] (Initial: [INITIAL_ROM])
Strength: [STRENGTH_FINDINGS] (Initial: [INITIAL_STRENGTH])
Functional Measures: [FUNCTIONAL_MEASURES]

ASSESSMENT:
Patient has achieved [GOAL_PROGRESS] of established goals. [PROGRESS_SUMMARY] Continued skilled PT is [MEDICAL_NECESSITY] to achieve remaining goals.

PLAN:
1. [CONTINUE_MODIFY] current treatment plan
2. Updated goals: [UPDATED_GOALS]
3. Anticipated discharge: [DISCHARGE_TIMELINE]
4. Patient remains motivated and engaged in care`,

  discharge_summary: `SUBJECTIVE:
Patient reports [FINAL_STATUS]. Pain at discharge: [DISCHARGE_PAIN] (Initial: [INITIAL_PAIN]). Patient [SATISFACTION] with outcomes achieved.

OBJECTIVE:
Final ROM: [FINAL_ROM] (Initial: [INITIAL_ROM])
Final Strength: [FINAL_STRENGTH] (Initial: [INITIAL_STRENGTH])
Functional Status: [FINAL_FUNCTIONAL]

ASSESSMENT:
Patient seen for [TOTAL_VISITS] visits over [DURATION]. [GOALS_MET] of [TOTAL_GOALS] goals achieved. [DISCHARGE_REASONING]

PLAN:
1. Discharge from skilled physical therapy
2. Independent home exercise program provided
3. Patient educated on maintenance and prevention
4. Follow-up with physician as scheduled
5. May return to PT if symptoms recur`,

  re_evaluation: `SUBJECTIVE:
Re-evaluation performed after [VISITS_SINCE] visits. Patient reports [CURRENT_STATUS]. [BARRIERS_OR_PROGRESS]

OBJECTIVE:
ROM: [ROM_MEASUREMENTS] (Previous: [PREVIOUS_ROM])
Strength: [STRENGTH_FINDINGS] (Previous: [PREVIOUS_STRENGTH])
Functional Measures: [FUNCTIONAL_MEASURES]

ASSESSMENT:
[PROGRESS_ASSESSMENT] Recommend [RECOMMENDATION] based on current status.

PLAN:
1. [PLAN_MODIFICATION]
2. Updated frequency: [NEW_FREQUENCY]
3. Revised goals: [REVISED_GOALS]
4. Anticipated discharge: [NEW_DISCHARGE_DATE]`,
};

/**
 * Generate realistic SOAP content based on quick notes
 */
function generateMockSOAP(quickNotes: string, context: AIGenerationContext): string {
  const noteType = context.noteType || 'daily_note';
  let template = SOAP_TEMPLATES[noteType] || SOAP_TEMPLATES.daily_note;

  // Extract info from quick notes (simple pattern matching)
  const painMatch = quickNotes.match(/pain.*?(\d+)\/10/i);
  const painLevel = painMatch ? `${painMatch[1]}/10` : '4/10';

  const romMatch = quickNotes.match(/(?:ROM|flexion|abduction).*?(\d+)/i);
  const hasROM = romMatch !== null;

  const improvementMatch = quickNotes.match(/improv|better|decreas/i);
  const isImproving = improvementMatch !== null;

  // Get context data
  const diagnosis = context.clinicalContext?.diagnosis || 'musculoskeletal condition';
  const visitNum = context.clinicalContext?.visitNumber || 1;
  const goals = context.clinicalContext?.goals || [];
  const measurements = context.clinicalContext?.measurements || [];

  // Build ROM string from measurements
  let romString = 'Within functional limits';
  if (measurements.length > 0) {
    romString = measurements
      .map((m) => {
        let str = `${m.type}: ${m.value}${m.unit}`;
        if (m.previousValue) {
          const change = m.value - m.previousValue;
          str += ` (${change >= 0 ? '+' : ''}${change}${m.unit} from previous)`;
        }
        return str;
      })
      .join('; ');
  } else if (hasROM) {
    romString = 'See measurements above - showing improvement from baseline';
  }

  // Replace placeholders with realistic content
  const replacements: Record<string, string> = {
    '[PAIN_LEVEL]': painLevel,
    '[CHANGE]': isImproving ? 'improved' : 'unchanged',
    '[COMPLIANCE]': 'compliant',
    '[ADDITIONAL_SUBJECTIVE]': quickNotes.length > 50
      ? 'Reports performing exercises as prescribed.'
      : 'No new complaints.',
    '[ROM_MEASUREMENTS]': romString,
    '[STRENGTH_FINDINGS]': '4/5 throughout, improving',
    '[PALPATION_FINDINGS]': 'Mild tenderness noted at involved structures',
    '[SPECIAL_TESTS]': 'Deferred this session',
    '[MOBILITY_FINDINGS]': 'Ambulating without assistive device',
    '[PROGRESS_LEVEL]': isImproving ? 'good' : 'steady',
    '[CLINICAL_REASONING]': `Diagnosis: ${diagnosis}. Visit ${visitNum} of treatment plan.`,
    '[TOLERANCE]': 'good',
    '[MODIFICATIONS]': 'progressive strengthening',
    '[HEP_INSTRUCTIONS]': 'Continue current program, progress as tolerated',
    '[NEXT_VISIT]': 'Continue 2x/week',
    '[EDUCATION_TOPICS]': 'proper body mechanics and activity modification',
    '[CHIEF_COMPLAINT]': diagnosis,
    '[CONDITION_DESCRIPTION]': diagnosis,
    '[ONSET]': 'gradual over past several weeks',
    '[MOI]': 'repetitive strain/overuse',
    '[PAIN_DESCRIPTION]': `${painLevel}, localized to involved area`,
    '[AGGRAVATING]': 'movement, sustained positions',
    '[RELIEVING]': 'rest, ice, medication',
    '[PRIOR_TX]': 'None prior to this episode',
    '[PATIENT_GOALS]': goals.length > 0 ? goals.join('; ') : 'return to normal function, decrease pain',
    '[POSTURE_FINDINGS]': 'Within normal limits',
    '[NEURO_SCREEN]': 'Intact',
    '[FUNCTIONAL]': 'Limited by pain and stiffness',
    '[DIAGNOSIS_DESCRIPTION]': diagnosis,
    '[PROGNOSIS]': 'good',
    '[PROGNOSTIC_FACTORS]': 'patient motivation, absence of red flags',
    '[FREQUENCY]': '2x/week',
    '[DURATION]': '6-8 weeks',
    '[STG]': 'Decrease pain to 3/10, improve ROM by 20%',
    '[LTG]': 'Return to full function, independent HEP',
    '[TREATMENT_PLAN]': 'manual therapy, therapeutic exercise, modalities PRN',
    '[OVERALL_STATUS]': isImproving ? 'improvement' : 'gradual progress',
    '[INITIAL_PAIN]': '7/10',
    '[FUNCTIONAL_IMPROVEMENTS]': 'Able to perform daily activities with less difficulty',
    '[INITIAL_ROM]': 'Limited per initial evaluation',
    '[INITIAL_STRENGTH]': '3+/5',
    '[FUNCTIONAL_MEASURES]': 'Improved from baseline',
    '[GOAL_PROGRESS]': '60%',
    '[PROGRESS_SUMMARY]': 'Patient demonstrating consistent improvement.',
    '[MEDICAL_NECESSITY]': 'medically necessary',
    '[CONTINUE_MODIFY]': 'Continue',
    '[UPDATED_GOALS]': 'Progress toward independence',
    '[DISCHARGE_TIMELINE]': '4 more weeks',
    '[FINAL_STATUS]': 'significant improvement in function and pain',
    '[DISCHARGE_PAIN]': '2/10',
    '[SATISFACTION]': 'is satisfied',
    '[FINAL_ROM]': 'Within normal limits',
    '[FINAL_STRENGTH]': '5/5',
    '[FINAL_FUNCTIONAL]': 'Independent with all activities',
    '[TOTAL_VISITS]': String(visitNum),
    '[GOALS_MET]': '4',
    '[TOTAL_GOALS]': '5',
    '[DISCHARGE_REASONING]': 'Patient has met discharge criteria.',
    '[VISITS_SINCE]': '10',
    '[CURRENT_STATUS]': 'continued progress',
    '[BARRIERS_OR_PROGRESS]': 'No barriers to progress identified.',
    '[PREVIOUS_ROM]': 'See prior documentation',
    '[PREVIOUS_STRENGTH]': 'See prior documentation',
    '[PROGRESS_ASSESSMENT]': 'Patient progressing as expected.',
    '[RECOMMENDATION]': 'continuation of current plan',
    '[PLAN_MODIFICATION]': 'Continue current treatment approach',
    '[NEW_FREQUENCY]': '2x/week',
    '[REVISED_GOALS]': 'Updated based on progress',
    '[NEW_DISCHARGE_DATE]': 'In 4 weeks',
  };

  for (const [placeholder, value] of Object.entries(replacements)) {
    template = template.replace(new RegExp(placeholder.replace(/[[\]]/g, '\\$&'), 'g'), value);
  }

  return template;
}

/**
 * Mock AI Provider Implementation
 */
export class MockProvider implements AIProvider {
  readonly name = 'Mock (Development)';
  readonly isHipaaCompliant = true; // No data leaves the server

  async generateText(prompt: string, context: AIGenerationContext): Promise<AIGenerationResult> {
    const requestId = `mock-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // Simulate realistic latency (500-1500ms)
    const latency = 500 + Math.random() * 1000;
    await new Promise((resolve) => setTimeout(resolve, latency));

    console.log('[Mock AI]', {
      requestId,
      noteType: context.noteType,
      promptLength: prompt.length,
    });

    const content = generateMockSOAP(prompt, context);

    // Simulate token counts
    const inputTokens = Math.ceil(prompt.length / 4);
    const outputTokens = Math.ceil(content.length / 4);

    return {
      content,
      usage: {
        promptTokens: inputTokens,
        completionTokens: outputTokens,
        totalTokens: inputTokens + outputTokens,
      },
      model: 'mock-soap-generator-v1',
      requestId,
    };
  }

  async healthCheck(): Promise<ProviderHealthCheck> {
    return {
      healthy: true,
      provider: this.name,
      latencyMs: 1,
    };
  }
}

/**
 * Create mock provider (always available)
 */
export function createMockProvider(): MockProvider {
  return new MockProvider();
}
