'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn('sessions', 'current_position', {
        type: Sequelize.INTEGER,
        allowNull: true,
      }, { transaction });
      await queryInterface.addColumn('sessions', 'question_started_at', {
        type: Sequelize.DATE,
        allowNull: true,
      }, { transaction });

      // A lobby already playing during the upgrade has no shared question clock yet.
      await queryInterface.sequelize.query(`
        UPDATE sessions AS session
        SET current_position = 1, question_started_at = CURRENT_TIMESTAMP
        WHERE status = 'playing'
          AND EXISTS (
            SELECT 1 FROM questions
            WHERE set_id = session.set_id AND position = 1
          )
      `, { transaction });

      await queryInterface.sequelize.query(`
        ALTER TABLE sessions ADD CONSTRAINT ck_sessions_current_question_state CHECK (
          (current_position IS NULL AND question_started_at IS NULL)
          OR (
            current_position IS NOT NULL AND current_position >= 1
            AND question_started_at IS NOT NULL
          )
        )
      `, { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeConstraint('sessions', 'ck_sessions_current_question_state', { transaction });
      await queryInterface.removeColumn('sessions', 'question_started_at', { transaction });
      await queryInterface.removeColumn('sessions', 'current_position', { transaction });
    });
  },
};
