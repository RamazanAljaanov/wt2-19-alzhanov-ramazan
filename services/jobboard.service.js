import { DomainValidationError } from '../lib/errors.js';
import { EMPLOYMENT_TYPES } from './items.service.js';

const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-500', '500+'];
const SKILL_CATEGORIES = ['language', 'framework', 'database', 'devops', 'design', 'analytics', 'soft', 'other'];
const APPLICATION_STATUSES = ['submitted', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn'];
const WORK_FORMATS = ['onsite', 'hybrid', 'remote'];
const EXPERIENCE_LEVELS = ['intern', 'junior', 'middle', 'senior', 'lead'];
const CURRENCIES = ['KZT', 'EUR', 'USD'];
const SALARY_PERIODS = ['month', 'year', 'hour'];
const VACANCY_STATUSES = ['draft', 'open', 'paused', 'closed'];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_INT = 2147483647;

function asObject(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new DomainValidationError('Request body must be a JSON object.');
}
    return payload;
}

function throwIfErrors(errors, message = 'Validation failed.') {
    if (Object.keys(errors).length > 0) {
    throw new DomainValidationError(message, errors, 400);
}
}

function readRequiredString(body, field, errors, min, max) {
    const raw = body[field];
    if (typeof raw !== 'string') {
    errors[field] = `Provide a text value (${min}–${max} characters).`;
    return '';
}
    const value = raw.trim();
    if (value.length < min || value.length > max) {
    errors[field] = `Length must be between ${min} and ${max} characters.`;
}
    return value;
}

function readOptionalString(body, field, errors, max) {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') return null;
  if (typeof raw !== 'string') {
    errors[field] = 'Must be a string.';
    return null;
  }
  const value = raw.trim();
  if (value.length > max) {
    errors[field] = `Must be ${max} characters or fewer.`;
  }
  return value || null;
}

function readOptionalInt(body, field, errors, min = 0) {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') return null;
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < min || raw > MAX_INT) {
    errors[field] = `Must be an integer >= ${min}.`;
    return null;
  }
  return raw;
}

function readOptionalUrl(body, field, errors) {
  const value = readOptionalString(body, field, errors, 500);
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) {
      errors[field] = 'URL must start with http:// or https://.';
    }
  } catch {
    errors[field] = 'Must be a valid URL.';
  }
  return value;
}

function isFutureIsoDate(value) {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return false;
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return value >= tomorrow.toISOString().slice(0, 10);
}

