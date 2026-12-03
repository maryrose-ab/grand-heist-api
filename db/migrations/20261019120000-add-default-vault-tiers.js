'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      INSERT INTO vault_tiers
        (tier_name, coin_multiplier, stealth_penalty, loot_rate, unlock_threshold)
      VALUES
        ('EASY',   1.00, 10, 1.00, 0),
        ('NORMAL', 1.50, 20, 1.50, 3),
        ('HARD',   2.00, 35, 2.00, 3)
      ON CONFLICT (tier_name) DO NOTHING;
    `);
  },

  async down() {
    // Keep existing tiers. Players and other records may reference them.
    // A full schema rollback drops the table in its original migration.
  },
};