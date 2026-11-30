import { User } from "../../../domain/entities/User";
import { IAuthTokenService } from "../../interface/services/ITokenService";

/**
 * Issues signed JWT access and refresh token pairs for authenticated user sessions.
 */
export class AuthSessionService {
  constructor(private readonly tokenService: IAuthTokenService) {}

  issueTokens(user: User): { accessToken: string; refreshToken: string } {
    const payload = {
      userId: user.id,
      email: user.email.getValue(),
      role: user.role,
    };

    return {
      accessToken: this.tokenService.generateAccessToken(payload),
      refreshToken: this.tokenService.generateRefreshToken(payload),
    };
  }
}
