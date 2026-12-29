import type { ClassroomRule, RulePreset, ThemeId, ThemeOption } from '../types/print';

export const TOOL_TITLE = 'Illustrated Classroom Rules Flyer Maker';
export const TOOL_SUBTITLE = 'Customize rules, grade presets, footer credit & print themes';
export const TOOL_SLUG = 'illustrated-classroom-rules-flyer-maker';

export const MIN_RULES = 3;
export const MAX_RULES = 6;
export const MAX_BANNER_LINE_CHARS = 22;
export const MAX_FOOTER_CHARS = 54;
export const MAX_RULE_TITLE_CHARS = 34;
export const MAX_RULE_DESC_CHARS = 110;

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Clean black & white line-art border for everyday low-ink printing',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1E293B]', 'bg-[#94A3B8]'],
  },
  {
    id: 'blueprint-classroom',
    name: 'Blueprint Classroom',
    description: 'Deep navy grid, warm peach banner & colorful school supplies',
    isPro: true,
    swatchClasses: ['bg-[#0E5088]', 'bg-[#F8C984]', 'bg-[#FFFFFF]'],
  },
  {
    id: 'classic-chalkboard',
    name: 'Classic Chalkboard',
    description: 'Slate-green chalkboard grid with buttercream chalk accents',
    isPro: true,
    swatchClasses: ['bg-[#1E4335]', 'bg-[#F4DF9B]', 'bg-[#FCF9F2]'],
  },
  {
    id: 'warm-paper-craft',
    name: 'Warm Paper Craft',
    description: 'Soft linen grid, terracotta header banner & earthy illustrations',
    isPro: true,
    swatchClasses: ['bg-[#F6EFE4]', 'bg-[#C96446]', 'bg-[#3B2A22]'],
  },
];

export interface FlyerThemePalette {
  mode: 'monochrome' | 'color';
  pageFill: string;
  gridStroke: string;
  gridStrokeWidth: number;
  bannerFill: string;
  bannerBorder: string;
  bannerBorderWidth: number;
  bannerShadow: string;
  bannerTextFill: string;
  bannerTextShadow: string | null;
  ruleHeadingFill: string;
  cardFill: string;
  cardStroke: string;
  cardStrokeWidth: number;
  cardShadow: string | null;
  cloudFill: string;
  cloudStroke: string;
  badgeFill: string;
  badgeTextFill: string;
  bodyTextFill: string;
  footerPillFill: string;
  footerPillStroke: string;
  footerTextFill: string;
  watermarkFill: string;
  // Illustration palette tokens
  illStroke: string;
  illStrokeWidth: number;
  illShadow: string | null;
  illPaper: string;
  illYellow: string;
  illYellowDark: string;
  illOrange: string;
  illCoral: string;
  illPink: string;
  illPinkDark: string;
  illGreen: string;
  illGreenDark: string;
  illOlive: string;
  illBlue: string;
  illBlueLight: string;
  illBlueDark: string;
  illPurple: string;
  illWood: string;
  illMetal: string;
  illInk: string;
}

