'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn('question_sets', 'cover_url', {
        type: Sequelize.STRING(255),
        allowNull: true,
      }, { transaction });

      await queryInterface.addColumn('questions', 'position', {
        type: Sequelize.INTEGER,
        allowNull: true,
      }, { transaction });

      await queryInterface.sequelize.query(`
        UPDATE questions AS question
        SET position = numbered.position
        FROM (
          SELECT question_id, ROW_NUMBER() OVER (PARTITION BY set_id ORDER BY question_id) AS position
          FROM questions
        ) AS numbered
        WHERE question.question_id = numbered.question_id
      `, { transaction });

      await queryInterface.changeColumn('questions', 'position', {
        type: Sequelize.INTEGER,
        allowNull: false,
      }, { transaction });
      await queryInterface.addConstraint('questions', {
        fields: ['set_id', 'position'],
        type: 'unique',
        name: 'uq_questions_set_position',
        transaction,
      });
      await queryInterface.addConstraint('questions', {
        fields: ['position'],
        type: 'check',
        name: 'ck_questions_position_positive',
        where: { position: { [Sequelize.Op.gt]: 0 } },
        transaction,
      });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeColumn('questions', 'position', { transaction });
      await queryInterface.removeColumn('question_sets', 'cover_url', { transaction });
    });
  },
};
