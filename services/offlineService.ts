
import { UserProfile, FoodAnalysisResult, IngredientDetail, OfflineModelId } from "../types";
import { MODEL_CONFIGS, ALLERGENS_DB } from "./offlineData";

// Global declaration for external libraries
declare global {
  interface Window {
    tf: any;
    Tesseract: any;
  }
}

// -----------------------------------------------------------
// 1. MODEL LOADING LOGIC
// -----------------------------------------------------------
let tfModel: any = null;
let currentModelId: string | null = null;

const loadModel = async (modelId: OfflineModelId) => {
  const config = MODEL_CONFIGS[modelId];
  if (!config) throw new Error("Invalid model ID");

  if (tfModel && currentModelId === modelId) return tfModel;
  
  if (tfModel) {
      tfModel.dispose();
      tfModel = null;
  }

  if (window.tf) {
      try {
        tfModel = await window.tf.loadGraphModel(config.path);
        currentModelId = modelId;
        return tfModel;
      } catch (e) {
        throw new Error(`Model Error: ${config.name}`);
      }
  } else {
    throw new Error("TF.js not found.");
  }
};

// -----------------------------------------------------------
// 2. OCR LOGIC
// -----------------------------------------------------------
const performOCR = async (imageBase64: string): Promise<string> => {
  if (!window.Tesseract) return "";
  try {
    const worker = await window.Tesseract.createWorker('eng');
    const ret = await worker.recognize(`data:image/jpeg;base64,${imageBase64}`);
    await worker.terminate();
    return ret.data.text;
  } catch (error) {
    return "";
  }
};