export const FLYER_THEME_PALETTES: Record<ThemeId, FlyerThemePalette> = {
  'ink-saver': {
    mode: 'monochrome',
    pageFill: '#FFFFFF',
    gridStroke: '#E2E8F0',
    gridStrokeWidth: 0.75,
    bannerFill: '#FFFFFF',
    bannerBorder: '#111827',
    bannerBorderWidth: 2.4,
    bannerShadow: '#CBD5E1',
    bannerTextFill: '#111827',
    bannerTextShadow: null,
    ruleHeadingFill: '#111827',
    cardFill: '#FFFFFF',
    cardStroke: '#111827',
    cardStrokeWidth: 1.5,
    cardShadow: '#E2E8F0',
    cloudFill: '#FFFFFF',
    cloudStroke: '#111827',
    badgeFill: '#111827',
    badgeTextFill: '#FFFFFF',
    bodyTextFill: '#1F2937',
    footerPillFill: '#FFFFFF',
    footerPillStroke: '#111827',
    footerTextFill: '#111827',
    watermarkFill: '#94A3B8',
    illStroke: '#1E293B',
    illStrokeWidth: 1.15,
    illShadow: null,
    illPaper: '#FFFFFF',
    illYellow: '#F8FAFC',
    illYellowDark: '#E2E8F0',
    illOrange: '#F1F5F9',
    illCoral: '#E2E8F0',
    illPink: '#F8FAFC',
    illPinkDark: '#CBD5E1',
    illGreen: '#F1F5F9',
    illGreenDark: '#CBD5E1',
    illOlive: '#E2E8F0',
    illBlue: '#F1F5F9',
    illBlueLight: '#FFFFFF',
    illBlueDark: '#1E293B',
    illPurple: '#E2E8F0',
    illWood: '#F8FAFC',
    illMetal: '#CBD5E1',
    illInk: '#1E293B',
  },
  'blueprint-classroom': {
    mode: 'color',
    pageFill: '#0E5088',
    gridStroke: '#1A619E',
    gridStrokeWidth: 1.1,
    bannerFill: '#F8C984',
    bannerBorder: '#FFFFFF',
    bannerBorderWidth: 4,
    bannerShadow: '#083964',
    bannerTextFill: '#0D4E87',
    bannerTextShadow: '#C79652',
    ruleHeadingFill: '#FFFFFF',
    cardFill: '#FFFFFF',
    cardStroke: 'none',
    cardStrokeWidth: 0,
    cardShadow: '#083A65',
    cloudFill: '#FFFFFF',
    cloudStroke: 'none',
    badgeFill: '#0E5088',
    badgeTextFill: '#FFFFFF',
    bodyTextFill: '#0F4574',
    footerPillFill: '#0A3E6B',
    footerPillStroke: '#387BB5',
    footerTextFill: '#EBF4FC',
    watermarkFill: '#8AB8E0',
    illStroke: '#0A3357',
    illStrokeWidth: 0.7,
    illShadow: '#08375F',
    illPaper: '#F8FAFC',
    illYellow: '#F4C22C',
    illYellowDark: '#DA9E12',
    illOrange: '#F09A36',
    illCoral: '#E04D42',
    illPink: '#F29DA8',
    illPinkDark: '#D87586',
    illGreen: '#65AD4B',
    illGreenDark: '#478631',
    illOlive: '#8D8E52',
    illBlue: '#3388D8',
    illBlueLight: '#7AC4F4',
    illBlueDark: '#1B5294',
    illPurple: '#8E62C6',
    illWood: '#E2B783',
    illMetal: '#64748B',
    illInk: '#1E293B',
  },
  'classic-chalkboard': {
    mode: 'color',
    pageFill: '#1E4335',
    gridStroke: '#295745',
    gridStrokeWidth: 1.1,
    bannerFill: '#F4DF9B',
    bannerBorder: '#FCF9F2',
    bannerBorderWidth: 4,
    bannerShadow: '#132D23',
    bannerTextFill: '#1C3F32',
    bannerTextShadow: '#CBB26A',
    ruleHeadingFill: '#FCF9F2',
    cardFill: '#FCF9F2',
    cardStroke: 'none',
    cardStrokeWidth: 0,
    cardShadow: '#132D23',
    cloudFill: '#FCF9F2',
    cloudStroke: 'none',
    badgeFill: '#1E4335',
    badgeTextFill: '#FCF9F2',
    bodyTextFill: '#1F3D31',
    footerPillFill: '#153126',
    footerPillStroke: '#467963',
    footerTextFill: '#F4EFDE',
    watermarkFill: '#8BB5A2',
    illStroke: '#142B22',
    illStrokeWidth: 0.75,
    illShadow: '#122A20',
    illPaper: '#FCF9F2',
    illYellow: '#F2C957',
    illYellowDark: '#CFA234',
    illOrange: '#E7964A',
    illCoral: '#D66454',
    illPink: '#EBA3A6',
    illPinkDark: '#C97B80',
    illGreen: '#75B06B',
    illGreenDark: '#4F8447',
    illOlive: '#9B9962',
    illBlue: '#5697C4',
    illBlueLight: '#9AC8E6',
    illBlueDark: '#2E6288',
    illPurple: '#9C7CC2',
    illWood: '#DFB684',
    illMetal: '#75827C',
    illInk: '#1F2F28',
  },
  'warm-paper-craft': {
    mode: 'color',
    pageFill: '#F6EFE4',
    gridStroke: '#E6D8C7',
    gridStrokeWidth: 1,
    bannerFill: '#C96446',
    bannerBorder: '#FFFFFF',
    bannerBorderWidth: 4,
    bannerShadow: '#DCCAB6',
    bannerTextFill: '#FFFDF9',
    bannerTextShadow: '#9B4329',
    ruleHeadingFill: '#3B2A22',
    cardFill: '#FFFFFF',
    cardStroke: '#E6D6C4',
    cardStrokeWidth: 1.2,
    cardShadow: '#DFCEBC',
    cloudFill: '#FFFFFF',
    cloudStroke: '#E6D6C4',
    badgeFill: '#C96446',
    badgeTextFill: '#FFFFFF',
    bodyTextFill: '#4A362C',
    footerPillFill: '#FFFFFF',
    footerPillStroke: '#DECBB7',
    footerTextFill: '#4A362C',
    watermarkFill: '#9B8575',
    illStroke: '#4E392E',
    illStrokeWidth: 0.75,
    illShadow: '#DFCEBC',
    illPaper: '#FFFDF9',
    illYellow: '#EAB84A',
    illYellowDark: '#CA952A',
    illOrange: '#DE8645',
    illCoral: '#C96446',
    illPink: '#E59FA2',
    illPinkDark: '#C47B7E',
    illGreen: '#7CA16A',
    illGreenDark: '#5A7B4A',
    illOlive: '#95915B',
    illBlue: '#5B87A8',
    illBlueLight: '#98BAD4',
    illBlueDark: '#3A5E7A',
    illPurple: '#9B7EA8',
    illWood: '#D7AE7F',
    illMetal: '#857870',
    illInk: '#3B2A22',
  },
};

