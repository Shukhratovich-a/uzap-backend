import { Injectable } from "@nestjs/common";
import { TextsService } from "../../texts/texts.service";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TextKeyEntity } from "../../texts/entities/text-key.entity";
import { LanguageEntity } from "../../languages/entities/language.entity";

export type LangMap = Record<string, string | undefined>;

@Injectable()
export class I18nKeysService {
  private defaultLang = process.env.DEFAULT_LANG || "en";

  constructor(
    private readonly texts: TextsService,
    @InjectRepository(TextKeyEntity) private readonly keyRepo: Repository<TextKeyEntity>,
    @InjectRepository(LanguageEntity) private readonly langRepo: Repository<LanguageEntity>
  ) {}

  /**
   * Ensure a text key exists. If values provided, seed/overwrite approved translations.
   * Also auto-fill any missing active language with:
   *  - the provided default language value (if present), else
   *  - the first provided value.
   */
  async ensureKey(key: string, values?: LangMap | null): Promise<string> {
    let keyRow = await this.keyRepo.findOne({ where: { key } });
    if (!keyRow) keyRow = await this.texts.createKey({ key, description: null });

    // If no values provided, or they’re all empty → don’t seed anything
    if (!values) return keyRow.id;

    // Collect non-empty provided values
    const provided: Record<string, string> = {};
    for (const [code, v] of Object.entries(values)) {
      const s = (v ?? "").trim();
      if (s.length > 0) provided[code] = s;
    }
    if (Object.keys(provided).length === 0) {
      // nothing non-empty → do not write empty translations
      return keyRow.id;
    }

    // Fallback must be non-empty
    const fallback = provided[this.defaultLang] ?? Object.values(provided)[0];

    const langs = await this.langRepo.find({ where: { isActive: true } });

    for (const lang of langs) {
      const val = (provided[lang.code] ?? fallback)?.trim();
      if (!val) continue; // skip empty
      await this.texts.upsertTranslation(key, {
        languageCode: lang.code,
        value: val,
        isApproved: true,
        reason: "catalog-i18n-autofill",
        // IMPORTANT: your upsertTranslation should NOT overwrite a non-empty value with empty.
      });
    }
    return keyRow.id;
  }

  async upsertAllLangsByKeyId(keyId: string, values?: LangMap | null) {
    if (!values) return;

    // collect non-empty only
    const provided: Record<string, string> = {};
    for (const [code, v] of Object.entries(values)) {
      const s = (v ?? "").trim();
      if (s) provided[code] = s;
    }
    if (Object.keys(provided).length === 0) return;

    const fallback = provided[this.defaultLang] ?? Object.values(provided)[0];
    const langs = await this.langRepo.find({ where: { isActive: true } });

    for (const lang of langs) {
      const val = (provided[lang.code] ?? fallback)?.trim();
      if (!val) continue;
      await this.texts.upsertTranslationByKeyId(keyId, {
        languageCode: lang.code,
        value: val,
        isApproved: true,
        reason: "catalog-i18n-autofill-by-keyId",
      });
    }
  }

  /** convenience to create a unique key name under a namespace */
  buildKey(ns: string, slug: string) {
    return `${ns}.${slug}`;
  }
}
