module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'GameSession',
    {
      session_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      join_code: { type: DataTypes.CHAR(6), allowNull: false, unique: true },
      set_id: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'waiting' },
      current_position: { type: DataTypes.INTEGER },
      question_started_at: { type: DataTypes.DATE },
      started_at: { type: DataTypes.DATE },
      ended_at: { type: DataTypes.DATE },
    },
    { tableName: 'sessions', timestamps: false }
  );