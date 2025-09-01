import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as crypto from "crypto";
import { In, Repository } from "typeorm";
import { TextKeyEntity } from "./entities/text-key.entity";
import { TranslationEntity } from "./entities/translation.entity";
import { LanguageEntity } from "../languages/entities/language.entity";
import { CreateTextKeyDto } from "./dto/create-text-key.dto";
import { UpsertTranslationDto } from "./dto/upsert-translation.dto";
import { redisClientFactory } from "../../config/redis.client";
import { CacheService } from "../../common/cache/cache.service";
import { TranslationVersionEntity, TranslationAction } from "./entities/translation-version.entity";
import { RequestContext } from "../../common/context/request-context";
import { UserEntity } from "../users/entities/user.entity";
import { Response } from "express";
import { parse as csvParse } from "fast-csv";
import { format as csvFormat } from "fast-csv";
import { Readable } from "stream";

type ResolveOneResult = { key: string; value: string | null; lang: string; fallback: boolean };

type ImportMode = "dry-run" | "apply";
type ImportOptions = { mode: ImportMode; allowCreateKeys: boolean; skipEmpty: boolean; logProgress?: boolean };
type FlatRow = { key: string; language: string; value: string; isApproved: boolean | null };

@Injectable()
export class TextsService {
  constructor(
    @InjectRepository(TextKeyEntity) private readonly keyRepo: Repository<TextKeyEntity>,
    @InjectRepository(TranslationEntity) private readonly trRepo: Repository<TranslationEntity>,
    @InjectRepository(LanguageEntity) private readonly langRepo: Repository<LanguageEntity>,
    @InjectRepository(TranslationVersionEntity) private readonly verRepo: Repository<TranslationVersionEntity>,
    @InjectRepository(UserEntity) private readonly usersRepo: Repository<UserEntity>,
    private readonly ctx: RequestContext
  ) {}

  private readonly redis = redisClientFactory();
  private readonly cacheTtlSec = Number(process.env.TEXT_CACHE_TTL || 600);
  private readonly cache = new CacheService(this.redis, this.cacheTtlSec);

  // ---------------------------
  // Keys
  // ---------------------------
  async createKey(dto: CreateTextKeyDto) {
    const exists = await this.keyRepo.findOne({ where: { key: dto.key } });
    if (exists) throw new BadRequestException("Key already exists");
    const created = this.keyRepo.create({ key: dto.key, description: dto.description ?? null });
    return this.keyRepo.save(created);
  }

  listKeys() {
    return this.keyRepo.find({ order: { key: "ASC" } });
  }

  async deleteKey(id: string) {
    const found = await this.keyRepo.findOne({ where: { id } });
    if (!found) throw new NotFoundException("Key not found");

    // audit current translations
    const translations = await this.trRepo.find({
      where: { textKey: { id: found.id } },
      relations: { language: true },
    });

    for (const t of translations) {
      await this.writeVersion({
        action: "delete",
        textKey: found,
        language: t.language,
        translationId: t.id,
        oldValue: t.value,
        oldIsApproved: t.isApproved,
        newValue: null,
        newIsApproved: null,
        reason: "soft-delete key",
      });
    }

    // soft-delete translations first, then the key; do it in a transaction for safety
    await this.trRepo.manager.transaction(async (em) => {
      if (translations.length) {
        await em.getRepository(TranslationEntity).softDelete(translations.map((t) => t.id));
      }
      await em.getRepository(TextKeyEntity).softDelete(found.id);
    });

    await this.invalidateKeyAllLangs(found.key);
    return { deleted: true, soft: true };
  }

