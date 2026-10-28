import {
  AssessmentCalculationResult,
  AssessmentQuestion,
  AssessmentSeverityRange,
  AssessmentSubscaleCategory,
  AssessmentTemplate,
  CriticalFlagItem,
} from "@/type/assessment";

/**
 * Safe Arithmetic Parser & Evaluator
 * Evaluates expressions like "(cat1 + cat2 + cat3) / 2" without using eval() or Function().
 * Supports: +, -, *, /, parentheses, float/int numbers, and category identifier tokens.
 */
export function evaluateSafeFormula(
  formula: string,
  variables: Record<string, number>
): number {
  if (!formula || typeof formula !== "string") {
    return 0;
  }

  // Tokenize expression into tokens: numbers, variable identifiers, operators, and parentheses
  const tokens: string[] = [];
  let i = 0;
  const clean = formula.trim();

  while (i < clean.length) {
    const ch = clean[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "(" || ch === ")") {
      tokens.push(ch);
      i++;
      continue;
    }

    // Number (including decimals)
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      while (i < clean.length && /[0-9.]/.test(clean[i])) {
        numStr += clean[i];
        i++;
      }
      tokens.push(numStr);
      continue;
    }

    // Variable identifier: letters, underscores, digits (e.g. cat1, anxiety_score)
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = "";
      while (i < clean.length && /[a-zA-Z0-9_]/.test(clean[i])) {
        ident += clean[i];
        i++;
      }
      tokens.push(ident);
      continue;
    }

    // Skip any unexpected character
    i++;
  }

  let tokenIndex = 0;

  function peek(): string | undefined {
    return tokens[tokenIndex];
  }

  function get(): string {
    return tokens[tokenIndex++];
  }

  // Expression: Term (('+' | '-') Term)*
  function parseExpression(): number {
    let result = parseTerm();

    while (peek() === "+" || peek() === "-") {
      const op = get();
      const nextTerm = parseTerm();
      if (op === "+") result += nextTerm;
      else result -= nextTerm;
    }

    return result;
  }

  // Term: Factor (('*' | '/') Factor)*
  function parseTerm(): number {
    let result = parseFactor();

    while (peek() === "*" || peek() === "/") {
      const op = get();
      const nextFactor = parseFactor();
      if (op === "*") {
        result *= nextFactor;
      } else {
        result = nextFactor === 0 ? 0 : result / nextFactor;
      }
    }

    return result;
  }

  // Factor: '(' Expression ')' | Number | Variable | Unary minus
  function parseFactor(): number {
    const token = get();

    if (!token) return 0;

    if (token === "+") {
      return parseFactor();
    }

    if (token === "-") {
      return -parseFactor();
    }

    if (token === "(") {
      const val = parseExpression();
      if (peek() === ")") {
        get(); // Consume ')'
      }
      return val;
    }

    // Check if numeric constant
    const num = Number(token);
    if (!Number.isNaN(num)) {
      return num;
    }

    // Check if variable (e.g. cat1, depression)
    if (Object.prototype.hasOwnProperty.call(variables, token)) {
      return Number(variables[token]) || 0;
    }

    // Case-insensitive fallback lookup for variables
    const lowerKey = token.toLowerCase();
    const matched = Object.keys(variables).find(
      (k) => k.toLowerCase() === lowerKey
    );
    if (matched) {
      return Number(variables[matched]) || 0;
    }

    return 0;
  }

  try {
    const finalVal = parseExpression();
    return Number.isFinite(finalVal) ? Math.round(finalVal * 100) / 100 : 0;
  } catch {
    return 0;
  }
}

/**
 * Matches a numeric score against a list of severity cutoff brackets.
 */
export function matchSeverityRange(
  score: number,
  ranges: AssessmentSeverityRange[]
): AssessmentSeverityRange | null {
  if (!ranges || ranges.length === 0) {
    return null;
  }

  for (const range of ranges) {
    if (score >= range.min && score <= range.max) {
      return range;
    }
  }

  // If score exceeds highest bracket, return highest
  const sorted = [...ranges].sort((a, b) => b.max - a.max);
  if (score > sorted[0].max) {
    return sorted[0];
  }

  // If score is lower than lowest bracket, return lowest
  const lowestSorted = [...ranges].sort((a, b) => a.min - b.min);
  if (score < lowestSorted[0].min) {
    return lowestSorted[0];
  }

  return null;
}

