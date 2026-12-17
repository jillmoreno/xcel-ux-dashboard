/**
 * Icon registry — Font Awesome 7 Pro Light SVGs imported as React components.
 * Each icon is a thin wrapper that mirrors lucide-react's API surface
 * (`size` prop, currentColor inheritance, `aria-hidden`, className, style)
 * so existing call sites can swap with minimal changes.
 *
 * SVG sources: src/icons/<slug>.svg (FA Pro Light style).
 * Brand-file mapping: see icon-mapping table in .claude/skills/brands/cre.md
 */
import type { CSSProperties, SVGProps } from 'react'

// Raw SVG-as-React-component imports (vite-plugin-svgr).
import ArrowLeftSvg from './arrow-left.svg?react'
import ArrowLeftSolidSvg from './arrow-left-solid.svg?react'
import SquareSvg from './square.svg?react'
import SquareCheckSvg from './square-check.svg?react'
import CircleXmarkThinSvg from './circle-xmark-thin.svg?react'
import BarsSvg from './bars.svg?react'
import ArrowRightSvg from './arrow-right.svg?react'
import ArrowsRotateSvg from './arrows-rotate.svg?react'
import ArrowUpRightFromSquareSvg from './arrow-up-right-from-square.svg?react'
import ArrowRightFromBracketSvg from './arrow-right-from-bracket.svg?react'
import AwardSvg from './award.svg?react'
import AwardSolidSvg from './award-solid.svg?react'
import ArrowRightToLineSolidSvg from './arrow-right-to-line-solid.svg?react'
import BellSvg from './bell.svg?react'
import BoltSvg from './bolt.svg?react'
import BookSvg from './book.svg?react'
import BookFullSvg from './book-full.svg?react'
import BlogSvg from './blog.svg?react'
import BookOpenSvg from './book-open.svg?react'
import SignsPostSvg from './signs-post.svg?react'
import PersonRunningSvg from './person-running.svg?react'
import BooksSvg from './books.svg?react'
import BoxSvg from './box.svg?react'
import BriefcaseSvg from './briefcase.svg?react'
import CartShoppingSvg from './cart-shopping.svg?react'
import ChalkboardUserSvg from './chalkboard-user.svg?react'
import CheckSvg from './check.svg?react'
import ChevronDownSvg from './chevron-down.svg?react'
import ChevronUpSvg from './chevron-up.svg?react'
import ChevronRightSvg from './chevron-right.svg?react'
import CircleSvg from './circle-dashed.svg?react'
import CircleCheckSvg from './circle-check.svg?react'
// Solid + Regular weights, fetched from the Font Awesome API (7.3.1) on
// 2026-09-23 for the Compass LMS course rail (Figma 13:22 / 13:38 / 49:2922),
// which names these weights. The registry's default stays Light.
import CircleSolidSvg from './circle-solid.svg?react'
import CircleRegularSvg from './circle-regular.svg?react'
import CircleCheckSolidSvg from './circle-check-solid.svg?react'
import ShieldCheckSolidSvg from './shield-check-solid.svg?react'
import CrownSolidSvg from './crown-solid.svg?react'
import CircleCheckRegularSvg from './circle-check-regular.svg?react'
import ClockRegularSvg from './clock-regular.svg?react'
import HouseRegularSvg from './house-regular.svg?react'
import HouseBlankRegularSvg from './house-blank-regular.svg?react'
// Atlas Top Nav (Figma 160:616), fetched 2026-09-30 at 7.3.1.
import CircleLocationArrowRegularSvg from './circle-location-arrow-regular.svg?react'
// The Atlas Top Nav's My Learning button, fetched 2026-10-01 at 7.3.1.
import BookOpenRegularSvg from './book-open-regular.svg?react'
// The Atlas left rail's collapse button (Figma 174:1562), fetched 2026-10-01 at 7.3.1.
import SidebarRegularSvg from './sidebar-regular.svg?react'
// The Atlas Home V2 (Figma 161:662), fetched 2026-10-02 at 7.3.1.
import BookRegularSvg from './book-regular.svg?react'
import FileCertificateRegularSvg from './file-certificate-regular.svg?react'
import NotebookRegularSvg from './notebook-regular.svg?react'
import BallotCheckRegularSvg from './ballot-check-regular.svg?react'
import CircleInfoRegularSvg from './circle-info-regular.svg?react'
import PenFieldRegularSvg from './pen-field-regular.svg?react'
import ClipboardListCheckRegularSvg from './clipboard-list-check-regular.svg?react'
import AngleRightRegularSvg from './angle-right-regular.svg?react'
import ClipboardListRegularSvg from './clipboard-list-regular.svg?react'
import AngleRightSolidSvg from './angle-right-solid.svg?react'
import AngleDownSolidSvg from './angle-down-solid.svg?react'
import AngleDownRegularSvg from './angle-down-regular.svg?react'
import CalendarThinSvg from './calendar-thin.svg?react'
import FileCertificateThinSvg from './file-certificate-thin.svg?react'
import ClipboardListThinSvg from './clipboard-list-thin.svg?react'
import ChartLineUpThinSvg from './chart-line-up-thin.svg?react'
import BallotCheckThinSvg from './ballot-check-thin.svg?react'
import ClipboardListLightSvg from './clipboard-list-light.svg?react'
import ChartLineUpLightSvg from './chart-line-up-light.svg?react'
import BallotCheckLightSvg from './ballot-check-light.svg?react'
import FaceSmileLightSvg from './face-smile-light.svg?react'
import FaceGrinLightSvg from './face-grin-light.svg?react'
import FileCertificateLightSvg from './file-certificate-light.svg?react'
import FileCertificateSolidSvg from './file-certificate-solid.svg?react'
import BookThinSvg from './book-thin.svg?react'
import CardsBlankThinSvg from './cards-blank-thin.svg?react'
import ArrowDownSolidSvg from './arrow-down-solid.svg?react'
import HourglassClockThinSvg from './hourglass-clock-thin.svg?react'
import HourglassClockLightSvg from './hourglass-clock-light.svg?react'
import PenToSquareSolidSvg from './pen-to-square-solid.svg?react'
import AngleLeftRegularSvg from './angle-left-regular.svg?react'
import GaugeThinSvg from './gauge-thin.svg?react'
import GaugeLightSvg from './gauge-light.svg?react'
import GaugeSolidSvg from './gauge-solid.svg?react'
// The REAL Font Awesome Light `circle-user`, fetched 2026-10-01 at 7.3.1, for
// the Atlas header. `circle-user.svg` (CircleUser) is a hand-drawn stand-in
// from the original port — no FA licence header, simplified paths — and still
// serves the profile pages; swapping it there is a separate call.
import CircleUserLightSvg from './circle-user-light.svg?react'
import SlashForwardSolidSvg from './slash-forward-solid.svg?react'
// Compass course Overview (Figma 44:2211), fetched 2026-09-23 at 7.3.1.
import ArrowRotateLeftSvg from './arrow-rotate-left.svg?react'
import BullseyeSvg from './bullseye.svg?react'
import ArrowRightSolidSvg from './arrow-right-solid.svg?react'
// Compass Course Player controls bar (Figma 49:2963), fetched 2026-09-23 at
// 7.3.1 — Regular, as the design names, beside the registry's Light copies.
import CalendarRegularSvg from './calendar-regular.svg?react'
import FileLinesRegularSvg from './file-lines-regular.svg?react'
// 7.3.1 Regular (2026-11-18, Eric) — the Atlas account nav, at Quick Links' weight.
import UserRegularSvg from './user-regular.svg?react'
// FA Pro 7.2.0 `circle-user` (regular), from the desktop download — the Quick Links rail's Account row (2026-11-19).
import CircleUserRegularSvg from './circle-user-regular.svg?react'
// FA Pro 7.2.0 Light, from the desktop download — the account pages' admin-style nav (2026-11-19).
import HouseLightSvg from './house-light.svg?react'
import BookLightSvg from './book-light.svg?react'
// FA Pro 7.2.0 `square-list` (regular) — the transcripts table's Records column (2026-11-19).
import SquareListRegularSvg from './square-list-regular.svg?react'
// FA Pro 7.2.0 `download` (regular) — one weight up from `download.svg` (light), for Download Transcript (2026-11-19).
import DownloadRegularSvg from './download-regular.svg?react'
// FA Pro 7.2.0 `circle-exclamation` (regular) — My Courses' Course Error state (2026-11-19). `circle-exclamation.svg` is Light.
import CircleExclamationRegularSvg from './circle-exclamation-regular.svg?react'
import BellRegularSvg from './bell-regular.svg?react'
import ReceiptRegularSvg from './receipt-regular.svg?react'
import GiftRegularSvg from './gift-regular.svg?react'
import PlusRegularSvg from './plus-regular.svg?react'
import MagnifyingGlassRegularSvg from './magnifying-glass-regular.svg?react'
import GearRegularSvg from './gear-regular.svg?react'
import XmarkRegularSvg from './xmark-regular.svg?react'
import EnvelopeRegularSvg from './envelope-regular.svg?react'
import ChartSimpleSvg from './chart-simple.svg?react'
import SparklesSvg from './sparkles.svg?react'
import QrcodeSvg from './qrcode.svg?react'
import GlobeSvg from './globe.svg?react'
import BuildingSvg from './building.svg?react'
import ShieldCheckSvg from './shield-check.svg?react'
import LocationDotSvg from './location-dot.svg?react'
import UserGroupSvg from './user-group.svg?react'
import CircleDollarSvg from './circle-dollar.svg?react'
import GearSvg from './gear.svg?react'
import CloneSvg from './clone.svg?react'
import PlaySvg from './play.svg?react'
import ShareNodesSvg from './share-nodes.svg?react'
import DotSolidSvg from './dot-solid.svg?react'
import CircleDotSolidSvg from './circle-dot-solid.svg?react'
import ChevronDownRegularSvg from './chevron-down-regular.svg?react'
// Compass Rubi rail (Figma 49:3053), fetched 2026-09-23 at 7.3.1.
import PaperPlaneTopSolidSvg from './paper-plane-top-solid.svg?react'
// Compass course navigation footer (Figma 31:1221), fetched 2026-09-23 at 7.3.1.
import ChevronLeftSvg from './chevron-left.svg?react'
import CircleUserSvg from './circle-user.svg?react'
import CircleInfoSvg from './circle-info.svg?react'
import LoveseatSvg from './loveseat.svg?react'
import MugHotSvg from './mug-hot.svg?react'
import PersonRunningFastSvg from './person-running-fast.svg?react'
import CircleQuestionSvg from './circle-question.svg?react'
import ClockSvg from './clock.svg?react'
import CreditCardSvg from './credit-card.svg?react'
import CrownSvg from './crown.svg?react'
import DisplaySvg from './display.svg?react'
import DownloadSvg from './download.svg?react'
import MobileScreenSvg from './mobile-screen.svg?react'
import TabletScreenSvg from './tablet-screen.svg?react'
import BrowserWindowSvg from './browser-window.svg?react'
import SunSvg from './sun.svg?react'
import MoonSvg from './moon.svg?react'
import CircleHalfStrokeSvg from './circle-half-stroke.svg?react'
import SlidersSvg from './sliders.svg?react'
import EllipsisVerticalSvg from './ellipsis-vertical.svg?react'
import EyeSvg from './eye.svg?react'
import EyeSlashSvg from './eye-slash.svg?react'
import EnvelopeSvg from './envelope.svg?react'
import FileLinesSvg from './file-lines.svg?react'
import FlagSvg from './flag.svg?react'
import GaugeSvg from './gauge.svg?react'
import GemSvg from './gem.svg?react'
import GiftSvg from './gift.svg?react'
import GraduationCapSvg from './graduation-cap.svg?react'
import Grid2Svg from './grid-2.svg?react'
import HeartSvg from './heart.svg?react'
import HeartPulseSvg from './heart-pulse.svg?react'
import LightbulbSvg from './lightbulb.svg?react'
import LightbulbOnThinSvg from './lightbulb-on-thin.svg?react'
import LightbulbOnLightSvg from './lightbulb-on-light.svg?react'
import LightbulbSolidSvg from './lightbulb-solid.svg?react'
import BagShoppingPlusRegularSvg from './bag-shopping-plus-regular.svg?react'
import MountainSvg from './mountain.svg?react'
import HouseSvg from './house.svg?react'
import HouseSolidSvg from './house-solid.svg?react'
import BookFullSolidSvg from './book-full-solid.svg?react'
import BooksSolidSvg from './books-solid.svg?react'
import GemSolidSvg from './gem-solid.svg?react'
import Grid2SolidSvg from './grid-2-solid.svg?react'
import LifeRingSolidSvg from './life-ring-solid.svg?react'
import MegaphoneSolidSvg from './megaphone-solid.svg?react'
import NotebookSolidSvg from './notebook-solid.svg?react'
import PodcastSolidSvg from './podcast-solid.svg?react'
import SignsPostSolidSvg from './signs-post-solid.svg?react'
import HourglassClockSvg from './hourglass-clock.svg?react'
import CalendarDaySvg from './calendar-day.svg?react'
import CalendarExclamationSvg from './calendar-exclamation.svg?react'
import CalendarExclamationThinSvg from './calendar-exclamation-thin.svg?react'
import CalendarPenSvg from './calendar-pen.svg?react'
import TrashSvg from './trash.svg?react'
import ThumbtackSvg from './thumbtack.svg?react'
import CircleExclamationSvg from './circle-exclamation.svg?react'
import TriangleExclamationSvg from './triangle-exclamation.svg?react'
import ClipboardListSvg from './clipboard-list.svg?react'
import PenToSquareSvg from './pen-to-square.svg?react'
import NotebookSvg from './notebook.svg?react'
import ShoePrintsSvg from './shoe-prints.svg?react'
import PizzaSliceSvg from './pizza-slice.svg?react'
import AwardThinSvg from './award-thin.svg?react'
import BookOpenThinSvg from './book-open-thin.svg?react'
import BooksThinSvg from './books-thin.svg?react'
import BooksRegularSvg from './books-regular.svg?react'
import GemThinSvg from './gem-thin.svg?react'
import GraduationCapThinSvg from './graduation-cap-thin.svg?react'
import BadgeCheckThinSvg from './badge-check-thin.svg?react'
import CrownThinSvg from './crown-thin.svg?react'
import IdCardSvg from './id-card.svg?react'
import LockSvg from './lock.svg?react'
import LockSolidSvg from './lock-solid.svg?react'
import LockRegularSvg from './lock-regular.svg?react'
import MagnifyingGlassSvg from './magnifying-glass.svg?react'
import MegaphoneSvg from './megaphone.svg?react'
import MessageCircleSvg from './message-circle.svg?react'
import LifeRingSvg from './life-ring.svg?react'
import PhoneSvg from './phone.svg?react'
import MinusSvg from './minus.svg?react'
import PlusSvg from './plus.svg?react'
import PrintSvg from './print.svg?react'
import ReceiptSvg from './receipt.svg?react'
import RobotSvg from './robot.svg?react'
import CompassMarkSvg from './compass-mark.svg?react'
import RubiLogoSvg from './rubi-logo.svg?react'
import RubiMarkSvg from './rubi-mark.svg?react'
import RubiWordmarkSvg from './rubi-wordmark.svg?react'
import ShareFromSquareSvg from './share-from-square.svg?react'
import StarSvg from './star.svg?react'
import StarSolidSvg from './star-solid.svg?react'
import PodcastSvg from './podcast.svg?react'
import TableCellsRowsSvg from './table-cells-rows.svg?react'
import TableListSvg from './table-list.svg?react'
import UserSvg from './user.svg?react'
import UserSlashSvg from './user-slash.svg?react'
import UsersSvg from './users.svg?react'
import VideoSvg from './video.svg?react'
import FacebookSvg from './facebook.svg?react'
import XmarkSvg from './xmark.svg?react'
import LocationDotRegularSvg from './location-dot-regular.svg?react'
import ListTreeRegularSvg from './list-tree-regular.svg?react'
import GaugeRegularSvg from './gauge-regular.svg?react'
import WatchLightSvg from './watch-light.svg?react'
import EllipsisVerticalSolidSvg from './ellipsis-vertical-solid.svg?react'
import AlarmExclamationRegularSvg from './alarm-exclamation-regular.svg?react'
import CircleXRegularSvg from './circle-x-regular.svg?react'
import PlayPauseRegularSvg from './play-pause-regular.svg?react'

