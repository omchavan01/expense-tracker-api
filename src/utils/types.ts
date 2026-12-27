import { CategoryTypeEnum } from '../utils/enums/category-type-enum';

export interface JwtPayload {
  sub: number;
  email: string;
  exp?: number;
  iat?: number;
}

export interface AuthenticatedUser {
  id: number;
  email: string;
}

export interface StaticCategory {
  categoryType: CategoryTypeEnum;
  title: string;
  value: string;
  icon: string;
  active: boolean;
}

export interface StaticCurrency {
  code: string;
  name: string;
  symbol: string;
  locale: string;
}

export interface Error {
  code: string;
}

export interface UserCategory {
  categoryType: CategoryTypeEnum;
  active: boolean;
}

export type CategoryValidationResult =
  { valid: true } | { valid: false; message: string };
