import {
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { CategoryTypeEnum } from 'src/utils/enums/category-type-enum';

export class CategoriesDto {
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MinLength(2, { message: 'Title must be at least 2 characters' })
  @MaxLength(255, { message: 'Title must be less than 255 characters' })
  title: string;

  @IsString()
  @IsNotEmpty({ message: 'Icon is required' })
  @MinLength(2, { message: 'Icon must be at least 2 characters' })
  @MaxLength(255, { message: 'Icon must be less than 255 characters' })
  icon: string;

  @IsEnum(CategoryTypeEnum)
  @IsNotEmpty({ message: 'Category type is required' })
  categoryType: CategoryTypeEnum;
}
