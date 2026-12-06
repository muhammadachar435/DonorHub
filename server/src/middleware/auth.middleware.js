import { UnauthorizedError } from '../exceptions/UnauthorizedError.js';
import { ForbiddenError } from '../exceptions/ForbiddenError.js';
import { rememberTokenRepository } from '../repositories/RememberTokenRepository.js';
import { userRepository } from '../repositories/UserRepository.js';
import { hospitalRepository } from '../repositories/HospitalRepository.js';
import crypto from 'crypto';

/**
 * Ensures user is authenticated via session or valid remember-me cookie
 */
export async function requireAuth(req, res, next) {
  try {
    // 1. Check active session
    if (req.session && req.session.user) {
      req.user = req.session.user;
      return next();
    }

    // 2. Check Remember-Me rotating cookie
    const rememberCookie = req.cookies?.['donornexa_remember'];
    if (rememberCookie && rememberCookie.includes(':')) {
      const [userId, rawToken] = rememberCookie.split(':');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      const validToken = await rememberTokenRepository.findValidToken(tokenHash);
      if (validToken && validToken.user_id === userId) {
        const user = await userRepository.findById(userId);
        if (user && user.status !== 'blocked') {
          const sessionUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status
          };

          // Regenerate session ID when elevating from remember-me cookie
          if (typeof req.session.regenerate === 'function') {
            await new Promise((resolve, reject) => {
              req.session.regenerate((err) => {
                if (err) return reject(err);
                req.session.user = sessionUser;
                resolve();
              });
            });
          } else {
            req.session.user = sessionUser;
          }

          req.user = req.session.user;
          return next();
        }
      }
    }

    throw new UnauthorizedError('Authentication required to access this resource');
  } catch (error) {
    next(error);
  }
}

/**
 * Role-Based Access Control (RBAC) guard
 * @param  {...string} roles - Allowed roles (e.g., 'admin', 'hospital', 'donor')
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ForbiddenError(`Access denied: Requires one of [${roles.join(', ')}] permissions`)
      );
    }

    next();
  };
}

/**
 * Enforces that a hospital account is verified by administration before taking clinical action
 */
export async function requireVerifiedHospital(req, res, next) {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (req.user.role !== 'hospital') {
      return next(new ForbiddenError('Only hospital institutions can perform this action'));
    }

    const hospitalProfile = await hospitalRepository.getHospitalProfile(req.user.id);
    const verificationStatus =
      hospitalProfile?.verification_status ||
      req.user.hospital?.verification_status ||
      req.user.verification_status;

    if (verificationStatus !== 'verified') {
      return next(
        new ForbiddenError('Hospital verification pending or rejected by health commission audit')
      );
    }

    if (hospitalProfile) {
      req.user.hospital = {
        hospital_name: hospitalProfile.hospital_name,
        licence_no: hospitalProfile.licence_no,
        verification_status: hospitalProfile.verification_status,
        trust_score: hospitalProfile.trust_score,
        city_id: hospitalProfile.city_id
      };
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Enforces that user is not blocked/suspended (authoritative DB check so immediate admin blocks take effect at once)
 */
export async function blockedUserCheck(req, res, next) {
  try {
    if (!req.user) {
      return next();
    }

    const dbUser = await userRepository.findById(req.user.id);
    const effectiveStatus = dbUser?.status || req.user.status;

    if (effectiveStatus === 'blocked') {
      if (req.session) {
        req.session.user = { ...req.session.user, status: 'blocked' };
      }
      return next(
        new ForbiddenError('Your account has been suspended. Please contact platform administration.')
      );
    }

    if (dbUser && req.session?.user) {
      req.user.status = dbUser.status;
    }

    next();
  } catch (error) {
    next(error);
  }
}
