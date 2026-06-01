import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Arabic full-text search (plan §2.5a / §6.3, ADR-013). Normalization is done in
 * the APP (engine normText) and persisted to `matn_norm` / `isnad_norm`; Postgres
 * only INDEXES those — it never normalizes, so search and the engine can't
 * diverge. `arabic_sona` is a copy of `simple` (no stemming/stopwords): the text
 * is already normalized, we just tokenize. `search_vector` is a generated
 * tsvector over the norm columns with a GIN index. Trigram on `name_norm` adds
 * OCR-tolerant fuzzy narrator search.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('hadiths', (table) => {
      table.text('matn_norm').nullable()
      table.text('isnad_norm').nullable()
    })

    this.defer(async (db) => {
      await db.rawQuery('CREATE EXTENSION IF NOT EXISTS pg_trgm')
      await db.rawQuery(`
        DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_ts_config WHERE cfgname = 'arabic_sona') THEN
            CREATE TEXT SEARCH CONFIGURATION arabic_sona ( COPY = simple );
          END IF;
        END $$;
      `)
      await db.rawQuery(`
        ALTER TABLE hadiths ADD COLUMN search_vector tsvector
        GENERATED ALWAYS AS (
          to_tsvector('arabic_sona', coalesce(matn_norm, '') || ' ' || coalesce(isnad_norm, ''))
        ) STORED
      `)
      await db.rawQuery('CREATE INDEX idx_hadiths_fts ON hadiths USING gin (search_vector)')
      await db.rawQuery(
        'CREATE INDEX idx_narrators_name_trgm ON narrators USING gin (name_norm gin_trgm_ops)'
      )
    })
  }

  async down() {
    this.defer(async (db) => {
      await db.rawQuery('DROP INDEX IF EXISTS idx_narrators_name_trgm')
      await db.rawQuery('DROP INDEX IF EXISTS idx_hadiths_fts')
      await db.rawQuery('ALTER TABLE hadiths DROP COLUMN IF EXISTS search_vector')
    })
    this.schema.alterTable('hadiths', (table) => {
      table.dropColumn('matn_norm')
      table.dropColumn('isnad_norm')
    })
  }
}