type LucideLikeProps = {
  size?: number
  className?: string
  style?: CSSProperties
  'aria-hidden'?: boolean | 'true' | 'false'
  'aria-label'?: string
  /** Ignored — included for API parity with lucide-react. FA SVGs use a fixed stroke. */
  strokeWidth?: number
}

function makeIcon(Svg: React.FC<SVGProps<SVGSVGElement>>) {
  return function Icon({ size = 16, className, style, ...rest }: LucideLikeProps) {
    // strokeWidth is accepted for lucide-react API parity but has no visible
    // effect on FA fill-rendered SVGs — pass-through is harmless on <svg>.
    const { strokeWidth: _strokeWidth, ...svgProps } = rest
    void _strokeWidth
    return (
      <Svg
        width={size}
        height={size}
        className={className}
        style={{
          display: 'inline-block',
          verticalAlign: 'middle',
          fill: 'currentColor',
          // Some FA Pro icons (Award, etc.) have path content with negative-Y
          // that lives outside the viewBox top. Default SVG overflow:hidden
          // clips that. Allowing overflow lets the full glyph render inside
          // the icon's bounding box.
          overflow: 'visible',
          ...style,
        }}
        focusable={false}
        {...svgProps}
      />
    )
  }
}

/* Names below mirror lucide-react identifiers used in the codebase
   (see brand file's icon-mapping table). The right-hand SVG is the
   FA 7 Pro Light source. */
