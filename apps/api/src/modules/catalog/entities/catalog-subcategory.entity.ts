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
import { CatalogCategoryEntity } from "./catalog-category.entity";
import { ProductEntity } from "./product.entity";

@Entity("catalog_subcategories")
@Index(["categoryId", "code"], { unique: true })
export class CatalogSubcategoryEntity {
  @PrimaryGeneratedColumn("uuid") id!: string;

  @Column({ type: "uuid" })
  categoryId!: string;

  @ManyToOne(() => CatalogCategoryEntity, (cat) => cat.subcategories, { onDelete: "CASCADE" })
  @JoinColumn({ name: "categoryId" })
  category!: CatalogCategoryEntity;

  @Column({ type: "varchar", length: 64 })
  code!: string;

  @Column({ type: "uuid" })
  nameKeyId!: string;

  @Column({ type: "uuid", nullable: true })
  descriptionKeyId!: string | null;

  @OneToMany(() => ProductEntity, (p) => p.subcategory)
  products!: ProductEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date | null;
}
