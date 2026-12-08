// =====================================================================
//  server/db/migrations/001_initial_schema.js — Complete Knex.js Schema
// =====================================================================

exports.up = async function up(knex) {
  if (!(await knex.schema.hasTable('admin_config'))) {
    await knex.schema.createTable('admin_config', (t) => {
      t.string('username').primary();
      t.text('password_hash').notNullable();
      t.text('salt').notNullable();
    });
  }

  if (!(await knex.schema.hasTable('admin_sessions'))) {
    await knex.schema.createTable('admin_sessions', (t) => {
      t.string('token').primary();
      t.string('username').notNullable();
      t.string('role').notNullable().defaultTo('super_admin');
      t.text('permissions_json').notNullable().defaultTo('{}');
      t.string('created_at').notNullable();
    });
  } else {
    if (!(await knex.schema.hasColumn('admin_sessions', 'role'))) {
      await knex.schema.alterTable('admin_sessions', (t) => {
        t.string('role').notNullable().defaultTo('super_admin');
      });
    }
    if (!(await knex.schema.hasColumn('admin_sessions', 'permissions_json'))) {
      await knex.schema.alterTable('admin_sessions', (t) => {
        t.text('permissions_json').notNullable().defaultTo('{}');
      });
    }
  }

  if (!(await knex.schema.hasTable('tutorial_modules'))) {
    await knex.schema.createTable('tutorial_modules', (t) => {
      t.increments('id').primary();
      t.string('slug').unique().notNullable();
      t.integer('sort_order').notNullable().defaultTo(0);
      t.integer('is_system').notNullable().defaultTo(0);
      t.text('title_bn').notNullable();
      t.text('title_en').notNullable();
      t.text('title_hi').notNullable();
      t.string('created_at').notNullable();
      t.string('updated_at').notNullable();
    });
  } else if (!(await knex.schema.hasColumn('tutorial_modules', 'is_system'))) {
    await knex.schema.alterTable('tutorial_modules', (t) => {
      t.integer('is_system').notNullable().defaultTo(0);
    });
  }

  if (!(await knex.schema.hasTable('tutorial_lessons'))) {
    await knex.schema.createTable('tutorial_lessons', (t) => {
      t.increments('id').primary();
      t.integer('module_id').notNullable();
      t.string('slug').unique().notNullable();
      t.integer('step_order').notNullable().defaultTo(1);
      t.text('title_bn').notNullable();
      t.text('title_en').notNullable();
      t.text('title_hi').notNullable();
      t.text('summary_bn').notNullable();
      t.text('summary_en').notNullable();
      t.text('summary_hi').notNullable();
      t.text('content_json').notNullable();
      t.text('chart_json');
      t.text('video_url').notNullable().defaultTo('');
      t.text('practice_bn').notNullable().defaultTo('');
      t.text('practice_en').notNullable().defaultTo('');
      t.text('practice_hi').notNullable().defaultTo('');
      t.string('created_at').notNullable();
      t.string('updated_at').notNullable();
    });
  } else if (!(await knex.schema.hasColumn('tutorial_lessons', 'video_url'))) {
    await knex.schema.alterTable('tutorial_lessons', (t) => {
      t.text('video_url').notNullable().defaultTo('');
    });
  }

  if (!(await knex.schema.hasTable('prediction_rules'))) {
    await knex.schema.createTable('prediction_rules', (t) => {
      t.increments('id').primary();
      t.string('category').notNullable();
      t.string('rule_key').notNullable();
      t.text('title').notNullable();
      t.integer('is_system').notNullable().defaultTo(1);
      t.text('data_json').notNullable();
      t.string('updated_at').notNullable();
      t.unique(['category', 'rule_key']);
    });
  }

  if (!(await knex.schema.hasTable('cms_pages'))) {
    await knex.schema.createTable('cms_pages', (t) => {
      t.string('slug').primary();
      t.string('route_path').notNullable();
      t.string('tab_id').notNullable().defaultTo('');
      t.text('i18n_json').notNullable();
      t.string('updated_at').notNullable();
    });
  }

  if (!(await knex.schema.hasTable('app_settings'))) {
    await knex.schema.createTable('app_settings', (t) => {
      t.string('key').primary();
      t.text('value').notNullable();
    });
  }

  if (!(await knex.schema.hasTable('sub_users'))) {
    await knex.schema.createTable('sub_users', (t) => {
      t.increments('id').primary();
      t.string('username').unique().notNullable();
      t.string('display_name').notNullable().defaultTo('');
      t.text('password_hash').notNullable();
      t.text('salt').notNullable();
      t.string('role').notNullable().defaultTo('sub_admin');
      t.text('permissions_json').notNullable().defaultTo('{}');
      t.integer('is_active').notNullable().defaultTo(1);
      t.string('created_at').notNullable();
      t.string('updated_at').notNullable();
    });
  }

  if (!(await knex.schema.hasTable('bug_reports'))) {
    await knex.schema.createTable('bug_reports', (t) => {
      t.increments('id').primary();
      t.string('title').notNullable();
      t.string('category').notNullable().defaultTo('bug');
      t.text('comment').notNullable().defaultTo('');
      t.text('body').notNullable().defaultTo('');
      t.string('app_version').notNullable().defaultTo('');
      t.string('platform').notNullable().defaultTo('');
      t.string('status').notNullable().defaultTo('open');
      t.integer('github_issue_number');
      t.text('github_issue_url').notNullable().defaultTo('');
      t.string('github_status').notNullable().defaultTo('pending');
      t.text('github_error').notNullable().defaultTo('');
      t.string('created_at').notNullable();
      t.string('updated_at').notNullable();
    });
  }

  if (!(await knex.schema.hasTable('app_users'))) {
    await knex.schema.createTable('app_users', (t) => {
      t.increments('id').primary();
      t.string('username').unique().notNullable();
      t.string('display_name').notNullable().defaultTo('');
      t.string('email').unique().notNullable();
      t.string('phone').notNullable().defaultTo('');
      t.text('password_hash').notNullable();
      t.text('salt').notNullable();
      t.string('device_id').notNullable().defaultTo('');
      t.integer('is_active').notNullable().defaultTo(1);
      t.string('created_at').notNullable();
      t.string('last_login_at').notNullable().defaultTo('');
    });
  }

  if (!(await knex.schema.hasTable('app_user_sessions'))) {
    await knex.schema.createTable('app_user_sessions', (t) => {
      t.string('token').primary();
      t.integer('user_id').notNullable();
      t.string('device_id').notNullable().defaultTo('');
      t.string('created_at').notNullable();
    });
  }

  if (!(await knex.schema.hasTable('device_registry'))) {
    await knex.schema.createTable('device_registry', (t) => {
      t.string('device_id').primary();
      t.string('platform').notNullable().defaultTo('');
      t.text('user_agent').notNullable().defaultTo('');
      t.string('ip_address').notNullable().defaultTo('');
      t.string('first_seen_at').notNullable();
      t.string('last_seen_at').notNullable();
      t.integer('total_events').notNullable().defaultTo(0);
    });
  }

  if (!(await knex.schema.hasTable('profile_views'))) {
    await knex.schema.createTable('profile_views', (t) => {
      t.increments('id').primary();
      t.string('device_id').notNullable().defaultTo('');
      t.integer('user_id');
      t.string('username').notNullable().defaultTo('');
      t.string('profile_name').notNullable().defaultTo('');
      t.string('birth_date').notNullable().defaultTo('');
      t.string('birth_time').notNullable().defaultTo('');
      t.string('birth_place').notNullable().defaultTo('');
      t.string('view_type').notNullable().defaultTo('kundali');
      t.string('tab_id').notNullable().defaultTo('');
      t.string('created_at').notNullable();
    });
  }

  if (!(await knex.schema.hasTable('usage_events'))) {
    await knex.schema.createTable('usage_events', (t) => {
      t.increments('id').primary();
      t.string('device_id').notNullable().defaultTo('');
      t.integer('user_id');
      t.string('username').notNullable().defaultTo('');
      t.string('event_type').notNullable().defaultTo('');
      t.string('feature').notNullable().defaultTo('');
      t.text('details_json').notNullable().defaultTo('{}');
      t.string('created_at').notNullable();
    });
  }
};

exports.down = async function down(knex) {
  const tables = [
    'usage_events',
    'profile_views',
    'device_registry',
    'app_user_sessions',
    'app_users',
    'bug_reports',
    'sub_users',
    'app_settings',
    'cms_pages',
    'prediction_rules',
    'tutorial_lessons',
    'tutorial_modules',
    'admin_sessions',
    'admin_config',
  ];
  for (const t of tables) {
    await knex.schema.dropTableIfExists(t);
  }
};
