import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CatalogClassEntity } from "../entities/catalog-class.entity";
import { CatalogCategoryEntity } from "../entities/catalog-category.entity";
import { CatalogSubcategoryEntity } from "../entities/catalog-subcategory.entity";
import { BrandEntity } from "../entities/brand.entity";
import { I18nKeysService, LangMap } from "./i18n-keys.service";

type UpsertClassDto = { code: string; name: LangMap; description?: LangMap | null };
type UpsertCategoryDto = { classId: string; code: string; name: LangMap; description?: LangMap | null };
type UpsertSubcategoryDto = { categoryId: string; code: string; name: LangMap; description?: LangMap | null };
type UpsertBrandDto = { code: string; name: LangMap; description?: LangMap | null; logoUrl?: string | null };

@Injectable()
export class CatalogAdminService {
  constructor(
    @InjectRepository(CatalogClassEntity) private readonly classRepo: Repository<CatalogClassEntity>,
    @InjectRepository(CatalogCategoryEntity) private readonly catRepo: Repository<CatalogCategoryEntity>,
    @InjectRepository(CatalogSubcategoryEntity) private readonly subRepo: Repository<CatalogSubcategoryEntity>,
    @InjectRepository(BrandEntity) private readonly brandRepo: Repository<BrandEntity>,
    private readonly i18n: I18nKeysService
  ) {}

  // ------- Class -------
  async createClass(dto: UpsertClassDto) {
    if (!dto.code) throw new BadRequestException("code required");
    const nameKeyId = await this.i18n.ensureKey(this.i18n.buildKey("class.name", dto.code), dto.name);
    const descriptionKeyId = dto.description
      ? await this.i18n.ensureKey(this.i18n.buildKey("class.desc", dto.code), dto.description)
      : null;

    const row = this.classRepo.create({ code: dto.code, nameKeyId, descriptionKeyId });
    return this.classRepo.save(row);
  }

  async updateClass(id: string, dto: Partial<UpsertClassDto>) {
    const row = await this.classRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("class not found");
    if (dto.code) row.code = dto.code;
    if (dto.name) await this.i18n.ensureKey(this.i18n.buildKey("class.name", row.code), dto.name);
    if (dto.description) {
      const k = this.i18n.buildKey("class.desc", row.code);
      row.descriptionKeyId = await this.i18n.ensureKey(k, dto.description);
    }
    return this.classRepo.save(row);
  }

  async softDeleteClass(id: string) {
    await this.classRepo.softDelete(id);
    return { deleted: true };
  }

  // ------- Category -------
  async createCategory(dto: UpsertCategoryDto) {
    const parent = await this.classRepo.findOne({ where: { id: dto.classId } });
    if (!parent) throw new NotFoundException("class not found");
    const nameKeyId = await this.i18n.ensureKey(this.i18n.buildKey("category.name", dto.code), dto.name);
    const descriptionKeyId = dto.description
      ? await this.i18n.ensureKey(this.i18n.buildKey("category.desc", dto.code), dto.description)
      : null;
    const row = this.catRepo.create({ classId: parent.id, code: dto.code, nameKeyId, descriptionKeyId });
    return this.catRepo.save(row);
  }

  async updateCategory(id: string, dto: Partial<UpsertCategoryDto>) {
    const row = await this.catRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("category not found");
    if (dto.code) row.code = dto.code;
    if (dto.name) await this.i18n.ensureKey(this.i18n.buildKey("category.name", row.code), dto.name);
    if (dto.description) {
      const k = this.i18n.buildKey("category.desc", row.code);
      row.descriptionKeyId = await this.i18n.ensureKey(k, dto.description);
    }
    if (dto.classId) row.classId = dto.classId;
    return this.catRepo.save(row);
  }

  async softDeleteCategory(id: string) {
    await this.catRepo.softDelete(id);
    return { deleted: true };
  }

  // ------- Subcategory -------
  async createSubcategory(dto: UpsertSubcategoryDto) {
    const parent = await this.catRepo.findOne({ where: { id: dto.categoryId } });
    if (!parent) throw new NotFoundException("category not found");
    const nameKeyId = await this.i18n.ensureKey(this.i18n.buildKey("subcategory.name", dto.code), dto.name);
    const descriptionKeyId = dto.description
      ? await this.i18n.ensureKey(this.i18n.buildKey("subcategory.desc", dto.code), dto.description)
      : null;
    const row = this.subRepo.create({ categoryId: parent.id, code: dto.code, nameKeyId, descriptionKeyId });
    return this.subRepo.save(row);
  }

  async updateSubcategory(id: string, dto: Partial<UpsertSubcategoryDto>) {
    const row = await this.subRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("subcategory not found");
    if (dto.code) row.code = dto.code;
    if (dto.name) await this.i18n.ensureKey(this.i18n.buildKey("subcategory.name", row.code), dto.name);
    if (dto.description) {
      const k = this.i18n.buildKey("subcategory.desc", row.code);
      row.descriptionKeyId = await this.i18n.ensureKey(k, dto.description);
    }
    if (dto.categoryId) row.categoryId = dto.categoryId;
    return this.subRepo.save(row);
  }

  async softDeleteSubcategory(id: string) {
    await this.subRepo.softDelete(id);
    return { deleted: true };
  }

  // ------- Brand -------
  async createBrand(dto: UpsertBrandDto) {
    const nameKeyId = await this.i18n.ensureKey(this.i18n.buildKey("brand.name", dto.code), dto.name);
    const descriptionKeyId = dto.description
      ? await this.i18n.ensureKey(this.i18n.buildKey("brand.desc", dto.code), dto.description)
      : null;
    const row = this.brandRepo.create({ code: dto.code, nameKeyId, descriptionKeyId, logoUrl: dto.logoUrl ?? null });
    return this.brandRepo.save(row);
  }

  async updateBrand(id: string, dto: Partial<UpsertBrandDto>) {
    const row = await this.brandRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("brand not found");
    if (dto.code) row.code = dto.code;
    if (dto.name) await this.i18n.ensureKey(this.i18n.buildKey("brand.name", row.code), dto.name);
    if (dto.description) {
      const k = this.i18n.buildKey("brand.desc", row.code);
      row.descriptionKeyId = await this.i18n.ensureKey(k, dto.description);
    }
    if (dto.logoUrl !== undefined) row.logoUrl = dto.logoUrl;
    return this.brandRepo.save(row);
  }

  async softDeleteBrand(id: string) {
    await this.brandRepo.softDelete(id);
    return { deleted: true };
  }
}