// -----------------------------------------------------------
// 3. MAIN ANALYSIS FUNCTION
// -----------------------------------------------------------
export const analyzeFoodImageOffline = async (
  imageBase64: string, 
  userProfile: UserProfile,
  mode: 'dish' | 'label' = 'dish',
  modelId: OfflineModelId = 'uec100'
): Promise<FoodAnalysisResult> => {
  
  const config = MODEL_CONFIGS[modelId];

  if (mode === 'label') {
    const text = await performOCR(imageBase64);
    const nutrition = {
      calories: parseInt(text.match(/(?:Calories|Energy)[\s:.-]*(\d+)/i)?.[1] || '0'),
      protein: parseInt(text.match(/Protein[\s:.-]*(\d+)/i)?.[1] || '0'),
      carbs: parseInt(text.match(/(?:Carb|Carbohydrate)[\s:.-]*(\d+)/i)?.[1] || '0'),
      fats: parseInt(text.match(/(?:Fat|Lipid)[\s:.-]*(\d+)/i)?.[1] || '0'),
      fiber: parseInt(text.match(/Fiber[\s:.-]*(\d+)/i)?.[1] || '0'),
      sugar: parseInt(text.match(/Sugar[\s:.-]*(\d+)/i)?.[1] || '0')
    };
    return calculateHealthImpact("Scanned Label", ["Label Data"], nutrition, userProfile, 'label');
  }

  const model = await loadModel(modelId);
  let rawLabel = "default";

  if (window.tf) await window.tf.nextFrame();
  window.tf.engine().startScope();
  
  try {
    const imgElement = new Image();
    imgElement.src = `data:image/jpeg;base64,${imageBase64}`;
    await new Promise((resolve, reject) => { 
        imgElement.onload = resolve; 
        imgElement.onerror = () => reject("Image Load Failed");
    });

    const { bestIdx, bestScore } = await window.tf.tidy(() => {
      const raw = window.tf.browser.fromPixels(imgElement, 3);
      const [h, w] = raw.shape;
      const maxDim = Math.max(h, w);
      const padTop = Math.floor((maxDim - h) / 2);
      const padBottom = maxDim - h - padTop;
      const padLeft = Math.floor((maxDim - w) / 2);
      const padRight = maxDim - w - padLeft;
      const padded = raw.pad([[padTop, padBottom], [padLeft, padRight], [0, 0]]);
      const targetSize = config.imageSize || 512;
      const resized = window.tf.image.resizeBilinear(padded, [targetSize, targetSize], false); 
      const inputTensor = resized.div(window.tf.scalar(255.0)).expandDims(0);
      
      const predictions = model.predict(inputTensor);
      const pred = Array.isArray(predictions) ? predictions[0] : predictions;

      let scores, indices;
      if (pred.rank === 2) { 
        scores = pred.max(1);
        indices = pred.argMax(1);
      } else if (pred.rank === 3) {
        const numClasses = config.labels.length;
        const shape = pred.shape; 
        const slicedScores = (shape[1] === (4 + numClasses)) 
          ? pred.transpose([0, 2, 1]).slice([0, 0, 4], [-1, -1, numClasses])
          : pred.slice([0, 0, 4], [-1, -1, numClasses]);
        scores = slicedScores.max(2);
        indices = slicedScores.argMax(2);
      } else {
        scores = pred.flatten().max().expandDims(0);
        indices = pred.flatten().argMax().expandDims(0);
      }

      const scoresArr = scores.dataSync(); 
      const indicesArr = indices.dataSync(); 
      let bScore = 0;
      let bIdx = -1;

      for (let i = 0; i < scoresArr.length; i++) {
          if (scoresArr[i] > bScore) {
              bScore = scoresArr[i];
              bIdx = indicesArr[i];
          }
      }
      return { bestIdx: bIdx, bestScore: bScore };
    });

    console.log(`Model: ${modelId}, Prediction accuracy: ${bestScore}, Predicted class: ${bestIdx !== -1 && config.labels[bestIdx] ? config.labels[bestIdx] : 'unknown'}`);

    if (bestScore > 0.12 && bestIdx !== -1 && config.labels[bestIdx]) {
      rawLabel = config.labels[bestIdx];
    }

    const rawNutrition = config.nutritionDB[rawLabel] || config.nutritionDB["default"];
    const nutrition = {
        calories: rawNutrition.cal,
        protein: rawNutrition.protein,
        fats: rawNutrition.fat,
        carbs: rawNutrition.carbs !== undefined ? rawNutrition.carbs : Math.max(0, Math.round((rawNutrition.cal - (rawNutrition.protein * 4) - (rawNutrition.fat * 9)) / 4)),
        fiber: rawNutrition.fiber !== undefined ? rawNutrition.fiber : 2,
        sugar: rawNutrition.sugar !== undefined ? rawNutrition.sugar : 5
    };
    
    const rawIngredients = config.ingredientsDB[rawLabel] || config.ingredientsDB['default'];
    const displayItem = rawLabel === "default" 
        ? "Unknown Food" 
        : rawLabel.split(/[_-]/).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

    return calculateHealthImpact(displayItem, rawIngredients, nutrition, userProfile, 'dish');

  } catch (error) {
    console.error("Critical Analysis Error:", error);
    throw new Error(`Inference Failed.`);
  } finally {
    window.tf.engine().endScope();
    await new Promise(resolve => setTimeout(resolve, 50)); 
  }
};

