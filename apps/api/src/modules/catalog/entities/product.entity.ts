import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { CatalogSubcategoryEntity } from "./catalog-subcategory.entity";
import { BrandEntity } from "./brand.entity";
import { ProductAttributeEntity } from "./product-attribute.entity";

@Entity("products")
@Index(["brandId", "sku"], { unique: true })
export class ProductEntity {
  @PrimaryGeneratedColumn("uuid") id!: string;

  @Column({ type: "uuid" }) subcategoryId!: string;
  @ManyToOne(() => CatalogSubcategoryEntity, (s) => s.products, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "subcategoryId" })
  subcategory!: CatalogSubcategoryEntity;

  @Column({ type: "uuid", nullable: true }) brandId!: string | null;
  @ManyToOne(() => BrandEntity, (b) => b.products, { onDelete: "SET NULL" })
  @JoinColumn({ name: "brandId" })
  brand!: BrandEntity | null;

  @Column({ type: "varchar", length: 128 }) sku!: string;

  @Column({ type: "uuid" }) nameKeyId!: string;
  @Column({ type: "uuid", nullable: true }) descriptionKeyId!: string | null;

  @Column({ type: "boolean", default: true }) isActive!: boolean;

  @OneToMany(() => ProductAttributeEntity, (a) => a.product) attributes!: ProductAttributeEntity[];

  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt?: Date | null;
}
