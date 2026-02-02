
export interface WeightEntry {
  date: number;
  weight: number;
}

export interface UserHealthMetrics {
  diabetes?: {
    unit: 'mg/dL' | 'mmol/L';
    fastingSugar?: number;
    postMealSugar?: number;
    hba1c?: number;
  };
  hypertension?: {
    systolic?: number;
    diastolic?: number;
  };
  cholesterol?: {
    unit: 'mg/dL' | 'mmol/L';
    ldl?: number;
    hdl?: number;
    triglycerides?: number;
  };
  anemia?: {
    hemoglobin?: number; // g/dL
    ferritin?: number;
  };
  thyroid?: {
    tsh?: number; // mIU/L
    t4?: number;
  };
  kidney?: {
    creatinine?: number;
    egfr?: number;
    potassium?: number; // mEq/L
  };
  gout?: {
    uricAcid?: number; // mg/dL
  };
  liver?: {
    alt?: number; // U/L
    ast?: number;
  };
  pcos?: {
    fastingInsulin?: number;
    testosterone?: number;
  };
  conditionNotes?: Record<string, string>;
}

export interface UserProfile {
  name: string;
  age: number;
  weight: number; // kg
  height: number; // cm
  gender: 'male' | 'female' | 'other';
  bloodGroup?: string;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active';
  dietaryRestrictions: string[];
  allergies: string[];
  healthConditions: string[];
  healthMetrics: UserHealthMetrics;
  healthGoals: string;
  targetWeight?: number;
  weeklyGoal?: number; // kg per week
  weightHistory: WeightEntry[];
}

export interface MacroNutrients {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber?: number;
  sugar?: number;
}

export interface IngredientDetail {
  name: string;
  impact: string;
  status: 'safe' | 'caution' | 'warning';
}

export interface HealthAnalysis {
  healthScore: number;
  riskLevel: 'safe' | 'moderate' | 'high';
  consumptionVerdict: 'EAT' | 'LIMIT' | 'AVOID';
  verdictReason: string;
  isHealthy: boolean;
  summary: string;
  warnings: string[];
  recommendations: string[];
  alternatives: string[];
  diseaseImpacts: string[];
  allergenAlerts: string[];
}

export interface FoodAnalysisResult {
  scanType: 'dish' | 'label';
  identifiedItem: string;
  confidence: number;
  ingredients: IngredientDetail[];
  nutrition: MacroNutrients;
  healthAnalysis: HealthAnalysis;
  imageUrl?: string;
  timestamp?: number;
}

export enum AppView {
  ONBOARDING = 'ONBOARDING',
  DASHBOARD = 'DASHBOARD',
  SCAN = 'SCAN',
  RESULTS = 'RESULTS',
  HISTORY = 'HISTORY',
  TRAINING_GUIDE = 'TRAINING_GUIDE',
  MODEL_MANAGEMENT = 'MODEL_MANAGEMENT',
  STORAGE = 'STORAGE'
}

export type OfflineModelId = 'uec100' | 'indian';
