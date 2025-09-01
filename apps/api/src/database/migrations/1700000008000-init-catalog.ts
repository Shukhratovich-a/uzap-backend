import { MigrationInterface, QueryRunner } from "typeorm";

export class InitCatalog1700000008000 implements MigrationInterface {
  name = "InitCatalog1700000008000";

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    // catalog_classes
    await q.query(`
      CREATE TABLE IF NOT EXISTS catalog_classes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code varchar(64) NOT NULL UNIQUE,
        "nameKeyId" uuid NOT NULL,
        "descriptionKeyId" uuid,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz
      );
    `);

    // catalog_categories
    await q.query(`
      CREATE TABLE IF NOT EXISTS catalog_categories (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "classId" uuid NOT NULL REFERENCES catalog_classes(id) ON DELETE CASCADE,
        code varchar(64) NOT NULL,
        "nameKeyId" uuid NOT NULL,
        "descriptionKeyId" uuid,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz,
        UNIQUE ("classId", code)
      );
    `);

    // catalog_subcategories
    await q.query(`
      CREATE TABLE IF NOT EXISTS catalog_subcategories (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "categoryId" uuid NOT NULL REFERENCES catalog_categories(id) ON DELETE CASCADE,
        code varchar(64) NOT NULL,
        "nameKeyId" uuid NOT NULL,
        "descriptionKeyId" uuid,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz,
        UNIQUE ("categoryId", code)
      );
    `);

    // brands
    await q.query(`
      CREATE TABLE IF NOT EXISTS brands (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code varchar(64) NOT NULL UNIQUE,
        "nameKeyId" uuid NOT NULL,
        "descriptionKeyId" uuid,
        "logoUrl" varchar(512),
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz
      );
    `);

    // products
    await q.query(`
      CREATE TABLE IF NOT EXISTS products (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "subcategoryId" uuid NOT NULL REFERENCES catalog_subcategories(id) ON DELETE RESTRICT,
        "brandId" uuid REFERENCES brands(id) ON DELETE SET NULL,
        sku varchar(128) NOT NULL,
        "nameKeyId" uuid NOT NULL,
        "descriptionKeyId" uuid,
        "isActive" boolean DEFAULT true,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz,
        UNIQUE ("brandId", sku)
      );
    `);

    // attribute_keys
    await q.query(`
      CREATE TABLE IF NOT EXISTS attribute_keys (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code varchar(64) NOT NULL UNIQUE,
        "nameKeyId" uuid NOT NULL,
        "descriptionKeyId" uuid,
        "dataType" varchar(16) NOT NULL,
        "unitGroupId" uuid,
        "isFacet" boolean DEFAULT false,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz
      );
    `);

    // unit_groups
    await q.query(`
      CREATE TABLE IF NOT EXISTS unit_groups (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code varchar(64) NOT NULL UNIQUE,
        "nameKeyId" uuid NOT NULL,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz
      );
    `);

    // units
    await q.query(`
      CREATE TABLE IF NOT EXISTS units (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "groupId" uuid NOT NULL REFERENCES unit_groups(id) ON DELETE CASCADE,
        code varchar(32) NOT NULL,
        "nameKeyId" uuid NOT NULL,
        "symbolKeyId" uuid NOT NULL,
        "multiplierToBase" double precision,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz,
        UNIQUE ("groupId", code)
      );
    `);

    // attribute_value_dictionary
    await q.query(`
      CREATE TABLE IF NOT EXISTS attribute_value_dictionary (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "attributeKeyId" uuid NOT NULL REFERENCES attribute_keys(id) ON DELETE CASCADE,
        code varchar(64) NOT NULL,
        "valueKeyId" uuid NOT NULL,
        "sortOrder" int DEFAULT 0,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz,
        UNIQUE ("attributeKeyId", code)
      );
    `);

    // product_attributes
    await q.query(`
      CREATE TABLE IF NOT EXISTS product_attributes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "productId" uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        "attributeKeyId" uuid NOT NULL REFERENCES attribute_keys(id) ON DELETE RESTRICT,
        "unitId" uuid REFERENCES units(id) ON DELETE SET NULL,
        "valueTextKeyId" uuid,
        "valueNumber" double precision,
        "valueBoolean" boolean,
        "valueJson" jsonb,
        "dictEntryId" uuid REFERENCES attribute_value_dictionary(id) ON DELETE SET NULL,
        "isSearchable" boolean DEFAULT true,
        "sortOrder" int DEFAULT 0,
        "createdAt" timestamptz DEFAULT now(),
        "updatedAt" timestamptz DEFAULT now(),
        "deletedAt" timestamptz
      );
    `);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS product_attributes`);
    await q.query(`DROP TABLE IF EXISTS attribute_value_dictionary`);
    await q.query(`DROP TABLE IF EXISTS units`);
    await q.query(`DROP TABLE IF EXISTS unit_groups`);
    await q.query(`DROP TABLE IF EXISTS attribute_keys`);
    await q.query(`DROP TABLE IF EXISTS products`);
    await q.query(`DROP TABLE IF EXISTS brands`);
    await q.query(`DROP TABLE IF EXISTS catalog_subcategories`);
    await q.query(`DROP TABLE IF EXISTS catalog_categories`);
    await q.query(`DROP TABLE IF EXISTS catalog_classes`);
  }
}
