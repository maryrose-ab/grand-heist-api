'use strict';

const oldRoleCheck = 'ck_users_role_host_or_player';
const newRoleCheck = 'ck_users_account_role';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeConstraint('users', oldRoleCheck, { transaction });
      await queryInterface.addConstraint('users', {
        type: 'check',
        name: newRoleCheck,
        fields: ['role'],
        where: { role: { [Sequelize.Op.in]: ['player', 'host', 'admin'] } },
        transaction,
      });
      await queryInterface.sequelize.query(
        'ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL',
        { transaction }
      );
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkUpdate('users', { role: 'host' }, { role: 'admin' }, { transaction });
      await queryInterface.bulkUpdate('users', { password_hash: 'login-disabled' }, { password_hash: null }, { transaction });
      await queryInterface.removeConstraint('users', newRoleCheck, { transaction });
      await queryInterface.addConstraint('users', {
        type: 'check',
        name: oldRoleCheck,
        fields: ['role'],
        where: { role: { [Sequelize.Op.in]: ['player', 'host'] } },
        transaction,
      });
      await queryInterface.sequelize.query(
        'ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL',
        { transaction }
      );
    });
  },
};