  // ---------------------------
  // Translations
  // ---------------------------
  async upsertTranslation(key: string, dto: UpsertTranslationDto) {
    const value = (dto.value ?? "").trim();
    if (!value) return null; // or throw new BadRequestException('Empty translation');

    const textKey = await this.keyRepo.findOne({ where: { key } });
    if (!textKey) throw new NotFoundException("Key not found");

    const language = await this.langRepo.findOne({ where: { code: dto.languageCode, isActive: true } });
    if (!language) throw new BadRequestException("Language not found or inactive");

    let tr = await this.trRepo.findOne({
      where: { textKey: { id: textKey.id }, language: { id: language.id } },
      relations: { textKey: true, language: true },
    });

    if (!tr) {
      // CREATE
      tr = this.trRepo.create({
        textKey,
        language,
        value: dto.value,
        isApproved: dto.isApproved ?? true,
      });
      const saved = await this.trRepo.save(tr);

      await this.writeVersion({
        action: "create",
        textKey,
        language,
        translationId: saved.id,
        oldValue: null,
        oldIsApproved: null,
        newValue: saved.value,
        newIsApproved: saved.isApproved,
        reason: (dto as any).reason ?? null, // если добавлял reason в DTO
      });

      await this.invalidateKeyAllLangs(textKey.key);
      return saved;
    } else {
      // UPDATE
      const oldValue = tr.value;
      const oldIsApproved = tr.isApproved;

      tr.value = dto.value;
      if (dto.isApproved !== undefined) tr.isApproved = dto.isApproved;

      const saved = await this.trRepo.save(tr);

      await this.writeVersion({
        action: "update",
        textKey,
        language,
        translationId: saved.id,
        oldValue,
        oldIsApproved,
        newValue: saved.value,
        newIsApproved: saved.isApproved,
        reason: (dto as any).reason ?? null,
      });

      await this.invalidateKeyAllLangs(textKey.key);
      return saved;
    }
  }

  async upsertTranslationByKeyId(
    keyId: string,
    dto: { languageCode: string; value: string; isApproved?: boolean; reason?: string }
  ) {
    // guard: trim & block empty
    const value = (dto.value ?? "").trim();
    if (!value) return null; // skip empties; or throw if you prefer

    const textKey = await this.keyRepo.findOne({ where: { id: keyId } });
    if (!textKey) throw new NotFoundException("KeyId not found");

    const language = await this.langRepo.findOne({ where: { code: dto.languageCode, isActive: true } });
    if (!language) throw new BadRequestException("Language not found or inactive");

    let tr = await this.trRepo.findOne({
      where: { textKey: { id: textKey.id }, language: { id: language.id } },
      relations: { textKey: true, language: true },
    });

    if (!tr) {
      tr = this.trRepo.create({
        textKey,
        language,
        value,
        isApproved: dto.isApproved ?? true,
      });
      const saved = await this.trRepo.save(tr);
      await this.writeVersion({
        action: "create",
        textKey,
        language,
        translationId: saved.id,
        oldValue: null,
        oldIsApproved: null,
        newValue: saved.value,
        newIsApproved: saved.isApproved,
        reason: dto.reason ?? null,
      });
      await this.invalidateKeyAllLangs(textKey.key);
      return saved;
    } else {
      const oldValue = tr.value;
      const oldIsApproved = tr.isApproved;
      tr.value = value;
      if (dto.isApproved !== undefined) tr.isApproved = dto.isApproved;
      const saved = await this.trRepo.save(tr);
      await this.writeVersion({
        action: "update",
        textKey,
        language,
        translationId: saved.id,
        oldValue,
        oldIsApproved,
        newValue: saved.value,
        newIsApproved: saved.isApproved,
        reason: dto.reason ?? null,
      });
      await this.invalidateKeyAllLangs(textKey.key);
      return saved;
    }
  }

  async listTranslations(key: string) {
    const textKey = await this.keyRepo.findOne({ where: { key } });
    if (!textKey) throw new NotFoundException("Key not found");

    return this.trRepo.find({
      where: { textKey: { id: textKey.id } },
      relations: { language: true },
      order: { language: { code: "ASC" } },
    });
  }

