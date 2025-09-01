import { IsBoolean, IsOptional, IsString, Length } from "class-validator";

export class UpsertTranslationDto {
  @IsString()
  @Length(2, 8)
  languageCode!: string;

  @IsString()
  @Length(1, 40000)
  value!: string;

  @IsOptional()
  @IsBoolean()
  isApproved?: boolean;

  @IsOptional()
  @IsString()
  @Length(1, 256)
  reason?: string; // optional audit reason
}
