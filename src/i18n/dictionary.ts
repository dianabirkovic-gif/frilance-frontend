import type { EventKind } from "../api/events";
import type { ClientRequestStatus } from "../api/clientWork";
import type { PortalRole } from "../api/portal";
import type { AccessLevel, AppSection, Role } from "../api/auth";
import type { ClientStage, ClientStatus, MonthItemKey, PaymentTerms } from "../api/clients";
import type { ClientDecision, PostStatus, PostType, SocialPlatform } from "../api/contentPlan";
import type { EventTag, TodayKind, TodayWhen } from "../api/dashboard";
import type { TargetTaskKind, TargetTaskStatus } from "../api/target";
import type {
  CampaignPlatform,
  CampaignStatus,
  CreativeKind,
  FunnelOutcome,
} from "../api/targetAds";
import type { FunnelBudget } from "../data/funnelLibrary";
import type { FinanceEntryType, PaymentMethod, PaymentStatus } from "../api/finance";
import type { TeamMemberStatus } from "../api/team";
import type { SubscriptionPlan } from "../api/billing";
import type { PluralForms } from "../utils/plural";
import type { ChipTone } from "../atoms/Chip/Chip";

export type NavGroupKey = "work" | "business";
export type NavItemKey =
  | "overview"
  | "clients"
  | "content"
  | "target"
  | "finance"
  | "reports"
  | "analytics"
  | "team"
  | "mySalary"
  | "plan"
  | "settings";
export type FilterId = "all" | "active" | "attention" | "archived";
export type ClientDetailTab =
  "overview" | "content" | "requests" | "finance" | "files" | "notes" | "portal";
/** The content plan's three renderings of the same posts — the mockup's view toggle. */
export type ContentPlanView = "week" | "month" | "list";

/**
 * Every user-facing UI string in the app, grouped by the component/page that
 * owns it, plus a few shared namespaces keyed by domain enum so every place
 * needing "the label for enum value X" reads the same entry. `uk`/`en` are
 * checked against this interface, so a missing/extra key in either locale is
 * a compile error.
 */