  // ---------------------------
  // Versions (history + revert)
  // ---------------------------
  async listVersions(key: string, langCode?: string, limit = 50, offset = 0) {
    try {
      const textKey = await this.keyRepo.findOne({ where: { key }, withDeleted: true });
      if (!textKey) throw new NotFoundException("Key not found (even deleted)");

      let langId: string | null = null;
      if (langCode) {
        const lang = await this.langRepo.findOne({ where: { code: langCode } });
        if (!lang) throw new NotFoundException("Language not found");
        langId = lang.id;
      }

      // Count
      const countSql = `
    SELECT COUNT(*)::int AS cnt
    FROM translation_versions v
    WHERE v.text_key_id = $1
      ${langId ? "AND v.language_id = $2" : ""}
  `;
      const countParams = langId ? [textKey.id, langId] : [textKey.id];
      const [{ cnt: total }] = await this.keyRepo.manager.query(countSql, countParams);

      // Rows
      const rowsSql = `
        SELECT
          v.id,
          v.action,
          v."oldValue"       AS old_value,
          v."newValue"       AS new_value,
          v."oldIsApproved"  AS old_is_approved,
          v."newIsApproved"  AS new_is_approved,
          v."actorUserId"    AS actor_user_id,
          v.reason,
          v.created_at,
          tk.key             AS text_key,
          lng.code           AS language
        FROM translation_versions v
        JOIN text_keys tk  ON tk.id  = v.text_key_id
        JOIN languages lng ON lng.id = v.language_id
        WHERE v.text_key_id = $1
          ${langId ? "AND v.language_id = $2" : ""}
        ORDER BY v.created_at DESC
        LIMIT $${langId ? 3 : 2} OFFSET $${langId ? 4 : 3}
      `;

      const rowsParams = langId
        ? [textKey.id, langId, Math.min(Math.max(limit, 1), 200), Math.max(offset, 0)]
        : [textKey.id, Math.min(Math.max(limit, 1), 200), Math.max(offset, 0)];

      const rows = await this.keyRepo.manager.query(rowsSql, rowsParams);

      // Actor emails
      const actorIds = Array.from(new Set(rows.map((r: any) => r.actor_user_id).filter(Boolean))) as string[];
      const emailById = new Map<string, string>();
      if (actorIds.length) {
        const users = await this.usersRepo.find({ where: { id: In(actorIds) }, select: { id: true, email: true } });
        users.forEach((u) => emailById.set(u.id, u.email));
      }

      const items = rows.map((r: any) => ({
        id: r.id,
        action: r.action,
        textKey: r.text_key,
        language: r.language,
        oldValue: r.old_value,
        newValue: r.new_value,
        oldIsApproved: r.old_is_approved,
        newIsApproved: r.new_is_approved,
        actorUserId: r.actor_user_id ?? null,
        actorEmail: r.actor_user_id ? (emailById.get(r.actor_user_id) ?? null) : null,
        reason: r.reason,
        createdAt: r.created_at,
      }));

      return { total, items };
    } catch (error) {
      console.log(error);
    }
  }

