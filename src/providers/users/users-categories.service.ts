import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Users } from 'src/entities/auth/users.entity';
import { Categories } from 'src/entities/onboarding/categories.entity';
import { CategoriesDto } from 'src/dtos/category/categories.dto';
import {
  CATEGORY_LIMITS,
  convertToCategoryValue,
  countActiveByType,
  validateTotalLimit,
} from 'src/utils/user-categories';

@Injectable()
export class UsersCategoriesService {
  constructor(
    @InjectRepository(Users)
    private readonly usersRepository: Repository<Users>,
    @InjectRepository(Categories)
    private readonly categoriesRepository: Repository<Categories>,
  ) {}

  private async getUserWithCategories(id: number) {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: {
        categoriesInfo: true,
      },
    });

    if (!user) throw new NotFoundException('User does not exist');
    return user;
  }

  private async getUserCategory(userId: number, categoryId: number) {
    const user = await this.getUserWithCategories(userId);
    const category = user.categoriesInfo.find((c) => c.id === categoryId);

    if (!category) throw new NotFoundException('Category does not exist');
    return { user, category };
  }

  private checkMinActive(
    categories: Categories[],
    category: Categories,
  ) {
    if (!category.active) return;

    const { minActive } = CATEGORY_LIMITS[category.categoryType];
    if (countActiveByType(categories, category.categoryType) <= minActive)
      throw new BadRequestException(
        `Minimum ${minActive} active ${category.categoryType} categories are required`,
      );
  }

  private async updateCategoryStatus(
    userId: number,
    categoryId: number,
    active: boolean,
  ) {
    const { user, category } = await this.getUserCategory(userId, categoryId);

    if (category.active === active)
      throw new ConflictException(
        `Category is already ${active ? 'active' : 'deactivated'}`,
      );

    if (!active)
      this.checkMinActive(user.categoriesInfo, category);

    await this.categoriesRepository.update(
      { id: categoryId, userId },
      { active },
    );

    return {
      message: 'Category status updated successfully',
    };
  }

  async getUserCategories(id: number) {
    const user = await this.getUserWithCategories(id);

    const categories = user.categoriesInfo.map((category) => ({
      id: category.id,
      title: category.title,
      value: category.value,
      icon: category.icon,
      active: category.active,
      categoryType: category.categoryType,
    }));

    return {
      message: 'Categories fetched successfully',
      result: {
        categories,
      },
    };
  }

  async postUserCategory(userId: number, payload: CategoriesDto) {
    const user = await this.getUserWithCategories(userId);

    const title = payload.title.trim();
    const value = convertToCategoryValue(title);

    if (user.categoriesInfo.some((cat) => cat.value === value))
      throw new ConflictException('Category with this title already exists');

    const maxTotalCheck = validateTotalLimit([
      ...user.categoriesInfo,
      { categoryType: payload.categoryType, active: true },
    ]);
    if (!maxTotalCheck.valid)
      throw new BadRequestException(maxTotalCheck.message);

    const category = await this.categoriesRepository.insert({
      ...payload,
      title,
      value,
      userId,
    });

    return {
      message: 'Category created successfully',
      result: {
        category: {
          id: category.identifiers[0].id as number,
          title,
          value,
          icon: payload.icon,
          categoryType: payload.categoryType,
          active: true,
        },
      },
    };
  }

  activateUserCategory(userId: number, categoryId: number) {
    return this.updateCategoryStatus(userId, categoryId, true);
  }

  deactivateUserCategory(userId: number, categoryId: number) {
    return this.updateCategoryStatus(userId, categoryId, false);
  }

  async deleteUserCategory(userId: number, categoryId: number) {
    const { user, category } = await this.getUserCategory(userId, categoryId);
    this.checkMinActive(user.categoriesInfo, category);

    await this.categoriesRepository.delete({ id: categoryId, userId });

    return {
      message: 'Category deleted successfully',
    };
  }
}
