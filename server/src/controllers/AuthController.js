import fs from 'fs';
import { fileTypeFromFile } from 'file-type';
import { BaseController } from './BaseController.js';
import { authService as defaultAuthService } from '../services/AuthService.js';
import {
  registerDonorSchema,
  registerHospitalSchema,
  loginSchema
} from '../utils/auth.schemas.js';
import { ValidationError } from '../exceptions/ValidationError.js';
import { UnauthorizedError } from '../exceptions/UnauthorizedError.js';
import { getOrCreateCsrfToken } from '../middleware/csrf.js';
import { env } from '../../config/env.js';

export class AuthController extends BaseController {
  constructor(authService = defaultAuthService) {
    super();
    this.authService = authService;

    // Bind methods to ensure context preservation
    this.getCsrf = this.getCsrf.bind(this);
    this.registerDonor = this.registerDonor.bind(this);
    this.registerHospital = this.registerHospital.bind(this);
    this.login = this.login.bind(this);
    this.logout = this.logout.bind(this);
    this.getMe = this.getMe.bind(this);
  }

  /**
   * GET /api/auth/csrf
   * Issues a cryptographically secure CSRF token associated with the session.
   */
  async getCsrf(req, res, next) {
    try {
      const csrfToken = getOrCreateCsrfToken(req);
      const authenticated = Boolean(
        req.session?.user || req.cookies?.['donornexa_remember']
      );
      return this.sendSuccess(
        res,
        { csrfToken, authenticated },
        'CSRF token issued successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/register/donor
   * Registers a voluntary blood donor with strict Zod validation and bcrypt cost 12.
   */
  async registerDonor(req, res, next) {
    try {
      const validatedData = registerDonorSchema.parse(req.body);
      const user = await this.authService.registerDonor(validatedData, req.ip);
      return this.sendCreated(res, user, 'Donor registered successfully. You may now log in.');
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/register/hospital
   * Registers a hospital institution with hardened PDF magic-byte inspection.
   */
  async registerHospital(req, res, next) {
    try {
      if (!req.file) {
        throw new ValidationError('Hospital license PDF document is required for verification');
      }

      // Verify real file magic bytes match PDF signature (%PDF-)
      const detected = await fileTypeFromFile(req.file.path);
      if (!detected || detected.mime !== 'application/pdf') {
        await fs.promises.unlink(req.file.path).catch(() => {});
        throw new ValidationError(
          'Security check failed: Uploaded hospital license must be a valid PDF document (magic bytes mismatch).'
        );
      }

      const validatedData = registerHospitalSchema.parse(req.body);
      const hospital = await this.authService.registerHospital(
        validatedData,
        req.file.path,
        req.ip
      );

      return this.sendCreated(
        res,
        hospital,
        'Hospital registration submitted successfully. Your license is pending administrative verification.'
      );
    } catch (error) {
      if (req.file?.path) {
        await fs.promises.unlink(req.file.path).catch(() => {});
      }
      next(error);
    }
  }

  /**
   * POST /api/auth/login
   * Authenticates user, regenerates session, writes audit logs, and handles optional remember-me cookie.
   */
  async login(req, res, next) {
    try {
      const validatedData = loginSchema.parse(req.body);
      const result = await this.authService.login(validatedData, req.ip);

      // Session Regeneration against Session Fixation attacks
      req.session.regenerate((err) => {
        if (err) return next(err);

        req.session.user = {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          role: result.user.role,
          status: result.user.status,
          ...(result.user.hospital && { hospital: result.user.hospital }),
          ...(result.user.donor && { donor: result.user.donor })
        };

        // Re-seed CSRF token in the newly regenerated session
        const csrfToken = getOrCreateCsrfToken(req);

        // Optional rotating Remember-Me cookie
        if (result.rememberToken) {
          res.cookie('donornexa_remember', result.rememberToken, {
            httpOnly: true,
            secure: env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
          });
        }

        return this.sendSuccess(
          res,
          {
            user: result.user,
            csrfToken
          },
          'Login successful'
        );
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/auth/me
   * Returns current authenticated user and role-specific profile.
   */
  async getMe(req, res, next) {
    try {
      if (!req.session || !req.session.user) {
        throw new UnauthorizedError('Authentication required');
      }

      const profile = await this.authService.getMe(req.session.user.id);
      return this.sendSuccess(res, profile, 'User profile retrieved');
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/logout
   * Destroys server-side session, removes cookies, and records audit log.
   */
  async logout(req, res, next) {
    try {
      const userId = req.session?.user?.id || null;
      const rememberCookie = req.cookies?.['donornexa_remember'];

      await this.authService.logout(userId, rememberCookie, req.ip);

      const cookieClearOptions = {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax'
      };
      res.clearCookie('donornexa.sid', cookieClearOptions);
      res.clearCookie('donornexa_remember', cookieClearOptions);

      if (req.session) {
        req.session.destroy((err) => {
          if (err) return next(err);
          return this.sendSuccess(res, null, 'Logged out successfully');
        });
      } else {
        return this.sendSuccess(res, null, 'Logged out successfully');
      }
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
