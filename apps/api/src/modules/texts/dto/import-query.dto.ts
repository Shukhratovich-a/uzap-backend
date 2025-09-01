import { IsBooleanString, IsIn, IsOptional } from "class-validator";

export class ImportQueryDto {
  @IsIn(["csv", "json"])
  format!: "csv" | "json";

  @IsIn(["dry-run", "apply"])
  mode!: "dry-run" | "apply";

  @IsBooleanString()
  @IsOptional()
  allowCreateKeys?: string; // default false

  @IsBooleanString()
  @IsOptional()
  skipEmpty?: string; // default false

  @IsBooleanString()
  @IsOptional()
  logProgress?: string; // default false
}
