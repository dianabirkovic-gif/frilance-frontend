/**
 * Demo data for screenshots of the iPhone app (build mode `ios-demo`, see `.env.ios-demo`).
 * It answers the app's API calls in the browser engine itself, so the simulator on the build
 * machine can show real screens without a server or an account. Never part of the site's or
 * the app's real build: `main.tsx` imports it only when `VITE_DEMO` is "true".
 *
 * Everything here is invented: an imaginary agency and imaginary clients.
 */
import type { CurrentUser } from "../api/auth";
import type { SubscriptionResponse } from "../api/billing";
import type { ClientListItem } from "../api/clients";
import type { ContentPlan, Post, PostStatus, PostType } from "../api/contentPlan";
import type { DashboardOverview, LedgerEntry } from "../api/dashboard";
import type { FirstSteps } from "../api/firstSteps";
import type { SectionSettings } from "../api/settings";
import type { TelegramStatus } from "../api/telegram";
import type { FinanceGoal } from "../api/financeGoal";
import type { Portal } from "../api/portal";

const FULL = { CLIENTS: "FULL", CONTENT: "FULL", TARGET: "FULL", FINANCE: "FULL", ANALYTICS: "FULL" } as const;

export const DEMO_USER: CurrentUser = { fullName: "Діана", role: "OWNER", access: { ...FULL } };

function iso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

const CLIENTS = [
  { id: "c1", name: "Кав'ярня «Зерно»", niche: "Кав'ярня" },
  { id: "c2", name: "Студія краси Lumi", niche: "Б'юті" },
  { id: "c3", name: "Готель «Гірська тиша»", niche: "Готель" },
  { id: "c4", name: "Меблі Woodline", niche: "Меблі" },
];

const TEAM = [
  { id: "m1", name: "Діана", initials: "Д", role: "OWNER" as const },
  { id: "m2", name: "Аня", initials: "А", role: "SMM" as const },
  { id: "m3", name: "Олег", initials: "О", role: "TARGETOLOGIST" as const },
];

function clients(): ClientListItem[] {
  const status: ClientListItem["status"][] = ["ACTIVE", "ATTENTION", "ACTIVE", "NEW"];
  const revenue = [12000, 9500, 18000, 7000];
  const next = ["Завтра · Reels", "Сьогодні · Карусель", "Пт · Пост", "Пн · Stories"];
  const activity = ["2 год тому", "вчора", "сьогодні", "3 дні тому"];
  return CLIENTS.map((client, i) => ({
    ...client,
    assignees: i === 2 ? [TEAM[1], TEAM[2]] : [TEAM[1]],
    status: status[i],
    nextPostLabel: next[i],
    monthlyRevenue: revenue[i],
    revenueScope: "AGENCY",
    lastActivityLabel: activity[i],
  }));
}

const POST_TITLES: [PostType, string][] = [
  ["REELS", "Ранкова кава за 30 секунд"],
  ["CAROUSEL", "5 зачісок на свята"],
  ["POST", "Новорічні знижки на номери"],
  ["STORIES", "Опитування: який десерт"],
  ["REELS", "Як ми робимо стіл з дуба"],
  ["CAROUSEL", "Відгуки гостей грудня"],
  ["POST", "Бариста тижня"],
  ["REELS", "Манікюр: тренди зими"],
  ["CAROUSEL", "Інтер'єр вітальні в дереві"],
  ["STORIES", "Зимове меню"],
];

function posts(today: Date): Post[] {
  const statuses: PostStatus[] = ["PUBLISHED", "PUBLISHED", "READY", "REVIEW", "REVIEW", "DRAFT", "READY", "DRAFT", "REVIEW", "DRAFT"];
  return POST_TITLES.map(([type, title], i) => {
    const client = CLIENTS[i % CLIENTS.length];
    const status = statuses[i];
    const approved = status === "READY";
    return {
      id: `p${i + 1}`,
      clientId: client.id,
      clientName: client.name,
      type,
      title,
      scheduledDate: iso(addDays(today, i - 2)),
      status,
      rating: status === "PUBLISHED" ? 3 : null,
      authorId: "m2",
      authorName: "Аня",
      note: null,
      platforms: type === "REELS" ? ["INSTAGRAM", "TIKTOK"] : ["INSTAGRAM"],
      caption: null,
      clientDecision: approved ? "APPROVED" : null,
      clientComment: null,
      clientDecidedAt: approved ? addDays(today, -1).toISOString() : null,
      clientDecidedBy: approved ? "Олена" : null,
      media: [],
    };
  });
}

