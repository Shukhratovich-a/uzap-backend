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
import { ProductEntity } from "./product.entity";

@Entity("brands")
@Index(["code"], { unique: true })
export class BrandEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 64 })
  code!: string;

  @Column({ type: "uuid" })
  nameKeyId!: string;

  @Column({ type: "uuid", nullable: true })
  descriptionKeyId!: string | null;

  @Column({ type: "varchar", length: 512, nullable: true })
  logoUrl!: string | null;

  @OneToMany(() => ProductEntity, (p) => p.brand)
  products!: ProductEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date | null;
}
