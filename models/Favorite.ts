import {
    DataTypes, Model,
    type CreationOptional, type InferAttributes, type InferCreationAttributes, type NonAttribute, type ForeignKey
} from 'sequelize';
import sequelize from '../config/database.js';
import User from './User.js'
import Product from './Product.js'

class Favorite extends Model<InferAttributes<Favorite>, InferCreationAttributes<Favorite>> {
    declare id: CreationOptional<number>
    declare user_id: ForeignKey<User['id']>;
    declare product_id: ForeignKey<Product['id']>;
    declare created_at: CreationOptional<Date>
    declare Product?: Product;
}

Favorite.init({
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    product_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false
    }
}, {
    sequelize,
    modelName: 'favorite',
    tableName: 'favorites',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [{ unique: true, fields: ["user_id", "product_id"] }]
})

export default Favorite;