import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsArray,
  ValidateNested,
  IsDefined,
  IsInt,
  ArrayNotEmpty,
  ArrayUnique,
} from 'class-validator';

export class CategoryInfo {
  @IsInt()
  id: number;

  @IsBoolean()
  @IsDefined({ message: 'Status is required' })
  active: boolean;
}

export class OnboardingCategoriesInfoDto {
  @IsArray()
  @ArrayNotEmpty({ message: 'Category info is required' })
  @ArrayUnique((category: CategoryInfo) => category.id, {
    message: 'Duplicate category IDs are not allowed',
  })
  @ValidateNested({ each: true })
  @Type(() => CategoryInfo)
  categoriesInfo: CategoryInfo[];
}