export const ArrowLeft = makeIcon(ArrowLeftSvg)
export const ArrowLeftSolid = makeIcon(ArrowLeftSolidSvg) // FA: arrow-left (solid), 7.3.1
export const Square = makeIcon(SquareSvg) // FA: square (light), 7.3.1
export const SquareCheck = makeIcon(SquareCheckSvg) // FA: square-check (light), 7.3.1
export const CircleXmarkThin = makeIcon(CircleXmarkThinSvg) // FA: circle-xmark (thin), 7.3.1
export const Bars = makeIcon(BarsSvg) // FA: bars (hamburger)
export const ArrowRight = makeIcon(ArrowRightSvg)
export const ArrowsRotate = makeIcon(ArrowsRotateSvg) // FA: arrows-rotate (renewal)
export const ArrowUpRightFromSquare = makeIcon(ArrowUpRightFromSquareSvg)
export const Award = makeIcon(AwardSvg)
export const AwardSolid = makeIcon(AwardSolidSvg) // FA Free solid award
// FA Pro 7.3.1 SOLID `arrow-right-to-line` — the rail's collapse/expand handle,
// supplied 2026-09-17. The LEFT-to-line twin is this glyph rotated 180°: the two
// are exact mirrors, so a transform gives FA's own `arrow-left-to-line` without
// vendoring a second file or hand-authoring a path (which this repo's rule
// forbids). SOLID rather than Light, which is what was supplied — and it holds
// up at the 14px the handle renders: a light-weight arrow into a hairline is
// mush at that size.
export const ArrowRightToLineSolid = makeIcon(ArrowRightToLineSolidSvg)
export const Bell = makeIcon(BellSvg)
export const Bolt = makeIcon(BoltSvg) // FA: bolt
export const Book = makeIcon(BookSvg) // FA: book (closed)
export const Books = makeIcon(BooksSvg) // FA: books (stacked)
export const BookFull = makeIcon(BookFullSvg) // FA: book (full)
export const Blog = makeIcon(BlogSvg) // FA: blog (regular)
export const BookOpen = makeIcon(BookOpenSvg)
export const SignsPost = makeIcon(SignsPostSvg) // FA: signs-post
export const PersonRunning = makeIcon(PersonRunningSvg) // FA: person-running
export const Briefcase = makeIcon(BriefcaseSvg)
export const ChalkboardUser = makeIcon(ChalkboardUserSvg)
export const Check = makeIcon(CheckSvg)
export const ChevronDown = makeIcon(ChevronDownSvg)
export const ChevronUp = makeIcon(ChevronUpSvg) // FA: chevron-up
export const ChevronRight = makeIcon(ChevronRightSvg)
export const ChevronLeft = makeIcon(ChevronLeftSvg) // FA: chevron-left
export const Circle = makeIcon(CircleSvg) // FA: circle-dashed (used for Not Started status)
export const CircleCheck = makeIcon(CircleCheckSvg) // FA: circle-check
// Non-Light weights — the suffix names the weight (see `.font-awesome.md`).
// NOTE `CircleSolid` / `CircleRegular` are FA's plain `circle`, unlike
// `Circle` above, which is `circle-dashed`.
export const CircleSolid = makeIcon(CircleSolidSvg) // FA: circle (solid)
export const CircleRegular = makeIcon(CircleRegularSvg) // FA: circle (regular)
export const CircleCheckSolid = makeIcon(CircleCheckSolidSvg) // FA: circle-check (solid)
export const ShieldCheckSolid = makeIcon(ShieldCheckSolidSvg) // FA: shield-check (solid)
export const CrownSolid = makeIcon(CrownSolidSvg) // FA: crown (solid)
export const CircleCheckRegular = makeIcon(CircleCheckRegularSvg) // FA: circle-check (regular)
export const ClockRegular = makeIcon(ClockRegularSvg) // FA: clock (regular)
export const HouseRegular = makeIcon(HouseRegularSvg) // FA: house (regular)
export const HouseBlankRegular = makeIcon(HouseBlankRegularSvg) // FA: house-blank (regular)
export const CircleLocationArrowRegular = makeIcon(CircleLocationArrowRegularSvg) // FA: circle-location-arrow (regular)
export const BookOpenRegular = makeIcon(BookOpenRegularSvg) // FA: book-open (regular)
export const SidebarRegular = makeIcon(SidebarRegularSvg) // FA: sidebar (regular)
export const BookRegular = makeIcon(BookRegularSvg) // FA: book (regular)
export const FileCertificateRegular = makeIcon(FileCertificateRegularSvg) // FA: file-certificate (regular)
export const NotebookRegular = makeIcon(NotebookRegularSvg) // FA: notebook (regular)
export const BallotCheckRegular = makeIcon(BallotCheckRegularSvg) // FA: ballot-check (regular)
export const CircleInfoRegular = makeIcon(CircleInfoRegularSvg) // FA: circle-info (regular)
export const PenFieldRegular = makeIcon(PenFieldRegularSvg) // FA: pen-field (regular)
export const ClipboardListCheckRegular = makeIcon(ClipboardListCheckRegularSvg) // FA: clipboard-list-check (regular)
export const AngleRightRegular = makeIcon(AngleRightRegularSvg) // FA: angle-right (regular)
export const ClipboardListRegular = makeIcon(ClipboardListRegularSvg) // FA: clipboard-list (regular)
export const AngleRightSolid = makeIcon(AngleRightSolidSvg) // FA: angle-right (solid)
export const AngleDownSolid = makeIcon(AngleDownSolidSvg) // FA: angle-down (solid)
export const AngleDownRegular = makeIcon(AngleDownRegularSvg) // FA: angle-down (regular)
export const CalendarThin = makeIcon(CalendarThinSvg) // FA: calendar (thin)
export const FileCertificateThin = makeIcon(FileCertificateThinSvg) // FA: file-certificate (thin)
export const ClipboardListThin = makeIcon(ClipboardListThinSvg) // FA: clipboard-list (thin)
export const ChartLineUpThin = makeIcon(ChartLineUpThinSvg) // FA: chart-line-up (thin)
export const BallotCheckThin = makeIcon(BallotCheckThinSvg) // FA: ballot-check (thin)
export const ClipboardListLight = makeIcon(ClipboardListLightSvg) // FA: clipboard-list (light)
export const ChartLineUpLight = makeIcon(ChartLineUpLightSvg) // FA: chart-line-up (light)
export const BallotCheckLight = makeIcon(BallotCheckLightSvg) // FA: ballot-check (light)
export const FaceSmileLight = makeIcon(FaceSmileLightSvg) // FA: face-smile (light)
export const FaceGrinLight = makeIcon(FaceGrinLightSvg) // FA: face-grin (light)
export const FileCertificateLight = makeIcon(FileCertificateLightSvg) // FA: file-certificate (light)
export const FileCertificateSolid = makeIcon(FileCertificateSolidSvg) // FA: file-certificate (solid)
export const BookThin = makeIcon(BookThinSvg) // FA: book (thin)
export const CardsBlankThin = makeIcon(CardsBlankThinSvg) // FA: cards-blank (thin)
export const ArrowDownSolid = makeIcon(ArrowDownSolidSvg) // FA: arrow-down (solid)
export const HourglassClockThin = makeIcon(HourglassClockThinSvg) // FA: hourglass-clock (thin)
export const HourglassClockLight = makeIcon(HourglassClockLightSvg) // FA: hourglass-clock (light)
export const PenToSquareSolid = makeIcon(PenToSquareSolidSvg) // FA: pen-to-square (solid)
export const AngleLeftRegular = makeIcon(AngleLeftRegularSvg) // FA: angle-left (regular)
export const GaugeThin = makeIcon(GaugeThinSvg) // FA: gauge (thin)
export const GaugeLight = makeIcon(GaugeLightSvg) // FA: gauge (light)
export const GaugeSolid = makeIcon(GaugeSolidSvg) // FA: gauge (solid)
export const CircleUserLight = makeIcon(CircleUserLightSvg) // FA: circle-user (light, genuine)
export const SlashForwardSolid = makeIcon(SlashForwardSolidSvg) // FA: slash-forward (solid)
export const ArrowRotateLeft = makeIcon(ArrowRotateLeftSvg) // FA: arrow-rotate-left
export const Bullseye = makeIcon(BullseyeSvg) // FA: bullseye
export const ArrowRightSolid = makeIcon(ArrowRightSolidSvg) // FA: arrow-right (solid)
export const CalendarRegular = makeIcon(CalendarRegularSvg) // FA: calendar (regular)
export const FileLinesRegular = makeIcon(FileLinesRegularSvg) // FA: file-lines (regular)
export const UserRegular = makeIcon(UserRegularSvg) // FA: user (regular)
export const CircleUserRegular = makeIcon(CircleUserRegularSvg) // FA: circle-user (regular)
export const HouseLight = makeIcon(HouseLightSvg) // FA: house (light)
export const BookLight = makeIcon(BookLightSvg) // FA: book (light)
export const SquareListRegular = makeIcon(SquareListRegularSvg) // FA: square-list (regular)
export const DownloadRegular = makeIcon(DownloadRegularSvg) // FA: download (regular)
export const CircleExclamationRegular = makeIcon(CircleExclamationRegularSvg) // FA: circle-exclamation (regular)
export const BellRegular = makeIcon(BellRegularSvg) // FA: bell (regular)
export const ReceiptRegular = makeIcon(ReceiptRegularSvg) // FA: receipt (regular)
export const GiftRegular = makeIcon(GiftRegularSvg) // FA: gift (regular)
export const PlusRegular = makeIcon(PlusRegularSvg) // FA: plus (regular)
export const MagnifyingGlassRegular = makeIcon(MagnifyingGlassRegularSvg) // FA: magnifying-glass (regular)
export const GearRegular = makeIcon(GearRegularSvg) // FA: gear (regular)
export const XmarkRegular = makeIcon(XmarkRegularSvg) // FA: xmark (regular)
export const EnvelopeRegular = makeIcon(EnvelopeRegularSvg) // FA: envelope (regular) — Atlas Admin's Send me a sample
export const ChartSimple = makeIcon(ChartSimpleSvg) // FA: chart-simple (light) — Atlas Admin's Reports
export const Sparkles = makeIcon(SparklesSvg) // FA: sparkles (light) — Atlas Admin's Quick assign
export const Qrcode = makeIcon(QrcodeSvg) // FA: qrcode (light) — Atlas Admin's empty Students
export const Globe = makeIcon(GlobeSvg) // FA: globe (light) — Atlas Admin's Learning Center
export const Building = makeIcon(BuildingSvg) // FA: building (light) — Atlas Admin's Teams tree
export const ShieldCheck = makeIcon(ShieldCheckSvg) // FA: shield-check (light) — Atlas Admin's regulatory groups
export const LocationDot = makeIcon(LocationDotSvg) // FA: location-dot (light) — Atlas Admin's user menu
export const UserGroup = makeIcon(UserGroupSvg) // FA: user-group (light) — Atlas Admin's user menu
export const CircleDollar = makeIcon(CircleDollarSvg) // FA: circle-dollar (light) — Atlas Admin's user menu
export const Gear = makeIcon(GearSvg) // FA: gear (light) — Atlas Admin's Settings
export const Clone = makeIcon(CloneSvg) // FA: clone (light) — Atlas Admin's Reports
export const Play = makeIcon(PlaySvg) // FA: play (light) — Atlas Admin's Reports
export const ShareNodes = makeIcon(ShareNodesSvg) // FA: share-nodes (light) — Atlas Admin's Reports
export const DotSolid = makeIcon(DotSolidSvg) // FA: dot (solid)
export const CircleDotSolid = makeIcon(CircleDotSolidSvg) // FA: circle-dot (solid)
export const ChevronDownRegular = makeIcon(ChevronDownRegularSvg) // FA: chevron-down (regular)
export const PaperPlaneTopSolid = makeIcon(PaperPlaneTopSolidSvg) // FA: paper-plane-top (solid)
export const CircleUser = makeIcon(CircleUserSvg) // FA: circle-user
export const CircleInfo = makeIcon(CircleInfoSvg)
/* The three Study Pace plans' marks — Loveseat = Steady & Relaxed, MugHot =
   Recommended, PersonRunningFast = Focused & Quick. Solid weights, unlike most
   of this registry's Light set, because they read as SYMBOLS beside a label at
   14px rather than as UI glyphs. */
