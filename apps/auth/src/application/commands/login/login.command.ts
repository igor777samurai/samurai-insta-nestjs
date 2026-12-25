export interface LoginData {
  email: string;
  password: string;
  userAgent: string | undefined;
  ipAddress: string | undefined;
}

export class LoginCommand {
  constructor(public readonly data: LoginData) {}
}
