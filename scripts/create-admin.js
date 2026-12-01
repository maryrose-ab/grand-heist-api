// Creates the first admin during production startup.
const { User, sequelize } = require('../src/models');
const env = require('../src/config/env');
const password = require('../src/security/password');

async function main() {
  const schoolId = process.env.ADMIN_SCHOOL_ID?.trim();
  const plain = process.env.ADMIN_PASSWORD;
  if (!schoolId || !plain) {
    if (env.nodeEnv === 'production') {
      throw new Error('Set both ADMIN_SCHOOL_ID and ADMIN_PASSWORD before starting production.');
    }
    console.log('create-admin: skipped because admin settings are missing.');
    return;
  }
  if (!/^\d{4}-\d{4}$/.test(schoolId)) {
    throw new Error('ADMIN_SCHOOL_ID must use the YYYY-NNNN format.');
  }

  let user = await User.findOne({ where: { school_id: schoolId } });
  let created = false;
  if (!user) {
    if (plain.length < 12 || Buffer.byteLength(plain, 'utf8') > 72) {
      throw new Error('ADMIN_PASSWORD must be at least 12 characters and at most 72 UTF-8 bytes.');
    }
    [user, created] = await User.findOrCreate({
      where: { school_id: schoolId },
      defaults: {
        full_name: 'Library Administrator',
        email: `${schoolId}@admin.invalid`,
        role: 'ADMIN',
        password_hash: await password.hash(plain),
      },
    });
  }
  if (user.role !== 'ADMIN') {
    throw new Error('ADMIN_SCHOOL_ID is already in use by a non-admin account.');
  }
  console.log(created ? 'create-admin: created the admin account.' : 'create-admin: the admin account already exists.');
}

main()
  .catch((error) => {
    console.error('create-admin failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
