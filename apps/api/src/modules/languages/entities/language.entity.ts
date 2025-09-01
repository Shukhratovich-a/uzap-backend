import { Column, Entity, PrimaryGeneratedColumn, Unique } from "typeorm";

@Entity("languages")
@Unique(["code"])
export class LanguageEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 8 })
  code!: string; // en, ru, uz, uz-Cyrl, etc.

  @Column({ length: 64 })
  name!: string; // English, Русский, O‘zbekcha

  @Column({ default: false })
  isDefault!: boolean;

  @Column({ default: true })
  isActive!: boolean;
}
