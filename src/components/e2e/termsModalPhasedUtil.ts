/* Split out of TermsModalPhased.tsx so that file exports components only (fast
   refresh) — the same split as affidavitModalV2Util.ts beside AffidavitModalV2.tsx. */

/**
 * THE PHASES OF THE TERMS & CONDITIONS MODAL — 2026-11-30, Jillienne's "XCEL
 * T&C Modal — Phases" doc. The modal is a sequence, not a form: the learner
 * earns each control by completing the one before it. These are the phases
 * the doc names, in its words, and the Design bar's "T&C phase" control lists
 * them in this order (`FeatureFlagContext.tsx`; `TermsModalPhased.test.tsx`
 * fails if the two part).
 */
export const TC_PHASES = [
  { value: '0', label: '0 Opening' },
  { value: '1', label: '1 Review required' },
  { value: '2', label: '2 Document opened' },
  { value: '3', label: '3 Attest' },
  { value: '4', label: '4 Identify' },
  { value: '5', label: '5 Ready' },
  { value: '6', label: '6 Submitting' },
  { value: '7a', label: '7a Confirmed' },
  { value: '7b', label: '7b Failed' },
  { value: 'abandoned', label: 'Abandoned' },
] as const

export type TcPhase = (typeof TC_PHASES)[number]['value']

export const TC_PHASE_IDS: readonly string[] = TC_PHASES.map((p) => p.value)
export const isTcPhase = (v: string | undefined): v is TcPhase => !!v && TC_PHASE_IDS.includes(v)

/** Where the home address is collected — the doc's "Home address — the same
 *  moment, for states that print it". Off: the T&C modal alone. With the
 *  terms: the address block is part of phase 4, under the names (CO, CT, MN,
 *  OH, FL). Before you begin: no document to open, so the modal starts at
 *  phase 4 with the address (AR, GA). */
export type TcAddressMode = 'off' | 'with-terms' | 'before-you-begin'

/** What the (pretend) server answers on Confirm — 7a or 7b. */
export type TcSubmitOutcome = 'confirmed' | 'failed'

export type TcFieldId = 'first' | 'middle' | 'last' | 'addr1' | 'addr2' | 'city' | 'state' | 'zip'
export type TcVals = Record<TcFieldId, string>

/** The learner's profile — Jordan Navarro, the invite flow's learner, as the
 *  affidavit modal pre-fills. The address is the profile's where it has one. */
export const PROFILE: TcVals = {
  first: 'Jordan',
  middle: 'Lee',
  last: 'Navarro',
  addr1: '1420 Maple Avenue',
  addr2: 'Apt 3B',
  city: 'Tallahassee',
  state: 'FL',
  zip: '32301',
}

export const NAME_FIELDS: TcFieldId[] = ['first', 'middle', 'last']
export const ADDRESS_FIELDS: TcFieldId[] = ['addr1', 'addr2', 'city', 'state', 'zip']

/** The inline error for a required field left empty, or a ZIP that is not
 *  5 digits or ZIP+4 — ONE voice, the field's own words (the doc: "Keep one
 *  error voice"). `null` when the field is fine. */
export function fieldError(id: TcFieldId, value: string): string | null {
  const v = value.trim()
  switch (id) {
    case 'first':
      return v ? null : 'Enter your first name'
    case 'last':
      return v ? null : 'Enter your last name'
    case 'addr1':
      return v ? null : 'Enter your street address'
    case 'city':
      return v ? null : 'Enter your city'
    case 'state':
      return v ? null : 'Choose your state'
    case 'zip':
      return /^\d{5}(-\d{4})?$/.test(v) ? null : 'Enter a 5-digit ZIP code, or ZIP+4'
    default:
      return null // Middle Name and Address Line 2 are optional
  }
}

/** Which fields a given address mode asks for. */
export function fieldsFor(mode: TcAddressMode): TcFieldId[] {
  return mode === 'off' ? NAME_FIELDS : mode === 'with-terms' ? [...NAME_FIELDS, ...ADDRESS_FIELDS] : ADDRESS_FIELDS
}

/** The first field with an error, in reading order — where focus goes on
 *  Confirm with gaps (the doc's Validation timing). */
export function firstInvalid(mode: TcAddressMode, vals: TcVals): TcFieldId | null {
  for (const id of fieldsFor(mode)) if (fieldError(id, vals[id])) return id
  return null
}

/** "30 Nov 2026, 3:56 PM" — the receipt's timestamp, the evidence the
 *  attestation rests on (the doc's phase 2). */
export function receiptStamp(d: Date): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const h = d.getHours()
  const h12 = h % 12 === 0 ? 12 : h % 12
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${h12}:${mm} ${h < 12 ? 'AM' : 'PM'}`
}

/** "30 Nov 2026" — the day the confirmation records (the phase-5 helper). */
export function dayStamp(d: Date): string {
  return receiptStamp(d).split(',')[0]
}
