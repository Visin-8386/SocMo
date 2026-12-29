/**
 * CareerBlueprint — schema đa ngành.
 * Mọi nội dung riêng của một nghề nằm trong file data (vd: data/careers/chef.ts
 * và chef.dishes.ts). Khung giao diện chỉ đọc blueprint này.
 */

export type TraitId = string;
export type ArchetypeId = string;
export type SkillLevel = 1 | 2 | 3;

/** Tham chiếu kiểm chứng cho thông tin về luật, nhiệt độ an toàn, lộ trình học. */
export interface FactSource {
  statement: string;
  sourceName: string;
  sourceUrl?: string;
  /** Ngày kiểm chứng dạng YYYY-MM-DD. Bỏ trống nếu chưa kiểm chứng được. */
  verifiedAt?: string;
  /** true = cần giáo viên/người phụ trách duyệt trước khi dùng chính thức. */
  needsReview?: boolean;
}

export interface CareerTrait {
  id: TraitId;
  label: string;
  description: string;
}

export interface CareerArchetype {
  id: ArchetypeId;
  title: string;
  tagline: string;
  description: string;
  icon: "flame" | "sparkles" | "compass" | "heart" | "chef" | "star";
  brightSpot: string;
  toGrow: string;
  /** Vector trọng số trên 5 tố chất — khớp bằng cosine similarity, hòa điểm phân xử theo thứ tự blueprint. */
  vector: Partial<Record<TraitId, number>>;
}

export interface QuizOption {
  id: string;
  label: string;
  hint: string;
  scores: Partial<Record<TraitId, number>>;
  archetypeId: ArchetypeId;
}

export interface QuizQuestion {
  id: string;
  question: string;
  context?: string;
  options: QuizOption[];
}

export interface StrengthOption {
  id: string;
  label: string;
  description: string;
}

export interface TimelineMoment {
  id: string;
  time: string;
  title: string;
  summary: string;
  detail: string;
  tags: string[];
}

export interface EnvironmentCard {
  id: string;
  title: string;
  subtitle: string;
  imageCaption: string;
  frontText: string;
  pros: string[];
  cons: string[];
}

export interface MythPair {
  id: string;
  claim: string;
  reality: string;
}

export interface SkillGroup {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
}

export interface SkillItem {
  id: string;
  groupId: string;
  label: string;
  description: string;
  /** Ưu tiên gợi ý rèn trước khi hòa mức (số nhỏ = ưu tiên cao). Mặc định 100. */
  priority?: number;
}

export type RouteFilterId = "all" | "early-work" | "degree" | "balanced";

export interface RouteOption {
  id: string;
  title: string;
  filter: Exclude<RouteFilterId, "all">;
  duration: string;
  costLabel: string;
  description: string;
  pros: string[];
  watchOut: string;
  sources?: FactSource[];
}

export interface LadderStep {
  id: string;
  stepNo: string;
  title: string;
  years: string;
  role: string;
  description: string;
}

export interface StickyNote {
  id: string;
  title: string;
  body: string;
  tone: "honey" | "herb" | "accent";
}

export interface SevenDayTask {
  id: string;
  day: number;
  title: string;
  body: string;
  minutes: number;
  warning?: string;
}

/* ---------------- Mini-game: trạm kiểm duyệt (engine soi lỗi dùng chung) ---------------- */

export type DishFaultZone = "dish" | "ticket" | "temp";
export type DishOutcome = "faulty" | "good";
export type InspectionDecision = "pass" | "return" | "timeout";

export interface DishFault {
  id: string;
  zone: DishFaultZone;
  /** Đáp án hiển thị sau khi tìm thấy / khi giải thích cuối đĩa. */
  label: string;
  /** Gợi ý nghề nghiệp trung tính để học sinh tự tìm. */
  hint: string;
  x?: number;
  y?: number;
}

/**
 * Vùng chạm trên đĩa. Nhãn TRUNG TÍNH (tên thành phần món) — tuyệt đối không lộ
 * đáp án đúng/sai qua nhãn hay aria-label. faultId có mặt = vùng chứa lỗi thật.
 */
export interface DishTouchZone {
  id: string;
  label: string;
  x: number;
  y: number;
  faultId?: string;
}

export interface TicketLine {
  id: string;
  text: string;
  isFault: boolean;
  faultId?: string;
}

