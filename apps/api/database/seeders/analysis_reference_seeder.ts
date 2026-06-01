import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DEFAULT_PROFILE } from '@sona/engine'
import DatasetVersion from '#models/dataset_version'
import CalibrationProfile from '#models/calibration_profile'
import { ENGINE_VERSION } from '#modules/analysis/versioning'

/**
 * Reference data for the reproducibility contract (plan §6.1): the initial
 * corpus version (v1.0) and the default calibration profile, seeded straight
 * from the engine's `DEFAULT_PROFILE` so persisted analyses pin the exact
 * weights/thresholds the engine ships with. Idempotent.
 */
export default class extends BaseSeeder {
  async run() {
    await DatasetVersion.updateOrCreate(
      { versionLabel: 'v1.0' },
      { snapshotMetadata: { note: 'Corpus inicial: 6 colecciones + rawis de تقريب' } }
    )

    await CalibrationProfile.updateOrCreate(
      { name: 'default' },
      {
        weights: DEFAULT_PROFILE.weights,
        thresholds: DEFAULT_PROFILE.thresholds,
        engineVersion: ENGINE_VERSION,
        isDefault: true,
      }
    )
  }
}
