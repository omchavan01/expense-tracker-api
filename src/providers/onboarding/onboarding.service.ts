import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { Users } from 'src/entities/auth/users.entity';
import { Categories } from 'src/entities/onboarding/categories.entity';
import { BasicInfo } from 'src/dtos/onboarding/basic-info.dto';
import { CategoryInfo } from 'src/dtos/onboarding/categories-info.dto';
import { validateMinActive } from 'src/utils/user-categories';

@Injectable()
export class OnboardingService {
  constructor(
    @InjectRepository(Users)
    private readonly usersRepository: Repository<Users>,
    @InjectRepository(Categories)
    private readonly categoriesRepository: Repository<Categories>,
  ) {}

  async completeBasicInfo(userId: number, basicInfo: BasicInfo) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });
    if (!user) throw new NotFoundException('User does not exist');
    if (user.onboardingStep !== 0)
      throw new BadRequestException('Basic Info already completed');

    const updatedUser = await this.usersRepository.save({
      ...user,
      basicInfo: {
        firstName: basicInfo.firstName,
        lastName: basicInfo.lastName,
        currentBalance: basicInfo.currentBalance,
      },
      currencyCode: basicInfo.currencyCode,
      onboardingStep: 1,
    });

    return {
      message: 'Basic Info completed successfully',
      result: {
        onboardingStep: updatedUser?.onboardingStep,
        isOnboardingCompleted: updatedUser?.isOnboardingCompleted,
      },
    };
  }

  async completeCategoriesInfo(userId: number, categoriesInfo: CategoryInfo[]) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });

    if (!user) throw new NotFoundException('User does not exist');
    if (user.onboardingStep !== 1)
      throw new BadRequestException('Categories Info already completed');

    const userCategories = await this.categoriesRepository.find({
      where: { userId },
    });

    // Every submitted id must belong to this user
    const ownedIds = new Set(userCategories.map((category) => category.id));
    if (categoriesInfo.some((category) => !ownedIds.has(category.id)))
      throw new BadRequestException('Invalid category provided');

    // Final state: submitted flag wins, anything not submitted stays as is
    const nextActive = new Map(
      categoriesInfo.map((category) => [category.id, category.active]),
    );
    const merged = userCategories.map((category) => ({
      ...category,
      active: nextActive.get(category.id) ?? category.active,
    }));

    const minActiveCheck = validateMinActive(merged);
    if (!minActiveCheck.valid)
      throw new BadRequestException(minActiveCheck.message);

    const toActivate = merged
      .filter((category, i) => category.active && !userCategories[i].active)
      .map((category) => category.id);
    const toDeactivate = merged
      .filter((category, i) => !category.active && userCategories[i].active)
      .map((category) => category.id);

    await this.usersRepository.manager.transaction(async (manager) => {
      if (toActivate.length)
        await manager.update(
          Categories,
          { id: In(toActivate), userId },
          { active: true },
        );
      if (toDeactivate.length)
        await manager.update(
          Categories,
          { id: In(toDeactivate), userId },
          { active: false },
        );
      await manager.update(Users, userId, {
        onboardingStep: 2,
        isOnboardingCompleted: true,
      });
    });

    return {
      message: 'Categories Info completed successfully',
      result: {
        onboardingStep: 2,
        isOnboardingCompleted: true,
      },
    };
  }
}
