import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsOptional, IsString, Length, ValidateNested, IsNumber, IsUUID } from "class-validator";
import { Type } from "class-transformer";
import { HasNonEmptyLangMap } from "apps/api/src/common/validators/has-nonempty-langmap";

class LangMapDto {
  [k: string]: string;
}

export class UpsertProductDto {
  @ApiProperty({ example: "0f661aa7-0407-4767-a26d-16a30e4e450d" })
  @IsString()
  subcategoryId!: string;

  @ApiPropertyOptional({ example: "siemens", description: "Brand code or omit to leave null" })
  @IsOptional()
  @IsString()
  brandCode?: string | null;

  @ApiProperty({ example: "3SB3400-0A" })
  @IsString()
  @Length(1, 128)
  sku!: string;

  @ApiProperty({
    type: "object",
    additionalProperties: { type: "string" },
    example: {
      en: "Push-button Switch 3SB3400-0A",
      ru: "Кнопочный выключатель 3SB3400-0A",
      uz: "Tugmali viklyuchatel 3SB3400-0A",
    },
  })
  @ValidateNested()
  @Type(() => LangMapDto)
  @HasNonEmptyLangMap({ message: "name must have at least one non-empty translation" })
  name!: Record<string, string>;

  @ApiProperty({
    type: "object",
    additionalProperties: { type: "string" },
    example: {
      en: "Push-button Switch 3SB3400-0A",
      ru: "Кнопочный выключатель 3SB3400-0A",
      uz: "Tugmali viklyuchatel 3SB3400-0A",
    },
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => LangMapDto)
  @HasNonEmptyLangMap({ message: "name must have at least one non-empty translation" })
  description?: Record<string, string> | null;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProductDto {
  @ApiPropertyOptional({ example: "0f661aa7-0407-4767-a26d-16a30e4e450d" })
  @IsOptional()
  @IsString()
  subcategoryId?: string;

  @ApiPropertyOptional({ example: "siemens" })
  @IsOptional()
  @IsString()
  brandCode?: string | null;

  @ApiPropertyOptional({ example: "3SB3400-0A" })
  @IsOptional()
  @IsString()
  @Length(1, 128)
  sku?: string;

  @ApiPropertyOptional({ type: LangMapDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => LangMapDto)
  name?: Record<string, string>;

  @ApiPropertyOptional({ type: LangMapDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => LangMapDto)
  description?: Record<string, string> | null;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/** Attribute upsert DTO */
export class UpsertAttributeDto {
  @ApiProperty({ example: "note", description: "Attribute code (string/number/boolean/enum/json)" })
  @IsString()
  attributeCode!: string;

  // STRING
  @ApiPropertyOptional({ type: LangMapDto, description: "Required when attribute is string" })
  @IsOptional()
  @ValidateNested()
  @Type(() => LangMapDto)
  valueText?: Record<string, string>;

  // NUMBER
  @ApiPropertyOptional({ example: 0.25, description: "Required when attribute is number" })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  valueNumber?: number;

  @ApiPropertyOptional({
    example: "kg",
    description: "Optional unit code for number attributes, must belong to the attribute unit group",
  })
  @IsOptional()
  @IsString()
  unitCode?: string | null;

  // BOOLEAN
  @ApiPropertyOptional({ example: true, description: "Required when attribute is boolean" })
  @IsOptional()
  @IsBoolean()
  valueBoolean?: boolean;

  // JSON
  @ApiPropertyOptional({ example: { min: 0, max: 100 }, description: "Required when attribute is json" })
  @IsOptional()
  valueJson?: any;

  // ENUM
  @ApiPropertyOptional({ example: "red", description: "Required when attribute is enum" })
  @IsOptional()
  @IsString()
  dictCode?: string;

  // Meta
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isSearchable?: boolean;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  sortOrder?: number;
}

export class ProductIdParamDto {
  @ApiProperty({ example: "d0999df0-71bf-40ea-af4c-850343aab180" })
  @IsUUID()
  id!: string;
}
