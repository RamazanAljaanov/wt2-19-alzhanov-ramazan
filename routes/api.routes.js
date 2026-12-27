import { Router } from 'express';
import { createJobboardController } from '../controllers/jobboard.controller.js';
import { loadItem } from '../middlewares/load-item.js';
import { createApplicationsRepository } from '../models/applications.repository.js';
import { createCompaniesRepository } from '../models/companies.repository.js';
import { createReportsRepository } from '../models/reports.repository.js';
import { createSkillsRepository } from '../models/skills.repository.js';
import { createJobboardService } from '../services/jobboard.service.js';

function buildDefaultJobboardController() {
  const service = createJobboardService({
    companiesRepo: createCompaniesRepository(),
    skillsRepo: createSkillsRepository(),
    applicationsRepo: createApplicationsRepository(),
    reportsRepo: createReportsRepository(),
  });
  return createJobboardController(service);
}

export function createApiRouter(
  itemsController,
  calculatorController,
  service,
  jobboardController = buildDefaultJobboardController(),
) {
  const router = Router();
  const loadVacancy = loadItem(service);

  router.use((req, res, next) => {
    res.locals.responseFormat = 'json';
    next();
  });

  // Vacancies (A2 compatible + full JSON CRUD + ?include=external)
  router.get('/vacancies', itemsController.list);
  router.post('/vacancies', jobboardController.validateVacancy, itemsController.create);
  router.get('/vacancies/:id', loadVacancy, jobboardController.showVacancy);
  router.put('/vacancies/:id', loadVacancy, jobboardController.validateVacancy, itemsController.update);
  router.delete('/vacancies/:id', loadVacancy, itemsController.remove);

  // Vacancy skills (M:N)
  router.get('/vacancies/:id/skills', loadVacancy, jobboardController.listVacancySkills);
  router.post('/vacancies/:id/skills', loadVacancy, jobboardController.attachVacancySkill);
  router.delete('/vacancies/:id/skills/:skillId', loadVacancy, jobboardController.detachVacancySkill);

  // Vacancy applications (R6 transaction on POST)
  router.get('/vacancies/:id/applications', loadVacancy, jobboardController.listVacancyApplications);
  router.post('/vacancies/:id/applications', loadVacancy, jobboardController.applyToVacancy);

  // Companies
  router.get('/companies', jobboardController.listCompanies);
  router.post('/companies', jobboardController.createCompany);
  router.get('/companies/:id', jobboardController.showCompany);
  router.put('/companies/:id', jobboardController.updateCompany);
  router.delete('/companies/:id', jobboardController.removeCompany);

  // Skills catalog
  router.get('/skills', jobboardController.listSkills);
  router.post('/skills', jobboardController.createSkill);
  router.delete('/skills/:id', jobboardController.removeSkill);

  // Applications pipeline & history
  router.get('/applications', jobboardController.listApplications);
  router.get('/applications/:id', jobboardController.showApplication);
  router.patch('/applications/:id/status', jobboardController.updateApplicationStatus);
  router.delete('/applications/:id', jobboardController.removeApplication);

  // Analytical report (R7: JOIN + GROUP BY)
  router.get('/reports/summary', jobboardController.summaryReport);

  // External API integration (R8: exchange rates with 10-min Map cache)
  router.get('/external/rates', jobboardController.convertRate);

  // A1 calculator
  router.get('/calculate', calculatorController.calculateJson);

  return router;
}
