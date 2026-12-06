import { z } from 'zod';
import { sanitizePlainText } from './sanitize.js';

// Regex patterns required by specification
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
export const CNIC_REGEX = /^\d{5}-\d{7}-\d$/;
export const MOBILE_REGEX = /^03\d{2}-\d{7}$/;

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

/**
 * Donor Registration Schema
 */
export const registerDonorSchema = z.object({
  name: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(2, 'Name must be at least 2 characters').max(150)),
  email: z.string().trim().email('Invalid email address format'),
  password: z
    .string()
    .regex(
      PASSWORD_REGEX,
      'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one digit'
    ),
  cnic: z.string().trim().regex(CNIC_REGEX, 'CNIC must match format 12345-1234567-1'),
  phone: z.string().trim().regex(MOBILE_REGEX, 'Mobile must match format 03XX-XXXXXXX'),
  blood_group: z.enum(BLOOD_GROUPS, {
    error: 'Invalid blood group. Allowed: A+, A-, B+, B-, AB+, AB-, O+, O-'
  }),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be in YYYY-MM-DD format')
    .refine((val) => !isNaN(Date.parse(val)), 'Invalid date of birth'),
  weight_kg: z.coerce
    .number()
    .min(30, 'Donor weight must be at least 30 kg')
    .max(250, 'Donor weight must be under 250 kg'),
  city_id: z.coerce.number().int().positive('Please select a valid city')
});

/**
 * Hospital Registration Schema
 */
export const registerHospitalSchema = z.object({
  name: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(2, 'Contact person name must be at least 2 characters').max(150)),
  email: z.string().trim().email('Invalid institutional email address format'),
  password: z
    .string()
    .regex(
      PASSWORD_REGEX,
      'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one digit'
    ),
  hospital_name: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(3, 'Hospital name must be at least 3 characters').max(200)),
  licence_no: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(3, 'Healthcare Commission License number is required').max(100)),
  city_id: z.coerce.number().int().positive('Please select a valid city')
});

/**
 * Login Schema
 */
export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
  remember_me: z.boolean().optional().default(false)
});
