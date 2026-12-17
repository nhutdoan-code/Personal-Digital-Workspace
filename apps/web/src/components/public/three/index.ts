/** Entry point loaded on demand by the projects page. */
export { createStage, webglOk } from './engine'
import type { Builder } from './engine'
import { buildTrain } from './train'
import { buildDandelion } from './dandelion'
import { buildBook } from './book'
import { buildPhone } from './phone'
import { buildMarket } from './market'
import { buildDesk } from './desk'

export const builders: Partial<Record<string, Builder>> = {
  train: buildTrain,
  leaf: buildDandelion,
  book: buildBook,
  phone: buildPhone,
  mobile: buildMarket,
  workspace: buildDesk,
}