  async revertToVersion(key: string, versionId: string, reason?: string) {
    try {
      const textKey = await this.keyRepo.findOne({ where: { key } });
      if (!textKey) throw new NotFoundException("Key not found");

      const version = await this.verRepo.findOne({
        where: { id: versionId },
        relations: { textKey: true, language: true },
      });
      if (!version || version.textKey.id !== textKey.id) {
        throw new NotFoundException("Version not found");
      }

      const language = await this.langRepo.findOne({ where: { id: version.language.id } });
      if (!language) throw new NotFoundException("Language not found");

      // найти/создать перевод и вернуть к значениям из версии
      let tr = await this.trRepo.findOne({
        where: { textKey: { id: textKey.id }, language: { id: language.id } },
        relations: { textKey: true, language: true },
      });

      const actorReason = reason ?? this.ctx.reason ?? `revert:${versionId}`;

      if (!tr) {
        tr = this.trRepo.create({
          textKey,
          language,
          value: version.newValue ?? version.oldValue ?? "",
          isApproved: version.newIsApproved ?? version.oldIsApproved ?? true,
        });
        const saved = await this.trRepo.save(tr);

        await this.writeVersion({
          action: "create",
          textKey,
          language,
          translationId: saved.id,
          oldValue: null,
          oldIsApproved: null,
          newValue: saved.value,
          newIsApproved: saved.isApproved,
          reason: actorReason,
        });

        await this.invalidateKeyAllLangs(textKey.key);
        return saved;
      }

      const oldValue = tr.value;
      const oldIsApproved = tr.isApproved;

      tr.value = version.newValue ?? version.oldValue ?? "";
      tr.isApproved = version.newIsApproved ?? version.oldIsApproved ?? true;

      const saved = await this.trRepo.save(tr);

      await this.writeVersion({
        action: "update",
        textKey,
        language,
        translationId: saved.id,
        oldValue,
        oldIsApproved,
        newValue: saved.value,
        newIsApproved: saved.isApproved,
        reason: actorReason,
      });

      await this.invalidateKeyAllLangs(textKey.key);
      return saved;
    } catch (error) {
      console.log(error);
    }
  }

  async restoreKey(id: string) {
    // include soft-deleted to fetch it
    const key = await this.keyRepo.findOne({ where: { id }, withDeleted: true });
    if (!key || !key.deletedAt) throw new NotFoundException("Soft-deleted key not found");

    // restore key + all its translations
    await this.keyRepo.manager.transaction(async (em) => {
      // restore key
      await em.getRepository(TextKeyEntity).restore(key.id);
      // restore translations (soft-deleted ones)
      const trRepo = em.getRepository(TranslationEntity);
      const trashed = await trRepo.find({ where: { textKey: { id: key.id } }, withDeleted: true });
      const softIds = trashed.filter((t) => t.deletedAt).map((t) => t.id);
      if (softIds.length) await trRepo.restore(softIds);
    });

    // no cache to invalidate yet, but safe to evict
    await this.invalidateKeyAllLangs(key.key);
    return { restored: true };
  }

  // ---------------------------
  // Resolve (cached) — unchanged from your latest version
  // ---------------------------
  async resolveOne(key: string, preferredLangCode?: string): Promise<ResolveOneResult> {
    const defLang = await this.getDefaultLanguage();
    const preferredLang = preferredLangCode
      ? await this.langRepo.findOne({ where: { code: preferredLangCode, isActive: true } })
      : null;

    const langToTry = preferredLang?.code ?? defLang.code;
    const cacheKey = this.cacheKey(langToTry, key);
    const cached = await this.cache.getJSON<ResolveOneResult>(cacheKey);
    if (cached) return cached;

    const textKey = await this.keyRepo.findOne({ where: { key } });
    if (!textKey) {
      const miss: ResolveOneResult = { key, value: null, lang: langToTry, fallback: !!preferredLang };
      await this.cache.setJSON(cacheKey, miss);
      return miss;
    }

    if (preferredLang) {
      const tr = await this.trRepo.findOne({
        where: { textKey: { id: textKey.id }, language: { id: preferredLang.id }, isApproved: true },
        relations: { language: true },
      });
      if (tr) {
        const res: ResolveOneResult = { key, value: tr.value, lang: preferredLang.code, fallback: false };
        await this.cache.setJSON(cacheKey, res);
        return res;
      }
    }

    const defTr = await this.trRepo.findOne({
      where: { textKey: { id: textKey.id }, language: { id: defLang.id }, isApproved: true },
      relations: { language: true },
    });

    const res: ResolveOneResult = {
      key,
      value: defTr?.value ?? null,
      lang: defLang.code,
      fallback: true,
    };
    await this.cache.setJSON(cacheKey, res);
    return res;
  }

