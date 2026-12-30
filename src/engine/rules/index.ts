import type { Rule } from '../types'
import { context } from './context'
import { dates } from './dates'
import { duplicates } from './duplicates'
import { gaps } from './gaps'
import { loans } from './loans'
import { revisions } from './revisions'
import { setAside } from './setAside'
import { units } from './units'
import { wrongUnit } from './wrongUnit'

/** Order matters: later rules rely on what earlier ones have cleaned. */
export const RULES: Rule[] = [setAside, duplicates, dates, units, revisions, wrongUnit, gaps, loans, context]
