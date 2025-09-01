import "dotenv/config";
import { AppDataSource } from "./ormconfig";
import { LanguageEntity } from "../modules/languages/entities/language.entity";
import { TextKeyEntity } from "../modules/texts/entities/text-key.entity";
import { TranslationEntity } from "../modules/texts/entities/translation.entity";
import * as bcrypt from "bcrypt";
import { UserEntity } from "../modules/users/entities/user.entity";
import { Role } from "../common/auth/roles.enum";

async function ensureLanguages() {
  const langRepo = AppDataSource.getRepository(LanguageEntity);

  let en = await langRepo.findOne({ where: { code: "en" } });
  if (!en) {
    en = langRepo.create({ code: "en", name: "English", isDefault: true, isActive: true });
    await langRepo.save(en);
  } else if (!en.isDefault) {
    const hasDefault = await langRepo.exists({ where: { isDefault: true } });
    if (!hasDefault) {
      await langRepo.update({ isDefault: true }, { isDefault: false });
      await langRepo.update({ id: en.id }, { isDefault: true, isActive: true });
    }
  }

  const ru = await langRepo.findOne({ where: { code: "ru" } });
  if (!ru) await langRepo.save(langRepo.create({ code: "ru", name: "Русский", isActive: true }));

  const uz = await langRepo.findOne({ where: { code: "uz" } });
  if (!uz) await langRepo.save(langRepo.create({ code: "uz", name: "O'zbekcha", isActive: true }));
}

async function ensureTextKeyWithTranslations(key: string, description: string | null, values: Record<string, string>) {
  const keyRepo = AppDataSource.getRepository(TextKeyEntity);
  const trRepo = AppDataSource.getRepository(TranslationEntity);
  const langRepo = AppDataSource.getRepository(LanguageEntity);

  let k = await keyRepo.findOne({ where: { key } });
  if (!k) {
    k = keyRepo.create({ key, description: description ?? null });
    await keyRepo.save(k);
  }

  for (const [code, value] of Object.entries(values)) {
    const lang = await langRepo.findOne({ where: { code } });
    if (!lang) continue;
    const exists = await trRepo.findOne({
      where: { textKey: { id: k.id }, language: { id: lang.id } },
      relations: { textKey: true, language: true },
    });
    if (!exists) {
      await trRepo.save(trRepo.create({ textKey: k, language: lang, value, isApproved: true }));
    }
  }
}

async function ensureAdmin() {
  const repo = AppDataSource.getRepository(UserEntity);
  const email = "admin@uzap.local";
  let u = await repo.findOne({ where: { email } });
  if (!u) {
    const hash = await bcrypt.hash("ChangeMe123!", 10);
    u = repo.create({ email, passwordHash: hash, roles: [Role.admin], isActive: true });
    await repo.save(u);
    console.log(`Seeded admin: ${email} / ChangeMe123!`);
  }
}

async function main() {
  await AppDataSource.initialize();
  await ensureLanguages();

  await ensureTextKeyWithTranslations("about.title", "About section title", {
    en: "About us",
    ru: "О компании",
    uz: "Biz haqimizda",
  });

  await ensureTextKeyWithTranslations("about.subtitle", "About section subtitle", {
    en: "Our mission and values",
    ru: "Наша миссия и ценности",
    uz: "Bizning maqsad va qadriyatlarimiz",
  });

  await ensureAdmin();

  await AppDataSource.destroy();
  console.log("Seed complete");
}

main().catch(async (e) => {
  console.error(e);
  try {
    await AppDataSource.destroy();
  } catch {}
  process.exit(1);
});
