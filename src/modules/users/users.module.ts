import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Users } from 'src/entities/auth/users.entity';
import { Categories } from 'src/entities/onboarding/categories.entity';
import { UsersService } from 'src/providers/users/users.service';
import { UsersCategoriesService } from 'src/providers/users/users-categories.service';
import { UsersController } from 'src/controllers/users/users.controller';
import { UsersCategoriesController } from 'src/controllers/users/users-categories.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Users, Categories])],
  providers: [UsersService, UsersCategoriesService],
  controllers: [UsersController, UsersCategoriesController],
})
export class UsersModule {}