export const Loveseat = makeIcon(LoveseatSvg)
export const MugHot = makeIcon(MugHotSvg)
export const PersonRunningFast = makeIcon(PersonRunningFastSvg) // FA: circle-info
export const Clock = makeIcon(ClockSvg)
export const CreditCard = makeIcon(CreditCardSvg)
export const Crown = makeIcon(CrownSvg)
export const Download = makeIcon(DownloadSvg)
export const Eye = makeIcon(EyeSvg)
export const EyeSlash = makeIcon(EyeSlashSvg) // FA: eye-slash ("Hide Details")
export const Envelope = makeIcon(EnvelopeSvg) // FA: envelope (Send Reminder)
export const FileText = makeIcon(FileLinesSvg) // FA: file-lines
export const Flag = makeIcon(FlagSvg)
export const Facebook = makeIcon(FacebookSvg) // FA Free brand: facebook (solid circle)
// FA: gauge-high (7.3.1 light), supplied 2026-09-10 — replaced a 6.6.0
// `gauge-simple-high`. Same diagonal `-high` needle, which is what makes it
// read as a dial rather than an arrow in a circle at the rail's 17px; the
// change is the tick dots and the FA7 generation, which matches the ~70 other
// 7.x icons here.
export const Gauge = makeIcon(GaugeSvg)
export const Gem = makeIcon(GemSvg)
export const Gift = makeIcon(GiftSvg) // FA: gift (Gift Recipients)
export const GraduationCap = makeIcon(GraduationCapSvg)
export const Grid = makeIcon(Grid2Svg) // FA: grid-2
export const Heart = makeIcon(HeartSvg)
export const HeartPulse = makeIcon(HeartPulseSvg)
export const Lightbulb = makeIcon(LightbulbSvg)
export const LightbulbOnThin = makeIcon(LightbulbOnThinSvg) // FA: lightbulb-on (thin) — Additional resources band, 2026-12-10
export const LightbulbSolid = makeIcon(LightbulbSolidSvg) // FA: lightbulb (solid) — the sheet's Additional resources box head, 2026-12-17
export const LightbulbOnLight = makeIcon(LightbulbOnLightSvg) // FA: lightbulb-on (light) — My Courses card's Additional Resources link, 2026-12-17
export const BagShoppingPlusRegular = makeIcon(BagShoppingPlusRegularSvg) // FA: bag-shopping-plus (regular) — Home's optional-purchase Exam Prep rows, 2026-12-15
export const Mountain = makeIcon(MountainSvg)
export const House = makeIcon(HouseSvg)
export const HouseSolid = makeIcon(HouseSolidSvg) // FA solid house — active nav state
export const BookFullSolid = makeIcon(BookFullSolidSvg) // FA solid book — active nav state
export const LibrarySolid = makeIcon(BooksSolidSvg) // FA solid books — active nav state
export const GemSolid = makeIcon(GemSolidSvg) // FA solid gem — active nav state
export const GridSolid = makeIcon(Grid2SolidSvg) // FA solid grid-2 — active nav state
export const LifeRingSolid = makeIcon(LifeRingSolidSvg) // FA solid life-ring — active nav state
export const MegaphoneSolid = makeIcon(MegaphoneSolidSvg) // FA solid megaphone — active nav state
export const NotebookSolid = makeIcon(NotebookSolidSvg) // FA solid notebook — active nav state
export const PodcastSolid = makeIcon(PodcastSolidSvg) // FA solid podcast — active nav state
export const SignsPostSolid = makeIcon(SignsPostSolidSvg) // FA sharp-solid signs-post — active nav state
export const HourglassClock = makeIcon(HourglassClockSvg)
export const CalendarDay = makeIcon(CalendarDaySvg)
export const CalendarExclamation = makeIcon(CalendarExclamationSvg)
/* The Thin cut, for the 34px slot in the extension band (2026-12-08) — the
   column it lines up with is Thin, and the Light one reads a family heavier
   rather than a size larger. */
