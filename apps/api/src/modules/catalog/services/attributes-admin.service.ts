import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { AttributeKeyEntity, AttributeDataType } from "../entities/attribute-key.entity";
import { UnitGroupEntity } from "../entities/unit-group.entity";
import { UnitEntity } from "../entities/unit.entity";
import { AttributeValueDictionaryEntity } from "../entities/attribute-value-dict.entity";
import { I18nKeysService, LangMap } from "./i18n-keys.service";

type UpsertAttrKeyDto = {
  code: string;
  name: LangMap;
  description?: LangMap | null;
  dataType: AttributeDataType;
  unitGroupCode?: string | null; // preferred reference
  isFacet?: boolean;
};

type UpsertUnitGroupDto = { code: string; name: LangMap };
type UpsertUnitDto = {
  groupCode: string;
  code: string;
  name: LangMap;
  symbol: LangMap;
  multiplierToBase?: number | null;
};

type UpsertDictValueDto = { attributeCode: string; code: string; value: LangMap; sortOrder?: number };

@Injectable()
export class AttributesAdminService {
  constructor(
    @InjectRepository(AttributeKeyEntity) private readonly keyRepo: Repository<AttributeKeyEntity>,
    @InjectRepository(UnitGroupEntity) private readonly ugRepo: Repository<UnitGroupEntity>,
    @InjectRepository(UnitEntity) private readonly unitRepo: Repository<UnitEntity>,
    @InjectRepository(AttributeValueDictionaryEntity)
    private readonly dictRepo: Repository<AttributeValueDictionaryEntity>,
    private readonly i18n: I18nKeysService
  ) {}

  // ---- Attribute Keys ----
  async createAttributeKey(dto: UpsertAttrKeyDto) {
    const nameKeyId = await this.i18n.ensureKey(this.i18n.buildKey("attr.name", dto.code), dto.name);
    const descriptionKeyId = dto.description
      ? await this.i18n.ensureKey(this.i18n.buildKey("attr.desc", dto.code), dto.description)
      : null;

    let unitGroupId: string | null = null;
    if (dto.unitGroupCode) {
      const ug = await this.ugRepo.findOne({ where: { code: dto.unitGroupCode } });
      if (!ug) throw new BadRequestException("unit group not found: " + dto.unitGroupCode);
      unitGroupId = ug.id;
    }

    const row = this.keyRepo.create({
      code: dto.code,
      nameKeyId,
      descriptionKeyId,
      dataType: dto.dataType,
      unitGroupId,
      isFacet: !!dto.isFacet,
    });
    return this.keyRepo.save(row);
  }

  async updateAttributeKey(id: string, dto: Partial<UpsertAttrKeyDto>) {
    const row = await this.keyRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("attribute key not found");
    if (dto.code) row.code = dto.code;
    if (dto.name) await this.i18n.ensureKey(this.i18n.buildKey("attr.name", row.code), dto.name);
    if (dto.description) {
      const k = this.i18n.buildKey("attr.desc", row.code);
      row.descriptionKeyId = await this.i18n.ensureKey(k, dto.description);
    }
    if (dto.dataType) row.dataType = dto.dataType;
    if (dto.unitGroupCode !== undefined) {
      if (dto.unitGroupCode === null) row.unitGroupId = null;
      else {
        const ug = await this.ugRepo.findOne({ where: { code: dto.unitGroupCode } });
        if (!ug) throw new BadRequestException("unit group not found: " + dto.unitGroupCode);
        row.unitGroupId = ug.id;
      }
    }
    if (dto.isFacet !== undefined) row.isFacet = !!dto.isFacet;
    return this.keyRepo.save(row);
  }

  async softDeleteAttributeKey(id: string) {
    await this.keyRepo.softDelete(id);
    return { deleted: true };
  }

