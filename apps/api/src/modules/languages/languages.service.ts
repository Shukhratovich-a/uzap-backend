import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";

import { Repository } from "typeorm";

import { LanguageEntity } from "./entities/language.entity";

import { CreateLanguageDto } from "./dto/create-language.dto";
import { UpdateLanguageDto } from "./dto/update-language.dto";

@Injectable()
export class LanguagesService {
  constructor(
    @InjectRepository(LanguageEntity)
    private readonly repo: Repository<LanguageEntity>
  ) {}

  async create(dto: CreateLanguageDto) {
    if (dto.isDefault) {
      await this.repo.update({ isDefault: true }, { isDefault: false });
    }
    const language = this.repo.create(dto);
    return this.repo.save(language);
  }

  findAll(params?: { activeOnly?: boolean }) {
    if (params?.activeOnly) return this.repo.find({ where: { isActive: true } });
    return this.repo.find();
  }

  findOne(id: string) {
    return this.repo.findOneByOrFail({ id });
  }

  async update(id: string, dto: UpdateLanguageDto) {
    if (dto.isDefault) {
      await this.repo.update({ isDefault: true }, { isDefault: false });
    }
    await this.repo.update({ id }, dto);
    return this.findOne(id);
  }

  async remove(id: string) {
    const lang = await this.findOne(id);
    if (lang.isDefault) {
      throw new BadRequestException("Cannot delete default language");
    }
    await this.repo.delete({ id });
    return { deleted: true };
  }

  async setDefault(id: string) {
    const lang = await this.findOne(id);
    await this.repo.update({ isDefault: true }, { isDefault: false });
    await this.repo.update({ id: lang.id }, { isDefault: true, isActive: true });
    return this.findOne(id);
  }
}