export const CalendarExclamationThin = makeIcon(CalendarExclamationThinSvg)
export const CalendarPen = makeIcon(CalendarPenSvg)
export const Trash = makeIcon(TrashSvg)
export const Thumbtack = makeIcon(ThumbtackSvg) // FA: thumbtack
export const CircleExclamation = makeIcon(CircleExclamationSvg)
export const TriangleExclamation = makeIcon(TriangleExclamationSvg)
export const ClipboardList = makeIcon(ClipboardListSvg)
export const PenToSquare = makeIcon(PenToSquareSvg)
export const Notebook = makeIcon(NotebookSvg)
export const ShoePrints = makeIcon(ShoePrintsSvg)
export const PizzaSlice = makeIcon(PizzaSliceSvg)
export const AwardThin = makeIcon(AwardThinSvg)
export const BookOpenThin = makeIcon(BookOpenThinSvg)
export const LibraryThin = makeIcon(BooksThinSvg)
export const BooksRegular = makeIcon(BooksRegularSvg) // FA: books (regular)
export const GemThin = makeIcon(GemThinSvg)
export const GraduationCapThin = makeIcon(GraduationCapThinSvg)
export const BadgeCheckThin = makeIcon(BadgeCheckThinSvg)
export const CrownThin = makeIcon(CrownThinSvg)
export const HelpCircle = makeIcon(CircleQuestionSvg) // FA: circle-question
export const IdCard = makeIcon(IdCardSvg)
export const Layout = makeIcon(TableCellsRowsSvg) // FA: table-cells-rows
export const Table = makeIcon(TableListSvg) // FA: table-list
export const Library = makeIcon(BooksSvg) // FA: books
export const Lock = makeIcon(LockSvg)
export const LockRegular = makeIcon(LockRegularSvg) // FA: lock (regular)
export const LockSolid = makeIcon(LockSolidSvg)
export const LogOut = makeIcon(ArrowRightFromBracketSvg) // FA: arrow-right-from-bracket
export const MagnifyingGlass = makeIcon(MagnifyingGlassSvg) // FA: magnifying-glass
export const Megaphone = makeIcon(MegaphoneSvg) // FA: bullhorn / megaphone
export const MessageCircle = makeIcon(MessageCircleSvg) // FA: comment / message
export const LifeRing = makeIcon(LifeRingSvg) // FA: life-ring (customer support)
export const Phone = makeIcon(PhoneSvg) // FA: phone (contact us)
export const Minus = makeIcon(MinusSvg)
export const MobileScreen = makeIcon(MobileScreenSvg) // FA: mobile-screen
export const TabletScreen = makeIcon(TabletScreenSvg) // FA: tablet-screen-button
export const Monitor = makeIcon(DisplaySvg) // FA: display
export const BrowserWindow = makeIcon(BrowserWindowSvg) // browser window (demo-frame preview)
export const Sun = makeIcon(SunSvg) // FA: sun (light-mode affordance)
export const Moon = makeIcon(MoonSvg) // FA: moon (dark-mode affordance)
export const CircleHalf = makeIcon(CircleHalfStrokeSvg) // FA: circle-half-stroke (dim-mode affordance)
export const Sliders = makeIcon(SlidersSvg) // FA: sliders (preferences affordance)
export const MoreVertical = makeIcon(EllipsisVerticalSvg) // FA: ellipsis-vertical
export const Package = makeIcon(BoxSvg) // FA: box
export const Plus = makeIcon(PlusSvg)
export const Printer = makeIcon(PrintSvg) // FA: print
export const Receipt = makeIcon(ReceiptSvg)
export const Robot = makeIcon(RobotSvg)
export const CompassMark = makeIcon(CompassMarkSvg) // Compass brand mark (monochrome / currentColor)
export const RubiLogo = makeIcon(RubiLogoSvg) // Rubi logo mark (monochrome / currentColor)

