import { IsOptional, IsString, Length, Matches } from "class-validator";

export class CreateTextKeyDto {
  @IsString()
  @Length(2, 128)
  @Matches(/^[a-z0-9]+(\.[a-z0-9-_]+)*$/i, { message: "key format: section.subsection.name" })
  key!: string;

  @IsOptional()
  @IsString()
  @Length(0, 512)
  description?: string | null;
}
