import { z } from 'zod';
import { publicRepository } from '../repositories/PublicRepository.js';
import { ValidationError } from '../exceptions/ValidationError.js';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const emergenciesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  blood_group: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => BLOOD_GROUPS.includes(v), {
      message: 'Invalid blood group filter'
    })
    .optional(),
  city_id: z.coerce.number().int().positive('Invalid city filter').optional()
});

export class PublicService {
  constructor(publicRepo = publicRepository) {
    this.publicRepo = publicRepo;
  }

  /**
   * Fetches real-time aggregated public platform metrics
   */
  async getStats() {
    const stats = await this.publicRepo.getPlatformStats();
    return {
      activeRequests: stats.active_requests,
      registeredDonors: stats.registered_donors,
      unitsFulfilled: stats.units_fulfilled,
      verifiedHospitals: stats.verified_hospitals,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Fetches paginated, Zod-validated, sanitized emergency requests
   */
  async getActiveEmergencies({ page = 1, limit = 10, bloodGroup = null, cityId = null }) {
    const rawQuery = {
      ...(page !== undefined && page !== '' && { page }),
      ...(limit !== undefined && limit !== '' && { limit }),
      ...(bloodGroup !== undefined && bloodGroup !== null && bloodGroup !== '' && {
        blood_group: bloodGroup
      }),
      ...(cityId !== undefined && cityId !== null && cityId !== '' && { city_id: cityId })
    };

    const parsed = emergenciesQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0];
      throw new ValidationError(firstErr.message, { field: firstErr.path.join('.') });
    }

    return await this.publicRepo.getActiveEmergencies({
      page: parsed.data.page,
      limit: parsed.data.limit,
      bloodGroup: parsed.data.blood_group || null,
      cityId: parsed.data.city_id || null
    });
  }
}

export const publicService = new PublicService();
