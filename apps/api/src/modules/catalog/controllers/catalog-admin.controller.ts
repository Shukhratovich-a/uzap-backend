import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CatalogAdminService } from "../services/catalog-admin.service";
import { UpsertBrandDto, UpsertCategoryDto, UpsertClassDto, UpsertSubcategoryDto } from "../dto/admin.dto";
import { PaginationDto } from "../dto/pagination.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../../common/auth/roles.guard";
import { Roles } from "../../../common/auth/roles.decorator";
import { Role } from "../../../common/auth/roles.enum";

@ApiTags("catalog-admin")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.admin, Role.editor)
@Controller("catalog/admin")
export class CatalogAdminController {
  constructor(private readonly svc: CatalogAdminService) {}

  // Classes
  @Post("classes") createClass(@Body() dto: UpsertClassDto) {
    return this.svc.createClass(dto);
  }
  @Patch("classes/:id") updateClass(@Param("id") id: string, @Body() dto: Partial<UpsertClassDto>) {
    return this.svc.updateClass(id, dto);
  }
  @Delete("classes/:id") deleteClass(@Param("id") id: string) {
    return this.svc.softDeleteClass(id);
  }

  // Categories
  @Post("categories") createCategory(@Body() dto: UpsertCategoryDto) {
    return this.svc.createCategory(dto);
  }
  @Patch("categories/:id") updateCategory(@Param("id") id: string, @Body() dto: Partial<UpsertCategoryDto>) {
    return this.svc.updateCategory(id, dto);
  }
  @Delete("categories/:id") deleteCategory(@Param("id") id: string) {
    return this.svc.softDeleteCategory(id);
  }

  // Subcategories
  @Post("subcategories") createSubcategory(@Body() dto: UpsertSubcategoryDto) {
    return this.svc.createSubcategory(dto);
  }
  @Patch("subcategories/:id") updateSubcategory(@Param("id") id: string, @Body() dto: Partial<UpsertSubcategoryDto>) {
    return this.svc.updateSubcategory(id, dto);
  }
  @Delete("subcategories/:id") deleteSubcategory(@Param("id") id: string) {
    return this.svc.softDeleteSubcategory(id);
  }

  // Brands
  @Post("brands") createBrand(@Body() dto: UpsertBrandDto) {
    return this.svc.createBrand(dto);
  }
  @Patch("brands/:id") updateBrand(@Param("id") id: string, @Body() dto: Partial<UpsertBrandDto>) {
    return this.svc.updateBrand(id, dto);
  }
  @Delete("brands/:id") deleteBrand(@Param("id") id: string) {
    return this.svc.softDeleteBrand(id);
  }
}
