import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { TextKeyEntity } from "./text-key.entity";
import { LanguageEntity } from "../../languages/entities/language.entity";
import { UserEntity } from "../../users/entities/user.entity";

export type TranslationAction = "create" | "update" | "delete";

@Entity("translation_versions")
@Index(["textKey", "language", "createdAt"])
export class TranslationVersionEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => TextKeyEntity, { onDelete: "CASCADE", eager: false })
  @JoinColumn({ name: "text_key_id" })
  textKey!: TextKeyEntity;

  @ManyToOne(() => LanguageEntity, { onDelete: "CASCADE", eager: false })
  @JoinColumn({ name: "language_id" })
  language!: LanguageEntity;

  @Column({ type: "uuid", nullable: true })
  translationId!: string | null;

  @Column({ type: "varchar", length: 10 })
  action!: TranslationAction;

  @Column({ type: "text", nullable: true })
  oldValue!: string | null;

  @Column({ type: "text", nullable: true })
  newValue!: string | null;

  @Column({ type: "boolean", nullable: true })
  oldIsApproved!: boolean | null;

  @Column({ type: "boolean", nullable: true })
  newIsApproved!: boolean | null;

  @Column({ type: "uuid", nullable: true })
  actorUserId!: string | null;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: "SET NULL", eager: false })
  @JoinColumn({ name: "actorUserId" })
  actorUser?: UserEntity | null;

  @Column({ type: "varchar", length: 64, unique: true })
  fingerprint!: string;

  @Column({ type: "varchar", length: 256, nullable: true })
  reason!: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;
}
