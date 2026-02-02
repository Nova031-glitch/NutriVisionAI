
import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, FoodAnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    scanType: { type: Type.STRING, enum: ['dish', 'label'] },
    identifiedItem: { type: Type.STRING, description: "Name of the food dish or product" },
    confidence: { type: Type.NUMBER, description: "Confidence score 0-100" },
    ingredients: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          impact: { type: Type.STRING },
          status: { type: Type.STRING, enum: ['safe', 'caution', 'warning'] }
        },
        required: ["name", "impact", "status"]
      }
    },
    nutrition: {
      type: Type.OBJECT,
      properties: {
        calories: { type: Type.NUMBER },
        protein: { type: Type.NUMBER },
        carbs: { type: Type.NUMBER },
        fats: { type: Type.NUMBER },
        fiber: { type: Type.NUMBER },
        sugar: { type: Type.NUMBER }
      },
      required: ["calories", "protein", "carbs", "fats"]
    },
    healthAnalysis: {
      type: Type.OBJECT,
      properties: {
        healthScore: { type: Type.NUMBER, description: "1-100 score. Personalized based on user profile." },
        riskLevel: { type: Type.STRING, enum: ['safe', 'moderate', 'high'] },
        consumptionVerdict: { type: Type.STRING, enum: ['EAT', 'LIMIT', 'AVOID'], description: "Personalized recommendation." },
        verdictReason: { type: Type.STRING, description: "Brief explanation focusing on user specific health factors." },
        isHealthy: { type: Type.BOOLEAN },
        summary: { type: Type.STRING },
        warnings: { type: Type.ARRAY, items: { type: Type.STRING } },
        recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
        alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
        diseaseImpacts: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING },
          description: "Specific impact of this food on the user's listed conditions."
        },
        allergenAlerts: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING },
          description: "Alerts ONLY for user's specific allergies." 
        }
      },
      required: ["healthScore", "riskLevel", "consumptionVerdict", "verdictReason", "isHealthy", "summary", "warnings", "recommendations", "diseaseImpacts", "allergenAlerts"]
    }
  },
  required: ["scanType", "identifiedItem", "nutrition", "healthAnalysis", "ingredients"]
};

const reportSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    age: { type: Type.NUMBER },
    height: { type: Type.NUMBER },
    healthConditions: { type: Type.ARRAY, items: { type: Type.STRING } },
    allergies: { type: Type.ARRAY, items: { type: Type.STRING } },
    healthGoals: { type: Type.STRING },
    healthMetrics: {
      type: Type.OBJECT,
      properties: {
        diabetes: {
          type: Type.OBJECT,
          properties: {
            unit: { type: Type.STRING, enum: ['mg/dL', 'mmol/L'] },
            fastingSugar: { type: Type.NUMBER },
            postMealSugar: { type: Type.NUMBER },
            hba1c: { type: Type.NUMBER }
          }
        },
        hypertension: {
          type: Type.OBJECT,
          properties: {
            systolic: { type: Type.NUMBER },
            diastolic: { type: Type.NUMBER }
          }
        }
      }
    }
  }
};

export const analyzeFoodImage = async (
  imageBase64: string,
  userProfile: UserProfile,
  mode: 'auto' | 'dish' | 'label'
): Promise<FoodAnalysisResult> => {

  const m = userProfile.healthMetrics;
  const hasConditions = userProfile.healthConditions.length > 0;
  const hasAllergies = userProfile.allergies.length > 0;
  
  const metricsContext = `
    USER CLINICAL CONTEXT:
    - Conditions: ${userProfile.healthConditions.join(', ') || 'NONE - Standard Healthy Profile'}
    - Allergies: ${userProfile.allergies.join(', ') || 'NONE'}
    - Age: ${userProfile.age}, Weight: ${userProfile.weight || 70}kg
    ${m.diabetes ? `- Diabetes Data: Fasting ${m.diabetes.fastingSugar}, Post-Meal ${m.diabetes.postMealSugar}, HbA1c ${m.diabetes.hba1c}%` : ''}
    ${m.hypertension ? `- BP Data: ${m.hypertension.systolic}/${m.hypertension.diastolic}` : ''}
  `;

  const prompt = `
    Analyze this food image for the following user:
    ${metricsContext}

    STRICT SCORING RULES:
    1. NO CONDITIONS: If the user has 'NONE' conditions, provide a GENERAL nutritional score (1-100) based on standard healthy eating guidelines. Do NOT penalize for chronic risks that don't exist for this user.
    2. NO ALLERGIES: If 'Allergies: NONE' is stated, the allergenAlerts array MUST be empty. Do NOT report general food allergens (like milk or nuts) unless the user specifically has those allergies.
    3. CLINICAL IMPACT: Only use clinical penalties if the user HAS the relevant condition (e.g., be strict with sugar ONLY if they have Diabetes).
    4. VERDICT LOGIC: 
       - If Allergies matched: AVOID.
       - If high clinical risk for existing condition: LIMIT or AVOID.
       - Otherwise: EAT.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: analysisSchema,
        systemInstruction: "You are an expert clinical dietitian. You only provide warnings for conditions and allergies that the user actually has in their profile. If the profile is healthy, evaluate based on general nutritional excellence.",
        temperature: 0.1
      }
    });

    if (response.text) {
      const cleanText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
      const result = JSON.parse(cleanText) as FoodAnalysisResult;
      result.timestamp = Date.now();
      return result;
    }
    throw new Error("Empty AI response");
  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    throw new Error("Failed to analyze food.");
  }
};

export const analyzeMedicalReport = async (imageBase64: string): Promise<Partial<UserProfile>> => {
  const prompt = `Analyze medical lab report for identity, biomarkers, and condition inference. Map to JSON schema.`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { mimeType: 'image/jpeg', data: imageBase64 } }, { text: prompt }] },
      config: { responseMimeType: 'application/json', responseSchema: reportSchema, temperature: 0.1 }
    });
    return response.text ? JSON.parse(response.text.replace(/```json/g, '').replace(/```/g, '').trim()) : {};
  } catch (error) {
    throw new Error("Failed to process medical report.");
  }
};
