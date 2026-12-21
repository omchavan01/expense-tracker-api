import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { randomInt } from 'crypto';

import { Users } from 'src/entities/auth/users.entity';
import { Otps } from 'src/entities/auth/otps.entity';
import { OtpRateLimitService } from './otp-rate-limit.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(Users)
    private readonly usersRepository: Repository<Users>,
    @InjectRepository(Otps) private readonly otpsRepository: Repository<Otps>,
    private readonly otpRateLimitService: OtpRateLimitService,
    private readonly mailService: MailService,
  ) {}

  async sendOtp(email: string) {
    const otp = randomInt(1000, 10000).toString();

    if (!(await this.otpRateLimitService.rateLimit(email))) {
      throw new BadRequestException('Too many OTP requests. Try again later.');
    }

    await this.otpsRepository.upsert(
      {
        email,
        otp,
        isVerified: false,
        expiresAt: new Date(Date.now() + 3 * 60 * 1000),
      },
      ['email'],
    );

    try {
      await this.mailService.sendOtp(email, otp);
    } catch (error) {
      if (error) throw new InternalServerErrorException('Failed to send OTP');
    }
  }

  async newUserSendOtp(email: string) {
    const user = await this.usersRepository.findOne({
      where: { authInfo: { email } },
    });
    if (user) throw new ConflictException('User already exists');

    await this.sendOtp(email);
    return {
      message: 'OTP sent successfully',
      result: [],
    };
  }

  async resetPasswordSendOtp(email: string) {
    const user = await this.usersRepository.findOne({
      where: { authInfo: { email } },
    });

    if (!user) throw new NotFoundException('User not found');

    await this.sendOtp(email);
    return {
      message: 'OTP sent successfully',
      result: [],
    };
  }

  async verifyOtp(email: string, otp: string) {
    const otpData = await this.otpsRepository.findOne({
      where: {
        otp: otp,
        email: email,
        isVerified: false,
        expiresAt: MoreThan(new Date()),
      },
    });

    if (!otpData)
      throw new NotFoundException('You have entered an invalid OTP');

    await this.otpsRepository.update(otpData.id, { isVerified: true });
    return {
      message: 'OTP verified successfully',
      result: [],
    };
  }

  async resendOtp(email: string) {
    const otpData = await this.otpsRepository.findOne({
      where: {
        email: email,
        isVerified: false,
        expiresAt: MoreThan(new Date()),
      },
    });

    if (otpData)
      throw new ConflictException('An OTP already exists for this email');

    await this.sendOtp(email);
    return {
      message: 'OTP resent successfully',
      result: [],
    };
  }
}
