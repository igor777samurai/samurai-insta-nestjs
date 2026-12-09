export class DomainException extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class DomainBadRequestException extends DomainException {
  constructor(message: string) {
    super(message, 400);
  }
}

export class DomainForbiddenException extends DomainException {
  constructor(message: string) {
    super(message, 403);
  }
}

export class DomainNotFoundException extends DomainException {
  constructor(message: string) {
    super(message, 404);
  }
}
