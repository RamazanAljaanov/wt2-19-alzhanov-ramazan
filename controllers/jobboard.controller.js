import { DomainValidationError, NotFoundError } from '../lib/errors.js';
import { createExchangeRateClient } from '../services/exchange-rate.client.js';
import { validateVacancyJson } from '../services/jobboard.service.js';

export function createJobboardController(
  jobboardService,
  exchangeRateClient = createExchangeRateClient(),
) {
  return {
    validateVacancy(req, res, next) {
      req.validatedData = validateVacancyJson(req.body);
      next();
    },

    async showVacancy(req, res) {
      const { include } = req.query;
      if (include === undefined) {
        res.json(req.item);
        return;
      }
      if (include !== 'external') {
        throw new DomainValidationError('Invalid include parameter.', {
          include: 'Only "external" is supported.',
        });
      }
      const external = await exchangeRateClient.convertSalaryRange({
        baseCurrency: req.item.currency ?? 'KZT',
        salaryFrom: req.item.salaryFrom,
        salaryTo: req.item.salaryTo,
      });
      res.json({ ...req.item, external });
    },

    async convertRate(req, res) {
      const result = await exchangeRateClient.convertAmount({
        from: req.query.from,
        to: req.query.to,
        amount: req.query.amount,
      });
      res.json(result);
    },

    async listCompanies(req, res) {
      res.json(await jobboardService.listCompanies(req.query));
    },
    async showCompany(req, res) {
      const company = await jobboardService.getCompanyById(req.params.id);
      if (!company) throw new NotFoundError('The requested company was not found.');
      res.json(company);
    },
    async createCompany(req, res) {
      const company = await jobboardService.createCompany(req.body);
      res.status(201).json(company);
    },
    async updateCompany(req, res) {
      const company = await jobboardService.updateCompany(req.params.id, req.body);
      if (!company) throw new NotFoundError('The requested company was not found.');
      res.json(company);
    },
    async removeCompany(req, res) {
      const removed = await jobboardService.deleteCompany(req.params.id);
      if (!removed) throw new NotFoundError('The requested company was not found.');
      res.status(204).end();
    },

    async listSkills(req, res) {
      res.json(await jobboardService.listSkills(req.query));
    },
    async createSkill(req, res) {
      res.status(201).json(await jobboardService.createSkill(req.body));
    },
    async removeSkill(req, res) {
      const removed = await jobboardService.deleteSkill(req.params.id);
      if (!removed) throw new NotFoundError('The requested skill was not found.');
      res.status(204).end();
    },
    async listVacancySkills(req, res) {
      res.json(await jobboardService.listVacancySkills(req.item.id));
    },
    async attachVacancySkill(req, res) {
      const link = await jobboardService.attachSkillToVacancy(req.item.id, req.body);
      res.status(201).json(link);
    },
    async detachVacancySkill(req, res) {
      const removed = await jobboardService.detachSkillFromVacancy(req.item.id, req.params.skillId);
      if (!removed) throw new NotFoundError('Skill link not found on this vacancy.');
      res.status(204).end();
    },

    async listApplications(req, res) {
      res.json(await jobboardService.listApplications(req.query));
    },
    async listVacancyApplications(req, res) {
      res.json(await jobboardService.listVacancyApplications(req.item.id));
    },
    async showApplication(req, res) {
      const application = await jobboardService.getApplicationById(req.params.id);
      if (!application) throw new NotFoundError('The requested application was not found.');
      res.json(application);
    },
    async applyToVacancy(req, res) {
      const application = await jobboardService.applyToVacancy(req.item.id, req.body);
      res.status(201).json(application);
    },
    async updateApplicationStatus(req, res) {
      const updated = await jobboardService.updateApplicationStatus(req.params.id, req.body);
      if (!updated) throw new NotFoundError('The requested application was not found.');
      res.json(updated);
    },
    async removeApplication(req, res) {
      const removed = await jobboardService.deleteApplication(req.params.id);
      if (!removed) throw new NotFoundError('The requested application was not found.');
      res.status(204).end();
    },

    async summaryReport(req, res) {
      res.json(await jobboardService.getSummaryReport());
    },
  };
}