export interface Dictionary {
  themeToggle: {
    ariaLabel: string;
  };
  localeToggle: {
    ariaLabel: string;
  };
  loginPage: {
    email: string;
    password: string;
    submitIdle: string;
    submitLoading: string;
    genericError: string;
    invalidCredentials: string;
    forgotPassword: string;
    noAccount: string;
    registerLink: string;
    /** Shown once after «Видалити акаунт» brings the person back here. */
    accountDeleted: string;
  };
  /** Shared by the public auth screens (sign-up, forgot / reset password). */
  authForm: {
    emailInvalid: string;
    passwordTooShort: string;
    tooManyAttempts: string;
    backToLogin: string;
  };
  registerPage: {
    title: string;
    intro: string;
    fullName: string;
    email: string;
    password: string;
    passwordHint: string;
    workModeLegend: string;
    workModeFreelancer: string;
    workModeAgency: string;
    submitIdle: string;
    submitLoading: string;
    fullNameRequired: string;
    workModeRequired: string;
    emailTaken: string;
    genericError: string;
    /**
     * The consent line is four pieces so the two phrases can be links:
     * prefix + <terms link> + joiner + <privacy link> + suffix.
     */
    consentPrefix: string;
    consentTerms: string;
    consentJoiner: string;
    consentPrivacy: string;
    consentSuffix: string;
    haveAccount: string;
    loginLink: string;
  };
  legalPage: {
    termsTitle: string;
    privacyTitle: string;
    /** Shown above the text when the UI is not in Ukrainian: the documents exist in Ukrainian only. */
    ukrainianOnly: string;
    backToSignUp: string;
  };
  forgotPasswordPage: {
    title: string;
    intro: string;
    email: string;
    submitIdle: string;
    submitLoading: string;
    /** Shown after every accepted request — never says whether the account exists. */
    sent: string;
    spamHint: string;
    genericError: string;
  };
  resetPasswordPage: {
    title: string;
    intro: string;
    newPassword: string;
    repeatPassword: string;
    submitIdle: string;
    submitLoading: string;
    mismatch: string;
    success: string;
    loginLink: string;
    invalidLink: string;
    requestNewLink: string;
    genericError: string;
  };
  claimInvitePage: {
    intro: string;
    email: string;
    token: string;
    password: string;
    submitIdle: string;
    submitLoading: string;
    genericError: string;
  };
  dashboardPage: {
    order: {
      open: string;
      title: string;
      hint: string;
      up: string;
      down: string;
      reset: string;
      cancel: string;
      save: string;
      error: string;
      blocks: Record<
        "today" | "revenue" | "attention" | "content" | "finance" | "team" | "events",
        string
      >;
    };
    title: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
  };
  clientsPage: {
    title: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    newClientButton: string;
    filters: Record<FilterId, string>;
    subtitleTemplate: string;
    /** «Кошик»: deleted clients, recoverable until purged. Owner-only. */
    trash: {
      chip: string;
      subtitleTemplate: string;
      loading: string;
      loadErrorPrefix: string;
      retry: string;
      empty: string;
      hintTemplate: string;
      headers: { client: string; deleted: string; purge: string };
      deletedByTemplate: string;
      purgeInTemplate: string;
      purgeToday: string;
      restore: string;
      restoring: string;
      restoredTemplate: string;
      restoreError: string;
      deleteForever: string;
      purgeError: string;
      purgeConfirmTitle: string;
      purgeConfirmMessageTemplate: string;
      purgeConfirmLabel: string;
      emptyTrash: string;
      emptyConfirmTitle: string;
      emptyConfirmMessageTemplate: string;
      emptyConfirmLabel: string;
    };
  };
  /**
   * Day/month names, shared by everything that draws a date — the content
   * plan's week grid, its month grid and its list all label the same Tuesday.
   */
  calendar: {
    /** Indexed by `Date#getDay` — Sunday first. */
    weekdaysShort: string[];
    /** Indexed by `Date#getDay` — Sunday first. The week grid's column heads. */
    weekdaysLong: string[];
    /** Indexed by month number - 1, for compact date labels. */
    monthsShort: string[];
  };
  contentPlanPage: {
    title: string;
    dragHint: string;
    moveError: string;
    loading: string;
    loadErrorPrefix: string;
    /** Shown over a partly-loaded range: the days that arrived stay on screen. */
    partialLoadError: string;
    retry: string;
    newPostButton: string;
    subtitleTemplate: string;
    previousPeriod: string;
    nextPeriod: string;
    today: string;
    views: Record<ContentPlanView, string>;
    /** Names the status colour key, for screen readers and tests alike. */
    legendLabel: string;
    /** The legend as a filter: tap a status to show only those posts. */
    statusFilterLabel: string;
    statusFilterClear: string;
    clientFilterLabelTemplate: string;
    allClients: string;
    deleteConfirmTitle: string;
    deleteConfirmMessageTemplate: string;
  };
  contentPlanBoard: {
    empty: string;
    /** Prefixes the author's name on a card, e.g. "Автор: Оксана". */
    authorTemplate: string;
    emptyDay: string;
    addOnDay: string;
    todaySuffix: string;
    cycleStatusHint: string;
    deleteAriaLabel: string;
  };
  contentPlanCalendar: {
    empty: string;
    addOnDay: string;
    cycleStatusHint: string;
    deleteAriaLabel: string;
    headers: {
      date: string;
      day: string;
      type: string;
      topic: string;
      author: string;
      status: string;
      rating: string;
    };
  };
  /**
   * Backend failures the user is meant to read, keyed by the error code the
   * API sends. See `apiErrorMessage.ts` — the backend's own message is English
   * and must never reach a user.
   */
  apiError: {
    badMeetingUrl: string;
    clientCompleted: string;
    noteTooLong: string;
    dueBeforeIssue: string;
    fileTooLarge: string;
    unsupportedFileType: string;
    tooManyFiles: string;
    invalidCampaignStat: string;
    invalidCampaignPeriod: string;
    invalidFunnelPeriod: string;
    remindedRecently: string;
    telegramNotConfigured: string;
    accountDeactivated: string;
    requestTitleRequired: string;
    loadNetwork: string;
    loadSignedOut: string;
    loadForbidden: string;
    loadNotFound: string;
    loadServer: string;
    tooManyOpenRequests: string;
    invalidLink: string;
    tooManyLinks: string;
    clientHasNoEmail: string;
    notRemindable: string;
    paymentDetailsTooLong: string;
  };
  /** The post note's formatting toolbar (#24) — icon buttons, so every one needs a name. */
  richTextEditor: {
    toolbarLabel: string;
    bold: string;
    italic: string;
    underline: string;
    bulletList: string;
    orderedList: string;
  };
  postDrawer: {
    createTitle: string;
    editTitle: string;
    close: string;
    genericError: string;
    submitIdle: string;
    submitLoading: string;
    noClients: string;
    /** Why `{name}` is missing from the picker when the page is filtered to it (#23). */
    completedClientNoticeTemplate: string;
    /** Marks a completed client in the picker while editing — `{name}` is its name. */
    completedClientOptionTemplate: string;
    /** Read-only line naming who wrote the post being edited. */
    authorLabel: string;
    unknownAuthor: string;
    fields: {
      client: string;
      title: string;
      type: string;
      date: string;
      status: string;
      note: string;
      /** Where the post goes out; several is cross-posting. */
      platforms: string;
      /** The caption the client reads in their cabinet. */
      caption: string;
    };
    /** Sits under the note field: what it is for, in one line. */
    noteHint: string;
    /** Sits under the caption field: the client sees this, not the note. */
    captionHint: string;
    /** The client's answer from their cabinet, shown at the top when editing. */
    clientAnswer: Record<ClientDecision, string>;
    check: {
      title: string;
      waiting: string;
      approve: string;
      returnBack: string;
      commentLabel: string;
      commentPlaceholder: string;
      send: string;
      cancel: string;
      sending: string;
      historyTitle: string;
      decision: { APPROVED: string; RETURNED: string };
      onlyChecker: string;
    };
    media: {
      needTitle: string;
      newPostHint: string;
      label: string;
      hint: string;
      saveFirst: string;
      add: string;
      uploading: string;
      play: string;
      loading: string;
      loadError: string;
      removeTemplate: string;
      limitReached: string;
      tooLargeTemplate: string;
      unsupported: string;
    };
  };
  ratingStars: {
    rateTemplate: string;
    currentTemplate: string;
  };
  postStatus: Record<PostStatus, string>;
  /** The same statuses where the room is a chip or a stepper segment, not a table cell. */
  postStatusShort: Record<PostStatus, string>;
  postType: Record<PostType, string>;
  socialPlatform: Record<SocialPlatform, string>;
  /** The «На сьогодні» block at the top of the Overview. */
  todayPanel: {
    join: string;
    title: string;
    /** `{count}` things in the block. */
    countTemplate: string;
    empty: string;
    groups: Record<TodayWhen, string>;
    kinds: Record<TodayKind, string>;
    /** Client requests: urgent, or where the request stands. */
    requestDetail: { URGENT: string; NEW: string; IN_PROGRESS: string };
    /** Shown when there are more than the block lists. */
    openLabel: string;
  };
  /** Workspace settings — owner or freelancer only. */
  /** The client card's «Кабінет» tab: the agency makes and shares the link. */
  /** The cabinet invite: the client's link with a ready message to send in Telegram or Viber. */
  inviteDialog: {
    offerTitleTemplate: string;
    offerText: string;
    offerYes: string;
    offerLater: string;
    titleTemplate: string;
    intro: string;
    loading: string;
    loadError: string;
    noRights: string;
    messageLabel: string;
    /** {link} is the cabinet address. */
    messageTemplate: string;
    share: string;
    copy: string;
    copied: string;
    copyFailed: string;
    forPersonTemplate: string;
    morePeople: string;
    preview: string;
    close: string;
  };
  /** «Аналітика» (Diana, Dec 29): content and ads for a month, side by side. */
  analyticsPage: {
    title: string;
    subtitleTemplate: string;
    prevMonth: string;
    nextMonth: string;
    allClients: string;
    clientLabel: string;
    loading: string;
    loadError: string;
    retry: string;
    contentTitle: string;
    planned: string;
    published: string;
    inWork: string;
    averageRating: string;
    noRating: string;
    approvedFirstTime: string;
    approvedFirstTimeTemplate: string;
    withChanges: string;
    notSentYet: string;
    byFormat: string;
    byClient: string;
    clientColumn: string;
    emptyContent: string;
    adsTitle: string;
    adsEmpty: string;
    adsMore: string;
    spend: string;
    leads: string;
    cpl: string;
    sales: string;
    reportButton: string;
  };
  /** «Звіти»: the monthly report a client gets as a PDF. */
  reportsPage: {
    title: string;
    intro: string;
    clientLabel: string;
    pickClient: string;
    monthLabel: string;
    download: string;
    preparing: string;
    error: string;
    nothing: string;
    includes: string;
    includesContent: string;
    includesAds: string;
    noClients: string;
    pdf: {
      kicker: string;
      contentSection: string;
      publishedSection: string;
      adsSection: string;
      noAds: string;
      noPublished: string;
      planned: string;
      published: string;
      approvedFirstTime: string;
      averageRating: string;
      date: string;
      post: string;
      format: string;
      rating: string;
      generatedTemplate: string;
    };
  };
  clientPortalLink: {
    title: string;
    intro: string;
    loading: string;
    loadError: string;
    create: string;
    creating: string;
    copy: string;
    copied: string;
    open: string;
    replace: string;
    replaceConfirm: string;
    revoke: string;
    revokeConfirm: string;
    createdTemplate: string;
    whatClientSees: string[];
    noRights: string;
    actionError: string;
    peopleTitle: string;
    peopleIntro: string;
    empty: string;
    addPerson: string;
    nameLabel: string;
    namePlaceholder: string;
    roleLabel: string;
    roles: Record<PortalRole, string>;
    accessTitle: string;
    access: { canApprove: string; seeAds: string; seePayments: string; canRequest: string };
    formatsLabel: string;
    alwaysContent: string;
    save: string;
    cancel: string;
    edit: string;
    unnamed: string;
    limitReached: string;
  };
  /** The client card's «Запити» tab: what the client asked for, and «Домовленості». */
  clientWork: {
    requestsTitle: string;
    requestsIntro: string;
    loading: string;
    loadError: string;
    retry: string;
    empty: string;
    status: Record<ClientRequestStatus, string>;
    urgent: string;
    /** `{date}`. */
    sentTemplate: string;
    take: string;
    done: string;
    reopen: string;
    actionError: string;
    replyOpen: string;
    replyEdit: string;
    replyLabel: string;
    replyPlaceholder: string;
    replySend: string;
    replyDecline: string;
    replyCancel: string;
    replyNeeded: string;
    /** `{date}`. */
    repliedTemplate: string;
    agreementsTitle: string;
    agreementsIntro: string;
    agreementsPlaceholder: string;
    save: string;
    saving: string;
    saved: string;
    saveError: string;
    /** `{date}`. */
    updatedTemplate: string;
    readOnlyEmpty: string;
  };
  /** The client's own cabinet, opened by link with no account. */
  firstSteps: {
    title: string;
    progressTemplate: string;
    hide: string;
    go: string;
    doneLabel: string;
    todoLabel: string;
    steps: Record<
      "CLIENT" | "POST" | "CABINET" | "TELEGRAM" | "TEAM" | "PAYMENT_DETAILS",
      { title: string; hint: string }
    >;
  };
  clientMeta: {
    title: string;
    hint: string;
    adAccount: string;
    instagram: string;
    none: string;
    save: string;
    saved: string;
    error: string;
  };
  targetMeta: { sync: string; syncing: string; done: string; error: string };
  landing: {
    forWho: string;
    title: string;
    lead: string;
    tryFree: string;
    noCard: string;
    login: string;
    nav: { features: string; who: string; price: string };
    sample: string;
    scenesTitle: string;
    /** A line SMM people know from their chats, and what Vedy changes about it. */
    scenes: { pain: string; fix: string }[];
    features: {
      id: "cabinet" | "plan" | "meetings" | "report" | "money";
      title: string;
      text: string;
      points: string[];
    }[];
    whoTitle: string;
    who: { title: string; text: string }[];
    pricesTitle: string;
    price: string;
    priceText: string;
    finalCta: string;
    terms: string;
    privacy: string;
  };
  clientAnswers: {
    title: string;
    decision: { APPROVED: string; CHANGES_REQUESTED: string };
    unnamed: string;
  };
  mediaLightbox: {
    close: string;
    prev: string;
    next: string;
    counterTemplate: string;
  };
  updateBanner: {
    text: string;
    reload: string;
  };
  clientPortal: {
    meetings: { title: string; join: string };
    /** «Як працює кабінет»: shown on a client's first visit, then behind a link. */
    help: {
      meetings: string;
      open: string;
      title: string;
      close: string;
      content: string;
      contentNoApprove: string;
      save: string;
      ads: string;
      payments: string;
      requests: string;
      agreements: string;
      telegram: string;
      link: string;
    };
    telegram: {
      title: string;
      hint: string;
      connected: string;
      connect: string;
      open: string;
      afterOpen: string;
      turnOff: string;
      error: string;
    };
    save: {
      button: string;
      preparing: string;
      again: string;
      done: string;
      error: string;
      copyText: string;
      copied: string;
      copyError: string;
    };
    loading: string;
    openFull: string;
    notFoundTitle: string;
    notFoundText: string;
    loadError: string;
    retry: string;
    kicker: string;
    fromTemplate: string;
    prevMonth: string;
    nextMonth: string;
    tabs: { content: string; ads: string; payments: string; requests: string; agreements: string };
    requests: {
      intro: string;
      titleLabel: string;
      titlePlaceholder: string;
      detailsLabel: string;
      detailsPlaceholder: string;
      urgentLabel: string;
      urgentHint: string;
      submit: string;
      sending: string;
      sent: string;
      listTitle: string;
      empty: string;
      status: Record<ClientRequestStatus, string>;
      urgent: string;
      /** `{date}`. */
      sentTemplate: string;
      replyLabel: string;
    };
    agreementsIntro: string;
    waitingTemplate: string;
    waitingOthersTemplate: string;
    nothingWaiting: string;
    emptyContent: string;
    emptyAds: string;
    /** `{amount}` — the unpaid total, per currency. */
    owedTemplate: string;
    nothingOwed: string;
    emptyInvoices: string;
    invoiceNumberTemplate: string;
    issuedTemplate: string;
    dueTemplate: string;
    invoiceStatus: { PENDING: string; OVERDUE: string; PAID: string };
    paymentDetailsTitle: string;
    noPaymentDetails: string;
    status: { REVIEW: string; READY: string; PUBLISHED: string };
    approve: string;
    requestChanges: string;
    commentLabel: string;
    commentPlaceholder: string;
    send: string;
    cancel: string;
    sending: string;
    decisionError: string;
    approvedNote: string;
    /** `{name}` */
    greetingTemplate: string;
    /** `{who}` */
    decidedByTemplate: string;
    noApprovalNote: string;
    noRequestsNote: string;
    changesNoteTemplate: string;
    campaignPeriodTemplate: string;
    campaignOngoingTemplate: string;
    metrics: {
      spend: string;
      impressions: string;
      reach: string;
      clicks: string;
      leads: string;
      cpl: string;
      sales: string;
      revenue: string;
      roas: string;
    };
    noNumbers: string;
    footer: string;
  };
  settingsPage: {
    title: string;
    appearance: { title: string; hint: string; light: string; dark: string };
    /** «Видалити акаунт»: what goes depends on who deletes (backend AccountDeletionService). */
    deleteAccount: {
      title: string;
      hintOwner: string;
      hintFreelancer: string;
      hintMember: string;
      open: string;
      password: string;
      confirm: string;
      confirmLoading: string;
      cancel: string;
      wrongPassword: string;
      error: string;
    };
    subtitle: string;
    loading: string;
    loadError: string;
    retry: string;
    sectionsTitle: string;
    sectionsHint: string;
    sectionHints: Record<"CONTENT" | "TARGET" | "FINANCE", string>;
    on: string;
    off: string;
    saveError: string;
    keepOneNote: string;
    teamNote: string;
    paymentsTitle: string;
    paymentsHint: string;
    paymentDetailsLabel: string;
    paymentDetailsPlaceholder: string;
    reminderEmailsLabel: string;
    reminderEmailsHint: string;
    save: string;
    saving: string;
    saved: string;
    telegramTitle: string;
    telegramHint: string;
    telegramConnected: string;
    telegramNotConnected: string;
    telegramConnect: string;
    telegramConnecting: string;
    telegramOpenBot: string;
    telegramLinkNote: string;
    telegramDisconnect: string;
    telegramUnavailable: string;
    telegramNoticesTitle: string;
    telegramMorningPlan: string;
    telegramMorningPlanHint: string;
    telegramEventReminders: string;
    telegramEventRemindersHint: string;
    telegramPayments: string;
    telegramPaymentsHint: string;
    telegramAllClients: string;
    telegramAllClientsHint: string;
    telegramTeamActivity: string;
    telegramTeamActivityHint: string;
    contentCheck: {
      title: string;
      hint: string;
      enabledLabel: string;
      enabledHint: string;
      defaultCheckers: string;
      saved: string;
    };
  };
  /** The targetologist's task board (the Таргет section). */
  targetKind: Record<TargetTaskKind, string>;
  targetStatus: Record<TargetTaskStatus, string>;
  targetPage: {
    title: string;
    subtitleTemplate: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    allClients: string;
    clientFilterLabelTemplate: string;
    newTaskButton: string;
    emptyColumn: string;
    emptyBoard: string;
    overdueBadge: string;
    dueTemplate: string;
    noDueDate: string;
    advanceTemplate: string;
    edit: string;
    delete: string;
    deleteConfirmTitle: string;
    deleteConfirmMessageTemplate: string;
  };
  targetTabs: {
    label: string;
    tasks: string;
    campaigns: string;
    analytics: string;
    creatives: string;
    funnels: string;
  };
  campaignPlatform: Record<CampaignPlatform, string>;
  campaignStatus: Record<CampaignStatus, string>;
  /** How a campaign's funnel went, as the team marks it. */
  funnelOutcome: Record<FunnelOutcome, string>;
  /** The funnel library tab: niche cards, then each funnel drawn as blocks. */
  funnelLibrary: {
    subtitle: string;
    intro: string;
    funnelCount: PluralForms;
    back: string;
    when: string;
    budget: string;
    measure: string;
    budgetLabels: Record<FunnelBudget, string>;
    usedTemplate: string;
    historyTemplate: string;
  };
  /** Advertising figures — used by the campaigns, their stats form and the analysis. */
  metrics: {
    spend: string;
    impressions: string;
    reach: string;
    clicks: string;
    leads: string;
    revenue: string;
    ctr: string;
    cpc: string;
    cpl: string;
    cpm: string;
    roas: string;
    reachNote: string;
    sales: string;
    costPerSale: string;
    leadToSale: string;
    profit: string;
    /** "Вклали {spend}, повернули {revenue}: на кожну гривню реклами {perHryvnia} грн." */
    paybackTemplate: string;
    paybackLossTemplate: string;
    paybackMissing: string;
  };
  campaignsTab: {
    subtitleTemplate: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    newButton: string;
    empty: string;
    budgetTemplate: string;
    periodTemplate: string;
    periodOpenTemplate: string;
    statDaysTemplate: string;
    noStats: string;
    enterStats: string;
    edit: string;
    delete: string;
    deleteConfirmTitle: string;
    deleteConfirmMessageTemplate: string;
    funnelLabel: string;
    /** "1 лис. 2026 — 30 лис. 2026 · 30 днів" */
    funnelPeriodTemplate: string;
    funnelDays: PluralForms;
  };
  campaignDrawer: {
    createTitle: string;
    editTitle: string;
    close: string;
    fields: {
      client: string;
      name: string;
      platform: string;
      status: string;
      startDate: string;
      endDate: string;
      budget: string;
      funnel: string;
      funnelOutcome: string;
      funnelNote: string;
      funnelFrom: string;
      funnelTo: string;
    };
    funnelPeriodHint: string;
    noFunnel: string;
    outcomeNotYet: string;
    funnelNotePlaceholder: string;
    noClients: string;
    completedClientOptionTemplate: string;
    submitIdle: string;
    submitLoading: string;
  };
  statsDrawer: {
    title: string;
    close: string;
    loading: string;
    loadErrorPrefix: string;
    formTitle: string;
    replaceNote: string;
    fields: {
      date: string;
      spend: string;
      impressions: string;
      reach: string;
      clicks: string;
      leads: string;
      revenue: string;
    };
    revenueHint: string;
    save: string;
    saving: string;
    tableTitle: string;
    noRows: string;
    dateColumn: string;
    deleteRow: string;
    deleteRowConfirm: string;
    editRow: string;
    resultsTitle: string;
    resultsHint: string;
    resultFields: { from: string; to: string; sales: string; revenue: string };
    saveResult: string;
    resultsEmpty: string;
    periodColumn: string;
    deleteResultConfirm: string;
    importSales: string;
  };
  /** «Імпорт CSV» in the campaign statistics drawer: fill many days from an ad cabinet's export. */
  salesImport: {
    title: string;
    hint: string;
    fileLabel: string;
    fileTooLarge: string;
    fileUnreadable: string;
    noTable: string;
    fields: { date: string; amount: string; count: string };
    eachRowIsASale: string;
    noRows: string;
    summaryTemplate: string;
    problemsTemplate: string;
    doneTemplate: string;
    submit: string;
  };
  statsImport: {
    button: string;
    title: string;
    hint: string;
    fileLabel: string;
    fileTooLarge: string;
    fileUnreadable: string;
    noTable: string;
    mappingTitle: string;
    mappingHint: string;
    fields: {
      date: string;
      spend: string;
      impressions: string;
      reach: string;
      clicks: string;
      leads: string;
      revenue: string;
    };
    notMapped: string;
    dateFormatLabel: string;
    dateFormatAuto: string;
    dateFormatUs: string;
    campaignFilterLabel: string;
    campaignFilterPlaceholder: string;
    campaignFilterHint: string;
    previewTitle: string;
    summaryTemplate: string;
    skippedTemplate: string;
    problemsTitle: string;
    problemTemplate: string;
    problemsMoreTemplate: string;
    problemReason: {
      number: string;
      negative: string;
      clicksOverImpressions: string;
      reachOverImpressions: string;
    };
    tooMany: string;
    noRows: string;
    cancel: string;
    submitIdle: string;
    submitLoading: string;
    doneTemplate: string;
    close: string;
  };
  analyticsTab: {
    subtitleTemplate: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    periodFrom: string;
    periodTo: string;
    last7: string;
    last30: string;
    last90: string;
    empty: string;
    totalsTitle: string;
    byCampaignTitle: string;
    byPlatformTitle: string;
    dailyTitle: string;
    campaignColumn: string;
    platformColumn: string;
    bestBadge: string;
    bestHint: string;
    dailySpendLabel: string;
    dailyLeadsLabel: string;
  };
  /** «Звіт у PDF» from the Аналітика tab: a document for the client built from the entered statistics. */
  adReport: {
    button: string;
    dialogTitle: string;
    hint: string;
    clientLabel: string;
    clientPlaceholder: string;
    fromLabel: string;
    toLabel: string;
    last30: string;
    lastMonth: string;
    cancel: string;
    submitIdle: string;
    submitLoading: string;
    rangeInvalid: string;
    rangeTooLong: string;
    noData: string;
    loadError: string;
    pdf: {
      title: string;
      periodLabel: string;
      generatedTemplate: string;
      /** The currency as a word: the PDF's font has no ₴ glyph. */
      currency: string;
      sections: {
        totals: string;
        insights: string;
        campaigns: string;
        platforms: string;
        daily: string;
      };
      headers: { campaign: string; platform: string; date: string };
      insights: {
        summaryTemplate: string;
        summaryNoLeadsTemplate: string;
        roasTemplate: string;
        bestCampaignTemplate: string;
        bestDayTemplate: string;
        reachNote: string;
      };
    };
  };
  creativesTab: {
    subtitleTemplate: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    uploadButton: string;
    empty: string;
    campaignFilterAll: string;
    noCampaign: string;
    play: string;
    previewLoading: string;
    previewError: string;
    download: string;
    delete: string;
    deleteConfirmTitle: string;
    deleteConfirmMessageTemplate: string;
    kind: Record<CreativeKind, string>;
    uploadedByTemplate: string;
  };
  creativeDrawer: {
    title: string;
    close: string;
    fields: { client: string; campaign: string; name: string; file: string };
    noCampaign: string;
    noClients: string;
    completedClientOptionTemplate: string;
    nameHint: string;
    formatsHint: string;
    tooLargeImage: string;
    tooLargeVideo: string;
    unsupported: string;
    submitIdle: string;
    submitLoading: string;
  };
  targetTaskDrawer: {
    createTitle: string;
    editTitle: string;
    close: string;
    authorLabel: string;
    unknownAuthor: string;
    fields: {
      client: string;
      title: string;
      kind: string;
      dueDate: string;
      status: string;
      description: string;
    };
    descriptionHint: string;
    noClients: string;
    completedClientOptionTemplate: string;
    submitIdle: string;
    submitLoading: string;
  };
  teamPage: {
    title: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    inviteButton: string;
    subtitleTemplate: string;
    removeTitle: string;
    removeMessageTemplate: string;
    replacementLabel: string;
    replacementNone: string;
    removeConfirm: string;
    removedTemplate: string;
    handedOverTemplate: string;
    unassignedTemplate: string;
    removeError: string;
    reactivatedTemplate: string;
    reactivateError: string;
  };
  teamTable: {
    normLabel: string;
    normHint: string;
    empty: string;
    headers: {
      member: string;
      role: string;
      load: string;
      clients: string;
      status: string;
    };
    status: Record<TeamMemberStatus, string>;
    accessColumn: string;
    editAccessAction: string;
    revokeAction: string;
    revokeConfirmTitle: string;
    revokeConfirmMessageTemplate: string;
    revokeErrorFallback: string;
    removeAction: string;
    reactivateAction: string;
    reactivatingAction: string;
  };
  editMemberAccessDrawer: {
    titleTemplate: string;
    close: string;
    intro: string;
    genericError: string;
    submitIdle: string;
    submitLoading: string;
  };
  inviteTeamMemberDrawer: {
    title: string;
    close: string;
    genericError: string;
    submitIdle: string;
    submitLoading: string;
    fields: {
      fullName: string;
      email: string;
      role: string;
    };
    accessTitle: string;
    accessNote: string;
    successTitle: string;
    successIntroTemplate: string;
    linkLabel: string;
    copyButton: string;
    copiedButton: string;
    doneButton: string;
  };
  clientStatus: Record<ClientStatus, string>;
  clientStage: Record<ClientStage, string>;
  role: Record<Role, string>;
  appSection: Record<AppSection, string>;
  accessLevel: Record<AccessLevel, string>;
  chip: {
    tone: Record<ChipTone, string>;
  };
  nav: {
    groups: Record<NavGroupKey, string>;
    items: Record<NavItemKey, string>;
  };
  workspace: {
    modeLabel: string;
    /** What the account is: a freelancer's own or an agency (owner and the team). */
    freelancer: string;
    agency: string;
  };
  addClientDrawer: {
    title: string;
    /** The same form, opened on an existing client — owner only. */
    editTitle: string;
    editSubmitIdle: string;
    editSubmitLoading: string;
    close: string;
    genericError: string;
    submitIdle: string;
    submitLoading: string;
    fields: {
      name: string;
      niche: string;
      status: string;
      stage: string;
      tariffPlan: string;
      revenue: string;
      startDate: string;
      contactSectionTitle: string;
      contactName: string;
      contactRole: string;
      contactPhone: string;
      contactEmail: string;
    };
  };
  clientDetailDrawer: {
    archiveDeletesTemplate: string;
    archiveCleared: string;
    loading: string;
    /** The client became unreachable while its drawer was open — see ClientsPage. */
    unavailable: string;
    close: string;
    notImplemented: string;
    writeAction: string;
    /** «Запросити в кабінет»: opens the invite with the client's link and a ready message. */
    inviteAction: string;
    invoiceAction: string;
    callAriaLabel: string;
    messageAriaLabel: string;
    archiveIdle: string;
    archiving: string;
    archiveDone: string;
    tabs: Record<ClientDetailTab, string>;
    contentEmpty: string;
    financeEmpty: string;
    filesEmpty: string;
    notesLockNote: string;
    notesEmpty: string;
    sectionStage: string;
    statRevenueLabel: string;
    /** A team member's version: their own pay from this client, not the agency's. */
    statRevenueLabelPersonal: string;
    editClient: string;
    statDurationLabel: string;
    sectionContact: string;
    sectionActivity: string;
    activityEmpty: string;
    archiveConfirmTitle: string;
    archiveConfirmMessageTemplate: string;
    archiveErrorFallback: string;
    deleteIdle: string;
    deleteConfirmTitle: string;
    /** Says it goes to the trash, for how long, and where to get it back. Contains {name} and {days}. */
    deleteConfirmMessageTemplate: string;
    deleteConfirmLabel: string;
    deleteErrorFallback: string;
    sectionAssignees: string;
    editAssignees: string;
    saveAssignees: string;
    savingAssignees: string;
    cancelAssignees: string;
    assigneesEmpty: string;
    assigneesErrorFallback: string;
  };
  /** The client drawer's «Нотатки» tab — shared by everyone who can see the client. */
  clientNotesTab: {
    sharedNote: string;
    placeholder: string;
    add: string;
    adding: string;
    empty: string;
    edit: string;
    save: string;
    cancel: string;
    delete: string;
    editedSuffix: string;
    loadError: string;
    retry: string;
    deleteConfirmTitle: string;
    deleteConfirmMessage: string;
    readOnly: string;
  };
  /** The client drawer's «Файли» tab. */
  clientFilesTab: {
    linksTitle: string;
    linksHint: string;
    linkTitle: string;
    linkTitlePlaceholder: string;
    linkUrl: string;
    addLink: string;
    addingLink: string;
    noLinks: string;
    open: string;
    deleteLinkConfirmTitle: string;
    filesTitle: string;
    hintTemplate: string;
    upload: string;
    uploading: string;
    empty: string;
    download: string;
    delete: string;
    uploadedByTemplate: string;
    loadError: string;
    retry: string;
    tooLarge: string;
    unsupportedType: string;
    deleteConfirmTitle: string;
    deleteConfirmMessageTemplate: string;
    readOnly: string;
  };
  /** The client card's path, package and month of work (ClientPlanSection). */
  clientPlan: {
    loading: string;
    loadError: string;
    retry: string;
    saveError: string;
    pathTitle: string;
    pathHint: string;
    pathHintReadOnly: string;
    stageHints: Record<ClientStage, string>;
    packageTitle: string;
    packageHint: string;
    edit: string;
    save: string;
    cancel: string;
    services: string;
    serviceLabels: { smm: string; shoot: string; target: string };
    noServices: string;
    contentTitle: string;
    posts: string;
    stories: string;
    reels: string;
    paymentTitle: string;
    amountLabel: string;
    terms: Record<PaymentTerms, string>;
    termsHints: Record<PaymentTerms, string>;
    cycleLabel: string;
    cycleOption: string;
    monthTitle: string;
    progress: string;
    monthFooter: string;
    items: Record<MonthItemKey, string>;
    itemHints: { SHOOT: string; ADS: string; PUBLISHED: string; REPORT: string };
    contentCounts: string;
    paymentHint: string;
    fromFinance: string;
    doneBy: string;
    markLabel: string;
    unmarkLabel: string;
  };
  cooperationTimeline: {
    completedOverride: string;
  };
  /**
   * The client drawer's «Контент-план» tab — owned by `ClientsPage`
   * (`ClientContentPlanTab`), not by the drawer, which only gives it the slot.
   */
  /** The client drawer's «Фінанси» tab: one month of this client's money. */
  clientFinanceTab: {
    loading: string;
    loadError: string;
    retry: string;
    empty: string;
    /** The member's grant on FINANCE is NONE. */
    noAccess: string;
    received: string;
    awaiting: string;
    overdue: string;
    /** Beside an entry's type when its due date has passed unpaid. */
    overdueMark: string;
    previousMonth: string;
    nextMonth: string;
  };
  clientContentPlanTab: {
    loading: string;
    loadError: string;
    retry: string;
    /** Scoped to the month on screen — the navigator above it names which. */
    empty: string;
    /** The member's grant on CONTENT is NONE — the plan is somebody else's section. */
    noAccess: string;
    todaySuffix: string;
    /**
     * {name} — who wrote the post. Labelled, like the board card's own
     * `contentPlanBoard.authorTemplate`: the drawer's header renders the
     * client's staffing as a `·`-joined list of member names just above this,
     * so a bare name in a `·`-joined meta line reads as an assignee.
     */
    authorTemplate: string;
    previousMonth: string;
    nextMonth: string;
  };
  assigneeStack: {
    /** The "+2" bubble when the staffing outruns the avatars shown. */
    overflowTemplate: string;
    /** Trails the first name when others are hidden, e.g. "Оксана +2". */
    andMoreTemplate: string;
  };
  /** Shared by the create drawer and the client detail drawer's staffing section. */
  assigneePicker: {
    label: string;
    empty: string;
    hint: string;
  };
  clientTable: {
    /** The small «Запросити» on each row: opens the cabinet invite. */
    invite: string;
    empty: string;
    headers: {
      client: string;
      specialist: string;
      status: string;
      nextPost: string;
      revenue: string;
      activity: string;
    };
  };
  attentionList: {
    title: string;
    allLink: string;
    empty: string;
  };
  confirmationDialog: {
    confirmLabel: string;
    cancelLabel: string;
    confirming: string;
  };
  contentPlanStrip: {
    title: string;
    empty: string;
  };
  eventLedger: {
    /** «Приєднатися»: the event's meeting link. */
    join: string;
    shownToClient: string;
    title: string;
    emptyMonth: string;
    prevMonth: string;
    nextMonth: string;
    empty: string;
    headers: {
      time: string;
      who: string;
      action: string;
      type: string;
      amount: string;
    };
    tag: Record<EventTag, string>;
    kind: Record<EventKind, string>;
    add: string;
    delete: string;
    deleteConfirm: string;
    deleteError: string;
  };
  /** «+» → «Подія». */
  addEvent: {
    title: string;
    nameLabel: string;
    namePlaceholder: string;
    kindLabel: string;
    dateLabel: string;
    timeLabel: string;
    clientLabel: string;
    noClient: string;
    save: string;
    saving: string;
    cancel: string;
    hint: string;
    /** Where to join: a Zoom or Google Meet link. */
    linkLabel: string;
    linkPlaceholder: string;
    /** «Показати клієнту»: the event in the client's cabinet and its reminder to them. */
    showToClient: string;
    showToClientHint: string;
  };
  /** «Фінанси» by project: one card per client for the month, and what is still unpaid. */
  financeProjects: {
    title: string;
    hint: string;
    newProject: string;
    empty: string;
    noClient: string;
    clientPays: string;
    wePay: string;
    noIncome: string;
    noCosts: string;
    income: string;
    costs: string;
    profit: string;
    toPay: string;
    paid: string;
    pending: string;
    allPaid: string;
    hasPending: string;
    /** `{paid}` of `{total}` costs paid. */
    costsPaidTemplate: string;
    clientPaid: string;
    clientNotPaid: string;
    edit: string;
    /** `{month}`, e.g. «січень». */
    repeatTemplate: string;
    repeating: string;
    /** `{count}` lines, `{month}`. */
    repeatedTemplate: string;
    repeatedNone: string;
    statusError: string;
    add: {
      income: string;
      smm: string;
      photographer: string;
      pm: string;
      tax: string;
      travel: string;
      apps: string;
      other: string;
    };
    pendingTitle: string;
    owedToUs: string;
    weOwe: string;
    nothingPending: string;
    showAll: string;
    hideAll: string;
  };
  financePage: {
    title: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    newEntryButton: string;
    /** Under the page title: what the month came to, e.g. "Чистий прибуток ₴87 800". */
    subtitleTemplate: string;
    previousMonth: string;
    nextMonth: string;
    clientFilterLabelTemplate: string;
    allClients: string;
    /** The chip row. `all` is the absence of a type filter, not a value of one. */
    typeFilterAll: string;
    deleteConfirmTitle: string;
    deleteConfirmMessageTemplate: string;
  };
  contentPlanExport: {
    button: string;
    dialogTitle: string;
    hint: string;
    clientLabel: string;
    clientPlaceholder: string;
    fromLabel: string;
    toLabel: string;
    thisMonth: string;
    nextMonth: string;
    includeDraftsTemplate: string;
    cancel: string;
    submitIdle: string;
    submitLoading: string;
    rangeInvalid: string;
    rangeTooLong: string;
    noPosts: string;
    loadError: string;
    /** The document itself — what the client reads. */
    pdf: {
      title: string;
      periodLabel: string;
      summaryTemplate: string;
      generatedTemplate: string;
      headers: { date: string; type: string; publication: string; status: string };
    };
  };
  mySalaryPage: {
    title: string;
    /** Under the title: what the member has received this month, e.g. "Отримано ₴20 000". */
    subtitleTemplate: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    previousMonth: string;
    nextMonth: string;
    paidLabel: string;
    pendingLabel: string;
    privacyNote: string;
    empty: string;
    headers: { payment: string; date: string; method: string; status: string; amount: string };
  };
  /** The invoice PDF a client pays from: «Завантажити PDF» in Фінанси and in the client cabinet. */
  invoicePdf: {
    title: string;
    numberTemplate: string;
    issuedLabel: string;
    dueLabel: string;
    fromLabel: string;
    toLabel: string;
    itemHeader: string;
    amountHeader: string;
    totalLabel: string;
    paymentDetailsTitle: string;
    noPaymentDetails: string;
    paid: string;
    uah: string;
    footer: string;
    download: string;
    downloading: string;
    error: string;
  };
  planPage: {
    launchName: string;
    launchPrice: string;
    launchStatus: string;
    launchReviewHeading: string;
    launchReviewText: string;
    title: string;
    loading: string;
    loadErrorPrefix: string;
    retry: string;
    planName: Record<SubscriptionPlan, string>;
    /** "299 грн / місяць" — the price comes from the server. */
    priceTemplate: string;
    /**
     * The trial line, one template per plural form of the days left, e.g.
     * "Пробний період: лишилося 12 днів, до 30 грудня 2026 р.". Placeholders: {count}, {date}.
     */
    trialStatusTemplates: PluralForms;
    /** "Оплачено до {date}". */
    activeStatusTemplate: string;
    expiredStatus: string;
    freeStatus: string;
    /** No payment button exists yet — this says so instead of pretending to charge. */
    paymentSoon: string;
    /** "{count} днів" / "{count} тижні" — the review bonus spelled out; weeks when it divides evenly. */
    days: PluralForms;
    weeks: PluralForms;
    /** "Отримайте ще {period} безкоштовно". */
    reviewBonusHeadingTemplate: string;
    reviewBonusText: string;
    reviewThanksHeading: string;
    reviewThanksText: string;
    reviewLabel: string;
    reviewPlaceholder: string;
    /** Under the textarea: "{count} / {min} символів мінімум" while it is too short. */
    reviewCounterTemplate: string;
    submitIdle: string;
    submitLoading: string;
    /** After the first review: "Додали {period}. Тепер доступ до {date}." */
    reviewBonusSuccessTemplate: string;
    reviewSuccess: string;
    reviewTooShort: string;
    reviewLimit: string;
    reviewError: string;
    reviewTelegram: string;
    reviewTelegramLink: string;
    /** No handle, address or phone number on purpose — none is settled yet. */
    support: string;
  };
  financeStatCards: {
    income: string;
    expenses: string;
    netProfit: string;
    taxReserve: string;
    /** Under the tax-reserve bar, e.g. "61% від цільових ₴30 000". */
    taxReserveGoalTemplate: string;
    /** Shown instead when the month has no goal set — there is no bar to explain. */
    taxReserveNoGoal: string;
    /** Screen-reader wording for the month-on-month arrow. */
    deltaUpTemplate: string;
    deltaDownTemplate: string;
    /** The receivable line under the cards, e.g. "₴18 000 прострочено (1 рахунок)". */
    overdueTemplate: string;
  };
  cashFlowChart: {
    title: string;
    incomeLegend: string;
    expensesLegend: string;
    empty: string;
  };
  financeRegister: {
    empty: string;
    /** Marks a row the register carried forward from an earlier month. */
    carriedOverLabel: string;
    overdueBadge: string;
    headers: {
      operation: string;
      date: string;
      method: string;
      status: string;
      amount: string;
    };
  };
  financeEntryDrawer: {
    createTitle: string;
    editTitle: string;
    close: string;
    detailsSection: string;
    paymentStatusSection: string;
    /** Explains why «Прострочено» is not one of the stepper's buttons. */
    overdueNotice: string;
    fields: {
      type: string;
      title: string;
      description: string;
      amount: string;
      client: string;
      counterparty: string;
      recipient: string;
      entryDate: string;
      dueDate: string;
      method: string;
      invoiceNumber: string;
    };
    noClient: string;
    counterpartyHint: string;
    recipientNone: string;
    recipientHint: string;
    dueDateHint: string;
    submitIdle: string;
    submitLoading: string;
    markPaid: string;
    deleteLabel: string;
    remindClient: string;
    invoicePdfHint: string;
    reminderHint: string;
    /** `{client}` — the client's name. */
    reminderConfirmTemplate: string;
    reminderSend: string;
    reminderSending: string;
    reminderCancel: string;
    /** `{date}` — when the last reminder went out. */
    reminderSentTemplate: string;
  };
  financeEntryType: Record<FinanceEntryType, string>;
  /** The two stored states. «Прострочено» is `financeRegister.overdueBadge` — it is not one of these. */
  paymentStatus: Record<PaymentStatus, string>;
  paymentMethod: Record<PaymentMethod, string>;
  taxPanel: {
    title: string;
    statusLabel: string;
    notChosen: string;
    scheduleLabel: string;
    schedule: Record<"MONTHLY" | "QUARTERLY", string>;
    status: Record<"FOP2" | "FOP3" | "FOP3_VAT" | "OTHER", string>;
    pick: string;
    other: string;
    singleTax: string;
    militaryLevy: string;
    esv: string;
    total: string;
    group3Note: string;
    reserveNote: string;
    reportsNote: Record<"FOP2" | "FOP3", string>;
    yearIncome: string;
    limitWarning: string;
    next: string;
    reminders: string;
    disclaimerTemplate: string;
    error: string;
  };
  financeStrip: {
    goal: {
      open: string;
      hint: string;
      revenue: string;
      tax: string;
      note: string;
      save: string;
      cancel: string;
      error: string;
    };
    title: string;
    /** A team member's version of the panel: their own pay, not the agency's. */
    personalTitle: string;
    personalEmpty: string;
    noAccess: string;
  };
  mobileHeader: {
    logoutLabel: string;
  };
  revenueHero: {
    kickerTemplate: string;
    range: Record<"week" | "month" | "year", string>;
    empty: string;
    noAccess: string;
  };
  sidebar: {
    /** Tooltip on a nav item whose module isn't built yet: says when it comes. */
    disabledTooltip: string;
    /** Short label beside such an item, e.g. "з січня". */
    comingSoonBadge: string;
    /** The footer pill linking to «Тариф» during a trial, e.g. "Пробний період · 12 дн.". */
    trialPillTemplate: string;
    trialExpiredPill: string;
  };
  loadBar: {
    countTemplate: string;
    ofNormTemplate: string;
    noNormHint: string;
    state: { under: string; even: string; over: string };
  };
  teamWorkload: {
    title: string;
    empty: string;
    clientCountTemplate: string;
  };
  topbar: {
    logoutLabel: string;
  };
  mobileTabBar: {
    moreTab: string;
    disabledFabTooltip: string;
  };
}
