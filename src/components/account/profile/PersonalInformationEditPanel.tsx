import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { X } from '@/icons'
import { Sheet } from '@/components/ui/Sheet'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { Toast } from '@/components/ui/Toast'
import { Checkbox } from '@/components/ui/Checkbox'
import type { AccountProfile, PostalAddress } from '@/data/accountProfileFixtures'
import { COUNTRY_OPTIONS, countryOfRegion, regionOptions, toStateCode } from '@/data/usStateCodes'
import { Field, InlineError, PanelFooter, TextInput } from './profileFormBits'
import { ComboboxInput } from './ComboboxInput'
import { panelBodyStyle } from './profileFormStyles'

/**
 * The Personal Information pencil — one screen, no chooser, because this card
 * edits every field it displays and there is nothing to branch between.
 *
 * Header chrome matches `ProfileEditStubPanel` (Close button, `<h2>`, divider)
 * so the two cards' pencils open into the same-looking sheet; only the body
 * differs.
 *
 * ⚠ THE FORM IS SEEDED FROM `data` ON EVERY OPEN, not on mount. The panel stays
 * mounted so its Toast survives the sheet closing (see `AccountDetailsEditPanel`
 * for the same arrangement), which means a plain `useState(data.name)` initialiser
 * would capture the FIRST value forever: save, reopen, and you would be editing
 * the original again while the card shows the new one. The effect below re-seeds
 * on each open.
 */

type Personal = AccountProfile['personal']

type Props = {
  open: boolean
  onClose: () => void
  data: Personal
  /** Lifts the saved values up to `PersonalInformationCard`'s local state. */
  onSaved: (next: Personal) => void
}

/*
 * ⚠ THE FORM HAS MORE FIELDS THAN THE PROFILE (2026-12-14, Afsana: legal first,
 * middle and last name; City and State apart). The saved shape is unchanged —
 * `name` is one string and an address carries `cityState` — because Purchases'
 * receipts and the Profile card read those. So the form splits on open and
 * joins on save: `toForm` and `fromForm`, at the bottom of this file. A middle
 * name rides inside `name`, between the first word and the last.
 *
 * ⚠ ONE ADDRESS, CURRENT HOME ADDRESS (2026-12-23, Afsana: "Instead of billing
 * address, we will only have Current Home Address"), with a second street line
 * and a State dropdown. Behind `account-keycloak-change-password`; off is
 * Billing and Shipping as they stood. It is stored under `billing`, which
 * Purchases' receipts read, and `shipping` is left as it was. Line 2 rides
 * inside `line1` after its first comma ("1472 Timberlane Road, #78"), so the
 * saved shape still does not change.
 *
 * ⚠ COUNTRY, ABOVE CITY (2026-12-28, Afsana), picks which list State/Province
 * offers and which postal code is accepted. It is not saved: the state or
 * province code already says which country it is in.
 */
type Address = { line1: string; line2: string; country: string; city: string; state: string; postal: string }
type Form = {
  first: string
  middle: string
  last: string
  dateOfBirth: string
  phone: string
  billing: Address
  shipping: Address
}

