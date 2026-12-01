const { randomBytes } = require('node:crypto');

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'User',
    {
      user_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      school_id: { type: DataTypes.STRING(20), allowNull: false, unique: true },
      username: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true,
        defaultValue: () => 'heist-' + randomBytes(12).toString('hex'),
      },
      full_name: { type: DataTypes.STRING(80), allowNull: false },
      email: { type: DataTypes.STRING(120), allowNull: false, unique: true },
      role: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: 'player',
        // The original seeders write lowercase. The API and JWT use uppercase.
        get() {
          return this.getDataValue('role')?.toUpperCase();
        },
        set(value) {
          this.setDataValue('role', value?.toLowerCase());
        },
      },
      password_hash: { type: DataTypes.STRING(255), allowNull: true },
    },
    {
      tableName: 'users',
      timestamps: false,
      defaultScope: { attributes: { exclude: ['password_hash'] } },
      scopes: { withPassword: { attributes: { include: ['password_hash'] } } },
    }
  );
