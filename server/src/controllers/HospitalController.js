import { BaseController } from './BaseController.js';
import { hospitalService } from '../services/HospitalService.js';

export class HospitalController extends BaseController {
  constructor(service = hospitalService) {
    super();
    this.hospitalService = service;
  }

  /**
   * GET /api/hospital/profile
   */
  getProfile = async (req, res, next) => {
    try {
      const profile = await this.hospitalService.getProfile(req.user.id);
      return this.sendSuccess(res, profile, 'Hospital profile retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/hospital/licence
   * Streams the owning hospital's verification PDF from private storage outside public web root.
   */
  getOwnLicence = async (req, res, next) => {
    try {
      const { filePath, filename } = await this.hospitalService.getOwnLicenceFile(req.user.id);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.sendFile(filePath);
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/hospital/requests
   */
  createRequest = async (req, res, next) => {
    try {
      const created = await this.hospitalService.createRequest(
        req.user.id,
        req.body,
        req.ip
      );
      return this.sendCreated(
        res,
        created,
        'Emergency blood request broadcasted successfully'
      );
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/hospital/requests
   */
  listRequests = async (req, res, next) => {
    try {
      const result = await this.hospitalService.listRequests(req.user.id, req.query);
      return this.sendSuccess(res, result, 'Hospital blood requests retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/hospital/requests/:id
   */
  getRequestById = async (req, res, next) => {
    try {
      const request = await this.hospitalService.getRequestById(
        req.params.id,
        req.user.id
      );
      return this.sendSuccess(res, request, 'Blood request details retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/hospital/requests/:id/matches
   */
  getRequestMatches = async (req, res, next) => {
    try {
      const matches = await this.hospitalService.getRequestMatches(
        req.params.id,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(res, matches, 'Ranked matched donors retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/hospital/requests/:id/matches/:matchId/reveal
   */
  revealMatchContact = async (req, res, next) => {
    try {
      const donorContact = await this.hospitalService.revealMatchContact(
        req.params.id,
        req.params.matchId,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(
        res,
        donorContact,
        'Accepted donor contact details retrieved and logged'
      );
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/hospital/requests/:id/donations
   */
  recordDonation = async (req, res, next) => {
    try {
      const result = await this.hospitalService.recordDonation(
        req.params.id,
        req.user.id,
        req.body,
        req.ip
      );
      return this.sendCreated(
        res,
        result,
        'Donation verified, inventory updated, and donor notified'
      );
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/hospital/requests/:id/close
   */
  closeRequest = async (req, res, next) => {
    try {
      const updated = await this.hospitalService.closeRequest(
        req.params.id,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(res, updated, 'Blood request closed successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/hospital/requests/:id/cancel
   */
  cancelRequest = async (req, res, next) => {
    try {
      const result = await this.hospitalService.cancelRequest(
        req.params.id,
        req.user.id,
        req.body,
        req.ip
      );
      return this.sendSuccess(
        res,
        result,
        'Blood request cancelled and hospital trust score adjusted'
      );
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/hospital/requests/:id/notify-next
   */
  notifyNextBatch = async (req, res, next) => {
    try {
      const result = await this.hospitalService.notifyNextBatch(
        req.params.id,
        req.user.id,
        req.body,
        req.ip
      );
      return this.sendSuccess(
        res,
        result,
        `Notified ${result.newly_notified_count} next eligible compatible donor(s)`
      );
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/hospital/inventory
   */
  getInventory = async (req, res, next) => {
    try {
      const inventory = await this.hospitalService.getInventory(req.user.id);
      return this.sendSuccess(res, inventory, 'Blood inventory retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * PUT /api/hospital/inventory
   */
  updateInventory = async (req, res, next) => {
    try {
      const inventory = await this.hospitalService.updateInventory(
        req.user.id,
        req.body,
        req.ip
      );
      return this.sendSuccess(res, inventory, 'Blood inventory updated successfully');
    } catch (err) {
      next(err);
    }
  };
}

export const hospitalController = new HospitalController();
