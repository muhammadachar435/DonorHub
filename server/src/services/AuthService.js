import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { withTransaction } from '../../config/db.js';
import { userRepository } from '../repositories/UserRepository.js';
import { donorRepository } from '../repositories/DonorRepository.js';
import { hospitalRepository } from '../repositories/HospitalRepository.js';
import { auditService, resolveAuditService } from './AuditService.js';
import { rememberTokenRepository } from '../repositories/RememberTokenRepository.js';
import { ConflictError } from '../exceptions/ConflictError.js';
import { UnauthorizedError } from '../exceptions/UnauthorizedError.js';
import { ForbiddenError } from '../exceptions/ForbiddenError.js';
import { NotFoundError } from '../exceptions/NotFoundError.js';

const BCRYPT_SALT_ROUNDS = 12;

export class AuthService {
  constructor(
    userRepo = userRepository,
    donorRepo = donorRepository,
    hospitalRepo = hospitalRepository,
    auditSvc = auditService,
    rememberRepo = rememberTokenRepository
  ) {
    this.userRepo = userRepo;
    this.donorRepo = donorRepo;
    this.hospitalRepo = hospitalRepo;
    this.auditService = resolveAuditService(auditSvc);
    this.rememberRepo = rememberRepo;
  }

  /**
   * Register a voluntary donor
   */
  async registerDonor(data, ipAddress = null) {
    // 1. Conflict checks (Email, CNIC, Phone) using a uniform message to prevent enumeration
    const [existingUser, existingCnic, existingPhone] = await Promise.all([
      this.userRepo.findByEmail(data.email),
      this.donorRepo.findByCnic(data.cnic),
      this.donorRepo.findByPhone(data.phone)
    ]);

    if (existingUser || existingCnic || existingPhone) {
      throw new ConflictError(
        'A donor account with these credentials is already registered'
      );
    }

    // 2. Hash password with bcrypt cost 12
    const passwordHash = await bcrypt.hash(data.password, BCRYPT_SALT_ROUNDS);

    // 3. Atomically create user and donor records
    return await withTransaction(async (client) => {
      const user = await this.userRepo.createUser(
        {
          name: data.name,
          email: data.email,
          passwordHash,
          role: 'donor',
          status: 'active'
        },
        client
      );

      const donor = await this.donorRepo.createDonor(
        {
          userId: user.id,
          cnic: data.cnic,
          bloodGroup: data.blood_group,
          dob: data.dob,
          weightKg: data.weight_kg,
          cityId: data.city_id,
          phone: data.phone,
          photo: data.photo || null
        },
        client
      );

      // Audit Log
      await this.auditService.log(
        {
          userId: user.id,
          action: 'REGISTER_DONOR',
          entity: 'donors',
          entityId: donor.user_id,
          newValue: { email: user.email, blood_group: donor.blood_group, city_id: donor.city_id },
          ip: ipAddress
        },
        client
      );

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        donor: {
          cnic: donor.cnic,
          blood_group: donor.blood_group,
          dob: donor.dob,
          weight_kg: donor.weight_kg,
          city_id: donor.city_id,
          phone: donor.phone,
          is_available: donor.is_available,
          response_rate: donor.response_rate
        }
      };
    });
  }

  /**
   * Register a healthcare institution
   */
  async registerHospital(data, licenceFilePath, ipAddress = null) {
    // 1. Conflict checks using a uniform message to prevent account/license enumeration
    const [existingUser, existingLicence] = await Promise.all([
      this.userRepo.findByEmail(data.email),
      this.hospitalRepo.findByLicenceNo(data.licence_no)
    ]);

    if (existingUser || existingLicence) {
      throw new ConflictError(
        'An institutional account or license with these details is already registered'
      );
    }

    // 2. Hash password with bcrypt cost 12
    const passwordHash = await bcrypt.hash(data.password, BCRYPT_SALT_ROUNDS);

    // 3. Atomically create user and hospital records
    return await withTransaction(async (client) => {
      const user = await this.userRepo.createUser(
        {
          name: data.name,
          email: data.email,
          passwordHash,
          role: 'hospital',
          status: 'pending' // Hospitals require administrative license verification
        },
        client
      );

      const hospital = await this.hospitalRepo.createHospital(
        {
          userId: user.id,
          hospitalName: data.hospital_name,
          licenceNo: data.licence_no,
          licenceFile: licenceFilePath,
          cityId: data.city_id,
          verificationStatus: 'pending'
        },
        client
      );

      // Audit Log
      await this.auditService.log(
        {
          userId: user.id,
          action: 'REGISTER_HOSPITAL',
          entity: 'hospitals',
          entityId: hospital.user_id,
          newValue: {
            hospital_name: hospital.hospital_name,
            licence_no: hospital.licence_no,
            verification_status: hospital.verification_status
          },
          ip: ipAddress
        },
        client
      );

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        hospital: {
          hospital_name: hospital.hospital_name,
          licence_no: hospital.licence_no,
          verification_status: hospital.verification_status,
          city_id: hospital.city_id
        }
      };
    });
  }

  /**
   * Authenticate user with generic error messages (prevents user enumeration)
   */
  async login({ email, password, remember_me = false }, ipAddress = null) {
    const user = await this.userRepo.findByEmail(email);

    // If user does not exist, run a dummy bcrypt comparison to defend against timing attacks
    if (!user) {
      await bcrypt.compare(password, '$2b$12$DUMMY_SALT_FOR_CONSTANT_TIMING_COMPARISON_DEFENSE000');
      await this.auditService.log({
        userId: null,
        action: 'LOGIN_FAILURE',
        entity: 'users',
        newValue: { email, reason: 'user_not_found' },
        ip: ipAddress
      });
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      await this.auditService.log({
        userId: user.id,
        action: 'LOGIN_FAILURE',
        entity: 'users',
        newValue: { email, reason: 'bad_password' },
        ip: ipAddress
      });
      throw new UnauthorizedError('Invalid email or password');
    }

    // Check account status
    if (user.status === 'blocked') {
      await this.auditService.log({
        userId: user.id,
        action: 'LOGIN_BLOCKED',
        entity: 'users',
        entityId: user.id,
        ip: ipAddress
      });
      throw new ForbiddenError('Your account has been suspended. Please contact platform administration.');
    }

    // Record login audit
    await this.auditService.log({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entity: 'users',
      entityId: user.id,
      ip: ipAddress
    });

    // Handle Remember-Me rotating token
    let rememberToken = null;
    if (remember_me) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

      await this.rememberRepo.saveToken({
        userId: user.id,
        tokenHash,
        expiresAt
      });
      rememberToken = `${user.id}:${rawToken}`;
    }

    // Fetch role-specific profile details
    const profile = await this.getMe(user.id);

    return {
      user: profile,
      rememberToken
    };
  }

  /**
   * Fetch current user profile
   */
  async getMe(userId) {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User profile not found');
    }

    if (user.role === 'donor') {
      const donor = await this.donorRepo.getDonorProfile(userId);
      return donor || user;
    }

    if (user.role === 'hospital') {
      const hospital = await this.hospitalRepo.getHospitalProfile(userId);
      return hospital || user;
    }

    return user;
  }

  /**
   * Log out user and invalidate remember-me tokens
   */
  async logout(userId = null, rememberToken = null, ipAddress = null) {
    if (rememberToken && rememberToken.includes(':')) {
      const [, rawToken] = rememberToken.split(':');
      if (rawToken) {
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        await this.rememberRepo.deleteToken(tokenHash);
      }
    }

    if (userId) {
      await this.auditService.log({
        userId,
        action: 'LOGOUT',
        entity: 'users',
        entityId: userId,
        ip: ipAddress
      });
    }
  }
}

export const authService = new AuthService();
