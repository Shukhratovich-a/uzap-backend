import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { AttributeKeyEntity } from "./attribute-key.entity";

@Entity("attribute_value_dictionary")
@Index(["attributeKeyId", "code"], { unique: true })
export class AttributeValueDictionaryEntity {
  @PrimaryGeneratedColumn("uuid") id!: string;

  @Column({ type: "uuid" }) attributeKeyId!: string;
  @ManyToOne(() => AttributeKeyEntity, (k) => k.dictionary, { onDelete: "CASCADE" })
  @JoinColumn({ name: "attributeKeyId" })
  attributeKey!: AttributeKeyEntity;

  @Column({ type: "varchar", length: 64 }) code!: string;

  @Column({ type: "uuid" }) valueKeyId!: string;

  @Column({ type: "int", default: 0 }) sortOrder!: number;

  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt?: Date | null;
}
