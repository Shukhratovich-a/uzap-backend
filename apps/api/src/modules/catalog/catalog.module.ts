import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { CatalogClassEntity } from "./entities/catalog-class.entity";
import { CatalogCategoryEntity } from "./entities/catalog-category.entity";
import { CatalogSubcategoryEntity } from "./entities/catalog-subcategory.entity";
import { BrandEntity } from "./entities/brand.entity";
import { ProductEntity } from "./entities/product.entity";
import { AttributeKeyEntity } from "./entities/attribute-key.entity";
import { UnitGroupEntity } from "./entities/unit-group.entity";
import { UnitEntity } from "./entities/unit.entity";
import { AttributeValueDictionaryEntity } from "./entities/attribute-value-dict.entity";
import { ProductAttributeEntity } from "./entities/product-attribute.entity";

import { I18nKeysService } from "./services/i18n-keys.service";
import { CatalogAdminService } from "./services/catalog-admin.service";
import { AttributesAdminService } from "./services/attributes-admin.service";
import { ProductsService } from "./services/products.service";

// to let I18nKeysService access keys
import { TextKeyEntity } from "../texts/entities/text-key.entity";
import { TextsModule } from "../texts/texts.module";

import { CatalogAdminController } from "./controllers/catalog-admin.controller";
import { AttributesAdminController } from "./controllers/attributes-admin.controller";
import { ProductsController } from "./controllers/products.controller";

import { CatalogQueryService } from "./services/catalog-query.service";
import { CatalogPublicController } from "./controllers/catalog-public.controller";
import { LanguageEntity } from "../languages/entities/language.entity";

@Module({
  imports: [
    TextsModule, // we depend on TextsService
    TypeOrmModule.forFeature([
      CatalogClassEntity,
      CatalogCategoryEntity,
      CatalogSubcategoryEntity,
      BrandEntity,
      ProductEntity,
      AttributeKeyEntity,
      UnitGroupEntity,
      UnitEntity,
      AttributeValueDictionaryEntity,
      ProductAttributeEntity,
      TextKeyEntity,
      LanguageEntity,
    ]),
  ],
  controllers: [CatalogAdminController, AttributesAdminController, ProductsController, CatalogPublicController],
  providers: [I18nKeysService, CatalogAdminService, AttributesAdminService, ProductsService, CatalogQueryService],
  exports: [CatalogAdminService, AttributesAdminService, ProductsService, CatalogQueryService],
})
export class CatalogModule {}
