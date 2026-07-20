import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  PrimaryColumn,
} from 'typeorm';
import { Role } from '../../roles/entities/role.entity';

@Entity('users')
// @Index('idx_users_name', ['displayName'])
// @Index('idx_users_boss', ['bossId'])
export class User {
  @PrimaryColumn({type:'int'})
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  displayName!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  password!: string;

  // @Column({ name: 'available_vacation_days', type: 'int', default: 14 })
  // availableVacationDays!: number;

  // @ManyToOne(() => Role, (role) => role.users, { eager: true })
  // @JoinColumn({ name: 'role_id' })
  // role!: Role;
  @Column({ type: 'simple-json' })
  role!: string[];

  //  @Column({ name: 'role_id', type: 'uuid' })
  //  roleId!: string;

  @ManyToOne(() => User, (user) => user.subordinates, { nullable: true, onDelete:'SET NULL' })
  @JoinColumn({ name: 'boss_id' })
  boss?: User;

  @Column({ name: 'boss_id', type: 'int', nullable: true })
   bossId?: number | null;

  @OneToMany(() => User, (user) => user.boss)
  subordinates?: User[];

  

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}