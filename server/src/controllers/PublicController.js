import { BaseController } from './BaseController.js';
import { publicService as defaultPublicService } from '../services/PublicService.js';

export class PublicController extends BaseController {
  constructor(publicService = defaultPublicService) {
    super();
    this.publicService = publicService;

    this.getStats = this.getStats.bind(this);
    this.getEmergencies = this.getEmergencies.bind(this);
  }

  /**
   * GET /api/public/stats
   * Public aggregated platform statistics
   */
  async getStats(req, res, next) {
    try {
      const stats = await this.publicService.getStats();
      return this.sendSuccess(res, stats, 'Platform statistics retrieved');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/public/emergencies
   * Public paginated emergency broadcast board.
   * Excludes hospital names, ward notes, patient data, and phone numbers.
   */
  async getEmergencies(req, res, next) {
    try {
      const { page, limit, blood_group, city_id } = req.query;
      const data = await this.publicService.getActiveEmergencies({
        page,
        limit,
        bloodGroup: blood_group,
        cityId: city_id
      });
      return this.sendSuccess(res, data, 'Active emergency blood requisitions retrieved');
    } catch (error) {
      next(error);
    }
  }
}

export const publicController = new PublicController();
