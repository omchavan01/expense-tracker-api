import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { AuthJwtGuard } from 'src/guards/auth-jwt.guard';
import { UsersCategoriesService } from 'src/providers/users/users-categories.service';
import { CategoriesDto } from 'src/dtos/category/categories.dto';
import { GetUser } from 'src/decorators/get-user.decorator';
import type { AuthenticatedUser } from 'src/utils/types';

@UseGuards(AuthJwtGuard)
@Controller('users/categories')
export class UsersCategoriesController {
  constructor(
    private readonly usersCategoriesService: UsersCategoriesService,
  ) {}

  @Get()
  getUserCategories(@GetUser() user: AuthenticatedUser) {
    return this.usersCategoriesService.getUserCategories(user.id);
  }

  @Post()
  postUserCategory(
    @GetUser() user: AuthenticatedUser,
    @Body() dto: CategoriesDto,
  ) {
    return this.usersCategoriesService.postUserCategory(user.id, dto);
  }

  @Patch(':id/activate')
  activateUserCategory(
    @GetUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersCategoriesService.activateUserCategory(user.id, id);
  }

  @Patch(':id/deactivate')
  deactivateUserCategory(
    @GetUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersCategoriesService.deactivateUserCategory(user.id, id);
  }

  @Delete(':id')
  deleteUserCategory(
    @GetUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersCategoriesService.deleteUserCategory(user.id, id);
  }
}
