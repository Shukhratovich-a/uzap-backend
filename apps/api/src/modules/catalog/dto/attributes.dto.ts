import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Length, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { LangMap } from "./types";

class LangMapDto {
  [k: string]: any;
}

export class UpsertAttrKeyDto {
  @IsString() @Length(1, 64) code!: string;
  @ValidateNested() @Type(() => LangMapDto) name!: LangMap;
  @IsOptional() @ValidateNested() @Type(() => LangMapDto) description?: LangMap | null;
  @IsIn(["string", "number", "boolean", "enum", "json"]) dataType!: "string" | "number" | "boolean" | "enum" | "json";
  @IsOptional() @IsString() unitGroupCode?: string | null;
  @IsOptional() @IsBoolean() isFacet?: boolean;
}

export class UpsertUnitGroupDto {
  @IsString() @Length(1, 64) code!: string;
  @ValidateNested() @Type(() => LangMapDto) name!: LangMap;
}

export class UpsertUnitDto {
  @IsString() groupCode!: string;
  @IsString() @Length(1, 32) code!: string;
  @ValidateNested() @Type(() => LangMapDto) name!: LangMap;
  @ValidateNested() @Type(() => LangMapDto) symbol!: LangMap;
  @IsOptional() @IsNumber() multiplierToBase?: number | null;
}

export class UpsertDictValueDto {
  @IsString() attributeCode!: string;
  @IsString() @Length(1, 64) code!: string;
  @ValidateNested() @Type(() => LangMapDto) value!: LangMap;
  @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}
