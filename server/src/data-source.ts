import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "./entity/User";
import { Friend } from "./entity/Friend";
import { Message } from "./entity/Message";

export const AppDataSource = new DataSource({
    type: "sqlite",
    database: "database.sqlite",
    synchronize: true, // For development only
    logging: false,
    entities: [User, Friend, Message],
    migrations: [],
    subscribers: [],
});
