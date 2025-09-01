import { IsBoolean, IsOptional, IsString, Length, Matches } from "class-validator";

export class CreateLanguageDto {
  @IsString()
  @Length(2, 8)
  @Matches(/^[a-z]{2}(-[A-Za-z]+)?$/, { message: "code must be BCP47-like (e.g., en, ru, uz, uz-Cyrl)" })
  code!: string;

  @IsString()
  @Length(2, 64)
  name!: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
