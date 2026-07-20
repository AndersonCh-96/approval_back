import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }
    return user;
  }

  async login(loginDto: LoginDto) {
    // const user = await this.validateUser(loginDto.email, loginDto.password);
    // const payload: JwtPayload = {
    //   sub: user.id,
    //   email: user.email,
    //   roleId: user.roleId,
    // };

    // return {
    //   access_token: this.jwtService.sign(payload),
    //   user: {
    //     id: user.id,
    //     name: user.name,
    //     email: user.email,
    //     role: user.role,
    //     roleId: user.roleId,
    //   },
    // };
  }

  async register(registerDto: RegisterDto) {
    // const existingUser = await this.usersService.findByEmail(registerDto.email);
    // if (existingUser) {
    //   throw new ConflictException('Email already exists');
    // }
    // const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    // const user = await this.usersService.create({
    //   ...registerDto,
    //   password: hashedPassword,
    // });
    // const payload: JwtPayload = {
    //   sub: user.id,
    //   email: user.email,
    //   roleId: user.roleId,
    // };
    // return {
    //   access_token: this.jwtService.sign(payload),
    //   user: {
    //     id: user.id,
    //     name: user.name,
    //     email: user.email,
    //     role: user.role,
    //     roleId: user.roleId,
    //   },
    // };
  }
}