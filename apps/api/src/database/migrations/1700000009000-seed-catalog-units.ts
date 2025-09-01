import { MigrationInterface, QueryRunner } from "typeorm";

export class SeedCatalogUnits1700000009000 implements MigrationInterface {
  name = "SeedCatalogUnits1700000009000";

  public async up(q: QueryRunner): Promise<void> {
    // Helper: create a text key quickly
    const createKey = async (key: string, en: string, ru?: string, uz?: string) => {
      const [{ id: keyId }] = await q.query(
        `INSERT INTO text_keys (id, key, description)
         VALUES (gen_random_uuid(), $1, $2)
         ON CONFLICT (key) DO UPDATE SET key = EXCLUDED.key
         RETURNING id`,
        [key, null]
      );

      const upsertTr = async (lang: string, value: string) => {
        await q.query(
          `INSERT INTO translations (id, text_key_id, language_id, value, "isApproved", "createdAt", "updatedAt")
           SELECT gen_random_uuid(), $1, l.id, $3, true, now(), now()
           FROM languages l WHERE l.code = $2
           ON CONFLICT DO NOTHING`,
          [keyId, lang, value]
        );
      };

      if (en) await upsertTr("en", en);
      if (ru) await upsertTr("ru", ru);
      if (uz) await upsertTr("uz", uz);
      return keyId;
    };

    // Unit groups
    const lengthNameKey = await createKey("unitGroup.length.name", "Length", "Длина", "Uzunlik");
    const weightNameKey = await createKey("unitGroup.weight.name", "Weight", "Вес", "Og'irlik");
    const voltageNameKey = await createKey("unitGroup.voltage.name", "Voltage", "Напряжение", "Kuchlanish");

    await q.query(
      `INSERT INTO unit_groups (id, code, "nameKeyId") VALUES
       (gen_random_uuid(), 'length',  $1),
       (gen_random_uuid(), 'weight',  $2),
       (gen_random_uuid(), 'voltage', $3)
       ON CONFLICT (code) DO NOTHING`,
      [lengthNameKey, weightNameKey, voltageNameKey]
    );

    // Resolve group ids
    const [length] = await q.query(`SELECT id FROM unit_groups WHERE code='length'`);
    const [weight] = await q.query(`SELECT id FROM unit_groups WHERE code='weight'`);
    const [voltage] = await q.query(`SELECT id FROM unit_groups WHERE code='voltage'`);

    // Units: cm, m | g, kg | V
    const cmName = await createKey("unit.cm.name", "centimeter", "сантиметр", "santimetr");
    const cmSym = await createKey("unit.cm.sym", "cm", "см", "sm");
    const mName = await createKey("unit.m.name", "meter", "метр", "metr");
    const mSym = await createKey("unit.m.sym", "m", "м", "m");

    const gName = await createKey("unit.g.name", "gram", "грамм", "gramm");
    const gSym = await createKey("unit.g.sym", "g", "г", "g");
    const kgName = await createKey("unit.kg.name", "kilogram", "килограмм", "kilogramm");
    const kgSym = await createKey("unit.kg.sym", "kg", "кг", "kg");

    const vName = await createKey("unit.v.name", "volt", "вольт", "volt");
    const vSym = await createKey("unit.v.sym", "V", "В", "V");

    await q.query(
      `INSERT INTO units (id, "groupId", code, "nameKeyId", "symbolKeyId", "multiplierToBase")
       VALUES
       (gen_random_uuid(), $1, 'cm', $2, $3, 0.01),
       (gen_random_uuid(), $1, 'm',  $4, $5, 1.0),
       (gen_random_uuid(), $6, 'g',  $7, $8, 0.001),
       (gen_random_uuid(), $6, 'kg', $9, $10, 1.0),
       (gen_random_uuid(), $11, 'V', $12, $13, 1.0)
       ON CONFLICT DO NOTHING`,
      [length.id, cmName, cmSym, mName, mSym, weight.id, gName, gSym, kgName, kgSym, voltage.id, vName, vSym]
    );
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DELETE FROM units WHERE code IN ('cm','m','g','kg','V')`);
    await q.query(`DELETE FROM unit_groups WHERE code IN ('length','weight','voltage')`);
    await q.query(`DELETE FROM text_keys WHERE key LIKE 'unit.%' OR key LIKE 'unitGroup.%'`);
  }
}