export function validateVacancyJson(payload) {
  const body = asObject(payload);
  const errors = {};

  const title = readRequiredString(body, 'title', errors, 2, 160);
  const companyId = body.companyId !== undefined ? readOptionalString(body, 'companyId', errors, 64) : undefined;
  let company;
  if (!companyId) {
    company = readRequiredString(body, 'company', errors, 2, 150);
  } else if (body.company !== undefined) {
    company = readOptionalString(body, 'company', errors, 150) ?? undefined;
  }

  const city = readRequiredString(body, 'city', errors, 2, 80);

  if (!EMPLOYMENT_TYPES.includes(body.employment)) {
    errors.employment = `Choose one of: ${EMPLOYMENT_TYPES.join(', ')}.`;
  }

  if (typeof body.salaryFrom !== 'number' || !Number.isInteger(body.salaryFrom) || body.salaryFrom < 0 || body.salaryFrom > MAX_INT) {
    errors.salaryFrom = 'Must be a non-negative integer.';
  }
  if (typeof body.salaryTo !== 'number' || !Number.isInteger(body.salaryTo) || body.salaryTo < 0 || body.salaryTo > MAX_INT) {
    errors.salaryTo = 'Must be a non-negative integer.';
  }

  if (typeof body.remote !== 'boolean') {
    errors.remote = 'Must be a boolean (true or false).';
  }

  if (typeof body.deadline !== 'string' || !isFutureIsoDate(body.deadline)) {
    errors.deadline = 'Use a valid future date in YYYY-MM-DD format.';
  }

  const workFormat = body.workFormat;
  if (workFormat !== undefined) {
    if (!WORK_FORMATS.includes(workFormat)) {
      errors.workFormat = `Choose one of: ${WORK_FORMATS.join(', ')}.`;
    } else if (body.remote === true && workFormat !== 'remote') {
      errors.workFormat = 'When remote is true, workFormat must be "remote".';
    } else if (body.remote === false && workFormat === 'remote') {
      errors.workFormat = 'When remote is false, workFormat must be "onsite" or "hybrid".';
    }
  }

  if (body.experienceLevel !== undefined && !EXPERIENCE_LEVELS.includes(body.experienceLevel)) {
    errors.experienceLevel = `Choose one of: ${EXPERIENCE_LEVELS.join(', ')}.`;
  }
  if (body.currency !== undefined && !CURRENCIES.includes(body.currency)) {
    errors.currency = `Choose one of: ${CURRENCIES.join(', ')}.`;
  }
  if (body.salaryPeriod !== undefined && !SALARY_PERIODS.includes(body.salaryPeriod)) {
    errors.salaryPeriod = `Choose one of: ${SALARY_PERIODS.join(', ')}.`;
  }
  if (body.status !== undefined && !VACANCY_STATUSES.includes(body.status)) {
    errors.status = `Choose one of: ${VACANCY_STATUSES.join(', ')}.`;
  }
  if (body.isGross !== undefined && typeof body.isGross !== 'boolean') {
    errors.isGross = 'Must be a boolean.';
  }
  if (body.countryCode !== undefined && (typeof body.countryCode !== 'string' || !/^[A-Z]{2}$/.test(body.countryCode))) {
    errors.countryCode = 'Use a 2-letter uppercase ISO country code (e.g. KZ, DE).';
  }

  const maxApplications = body.maxApplications !== undefined
    ? readOptionalInt(body, 'maxApplications', errors, 1)
    : undefined;

  const description = body.description !== undefined ? readOptionalString(body, 'description', errors, 5000) : undefined;
  const requirements = body.requirements !== undefined ? readOptionalString(body, 'requirements', errors, 5000) : undefined;

  throwIfErrors(errors, 'Invalid vacancy payload.');

  return {
    title,
    ...(companyId ? { companyId } : {}),
    ...(company ? { company } : {}),
    city,
    employment: body.employment,
    salaryFrom: body.salaryFrom,
    salaryTo: body.salaryTo,
    remote: body.remote,
    deadline: body.deadline,
    ...(description !== undefined ? { description } : {}),
    ...(requirements !== undefined ? { requirements } : {}),
    ...(body.countryCode !== undefined ? { countryCode: body.countryCode } : {}),
    ...(workFormat !== undefined ? { workFormat } : {}),
    ...(body.experienceLevel !== undefined ? { experienceLevel: body.experienceLevel } : {}),
    ...(body.currency !== undefined ? { currency: body.currency } : {}),
    ...(body.salaryPeriod !== undefined ? { salaryPeriod: body.salaryPeriod } : {}),
    ...(body.isGross !== undefined ? { isGross: body.isGross } : {}),
    ...(body.status !== undefined ? { status: body.status } : {}),
    ...(maxApplications !== undefined && maxApplications !== null ? { maxApplications } : {}),
  };
}

function validateCompanyPayload(payload) {
  const body = asObject(payload);
  const errors = {};

  const name = readRequiredString(body, 'name', errors, 2, 150);
  const city = readRequiredString(body, 'city', errors, 2, 80);
  const industry = body.industry === undefined ? 'IT & Software' : readRequiredString(body, 'industry', errors, 2, 100);
  const companySize = body.companySize ?? '11-50';
  if (!COMPANY_SIZES.includes(companySize)) {
    errors.companySize = `Choose one of: ${COMPANY_SIZES.join(', ')}.`;
  }
  const countryCode = body.countryCode ?? 'KZ';
  if (typeof countryCode !== 'string' || !/^[A-Z]{2}$/.test(countryCode)) {
    errors.countryCode = 'Use a 2-letter uppercase ISO country code (e.g. KZ, DE).';
  }
  const website = readOptionalUrl(body, 'website', errors);
  const contactEmail = readOptionalString(body, 'contactEmail', errors, 160);
  if (contactEmail && !EMAIL_RE.test(contactEmail)) {
    errors.contactEmail = 'Must be a valid email address.';
  }
  const description = readOptionalString(body, 'description', errors, 2000);
  const logoUrl = readOptionalUrl(body, 'logoUrl', errors);
  const isVerified = body.isVerified ?? false;
  if (typeof isVerified !== 'boolean') {
    errors.isVerified = 'Must be a boolean.';
  }

  throwIfErrors(errors, 'Invalid company payload.');

  return {
    name,
    industry,
    companySize,
    city,
    countryCode,
    website,
    contactEmail,
    description,
    logoUrl,
    isVerified,
  };
}

function validateSkillPayload(payload) {
  const body = asObject(payload);
  const errors = {};
  const name = readRequiredString(body, 'name', errors, 1, 60);
  const category = body.category ?? 'other';
  if (!SKILL_CATEGORIES.includes(category)) {
    errors.category = `Choose one of: ${SKILL_CATEGORIES.join(', ')}.`;
  }
  throwIfErrors(errors, 'Invalid skill payload.');
  return { name, category };
}

