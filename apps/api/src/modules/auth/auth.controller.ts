import { Body, Controller, Post } from "@nestjs/common";
import { LoginDto } from "./dto/login.dto";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post("login")
  async login(@Body() dto: LoginDto) {
    const user = await this.service.validateUser(dto.email, dto.password);

    return this.service.issueToken(user);
  }
}
