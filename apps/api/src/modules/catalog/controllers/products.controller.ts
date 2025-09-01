import { Body, Controller, Delete, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import { ProductsService } from "../services/products.service";
import { UpsertAttributeDto, UpsertProductDto, UpdateProductDto, ProductIdParamDto } from "../dto/products.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../../common/auth/roles.guard";
import { Roles } from "../../../common/auth/roles.decorator";
import { Role } from "../../../common/auth/roles.enum";

@ApiTags("catalog-products")
@ApiBearerAuth("bearer")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.admin, Role.editor)
@Controller("catalog/products")
export class ProductsController {
  constructor(private readonly svc: ProductsService) {}

  @Post()
  @ApiOperation({ summary: "Create product" })
  @ApiBody({
    type: UpsertProductDto,
    examples: {
      example: {
        summary: "Siemens switch",
        value: {
          subcategoryId: "0f661aa7-0407-4767-a26d-16a30e4e450d",
          brandCode: "siemens",
          sku: "3SB3400-0A",
          name: {
            en: "Push-button Switch 3SB3400-0A",
            ru: "Кнопочный выключатель 3SB3400-0A",
            uz: "Tugmali viklyuchatel 3SB3400-0A",
          },
          description: {
            en: "High-quality Siemens switch",
            ru: "Качественный выключатель Siemens",
            uz: "Siemens tugmali viklyuchatel",
          },
          isActive: true,
        },
      },
    },
  })
  create(@Body() dto: UpsertProductDto) {
    return this.svc.createProduct(dto);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update product" })
  @ApiParam({ name: "id", type: "string", description: "Product ID (UUID)" })
  @ApiBody({
    type: UpdateProductDto,
    examples: {
      rename: {
        summary: "Rename & change brand",
        value: {
          brandCode: "siemens",
          name: { en: "PB Switch 3SB3400-0A (rev2)", ru: "Кнопочный выкл. 3SB3400-0A (rev2)" },
        },
      },
    },
  })
  update(@Param() p: ProductIdParamDto, @Body() dto: UpdateProductDto) {
    return this.svc.updateProduct(p.id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Soft-delete product" })
  @ApiParam({ name: "id", type: "string" })
  remove(@Param() p: ProductIdParamDto) {
    return this.svc.softDeleteProduct(p.id);
  }

  // Attributes
  @Post(":id/attributes")
  @ApiOperation({ summary: "Upsert a product attribute by attribute code" })
  @ApiParam({ name: "id", type: "string" })
  @ApiBody({
    schema: {
      oneOf: [
        {
          properties: {
            attributeCode: { type: "string", example: "note" },
            valueText: { type: "object", example: { en: "Waterproof", ru: "Влагозащищённый", uz: "Suvga chidamli" } },
            isSearchable: { type: "boolean", example: false },
            sortOrder: { type: "number", example: 1 },
          },
          required: ["attributeCode", "valueText"],
        },
        {
          properties: {
            attributeCode: { type: "string", example: "weight" },
            valueNumber: { type: "number", example: 0.25 },
            unitCode: { type: "string", example: "kg" },
            isSearchable: { type: "boolean", example: true },
            sortOrder: { type: "number", example: 2 },
          },
          required: ["attributeCode", "valueNumber"],
        },
        {
          properties: {
            attributeCode: { type: "string", example: "is_waterproof" },
            valueBoolean: { type: "boolean", example: true },
            isSearchable: { type: "boolean", example: true },
          },
          required: ["attributeCode", "valueBoolean"],
        },
        {
          properties: {
            attributeCode: { type: "string", example: "color" },
            dictCode: { type: "string", example: "red" },
            isSearchable: { type: "boolean", example: true },
            sortOrder: { type: "number", example: 3 },
          },
          required: ["attributeCode", "dictCode"],
        },
        {
          properties: {
            attributeCode: { type: "string", example: "spec" },
            valueJson: { type: "object", example: { rating: "IP65", range: { min: 0, max: 100 } } },
          },
          required: ["attributeCode", "valueJson"],
        },
      ],
    },
  })
  upsertAttr(@Param() p: ProductIdParamDto, @Body() dto: UpsertAttributeDto) {
    return this.svc.upsertAttribute({ ...dto, productId: p.id });
  }

  @Delete(":id/attributes/:attributeCode")
  @ApiOperation({ summary: "Remove a product attribute" })
  @ApiParam({ name: "id", type: "string" })
  @ApiParam({ name: "attributeCode", type: "string" })
  delAttr(@Param("id") id: string, @Param("attributeCode") attributeCode: string) {
    return this.svc.removeAttribute(id, attributeCode);
  }
}