function validateApplicationPayload(payload) {
  const body = asObject(payload);
  const errors = {};
  const candidateName = readRequiredString(body, 'candidateName', errors, 2, 120);
  const candidateEmail = readRequiredString(body, 'candidateEmail', errors, 5, 160).toLowerCase();
  if (candidateEmail && !EMAIL_RE.test(candidateEmail)) {
    errors.candidateEmail = 'Must be a valid email address.';
  }
  const candidatePhone = readOptionalString(body, 'candidatePhone', errors, 40);
  const resumeUrl = readOptionalUrl(body, 'resumeUrl', errors);
  const portfolioUrl = readOptionalUrl(body, 'portfolioUrl', errors);
  const expectedSalary = readOptionalInt(body, 'expectedSalary', errors, 0);
  const coverNote = readOptionalString(body, 'coverNote', errors, 3000);

  throwIfErrors(errors, 'Invalid application payload.');

  return {
    candidateName,
    candidateEmail,
    candidatePhone,
    resumeUrl,
    portfolioUrl,
    expectedSalary,
    coverNote,
  };
}

function validateApplicationStatusPayload(payload) {
  const body = asObject(payload);
  const errors = {};
  if (!APPLICATION_STATUSES.includes(body.status)) {
    errors.status = `Choose one of: ${APPLICATION_STATUSES.join(', ')}.`;
  }
  const reviewerNote = readOptionalString(body, 'reviewerNote', errors, 2000);
  const comment = readOptionalString(body, 'comment', errors, 500);
  const changedBy = readOptionalString(body, 'changedBy', errors, 120) ?? 'recruiter';

  throwIfErrors(errors, 'Invalid status transition payload.');
  return { status: body.status, reviewerNote, comment, changedBy };
}

export function createJobboardService({
  companiesRepo,
  skillsRepo,
  applicationsRepo,
  reportsRepo,
}) {
  return {
    listCompanies(query) {
      return companiesRepo.list({
        q: typeof query.q === 'string' ? query.q.trim() : '',
        city: typeof query.city === 'string' ? query.city.trim() : '',
      });
    },
    getCompanyById(id) {
      return companiesRepo.findById(id);
    },
    createCompany(payload) {
      return companiesRepo.insert(validateCompanyPayload(payload));
    },
    updateCompany(id, payload) {
      return companiesRepo.update(id, validateCompanyPayload(payload));
    },
    deleteCompany(id) {
      return companiesRepo.remove(id);
    },

    listSkills(query) {
      const category = typeof query.category === 'string' ? query.category.trim() : '';
      if (category && !SKILL_CATEGORIES.includes(category)) {
        throw new DomainValidationError('Invalid skill category.', {
          category: `Choose one of: ${SKILL_CATEGORIES.join(', ')}.`,
        });
      }
      return skillsRepo.list({ category });
    },
    createSkill(payload) {
      return skillsRepo.insert(validateSkillPayload(payload));
    },
    deleteSkill(id) {
      return skillsRepo.remove(id);
    },
    listVacancySkills(vacancyId) {
      return skillsRepo.listByVacancy(vacancyId);
    },
    attachSkillToVacancy(vacancyId, payload) {
      const body = asObject(payload);
      const errors = {};
      const skillId = readRequiredString(body, 'skillId', errors, 1, 64);
      const isRequired = body.isRequired ?? true;
      if (typeof isRequired !== 'boolean') {
        errors.isRequired = 'Must be a boolean.';
      }
      throwIfErrors(errors, 'Invalid vacancy skill payload.');
      return skillsRepo.attachToVacancy(vacancyId, skillId, isRequired);
    },
    detachSkillFromVacancy(vacancyId, skillId) {
      return skillsRepo.detachFromVacancy(vacancyId, skillId);
    },

    listApplications(query) {
      const status = typeof query.status === 'string' ? query.status.trim() : '';
      if (status && !APPLICATION_STATUSES.includes(status)) {
        throw new DomainValidationError('Invalid application status filter.', {
          status: `Choose one of: ${APPLICATION_STATUSES.join(', ')}.`,
        });
      }
      return applicationsRepo.list({
        vacancyId: typeof query.vacancyId === 'string' ? query.vacancyId.trim() : '',
        status,
        email: typeof query.email === 'string' ? query.email.trim() : '',
      });
    },
    listVacancyApplications(vacancyId) {
      return applicationsRepo.list({ vacancyId });
    },
    getApplicationById(id) {
      return applicationsRepo.findById(id);
    },
    applyToVacancy(vacancyId, payload) {
      return applicationsRepo.createWithTransaction(vacancyId, validateApplicationPayload(payload));
    },
    updateApplicationStatus(id, payload) {
      return applicationsRepo.updateStatusWithTransaction(id, validateApplicationStatusPayload(payload));
    },
    deleteApplication(id) {
      return applicationsRepo.removeWithTransaction(id);
    },

    getSummaryReport() {
      return reportsRepo.getSummary();
    },
  };
}
