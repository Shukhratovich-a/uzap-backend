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
import { ProductAttributeEntity } from "./product-attribute.entity";
import { AttributeValueDictionaryEntity } from "./attribute-value-dict.entity";

export type AttributeDataType = "string" | "number" | "boolean" | "enum" | "json";

@Entity("attribute_keys")
@Index(["code"], { unique: true })
export class AttributeKeyEntity {
  @PrimaryGeneratedColumn("uuid") id!: string;

  @Column({ type: "varchar", length: 64 }) code!: string;

  @Column({ type: "uuid" }) nameKeyId!: string;
  @Column({ type: "uuid", nullable: true }) descriptionKeyId!: string | null;

  @Column({ type: "varchar", length: 16 }) dataType!: AttributeDataType;

  @Column({ type: "uuid", nullable: true }) unitGroupId!: string | null;

  @Column({ type: "boolean", default: false }) isFacet!: boolean;

  @OneToMany(() => ProductAttributeEntity, (a) => a.attributeKey) productAttributes!: ProductAttributeEntity[];
  @OneToMany(() => AttributeValueDictionaryEntity, (v) => v.attributeKey) dictionary!: AttributeValueDictionaryEntity[];

  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt?: Date | null;
}