export function PersonalInformationEditPanel({ open, onClose, data, onSaved }: Props) {
  const id = useId()
  const [sameAsBilling, setSameAsBilling] = useState(false)
  const [toastOpen, setToastOpen] = useState(false)
  /* Two changes ride Edit Account Details' flag, the one switch this branch's
     account work has (2026-12-18, Afsana): Close underlines on hover, and Save
     Changes is always active — a click on a form that is not ready shows the
     errors instead of saving. Off is the panel as it stood. */
  const accountFlag = useFeatureFlag('account-keycloak-change-password').enabled
  const [form, setForm] = useState<Form>(() => toForm(data, accountFlag))
  /* Save was clicked on a form that was not ready: from then on each empty
     required field says so, and clears as it is filled. */
  const [tried, setTried] = useState(false)

  /* Re-seeded DURING RENDER on the open edge — React's "adjusting state when a
     prop changes" pattern, not an effect. An effect would paint the previous
     session's half-edited form for a frame before replacing it, and trips
     `react-hooks/set-state-in-effect`. */
  const [wasOpen, setWasOpen] = useState(open)
  /* The flag too: the phone number and address are split differently each way. */
  const [wasFlag, setWasFlag] = useState(accountFlag)
  if (open !== wasOpen || accountFlag !== wasFlag) {
    setWasOpen(open)
    setWasFlag(accountFlag)
    if (open) {
      setTried(false)
      setForm(toForm(data, accountFlag))
      /* Re-derive rather than reset to false: reopening on a profile whose two
         addresses already match should show the box ticked, or the learner has
         to notice the duplication themselves. */
      setSameAsBilling(
        data.billing.line1 === data.shipping.line1 &&
          data.billing.cityState === data.shipping.cityState &&
          data.billing.postal === data.shipping.postal,
      )
    }
  }

  const setField = <K extends 'first' | 'middle' | 'last' | 'dateOfBirth' | 'phone'>(key: K, value: string) =>
    setForm((f) => ({ ...f, [key]: value }))

  const setAddress = (which: 'billing' | 'shipping', key: keyof Address, value: string) =>
    setForm((f) => ({ ...f, [which]: { ...f[which], [key]: value } }))

  /* A new country clears a state or postal code that is not one of its own;
     the street and city stay. An emptied country clears nothing. */
  const setCountry = (country: string) =>
    setForm((f) => {
      const a = f.billing
      if (country === '') return { ...f, billing: { ...a, country } }
      return {
        ...f,
        billing: {
          ...a,
          country,
          state: regionOptions(country).some((o) => o.value === a.state) ? a.state : '',
          postal: isPostalCode(a.postal, country) ? a.postal : '',
        },
      }
    })

  /* What Save would write — the shipping address follows billing when the box
     is ticked. */
  const next: Personal = fromForm(!accountFlag && sameAsBilling ? { ...form, shipping: { ...form.billing } } : form, accountFlag)

  /* ⚠ OFF UNTIL SOMETHING CHANGES (2026-12-14, Afsana: "disable it until
     something changes"). The sheet opens filled with the saved details, so the
     required-field check alone passed on open and Save Changes was live with
     nothing to save. Compared against what Save would write, so editing a field
     back to what it was turns Save off again, and ticking the shipping box
     counts as a change only when it moves the shipping address. */
  const changed = JSON.stringify(next) !== JSON.stringify(data)

  /* Deliberately shallow: every field but the middle name must be filled, and
     the shipping address too when it is not billing's. No format checks on the
     address — this is a prototype, and a postal-code regex here would reject
     half the world. */
  const filled = (v: string) => v.trim().length > 0
  const addressFilled = (a: Address) => filled(a.line1) && filled(a.city) && filled(a.state) && filled(a.postal)
  /* THE LEGAL NAMES ARE READ-ONLY (2026-12-18, Afsana: "make the legal first
     name, legal middle name, and legal last name field disabled" — drawn as the
     design's read-only, not disabled, her call the same day: still readable
     and reachable by Tab). A field the learner cannot change cannot be asked
     of them, so with them locked they are not part of what Save checks. */
  const namesLocked = accountFlag
  const ready =
    (namesLocked || (filled(form.first) && filled(form.last))) &&
    filled(form.dateOfBirth) &&
    !(accountFlag && isTodayOrLater(form.dateOfBirth)) &&
    (accountFlag ? isTenDigitPhone(form.phone) : filled(form.phone)) &&
    addressFilled(form.billing) &&
    (!accountFlag || (filled(form.billing.country) && isPostalCode(form.billing.postal, form.billing.country))) &&
    (accountFlag || sameAsBilling || addressFilled(form.shipping))
  const canSave = changed && ready

  /* Once Save has been tried — null otherwise. Three fields have their value
     checked too (2026-12-24, Afsana): the phone number and postal code on Save,
     since a half-typed one is not a mistake yet; the date of birth as soon as
     the date is in, since a date field has no value until it is complete. */
  const requiredError = (value: string, what: string, locked = false) =>
    accountFlag && tried && !locked && !filled(value) ? `${what === 'state/province' || what === 'country' ? 'Select' : 'Enter'} your ${what}` : null

  const phoneError =
    accountFlag && tried && filled(form.phone) && !isTenDigitPhone(form.phone) ? 'Enter a 10-digit phone number' : null

  const dobError =
    accountFlag && isTodayOrLater(form.dateOfBirth) ? 'Enter a date of birth in the past' : null
  const postalError = ({ postal, country }: Address) =>
    accountFlag && tried && filled(postal) && filled(country) && !isPostalCode(postal, country)
      ? country === 'CA'
        ? 'Enter a valid postal code (e.g., A1B 2C3, A1B2C3, A1B)'
        : 'Enter a valid zip code (e.g., 12345-6789, 12345)'
      : null

  const save = () => {
    console.info('account:update-personal-information')
    onSaved(next)
    onClose()
    setToastOpen(true)
  }

  /* Always active (flag on): not ready → show the errors and put the cursor in
     the first one; ready but unchanged → nothing to save, so just close. */
  const attemptSave = () => {
    if (!ready) {
      setTried(true)
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(`[id^="${id}"][aria-invalid="true"]`)?.focus()
      })
      return
    }
    if (!changed) {
      onClose()
      return
    }
    save()
  }

  /* A text field that shows its error once Save has been tried. */
  const required = (
    fieldId: string,
    label: string,
    value: string,
    what: string,
    input: (invalid: boolean, describedBy: string | undefined) => ReactNode,
    locked = false,
    /** Shown when the field is filled but its value is not usable. */
    valueError: string | null = null,
  ) => {
    const error = requiredError(value, what, locked) ?? valueError
    return (
      <Field label={label} htmlFor={fieldId} revised={accountFlag}>
        {input(error != null, error ? `${fieldId}-error` : undefined)}
        {error ? <InlineError id={`${fieldId}-error`} message={error} revised={accountFlag} /> : null}
      </Field>
    )
  }

  const addressFields = (which: 'billing' | 'shipping', prefix: string) => (
    <div style={groupFieldsStyle}>
      {required(`${id}-${prefix}-line1`, accountFlag ? 'Street Address Line 1' : 'Street Address', form[which].line1, 'street address', (invalid, describedBy) => (
        <TextInput
          id={`${id}-${prefix}-line1`}
          value={form[which].line1}
          onChange={(v) => setAddress(which, 'line1', v)}
          placeholder={accountFlag ? undefined : 'Street address'}
          autoComplete="address-line1"
          invalid={invalid}
          describedBy={describedBy}
          revised={accountFlag}
        />
      ))}
      {accountFlag ? (
        /* Numbered lines, with the examples as the placeholder (2026-12-24,
           Afsana). The label still names the field once something is typed. */
        <Field
          label={
            <>
              Street Address Line 2 <span style={{ fontWeight: 400 }}>(Optional)</span>
            </>
          }
          htmlFor={`${id}-${prefix}-line2`}
          revised
        >
          <TextInput
            id={`${id}-${prefix}-line2`}
            value={form[which].line2}
            onChange={(v) => setAddress(which, 'line2', v)}
            placeholder="Apartment, Building, etc."
            autoComplete="address-line2"
            revised
            optional
          />
        </Field>
      ) : null}
      {accountFlag
        ? required(`${id}-${prefix}-country`, 'Country', form[which].country, 'country', (invalid, describedBy) => (
            <ComboboxInput
              id={`${id}-${prefix}-country`}
              value={form[which].country}
              onChange={setCountry}
              options={COUNTRY_OPTIONS}
              label="Countries"
              emptyText="No countries match."
              invalid={invalid}
              describedBy={describedBy}
            />
          ))
        : null}
      {required(`${id}-${prefix}-city`, 'City', form[which].city, 'city', (invalid, describedBy) => (
        <TextInput
          id={`${id}-${prefix}-city`}
          value={form[which].city}
          onChange={(v) => setAddress(which, 'city', v)}
          placeholder={accountFlag ? undefined : 'City'}
          autoComplete="address-level2"
          invalid={invalid}
          describedBy={describedBy}
          revised={accountFlag}
        />
      ))}
      {required(`${id}-${prefix}-state`, accountFlag ? 'State/Province' : 'State', form[which].state, 'state/province', (invalid, describedBy) => accountFlag ? (
        <ComboboxInput
          id={`${id}-${prefix}-state`}
          value={form[which].state}
          onChange={(v) => setAddress(which, 'state', v)}
          options={regionOptions(form[which].country)}
          label={form[which].country === 'CA' ? 'Provinces' : 'States'}
          emptyText={
            form[which].country === '' ? 'Select a country first.' : form[which].country === 'CA' ? 'No provinces match.' : 'No states match.'
          }
          invalid={invalid}
          describedBy={describedBy}
        />
      ) : (
        <TextInput
          id={`${id}-${prefix}-state`}
          value={form[which].state}
          onChange={(v) => setAddress(which, 'state', v)}
          placeholder="State"
          invalid={invalid}
          describedBy={describedBy}
          revised={accountFlag}
        />
      ))}
      {required(`${id}-${prefix}-postal`, accountFlag ? 'Zip/Postal Code' : 'Postal Code', form[which].postal, 'zip/postal code', (invalid, describedBy) => (
        <TextInput
          id={`${id}-${prefix}-postal`}
          value={form[which].postal}
          onChange={(v) => setAddress(which, 'postal', v)}
          placeholder={accountFlag ? undefined : 'Postal code'}
          autoComplete="postal-code"
          invalid={invalid}
          describedBy={describedBy}
          revised={accountFlag}
        />
      ), false, postalError(form[which]))}
    </div>
  )

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Edit Personal Information">
        {/* `display: contents` so the wrapper carries the token override
            without becoming a flex item of the Sheet's panel — the header,
            divider, body and footer stay direct children as before. The class
            has to live in here rather than on the Profile page, because a Sheet
            portals to document.body and inherits nothing from that tree. */}
        <div className="cre-account-actions" style={{ display: 'contents' }}>
        <header style={headerStyle}>
          <button
            type="button"
            aria-label="Close Edit Personal Information panel"
            onClick={onClose}
            className={accountFlag ? 'cre-sheet-close cre-sheet-close--underline' : 'cre-sheet-close'}
            style={closeButtonStyle}
          >
            <X size={14} aria-hidden />
            <span className="cre-sheet-close__label">Close</span>
          </button>
          <h2 style={titleStyle}>Edit Personal Information</h2>
        </header>
        <div aria-hidden style={{ height: 1, background: 'var(--color-border-subtle)' }} />

        <div style={panelBodyStyle}>
          {required(`${id}-first`, 'Legal First Name', form.first, 'legal first name', (invalid, describedBy) => (
            <TextInput
              id={`${id}-first`}
              value={form.first}
              onChange={(v) => setField('first', v)}
              placeholder="Legal first name"
              invalid={invalid}
              describedBy={describedBy}
              revised={accountFlag}
              readOnly={namesLocked}
            />
          ), namesLocked)}

          <Field label="Legal Middle Name" htmlFor={`${id}-middle`} revised={accountFlag}>
            <TextInput
              id={`${id}-middle`}
              value={form.middle}
              onChange={(v) => setField('middle', v)}
              placeholder="Legal middle name"
              revised={accountFlag}
              readOnly={namesLocked}
            />
          </Field>

          {required(`${id}-last`, 'Legal Last Name', form.last, 'legal last name', (invalid, describedBy) => (
            <TextInput
              id={`${id}-last`}
              value={form.last}
              onChange={(v) => setField('last', v)}
              placeholder="Legal last name"
              invalid={invalid}
              describedBy={describedBy}
              revised={accountFlag}
              readOnly={namesLocked}
            />
          ), namesLocked)}

          {required(`${id}-dob`, 'Date of Birth', form.dateOfBirth, 'date of birth', (invalid, describedBy) => (
            <TextInput
              id={`${id}-dob`}
              type="date"
              value={toDateInputValue(form.dateOfBirth)}
              onChange={(v) => setField('dateOfBirth', fromDateInputValue(v))}
              invalid={invalid}
              describedBy={describedBy}
              revised={accountFlag}
            />
          ), false, dobError)}

          {required(`${id}-phone`, 'Phone Number', form.phone, 'phone number', (invalid, describedBy) =>
            accountFlag ? (
              /* "US +1" set inside the field (2026-12-24, Afsana's mock). It is
                 read out with the field, and is not part of what is typed. */
              <div className="cre-acct-tel">
                <span id={`${id}-phone-code`} className="cre-acct-tel-code">
                  US +1
                </span>
                <TextInput
                  id={`${id}-phone`}
                  type="tel"
                  value={form.phone}
                  onChange={(v) => setField('phone', v)}
                  placeholder="999-999-9999"
                  autoComplete="tel-national"
                  invalid={invalid}
                  describedBy={[`${id}-phone-code`, describedBy].filter(Boolean).join(' ')}
                  revised
                />
              </div>
            ) : (
              <TextInput
                id={`${id}-phone`}
                type="tel"
                value={form.phone}
                onChange={(v) => setField('phone', v)}
                placeholder="Phone number"
                invalid={invalid}
                describedBy={describedBy}
              />
            ), false, phoneError)}

          <fieldset style={groupStyle}>
            <legend style={accountFlag ? { ...legendStyle, fontSize: 16, lineHeight: '24px' } : legendStyle}>
              {accountFlag ? 'Current Home Address' : 'Billing Address'}
            </legend>
            {addressFields('billing', 'b')}
          </fieldset>

          {accountFlag ? null : (
          <fieldset style={groupStyle}>
            <legend style={legendStyle}>Shipping Address</legend>
            <Checkbox
              checked={sameAsBilling}
              /* `Checkbox` hands back the DOM event, not a boolean. */
              onChange={(e) => setSameAsBilling(e.target.checked)}
              label="Same as billing address"
            />
            {/* Hidden, not disabled: a disabled copy of four fields the learner
                is not using is four more things to read past. The values are
                taken from billing at save time, so nothing typed here is lost —
                unticking reveals whatever was in the fields before. */}
            {!sameAsBilling && addressFields('shipping', 's')}
          </fieldset>
          )}
        </div>

        {/* Cancel first, Save Changes on the right (2026-12-14, Afsana: "swap the
            orders of the button (where primary needs to be on the right)"). */}
        {/* Always active with the flag on (2026-12-18, Afsana: "save changes
            should be in its active state") — reverses 2026-12-14's "disable it
            until something changes"; a click on a form that is not ready shows
            the errors. Off: on only once something changes, as before. */}
        <PanelFooter
          saveDisabled={accountFlag ? false : !canSave}
          onSave={accountFlag ? attemptSave : save}
          onCancel={onClose}
          cancelFirst
        />
        </div>
      </Sheet>

      <Toast
        open={toastOpen}
        onClose={() => setToastOpen(false)}
        tone="success"
        title="Personal information updated"
        duration={3500}
      >
        Your personal details have been saved.
      </Toast>
    </>
  )
}

