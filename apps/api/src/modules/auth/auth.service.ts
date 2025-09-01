import { Injectable, UnauthorizedException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from "bcrypt";
import { JwtService } from "@nestjs/jwt";
import { UserEntity } from "../users/entities/user.entity";

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    private readonly jwt: JwtService
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.users.findOne({ where: { email, isActive: true } });
    if (!user) throw new UnauthorizedException("Invalid credentials");

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException("Invalid credentials");

    return user;
  }

  issueToken(user: UserEntity) {
    try {
      const payload = { sub: user.id, email: user.email, roles: user.roles };
      const token = this.jwt.sign(payload, { expiresIn: process.env.JWT_EXPIRES || "1d" });
      return { accessToken: token };
    } catch (error) {
      console.log(error);
    }
  }
}
