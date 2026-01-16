import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn } from "typeorm";
import { User } from "./User";

export enum FriendStatus {
    PENDING = "pending",
    ACCEPTED = "accepted",
    BLOCKED = "blocked"
}

/**
 * 好友关系实体类
 */
@Entity()
export class Friend {
    @PrimaryGeneratedColumn()
    id!: number;

    @ManyToOne(() => User)
    requester!: User;

    @ManyToOne(() => User)
    recipient!: User;

    @Column({
        type: "simple-enum",
        enum: FriendStatus,
        default: FriendStatus.PENDING
    })
    status!: FriendStatus;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
