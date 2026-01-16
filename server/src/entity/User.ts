import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";

/**
 * 用户实体类
 * 存储用户基本信息
 */
@Entity()
export class User {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ unique: true })
    username!: string;

    @Column({ unique: true, nullable: true })
    email!: string;

    @Column({ select: false }) // 默认不查询密码
    password!: string;

    @Column({ nullable: true })
    avatar!: string;

    @Column({ default: "offline" })
    status!: string; // online, offline, busy

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