  async resolveBulk(keys: string[], preferredLangCode?: string): Promise<Record<string, ResolveOneResult>> {
    const uniqueKeys = [...new Set(keys)];
    const result: Record<string, ResolveOneResult> = {};
    if (uniqueKeys.length === 0) return result;

    const defLang = await this.getDefaultLanguage();
    const preferredLang = preferredLangCode
      ? await this.langRepo.findOne({ where: { code: preferredLangCode, isActive: true } })
      : null;
    const langForCache = preferredLang?.code ?? defLang.code;

    const cacheMisses: string[] = [];
    for (const k of uniqueKeys) {
      const c = await this.cache.getJSON<ResolveOneResult>(this.cacheKey(langForCache, k));
      if (c) result[k] = c;
      else cacheMisses.push(k);
    }
    if (cacheMisses.length === 0) return result;

    const keyRows = await this.keyRepo.find({ where: { key: In(cacheMisses) } });
    const idByKey = new Map(keyRows.map((r) => [r.key, r.id]));

    const stillMissingForPreferred: string[] = [];
    if (preferredLang) {
      const prefRows = await this.trRepo.find({
        where: keyRows.map((r) => ({ textKey: { id: r.id }, language: { id: preferredLang!.id }, isApproved: true })),
        relations: { textKey: true, language: true },
      });
      for (const tr of prefRows) {
        const k = tr.textKey.key;
        const val: ResolveOneResult = { key: k, value: tr.value, lang: preferredLang.code, fallback: false };
        result[k] = val;
        await this.cache.setJSON(this.cacheKey(langForCache, k), val);
      }
      for (const k of cacheMisses) if (!result[k] && idByKey.has(k)) stillMissingForPreferred.push(k);
    } else {
      stillMissingForPreferred.push(...cacheMisses.filter((k) => idByKey.has(k)));
    }

    if (stillMissingForPreferred.length > 0) {
      const defRows = await this.trRepo.find({
        where: stillMissingForPreferred.map((k) => ({
          textKey: { id: idByKey.get(k)! },
          language: { id: defLang.id },
          isApproved: true,
        })),
        relations: { textKey: true, language: true },
      });

      const foundDefault = new Set<string>();
      for (const tr of defRows) {
        const k = tr.textKey.key;
        const val: ResolveOneResult = { key: k, value: tr.value, lang: defLang.code, fallback: true };
        result[k] = val;
        foundDefault.add(k);
        await this.cache.setJSON(this.cacheKey(langForCache, k), val);
      }

      for (const k of stillMissingForPreferred) {
        if (!foundDefault.has(k)) {
          const val: ResolveOneResult = { key: k, value: null, lang: defLang.code, fallback: true };
          result[k] = val;
          await this.cache.setJSON(this.cacheKey(langForCache, k), val);
        }
      }
    }

    for (const k of cacheMisses) {
      if (!idByKey.has(k) && !result[k]) {
        const val: ResolveOneResult = { key: k, value: null, lang: langForCache, fallback: !!preferredLang };
        result[k] = val;
        await this.cache.setJSON(this.cacheKey(langForCache, k), val);
      }
    }

    return result;
  }

  /** -------- Export: CSV (streaming) -------- */
  async exportCsv(res: Response, langParam: string, onlyApproved: boolean) {
    const langCodes = await this.resolveLanguageFilter(langParam);

    // Preload languages and map id->code
    const langs = await this.langRepo.find({ where: { code: In(langCodes), isActive: true } });
    const activeCodes = new Set(langs.map((l) => l.code));

    // Load keys (soft-deleted excluded automatically)
    const keys = await this.keyRepo.find({ order: { key: "ASC" } });
    const keyIds = keys.map((k) => k.id);
    if (keyIds.length === 0) {
      const csv = csvFormat({ headers: true });
      csv.pipe(res);
      csv.end();
      return;
    }

    // Fetch translations for selected languages
    const trs = await this.trRepo.find({
      where: keyIds.map((id) => ({ textKey: { id } })),
      relations: { textKey: true, language: true },
      order: { textKey: { key: "ASC" }, language: { code: "ASC" } },
    });

    const csvStream = csvFormat({ headers: true });
    csvStream.pipe(res);

    for (const tr of trs) {
      if (!activeCodes.has(tr.language.code)) continue;
      if (onlyApproved && !tr.isApproved) continue;
      csvStream.write({
        key: tr.textKey.key,
        language: tr.language.code,
        value: tr.value,
        isApproved: tr.isApproved ? "true" : "false",
      });
    }

    csvStream.end();
  }

