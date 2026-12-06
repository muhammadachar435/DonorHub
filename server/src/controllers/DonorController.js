import { BaseController } from './BaseController.js';
import { donorService } from '../services/DonorService.js';

export class DonorController extends BaseController {
  constructor(service = donorService) {
    super();
    this.donorService = service;
  }

  /**
   * GET /api/donor/profile
   */
  getProfile = async (req, res, next) => {
    try {
      const profile = await this.donorService.getProfile(req.user.id);
      return this.sendSuccess(res, profile, 'Donor profile retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * PUT /api/donor/profile
   */
  updateProfile = async (req, res, next) => {
    try {
      const updated = await this.donorService.updateProfile(req.user.id, req.body);
      return this.sendSuccess(res, updated, 'Donor profile updated successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/donor/photo
   */
  uploadPhoto = async (req, res, next) => {
    try {
      const result = await this.donorService.updatePhoto(req.user.id, req.file);
      return this.sendSuccess(res, result, 'Donor photo uploaded and verified successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/donor/availability
   */
  updateAvailability = async (req, res, next) => {
    try {
      const result = await this.donorService.updateAvailability(req.user.id, req.body);
      return this.sendSuccess(
        res,
        result,
        `Availability updated to ${result.is_available ? 'AVAILABLE' : 'UNAVAILABLE'}`
      );
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/donor/last-donation
   */
  updateLastDonation = async (req, res, next) => {
    try {
      const result = await this.donorService.updateLastDonation(req.user.id, req.body);
      return this.sendSuccess(res, result, 'Last donation date recorded successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/donor/eligibility
   */
  getEligibility = async (req, res, next) => {
    try {
      const eligibility = await this.donorService.getEligibility(req.user.id);
      return this.sendSuccess(res, eligibility, 'Donor eligibility evaluated successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/donor/matches
   */
  getMatches = async (req, res, next) => {
    try {
      const matches = await this.donorService.getMatches(req.user.id);
      return this.sendSuccess(res, matches, 'Matched emergency requests retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/donor/matches/:id/decline
   */
  declineMatch = async (req, res, next) => {
    try {
      const result = await this.donorService.declineMatch(
        req.params.id,
        req.user.id,
        req.body,
        req.ip
      );
      return this.sendSuccess(res, result, 'Emergency request match declined');
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/donor/matches/:id/accept
   */
  acceptMatch = async (req, res, next) => {
    try {
      const result = await this.donorService.acceptMatch(
        req.params.id,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(res, result, 'Emergency request match accepted');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/donor/history
   */
  getHistory = async (req, res, next) => {
    try {
      const history = await this.donorService.getDonationHistory(req.user.id);
      return this.sendSuccess(res, history, 'Donation history retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/donor/badges
   */
  getBadges = async (req, res, next) => {
    try {
      const badges = await this.donorService.getBadges(req.user.id);
      return this.sendSuccess(res, badges, 'Milestone donor badges retrieved successfully');
    } catch (err) {
      next(err);
    }
  };
}

export const donorController = new DonorController();
