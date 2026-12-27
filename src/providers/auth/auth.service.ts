import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import { AuthTokenService } from './auth-token.service';
import { Users } from 'src/entities/auth/users.entity';
import { Categories } from 'src/entities/onboarding/categories.entity';
import { UserAuthInfo } from 'src/entities/auth/user-auth-info';
import { comparePassword, hashPassword } from 'src/utils/hash-password';
import { categories } from 'src/utils/data/categories';
import { Error } from 'src/utils/types';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Users) private usersRepository: Repository<Users>,
    private readonly authTokenService: AuthTokenService,
    private readonly dataSource: DataSource,
  ) {}

  async setPassword(payload: UserAuthInfo) {
    const existingUser = await this.usersRepository.findOne({
      where: { authInfo: { email: payload.email } },
    });

    if (existingUser) throw new ConflictException('User already exists');

    const hashedPassword = await hashPassword(payload.password);

    let newUser: Users;
    try {
      newUser = await this.dataSource.transaction(async (manager) => {
        const user = await manager.save(Users, {
          authInfo: {
            email: payload.email.toLowerCase(),
            password: hashedPassword,
          },
          onboardingStep: 0,
          isOnboardingCompleted: false,
        });

        await manager.insert(
          Categories,
          categories.map((category) => ({ ...category, userId: user.id })),
        );
        return user;
      });
    } catch (error) {
      if ((error as Error)?.code === '23505')
        throw new ConflictException('User already exists');
      throw error;
    }

    const tokens =
      await this.authTokenService.generateAccessAndRefreshTokens(newUser);

    return {
      message: 'User created successfully',
      result: {
        ...tokens,
        userId: newUser.id,
        onboardingStep: newUser.onboardingStep,
      },
    };
  }

  async resetPassword(payload: UserAuthInfo) {
    const existingUser = await this.usersRepository.findOne({
      where: { authInfo: { email: payload.email } },
    });

    if (!existingUser) throw new NotFoundException('User not found');

    const hashedPassword = await hashPassword(payload.password);

    await this.usersRepository.update(existingUser.id, {
      authInfo: {
        password: hashedPassword,
      },
    });

    return {
      message: 'Password reset successfully',
      result: [],
    };
  }

  async login(payload: UserAuthInfo) {
    const user = await this.usersRepository.findOne({
      where: { authInfo: { email: payload.email } },
    });

    const comparedPassword = await comparePassword(
      payload.password,
      user?.authInfo?.password ?? '',
    );

    if (!user || !comparedPassword)
      throw new UnauthorizedException('Invalid credentials');

    const tokens =
      await this.authTokenService.generateAccessAndRefreshTokens(user);

    return {
      message: 'User logged in successfully',
      result: {
        ...tokens,
        userId: user.id,
        onboardingStep: user.onboardingStep,
        isOnboardingCompleted: user.isOnboardingCompleted,
      },
    };
  }

  async logout(id: number) {
    await this.authTokenService.removeToken(id);

    return {
      message: 'User logged out successfully',
      result: [],
    };
  }

  async refreshToken(refreshToken: string) {
    const tokens = await this.authTokenService.refreshToken(refreshToken);

    return {
      message: 'Token refreshed successfully',
      result: {
        ...tokens,
      },
    };
  }
}
