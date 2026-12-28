/** The fifty states and D.C. for an address: the name in the dropdown, the
 *  two-letter code in the saved address ("Mars Hill, NC"). */
export const US_STATE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'AL', label: 'Alabama' },
  { value: 'AK', label: 'Alaska' },
  { value: 'AZ', label: 'Arizona' },
  { value: 'AR', label: 'Arkansas' },
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'CT', label: 'Connecticut' },
  { value: 'DE', label: 'Delaware' },
  { value: 'DC', label: 'District of Columbia' },
  { value: 'FL', label: 'Florida' },
  { value: 'GA', label: 'Georgia' },
  { value: 'HI', label: 'Hawaii' },
  { value: 'ID', label: 'Idaho' },
  { value: 'IL', label: 'Illinois' },
  { value: 'IN', label: 'Indiana' },
  { value: 'IA', label: 'Iowa' },
  { value: 'KS', label: 'Kansas' },
  { value: 'KY', label: 'Kentucky' },
  { value: 'LA', label: 'Louisiana' },
  { value: 'ME', label: 'Maine' },
  { value: 'MD', label: 'Maryland' },
  { value: 'MA', label: 'Massachusetts' },
  { value: 'MI', label: 'Michigan' },
  { value: 'MN', label: 'Minnesota' },
  { value: 'MS', label: 'Mississippi' },
  { value: 'MO', label: 'Missouri' },
  { value: 'MT', label: 'Montana' },
  { value: 'NE', label: 'Nebraska' },
  { value: 'NV', label: 'Nevada' },
  { value: 'NH', label: 'New Hampshire' },
  { value: 'NJ', label: 'New Jersey' },
  { value: 'NM', label: 'New Mexico' },
  { value: 'NY', label: 'New York' },
  { value: 'NC', label: 'North Carolina' },
  { value: 'ND', label: 'North Dakota' },
  { value: 'OH', label: 'Ohio' },
  { value: 'OK', label: 'Oklahoma' },
  { value: 'OR', label: 'Oregon' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'RI', label: 'Rhode Island' },
  { value: 'SC', label: 'South Carolina' },
  { value: 'SD', label: 'South Dakota' },
  { value: 'TN', label: 'Tennessee' },
  { value: 'TX', label: 'Texas' },
  { value: 'UT', label: 'Utah' },
  { value: 'VT', label: 'Vermont' },
  { value: 'VA', label: 'Virginia' },
  { value: 'WA', label: 'Washington' },
  { value: 'WV', label: 'West Virginia' },
  { value: 'WI', label: 'Wisconsin' },
  { value: 'WY', label: 'Wyoming' },
]

/** Canada's ten provinces and three territories (2026-12-28, Afsana). No code
 *  here is also a US state's, so a saved "Toronto, ON" says its own country. */
export const CA_PROVINCE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'AB', label: 'Alberta' },
  { value: 'BC', label: 'British Columbia' },
  { value: 'MB', label: 'Manitoba' },
  { value: 'NB', label: 'New Brunswick' },
  { value: 'NL', label: 'Newfoundland and Labrador' },
  { value: 'NT', label: 'Northwest Territories' },
  { value: 'NS', label: 'Nova Scotia' },
  { value: 'NU', label: 'Nunavut' },
  { value: 'ON', label: 'Ontario' },
  { value: 'PE', label: 'Prince Edward Island' },
  { value: 'QC', label: 'Quebec' },
  { value: 'SK', label: 'Saskatchewan' },
  { value: 'YT', label: 'Yukon Territory' },
]

export const COUNTRY_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'US', label: 'United States' },
  { value: 'CA', label: 'Canada' },
]

/** The states or provinces of a country; none until one is picked. */
export function regionOptions(country: string): readonly { value: string; label: string }[] {
  if (country === 'US') return US_STATE_OPTIONS
  return country === 'CA' ? CA_PROVINCE_OPTIONS : []
}

/** Which country a state or province code is in. US when there is no code. */
export function countryOfRegion(code: string): string {
  return CA_PROVINCE_OPTIONS.some((o) => o.value === code) ? 'CA' : 'US'
}

/** "Mars Hill, NC" → "United States": the country's name for a saved address. */
export function countryNameOf(cityState: string): string {
  const code = countryOfRegion(toStateCode(cityState.slice(cityState.lastIndexOf(',') + 1)))
  return COUNTRY_OPTIONS.find((o) => o.value === code)?.label ?? ''
}

/** "NC" or "North Carolina" → "NC", "ON" or "Ontario" → "ON"; anything
 *  unrecognised → '' (unpicked). */
export function toStateCode(state: string): string {
  const t = state.trim().toLowerCase()
  return [...US_STATE_OPTIONS, ...CA_PROVINCE_OPTIONS].find((o) => o.value.toLowerCase() === t || o.label.toLowerCase() === t)?.value ?? ''
}
