
import {
    DataTypes,
    Model,
    type CreationOptional,
    type InferAttributes,
    type InferCreationAttributes,
    type ForeignKey
} from "sequelize";

import sequelize from "../config/database.js";
import User from "./User.js";

class IdempotencyKey extends Model<
    InferAttributes<IdempotencyKey>,
    InferCreationAttributes<IdempotencyKey>
> {
    declare id: CreationOptional<number>;
    declare key: string;
    declare user_id: ForeignKey<User["id"]>;

    declare status: CreationOptional<"processing" | "done">;
    declare request_hash: string;

    declare response_status: CreationOptional<number | null>;
    declare response_body: CreationOptional<Record<string, unknown> | null>;

    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;
}

IdempotencyKey.init({
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    key: {
        type: DataTypes.STRING,
        allowNull: false
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    request_hash: {
        type: DataTypes.STRING,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM("processing", "done"),
        allowNull: false,
        defaultValue: "processing"
    },
    response_status: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    response_body: {
        type: DataTypes.JSONB,
        allowNull: true
    },
    createdAt: {
        type: DataTypes.DATE,
        allowNull: false
    },
    updatedAt: {
        type: DataTypes.DATE,
        allowNull: false
    }},{
        sequelize,
        tableName: "idempotency_keys",
        timestamps: true,
        indexes: [{unique: true,fields: ["user_id", "key"]}]
    }
);

export default IdempotencyKey;
