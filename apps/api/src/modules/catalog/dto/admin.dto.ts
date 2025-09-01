import { IsBoolean, IsOptional, IsString, Length, ValidateNested, IsUrl } from "class-validator";
import { Type } from "class-transformer";
import { LangMap } from "./types";

class LangMapDto {
  [k: string]: any;
}

export class UpsertClassDto {
  @IsString() @Length(1, 64) code!: string;
  @ValidateNested() @Type(() => LangMapDto) name!: LangMap;
  @IsOptional() @ValidateNested() @Type(() => LangMapDto) description?: LangMap | null;
}

export class UpsertCategoryDto {
  @IsString() classId!: string;
  @IsString() @Length(1, 64) code!: string;
  @ValidateNested() @Type(() => LangMapDto) name!: LangMap;
  @IsOptional() @ValidateNested() @Type(() => LangMapDto) description?: LangMap | null;
}

export class UpsertSubcategoryDto {
  @IsString() categoryId!: string;
  @IsString() @Length(1, 64) code!: string;
  @ValidateNested() @Type(() => LangMapDto) name!: LangMap;
  @IsOptional() @ValidateNested() @Type(() => LangMapDto) description?: LangMap | null;
}

export class UpsertBrandDto {
  @IsString() @Length(1, 64) code!: string;
  @ValidateNested() @Type(() => LangMapDto) name!: LangMap;
  @IsOptional() @ValidateNested() @Type(() => LangMapDto) description?: LangMap | null;
  @IsOptional() @IsUrl() logoUrl?: string | null;
}
