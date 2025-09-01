import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { TranslationEntity } from "./translation.entity";

@Entity("text_keys")
@Unique(["key"])
export class TextKeyEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 128 })
  key!: string; // e.g. 'about.title'

  @Column({ type: "varchar", length: 512, nullable: true })
  description?: string | null;

  @OneToMany(() => TranslationEntity, (t) => t.textKey, { cascade: ["remove"] })
  translations!: TranslationEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date | null;
}
