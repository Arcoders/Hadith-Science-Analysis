import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * RBAC tables (plan §2.1 / §7): roles, permissions and their pivots. Users get
 * roles (`role_user`); roles carry permissions (`permission_role`).
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('roles', (table) => {
      table.increments('id')
      table.string('slug').notNullable().unique()
      table.string('name').notNullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })

    this.schema.createTable('permissions', (table) => {
      table.increments('id')
      table.string('slug').notNullable().unique()
      table.string('description').nullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })

    this.schema.createTable('role_user', (table) => {
      table.increments('id')
      table
        .integer('role_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('roles')
        .onDelete('CASCADE')
      table
        .integer('user_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.unique(['role_id', 'user_id'])
    })

    this.schema.createTable('permission_role', (table) => {
      table.increments('id')
      table
        .integer('permission_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('permissions')
        .onDelete('CASCADE')
      table
        .integer('role_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('roles')
        .onDelete('CASCADE')
      table.unique(['permission_id', 'role_id'])
    })
  }

  async down() {
    this.schema.dropTable('permission_role')
    this.schema.dropTable('role_user')
    this.schema.dropTable('permissions')
    this.schema.dropTable('roles')
  }
}