export interface Dish {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  /** SVG món ăn được vẽ theo khóa này trong games/inspection/art. */
  art: "pho" | "com-tam" | "banh-mi" | "bun-cha" | "goi-cuon" | string;
  outcome: DishOutcome;
  ticketLines: TicketLine[];
  /** Nhiệt độ cảm biến đo được của món (đang đo đúng thành phần ghi trong tempMeasures). */
  servedTempC: number;
  tempMeasures: string;
  idealRange: [number, number];
  tempUnitNote: string;
  faults: DishFault[];
  /** 3–4 vùng chạm gồm cả thành phần đúng và thành phần lỗi. */
  touchZones: DishTouchZone[];
  coachComment: string;
  sources?: FactSource[];
}

/* ---------------- Blueprint & Journey state ---------------- */

export interface CareerChapter {
  id: string;
  no: string;
  label: string;
  anchor: string;
  /** Đường dẫn trang riêng của chặng (đa trang), vd "/muc-01-hieu-minh". */
  route: string;
  /** Mô tả ngắn hiển thị trên bản đồ hành trình ở trang chủ. */
  description: string;
}

export interface CareerUiLabels {
  /** Tên trạm kiểm duyệt riêng của nghề (vd: "Trạm Kiểm Duyệt Cửa Bếp"). */
  inspectionTitle: string;
  inspectionSubtitle: string;
  passStamp: string;
  returnStamp: string;
  backpackLabel: string;
  skillsCompleteCta: string;
  posterCta: string;
  quizDisclaimer: string;
}

export interface CareerBlueprint {
  id: string;
  edition: string;
  careerName: string;
  hero: {
    kicker: string;
    titleLines: string[];
    titleAccentIndex: number;
    lead: string;
    imageCaption: string;
    imageCredit: string;
  };
  chapters: CareerChapter[];
  ui: CareerUiLabels;
  traits: CareerTrait[];
  archetypes: CareerArchetype[];
  quiz: QuizQuestion[];
  strengths: StrengthOption[];
  timeline: TimelineMoment[];
  environments: EnvironmentCard[];
  opportunities: string[];
  challenges: string[];
  myths: MythPair[];
  skillGroups: SkillGroup[];
  skills: SkillItem[];
  routeFilters: { id: RouteFilterId; label: string }[];
  routes: RouteOption[];
  ladder: LadderStep[];
  stickyNotes: StickyNote[];
  sevenDays: SevenDayTask[];
  dishes: Dish[];
  palette: {
    accent: string;
    herb: string;
    honey: string;
  };
}

export interface SevenDayEntry {
  done: boolean;
  note: string;
}

export interface KitchenResult {
  stars: number;
  /** true nếu quyết định cuối cùng đúng với kết quả đúng của đĩa. */
  passed: boolean;
}

export interface PlanDraft {
  nameClass: string;
  goal3Months: string;
  smallStep: string;
  shareWith: string;
}

export interface JourneyState {
  version: 1;
  quizAnswers: Record<string, number>;
  strengths: string[];
  /** Các mốc timeline đã xem (cho điều kiện hoàn thành Mục 02). */
  timelineViewed: string[];
  favoriteEnvironments: string[];
  kitchen: Record<string, KitchenResult>;
  skills: Record<string, SkillLevel>;
  /** Đã bấm nút "Hoàn thành Mục 04" hay chưa (điều kiện hoàn thành Mục 04). */
  skillsConfirmed: boolean;
  routeId: string | null;
  ladderId: string | null;
  notesRead: string[];
  sevenDays: Record<string, SevenDayEntry>;
  plan: PlanDraft;
}

export const DEFAULT_PLAN_NAME = "Nhà khám phá Ẩm thực";

/** Tên học sinh được coi là đã nhập thật (không phải tên mặc định của hồ sơ trống). */
export function hasStudentName(nameClass: string): boolean {
  const name = nameClass.trim();
  return name.length > 0 && name !== DEFAULT_PLAN_NAME;
}

export function createEmptyJourneyState(): JourneyState {
  return {
    version: 1,
    quizAnswers: {},
    strengths: [],
    timelineViewed: [],
    favoriteEnvironments: [],
    kitchen: {},
    skills: {},
    skillsConfirmed: false,
    routeId: null,
    ladderId: null,
    notesRead: [],
    sevenDays: {},
    plan: {
      nameClass: "",
      goal3Months: "",
      smallStep: "",
      shareWith: "",
    },
  };
}
