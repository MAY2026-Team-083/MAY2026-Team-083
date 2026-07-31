export type AccountType = "citizen" | "execution-provider";

export interface LoginRequest {
  email: string;
  password?: string;
  otp?: string;
}

export interface TokenPayload {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  tokens: TokenPayload;
}
