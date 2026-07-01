export type QuestionType =
  | "text"
  | "textarea"
  | "email"
  | "tel"
  | "url"
  | "number"
  | "date"
  | "color"
  | "select"
  | "multi_select"
  | "radio"
  | "checkbox"
  | "file"
  | "address"
  | "schedule"
  | "repeat_group"
  | "password"
  | "credential_group";

export type Option = { value: string; label: string };

export type Question = {
  id: string;
  section_id: string;
  slug: string;
  label: string;
  helper_text: string | null;
  placeholder: string | null;
  question_type: QuestionType;
  options: Option[];
  config: Record<string, unknown>;
  is_required: boolean;
  is_sensitive: boolean;
  sort_order: number;
  conditional_on_question_id: string | null;
  conditional_on_value: string | null;
};

export type Section = {
  id: string;
  service_id: string | null;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_core: boolean;
  conditional_on: string | null;
};

export type Answer = {
  id: string;
  question_id: string;
  value_text: string | null;
  value_json: unknown;
  is_encrypted: boolean;
  is_deleted: boolean;
};

export type StoredFile = {
  id: string;
  question_id: string;
  storage_path: string;
  original_filename: string;
  size_bytes: number | null;
};

/** Does the question count as "answered" for progress / required checks? */
export function isAnswered(
  q: Question,
  answer?: Answer,
  files?: StoredFile[],
): boolean {
  if (q.question_type === "file") {
    return (files?.length ?? 0) > 0;
  }
  if (!answer || answer.is_deleted) return false;
  if (answer.is_encrypted) return Boolean(answer.value_text);
  if (
    q.question_type === "multi_select" ||
    q.question_type === "address" ||
    q.question_type === "schedule" ||
    q.question_type === "repeat_group" ||
    q.question_type === "credential_group"
  ) {
    if (answer.value_json == null) return false;
    if (Array.isArray(answer.value_json)) return answer.value_json.length > 0;
    if (typeof answer.value_json === "object") {
      return Object.values(answer.value_json as Record<string, unknown>).some(
        (v) => v !== null && v !== "" && v !== undefined,
      );
    }
    return true;
  }
  if (answer.value_text === null || answer.value_text === "") return false;
  return true;
}

/** Section progress: { answered, total, requiredAnswered, requiredTotal } */
export function computeSectionProgress(
  questions: Question[],
  answers: Map<string, Answer>,
  files: Map<string, StoredFile[]>,
) {
  let answered = 0;
  let requiredAnswered = 0;
  let requiredTotal = 0;
  for (const q of questions) {
    const ans = answers.get(q.id);
    const fs = files.get(q.id);
    const done = isAnswered(q, ans, fs);
    if (done) answered += 1;
    if (q.is_required) {
      requiredTotal += 1;
      if (done) requiredAnswered += 1;
    }
  }
  const total = questions.length;
  return {
    answered,
    total,
    requiredAnswered,
    requiredTotal,
    // "Done" badge — every question in the section is answered.
    isComplete: total > 0 && answered === total,
    // Submit gate — all required answered, or there are no required at all.
    noBlockers: requiredTotal === 0 || requiredAnswered === requiredTotal,
  };
}
