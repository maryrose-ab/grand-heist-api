'use strict';

const bcrypt = require('bcryptjs');
const demoPassword = 'Grand-Heist-Demo-2026';
const demoIds = [
  '2099-0001', '2099-0002', '2099-0003', '2099-0004',
  '2099-0005', '2099-0006', '2099-0007',
];
const admin = {
  school_id: '2099-0008',
  username: 'grandheist.admin.demo',
  full_name: 'Grand Heist Demo Admin',
  email: 'grandheist.admin@demo.test',
  role: 'admin',
};
const bcryptHash = /^\$2[aby]\$(?:0[4-9]|[12][0-9]|3[01])\$[./A-Za-z0-9]{53}$/;

async function fixtureUsers(queryInterface, Sequelize, transaction) {
  return queryInterface.sequelize.query(
    'SELECT school_id, password_hash FROM users WHERE school_id IN (:demoIds)',
    { replacements: { demoIds }, type: Sequelize.QueryTypes.SELECT, transaction }
  );
}

module.exports = {
  async up(queryInterface, Sequelize) {
    if (process.env.NODE_ENV === 'production') return;

    await queryInterface.sequelize.transaction(async (transaction) => {
      const hash = await bcrypt.hash(demoPassword, 10);
      const rows = await fixtureUsers(queryInterface, Sequelize, transaction);
      for (const row of rows) {
        if (bcryptHash.test(row.password_hash || '')) continue;
        await queryInterface.bulkUpdate(
          'users',
          { password_hash: hash },
          { school_id: row.school_id, password_hash: row.password_hash },
          { transaction }
        );
      }
      await queryInterface.sequelize.query(
        `INSERT INTO users (school_id, username, full_name, email, role, password_hash)
         VALUES (:school_id, :username, :full_name, :email, :role, :hash)
         ON CONFLICT (school_id) DO NOTHING`,
        { replacements: { ...admin, hash }, transaction }
      );
    });
  },

  async down(queryInterface, Sequelize) {
    if (process.env.NODE_ENV === 'production') return;

    await queryInterface.sequelize.transaction(async (transaction) => {
      const rows = await fixtureUsers(queryInterface, Sequelize, transaction);
      for (const row of rows) {
        if (!bcryptHash.test(row.password_hash || '') || !(await bcrypt.compare(demoPassword, row.password_hash))) {
          continue;
        }
        await queryInterface.bulkUpdate(
          'users',
          { password_hash: null },
          { school_id: row.school_id, password_hash: row.password_hash },
          { transaction }
        );
      }
      await queryInterface.bulkDelete(
        'users',
        { school_id: admin.school_id, username: admin.username, email: admin.email },
        { transaction }
      );
    });
  },
};
