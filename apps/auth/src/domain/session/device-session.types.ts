export interface RefreshTokenProps {
  id: number;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export interface DeviceSessionProps {
  id: number;
  userId: number;
  name: string | null;
  userAgent: string | null;
  ipAddress: string | null;
  lastActiveAt: Date;
  createdAt: Date;
  refreshToken: RefreshTokenProps;
}

export interface CreateDeviceSessionProps {
  userId: number;
  deviceName: string;
  userAgent: string;
  ipAddress: string;
  refreshTokenHash: string;
  refreshTokenExpiresAt: Date;
}