import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

import { Role } from "../../../common/auth/roles.enum";

@Entity("users")
export class UserEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 128, unique: true })
  email!: string;

  @Column({ type: "varchar", length: 72 }) // bcrypt hash
  passwordHash!: string;

  @Column({ type: "text", array: true, default: "{}" })
  roles!: Role[];

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