  /** -------- Export: JSON (grouped by key) -------- */
  async exportJson(langParam: string, onlyApproved: boolean) {
    const langCodes = await this.resolveLanguageFilter(langParam);
    const langs = await this.langRepo.find({ where: { code: In(langCodes), isActive: true } });
    const activeCodes = new Set(langs.map((l) => l.code));

    const keys = await this.keyRepo.find({ order: { key: "ASC" } });
    const keyIds = keys.map((k) => k.id);
    if (keyIds.length === 0) return [];

    const trs = await this.trRepo.find({
      where: keyIds.map((id) => ({ textKey: { id } })),
      relations: { textKey: true, language: true },
      order: { textKey: { key: "ASC" }, language: { code: "ASC" } },
    });

    const byKey = new Map<
      string,
      { key: string; translations: Array<{ language: string; value: string; isApproved: boolean }> }
    >();
    for (const tr of trs) {
      if (!activeCodes.has(tr.language.code)) continue;
      if (onlyApproved && !tr.isApproved) continue;
      const bucket = byKey.get(tr.textKey.key) ?? { key: tr.textKey.key, translations: [] };
      bucket.translations.push({
        language: tr.language.code,
        value: tr.value,
        isApproved: tr.isApproved,
      });
      byKey.set(tr.textKey.key, bucket);
    }

    return Array.from(byKey.values());
  }

  private normalizeCsvBoolean(v: string | undefined | null): boolean | null {
    if (v == null) return null;
    const t = String(v).trim().toLowerCase();
    if (t === "true" || t === "1" || t === "yes") return true;
    if (t === "false" || t === "0" || t === "no") return false;
    return null;
  }

  /** -------- Import: CSV -------- */
  async importCsv(buf: Buffer, opts: ImportOptions) {
    const rows: FlatRow[] = await new Promise((resolve, reject) => {
      const list: FlatRow[] = [];
      Readable.from(buf)
        .pipe(csvParse({ headers: true, trim: true }))
        .on("error", reject)
        .on("data", (r: any) => {
          list.push({
            key: String(r.key ?? "").trim(),
            language: String(r.language ?? "").trim(),
            value: String(r.value ?? ""),
            isApproved: this.normalizeCsvBoolean(r.isApproved),
          });
        })
        .on("end", () => resolve(list));
    });

    return this.applyImportRows(rows, opts);
  }

  /** -------- Import: JSON --------
   * Expected:
   * [
   *   { "key":"about.title", "translations":[
   *       {"language":"en","value":"About us","isApproved":true},
   *       {"language":"ru","value":"О компании","isApproved":true}
   *   ]}
   * ]
   */
  async importJson(buf: Buffer, opts: ImportOptions) {
    let data: any;
    try {
      data = JSON.parse(buf.toString("utf-8"));
    } catch (e) {
      throw new BadRequestException("Invalid JSON");
    }
    if (!Array.isArray(data)) {
      throw new BadRequestException("JSON must be an array of {key, translations[]}");
    }
    const rows: FlatRow[] = [];
    for (const item of data) {
      if (!item?.key || !Array.isArray(item.translations)) continue;
      for (const t of item.translations) {
        rows.push({
          key: String(item.key).trim(),
          language: String(t.language ?? "").trim(),
          value: String(t.value ?? ""),
          isApproved: typeof t.isApproved === "boolean" ? t.isApproved : null,
        });
      }
    }
    return this.applyImportRows(rows, opts);
  }