  // ---- Unit Groups ----
  async createUnitGroup(dto: UpsertUnitGroupDto) {
    const nameKeyId = await this.i18n.ensureKey(this.i18n.buildKey("unitGroup.name", dto.code), dto.name);
    const row = this.ugRepo.create({ code: dto.code, nameKeyId });
    return this.ugRepo.save(row);
  }

  async updateUnitGroup(id: string, dto: Partial<UpsertUnitGroupDto>) {
    const row = await this.ugRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("unit group not found");
    if (dto.code) row.code = dto.code;
    if (dto.name) await this.i18n.ensureKey(this.i18n.buildKey("unitGroup.name", row.code), dto.name);
    return this.ugRepo.save(row);
  }

  async softDeleteUnitGroup(id: string) {
    await this.ugRepo.softDelete(id);
    return { deleted: true };
  }

  // ---- Units ----
  async createUnit(dto: UpsertUnitDto) {
    const group = await this.ugRepo.findOne({ where: { code: dto.groupCode } });
    if (!group) throw new BadRequestException("unit group not found: " + dto.groupCode);
    const nameKeyId = await this.i18n.ensureKey(this.i18n.buildKey("unit.name", dto.code), dto.name);
    const symbolKeyId = await this.i18n.ensureKey(this.i18n.buildKey("unit.sym", dto.code), dto.symbol);
    const row = this.unitRepo.create({
      groupId: group.id,
      code: dto.code,
      nameKeyId,
      symbolKeyId,
      multiplierToBase: dto.multiplierToBase ?? null,
    });
    return this.unitRepo.save(row);
  }

  async updateUnit(id: string, dto: Partial<UpsertUnitDto>) {
    const row = await this.unitRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("unit not found");
    if (dto.code) row.code = dto.code;
    if (dto.groupCode) {
      const g = await this.ugRepo.findOne({ where: { code: dto.groupCode } });
      if (!g) throw new BadRequestException("unit group not found: " + dto.groupCode);
      row.groupId = g.id;
    }
    if (dto.name) await this.i18n.ensureKey(this.i18n.buildKey("unit.name", row.code), dto.name);
    if (dto.symbol) await this.i18n.ensureKey(this.i18n.buildKey("unit.sym", row.code), dto.symbol);
    if (dto.multiplierToBase !== undefined) row.multiplierToBase = dto.multiplierToBase;
    return this.unitRepo.save(row);
  }

  async softDeleteUnit(id: string) {
    await this.unitRepo.softDelete(id);
    return { deleted: true };
  }

  // ---- Dictionary Values ----
  async createDictValue(dto: UpsertDictValueDto) {
    const key = await this.keyRepo.findOne({ where: { code: dto.attributeCode } });
    if (!key) throw new BadRequestException("attribute key not found: " + dto.attributeCode);
    if (key.dataType !== "enum") throw new BadRequestException("dictionary allowed only for enum attributes");

    const valueKeyId = await this.i18n.ensureKey(this.i18n.buildKey(`attr.${key.code}.value`, dto.code), dto.value);
    const row = this.dictRepo.create({
      attributeKeyId: key.id,
      code: dto.code,
      valueKeyId,
      sortOrder: dto.sortOrder ?? 0,
    });
    return this.dictRepo.save(row);
  }

  async updateDictValue(id: string, dto: Partial<UpsertDictValueDto>) {
    const row = await this.dictRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException("dict value not found");
    const attr = await this.keyRepo.findOne({ where: { id: row.attributeKeyId } });
    if (!attr) throw new BadRequestException("attribute key missing");

    if (dto.code) row.code = dto.code;
    if (dto.value) {
      await this.i18n.ensureKey(this.i18n.buildKey(`attr.${attr.code}.value`, row.code), dto.value);
    }
    if (dto.sortOrder !== undefined) row.sortOrder = dto.sortOrder;
    return this.dictRepo.save(row);
  }

  async softDeleteDictValue(id: string) {
    await this.dictRepo.softDelete(id);
    return { deleted: true };
  }
}
