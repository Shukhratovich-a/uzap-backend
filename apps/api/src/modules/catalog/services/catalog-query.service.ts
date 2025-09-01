import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { CatalogClassEntity } from "../entities/catalog-class.entity";
import { CatalogCategoryEntity } from "../entities/catalog-category.entity";
import { CatalogSubcategoryEntity } from "../entities/catalog-subcategory.entity";
import { ProductEntity } from "../entities/product.entity";
import { ProductAttributeEntity } from "../entities/product-attribute.entity";
import { AttributeKeyEntity } from "../entities/attribute-key.entity";
import { AttributeValueDictionaryEntity } from "../entities/attribute-value-dict.entity";
import { UnitEntity } from "../entities/unit.entity";
import { TextsService } from "../../texts/texts.service";

@Injectable()
export class CatalogQueryService {
  private defaultLang = process.env.DEFAULT_LANG || "en";

  constructor(
    @InjectRepository(CatalogClassEntity) private readonly classRepo: Repository<CatalogClassEntity>,
    @InjectRepository(CatalogCategoryEntity) private readonly catRepo: Repository<CatalogCategoryEntity>,
    @InjectRepository(CatalogSubcategoryEntity) private readonly subRepo: Repository<CatalogSubcategoryEntity>,
    @InjectRepository(ProductEntity) private readonly productRepo: Repository<ProductEntity>,
    @InjectRepository(ProductAttributeEntity) private readonly attrRepo: Repository<ProductAttributeEntity>,
    @InjectRepository(AttributeKeyEntity) private readonly keyRepo: Repository<AttributeKeyEntity>,
    @InjectRepository(AttributeValueDictionaryEntity)
    private readonly dictRepo: Repository<AttributeValueDictionaryEntity>,
    @InjectRepository(UnitEntity) private readonly unitRepo: Repository<UnitEntity>,
    private readonly texts: TextsService
  ) {}

  // --- helpers ---
  private async t(keyId: string | null | undefined, lang: string) {
    if (!keyId) return null;
    const val = (await this.texts.getTranslationByKeyId(keyId, lang))?.trim();
    if (val) return val;

    const dflt = this.defaultLang || "en";
    if (lang !== dflt) {
      const d = (await this.texts.getTranslationByKeyId(keyId, dflt))?.trim();
      if (d) return d;
    }

    const anyVal = (await this.texts.getAnyTranslationByKeyId(keyId))?.trim();
    return anyVal && anyVal.length > 0 ? anyVal : null;
  }

  // --- tree (classes -> categories -> subcategories) ---
  async getTree(lang: string) {
    const classes = await this.classRepo.find({ order: { code: "ASC" } });
    const catRows = await this.catRepo.find({ order: { code: "ASC" } });
    const subRows = await this.subRepo.find({ order: { code: "ASC" } });

    const byClass = new Map<string, any>();
    for (const c of classes) {
      byClass.set(c.id, {
        id: c.id,
        code: c.code,
        name: await this.t(c.nameKeyId, lang),
        description: await this.t(c.descriptionKeyId, lang),
        categories: [],
      });
    }

    const byCategory = new Map<string, any>();
    for (const cat of catRows) {
      const parent = byClass.get(cat.classId);
      if (!parent) continue;
      const catObj = {
        id: cat.id,
        code: cat.code,
        name: await this.t(cat.nameKeyId, lang),
        description: await this.t(cat.descriptionKeyId, lang),
        subcategories: [],
      };
      parent.categories.push(catObj);
      byCategory.set(cat.id, catObj);
    }

    for (const sub of subRows) {
      const parent = byCategory.get(sub.categoryId);
      if (!parent) continue;
      parent.subcategories.push({
        id: sub.id,
        code: sub.code,
        name: await this.t(sub.nameKeyId, lang),
        description: await this.t(sub.descriptionKeyId, lang),
      });
    }

    // sort children by code (already ordered) — ensure name fallbacks
    return Array.from(byClass.values());
  }

  // --- list products (basic pagination + filters) ---
  async listProducts(params: {
    lang: string;
    subcategoryId?: string;
    brandCode?: string;
    q?: string;
    offset?: number;
    limit?: number;
  }) {
    try {
      const { lang, subcategoryId, brandCode, q, offset = 0, limit = 50 } = params;

      const qb = this.productRepo
        .createQueryBuilder("p")
        .leftJoin("p.brand", "b")
        .where("p.deletedAt IS NULL")
        .andWhere("p.isActive = TRUE");

      if (subcategoryId) qb.andWhere("p.subcategoryId = :sid", { sid: subcategoryId });
      if (brandCode) qb.andWhere("b.code = :bc", { bc: brandCode });
      if (q) qb.andWhere("(p.sku ILIKE :q)", { q: `%${q}%` });

      qb.orderBy("p.createdAt", "DESC")
        .skip(offset)
        .take(Math.min(Math.max(limit, 1), 200));

      const [rows, total] = await qb.getManyAndCount();

      const items = [];
      for (const r of rows) {
        items.push({
          id: r.id,
          sku: r.sku,
          name: await this.t(r.nameKeyId, lang),
          description: await this.t(r.descriptionKeyId, lang),
          brandId: r.brandId,
          subcategoryId: r.subcategoryId,
          isActive: r.isActive,
          createdAt: r.createdAt,
        });
      }
      return { total, items };
    } catch (error) {
      console.log(error);
    }
  }

  // --- product details with attributes resolved ---
  async getProduct(productId: string, lang: string) {
    const p = await this.productRepo.findOne({ where: { id: productId } });
    if (!p) throw new NotFoundException("product not found");

    const attrs = await this.attrRepo.find({
      where: { product: { id: p.id } },
      relations: { attributeKey: true, unit: true, dictEntry: true },
      order: { sortOrder: "ASC", createdAt: "ASC" },
    });

    const resultAttrs = [];
    for (const a of attrs) {
      const key = a.attributeKey;
      const unit = a.unit;
      const dict = a.dictEntry;

      // resolve display pieces
      const keyName = await this.t(key.nameKeyId, lang);

      let displayValue: any = null;
      let raw: any = {};
      switch (key.dataType) {
        case "string":
          displayValue = await this.t(a.valueTextKeyId!, lang);
          raw = { valueTextKeyId: a.valueTextKeyId };
          break;
        case "number":
          displayValue = a.valueNumber;
          raw = { valueNumber: a.valueNumber };
          break;
        case "boolean":
          displayValue = a.valueBoolean;
          raw = { valueBoolean: a.valueBoolean };
          break;
        case "json":
          displayValue = a.valueJson;
          raw = { valueJson: a.valueJson };
          break;
        case "enum":
          displayValue = dict ? await this.t(dict.valueKeyId, lang) : null;
          raw = { dictCode: null };
          if (dict) raw.dictCode = dict.code;
          break;
      }

      const unitObj = unit
        ? {
            code: unit.code,
            name: await this.t(unit.nameKeyId, lang),
            symbol: await this.t(unit.symbolKeyId, lang),
          }
        : null;

      resultAttrs.push({
        code: key.code,
        name: keyName,
        dataType: key.dataType,
        value: displayValue,
        unit: unitObj,
        isFacet: key.isFacet,
        raw, // handy for admin/debug
      });
    }

    return {
      id: p.id,
      sku: p.sku,
      name: await this.t(p.nameKeyId, lang),
      description: await this.t(p.descriptionKeyId, lang),
      brandId: p.brandId,
      subcategoryId: p.subcategoryId,
      isActive: p.isActive,
      attributes: resultAttrs,
      createdAt: p.createdAt,
    };
  }
}