/**
 * Rubi brand logo — multicolor (the hexagonal mark is the brand red
 * `#C8203A`; the wordmark renders in `--color-neutral-darkest`). Skips
 * `makeIcon` because the SVG paints with explicit fills + the parts have
 * a different aspect ratio than the square FA icons.
 *
 * Use `<RubiMark />` for the hexagonal badge alone (120 × 135 viewBox) and
 * `<RubiWordmark />` for the "Rubi" wordmark text (263 × 98 viewBox).
 */
type RubiArtProps = {
  width?: number | string
  height?: number | string
  className?: string
  style?: CSSProperties
  'aria-hidden'?: boolean | 'true' | 'false'
  'aria-label'?: string
}
export function RubiMark({ width = 24, height, className, style, ...rest }: RubiArtProps) {
  return (
    <RubiMarkSvg
      width={width}
      height={height ?? (typeof width === 'number' ? Math.round((width * 135) / 120) : undefined)}
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}
      {...rest}
    />
  )
}
export function RubiWordmark({ width = 80, height, className, style, ...rest }: RubiArtProps) {
  return (
    <RubiWordmarkSvg
      width={width}
      height={height ?? (typeof width === 'number' ? Math.round((width * 98) / 263) : undefined)}
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}
      {...rest}
    />
  )
}
export const Search = makeIcon(MagnifyingGlassSvg) // FA: magnifying-glass
export const Share2 = makeIcon(ShareFromSquareSvg) // FA: share-from-square
export const ShoppingCart = makeIcon(CartShoppingSvg) // FA: cart-shopping
export const Star = makeIcon(StarSvg)
export const StarSolid = makeIcon(StarSolidSvg)
export const Podcast = makeIcon(PodcastSvg)
export const User = makeIcon(UserSvg)
export const UserSlash = makeIcon(UserSlashSvg) // FA: user-slash
export const Users = makeIcon(UsersSvg)
export const Video = makeIcon(VideoSvg)
export const X = makeIcon(XmarkSvg) // FA: xmark
// The Atlas course card's icons — Figma 706:2416 (2026-11-12, Eric).
export const LocationDotRegular = makeIcon(LocationDotRegularSvg) // FA: location-dot (regular)
export const ListTreeRegular = makeIcon(ListTreeRegularSvg) // FA: list-tree (regular)
export const GaugeRegular = makeIcon(GaugeRegularSvg) // FA: gauge (regular)
export const WatchLight = makeIcon(WatchLightSvg) // FA: watch (light)
export const EllipsisVerticalSolid = makeIcon(EllipsisVerticalSolidSvg) // FA: ellipsis-vertical (solid)
// The Atlas course card's status pills — Figma 710:2531–2551 (2026-11-12, Eric).
export const AlarmExclamationRegular = makeIcon(AlarmExclamationRegularSvg) // FA: alarm-exclamation (regular)
export const CircleXRegular = makeIcon(CircleXRegularSvg) // FA: circle-x (regular)
export const PlayPauseRegular = makeIcon(PlayPauseRegularSvg) // FA: play-pause (regular)
