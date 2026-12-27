import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { core } from 'zod';
import { ApiError } from '../api/client';

// Понятные тексты вместо стандартных сообщений Zod. Сами правила остаются в @memehub/shared.
export function describeIssue(issue: core.$ZodRawIssue): string | undefined {
  if (issue.code === 'too_small') {
    if (issue.origin === 'number') return 'Pick one from the list.';
    return Number(issue.minimum) <= 1
      ? 'Fill this in.'
      : `Use at least ${issue.minimum} characters.`;
  }
  if (issue.code === 'too_big') {
    return issue.origin === 'array'
      ? `Add at most ${issue.maximum} tags.`
      : `Use at most ${issue.maximum} characters.`;
  }
  if (issue.code === 'invalid_format' && issue.format === 'email') {
    return 'Enter an email like name@example.com.';
  }
  return undefined;
}

// Ошибки валидации с бэкенда показываем у тех же полей. true — все ошибки нашли своё поле
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
) {
  if (!(error instanceof ApiError) || error.details.length === 0) return false;
  let allMatched = true;
  for (const { path, message } of error.details) {
    const field = fields.find((name) => name === path.split('.')[0]);
    if (field) setError(field, { message });
    else allMatched = false;
  }
  return allMatched;
}
