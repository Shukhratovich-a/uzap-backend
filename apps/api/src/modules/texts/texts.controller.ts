import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { TextsService } from "./texts.service";
import { CreateTextKeyDto } from "./dto/create-text-key.dto";
import { UpsertTranslationDto } from "./dto/upsert-translation.dto";
import { ResolveBulkDto } from "./dto/resolve-bulk.dto";
import { Response } from "express";

import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../../common/auth/roles.guard";
import { Roles } from "../../common/auth/roles.decorator";
import { Role } from "../../common/auth/roles.enum";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { FileInterceptor } from "@nestjs/platform-express";
import { ExportQueryDto } from "./dto/export-query.dto";
import { ImportQueryDto } from "./dto/import-query.dto";

@ApiTags("texts")
@ApiBearerAuth()
@Controller("texts")
export class TextsController {
  constructor(private readonly service: TextsService) {}

  @Get(":key")
  resolveOne(@Param("key") key: string, @Query("lang") lang?: string) {
    return this.service.resolveOne(key, lang);
  }
  @Post("resolve")
  resolveBulk(@Body() dto: ResolveBulkDto, @Query("lang") lang?: string) {
    return this.service.resolveBulk(dto.keys, lang ?? dto.lang);
  }

  @Get("keys")
  listKeys() {
    return this.service.listKeys();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin, Role.editor)
  @Post("keys")
  createKey(@Body() dto: CreateTextKeyDto) {
    return this.service.createKey(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @Delete("keys/:id")
  deleteKey(@Param("id") id: string) {
    return this.service.deleteKey(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin) // or (Role.admin, Role.editor)
  @Post("keys/:id/restore")
  restoreKey(@Param("id") id: string) {
    return this.service.restoreKey(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin, Role.editor)
  @Post(":key/translations")
  upsert(@Param("key") key: string, @Body() dto: UpsertTranslationDto) {
    return this.service.upsertTranslation(key, dto);
  }

  @Get(":key/translations")
  listKeyTranslations(@Param("key") key: string) {
    return this.service.listTranslations(key);
  }

  @Get(":key/versions")
  listVersions(
    @Param("key") key: string,
    @Query("lang") lang?: string,
    @Query("limit") limit?: string,
    @Query("offset") offset?: string
  ) {
    return this.service.listVersions(key, lang, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
  }

  // --- Revert (protected)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin, Role.editor)
  @Post(":key/versions/:versionId/revert")
  revert(@Param("key") key: string, @Param("versionId") versionId: string, @Body("reason") reason?: string) {
    return this.service.revertToVersion(key, versionId, reason);
  }
}
