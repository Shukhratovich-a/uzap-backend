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
import { UnitGroupEntity } from "./unit-group.entity";

@Entity("units")
@Index(["groupId", "code"], { unique: true })
export class UnitEntity {
  @PrimaryGeneratedColumn("uuid") id!: string;

  @Column({ type: "uuid" }) groupId!: string;
  @ManyToOne(() => UnitGroupEntity, (g) => g.units, { onDelete: "CASCADE" })
  @JoinColumn({ name: "groupId" })
  group!: UnitGroupEntity;

  @Column({ type: "varchar", length: 32 }) code!: string;

  @Column({ type: "uuid" }) nameKeyId!: string; // e.g., "kilogram"
  @Column({ type: "uuid" }) symbolKeyId!: string; // e.g., "kg"

  // optional later: conversion to base unit
  @Column({ type: "double precision", nullable: true }) multiplierToBase!: number | null;

  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt?: Date | null;
}