  /** -------- Core import executor (dry-run/apply) -------- */

  private progressEvery = Number(process.env.IMPORT_LOG_EVERY || 1000);

  private logImportProgress(enabled: boolean | undefined, requestId: string | null, count: number, total?: number) {
    if (!enabled) return;
    const suffix = total ? `/${total}` : "";
    console.log(`[import${requestId ? ` ${requestId}` : ""}] processed ${count}${suffix}`);
  }

  private async applyImportRows(rows: FlatRow[], opts: ImportOptions) {
    const requestId = this.ctx.requestId; // from RequestContext

    const report = {
      totalRows: rows.length,
      validRows: 0,
      skippedEmpty: 0,
      errors: [] as Array<{ row: number; key: string; language: string; message: string }>,
      createdKeys: 0,
      upserts: 0,
      applied: opts.mode === "apply",
    };

    // Load languages map
    const langs = await this.langRepo.find({ where: { isActive: true } });
    const langByCode = new Map(langs.map((l) => [l.code, l]));

    // Cache existing keys
    const uniqueKeys = Array.from(new Set(rows.map((r) => r.key).filter(Boolean)));
    const keysInDb = await this.keyRepo.find({ where: { key: In(uniqueKeys) }, withDeleted: true });
    const keyByName = new Map(keysInDb.map((k) => [k.key, k]));

    // Validate + plan
    const plan: FlatRow[] = [];
    rows.forEach((r, idx) => {
      const rowNum = idx + 1;
      if (!r.key) {
        report.errors.push({ row: rowNum, key: "", language: r.language, message: "Missing key" });
        return;
      }
      if (!r.language) {
        report.errors.push({ row: rowNum, key: r.key, language: "", message: "Missing language" });
        return;
      }
      const lang = langByCode.get(r.language);
      if (!lang) {
        report.errors.push({ row: rowNum, key: r.key, language: r.language, message: "Unknown or inactive language" });
        return;
      }
      if (opts.skipEmpty && (!r.value || r.value.length === 0)) {
        report.skippedEmpty++;
        return;
      }
      plan.push(r);
      report.validRows++;
    });

    if (opts.mode === "dry-run") {
      // Estimate created keys
      const newKeys = plan.filter((r) => !keyByName.has(r.key)).map((r) => r.key);
      report.createdKeys = new Set(newKeys).size;
      report.upserts = plan.length;
      return report;
    }

    // APPLY
    // 1) Create missing keys if allowed
    if (opts.allowCreateKeys) {
      const toCreate = Array.from(new Set(plan.map((r) => r.key).filter((k) => !keyByName.has(k))));
      for (const k of toCreate) {
        const created = await this.createKey({ key: k, description: null });
        keyByName.set(k, created);
        report.createdKeys++;
      }
    } else {
      // If key missing and not allowed, mark errors and remove from plan
      for (const r of plan.filter((r) => !keyByName.has(r.key))) {
        report.errors.push({
          row: -1,
          key: r.key,
          language: r.language,
          message: "Key does not exist (allowCreateKeys=false)",
        });
      }
    }

    // 2) Upsert translations (each will audit + bust cache)
    let processed = 0;
    for (const r of plan) {
      const hasKey = keyByName.has(r.key);
      if (!hasKey) continue;
      try {
        await this.upsertTranslation(r.key, {
          languageCode: r.language,
          value: r.value ?? "",
          isApproved: r.isApproved ?? undefined,
          reason: "import",
        });
        report.upserts++;
      } catch (e: any) {
        report.errors.push({
          row: -1,
          key: r.key,
          language: r.language,
          message: e?.message ?? "Upsert failed",
        });
      }

      processed++;
      if (processed % this.progressEvery === 0) {
        this.logImportProgress(opts.logProgress, requestId, processed, plan.length);
      }
    }

    this.logImportProgress(opts.logProgress, requestId, processed, plan.length);

    return report;
  }

