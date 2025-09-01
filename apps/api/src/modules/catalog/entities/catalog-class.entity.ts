import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { CatalogCategoryEntity } from "./catalog-category.entity";

@Entity("catalog_classes")
@Index(["code"], { unique: true })
export class CatalogClassEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 64 })
  code!: string;

  // i18n keys
  @Column({ type: "uuid" })
  nameKeyId!: string;

  @Column({ type: "uuid", nullable: true })
  descriptionKeyId!: string | null;

  @OneToMany(() => CatalogCategoryEntity, (c) => c.class)
  categories!: CatalogCategoryEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date | null;
}
