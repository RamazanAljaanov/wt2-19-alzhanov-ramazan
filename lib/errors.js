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
