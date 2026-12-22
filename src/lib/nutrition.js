// Equações e cálculos de apoio. A escolha clínica é sempre da nutricionista.

const round = (n, d = 0) => Number(n.toFixed(d));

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

export const EQUATIONS = {
  mifflin: { label: 'Mifflin-St Jeor (1990)', fn: mifflinStJeor },
  harris: { label: 'Harris-Benedict revisada (1984)', fn: harrisBenedictRevised },
};

export const ACTIVITY = [
  { value: 1.2, label: 'Sedentário' },
  { value: 1.375, label: 'Leve' },
  { value: 1.55, label: 'Moderado' },
  { value: 1.725, label: 'Alto' },
  { value: 1.9, label: 'Muito alto' },
];

export function calculateEnergy({ geb, activityFactor = 1.2, injuryFactor = 1 }) {
  return Math.round(geb * activityFactor * injuryFactor);
}

export function calculateMacros({ kcal, proteinPct = 20, carbsPct = 50, fatPct = 30 }) {
  if (Math.abs(proteinPct + carbsPct + fatPct - 100) > 0.01) throw new Error('A soma dos percentuais deve ser 100%.');
  return {
    proteinG: Math.round(kcal * proteinPct / 100 / 4),
    carbsG: Math.round(kcal * carbsPct / 100 / 4),
    fatG: Math.round(kcal * fatPct / 100 / 9),
  };
}

export function calculateBmi(weightKg, heightCm) {
  if (!(weightKg > 0) || !(heightCm > 0)) return null;
  const h = heightCm / 100;
  return round(weightKg / (h * h), 1);
}

// Adultos: OMS. 60 anos ou mais: Lipschitz (1994), usado pelo SISVAN.
export function classifyBmi(bmi, age) {
  if (bmi == null) return null;
  if (age == null) return { label: 'Informe o nascimento para classificar', tone: 'neutral' };
  if (age < 20) return { label: 'Usar curvas de crescimento da OMS', tone: 'neutral' };
  if (age >= 60) {
    if (bmi < 22) return { label: 'Baixo peso (idoso)', tone: 'warn' };
    if (bmi <= 27) return { label: 'Eutrofia (idoso)', tone: 'good' };
    return { label: 'Sobrepeso (idoso)', tone: 'warn' };
  }
  if (bmi < 18.5) return { label: 'Baixo peso', tone: 'warn' };
  if (bmi < 25) return { label: 'Eutrofia', tone: 'good' };
  if (bmi < 30) return { label: 'Sobrepeso', tone: 'warn' };
  if (bmi < 35) return { label: 'Obesidade grau I', tone: 'bad' };
  if (bmi < 40) return { label: 'Obesidade grau II', tone: 'bad' };
  return { label: 'Obesidade grau III', tone: 'bad' };
}

export function waistHipRatio(waist, hip) {
  return waist > 0 && hip > 0 ? round(waist / hip, 2) : null;
}

export const SKINFOLDS = {
  triceps: 'Tricipital',
  subscapular: 'Subescapular',
  chest: 'Peitoral',
  midaxillary: 'Axilar média',
  suprailiac: 'Suprailíaca',
  abdominal: 'Abdominal',
  thigh: 'Coxa',
};

const JP3 = { male: ['chest', 'abdominal', 'thigh'], female: ['triceps', 'suprailiac', 'thigh'] };

// Jackson & Pollock (1978) e Jackson, Pollock & Ward (1980); % de gordura por Siri (1961).
// Usa 7 dobras quando todas estão preenchidas; senão, 3 dobras.
export function bodyFatFromSkinfolds({ sex, age, folds }) {
  if (!['male', 'female'].includes(sex) || !(age >= 18)) return null;
  const sum = keys => keys.every(k => folds[k] > 0) ? keys.reduce((t, k) => t + folds[k], 0) : null;
  const s7 = sum(Object.keys(SKINFOLDS));
  const s3 = sum(JP3[sex]);
  let density, protocol;
  if (s7) {
    protocol = 'Jackson-Pollock 7 dobras';
    density = sex === 'male'
      ? 1.112 - 0.00043499 * s7 + 0.00000055 * s7 ** 2 - 0.00028826 * age
      : 1.097 - 0.00046971 * s7 + 0.00000056 * s7 ** 2 - 0.00012828 * age;
  } else if (s3) {
    protocol = 'Jackson-Pollock 3 dobras';
    density = sex === 'male'
      ? 1.10938 - 0.0008267 * s3 + 0.0000016 * s3 ** 2 - 0.0002574 * age
      : 1.0994921 - 0.0009929 * s3 + 0.0000023 * s3 ** 2 - 0.0001392 * age;
  } else return null;
  return { pct: round(495 / density - 450, 1), protocol };
}

const NUTRIENTS = ['kcal', 'p', 'c', 'f', 'fiber'];

// Cada item guarda os valores por 100 g, então o plano não muda se a tabela mudar.
export function itemTotals(item) {
  const k = (item.grams || 0) / 100;
  return Object.fromEntries(NUTRIENTS.map(n => [n, Math.max(0, item.per100?.[n] || 0) * k]));
}

export function sumTotals(list) {
  return list.reduce((acc, t) => {
    NUTRIENTS.forEach(n => { acc[n] += t[n]; });
    return acc;
  }, { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 });
}

export const mealTotals = meal => sumTotals((meal.items || []).map(itemTotals));
export const planTotals = meals => sumTotals((meals || []).map(mealTotals));

export function macroShare({ p, c, f }) {
  const kp = p * 4, kc = c * 4, kf = f * 9, total = kp + kc + kf;
  if (!total) return { p: 0, c: 0, f: 0 };
  return { p: kp / total * 100, c: kc / total * 100, f: kf / total * 100 };
}
