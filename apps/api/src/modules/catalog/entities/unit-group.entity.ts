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
import { UnitEntity } from "./unit.entity";

@Entity("unit_groups")
@Index(["code"], { unique: true })
export class UnitGroupEntity {
  @PrimaryGeneratedColumn("uuid") id!: string;

  @Column({ type: "varchar", length: 64 }) code!: string;

  @Column({ type: "uuid" }) nameKeyId!: string;

  @OneToMany(() => UnitEntity, (u) => u.group) units!: UnitEntity[];

  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt?: Date | null;
}
