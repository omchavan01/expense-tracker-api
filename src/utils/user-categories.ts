import { CategoryTypeEnum } from './enums/category-type-enum';
import { CategoryValidationResult, UserCategory } from './types';

const CATEGORY_LIMITS = {
  [CategoryTypeEnum.EXPENSE]: {
    minActive: 5,
    maxTotal: 30,
  },
  [CategoryTypeEnum.INCOME]: {
    minActive: 1,
    maxTotal: 10,
  },
};

const convertToCategoryValue = (title: string) =>
  title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const countByType = (categories: UserCategory[], type: CategoryTypeEnum) =>
  categories.filter((category) => category.categoryType === type).length;

const countActiveByType = (
  categories: UserCategory[],
  type: CategoryTypeEnum,
) =>
  categories.filter(
    (category) => category.categoryType === type && category.active,
  ).length;

const validateMinActive = (
  categories: UserCategory[],
): CategoryValidationResult => {
  for (const type of Object.values(CategoryTypeEnum)) {
    const { minActive } = CATEGORY_LIMITS[type];
    if (countActiveByType(categories, type) < minActive)
      return {
        valid: false,
        message: `Minimum ${minActive} active ${type} categories are required`,
      };
  }
  return { valid: true };
};

const validateTotalLimit = (
  categories: UserCategory[],
): CategoryValidationResult => {
  for (const type of Object.values(CategoryTypeEnum)) {
    const { maxTotal } = CATEGORY_LIMITS[type];
    if (countByType(categories, type) > maxTotal)
      return {
        valid: false,
        message: `Maximum ${maxTotal} ${type} categories are allowed`,
      };
  }
  return { valid: true };
};

export {
  CATEGORY_LIMITS,
  convertToCategoryValue,
  countByType,
  countActiveByType,
  validateMinActive,
  validateTotalLimit,
};
