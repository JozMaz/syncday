import { business } from './business';
import { clubs } from './clubs';
import { schools } from './schools';

export type { Audience, Moment, Role } from './types';

export const audiences = [schools, business, clubs];

export const audienceBySlug = (slug: string) => audiences.find((audience) => audience.slug === slug);
