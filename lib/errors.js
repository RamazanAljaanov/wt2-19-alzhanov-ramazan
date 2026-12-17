export class DomainValidationError extends Error {
  constructor(message, details) {
    super(message);
    this.name = 'DomainValidationError';
    this.details = details;
  }
}

export class NotFoundError extends Error {
  constructor(message = 'The requested vacancy was not found.') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}
