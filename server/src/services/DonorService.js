import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { fileTypeFromFile } from 'file-type';
import { z } from 'zod';
import { donorRepository } from '../repositories/DonorRepository.js';
import { allocationService } from './AllocationService.js';
import { auditService, resolveAuditService } from './AuditService.js';
import { sanitizePlainText, PG_UUID_REGEX } from '../utils/sanitize.js';
import {
  ValidationError,
  NotFoundError,
  ConflictError
} from '../exceptions/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve('uploads/photos');

const uuidSchema = z.string().regex(PG_UUID_REGEX, 'Invalid UUID format');

// Zod schemas for input validation
const updateProfileSchema = z.object({
  name: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(2, 'Name must be at least 2 characters').max(100))
    .optional(),
  phone: z.string().trim().regex(/^03\d{2}-\d{7}$/, 'Mobile must follow format 03XX-XXXXXXX').optional(),
  weight_kg: z.coerce.number().min(30, 'Weight must be at least 30 kg').max(300, 'Weight must be under 300 kg').optional(),
  city_id: z.coerce.number().int().positive('Invalid city selection').optional(),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'DOB must be in YYYY-MM-DD format').optional()
});

const availabilitySchema = z.object({
  is_available: z.boolean({ error: 'Availability boolean flag is required' })
});

const lastDonationSchema = z.object({
  last_donation_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
});

const declineMatchSchema = z.object({
  decline_reason: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().max(500, 'Reason must be under 500 characters'))
    .optional()
});

export class DonorService {
  constructor(
    repo = donorRepository,
    allocSvc = allocationService,
    auditSvc = auditService
  ) {
    this.donorRepo = repo;
    this.allocService = allocSvc;
    this.auditService = resolveAuditService(auditSvc);
  }

  /**
   * Get full donor profile
   */
  async getProfile(userId) {
    const profile = await this.donorRepo.getDonorProfile(userId);
    if (!profile) {
      throw new NotFoundError('Donor profile not found.');
    }
    return profile;
  }

