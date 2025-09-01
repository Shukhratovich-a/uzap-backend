import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { JwtAuthGuard } from "../../modules/auth/jwt-auth.guard";
import { RolesGuard } from "../../common/auth/roles.guard";
import { Roles } from "../../common/auth/roles.decorator";
import { Role } from "../../common/auth/roles.enum";

import { LanguagesService } from "./languages.service";

import { CreateLanguageDto } from "./dto/create-language.dto";
import { UpdateLanguageDto } from "./dto/update-language.dto";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

@ApiTags("languages")
@ApiBearerAuth()
@Controller("languages")
export class LanguagesController {
  constructor(private readonly service: LanguagesService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin, Role.editor)
  @Post()
  create(@Body() dto: CreateLanguageDto) {
    return this.service.create(dto);
  }

  @Get()
  @Get()
  findAll(@Query("activeOnly", new DefaultValuePipe(false), ParseBoolPipe) activeOnly: boolean) {
    return this.service.findAll({ activeOnly });
  }
  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin, Role.editor)
  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdateLanguageDto) {
    return this.service.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @Post(":id/default")
  setDefault(@Param("id") id: string) {
    return this.service.setDefault(id);
  }
}
