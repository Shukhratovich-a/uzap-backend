import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { TextKeyEntity } from "./text-key.entity";
import { LanguageEntity } from "../../languages/entities/language.entity";

@Entity("translations")
@Unique("UQ_translation_textkey_language", ["textKey", "language"])
export class TranslationEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => TextKeyEntity, (k) => k.translations, { onDelete: "CASCADE" })
  @JoinColumn({ name: "text_key_id" })
  textKey!: TextKeyEntity;

  @ManyToOne(() => LanguageEntity, { onDelete: "CASCADE", eager: true })
  @JoinColumn({ name: "language_id" })
  @Index()
  language!: LanguageEntity;

  @Column({ type: "text" })
  value!: string;

  @Column({ type: "boolean", default: true })
  isApproved!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date | null;
}
