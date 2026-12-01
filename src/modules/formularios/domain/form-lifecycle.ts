import type { FormStatus } from './types';

export function canEditForm(status: FormStatus): boolean {
  return status === 'unpublished';
}
