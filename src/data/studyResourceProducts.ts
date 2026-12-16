/**
 * THE STUDY RESOURCES ON SALE FROM HOME — the products the Home pop-ups draw (`AtlasFlashcardsProductModal`), the
 * resource cart lists (`AtlasResourceCartPage`) and the checkout charges (`cartPackage` in `xcelCourseFinder`).
 *
 * Moved here out of the pop-up's file on 2026-12-16 (Eric: "Upon clicking the checkout button load the content from
 * the cart into the checkout page/process"), so the checkout's data can read them without importing a component. The
 * pop-up re-exports every name, so nothing that imported them from there changed. Each product's content and where it
 * came from is noted on it.
 */
export type ResourceProduct = {
  eyebrow: string
  title: string
  price: string
  cta: string
  description: string
  includedIntro: string
  included: readonly string[]
  expect: string
  regulatory: string
  regulatoryLink: string
  facts: [string, string][]
  /** The cart's `?item=` key. With one, Add to Cart opens the product in the cart in a new tab (2026-12-16). */
  cartKey?: string
}

/** The cart page Add to Cart opens, and its item parameter — see `AtlasResourceCartPage`. */
export const RESOURCE_CART_PATH = '/resource-cart'
export const RESOURCE_CART_PARAM = 'item'

export const FLASHCARDS_PRODUCT: ResourceProduct = {
  eyebrow: 'Study Tools & Reviews',
  title: 'Flashcards - Life, Health, and Accident Insurance',
  price: '$25.00',
  cta: 'Add to Cart',
  description:
    'Online Flashcards are designed to be an additional study tool to supplement your insurance training. Review and test your knowledge of Life, Accident and Health insurance concepts and terms with question/answers, and terms/definitions formats. Online Flashcards are organized by chapter and students can drill into relevant insurance exam-specific content to be more confident on the exam.',
  includedIntro: 'This online study tool:',
  included: [
    'Provides access to 800+ virtual flashcards',
    'Tests your retention of the most important topics and concepts',
    'Allows you to focus on the topics needing additional prep',
  ],
  expect:
    'This study tool allows you to test yourself whenever, wherever. All you need is a device (computer, tablet or smartphone) with internet access.',
  regulatory:
    'Online Flashcards are designed to supplement your training program and help you prepare to pass your state exam. This optional study tool is not approved to replace any required education. You will not receive a course completion certificate or education credit for completion.',
  regulatoryLink: 'View your state’s insurance licensing requirements',
  facts: [
    ['Format:', 'Online Self-Paced'],
    ['Education Type:', 'Study Tools and Reviews'],
    ['Line of Authority:', 'Life and Health'],
    ['Language:', 'English'],
    ['Credit Hours:', '5'],
  ],
  cartKey: 'flashcards',
}

export const LIVESTREAM_PRODUCT: ResourceProduct = {
  eyebrow: 'Study Tools & Reviews',
  title: 'Livestream Exam Review - Life and Health',
  price: '$50.00',
  cta: 'Add to Cart',
  description:
    'Livestream Exam Review is a 1-day highly focused, advanced review class to help students better understand challenging national topics before taking the Life, Accident & Health Insurance Licensing Exam. It is ideal for those who want a review before their exam or those having difficulty grasping critical topics in their self-studying.',
  includedIntro: 'This Livestream Exam Review provides:',
  included: [
    'A review of the most up-to-date and relevant insurance topics',
    'Convenient classes available weekly on most Fridays',
    'The Opportunity to engage and ask questions with experienced instructors',
    'Helpful tips for passing the exam',
  ],
  expect:
    'This Livestream Exam Review is available most Fridays with Life Insurance topics covered in the morning and Health Insurance topics covered in the afternoon. All you need is a device (computer, tablet or smartphone) with internet access.',
  regulatory:
    'Livestream Exam Review is designed to supplement your training program and help you prepare to pass your state exam. This optional study tool is not approved to replace any required education. You will not receive a course completion certificate or education credit for completion.',
  regulatoryLink: 'View your state’s insurance licensing requirements',
  facts: [
    ['Format:', 'Online Instructor-Led'],
    ['Education Type:', 'Study Tools and Reviews'],
    ['Line of Authority:', 'Life and Health'],
    ['Language:', 'English'],
    ['Credit Hours:', '8'],
  ],
}

/* THE ON-DEMAND LECTURE VIDEO (2026-12-16, Eric: "edit the pop-up from its learn more link to the content here") —
 * xcelsolutions.com/on-demand-lecture-video-life-and-health-insurance-615us040008a00, as it read that day. It replaced
 * the livestream review as the band's second resource; LIVESTREAM_PRODUCT above is kept, unreferenced, to bring back. */
export const LECTURE_VIDEO_PRODUCT: ResourceProduct = {
  eyebrow: 'Study Tools & Reviews',
  title: 'On-demand Lecture Video - Life and Health Insurance',
  price: '$50.00',
  cta: 'Add to Cart',
  description:
    'The Recorded Exam Review is a recorded version of our popular livestream review class designed to help students better understand challenging Life and Health topics before taking their Life and Health Licensing Exam. It is ideal for those who want a highly focused, advanced review before their exam or those having difficulty grasping critical topics in their self-studying. Students may watch the recording on their own time by playing and pausing as needed.',
  includedIntro: 'This Recorded Exam Review provides:',
  included: [
    'A review of the most up-to-date and relevant insurance topics',
    'The ability to pause, rewind, fast-forward, or use bookmarks to review specific topics',
    'Helpful tips for passing the exam',
    'Flexibility to watch on your schedule',
  ],
  expect:
    'This Recorded Exam Review is available to watch on your own time so you may play and pause. All you need is a device (computer, tablet or smartphone) with internet access.',
  regulatory:
    'Recorded Exam Review is designed to supplement your training program and help you prepare to pass your state exam. This optional study tool is not approved to replace any required education. You will not receive a course completion certificate or education credit for completion.',
  regulatoryLink: 'View your state’s insurance licensing requirements',
  facts: [
    ['Format:', 'Online Self-Paced Video'],
    ['Education Type:', 'Study Tools and Reviews'],
    ['Line of Authority:', 'Life and Health'],
    ['Language:', 'English'],
    ['Credit Hours:', '14'],
  ],
  cartKey: 'lecture-video',
}

/** The product a cart address names, or null for an empty cart. */
export function resourceProductFor(key: string | null): ResourceProduct | null {
  return [FLASHCARDS_PRODUCT, LECTURE_VIDEO_PRODUCT].find((p) => p.cartKey != null && p.cartKey === key) ?? null
}
