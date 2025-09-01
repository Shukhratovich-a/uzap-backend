import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { ProductEntity } from "../entities/product.entity";
import { CatalogSubcategoryEntity } from "../entities/catalog-subcategory.entity";
import { BrandEntity } from "../entities/brand.entity";
import { ProductAttributeEntity } from "../entities/product-attribute.entity";
import { AttributeKeyEntity } from "../entities/attribute-key.entity";
import { UnitEntity } from "../entities/unit.entity";
import { AttributeValueDictionaryEntity } from "../entities/attribute-value-dict.entity";
import { I18nKeysService, LangMap } from "./i18n-keys.service";

type UpsertProductDto = {
  subcategoryId: string;
  brandCode?: string | null;
  sku: string;
  name: LangMap;
  description?: LangMap | null;
  isActive?: boolean;
};

type UpsertAttributeDto = {
  productId: string;
  attributeCode: string;
  // one of the below depending on dataType
  valueText?: LangMap; // for string
  valueNumber?: number; // for number
  valueBoolean?: boolean; // for boolean
  valueJson?: any; // for json
  dictCode?: string; // for enum
  unitCode?: string | null; // optional for number; must belong to attribute's unitGroup when set
  isSearchable?: boolean;
  sortOrder?: number;
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(ProductEntity) private readonly productRepo: Repository<ProductEntity>,
    @InjectRepository(CatalogSubcategoryEntity) private readonly subRepo: Repository<CatalogSubcategoryEntity>,
    @InjectRepository(BrandEntity) private readonly brandRepo: Repository<BrandEntity>,
    @InjectRepository(ProductAttributeEntity) private readonly attrRepo: Repository<ProductAttributeEntity>,
    @InjectRepository(AttributeKeyEntity) private readonly keyRepo: Repository<AttributeKeyEntity>,
    @InjectRepository(UnitEntity) private readonly unitRepo: Repository<UnitEntity>,
    @InjectRepository(AttributeValueDictionaryEntity)
    private readonly dictRepo: Repository<AttributeValueDictionaryEntity>,
    private readonly i18n: I18nKeysService
  ) {}

  // ------- Products -------
  async createProduct(dto: UpsertProductDto) {
    const sub = await this.subRepo.findOne({ where: { id: dto.subcategoryId } });
    if (!sub) throw new NotFoundException("subcategory not found");

    let brandId: string | null = null;
    if (dto.brandCode) {
      const brand = await this.brandRepo.findOne({ where: { code: dto.brandCode } });
      if (!brand) throw new BadRequestException("brand not found: " + dto.brandCode);
      brandId = brand.id;
    }

    const nameKeyId = await this.i18n.ensureKey(this.i18n.buildKey("product.name", dto.sku), dto.name);
    const descriptionKeyId = dto.description
      ? await this.i18n.ensureKey(this.i18n.buildKey("product.desc", dto.sku), dto.description)
      : null;

    const row = this.productRepo.create({
      subcategoryId: sub.id,
      brandId,
      sku: dto.sku,
      nameKeyId,
      descriptionKeyId,
      isActive: dto.isActive ?? true,
    });
    return this.productRepo.save(row);
  }

  async updateProduct(id: string, dto: Partial<UpsertProductDto>) {
    const row = await this.productRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("product not found");

    if (dto.subcategoryId) {
      const sub = await this.subRepo.findOne({ where: { id: dto.subcategoryId } });
      if (!sub) throw new NotFoundException("subcategory not found");
      row.subcategoryId = sub.id;
    }
    if (dto.brandCode !== undefined) {
      if (dto.brandCode === null) row.brandId = null;
      else {
        const brand = await this.brandRepo.findOne({ where: { code: dto.brandCode } });
        if (!brand) throw new BadRequestException("brand not found: " + dto.brandCode);
        row.brandId = brand.id;
      }
    }
    if (dto.sku) {
      row.sku = dto.sku;
    }
    if (dto.name) {
      if (!row.nameKeyId) {
        // (rare) if product somehow lacks a nameKeyId, create a key by string and set FK:
        const keyName = this.i18n.buildKey("product.name", row.sku);
        row.nameKeyId = await this.i18n.ensureKey(keyName, dto.name);
      } else {
        await this.i18n.upsertAllLangsByKeyId(row.nameKeyId, dto.name);
      }
    }

    if (dto.description) {
      if (!row.descriptionKeyId) {
        const keyName = this.i18n.buildKey("product.desc", row.sku);
        row.descriptionKeyId = await this.i18n.ensureKey(keyName, dto.description);
      } else {
        await this.i18n.upsertAllLangsByKeyId(row.descriptionKeyId, dto.description);
      }
    }
    if (dto.isActive !== undefined) row.isActive = !!dto.isActive;

    return this.productRepo.save(row);
  }

  async softDeleteProduct(id: string) {
    await this.productRepo.softDelete(id);
    return { deleted: true };
  }

  // ------- Product attributes (strict validation) -------
  private async resolveAttrKey(attributeCode: string) {
    const k = await this.keyRepo.findOne({ where: { code: attributeCode } });
    if (!k) throw new BadRequestException("attribute key not found: " + attributeCode);
    return k;
  }

  private async ensureUnitInGroup(unitCode: string, unitGroupId: string) {
    const unit = await this.unitRepo.findOne({
      where: { code: unitCode, group: { id: unitGroupId } },
      relations: { group: true },
    });
    if (!unit) throw new BadRequestException(`unit ${unitCode} not in required unit group`);
    return unit;
  }

  /**
   * Upsert a product attribute with validation by dataType:
   * - string: requires valueText (multilingual)
   * - number: requires valueNumber; optional unitCode; if attribute has unitGroup, unit must belong to it
   * - boolean: requires valueBoolean
   * - enum: requires dictCode -> resolves to dictEntryId
   * - json: requires valueJson
   */
  async upsertAttribute(dto: UpsertAttributeDto) {
    const product = await this.productRepo.findOne({ where: { id: dto.productId } });
    if (!product) throw new NotFoundException("product not found");

    const key = await this.resolveAttrKey(dto.attributeCode);

    // Clean incoming mutually exclusive values
    const hasText = dto.valueText != null;
    const hasNum = dto.valueNumber != null;
    const hasBool = dto.valueBoolean != null;
    const hasJson = dto.valueJson != null;
    const hasDict = dto.dictCode != null;

    // Validate by dataType
    let valueTextKeyId: string | null = null;
    let valueNumber: number | null = null;
    let valueBoolean: boolean | null = null;
    let valueJson: any | null = null;
    let dictEntryId: string | null = null;
    let unitId: string | null = null;

    let row = await this.attrRepo.findOne({
      where: { product: { id: product.id }, attributeKey: { id: key.id } },
      relations: { product: true, attributeKey: true },
      withDeleted: false,
    });

    switch (key.dataType) {
      case "string":
        if (!hasText) throw new BadRequestException("valueText (LangMap) required for string");
        if (row?.valueTextKeyId) {
          await this.i18n.upsertAllLangsByKeyId(row.valueTextKeyId, dto.valueText!);
          valueTextKeyId = row.valueTextKeyId; // keep existing key
        } else {
          const textKeyName = this.i18n.buildKey(`product.${product.sku}.attr`, key.code);
          valueTextKeyId = await this.i18n.ensureKey(textKeyName, dto.valueText!);
        }
        break;

      case "number":
        if (!hasNum) throw new BadRequestException("valueNumber required for number");
        valueNumber = Number(dto.valueNumber);
        if (Number.isNaN(valueNumber)) throw new BadRequestException("valueNumber must be numeric");
        if (dto.unitCode) {
          if (!key.unitGroupId) throw new BadRequestException("unitCode provided but attribute has no unitGroup");
          const unit = await this.ensureUnitInGroup(dto.unitCode, key.unitGroupId);
          unitId = unit.id;
        } else {
          unitId = null;
        }
        break;

      case "boolean":
        if (!hasBool) throw new BadRequestException("valueBoolean required for boolean");
        valueBoolean = !!dto.valueBoolean;
        break;

      case "enum":
        if (!hasDict) throw new BadRequestException("dictCode required for enum");
        const dict = await this.dictRepo.findOne({
          where: { code: dto.dictCode, attributeKey: { id: key.id } },
          relations: { attributeKey: true },
        });
        if (!dict) throw new BadRequestException("dictCode not found for attribute: " + dto.dictCode);
        dictEntryId = dict.id;
        break;

      case "json":
        if (!hasJson) throw new BadRequestException("valueJson required for json");
        valueJson = dto.valueJson;
        break;

      default:
        throw new BadRequestException("unsupported dataType: " + key.dataType);
    }

    // Find existing attribute row (one per product+attribute key is enough)

    if (!row) {
      row = this.attrRepo.create({
        productId: product.id,
        attributeKeyId: key.id,
        unitId,
        valueTextKeyId,
        valueNumber,
        valueBoolean,
        valueJson,
        dictEntryId,
        isSearchable: dto.isSearchable ?? true,
        sortOrder: dto.sortOrder ?? 0,
      });
    } else {
      row.unitId = unitId;
      row.valueTextKeyId = valueTextKeyId;
      row.valueNumber = valueNumber;
      row.valueBoolean = valueBoolean;
      row.valueJson = valueJson;
      row.dictEntryId = dictEntryId;
      if (dto.isSearchable !== undefined) row.isSearchable = !!dto.isSearchable;
      if (dto.sortOrder !== undefined) row.sortOrder = dto.sortOrder;
    }

    // Enforce exclusivity at code level (defensive)
    row.valueNumber = key.dataType === "number" ? row.valueNumber : null;
    row.valueBoolean = key.dataType === "boolean" ? row.valueBoolean : null;
    row.valueJson = key.dataType === "json" ? row.valueJson : null;
    row.valueTextKeyId = key.dataType === "string" ? row.valueTextKeyId : null;
    row.dictEntryId = key.dataType === "enum" ? row.dictEntryId : null;

    return this.attrRepo.save(row);
  }

  async removeAttribute(productId: string, attributeCode: string) {
    const product = await this.productRepo.findOne({ where: { id: productId } });
    if (!product) throw new NotFoundException("product not found");
    const key = await this.keyRepo.findOne({ where: { code: attributeCode } });
    if (!key) throw new BadRequestException("attribute key not found: " + attributeCode);

    const row = await this.attrRepo.findOne({
      where: { product: { id: product.id }, attributeKey: { id: key.id } },
      relations: { product: true, attributeKey: true },
    });
    if (!row) return { deleted: false };
    await this.attrRepo.softDelete(row.id);
    return { deleted: true };
  }
}
