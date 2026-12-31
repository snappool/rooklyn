export interface BotProfile {
  id: string;
  name: string;
  tier: string;
  title?: string;
  country: string;
  flag: string;
  countryCode: string;
  avatar: string;
  rating: number;
  skillLevel: number;
  depth: number;
  moveTimeMs: number;
}

export interface TimeControl {
  id: string;
  category: "Bullet" | "Blitz" | "Rapid" | "Classical" | "Unlimited";
  label: string;
  baseSeconds: number;
  incrementSeconds: number;
}

export const TIME_CONTROLS: TimeControl[] = [
  { id: "1+0", category: "Bullet", label: "1+0", baseSeconds: 60, incrementSeconds: 0 },
  { id: "2+1", category: "Bullet", label: "2+1", baseSeconds: 120, incrementSeconds: 1 },
  { id: "3+0", category: "Blitz", label: "3+0", baseSeconds: 180, incrementSeconds: 0 },
  { id: "3+2", category: "Blitz", label: "3+2", baseSeconds: 180, incrementSeconds: 2 },
  { id: "5+0", category: "Blitz", label: "5+0", baseSeconds: 300, incrementSeconds: 0 },
  { id: "5+3", category: "Blitz", label: "5+3", baseSeconds: 300, incrementSeconds: 3 },
  { id: "10+0", category: "Rapid", label: "10+0", baseSeconds: 600, incrementSeconds: 0 },
  { id: "10+5", category: "Rapid", label: "10+5", baseSeconds: 600, incrementSeconds: 5 },
  { id: "15+10", category: "Rapid", label: "15+10", baseSeconds: 900, incrementSeconds: 10 },
  { id: "30+0", category: "Classical", label: "30+0", baseSeconds: 1800, incrementSeconds: 0 },
  { id: "30+20", category: "Classical", label: "30+20", baseSeconds: 1800, incrementSeconds: 20 },
  { id: "unlimited", category: "Unlimited", label: "∞", baseSeconds: 0, incrementSeconds: 0 },
];

export const BOTS: BotProfile[] = [
  {
    id: "b1",
    name: "Toby Finch",
    tier: "Beginner",
    country: "United Kingdom",
    flag: "🇬🇧",
    avatar: "/bots/b1.png",
    countryCode: "gb",
    rating: 400,
    skillLevel: 0,
    depth: 1,
    moveTimeMs: 120,
  },
  {
    id: "b2",
    name: "Mina Park",
    tier: "Beginner",
    country: "South Korea",
    flag: "🇰🇷",
    avatar: "/bots/b2.png",
    countryCode: "kr",
    rating: 600,
    skillLevel: 1,
    depth: 1,
    moveTimeMs: 150,
  },
  {
    id: "b3",
    name: "Samir Patel",
    tier: "Novice",
    country: "India",
    flag: "🇮🇳",
    avatar: "/bots/b3.png",
    countryCode: "in",
    rating: 850,
    skillLevel: 3,
    depth: 2,
    moveTimeMs: 180,
  },
  {
    id: "b4",
    name: "Clara Novak",
    tier: "Novice",
    country: "Czechia",
    flag: "🇨🇿",
    avatar: "/bots/b4.png",
    countryCode: "cz",
    rating: 1050,
    skillLevel: 5,
    depth: 3,
    moveTimeMs: 220,
  },
  {
    id: "b5",
    name: "Devon Brooks",
    tier: "Intermediate",
    country: "United States",
    flag: "🇺🇸",
    avatar: "/bots/b5.png",
    countryCode: "us",
    rating: 1250,
    skillLevel: 7,
    depth: 4,
    moveTimeMs: 260,
  },
  {
    id: "b6",
    name: "Hana Sato",
    tier: "Intermediate",
    country: "Japan",
    flag: "🇯🇵",
    avatar: "/bots/b6.png",
    countryCode: "jp",
    rating: 1450,
    skillLevel: 9,
    depth: 5,
    moveTimeMs: 300,
  },
  {
    id: "b7",
    name: "Lukas Meyer",
    tier: "Club",
    country: "Germany",
    flag: "🇩🇪",
    avatar: "/bots/b7.png",
    countryCode: "de",
    rating: 1650,
    skillLevel: 11,
    depth: 6,
    moveTimeMs: 360,
  },
  {
    id: "b8",
    name: "Nadia Okafor",
    tier: "Advanced",
    title: "WCM",
    country: "Nigeria",
    flag: "🇳🇬",
    avatar: "/bots/b8.png",
    countryCode: "ng",
    rating: 1850,
    skillLevel: 13,
    depth: 8,
    moveTimeMs: 420,
  },
  {
    id: "b9",
    name: "Mateo Silva",
    tier: "Candidate Master",
    title: "CM",
    country: "Brazil",
    flag: "🇧🇷",
    avatar: "/bots/b9.png",
    countryCode: "br",
    rating: 2050,
    skillLevel: 15,
    depth: 10,
    moveTimeMs: 500,
  },
  {
    id: "b10",
    name: "Freya Lind",
    tier: "FIDE Master",
    title: "FM",
    country: "Sweden",
    flag: "🇸🇪",
    avatar: "/bots/b10.png",
    countryCode: "se",
    rating: 2250,
    skillLevel: 17,
    depth: 12,
    moveTimeMs: 650,
  },
  {
    id: "b11",
    name: "Arjun Nair",
    tier: "International Master",
    title: "IM",
    country: "India",
    flag: "🇮🇳",
    avatar: "/bots/b11.png",
    countryCode: "in",
    rating: 2450,
    skillLevel: 19,
    depth: 14,
    moveTimeMs: 800,
  },
  {
    id: "b12",
    name: "Viktor Krol",
    tier: "Grandmaster",
    title: "GM",
    country: "Poland",
    flag: "🇵🇱",
    avatar: "/bots/b12.png",
    countryCode: "pl",
    rating: 2750,
    skillLevel: 20,
    depth: 16,
    moveTimeMs: 1000,
  },
];