import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class BasicInfo {
  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  @MinLength(2, { message: 'First name must be at least 2 characters' })
  @MaxLength(255, { message: 'First name must be less than 255 characters' })
  firstName: string;

  @IsString()
  @MinLength(2, { message: 'Last name must be at least 2 characters' })
  @MaxLength(255, { message: 'Last name must be less than 255 characters' })
  lastName: string;

  @IsString()
  @IsNotEmpty({ message: 'Currency code is required' })
  @MaxLength(255, { message: 'Currency code must be less than 255 characters' })
  currencyCode: string;

  @IsString({ message: 'Current balance must be a valid number' })
  @IsNotEmpty({ message: 'Current balance is required' })
  @Matches(/^\d{1,13}(\.\d{1,2})?$/, {
    message: 'Current balance must be a valid number (max 2 decimal places)',
  })
  currentBalance: string;
}

export class OnboardingBasicInfoDto {
  @IsNotEmpty({ message: 'Basic info is required' })
  @ValidateNested()
  @Type(() => BasicInfo)
  basicInfo: BasicInfo;
}
