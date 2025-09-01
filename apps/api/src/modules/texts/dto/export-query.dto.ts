import { IsBooleanString, IsIn, IsOptional, IsString } from "class-validator";

export class ExportQueryDto {
  @IsIn(["csv", "json"])
  format!: "csv" | "json";

  /** 'all' or comma list like 'en,ru,uz' */
  @IsString()
  @IsOptional()
  lang?: string; // default 'all'

  @IsBooleanString()
  @IsOptional()
  onlyApproved?: string; // 'true' | 'false'
}
