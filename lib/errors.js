export class DomainValidationError extends Error {
  constructor(message, details, statusCode = 400) {
    super(message);
    this.name = 'DomainValidationError';
    this.details = details;
    this.statusCode = statusCode;
  }
}

export class NotFoundError extends Error {
  constructor(message = 'The requested vacancy was not found.') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

export class ConflictError extends Error {
  constructor(message = 'The request conflicts with existing data.', details) {
    super(message);
    this.name = 'ConflictError';
    this.details = details;
    this.statusCode = 409;
  }
}

export class BadGatewayError extends Error {
  constructor(message = 'External service is unavailable or returned an invalid response.') {
    super(message);
    this.name = 'BadGatewayError';
    this.statusCode = 502;
  }
}

export class GatewayTimeoutError extends Error {
  constructor(message = 'External service timed out.') {
    super(message);
    this.name = 'GatewayTimeoutError';
    this.statusCode = 504;
  }
}

export function mapDbError(err) {
  if (!err || typeof err.code !== 'string') {
    return null;
  }

  switch (err.code) {
    case '23505':
      return new ConflictError('A record with this unique value already exists.');
    case '23503':
      if (typeof err.detail === 'string' && err.detail.includes('is still referenced')) {
        return new ConflictError('Cannot delete this record because other records depend on it.');
      }
      return new DomainValidationError('Referenced record does not exist.');
    case '23514':
      return new DomainValidationError('Data violates a database constraint.');
    case '23502':
      return new DomainValidationError('A required field is missing.');
    case '22P02':
      return new DomainValidationError('Invalid input format (for example, malformed UUID or number).');
    case '22001':
      return new DomainValidationError('Input value is too long.');
    case '22003':
      return new DomainValidationError('Numeric value is out of allowed range.');
    case '22007':
      return new DomainValidationError('Invalid date or timestamp format.');
    default:
      return null;
  }
}
