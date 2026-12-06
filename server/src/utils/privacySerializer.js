/**
 * Privacy & Serialization DTO Layer
 * Protects sensitive donor PII (phone, CNIC, email, exact DOB) from hospitals
 * until the donor explicitly accepts a blood request match (status === 'accepted').
 */

/**
 * Mask a Pakistani mobile phone number as `03XX-XXX-**89` (keeping only prefix '03' and last 2 digits).
 * Falls back safely if phone format is unexpected or null.
 *
 * @param {string|null|undefined} phone
 * @returns {string|null}
 */
export function maskDonorPhone(phone) {
  if (!phone || typeof phone !== 'string') return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '03XX-XXX-****';
  const last2 = digits.slice(-2);
  const prefix =
    digits.startsWith('03') || digits.startsWith('923') ? '03' : digits.slice(0, 2);
  return `${prefix}XX-XXX-**${last2}`;
}

/**
 * Compute whole years of age from a date of birth without leaking exact DOB.
 *
 * @param {string|Date|null|undefined} dob
 * @returns {number|null}
 */
function calculateAgeYears(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = today.getUTCMonth() - birth.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return age;
}

/**
 * Serialize a matched donor record for hospital views.
 * - While status !== 'accepted':
 *   - Masks `phone` as `03XX-XXX-**89` (`phone_masked: true`)
 *   - Completely omits `cnic`, `email` (`donor_email`), and exact `dob`
 *   - Exposes `age_years` only so clinical compatibility is clear without leaking DOB
 * - When status === 'accepted':
 *   - Reveals unmasked `phone` (`phone_masked: false`) and contact/verification details (`email`, `cnic`, `dob`)
 *
 * @param {object} match
 * @returns {object}
 */
export function serializeMatchedDonorForHospital(match) {
  const isRevealed = match.status === 'accepted' || match.status === 'donated';

  const baseDto = {
    match_id: match.match_id ?? match.id,
    request_id: match.request_id,
    donor_id: match.donor_id,
    donor_name: match.donor_name,
    blood_group: match.blood_group,
    city_name: match.city_name,
    province: match.province,
    score: Number(match.score),
    status: match.status,
    decline_reason: match.decline_reason ?? null,
    notified_at: match.notified_at,
    responded_at: match.responded_at ?? null,
    response_rate: Number(match.response_rate),
    last_donation_date: match.last_donation_date ?? null,
    age_years: calculateAgeYears(match.dob),
    phone: isRevealed ? match.phone : maskDonorPhone(match.phone),
    phone_masked: !isRevealed,
    contact_revealed: isRevealed
  };

  if (isRevealed) {
    baseDto.email = match.donor_email ?? match.email ?? null;
    baseDto.cnic = match.cnic ?? null;
    baseDto.dob = match.dob ?? null;
  }

  return baseDto;
}
