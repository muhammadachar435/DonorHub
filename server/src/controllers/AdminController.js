import { BaseController } from './BaseController.js';
import { adminService } from '../services/AdminService.js';

export class AdminController extends BaseController {
  constructor(service = adminService) {
    super();
    this.adminService = service;
  }

  /**
   * GET /api/admin/dashboard
   */
  getDashboard = async (req, res, next) => {
    try {
      const analytics = await this.adminService.getDashboard();
      return this.sendSuccess(res, analytics, 'Admin dashboard analytics retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/admin/hospitals
   */
  listHospitals = async (req, res, next) => {
    try {
      const data = await this.adminService.listHospitals(req.query);
      return this.sendSuccess(res, data, 'Hospitals list retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/admin/hospitals/:id/licence
   * Streams hospital licence PDF securely from private storage outside public web root.
   */
  getHospitalLicence = async (req, res, next) => {
    try {
      const { filePath, filename } = await this.adminService.getHospitalLicenceFile(req.params.id);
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
   * PATCH /api/admin/hospitals/:id/verify
   */
  verifyHospital = async (req, res, next) => {
    try {
      const updated = await this.adminService.verifyHospital(
        req.params.id,
        req.body,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(
        res,
        updated,
        `Hospital verification status updated to '${updated.verification_status}'`
      );
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/admin/users
   */
  listUsers = async (req, res, next) => {
    try {
      const data = await this.adminService.listUsers(req.query);
      return this.sendSuccess(res, data, 'Users list retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/admin/users/:id/block
   */
  blockUser = async (req, res, next) => {
    try {
      const updated = await this.adminService.setUserBlockStatus(
        req.params.id,
        true,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(res, updated, 'User account blocked successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/admin/users/:id/unblock
   */
  unblockUser = async (req, res, next) => {
    try {
      const updated = await this.adminService.setUserBlockStatus(
        req.params.id,
        false,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(res, updated, 'User account unblocked successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * Cities CRUD
   */
  listCities = async (req, res, next) => {
    try {
      const cities = await this.adminService.listCities();
      return this.sendSuccess(res, cities, 'Cities list retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  createCity = async (req, res, next) => {
    try {
      const city = await this.adminService.createCity(req.body, req.user.id, req.ip);
      return this.sendCreated(res, city, 'City created successfully');
    } catch (err) {
      next(err);
    }
  };

  updateCity = async (req, res, next) => {
    try {
      const city = await this.adminService.updateCity(
        req.params.id,
        req.body,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(res, city, 'City updated successfully');
    } catch (err) {
      next(err);
    }
  };

  deleteCity = async (req, res, next) => {
    try {
      const result = await this.adminService.deleteCity(
        req.params.id,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(res, result, 'City deleted successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * Settings GET / PUT
   */
  getSettings = async (req, res, next) => {
    try {
      const settings = await this.adminService.getSettings();
      return this.sendSuccess(res, settings, 'System settings retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  updateSettings = async (req, res, next) => {
    try {
      const settings = await this.adminService.updateSettings(
        req.body,
        req.user.id,
        req.ip
      );
      return this.sendSuccess(res, settings, 'System settings updated successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/admin/audit-logs
   */
  listAuditLogs = async (req, res, next) => {
    try {
      const data = await this.adminService.listAuditLogs(req.query);
      return this.sendSuccess(res, data, 'Audit logs retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/admin/export/:type (Streaming CSV download)
   */
  exportCsv = async (req, res, next) => {
    try {
      const { stream, filename, contentType } =
        await this.adminService.createCsvExportStream(
          req.params.type,
          req.user.id,
          req.ip
        );

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');

      stream.on('error', (streamErr) => {
        if (!res.headersSent) {
          next(streamErr);
        } else {
          res.destroy(streamErr);
        }
      });

      stream.pipe(res);
    } catch (err) {
      next(err);
    }
  };
}

export const adminController = new AdminController();