/* ─── splitting and joining ────────────────────────────────────────────── */

/** "Jordan Lee Navarro" → first "Jordan", middle "Lee", last "Navarro". One
 *  word is a first name alone; everything between the first and last words is
 *  the middle name. */
function splitName(name: string): Pick<Form, 'first' | 'middle' | 'last'> {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return { first: '', middle: '', last: '' }
  if (words.length === 1) return { first: words[0], middle: '', last: '' }
  return { first: words[0], middle: words.slice(1, -1).join(' '), last: words[words.length - 1] }
}

/** "Mars Hill, NC" → city "Mars Hill", state "NC" — split on the LAST comma,
 *  so a city with a comma of its own keeps it. No comma is a city alone. */
function splitAddress(a: PostalAddress): Address {
  const at = a.cityState.lastIndexOf(',')
  const city = at < 0 ? a.cityState.trim() : a.cityState.slice(0, at).trim()
  const state = at < 0 ? '' : a.cityState.slice(at + 1).trim()
  return { line1: a.line1, line2: '', country: '', city, state, postal: a.postal }
}

/** The home address: line 2 comes out of `line1` at its first comma, and the
 *  state becomes its two-letter code, which is what the dropdown holds. */
function splitHomeAddress(a: PostalAddress): Address {
  const split = splitAddress(a)
  const at = a.line1.indexOf(',')
  const state = toStateCode(split.state)
  return {
    ...split,
    country: countryOfRegion(state),
    line1: at < 0 ? a.line1 : a.line1.slice(0, at).trim(),
    line2: at < 0 ? '' : a.line1.slice(at + 1).trim(),
    state,
  }
}

