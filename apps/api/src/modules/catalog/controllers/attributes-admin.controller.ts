import { Body, Controller, Delete, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AttributesAdminService } from "../services/attributes-admin.service";
import { UpsertAttrKeyDto, UpsertDictValueDto, UpsertUnitDto, UpsertUnitGroupDto } from "../dto/attributes.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../../common/auth/roles.guard";
import { Roles } from "../../../common/auth/roles.decorator";
import { Role } from "../../../common/auth/roles.enum";

@ApiTags("catalog-attributes")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.admin, Role.editor)
@Controller("catalog/attributes")
export class AttributesAdminController {
  constructor(private readonly svc: AttributesAdminService) {}

  // Attribute keys
  @Post("keys") createKey(@Body() dto: UpsertAttrKeyDto) {
    return this.svc.createAttributeKey(dto);
  }
  @Patch("keys/:id") updateKey(@Param("id") id: string, @Body() dto: Partial<UpsertAttrKeyDto>) {
    return this.svc.updateAttributeKey(id, dto);
  }
  @Delete("keys/:id") deleteKey(@Param("id") id: string) {
    return this.svc.softDeleteAttributeKey(id);
  }

  // Unit groups
  @Post("unit-groups") createGroup(@Body() dto: UpsertUnitGroupDto) {
    return this.svc.createUnitGroup(dto);
  }
  @Patch("unit-groups/:id") updateGroup(@Param("id") id: string, @Body() dto: Partial<UpsertUnitGroupDto>) {
    return this.svc.updateUnitGroup(id, dto);
  }
  @Delete("unit-groups/:id") deleteGroup(@Param("id") id: string) {
    return this.svc.softDeleteUnitGroup(id);
  }

  // Units
  @Post("units") createUnit(@Body() dto: UpsertUnitDto) {
    return this.svc.createUnit(dto);
  }
  @Patch("units/:id") updateUnit(@Param("id") id: string, @Body() dto: Partial<UpsertUnitDto>) {
    return this.svc.updateUnit(id, dto);
  }
  @Delete("units/:id") deleteUnit(@Param("id") id: string) {
    return this.svc.softDeleteUnit(id);
  }

  // Dictionary values (for enum attributes)
  @Post("dict-values") createDict(@Body() dto: UpsertDictValueDto) {
    return this.svc.createDictValue(dto);
  }
  @Patch("dict-values/:id") updateDict(@Param("id") id: string, @Body() dto: Partial<UpsertDictValueDto>) {
    return this.svc.updateDictValue(id, dto);
  }
  @Delete("dict-values/:id") deleteDict(@Param("id") id: string) {
    return this.svc.softDeleteDictValue(id);
  }
}
