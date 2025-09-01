import { ArrayMaxSize, ArrayMinSize, IsArray, IsOptional, IsString, Length } from "class-validator";

export class ResolveBulkDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @Length(2, 128, { each: true })
  keys!: string[];

  @IsOptional()
  @IsString()
  @Length(2, 8)
  lang?: string;
}