function contentPlan(month: string, clientId: string | null, today: Date): ContentPlan {
  const inMonth = posts(today).filter((post) => post.scheduledDate.startsWith(month));
  const shown = clientId ? inMonth.filter((post) => post.clientId === clientId) : inMonth;
  return {
    month,
    selectedClientId: clientId,
    clients: CLIENTS.map(({ id, name }) => ({ id, name, archived: false })),
    totalPosts: shown.length,
    publishedPosts: shown.filter((post) => post.status === "PUBLISHED").length,
    posts: shown,
    agencyCheck: { enabled: false, canCheck: [] },
  };
}

function overview(today: Date): DashboardOverview {
  const weekdays = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const plan = posts(today);
  return {
    dateLabel: today.toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" }),
    greeting: "Доброго ранку, Діано",
    revenue: {
      amount: 46500,
      currency: "UAH",
      deltaPercent: 12,
      series: Array.from({ length: 10 }, (_, i) => ({
        date: iso(addDays(today, i - 9)),
        cumulativeAmount: 4000 + i * 4700,
      })),
    },
    attentionItems: [
      {
        severity: "HIGH",
        title: "Студія краси Lumi",
        subtitle: "Клієнт попросив правки до каруселі",
        metaLabel: "сьогодні",
        metaIsDanger: true,
      },
      {
        severity: "MID",
        title: "Меблі Woodline",
        subtitle: "Оплата за січень ще не надійшла",
        metaLabel: "через 2 дні",
        metaIsDanger: false,
      },
    ],
    contentPlanWeek: plan.slice(2, 7).map((post) => {
      const date = new Date(`${post.scheduledDate}T12:00:00`);
      return { dayLabel: weekdays[date.getDay()], date: post.scheduledDate, clientLabel: post.clientName, status: post.status };
    }),
    financeSummary: {
      scope: "AGENCY",
      goalSet: true,
      rows: [
        { label: "Дохід", amount: 46500, percentOfGoal: 78, colorRole: "brand", target: 60000 },
        { label: "Виплати команді", amount: 14000, percentOfGoal: 30, colorRole: "info", target: 46500 },
        { label: "Податки", amount: 2325, percentOfGoal: 100, colorRole: "gold", target: 2325 },
      ],
    },
    teamWorkload: [
      { name: "Аня", role: "SMM", loadPercent: 80, clientCount: 4, clientNorm: 5 },
      { name: "Олег", role: "Таргетолог", loadPercent: 40, clientCount: 2, clientNorm: 5 },
    ],
    eventLedger: ledger(today),
    today: [
      {
        kind: "APPROVAL",
        when: "TODAY",
        date: iso(today),
        title: "5 зачісок на свята",
        clientId: "c2",
        clientName: "Студія краси Lumi",
        detail: "CAROUSEL",
        amount: null,
        currency: null,
        platforms: ["INSTAGRAM"],
      },
      {
        kind: "PUBLICATION",
        when: "TODAY",
        date: iso(today),
        title: "Новорічні знижки на номери",
        clientId: "c3",
        clientName: "Готель «Гірська тиша»",
        detail: "POST",
        amount: null,
        currency: null,
        platforms: ["INSTAGRAM"],
      },
      {
        kind: "EVENT",
        when: "TOMORROW",
        date: iso(addDays(today, 1)),
        title: "Зйомка в кав'ярні",
        clientId: "c1",
        clientName: "Кав'ярня «Зерно»",
        detail: null,
        amount: null,
        currency: null,
        platforms: [],
        time: "11:00",
      },
      {
        kind: "PAYMENT",
        when: "TOMORROW",
        date: iso(addDays(today, 1)),
        title: "Оплата за місяць",
        clientId: "c4",
        clientName: "Меблі Woodline",
        detail: null,
        amount: 7000,
        currency: "UAH",
        platforms: [],
      },
    ],
  };
}

function ledger(today: Date): LedgerEntry[] {
  return [
    { time: "10:24", actorInitials: "О", actorName: "Олена", description: "Погодила пост «Новорічні знижки на номери»", tag: "CONTENT", amount: null, direction: "NONE", date: iso(today) },
    { time: "09:10", actorInitials: "Д", actorName: "Діана", description: "Оплата від «Зерно»", tag: "MONEY", amount: 12000, direction: "IN", date: iso(today) },
    { time: "18:40", actorInitials: "А", actorName: "Аня", description: "Додала 3 пости для Lumi", tag: "CONTENT", amount: null, direction: "NONE", date: iso(addDays(today, -1)) },
  ];
}

