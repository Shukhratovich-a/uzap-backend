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
import { CatalogClassEntity } from "./catalog-class.entity";
import { CatalogSubcategoryEntity } from "./catalog-subcategory.entity";

@Entity("catalog_categories")
@Index(["classId", "code"], { unique: true })
export class CatalogCategoryEntity {
  @PrimaryGeneratedColumn("uuid") id!: string;

  @Column({ type: "uuid" }) classId!: string;
  @ManyToOne(() => CatalogClassEntity, (cls) => cls.categories, { onDelete: "CASCADE" })
  @JoinColumn({ name: "classId" })
  class!: CatalogClassEntity;

  @Column({ type: "varchar", length: 64 }) code!: string;

  @Column({ type: "uuid" }) nameKeyId!: string;
  @Column({ type: "uuid", nullable: true }) descriptionKeyId!: string | null;

  @OneToMany(() => CatalogSubcategoryEntity, (s) => s.category) subcategories!: CatalogSubcategoryEntity[];

  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt?: Date | null;
}