  // ---------------------------
  // Helpers
  // ---------------------------
  private async getDefaultLanguage(): Promise<LanguageEntity> {
    const def = await this.langRepo.findOne({ where: { isDefault: true } });
    if (!def) throw new BadRequestException("Default language not configured");
    if (!def.isActive) throw new BadRequestException("Default language is inactive");
    return def;
  }

  private cacheKey(langCode: string, key: string) {
    return `tr:${langCode}:${key}`;
  }

  private async invalidateKeyAllLangs(key: string) {
    await this.cache.scanDel(`tr:*:${key}`);
  }

  private buildFingerprint(input: {
    action: "create" | "update" | "delete";
    textKeyId: string;
    languageId: string;
    translationId: string | null;
    oldValue: string | null;
    newValue: string | null;
    oldIsApproved: boolean | null;
    newIsApproved: boolean | null;
    actorUserId: string | null;
  }) {
    const payload = JSON.stringify({
      a: input.action,
      tk: input.textKeyId,
      lg: input.languageId,
      tr: input.translationId,
      ov: input.oldValue ?? null,
      nv: input.newValue ?? null,
      oa: input.oldIsApproved ?? null,
      na: input.newIsApproved ?? null,
      au: input.actorUserId ?? null,
    });
    return crypto.createHash("sha256").update(payload).digest("hex").slice(0, 64);
  }

  private async writeVersion(input: {
    action: "create" | "update" | "delete";
    textKey: TextKeyEntity;
    language: LanguageEntity;
    translationId: string | null;
    oldValue: string | null;
    oldIsApproved: boolean | null;
    newValue: string | null;
    newIsApproved: boolean | null;
    reason: string | null;
  }) {
    const actorUserId = this.ctx.userId ?? null;
    const fingerprint = this.buildFingerprint({
      action: input.action,
      textKeyId: input.textKey.id,
      languageId: input.language.id,
      translationId: input.translationId,
      oldValue: input.oldValue,
      newValue: input.newValue,
      oldIsApproved: input.oldIsApproved,
      newIsApproved: input.newIsApproved,
      actorUserId,
    });

    // Use insert + orIgnore to avoid throwing on duplicates
    await this.verRepo
      .createQueryBuilder()
      .insert()
      .values({
        textKey: input.textKey,
        language: input.language,
        translationId: input.translationId,
        action: input.action,
        oldValue: input.oldValue,
        newValue: input.newValue,
        oldIsApproved: input.oldIsApproved,
        newIsApproved: input.newIsApproved,
        actorUserId,
        reason: input.reason ?? null,
        fingerprint,
      })
      .orIgnore() // ON CONFLICT DO NOTHING (uses unique index on fingerprint)
      .execute();
  }

  private async resolveLanguageFilter(langParam: string) {
    if (langParam === "all") {
      const langs = await this.langRepo.find({ where: { isActive: true } });
      return langs.map((l) => l.code);
    }
    return langParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Returns approved translation for a keyId + languageCode (or null)
  async getTranslationByKeyId(keyId: string, languageCode: string): Promise<string | null> {
    const lang = await this.langRepo.findOne({ where: { code: languageCode, isActive: true } });
    if (!lang) return null;
    const tr = await this.trRepo.findOne({
      where: { textKey: { id: keyId }, language: { id: lang.id }, isApproved: true },
      relations: { textKey: true, language: true },
    });
    return tr?.value ?? null;
  }

  // Returns the first available approved translation for a keyId (any language)
  async getAnyTranslationByKeyId(keyId: string): Promise<string | null> {
    const tr = await this.trRepo.findOne({
      where: { textKey: { id: keyId }, isApproved: true },
      order: { createdAt: "ASC" },
      relations: { textKey: true },
    });
    return tr?.value ?? null;
  }
}