function joinAddress(a: Address): PostalAddress {
  const city = a.city.trim()
  const state = a.state.trim()
  const line2 = a.line2.trim()
  return { line1: line2 ? `${a.line1.trim()}, ${line2}` : a.line1, cityState: city && state ? `${city}, ${state}` : city || state, postal: a.postal }
}

function toForm(p: Personal, homeAddress: boolean): Form {
  return {
    ...splitName(p.name),
    dateOfBirth: p.dateOfBirth,
    phone: homeAddress ? nationalPhone(p.phone) : p.phone,
    billing: homeAddress ? splitHomeAddress(p.billing) : splitAddress(p.billing),
    shipping: splitAddress(p.shipping),
  }
}

function fromForm(f: Form, usPhone: boolean): Personal {
  return {
    name: [f.first, f.middle, f.last].map((w) => w.trim()).filter(Boolean).join(' '),
    dateOfBirth: f.dateOfBirth,
    phone: usPhone && isTenDigitPhone(f.phone) ? `1-${nationalPhone(f.phone)}` : f.phone,
    billing: joinAddress(f.billing),
    shipping: joinAddress(f.shipping),
  }
}

/* ─── date plumbing ────────────────────────────────────────────────────── */

/** Today or a later day, on the learner's own calendar. */
function isTodayOrLater(display: string): boolean {
  const iso = toDateInputValue(display)
  if (!iso) return false
  const now = new Date()
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
  return iso >= today
}