  /**
   * Update donor profile fields
   */
  async updateProfile(userId, rawData) {
    const parseResult = updateProfileSchema.safeParse(rawData);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0];
      throw new ValidationError(firstError.message, { field: firstError.path.join('.') });
    }

    const { name, phone, weight_kg, city_id, dob } = parseResult.data;

    // Check if phone number is already registered by another donor
    if (phone) {
      const existing = await this.donorRepo.findByPhone(phone);
      if (existing && existing.user_id !== userId) {
        throw new ConflictError('This mobile phone number is already registered to another user.');
      }
    }

    // Verify DOB is not in the future
    if (dob) {
      const dobDate = new Date(dob);
      if (dobDate > new Date()) {
        throw new ValidationError('Date of birth cannot be in the future.', { field: 'dob' });
      }
    }

    const updated = await this.donorRepo.updateProfile(userId, {
      name,
      phone,
      weightKg: weight_kg,
      cityId: city_id,
      dob
    });

    if (!updated) {
      throw new NotFoundError('Donor profile not found.');
    }

    return this.getProfile(userId);
  }

  /**
   * Handle donor profile photo upload with magic byte inspection
   */
  async updatePhoto(userId, file) {
    if (!file) {
      throw new ValidationError('No photo file uploaded.');
    }

    const filePath = file.path;

    try {
      // 1. Inspect real magic bytes using file-type
      const detected = await fileTypeFromFile(filePath);
      const allowedMimes = ['image/jpeg', 'image/png'];

      if (!detected || !allowedMimes.includes(detected.mime)) {
        // Remove corrupted or spoofed file
        try {
          await fs.promises.unlink(filePath);
        } catch (_) {}
        throw new ValidationError(
          'Security check failed: Magic bytes verification failed. Only genuine JPG and PNG image files are allowed. File contents did not match header.',
          { detectedMime: detected?.mime || 'unknown' }
        );
      }

      // 2. Relative URL to store in database
      const photoUrl = `/uploads/photos/${file.filename}`;

      // 3. Update database record
      const { oldPhoto } = await this.donorRepo.updatePhoto(userId, photoUrl);

      // 4. Safely remove previous photo file from disk if it exists
      if (oldPhoto && oldPhoto.startsWith('/uploads/photos/')) {
        const oldFilename = path.basename(oldPhoto);
        const oldDiskPath = path.join(UPLOADS_DIR, oldFilename);
        if (oldDiskPath !== filePath && fs.existsSync(oldDiskPath)) {
          try {
            await fs.promises.unlink(oldDiskPath);
          } catch (_) {}
        }
      }

      return {
        photo: photoUrl,
        filename: file.filename,
        mimeType: detected.mime
      };
    } catch (err) {
      // Clean up uploaded file on error
      if (fs.existsSync(filePath)) {
        try {
          await fs.promises.unlink(filePath);
        } catch (_) {}
      }
      throw err;
    }
  }

  /**
   * Toggle donor availability
   */
  async updateAvailability(userId, rawData) {
    const parseResult = availabilitySchema.safeParse(rawData);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0];
      throw new ValidationError(firstError.message, { field: firstError.path.join('.') });
    }

    const { is_available } = parseResult.data;
    const updated = await this.donorRepo.updateAvailability(userId, is_available);
    if (!updated) {
      throw new NotFoundError('Donor profile not found.');
    }

    return updated;
  }

  /**
   * Update donor last donation date manually
   */
  async updateLastDonation(userId, rawData) {
    const parseResult = lastDonationSchema.safeParse(rawData);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0];
      throw new ValidationError(firstError.message, { field: firstError.path.join('.') });
    }

    const { last_donation_date } = parseResult.data;
    const donationDate = new Date(last_donation_date);

    if (donationDate > new Date()) {
      throw new ValidationError('Last donation date cannot be in the future.', { field: 'last_donation_date' });
    }

    const updated = await this.donorRepo.updateLastDonationDate(userId, last_donation_date);
    if (!updated) {
      throw new NotFoundError('Donor profile not found.');
    }

    return updated;
  }

  /**
   * Calculate donor clinical and administrative eligibility
   */
  async getEligibility(userId) {
    const data = await this.donorRepo.getEligibilityData(userId);
    if (!data) {
      throw new NotFoundError('Donor profile not found.');
    }

    const reasons = [];
    const coolDownDays = data.cool_down_days || 90;

    // Check account status
    if (data.user_status !== 'active') {
      reasons.push(`Account status is '${data.user_status}'. Only active donor accounts may donate blood.`);
    }

    // Check availability toggle
    if (!data.is_available) {
      reasons.push('Your availability is currently turned off. Switch your availability to ON to appear in emergency matching.');
    }

    // Check weight (safe threshold is >= 50 kg)
    const weight = Number(data.weight_kg);
    if (weight < 50) {
      reasons.push(`Current recorded weight is ${weight} kg. Clinical guidelines require a minimum weight of 50 kg for safe blood donation.`);
    }

    // Check age (18 - 60 years)
    const age = data.age;
    if (age < 18) {
      reasons.push(`Current age is ${age} years. Donors must be at least 18 years of age.`);
    } else if (age > 60) {
      reasons.push(`Current age is ${age} years. Upper age limit for voluntary blood donation is 60 years.`);
    }

    // Check cool-down period
    let eligibleAgainOn = null;
    if (data.last_donation_date) {
      const lastDonation = new Date(data.last_donation_date);
      const nextEligible = new Date(lastDonation);
      nextEligible.setDate(nextEligible.getDate() + coolDownDays);
      eligibleAgainOn = nextEligible.toISOString().split('T')[0];

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (today < nextEligible) {
        const daysRemaining = Math.ceil((nextEligible - today) / (1000 * 60 * 60 * 24));
        reasons.push(
          `You are in the clinical cool-down period (${coolDownDays} days). You will be eligible again in ${daysRemaining} day(s) on ${eligibleAgainOn}.`
        );
      }
    }

    const isEligible = reasons.length === 0;

    return {
      is_eligible: isEligible,
      eligible_again_on: eligibleAgainOn,
      cool_down_days: coolDownDays,
      reasons,
      current_status: {
        weight_kg: weight,
        age,
        is_available: data.is_available,
        last_donation_date: data.last_donation_date
      }
    };
  }

  /**
   * Get requests matched to this donor with privacy rules
   */
  async getMatches(userId) {
    const matches = await this.donorRepo.getMatches(userId);
    return matches.map((m) => ({
      match_id: m.match_id,
      request_id: m.request_id,
      score: Number(m.score),
      match_status: m.match_status,
      decline_reason: m.decline_reason,
      notified_at: m.notified_at,
      responded_at: m.responded_at,
      blood_group: m.blood_group,
      units_needed: m.units_needed,
      units_fulfilled: m.units_fulfilled,
      urgency: m.urgency,
      required_by: m.required_by,
      ward_notes: m.ward_notes,
      request_status: m.request_status,
      hospital_name: m.hospital_name,
      city_name: m.city_name,
      province: m.province,
      hospital_contact_email: m.hospital_contact_email
    }));
  }

  /**
   * Decline an emergency match request
   */
  async declineMatch(matchId, donorId, rawData = {}, ipAddress = null) {
    if (!uuidSchema.safeParse(matchId).success) {
      throw new NotFoundError('Emergency match record not found.');
    }

    const parseResult = declineMatchSchema.safeParse(rawData);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0];
      throw new ValidationError(firstError.message, { field: firstError.path.join('.') });
    }

    const match = await this.donorRepo.findMatchById(matchId, donorId);
    if (!match) {
      throw new NotFoundError('Emergency match record not found.');
    }

    if (match.status === 'declined') {
      throw new ConflictError('This emergency match request has already been declined.');
    }

    if (match.status === 'donated') {
      throw new ConflictError('Cannot decline a match where donation has already been verified.');
    }

    const reason = parseResult.data.decline_reason || 'Unavailable';
    const updated = await this.donorRepo.updateMatchStatus(matchId, donorId, 'declined', reason);

    await this.auditService.log({
      userId: donorId,
      action: 'DECLINE_MATCH',
      entity: 'request_matches',
      entityId: matchId,
      oldValue: { status: match.status, request_id: match.request_id },
      newValue: { status: 'declined', request_id: match.request_id, decline_reason: reason },
      ip: ipAddress
    });

    return updated;
  }

  /**
   * Accept an emergency match request atomically via AllocationService
   */
  async acceptMatch(matchId, donorId, ipAddress = null) {
    return this.allocService.acceptMatch(matchId, donorId, ipAddress);
  }

  /**
   * Get verified donation history
   */
  async getDonationHistory(userId) {
    return this.donorRepo.getDonationHistory(userId);
  }

  /**
   * Calculate milestone badges for donor
   */
  async getBadges(userId) {
    const totalDonations = await this.donorRepo.getDonationCount(userId);
    const milestones = await this.donorRepo.getMilestoneDonations(userId);

    const milestoneMap = {};
    for (const m of milestones) {
      milestoneMap[Number(m.donation_rank)] = m.donated_on;
    }

    const badges = [
      {
        id: 'first_drop',
        name: 'First Drop',
        level: 'Bronze',
        threshold: 1,
        unlocked: totalDonations >= 1,
        unlocked_at: milestoneMap[1] || null,
        description: 'Completed your first voluntary blood donation and saved a life.'
      },
      {
        id: 'life_saver',
        name: 'Life Saver',
        level: 'Silver',
        threshold: 5,
        unlocked: totalDonations >= 5,
        unlocked_at: milestoneMap[5] || null,
        description: 'Completed 5 verified blood donations, providing sustained life support.'
      },
      {
        id: 'hero_of_humanity',
        name: 'Hero of Humanity',
        level: 'Gold',
        threshold: 10,
        unlocked: totalDonations >= 10,
        unlocked_at: milestoneMap[10] || null,
        description: 'Completed 10 blood donations. An extraordinary national lifesaver.'
      }
    ];

    return {
      total_donations: totalDonations,
      badges
    };
  }
}

export const donorService = new DonorService();
