export type StructuredModelResponse = {
  answers: string[];
  confidence?: number;
  explanation?: string;
  hint?: string;
  verdict?: string;
};

function clampConfidence(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(1, Math.max(0, value));
}

export function parseModelResponse(raw: string): StructuredModelResponse {
  const trimmed = raw.trim();
  const jsonCandidate = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    const parsed = JSON.parse(jsonCandidate) as Record<string, unknown>;
    const answers = Array.isArray(parsed.answers)
      ? parsed.answers.filter(
          (answer): answer is string => typeof answer === 'string' && answer.trim().length > 0
        )
      : [];
    return {
      answers: answers.map(answer => answer.trim()),
      confidence: clampConfidence(parsed.confidence),
      explanation: typeof parsed.explanation === 'string' ? parsed.explanation.trim() : undefined,
      hint: typeof parsed.hint === 'string' ? parsed.hint.trim() : undefined,
      verdict: typeof parsed.verdict === 'string' ? parsed.verdict.trim() : undefined
    };
  } catch {
    return {
      answers: trimmed
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
    };
  }
}

export function formatModelResponse(
  result: StructuredModelResponse,
  learningMode: 'answer' | 'hint' | 'explain' | 'review'
): string {
  if (learningMode === 'hint')
    return result.hint || result.explanation || result.answers.join('\n');
  if (learningMode === 'review') {
    return (
      [result.verdict, result.explanation].filter(Boolean).join('\n\n') || result.answers.join('\n')
    );
  }
  if (learningMode === 'explain') {
    return [
      result.answers.length ? `Odpověď: ${result.answers.join(', ')}` : '',
      result.explanation
    ]
      .filter(Boolean)
      .join('\n\n');
  }
  return result.answers.join('\n');
}