/** US: five digits, or ZIP+4 ("05654-1234"). Canada: "A1B 2C3", the space
 *  optional and either case, or the first half alone ("A1B"): the three
 *  forms Magento's own message lists (2026-12-28, Afsana). */
function isPostalCode(value: string, country: string): boolean {
  return (country === 'CA' ? /^[a-z]\d[a-z]([ -]?\d[a-z]\d)?$/i : /^\d{5}(-?\d{4})?$/).test(value.trim())
}

const PHONE_PUNCTUATION = /[\s().+-]/g

/** Ten digits however they are punctuated, with or without the leading 1 the
 *  profile stores ("1-225-556-5556"). */
function isTenDigitPhone(value: string): boolean {
  return /^1?\d{10}$/.test(value.replace(PHONE_PUNCTUATION, ''))
}

/** The number without its country code, as "225-556-5556": the field already
 *  says US +1. Anything that is not ten digits is left as it is. */
function nationalPhone(value: string): string {
  if (!isTenDigitPhone(value)) return value
  const d = value.replace(PHONE_PUNCTUATION, '').slice(-10)
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`
}

/**
 * The card displays `5/16/1980`; `<input type="date">` speaks only `1980-05-16`.
 * These two convert between them and pass anything they don't recognise
 * straight through, so a fixture in another shape degrades to an unfilled date
 * picker rather than throwing.
 */
function toDateInputValue(display: string): string {
  const m = display.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!m) return /^\d{4}-\d{2}-\d{2}$/.test(display.trim()) ? display.trim() : ''
  const [, month, day, year] = m
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

function fromDateInputValue(value: string): string {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return value
  const [, year, month, day] = m
  /* Back to the card's own unpadded M/D/YYYY, so a saved date looks like the
     one that was there rather than gaining leading zeros. */
  return `${Number(month)}/${Number(day)}/${year}`
}

/* ─── styles (tokens only) ─────────────────────────────────────────────── */

const headerStyle: CSSProperties = {
  padding: '20px 24px 12px',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const closeButtonStyle: CSSProperties = {
  alignSelf: 'flex-start',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  background: 'transparent',
  border: 'none',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  lineHeight: '20px',
  cursor: 'pointer',
  padding: 0,
}

const titleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading)',
  fontWeight: 600,
  fontSize: 22,
  lineHeight: '28px',
  color: 'var(--color-text-primary)',
}

const groupStyle: CSSProperties = {
  margin: 0,
  padding: 0,
  border: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const legendStyle: CSSProperties = {
  padding: 0,
  marginBottom: 4,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 14,
  color: 'var(--color-text-primary)',
}

const groupFieldsStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}