const SUBSCRIPTION = (today: Date): SubscriptionResponse => ({
  plan: "AGENCY",
  priceUah: 0,
  status: "FREE",
  trialEndsAt: addDays(today, 30).toISOString(),
  paidUntil: null,
  accessUntil: addDays(today, 365).toISOString(),
  daysLeft: 365,
  reviewBonusAvailable: false,
  reviewBonusDays: 0,
});

const FIRST_STEPS: FirstSteps = { show: false, steps: [] };
const SECTIONS: SectionSettings = { switchable: ["TARGET", "FINANCE", "ANALYTICS"], disabled: [] };
const TELEGRAM: TelegramStatus = { available: true, connected: true, botUrl: null };
const GOAL: FinanceGoal = { revenueGoal: 60000, taxPercent: 5, since: null };

/** The cabinet link a demo client signs in with (any value works: the demo knows only this one). */
export const DEMO_CABINET_TOKEN = "demo-cabinet-lumi-2026";

function portal(month: string, today: Date): Portal {
  const lumi = posts(today).filter((post) => post.scheduledDate.startsWith(month)).slice(0, 4);
  return {
    clientName: "Студія краси Lumi",
    agencyName: "Money Agency",
    month,
    contentEnabled: true,
    targetEnabled: false,
    posts: lumi.map((post, i) => ({
      id: post.id,
      date: post.scheduledDate,
      type: post.type,
      title: post.title,
      status: i === 0 ? "PUBLISHED" : i === 1 ? "READY" : "REVIEW",
      platforms: post.platforms,
      caption: i >= 2 ? "Святкові образи вже чекають на вас ✨ Запис у Direct." : null,
      clientDecision: i === 1 ? "APPROVED" : null,
      clientComment: null,
      clientDecidedBy: i === 1 ? "Олена" : null,
      media: [],
      canApprove: true,
    })),
    campaigns: [],
    financeEnabled: false,
    invoices: [],
    paymentDetails: null,
    agreements: null,
    requests: [],
    viewerName: "Олена",
    viewerRole: "OWNER",
    canApprove: true,
    canRequest: true,
  };
}

/** The demo's answer to one API call, or undefined for "no such thing here" (a 404). */
export function demoAnswer(method: string, path: string, today: Date = new Date()): unknown {
  const url = new URL(path, "https://demo.invalid");
  const route = url.pathname.replace(/^.*\/api\/v1/, "");
  if (method !== "GET") return {};
  switch (route) {
    case "/auth/me":
      return DEMO_USER;
    case "/billing/subscription":
      return SUBSCRIPTION(today);
    case "/settings/sections":
      return SECTIONS;
    case "/me/first-steps":
      return FIRST_STEPS;
    case "/me/telegram":
      return TELEGRAM;
    case "/me/dashboard-order":
      return { order: [] };
    case "/finance/goal":
      return GOAL;
    case "/dashboard/overview":
      return overview(today);
    case "/dashboard/events":
      return ledger(today);
    case "/clients":
      return clients();
    case "/clients/assignable-members":
      return TEAM;
    case "/content-plan":
      return contentPlan(url.searchParams.get("month") ?? iso(today).slice(0, 7), url.searchParams.get("clientId"), today);
    case `/portal/${DEMO_CABINET_TOKEN}`:
      return portal(url.searchParams.get("month") ?? iso(today).slice(0, 7), today);
    case `/portal/${DEMO_CABINET_TOKEN}/telegram`:
      return { available: true, connected: false };
    default:
      return undefined;
  }
}

/** Signs the demo user in and answers every API call from the data above. */
export function installDemoApi(): void {
  window.localStorage.setItem("frilanceos.accessToken", "demo");
  window.localStorage.setItem(
    "frilanceos.user",
    JSON.stringify({ fullName: DEMO_USER.fullName, role: DEMO_USER.role, access: DEMO_USER.access }),
  );
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.includes("/api/v1/")) return realFetch(input, init);
    const answer = demoAnswer((init?.method ?? "GET").toUpperCase(), url);
    if (answer === undefined) {
      return new Response(JSON.stringify({ message: "Not in the demo" }), { status: 404, headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify(answer), { status: 200, headers: { "Content-Type": "application/json" } });
  };
}

/**
 * For the screenshots: walks the app through its main screens, a few seconds each, so the
 * build machine can photograph each one: the agency's three tabs, the sign-in screen with its
 * way in for clients, the client's sign-in screen and their cabinet. `navigate` is the router's.
 */
export function startDemoTour(navigate: (path: string) => void, stepMs = 15000): void {
  const stops = ["/", "/clients", "/content", "/login", "/client", `/portal/${DEMO_CABINET_TOKEN}`];
  stops.forEach((path, i) => window.setTimeout(() => navigate(path), stepMs * i));
}
