import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TextKeyEntity } from "./entities/text-key.entity";
import { TranslationEntity } from "./entities/translation.entity";
import { TranslationVersionEntity } from "./entities/translation-version.entity";
import { TextsService } from "./texts.service";
import { TextsController } from "./texts.controller";
import { LanguageEntity } from "../languages/entities/language.entity";
import { RequestContext } from "../../common/context/request-context";
import { UserEntity } from "../users/entities/user.entity";
import { MulterModule } from "@nestjs/platform-express";
import * as multer from "multer";
import { TextsBulkController } from "./texts.bulk.controller";
import { ImportJobsService } from "./services/import-jobs.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([TextKeyEntity, TranslationEntity, TranslationVersionEntity, LanguageEntity, UserEntity]),
    MulterModule.register({
      storage: multer.memoryStorage(),
      limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
    }),
  ],
  providers: [TextsService, RequestContext, ImportJobsService],
  controllers: [TextsController, TextsBulkController],
  exports: [TextsService],
})
export class TextsModule {}