export interface UserSubmittedAnswer {
  selectedOptionIndex?: number | null;
  selectedOptionLabel?: string | null;
  score: number;
  textResponse?: string | null;
  subscaleId?: string | null;
}

/**
 * Complete Clinical Scoring Engine
 * Computes category scores, global marks, subscale evaluations, and critical item checks.
 */
export function calculateAssessmentSubmission(
  template: AssessmentTemplate,
  questions: AssessmentQuestion[],
  answers: Record<string, UserSubmittedAnswer>
): AssessmentCalculationResult {
  // 1. Calculate category / subscale scores
  const categoryScores: Record<string, number> = {};
  const categories = template.categories || [];

  for (const cat of categories) {
    const questionsInCat = questions.filter((q) => q.subscale_id === cat.id);
    const sum = questionsInCat.reduce((acc, q) => {
      const ans = answers[q.id];
      return acc + (ans?.score ?? 0);
    }, 0);

    let rawScore = sum;
    if (cat.aggregation === "AVERAGE" && questionsInCat.length > 0) {
      rawScore = sum / questionsInCat.length;
    }

    const multiplier = cat.multiplier ?? 1;
    categoryScores[cat.id] = Math.round(rawScore * multiplier * 100) / 100;
  }

  // Also calculate total sum of all answered question points
  const rawTotalSum = Object.values(answers).reduce(
    (acc, a) => acc + (a?.score ?? 0),
    0
  );

  // 2. Compute final mark according to calculation_type
  let totalScore = 0;

  switch (template.calculation_type) {
    case "TOTAL_SUM":
      totalScore = rawTotalSum;
      break;

    case "AVERAGE_SCORE":
      const answeredCount = Object.keys(answers).length;
      totalScore =
        answeredCount > 0
          ? Math.round((rawTotalSum / answeredCount) * 100) / 100
          : 0;
      break;

    case "CUSTOM_FORMULA":
      if (template.formula && template.formula.trim().length > 0) {
        // Variables include both individual category scores and 'points' / 'total' shorthand
        const formulaVars = {
          ...categoryScores,
          points: rawTotalSum,
          total: rawTotalSum,
        };
        totalScore = evaluateSafeFormula(template.formula, formulaVars);
      } else {
        totalScore = rawTotalSum;
      }
      break;

    case "SUBSCALE_ONLY":
      // For DASS-21, total score can be sum of all subscales for reference
      totalScore = Object.values(categoryScores).reduce(
        (acc, val) => acc + val,
        0
      );
      break;

    default:
      totalScore = rawTotalSum;
  }

  // 3. Match Severity
  const severity = matchSeverityRange(totalScore, template.global_ranges || []);

  // 4. Check for Critical Alert Thresholds (e.g. PHQ-9 Item 9 >= 1)
  const criticalFlags: CriticalFlagItem[] = [];

  for (const q of questions) {
    if (q.critical_alert_threshold != null) {
      const ans = answers[q.id];
      if (ans && ans.score >= q.critical_alert_threshold) {
        criticalFlags.push({
          question_id: q.id,
          prompt: q.prompt,
          selected_label: ans.selectedOptionLabel || `Score: ${ans.score}`,
          score: ans.score,
        });
      }
    }
  }

  // 5. Build objective interpretation summary
  let interpretationSummary = "";
  if (template.calculation_type === "SUBSCALE_ONLY") {
    // E.g. DASS-21: Summarize each subscale
    const subscaleSummaries: string[] = [];
    for (const cat of categories) {
      const score = categoryScores[cat.id] ?? 0;
      const range = cat.ranges ? matchSeverityRange(score, cat.ranges) : null;
      subscaleSummaries.push(
        `${cat.name}: ${score}${range ? ` (${range.label})` : ""}`
      );
    }
    interpretationSummary = subscaleSummaries.join(" | ");
  } else if (severity) {
    interpretationSummary = `${severity.label} (Score: ${totalScore})`;
    if (severity.description) {
      interpretationSummary += ` — ${severity.description}`;
    }
  } else {
    interpretationSummary = `Score: ${totalScore}`;
  }

  return {
    totalScore,
    categoryScores,
    severity,
    hasCriticalFlag: criticalFlags.length > 0,
    criticalFlags,
    interpretationSummary,
  };
}
