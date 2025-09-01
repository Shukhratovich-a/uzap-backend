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
import { ProductEntity } from "./product.entity";
import { AttributeKeyEntity } from "./attribute-key.entity";
import { UnitEntity } from "./unit.entity";
import { AttributeValueDictionaryEntity } from "./attribute-value-dict.entity";

@Entity("product_attributes")
@Index(["productId", "attributeKeyId"], { unique: false })
export class ProductAttributeEntity {
  @PrimaryGeneratedColumn("uuid") id!: string;

  @Column({ type: "uuid" }) productId!: string;
  @ManyToOne(() => ProductEntity, (p) => p.attributes, { onDelete: "CASCADE" })
  @JoinColumn({ name: "productId" })
  product!: ProductEntity;

  @Column({ type: "uuid" }) attributeKeyId!: string;
  @ManyToOne(() => AttributeKeyEntity, (k) => k.productAttributes, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "attributeKeyId" })
  attributeKey!: AttributeKeyEntity;

  @Column({ type: "uuid", nullable: true }) unitId!: string | null;
  @ManyToOne(() => UnitEntity, { onDelete: "SET NULL" })
  @JoinColumn({ name: "unitId" })
  unit!: UnitEntity | null;

  // value variants (one of them depending on dataType)
  @Column({ type: "uuid", nullable: true }) valueTextKeyId!: string | null;
  @Column({ type: "double precision", nullable: true }) valueNumber!: number | null;
  @Column({ type: "boolean", nullable: true }) valueBoolean!: boolean | null;
  @Column({ type: "jsonb", nullable: true }) valueJson!: unknown | null;
  @Column({ type: "uuid", nullable: true }) dictEntryId!: string | null;
  @ManyToOne(() => AttributeValueDictionaryEntity, { onDelete: "SET NULL" })
  @JoinColumn({ name: "dictEntryId" })
  dictEntry!: AttributeValueDictionaryEntity | null;

  @Column({ type: "boolean", default: true }) isSearchable!: boolean;
  @Column({ type: "int", default: 0 }) sortOrder!: number;

  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt?: Date | null;
}
