// Equações e cálculos apresentados como apoio; a nutricionista deve validar a escolha clínica.
export function mifflinStJeor({ sex, weightKg, heightCm, age }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === 'female' ? base - 161 : base + 5);
}
export function harrisBenedictRevised({ sex, weightKg, heightCm, age }) {
  const value = sex === 'female'
    ? 447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.330 * age
    : 88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * age;
  return Math.round(value);
}
export function calculateEnergy({ geb, activityFactor = 1.2, injuryFactor = 1 }) {
  return Math.round(geb * activityFactor * injuryFactor);
}
export function calculateMacros({ kcal, proteinPct = 20, carbsPct = 50, fatPct = 30 }) {
  if (proteinPct + carbsPct + fatPct !== 100) throw new Error('A soma dos percentuais deve ser 100%.');
  return {
    proteinG: Math.round(kcal * proteinPct / 100 / 4),
    carbsG: Math.round(kcal * carbsPct / 100 / 4),
    fatG: Math.round(kcal * fatPct / 100 / 9)
  };
}
export function calculateBmi(weightKg, heightCm) {
  const h = heightCm / 100;
  return Number((weightKg / (h * h)).toFixed(1));
}