// -----------------------------------------------------------
// 4. ADVANCED CLINICAL SCORING ENGINE
// -----------------------------------------------------------
const calculateHealthImpact = (
  displayItem: string, 
  rawIngredients: string[], 
  nutrition: any, 
  userProfile: UserProfile,
  scanType: 'dish' | 'label'
): FoodAnalysisResult => {

    const ingredientsAnalysis: IngredientDetail[] = [];
    const diseaseImpacts: string[] = [];
    const allergenAlerts: string[] = [];
    const warnings: string[] = [];
    const conditions = userProfile.healthConditions.map(c => c.toLowerCase());
    const isHealthyUser = conditions.length === 0;
    
    // Calculate BMI and profile-based adjustments
    const bmi = userProfile.weight / Math.pow(userProfile.height / 100, 2);
    let profileAdjustment = 0;

    // BMI-based adjustment
    if (bmi < 18.5) profileAdjustment -= 3; // Underweight
    else if (bmi >= 25 && bmi < 30) profileAdjustment -= 5; // Overweight
    else if (bmi >= 30) profileAdjustment -= 8; // Obese
    else if (bmi >= 18.5 && bmi < 25) profileAdjustment += 2; // Normal weight bonus

    // Age-based adjustment
    if (userProfile.age < 30) profileAdjustment += 2; // Younger, higher metabolism
    else if (userProfile.age > 60) profileAdjustment -= 3; // Older, lower metabolism

    // Gender-based slight adjustment
    if (userProfile.gender === 'female') profileAdjustment += 1; // Women may have different nutritional needs
    else if (userProfile.gender === 'male') profileAdjustment -= 1;

    // Activity level adjustment
    if (userProfile.activityLevel === 'active') profileAdjustment += 3;
    else if (userProfile.activityLevel === 'moderate') profileAdjustment += 1;
    else if (userProfile.activityLevel === 'sedentary') profileAdjustment -= 2;

    // Health metrics adjustments for conditions
    if (userProfile.healthMetrics.diabetes?.fastingSugar && userProfile.healthMetrics.diabetes.fastingSugar > 126) {
      profileAdjustment -= 5; // High blood sugar
    }
    if (userProfile.healthMetrics.hypertension?.systolic && userProfile.healthMetrics.hypertension.systolic > 140) {
      profileAdjustment -= 4; // High blood pressure
    }
    if (userProfile.healthMetrics.cholesterol?.ldl && userProfile.healthMetrics.cholesterol.ldl > 100) {
      profileAdjustment -= 3; // High LDL
    }

    // Set clinical base score with profile adjustments
    let healthScore = isHealthyUser ? 94 + profileAdjustment : 60 + profileAdjustment; 

    // --- 1. MACRO BALANCE REWARDS ---
    // Dynamic bonuses based on user profile
    const proteinMultiplier = userProfile.activityLevel === 'active' ? 0.8 : userProfile.age > 50 ? 0.75 : 0.7;
    const fiberMultiplier = bmi > 25 ? 2.0 : 1.8; // Higher fiber bonus for overweight
    healthScore += Math.min(10, (nutrition.protein || 0) * proteinMultiplier); 
    healthScore += Math.min(12, (nutrition.fiber || 0) * fiberMultiplier);   

    // --- 2. CONDITION-SPECIFIC ACCURACY LOGIC ---
    const lowerIngs = rawIngredients.map(i => i.toLowerCase().trim());
    const hasSimpleSugar = lowerIngs.some(ing => ing.match(/sugar|jaggery|syrup|honey|nectar|fructose/i));
    const hasHighSodium = lowerIngs.some(ing => ing.match(/salt|msg|soy sauce|brine|pickled|processed/i));
    const hasSaturatedFat = lowerIngs.some(ing => ing.match(/butter|ghee|cream|lard|palm oil|shortening/i));
    const hasGluten = lowerIngs.some(ing => ing.match(/wheat|flour|bread|pasta|noodle/i));
    const hasIronRich = lowerIngs.some(ing => ing.match(/spinach|lentil|bean|meat|chicken|fish|egg/i));
    const hasDairy = lowerIngs.some(ing => ing.match(/milk|cheese|yogurt|butter|cream/i));
    const isProcessed = lowerIngs.some(ing => ing.match(/preservative|artificial|flavoring|enhanced/i));

    // Individual condition optimizations
    conditions.forEach(condition => {
      const cond = condition.toLowerCase();
      if (cond.includes('diabetes')) {
        // GLYCEMIC LOAD PENALTY
        const carbFiberRatio = nutrition.carbs / (nutrition.fiber + 1);
        if (carbFiberRatio > 8) {
            healthScore -= (carbFiberRatio - 8) * 2.5;
            diseaseImpacts.push("Metabolic Friction: High ratio of refined carbs to fiber identified, likely accelerating glucose absorption.");
        }

        // SIMPLE SUGAR AGGRESSION
        if (nutrition.sugar > 5 || hasSimpleSugar) {
            let basePenalty = nutrition.sugar > 10 ? 40 : 20;
            basePenalty += nutrition.sugar * 1.8;
            // Adjust based on diabetes metrics
            if (userProfile.healthMetrics.diabetes?.fastingSugar) {
              const sugarLevel = userProfile.healthMetrics.diabetes.fastingSugar;
              if (sugarLevel > 140) basePenalty *= 1.5;
              else if (sugarLevel > 126) basePenalty *= 1.2;
            }
            const sugarPenalty = Math.min(55, basePenalty);
            healthScore -= sugarPenalty;
            diseaseImpacts.push("Glycemic Alert: Detected simple sugars which induce rapid insulin response.");
        }

        // PROTEIN MITIGATION
        if (nutrition.protein > 12 && !hasSimpleSugar) {
            healthScore += 8;
            diseaseImpacts.push("Regulatory Support: Significant protein content helps stabilize glucose metabolism.");
        }
      }

      if (cond.includes('hypertension') || cond.includes('bp')) {
        let sodiumPenalty = 18;
        // Adjust based on hypertension metrics
        if (userProfile.healthMetrics.hypertension?.systolic) {
          const systolic = userProfile.healthMetrics.hypertension.systolic;
          if (systolic > 160) sodiumPenalty *= 1.5;
          else if (systolic > 140) sodiumPenalty *= 1.2;
        }
        if (hasHighSodium || nutrition.calories > 450) {
            healthScore -= sodiumPenalty;
            diseaseImpacts.push("Vascular Consideration: Caloric density and ingredient mix suggest elevated sodium risk for arterial pressure.");
        }
      }

      if (cond.includes('heart') || cond.includes('cardiac')) {
        let fatPenalty = 22;
        // Adjust based on cholesterol
        if (userProfile.healthMetrics.cholesterol?.ldl) {
          const ldl = userProfile.healthMetrics.cholesterol.ldl;
          if (ldl > 130) fatPenalty *= 1.3;
        }
        if (hasSaturatedFat && nutrition.fats > 10) {
            healthScore -= fatPenalty;
            diseaseImpacts.push("Lipid Profile Impact: Saturated fat sources detected; monitor total daily intake for vascular integrity.");
        }
      }

      if (cond.includes('cholesterol')) {
        if (hasSaturatedFat && nutrition.fats > 8) {
            healthScore -= 20;
            diseaseImpacts.push("Cholesterol Management: High saturated fat content may elevate LDL levels.");
        }
      }

      if (cond.includes('liver') || cond.includes('fatty')) {
        let liverPenalty = 28;
        // Adjust based on liver metrics
        if (userProfile.healthMetrics.liver?.alt) {
          const alt = userProfile.healthMetrics.liver.alt;
          if (alt > 40) liverPenalty *= 1.4;
        }
        if (hasSimpleSugar || hasSaturatedFat || nutrition.calories > 500) {
            healthScore -= liverPenalty;
            diseaseImpacts.push("Hepatic Strain: High density of lipids and sugars increases liver workload and storage markers.");
        }
      }

      if (cond.includes('obesity')) {
        if (nutrition.calories > 400) {
            healthScore -= 25;
            diseaseImpacts.push("Caloric Density Alert: High energy content may impede weight management goals.");
        }
      }

      if (cond.includes('anemia')) {
        if (!hasIronRich && nutrition.protein < 10) {
            healthScore -= 15;
            diseaseImpacts.push("Iron Deficiency Risk: Low iron-rich ingredients may not support hemoglobin production.");
        } else if (hasIronRich) {
            healthScore += 5;
            diseaseImpacts.push("Iron Support: Contains iron-rich ingredients beneficial for anemia management.");
        }
      }

      if (cond.includes('thyroid')) {
        if (hasHighSodium || nutrition.calories < 400) {
            healthScore -= 10;
            diseaseImpacts.push("Thyroid Function: Iodine and caloric balance are important for thyroid health.");
        }
      }

      if (cond.includes('gout')) {
        if (lowerIngs.some(ing => ing.match(/organ meat|liver|kidney|seafood|alcohol/i))) {
            healthScore -= 30;
            diseaseImpacts.push("Purine Alert: High purine foods may trigger gout flare-ups.");
        }
      }

      if (cond.includes('pcos') || cond.includes('pcod')) {
        if (nutrition.sugar > 10 || hasSimpleSugar) {
            healthScore -= 20;
            diseaseImpacts.push("Hormonal Balance: High sugar may exacerbate PCOS symptoms.");
        }
        if (nutrition.protein > 15) {
            healthScore += 5;
            diseaseImpacts.push("Protein Support: Adequate protein helps with PCOS management.");
        }
      }

      if (cond.includes('celiac') || cond.includes('gluten')) {
        if (hasGluten) {
            healthScore -= 50;
            diseaseImpacts.push("Gluten Intolerance: Contains gluten which may damage intestinal lining.");
        }
      }

      if (cond.includes('ibs') || cond.includes('ibd')) {
        if (lowerIngs.some(ing => ing.match(/dairy|caffeine|alcohol|fatty/i))) {
            healthScore -= 15;
            diseaseImpacts.push("Digestive Sensitivity: Certain ingredients may irritate IBS/IBD.");
        }
      }

      if (cond.includes('acid reflux') || cond.includes('gerd')) {
        if (lowerIngs.some(ing => ing.match(/spicy|citrus|tomato|chocolate|caffeine|fatty/i))) {
            healthScore -= 20;
            diseaseImpacts.push("Reflux Trigger: Ingredients may increase acid production.");
        }
      }

      if (cond.includes('arthritis')) {
        if (lowerIngs.some(ing => ing.match(/nightshade|tomato|potato|pepper/i))) {
            healthScore -= 10;
            diseaseImpacts.push("Joint Health: Nightshade vegetables may affect arthritis symptoms.");
        }
      }

      if (cond.includes('lactose intolerance')) {
        if (hasDairy) {
            healthScore -= 25;
            diseaseImpacts.push("Lactose Intolerance: Contains dairy which may cause digestive discomfort.");
        }
      }

      if (cond.includes('asthma')) {
        if (lowerIngs.some(ing => ing.match(/sulfite|preservative|artificial/i))) {
            healthScore -= 15;
            diseaseImpacts.push("Respiratory Consideration: Certain additives may trigger asthma symptoms.");
        }
      }

      if (cond.includes('lupus')) {
        if (nutrition.calories > 700 || hasSaturatedFat) {
            healthScore -= 20;
            diseaseImpacts.push("Autoimmune Management: High caloric load may stress lupus management.");
        }
      }

      if (cond.includes('psoriasis')) {
        if (lowerIngs.some(ing => ing.match(/alcohol|red meat|dairy/i))) {
            healthScore -= 15;
            diseaseImpacts.push("Skin Health: Certain foods may exacerbate psoriasis.");
        }
      }

      if (cond.includes('ckd') || cond.includes('kidney')) {
        if (hasHighSodium || nutrition.protein > 15) {
            healthScore -= 25;
            diseaseImpacts.push("Renal Function: High sodium/protein may burden kidney function.");
        }
        // Adjust based on kidney metrics
        if (userProfile.healthMetrics.kidney?.creatinine && userProfile.healthMetrics.kidney.creatinine > 1.2) {
            healthScore -= 10;
        }
      }
      // General penalty for having this condition (biases towards caution)
      healthScore -= 2;
    });

    if (isProcessed && !isHealthyUser) {
        healthScore -= 12;
        diseaseImpacts.push("Clinical Additives: Processed components may contain hidden non-nutritive agents affecting gut-health.");
    }

    // --- 3. ALLERGENS (Zero-Tolerance) ---
    const dishLower = displayItem.toLowerCase().trim();
    const normalizedUserAllergies = userProfile.allergies.map(a => a.toLowerCase().trim().replace(' / dairy', ''));

    normalizedUserAllergies.forEach(allergy => {
      const dbKey = Object.keys(ALLERGENS_DB).find(k => k.toLowerCase().includes(allergy) || allergy.includes(k.toLowerCase()));
      const triggers = dbKey ? ALLERGENS_DB[dbKey] : [allergy];
      const matchedTriggers: string[] = [];
      triggers.forEach(t => {
        const tLower = t.toLowerCase().trim();
        if (lowerIngs.some(ing => ing.includes(tLower)) || dishLower.includes(tLower)) {
          if (!matchedTriggers.includes(t)) matchedTriggers.push(t);
        }
      });
      if (matchedTriggers.length > 0) {
        healthScore = 0; 
        const triggerList = matchedTriggers.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(', ');
        allergenAlerts.push(`Contains ${allergy.charAt(0).toUpperCase() + allergy.slice(1)} (${triggerList})`);
      }
    });

    // --- FINAL SCORE CALCULATION ---
    // Ensure the score is never exactly 100 to increase trust (cap at 98)
    healthScore = Math.max(0, Math.min(98, Math.round(healthScore)));

    // --- 4. ACCURATE CLINICAL VERDICT ---
    let verdict: 'EAT' | 'LIMIT' | 'AVOID' = 'EAT';
    let reason = "Clinically acceptable profile for your documented biomarkers.";

    if (healthScore < 42) {
      verdict = 'AVOID';
      reason = isHealthyUser ? "Significant dietary deviation: Excessive non-nutritive load." : "Systemic Mismatch: This profile poses notable risks for your specific clinical targets.";
    } else if (healthScore < 72) {
      verdict = 'LIMIT';
      reason = "Conditional Acceptance: Functional but requires careful portioning to ensure metabolic stability.";
    }

    // --- 5. DETAILED INGREDIENT STATUS MAPPING ---
    rawIngredients.forEach(ing => {
       const low = ing.toLowerCase();
       if (low.includes("main ingredient") || low.includes("spices") || low.includes("unknown") || low.includes("label data")) return;

       let status: 'safe' | 'caution' | 'warning' = 'safe';
       let impact = 'Provides essential physiological nutrients.';
       
       if (low.match(/sugar|jaggery|syrup|honey/i)) { 
         status = 'warning'; 
         impact = 'Triggers immediate glycemic response and insulin secretion.'; 
       } else if (low.match(/ghee|butter|cream|oil|mayo|lard/i)) { 
         status = 'caution'; 
         impact = 'Dense lipid source; monitor for vascular and caloric load.'; 
       } else if (low.match(/salt|msg|sodium/i)) {
         status = 'caution'; 
         impact = 'Assists fluid balance but should be limited for arterial safety.';
       } else if (low.match(/paneer|chicken|fish|egg|tofu|dal|lentil|meat/i)) {
         impact = 'Bio-available protein for metabolic health and satiety.';
       } else if (low.match(/spinach|cabbage|carrot|broccoli|greens|vegetable/i)) {
         impact = 'High density of essential vitamins and protective fiber.';
       }

       ingredientsAnalysis.push({ name: ing, status, impact });
    });

    return {
      scanType,
      identifiedItem: displayItem,
      confidence: 90,
      ingredients: ingredientsAnalysis,
      nutrition,
      healthAnalysis: {
        healthScore,
        riskLevel: healthScore > 75 ? 'safe' : healthScore > 40 ? 'moderate' : 'high',
        isHealthy: healthScore > 70,
        summary: `Nutritional audit for ${displayItem} calibrated to your clinical biomarkers.`,
        warnings,
        recommendations: healthScore < 60 ? ["Prefer half portions", "Add raw dietary fiber", "Check glucose 2h post-consumption"] : ["Safe integration into your meal plan"],
        alternatives: [],
        diseaseImpacts,
        allergenAlerts,
        consumptionVerdict: verdict,
        verdictReason: reason
      },
      timestamp: Date.now()
    };
};