export const RULE_PRESETS: RulePreset[] = [
  {
    id: 'reference-general',
    label: 'Classic 4',
    gradeLabel: 'All Grades',
    bannerLine1: 'Classroom',
    bannerLine2: 'Rules',
    rules: [
      {
        title: 'Stay Focused',
        description: 'Pay attention, complete your work, and avoid distractions',
      },
      {
        title: 'Include Everyone',
        description: 'Be friendly, welcoming, and make sure no one feels left out',
      },
      {
        title: 'Be Honest',
        description: 'Always tell the truth and take responsibility for your actions',
      },
      {
        title: 'Ask for Help',
        description: "Don't be afraid to ask questions when you need assistance",
      },
    ],
  },
  {
    id: 'early-elementary',
    label: 'Grades K–2',
    gradeLabel: 'Early Elementary',
    bannerLine1: 'Classroom',
    bannerLine2: 'Promises',
    rules: [
      {
        title: 'Listening Ears',
        description: 'Look at the speaker and listen carefully during directions',
      },
      {
        title: 'Kind Hands & Words',
        description: 'Treat classmates, teachers, and classroom supplies gently',
      },
      {
        title: 'Raise Your Hand',
        description: 'Wait your turn to speak so every friend can be heard',
      },
      {
        title: 'Try Your Best',
        description: 'Keep trying when things feel tricky and celebrate progress',
      },
    ],
  },
  {
    id: 'upper-elementary',
    label: 'Grades 3–5',
    gradeLabel: 'Upper Elementary',
    bannerLine1: 'Classroom',
    bannerLine2: 'Rules',
    rules: [
      {
        title: 'Stay Focused',
        description: 'Follow directions the first time and give your best effort',
      },
      {
        title: 'Respect Everyone',
        description: 'Listen to different ideas and speak with kindness each day',
      },
      {
        title: 'Be Prepared',
        description: 'Bring your supplies, homework, and a ready-to-learn attitude',
      },
      {
        title: 'Own Your Choices',
        description: 'Be truthful, learn from mistakes, and make things right',
      },
      {
        title: 'Ask Questions',
        description: 'Speak up whenever you need help or want to explore deeper',
      },
    ],
  },
  {
    id: 'middle-school',
    label: 'Grades 6–8',
    gradeLabel: 'Middle School',
    bannerLine1: 'Class',
    bannerLine2: 'Expectations',
    rules: [
      {
        title: 'Arrive Ready',
        description: 'Be in your seat on time with materials open and devices away',
      },
      {
        title: 'Stay Engaged',
        description: 'Participate actively in discussions, labs, and group work',
      },
      {
        title: 'Collaborate Kindly',
        description: 'Include every voice and offer constructive, respectful feedback',
      },
      {
        title: 'Practice Integrity',
        description: 'Submit your own honest work and cite sources accurately',
      },
      {
        title: 'Manage Your Time',
        description: 'Track deadlines, use work time wisely, and check instructions',
      },
      {
        title: 'Seek Support Early',
        description: 'Ask questions in class or office hours before falling behind',
      },
    ],
  },
];

export function createRulesFromPreset(preset: RulePreset): ClassroomRule[] {
  return preset.rules.map((item, idx) => ({
    id: `${preset.id}-${idx + 1}`,
    title: item.title,
    description: item.description,
  }));
}

export const DEFAULT_RULES: ClassroomRule[] = createRulesFromPreset(RULE_PRESETS[0]);
