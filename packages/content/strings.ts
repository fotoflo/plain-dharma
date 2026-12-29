// UI strings for Plain Dharma, keyed by locale.
//
// This module covers chrome-level strings only: nav, headers/footers, page
// titles/metadata, CTAs, accessibility labels, and standing prose on the
// home/read/about pages. Sutta-level content (SUTTA_META titles, DROPS,
// PREFACE/CLOSING, MDX body text) is handled separately under the content
// layer.
//
// `Strings = typeof en` is the single source of truth for shape. Every
// non-English locale is typed as `Strings` so missing keys are compile-time
// errors. Prefer `getStrings(locale)` for ergonomics; `t()` is offered for
// one-off lookups.

import type { Locale } from "./index";

// NOTE on the absence of `as const`: keeping `en` as a plain object means
// every leaf value is typed as `string` rather than its literal value. That
// is exactly what we want — `Strings = typeof en` then describes the SHAPE
// of the dictionary (nested sections + which keys exist) without locking
// `zh` into having to repeat the English text verbatim.
const en = {
  nav: {
    read: "Read",
    about: "About",
    glossary: "Glossary",
    download: "Download",
    remix: "Remix",
    contribute: "Contribute",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    home: "Home",
    more: "More",
  },
  more: {
    brand: "Plain Dharma",
    settings: "Settings",
    appearance: "Appearance",
    themeLight: "Light",
    themeDark: "Dark",
    themeAuto: "Auto",
    language: "Language",
    support: "Support the project",
    donate: "Donate",
    newsletter: "Newsletter",
    feedback: "Send feedback",
    offlineSection: "Offline",
    clearOffline: "Clear offline audio",
    clearOfflineConfirm:
      "Remove the downloaded audio from this device? You can download it again anytime.",
    clearOfflineCancel: "Cancel",
    clearOfflineConfirmCta: "Clear",
    aboutSection: "About",
    aboutApp: "About Plain Dharma",
    downloadBook: "Download the book",
    signedIn: "Signed in",
    signOut: "Sign out",
    deleteAccount: "Delete account",
    deleteAccountConfirm:
      "This permanently deletes your account and all your synced highlights and notes. This can’t be undone.",
    deleteAccountCta: "Delete account",
    deleteAccountError: "Couldn’t delete your account. Please try again.",
    signInTitle: "Sign in to sync",
    signInSub: "Highlights & notes across your devices",
    syncedSub: "Synced across your devices",
  },
  home: {
    kicker: "Plain Dharma",
    heroLine1: "Old Wisdom.",
    heroLine2: "Plain English.",
    heroSubtitle:
      "The Buddha's foundational teachings, in modern English.",
    ctaReadAll: "Read all six",
    ctaDownload: "Free Download",
    heroBlurb:
      "Six short sutras — the ones at the root of the whole tradition. They began as an oral tradition and were only later written down by monks, so they're translated here back toward the spoken word, for a first-time reader who'd rather understand than wade through footnotes. Free to read, free to copy, free to print, free to listen.",
    sixTeachingsLabel: "The six teachings",
    bookTitle: "Download the Book",
    bookFormats: "Available in paperback, ebook, audiobook, and app form.",
    bookBlurb:
      "The audiobook is a calm, narrated reading — about 38 minutes, chapter by chapter, with markers so you can move between teachings.",
    bookCta: "Free Download",
    bookCtaPaperback: "Paperback on Amazon",
    bookCtaListen: "Listen to the Audiobook",
    bookCtaSpotify: "Listen on Spotify",
    getTheApp: "Get the app",
    appBetaCta: "Try the iPhone beta",
    appBetaNote: "Free on TestFlight — the App Store version is on the way.",
    appBandKicker: "On your phone",
    appBandTitle: "Read and listen, anywhere",
    appBandBody:
      "The free app keeps every teaching and its narration with you offline — pick up where you left off, even on a plane or in airplane mode. Your highlights and notes sync across your phone and the web.",
  },
  sutta: {
    previous: "Previous",
    next: "Next",
    readAllOnOnePage: "Read all six on one page →",
  },
  read: {
    metadataTitle: "Six Core Buddhist Sutras in Plain English",
    metadataDescription:
      "The six core Buddhist sutras (suttas) — the Buddha's foundational teachings — in plain modern English. Free to read, about an hour for all six.",
    kicker: "All six teachings",
    h1: "The Buddha's foundational teachings",
    subtitle:
      "In order, in modern English. Roughly an hour to read all six.",
    onThisPage: "On this page",
    openOnOwnPage: "Open this teaching on its own page →",
  },
  about: {
    metadataTitle: "About this version",
    metadataDescription:
      "What Plain Dharma is, who it's for, and where the original teachings come from.",
    kicker: "About",
    h1: "About this version",
    p1: "These six teachings are rendered here in plain modern English — not as a scholarly translation, but as a plain reading of what the Buddha actually said. The suttas began as an oral tradition and were only later written down by monks, so this version takes the liberty of translating them back toward the spoken word. The goal is to make the foundational teachings accessible to a first-time reader without sacrificing the substance.",
    p2: "This is not a substitute for canonical translation. If you find a teaching here that moves you, the next step is to read the same passage as translated by Bhikkhu Bodhi, Thanissaro Bhikkhu, or the collaborative team at SuttaCentral — three rigorous sources, all freely available.",
    p3PreservedStripped:
      "What's preserved: the structure, the repetitions, the key images, and the moments where the original itself does something striking — like the cosmic ending of the first talk, or the mother-and-only-child image in the Mettā Sutra. What's stripped: archaic English (\"thus have I heard\"), unfamiliar terminology where a modern word does the same job, and the formal cadences that can put a contemporary reader to sleep.",
    h2WhySix: "Why six?",
    pWhySix1:
      "These six are the foundation. Every later teaching, every commentary, every Buddhist tradition — they all build on these. If you've read them, you've read what was there at the start.",
    pWhySix2:
      "The choice of six (and not ten or twenty) is deliberate: enough to understand the whole shape of the teaching without overwhelming someone new to it. The full site reads in about 45 minutes.",
    h2License: "License",
    pLicense1Prefix:
      "Everything on this site is dedicated to the public domain under ",
    pLicense1LinkText: "CC0",
    pLicense1Suffix:
      ". Copy it, print it, translate it, distribute it, modify it. No permission needed; no attribution required.",
    pLicense2:
      "This is in keeping with the Buddhist tradition of the dharma gift — the practice of freely sharing teachings without expectation of return.",
    h2GoingDeeper: "Going deeper",
    pGoingDeeperIntro:
      "For the original Pali texts and scholarly translations:",
    liSuttaCentralLink: "SuttaCentral",
    liSuttaCentralSuffix:
      " — modern collaborative translations and parallels across traditions, freely accessible.",
    liAccessToInsightLink: "Access to Insight",
    liAccessToInsightSuffix:
      " — Thanissaro Bhikkhu's free translations, with extensive notes and commentary.",
    liBodhiBooks:
      "In the Buddha's Words and the four Nikāya volumes by Bhikkhu Bodhi (Wisdom Publications) — the most highly regarded modern translations, available in print.",
    pGlossaryRefPrefix: "For terminology, see the ",
    pGlossaryRefLinkText: "Glossary",
    pGlossaryRefSuffix: ".",
    h2HowMade: "How this was made",
    pHowMade1:
      "The English was translated from the original Pali by Claude Opus (Anthropic's AI), then edited line by line by Alex Miller. The Chinese was translated from the Pali by Claude Opus too, and edited by Yan Zhang. The audio is an ElevenLabs voice; the art and logos are Gemini, recolored and partially reworked by hand.",
    pHowMadeSoftware:
      "The site, the mobile app, and the scripts that build the ebooks and generated the narration were all written by Claude too.",
    pHowMade2:
      "We tell you plainly because you deserve to know what you're reading and hearing.",
    pHowMade3:
      "We don't take lightly what these tools mean for the people whose craft they touch. But we could never have made this ourselves — translating the suttas means reading Pali, and neither of us can. The tools made possible a free gift that was otherwise beyond us, offered in the spirit of the old dharma gift: freely given, asking nothing back.",
    pHowMade4: "What's here is a starting point, not a final word.",
    pCoverCredit: "Cover design by Alex Miller and Ellen Shapiro.",
    ctaStartReading: "Start reading →",
  },
  contribute: {
    metadataTitle: "Contribute",
    metadataDescription:
      "Plain Dharma is open and public domain. How copy editors, translators, and voice artists can help carry it further — and how to get in touch.",
    kicker: "Contribute",
    h1: "Help carry this further",
    pHelpIntro:
      "Plain Dharma is an open, public-domain project, and a work in progress — translated by Claude Opus and edited by hand. The clearest way to make it better is with human hands:",
    liCopyEditorsLabel: "Copy editors",
    liCopyEditorsBody:
      " — to sharpen the English, catch what reads stiffly, keep it plain.",
    liTranslatorsLabel: "Translators",
    liTranslatorsBody: " — to improve the Mandarin, or open a new language.",
    liVoiceArtistsLabel: "Voice artists",
    liVoiceArtistsBody:
      " — to lend a real human reading in place of the synthetic one. We know the irony of asking this on a page narrated by a machine; if you'd offer your voice as a gift, we'd be honored to let it replace ours.",
    liArtistsLabel: "Artists",
    liArtistsBody:
      " — to offer handmade artwork in place of the machine-generated illustrations.",
    liSourceMaterialsLabel: "Source materials",
    liSourceMaterialsBody:
      " — recordings, scans, alternate renderings, anything that helps.",
    pReachPrefix: "Found something to offer? Write to ",
    pReachMid: ", open a pull request on ",
    pReachSuffix:
      ", or use the form below. Appropriate contributions will be gathered and published here, with credit — making the work more human, in the open.",
    pHelpClosing:
      "Nothing here is owned, and nothing you give will be. Your contribution is itself a dharma gift.",
    remixCrosslinkPrefix: "Just want to use the material? ",
    remixCrosslinkLink: "Download everything to remix and reuse →",
  },
  privacy: {
    metadataTitle: "Privacy",
    metadataDescription:
      "What Plain Dharma collects and why — analytics, optional accounts for syncing your highlights and notes, the newsletter, the contact form, and donations.",
    kicker: "Privacy",
    h1: "Privacy",
    lastUpdatedLabel: "Last updated",
    lastUpdated: "28 December 2026",
    pIntro:
      "Plain Dharma is a free reading site and app, dedicated to the public domain. We try to keep things simple and to ask for as little as possible — but the site does use a few ordinary services to run, and if you choose to, you can create an account to sync your highlights and notes. This page explains, plainly, what we collect, when, and why. We do not sell your data.",
    h2Analytics: "Analytics",
    pAnalyticsPrefix:
      "The website uses Google Analytics to understand, in aggregate, how the site is used — which pages people read, where visitors came from, an approximate location derived from your IP address, and basic device and browser information. To do this, Google Analytics sets cookies and uses identifiers in your browser. This data helps us see what's working and what to improve. It is handled under ",
    pAnalyticsLinkText: "Google's privacy policy",
    pAnalyticsSuffix:
      ". The site also uses PostHog, a product-analytics service, for the same purpose — it records page views and interactions and can recognize a returning browser. In addition, a small first-party tag from DeckCP (a presentation tool made by the person who runs this site) notes visits here so that if someone we are already in touch with through a shared presentation — someone who gave us their email to open one — later visits this site, we can see that. The same tag runs on our other sites (deckcp.com, zeph.vc, aimhuge.com). If you have never opened one of our presentations or given us your email, these records are effectively anonymous. None of this is used for advertising, and we never sell your data.",
    h2Accounts: "Accounts and sign-in",
    pAccountsPrefix:
      "You can read everything without an account. An account is entirely optional, and only exists to sync your highlights and notes (“Margin Notes”) across your devices. Sign-in is passwordless: you enter your email address and we send you a magic link to click. We store your email address to identify your account. Sign-in and the data below are provided by Supabase, our hosting and authentication provider, under ",
    pAccountsLinkText: "Supabase's privacy policy",
    pAccountsSuffix: ".",
    h2Notes: "Highlights and notes",
    pNotes:
      "When you are signed in, the highlights and notes you make while reading are saved to our database (Supabase) and linked to your account so they sync across your devices. What we store for each one: the passage you highlighted and a little surrounding text, the note you wrote (if any), the highlight color, and the times it was created and changed. Your notes are private to you. When you are not signed in, your highlights and notes stay only in your browser (in local storage) and are never sent to us.",
    h2Sharing: "Sharing",
    pSharing:
      "If you share a passage, you share a link to the public reading page along with the quoted passage — by copying the link, copying the passage, or using your device's share sheet. Sharing never publishes your private notes, and the other person needs no account to read what you shared.",
    h2Newsletter: "Newsletter",
    pNewsletter:
      "If you subscribe on the home page, we use the email address you submit to send you a welcome message and the occasional update — no more than a handful a year. The email is delivered through Resend, our email provider. We do not keep a contact list or mailing-list database: your signup simply sends those emails. Your address is used only to write to you, and is never sold or shared.",
    h2Contact: "Contact form",
    pContact:
      "If you use the form on the Contribute page, the name, email, and message you submit are emailed to the site owner through Resend so they can read it and reply. The message is not stored in any database.",
    h2Donations: "Donations",
    pDonationsPrefix:
      "Donations on the download page are handled by Stripe. Your payment details go directly to Stripe and are governed by ",
    pDonationsLinkText: "Stripe's privacy policy",
    pDonationsSuffix:
      ". Plain Dharma never sees your card number. Stripe creates a customer record for the donation so we can recognize repeat donors in our dashboard.",
    h2Storage: "Cookies and local storage",
    pStorage:
      "Besides any highlights and notes you haven't synced, the site uses your browser's local storage to remember your choices — your light/dark theme and reading preferences — so the page looks the way you left it. It also remembers there how many times you have read each talk and where you stopped, and never sends us that. Google Analytics also sets cookies, as described above. We don't use cookies for advertising.",
    h2Ask: "Ask",
    pAsk:
      "If you use Ask, on the website or in the app, your question (with the passage, if you selected one) goes through our server to an AI service that writes the answer: Puku, run by Poridhi io Limited in Bangladesh, or Anthropic, the company that makes Claude. If you ask a follow-up, the earlier questions and answers in that conversation go with it. We don't save the question, and we save the answer only if you leave the app before it's ready and have allowed notifications. We then keep it until you open it, and for a day at most. To tell you it's ready, we use your phone's notification address, which we get when you ask and delete once we've sent the notification or you have your answer, and within a day whatever happens. The notification goes through Expo and Apple, and says only that an answer is ready. We don't send the AI services your name, email or account. Each handles the question under its own privacy policy (puku.sh/privacy and anthropic.com/legal/privacy). Puku's allows it to use questions to run, analyse and improve its service, so please leave out names and private details. To keep Ask free we limit how many questions can be asked each day: we count them against scrambled forms of a random number, kept in your browser or app only for this, and of your internet address, and delete those counts within about a day. We also record how much text each answer used, but not who asked. On the website, our analytics can see that you opened the Ask page, but we keep your question and the answer out of them.",
    h2App: "The mobile app",
    pApp:
      "The app reads the same content from plaindharma.com — the text, illustrations, and audio are streamed from the site. If you choose to download readings for offline listening, those files are stored only on your own device and are never uploaded anywhere. The app sends us simple usage events: when it is opened, which screens you open, when you finish reading a talk or start listening to one, when you make a highlight or a note (not what it says), when you sign in, when you ask a question (not the question itself), and when the app hits an error. Each event carries a random number made for that copy of the app, not your name, email or account. We keep them in our Supabase project for 90 days. Which screens you open, visits to the donation page, and the steps of recording a reading also go to Google Analytics with the same random number. If you record yourself reading a talk, the recording also stays on your device unless you choose to send it to us. If you send it, we store the recording with the name, email address and (if you give it) phone number you enter, so we can listen, reply and credit you. These are kept in our Supabase project, and the notices about them go through Resend. Write to hello@plaindharma.com to have them deleted.",
    h2Sharing2: "Data we share",
    pShare:
      "We do not sell your data. To run the service we rely on a few trusted providers, which process data only on our behalf: Google Analytics (usage analytics), Supabase (accounts, the storage of your synced highlights and notes, and the app's usage events), Resend (sending the newsletter and contact-form emails), and Stripe (donation payments). Puku and Anthropic, which answer questions in Ask, work under their own policies instead. Each is named, with a policy link, in the relevant section above.",
    h2Children: "Children",
    pChildren:
      "Plain Dharma is suitable for all ages and does not knowingly collect any information from children.",
    h2Choices: "Your choices",
    pChoicesPrefix:
      "You can unsubscribe from the newsletter at any time using the link in any email, and you can sign out of your account whenever you like. To delete your account, your synced highlights and notes, an email you've sent us, or for any privacy question, reach us through the ",
    pChoicesLinkText: "Contribute page",
    pChoicesSuffix: ".",
    h2Changes: "Changes",
    pChanges:
      "We may update this policy from time to time. When we do, this page will reflect the current version and the date above will change.",
    pLicense:
      "Like everything on Plain Dharma, this page is released under CC0 / public domain.",
  },
  contact: {
    heading: "Get in touch",
    lead: "Tell us how you'd like to help, or just say hello. We read everything.",
    nameLabel: "Your name",
    namePlaceholder: "Name",
    emailLabel: "Email address",
    emailPlaceholder: "you@example.com",
    messageLabel: "Message",
    messagePlaceholder: "How would you like to help?",
    submit: "Send",
    submitting: "Sending…",
    successHeading: "Thank you.",
    successMessage: "Your message is on its way. We'll be in touch.",
    genericError: "Something went wrong.",
    networkError: "Network error.",
    validationError: "Please add your email and a short message.",
  },
  footer: {
    tagline: "The Buddha's foundational teachings in modern English.",
    licenseLinePrefix: "Released under ",
    licenseLinkText: "CC0 / public domain",
    licenseLineSuffix: ". Made for free distribution.",
    byLinePrefix: "Translated by Claude Opus · edited by ",
    byLineLinkText: "Alex Miller",
    affiliateLine:
      "As an Amazon Associate, Plain Dharma earns from qualifying purchases.",
    aboutLink: "About",
    glossaryLink: "Glossary",
    remixLink: "Remix",
    quotesLink: "Quotes",
    moreSuttasLink: "More suttas",
    printLink: "Print",
    contributeLink: "Contribute",
    privacyLink: "Privacy",
    githubLink: "GitHub",
  },
  newsletter: {
    heading: "Stay in touch",
    lead: "We're slowly publishing more — new translations, printed editions, audio. Get an email when something new goes up. No more than a handful a year.",
    emailLabel: "Email address",
    emailPlaceholder: "you@example.com",
    submit: "Subscribe",
    submitting: "Subscribing…",
    successNew: "Thanks — you'll hear from us when something new goes up.",
    successAlreadySubscribed:
      "You're already on the list. Thanks for checking back.",
    genericError: "Something went wrong.",
    networkError: "Network error.",
  },
  readingControls: {
    a11yTrigger: "Reading preferences",
    a11yPanel: "Reading preferences",
    sectionSize: "Size",
    sectionContrast: "Contrast",
    sectionFont: "Font",
    sectionTheme: "Theme",
    a11ySize: "Text size",
    a11yContrast: "Contrast level",
    a11yFont: "Font choice",
    sizeSmall: "Small",
    sizeMedium: "Medium",
    sizeLarge: "Large",
    sizeExtraLarge: "Extra large",
    contrastLow: "Low",
    contrastMed: "Med",
    contrastHigh: "High",
    fontSerif: "Serif",
    fontAccessible: "Accessible",
    // Suffixes used to compose aria-labels like "Small text size", "Low
    // contrast", "Serif font". Kept as separate keys so translations can
    // re-order if needed.
    a11ySizeSuffix: "text size",
    a11yContrastSuffix: "contrast",
    a11yFontSuffix: "font",
    a11ySelectedSuffix: "(selected)",
  },
  audio: {
    listen: "Listen",
    nowPlaying: "Now playing",
    pause: "Pause",
    play: "Play",
    prev: "Previous section",
    next: "Next section",
    back5: "Back 5 seconds",
    forward5: "Forward 5 seconds",
    closePlayer: "Close player and return to sections",
    openAudioPlayer: "Open audio player",
    closeAudioPlayer: "Close audio player",
    seek: "Seek",
    // Template — `{title}` is interpolated at render time.
    playSectionLabel: "Play section: {title}",
    // Template — `{n}` and `{time}` are interpolated at render time.
    sectionsTotalLine: "{n} sections · {time} total",
    pace: "Pace",
    slower: "Slower",
    faster: "Faster",
    loop: "Loop",
    loopOn: "Loop on — starts over at the end",
    loopOff: "Loop off — stops at the end",
    close: "Close",
    downloadForOffline: "Download for offline",
    downloading: "Downloading",
    savedOffline: "Saved — available offline",
    // Framing tracks are baked into manifests in English; these localize them
    // by section id at render time. `trackDrop` is the per-sutta distilled line.
    trackOpening: "Opening",
    trackPreface: "Preface",
    trackDrop: "The Heart of It",
  },
  // The phone app's talk page, player and home.
  app: {
    allTalks: "All talks",
    back: "Back",
    menu: "Menu",
    close: "Close",
    // Templates: `{n}`, `{done}` and `{total}` are interpolated at render time.
    minutes: "{n} min",
    listenMinutes: "Listen, {n} min",
    askTalk: "Ask about this talk",
    shareTalk: "Share this talk",
    myNotes: "My notes",
    talkOfSix: "Talk {n} of 6",
    loopOn: "Loop on",
    loopOff: "Loop off",
    slowerPace: "Slower pace",
    fasterPace: "Faster pace",
    nextTalk: "Next talk",
    goToEnd: "Go to the end",
    player: "Player",
    contents: "Contents",
    downloadingNarration: "Downloading the narration",
    countOf: "{done} of {total}",
    savedOffline: "Saved, plays without a connection",
    downloadFailed: "The download stopped. Check your connection and tap to try again.",
    allSixDone: "That's all six teachings",
    thanksForListening: "Thank you for listening.",
    shareApp: "Share Plain Dharma",
    listenAgain: "Listen again from the start",
    listenToAll: "Listen to all six",
    carryOn: "Carry on",
    moreSuttas: "More suttas",
    moreSuttasNote: "Beyond the six in the book. To read, not yet to hear.",
    theBook: "The book",
    theBookNote: "Paperback, ebook and audiobook",
    newsletterNote: "Updates by email",
    listenLead: "All six talks, one after another. {n} min in all.",
    readOnce: "Read once",
    readTwice: "Read twice",
    readTimes: "Read {n} times",
    topics: "Topics",
    todaysReading: "Today's reading",
    updateReady: "An update is ready",
    updateNote: "It's already on your phone. The app will close and open again.",
    updateNow: "Update now",
    updateLater: "Later",
    updateFailed: "That didn't work. Close the app and open it again to update.",
    dailyReminder: "Daily reminder",
    off: "Off",
    reminderQuestion: "When would you like your reading?",
    reminderNote: "One notification a day. It opens that day's reading.",
    remindAt: "Remind me at {time}",
    reminderTurnOff: "Turn off the reminder",
    reminderBlocked:
      "Notifications are turned off for Plain Dharma. To get your reading, allow them in Settings.",
    openSettings: "Open Settings",
    // The website only.
    listenDescription:
      "Hear the Buddha's six foundational talks in plain modern English, one after another. A free audiobook, read aloud on the page.",
    topicTitle: "The Buddha on {topic}",
    topicDescription: "The Buddha's talks about {topic}, in plain modern English. Free to read.",
    linkCopied: "Link copied",
    playbackFailed: "That didn't play. Check your connection and try again.",
  },
  narrate: {
    entry: "Narrate this talk",
    rowHint: "Tap a paragraph to hear it or redo it.",
    kicker: "Be the narrator",
    intro:
      "Read this talk aloud, straight through. You can go back a paragraph as you read, or redo any of them afterwards. Your recording stays on this phone until you send it.",
    tip: "Find a quiet room with soft furniture. Hold the phone about a hand's length from your mouth, a little to one side.",
    // Templates — `{done}`, `{total}`, `{n}` are interpolated at render time.
    progress: "{done} of {total} paragraphs read",
    start: "Start reading",
    resume: "Carry on reading",
    soundCheck: "Sound check",
    checkQuiet: "Stay silent for a moment…",
    checkSpeak: "Now read this line in your reading voice:",
    checkGood: "Sounds good.",
    checkNoisy: "The room is a little loud. Try closing a window, or turning off a fan or the air conditioning.",
    checkFaint: "Your voice is faint. Move closer to the phone, or speak up a little.",
    checkLoud: "Your voice is too loud for the mic. Move back a little.",
    checkAgain: "Check again",
    done: "Done",
    getReady: "Get ready. Start with the marked paragraph.",
    tapHint: "Tap anywhere when you reach the end of the lit paragraph.",
    next: "Next paragraph",
    back: "Go back",
    finish: "Finish",
    again: "Read it again",
    stop: "Stop",
    saving: "Saving…",
    interrupted: "Recording stopped because the app was interrupted. Everything you finished is saved.",
    playAll: "Play it through",
    stopPlaying: "Stop",
    notRead: "Not read yet",
    take: "Take {n}",
    retake: "Record this paragraph again",
    record: "Record this paragraph",
    playError: "That recording wouldn't play. Try recording the paragraph again.",
    micDenied: "Plain Dharma needs the microphone to record you. You can turn it on in Settings.",
    openSettings: "Open Settings",
    startError: "The microphone wouldn't start. Close other apps that use it, then try again.",
    storageError: "This phone couldn't save the recording. Check that it has free space.",
    send: "Send to Plain Dharma",
    sendTitle: "Send your reading",
    sendIntro:
      "Alex listens to every reading before anyone else can hear it. He'll write to you either way.",
    name: "Your name",
    email: "Email",
    phone: "Phone or WhatsApp (optional)",
    credit: "How to credit you (optional)",
    creditHint: "Leave blank to use your name.",
    agreeVoice: "This is my own voice, and I'm 18 or older.",
    agreeRelease:
      "I give this recording to the public domain (CC0). Plain Dharma may edit, publish and sell it, including as an audiobook.",
    releaseNote:
      "Please read this first. Public domain means anyone may reuse the recording, even to copy your voice with AI. We won't do that, but we can't stop others, and it can't be undone once it's published. You can withdraw any time before then by writing to hello@plaindharma.com.",
    sending: "Sending… {n}%",
    keepOpen: "Keep the app open until this finishes.",
    sent: "Sent. Thank you.",
    sentBody: "Check your email for a note from us. Your recording is still on this phone too.",
    sendOffline: "Couldn't send it. Your recording is safe on this phone. Check your connection and try again.",
    sendFull: "We're out of room for new recordings right now. Yours is safe on this phone. Please try again in a few days.",
    sendLimit: "You've sent several readings today. Please try again tomorrow.",
    sendInvalid: "Please check your name and email.",
    deleteAll: "Delete my recordings of this talk",
    deleteConfirm: "This deletes every take of this talk from this phone. It can't be undone.",
    cancel: "Cancel",
    delete: "Delete",
  },
  canonicalLinks: {
    paliSourcePrefix: "Pali source —",
    compareIntro: "Compare with canonical translations:",
    sideBySide: "Read side by side (Sujato · Pali · ours)",
  },
  glossary: {
    metadataDescription:
      "Key terms in plain English, with the Pali / Sanskrit where it matters.",
    subtitle:
      "Key terms in plain English, with the Pali / Sanskrit where it matters.",
  },
};

export type Strings = typeof en;

// Every non-English locale must be exhaustive — the `Strings` type alias
// causes TypeScript to flag missing or extra keys at compile time.
const zh: Strings = {
  nav: {
    read: "阅读",
    about: "关于",
    glossary: "词汇表",
    download: "下载",
    remix: "再创作",
    contribute: "参与",
    openMenu: "打开菜单",
    closeMenu: "关闭菜单",
    home: "首页",
    more: "更多",
  },
  more: {
    brand: "Plain Dharma",
    settings: "设置",
    appearance: "外观",
    themeLight: "浅色",
    themeDark: "深色",
    themeAuto: "自动",
    language: "语言",
    support: "支持这个项目",
    donate: "捐助",
    newsletter: "订阅通讯",
    feedback: "发送反馈",
    offlineSection: "离线",
    clearOffline: "清除离线音频",
    clearOfflineConfirm: "要从此设备移除已下载的音频吗？你可以随时重新下载。",
    clearOfflineCancel: "取消",
    clearOfflineConfirmCta: "清除",
    aboutSection: "关于",
    aboutApp: "关于 Plain Dharma",
    downloadBook: "下载这本书",
    signedIn: "已登录",
    signOut: "退出登录",
    deleteAccount: "删除账户",
    deleteAccountConfirm: "这将永久删除你的账户以及所有已同步的高亮和笔记，且无法撤销。",
    deleteAccountCta: "删除账户",
    deleteAccountError: "删除账户失败，请重试。",
    signInTitle: "登录以同步",
    signInSub: "在设备间同步高亮与笔记",
    syncedSub: "已在设备间同步",
  },
  home: {
    kicker: "Plain Dharma",
    heroLine1: "古老的智慧。",
    heroLine2: "平实的语言。",
    heroSubtitle: "佛陀最早的几篇开示，用平实的现代汉语呈现。",
    ctaReadAll: "六篇一起读",
    ctaDownload: "免费下载",
    heroBlurb:
      "六篇短短的开示——整个传承的根基。它们最初是口头传承，后来才由僧人写下，所以这里把它们译回口语，为第一次接触的读者而做，与其在脚注里钻来钻去，不如直接读懂。可以自由阅读、自由复制、自由打印、自由聆听。",
    sixTeachingsLabel: "这六篇开示",
    bookTitle: "下载这本书",
    bookFormats: "提供纸质书、电子书、有声书和应用四种形式。",
    bookBlurb:
      "有声书是一段平静的朗读——大约 38 分钟，一章接一章，并带有章节标记，方便在各篇之间切换。",
    bookCta: "免费下载",
    bookCtaPaperback: "在 Amazon 购买纸质书",
    bookCtaListen: "收听有声书",
    bookCtaSpotify: "在 Spotify 收听",
    getTheApp: "下载应用",
    appBetaCta: "试用 iPhone 测试版",
    appBetaNote: "在 TestFlight 上免费体验——App Store 版本即将推出。",
    appBandKicker: "在你的手机上",
    appBandTitle: "随时随地，阅读与聆听",
    appBandBody:
      "免费应用让每一篇开示和它的朗读随身离线携带——从上次停下的地方继续，即使在飞机上或飞行模式中也能听。你的高亮与笔记会在手机与网页之间同步。",
  },
  sutta: {
    previous: "上一篇",
    next: "下一篇",
    readAllOnOnePage: "六篇一起在同一页读 →",
  },
  read: {
    metadataTitle: "六部核心佛经 · 白话文",
    metadataDescription:
      "佛陀最根本的六部经，按顺序排好，用平实的现代白话文呈现。免费阅读，约一小时读完。",
    kicker: "六篇开示",
    h1: "佛陀最早的几篇开示",
    subtitle: "按顺序排好，用平实的现代汉语呈现。六篇大约一小时读完。",
    onThisPage: "本页内容",
    openOnOwnPage: "单独打开这一篇 →",
  },
  about: {
    metadataTitle: "关于这个版本",
    metadataDescription:
      "Plain Dharma 是什么、为谁而做、这些教法的原文来自哪里。",
    kicker: "关于",
    h1: "关于这个版本",
    p1: "这六篇开示在这里用平实的现代汉语呈现——不是一份学术翻译，而是一次直白的呈现，让你读到佛陀真正说过的话。这些经文最初是口头传承，后来才由僧人写下，所以这个版本冒昧地把它们译回口语。目标是让第一次接触的读者也能进入这些根基性的教法，同时不削弱原文的分量。",
    p2: "这不能替代正式的经文翻译。如果这里某一篇打动了你，下一步就去读同一段——Bhikkhu Bodhi 的译本、Thanissaro Bhikkhu 的译本，或者 SuttaCentral 的合作译本。这三个来源都很严谨，而且都可以自由取用。",
    p3PreservedStripped:
      "保留下来的是：结构、重复、关键的画面，以及原文本身就特别有力的那些时刻——比如第一次开示末尾那场宇宙震动，或者《慈经》里母亲守护独生子的画面。剥掉的是：古旧的英文措辞（「如是我闻」那一类）、那些用一个普通的现代词就能说清的术语，以及那些容易把当代读者读睡着的正式腔调。",
    h2WhySix: "为什么是六篇？",
    pWhySix1:
      "这六篇是根基。后来一切的教法、一切的注解、一切的佛教传统，都是在这些之上长出来的。读完这六篇，你就读到了最开头本来在那里的东西。",
    pWhySix2:
      "选六篇——而不是十篇或二十篇——是有意为之：足够看清整套教法的轮廓，又不至于把第一次接触的人压垮。整个网站大约 45 分钟读完。",
    h2License: "许可",
    pLicense1Prefix: "本站全部内容根据 ",
    pLicense1LinkText: "CC0",
    pLicense1Suffix:
      " 协议献给公有领域。可以复制、打印、翻译、传播、修改。不需要授权，也不要求署名。",
    pLicense2:
      "这也呼应了佛教里「法布施」的传统——把教法自由分享出去，不期待回报。",
    h2GoingDeeper: "想读得更深",
    pGoingDeeperIntro: "想找巴利原文和学术翻译，可以去：",
    liSuttaCentralLink: "SuttaCentral",
    liSuttaCentralSuffix:
      " —— 现代的合作翻译，跨传承的平行对照，全部可以自由查阅。",
    liAccessToInsightLink: "Access to Insight",
    liAccessToInsightSuffix:
      " —— Thanissaro Bhikkhu 的免费译本，附有大量注解和评注。",
    liBodhiBooks:
      "Bhikkhu Bodhi 的 In the Buddha's Words 和四部尼柯耶译本（Wisdom Publications）—— 当今最受推崇的现代英文译本，纸本可买到。",
    pGlossaryRefPrefix: "想查术语，请见 ",
    pGlossaryRefLinkText: "词汇表",
    pGlossaryRefSuffix: "。",
    h2HowMade: "这是怎么做出来的",
    pHowMade1:
      "英文由 Claude（Anthropic 的 AI）从巴利原文译出，再由 Alex Miller 一行一行地修订；中文同样由 Claude 从巴利原文译出，由 Yan Zhang 修订。音频是 ElevenLabs 的合成语音；画作与标志出自 Gemini，再经人手重新上色、局部重绘。",
    pHowMadeSoftware:
      "网站、手机应用，连同那些用来生成电子书、制作朗读音频的脚本，也都是 Claude 写的。",
    pHowMade2:
      "我们把这些老老实实告诉你，因为你有权知道自己读到的、听到的，究竟是什么。",
    pHowMade3:
      "这些工具会触动一些人赖以为生的手艺，我们没有轻看这件事。但这件事，我们靠自己根本做不到——翻译这些经文，得读得懂巴利文，而我们两人都读不懂。是这些工具，让一份原本超出我们能力的免费馈赠成为可能；我们以「法布施」的古老心意把它献出：自由给出，不求回报。",
    pHowMade4: "这里的一切只是一个起点，不是定论。",
    pCoverCredit: "封面设计：Alex Miller、Ellen Shapiro。",
    ctaStartReading: "开始阅读 →",
  },
  contribute: {
    metadataTitle: "参与",
    metadataDescription:
      "Plain Dharma 是开放的、属于公有领域的项目。文字编辑、译者、配音者可以怎样一起把它做得更好——以及怎样与我们联系。",
    kicker: "参与",
    h1: "一起把它做得更好",
    pHelpIntro:
      "Plain Dharma 是一个开放的、属于公有领域的项目，也仍在不断打磨——由 AI 翻译，再经人手编辑。把它做得更好，最直接的办法是靠人的双手：",
    liCopyEditorsLabel: "文字编辑",
    liCopyEditorsBody: "——把英文打磨得更利落，挑出读起来生硬的地方，保持平实。",
    liTranslatorsLabel: "译者",
    liTranslatorsBody: "——把中文改得更好，或者为一门新的语言打开门。",
    liVoiceArtistsLabel: "配音者",
    liVoiceArtistsBody:
      "——用真实的人声，来替下这把合成的声音。我们清楚，在一个用机器朗读的页面上提这个请求有多讽刺；如果你愿意把自己的声音作为礼物献出来，我们会很荣幸地让它取代我们现在这把。",
    liArtistsLabel: "画师",
    liArtistsBody: "——用手绘的作品，来替下机器生成的插画。",
    liSourceMaterialsLabel: "原始素材",
    liSourceMaterialsBody: "——录音、扫描件、不同的译法，任何有帮助的东西。",
    pReachPrefix: "有什么想要奉献的？写信到 ",
    pReachMid: "，或在 ",
    pReachSuffix:
      " 上提交一个 pull request，也可以用下面的表单。合适的贡献会被收集、署名，并公开发布在这里——让这部作品更有人味。",
    pHelpClosing:
      "这里没有什么是被占有的，你给出的也不会被占有。你的贡献，本身就是一份法布施。",
    remixCrosslinkPrefix: "只是想拿来用？",
    remixCrosslinkLink: "把全部素材下载下来，自由地再创作、再使用 →",
  },
  privacy: {
    metadataTitle: "隐私",
    metadataDescription:
      "Plain Dharma 收集什么、为什么收集——分析统计、用于跨设备同步标注与笔记的可选账户、邮件订阅、联系表单，以及捐赠。",
    kicker: "隐私",
    h1: "隐私",
    lastUpdatedLabel: "最后更新",
    lastUpdated: "2026 年 12 月 28 日",
    pIntro:
      "Plain Dharma 是一个免费的阅读网站和应用，已奉献给公有领域。我们尽量保持简单，尽量少向你索取——但网站运行确实用到几项常见的服务；如果你愿意，也可以创建一个账户，用来同步你的标注与笔记。本页面会清楚地说明我们收集什么、何时收集、以及为什么。我们不会出售你的数据。",
    h2Analytics: "分析统计",
    pAnalyticsPrefix:
      "网站使用 Google Analytics 来从整体上了解网站的使用情况——人们读了哪些页面、访客从哪里来、由你的 IP 地址推算出的大致位置，以及基本的设备和浏览器信息。为此，Google Analytics 会在你的浏览器中设置 Cookie 并使用标识符。这些数据帮助我们看清哪些有效、哪里需要改进。它依据 ",
    pAnalyticsLinkText: "Google 的隐私政策",
    pAnalyticsSuffix:
      " 处理。网站还出于同样的目的使用产品分析服务 PostHog——它会记录页面浏览和交互操作，并能识别再次来访的浏览器。此外，网站上还运行一小段来自 DeckCP（本站运营者开发的演示文稿工具）的第一方标签：如果某人曾通过我们分享的演示文稿与我们建立联系——例如为打开演示文稿留下过邮箱——之后再访问本站，我们能够看到这次访问。同样的标签也运行在我们的其他网站上（deckcp.com、zeph.vc、aimhuge.com）。如果你从未打开过我们的演示文稿、也未留下过邮箱，这些记录实际上是匿名的。以上数据一律不用于广告，我们也绝不出售你的数据。",
    h2Accounts: "账户与登录",
    pAccountsPrefix:
      "不创建账户也能阅读全部内容。账户完全是可选的，它的唯一作用是在你的各台设备之间同步你的标注与笔记（「页边笔记」）。登录无需密码：你输入邮箱地址，我们给你发一个魔法链接，点击即可登录。我们会保存你的邮箱地址，用以识别你的账户。登录及下文所述的数据，由我们的托管与认证服务商 Supabase 提供，依据 ",
    pAccountsLinkText: "Supabase 的隐私政策",
    pAccountsSuffix: " 处理。",
    h2Notes: "标注与笔记",
    pNotes:
      "当你登录后，你在阅读时所做的标注与笔记会保存到我们的数据库（Supabase），并与你的账户关联，从而在你的各台设备间同步。我们为每一条保存的内容包括：你标注的段落及少量上下文文字、你写下的笔记（如果有）、标注的颜色，以及它的创建与修改时间。你的笔记只属于你。当你未登录时，你的标注与笔记只留在你的浏览器里（本地存储），绝不会发送给我们。",
    h2Sharing: "分享",
    pSharing:
      "如果你分享一段文字，你分享的是指向公开阅读页面的链接，以及被引用的段落——通过复制链接、复制段落，或使用设备的分享菜单完成。分享绝不会公开你的私人笔记；对方也无需任何账户即可阅读你分享的内容。",
    h2Newsletter: "邮件订阅",
    pNewsletter:
      "如果你在首页订阅，我们会用你填写的邮箱地址给你发一封欢迎信，以及偶尔的更新通知——一年最多几封。邮件通过我们的邮件服务商 Resend 发送。我们不保留联系人名单，也不保存邮件列表数据库：你的订阅只是触发了这几封邮件。你的地址只用于写信给你，绝不出售或分享。",
    h2Contact: "联系表单",
    pContact:
      "如果你使用「参与」页面上的表单，你填写的名字、邮箱和留言会通过 Resend 发送到网站所有者的邮箱，以便阅读和回复。留言不会存入任何数据库。",
    h2Donations: "捐赠",
    pDonationsPrefix: "下载页面上的捐赠由 Stripe 处理。你的付款信息直接交给 Stripe，受 ",
    pDonationsLinkText: "Stripe 的隐私政策",
    pDonationsSuffix:
      " 约束。Plain Dharma 绝不会看到你的卡号。Stripe 会为这笔捐赠创建一条客户记录，方便我们在后台辨认回头的捐赠者。",
    h2Storage: "Cookie 与本地存储",
    pStorage:
      "除了你尚未同步的标注与笔记之外，网站还会用你浏览器的本地存储来记住你的选择——明暗主题与阅读偏好——这样页面会保持你离开时的样子。它还会在那里记住每篇开示你读过几遍、上次停在哪里，这些不会发送给我们。如上所述，Google Analytics 也会设置 Cookie。我们不会将 Cookie 用于广告。",
    h2Ask: "提问",
    pAsk:
      "如果你在网站或应用里使用提问功能，你的问题（以及你选中的段落）会经由我们的服务器发送给撰写回答的 AI 服务：由孟加拉国 Poridhi io Limited 运营的 Puku，或开发 Claude 的公司 Anthropic。如果你接着追问，这次对话里之前的问题和回答也会一起发送。我们不保存问题。只有当你允许了通知，并在回答写好之前离开应用时，我们才会保存回答，直到你打开它为止，最多一天。为了通知你，我们会使用你手机的通知地址：在你提问时获取，在通知发出后或你收到回答后删除，无论如何都不会超过一天。通知经由 Expo 和 Apple 发送，只说明回答已经写好。我们不会把你的姓名、邮箱或账户发给这些 AI 服务。它们各自按照自己的隐私政策（puku.sh/privacy 和 anthropic.com/legal/privacy）处理问题。Puku 的政策允许它用这些问题来运营、分析和改进服务，所以请不要写入姓名和私人信息。为了让提问保持免费，我们限制每天的提问次数：计数时使用经过加密处理的随机编号（只为此保存在你的浏览器或应用里）和网络地址，并在大约一天内删除。我们还会记录每次回答用了多少文字，但不记录是谁提问的。在网站上，我们的分析统计能看到你打开了提问页面，但我们不让它们记录你的问题和回答。",
    h2App: "手机应用",
    pApp:
      "应用读取的是 plaindharma.com 上同样的内容——文字、插图和音频都从网站流式获取。如果你选择下载经文以便离线收听，这些文件只保存在你自己的设备上，绝不会上传到任何地方。应用会向我们发送简单的使用事件：打开应用、你打开了哪些页面、读完一篇经文或开始收听、添加标注或笔记（不包括内容）、登录、提问（不包括问题本身），以及应用出错。每个事件都带有为这一份应用生成的随机编号，不含你的姓名、邮箱或账户。这些记录在我们的 Supabase 项目里保存 90 天。你打开的页面、访问捐赠页面以及录制朗读的步骤，也会连同这个随机编号发送给 Google Analytics。如果你录下自己朗读的声音，录音同样只留在你的设备上，除非你选择发送给我们。发送之后，我们会保存这份录音，以及你填写的姓名、电子邮箱和（如果你填了）电话号码，以便收听、回复和署名。这些内容存放在我们的 Supabase 项目里，相关通知邮件通过 Resend 发送。想要删除，请写信到 hello@plaindharma.com。",
    h2Sharing2: "我们分享的数据",
    pShare:
      "我们不会出售你的数据。为了运营本服务，我们依靠几家可信赖的服务商，它们仅代表我们处理数据：Google Analytics（使用情况分析）、Supabase（账户、你已同步的标注与笔记的存储，以及应用的使用事件）、Resend（发送邮件订阅与联系表单邮件），以及 Stripe（捐赠付款）。为提问功能撰写回答的 Puku 和 Anthropic 则按照它们自己的政策运作。上文相关章节中均已列出它们的名称及政策链接。",
    h2Children: "儿童",
    pChildren: "Plain Dharma 适合所有年龄段，且不会有意收集任何来自儿童的信息。",
    h2Choices: "你的选择",
    pChoicesPrefix:
      "你随时可以通过任意一封邮件中的链接取消订阅，也可以随时退出登录。若要删除你的账户、你已同步的标注与笔记、你发给我们的某封邮件，或有任何隐私方面的问题，请通过 ",
    pChoicesLinkText: "「参与」页面",
    pChoicesSuffix: " 联系我们。",
    h2Changes: "变更",
    pChanges:
      "我们可能会不时更新本政策。更新时，本页面会反映当前版本，上方的日期也会随之变化。",
    pLicense:
      "与 Plain Dharma 上的一切一样，本页面同样以 CC0 / 公有领域 协议发布。",
  },
  contact: {
    heading: "联系我们",
    lead: "告诉我们你想怎样帮忙，或者只是来打个招呼。每一封我们都会读。",
    nameLabel: "你的名字",
    namePlaceholder: "名字",
    emailLabel: "邮箱地址",
    emailPlaceholder: "you@example.com",
    messageLabel: "留言",
    messagePlaceholder: "你想怎样帮忙？",
    submit: "发送",
    submitting: "发送中……",
    successHeading: "谢谢你。",
    successMessage: "你的留言已经在路上了。我们会与你联系。",
    genericError: "出了点问题。",
    networkError: "网络出错了。",
    validationError: "请填写你的邮箱和一句简短的留言。",
  },
  footer: {
    tagline: "佛陀最早的几篇开示，用平实的现代汉语呈现。",
    licenseLinePrefix: "根据 ",
    licenseLinkText: "CC0 / 公有领域",
    licenseLineSuffix: " 协议发布。为自由流通而做。",
    byLinePrefix: "作者 ",
    byLineLinkText: "Alex Miller",
    affiliateLine:
      "作为 Amazon Associate（亚马逊联盟成员），Plain Dharma 可从符合条件的购买中获得收益。",
    aboutLink: "关于",
    glossaryLink: "词汇表",
    remixLink: "再创作",
    quotesLink: "语录",
    moreSuttasLink: "更多经文（英文）",
    printLink: "打印",
    contributeLink: "参与",
    privacyLink: "隐私",
    githubLink: "GitHub",
  },
  newsletter: {
    heading: "保持联系",
    lead: "我们在慢慢出新东西——新的翻译、纸本、音频。有新的内容上线时给你发一封信。一年最多几封。",
    emailLabel: "邮箱地址",
    emailPlaceholder: "you@example.com",
    submit: "订阅",
    submitting: "订阅中……",
    successNew: "谢谢——有新内容上线时我们会写信给你。",
    successAlreadySubscribed: "你已经在名单上了。谢谢你回来看看。",
    genericError: "出了点问题。",
    networkError: "网络出错了。",
  },
  readingControls: {
    a11yTrigger: "阅读偏好",
    a11yPanel: "阅读偏好",
    sectionSize: "字号",
    sectionContrast: "对比度",
    sectionFont: "字体",
    sectionTheme: "主题",
    a11ySize: "文字大小",
    a11yContrast: "对比度",
    a11yFont: "字体选择",
    sizeSmall: "小",
    sizeMedium: "中",
    sizeLarge: "大",
    sizeExtraLarge: "特大",
    contrastLow: "低",
    contrastMed: "中",
    contrastHigh: "高",
    fontSerif: "衬线",
    fontAccessible: "易读",
    // Suffixes used to compose aria-labels like "Small text size", "Low
    // contrast", "Serif font". Kept as separate keys so translations can
    // re-order if needed.
    a11ySizeSuffix: "文字大小",
    a11yContrastSuffix: "对比度",
    a11yFontSuffix: "字体",
    a11ySelectedSuffix: "（已选中）",
  },
  audio: {
    listen: "聆听",
    nowPlaying: "正在播放",
    pause: "暂停",
    play: "播放",
    prev: "上一段",
    next: "下一段",
    back5: "后退 5 秒",
    forward5: "前进 5 秒",
    closePlayer: "关闭播放器，返回章节列表",
    openAudioPlayer: "打开播放器",
    closeAudioPlayer: "关闭播放器",
    seek: "拖动定位",
    playSectionLabel: "播放章节：{title}",
    sectionsTotalLine: "共 {n} 段 · 总长 {time}",
    pace: "语速",
    slower: "较慢",
    faster: "较快",
    loop: "循环",
    loopOn: "循环播放 — 结束后从头再来",
    loopOff: "不循环 — 播完即止",
    close: "关闭",
    downloadForOffline: "下载以离线收听",
    downloading: "下载中",
    savedOffline: "已保存 — 可离线收听",
    trackOpening: "开篇",
    trackPreface: "前言",
    trackDrop: "心要",
  },
  app: {
    allTalks: "全部开示",
    back: "返回",
    menu: "菜单",
    close: "关闭",
    minutes: "{n} 分钟",
    listenMinutes: "聆听，{n} 分钟",
    askTalk: "问问这篇开示",
    shareTalk: "分享这篇开示",
    myNotes: "我的笔记",
    talkOfSix: "第 {n} 篇，共 6 篇",
    loopOn: "循环：开",
    loopOff: "循环：关",
    slowerPace: "较慢语速",
    fasterPace: "较快语速",
    nextTalk: "下一篇",
    goToEnd: "跳到结尾",
    player: "播放器",
    contents: "目录",
    downloadingNarration: "正在下载朗读",
    countOf: "{done} / {total}",
    savedOffline: "已保存，没有网络也能播放",
    downloadFailed: "下载中断了。请检查网络，点一下重试。",
    allSixDone: "六篇开示都听完了",
    thanksForListening: "感谢你的聆听。",
    shareApp: "分享 Plain Dharma",
    listenAgain: "从头再听一遍",
    listenToAll: "六篇一起听",
    carryOn: "继续",
    moreSuttas: "更多经文（英文）",
    moreSuttasNote: "书中六篇之外的经文。目前只能阅读，还没有朗读。",
    theBook: "这本书",
    theBookNote: "纸质书、电子书和有声书",
    newsletterNote: "通过电子邮件接收更新",
    listenLead: "六篇开示，一篇接一篇，共 {n} 分钟。",
    readOnce: "读过一遍",
    readTwice: "读过两遍",
    readTimes: "读过 {n} 遍",
    topics: "主题",
    todaysReading: "今日阅读",
    updateReady: "有新版本了",
    updateNote: "新版本已经下载好，应用会重新打开。",
    updateNow: "立即更新",
    updateLater: "稍后",
    updateFailed: "更新没有成功。请关闭应用再重新打开。",
    dailyReminder: "每日提醒",
    off: "关",
    reminderQuestion: "你想在几点阅读？",
    reminderNote: "每天一条通知，点开就是当天的阅读。",
    remindAt: "每天 {time} 提醒我",
    reminderTurnOff: "关闭提醒",
    reminderBlocked: "Plain Dharma 的通知已关闭。想收到每日阅读，请在“设置”中允许通知。",
    openSettings: "打开设置",
    listenDescription: "用平实的现代汉语，一篇接一篇地聆听佛陀的六篇根本开示。免费有声书，在网页上就能听。",
    topicTitle: "佛陀谈{topic}",
    topicDescription: "佛陀关于“{topic}”的开示，用平实的现代汉语呈现。免费阅读。",
    linkCopied: "链接已复制",
    playbackFailed: "没能播放。请检查网络后再试。",
  },
  narrate: {
    entry: "由你来朗读",
    rowHint: "点一段，可以听，也可以重读。",
    kicker: "你来当朗读者",
    intro: "把这篇开示从头到尾读出来。读的时候可以退回上一段重读，读完以后任何一段也都可以重录。在你发送之前，录音只留在这部手机上。",
    tip: "找一间安静的房间，最好有沙发、窗帘之类柔软的东西。手机离嘴约一掌远，稍微偏一点。",
    progress: "已读 {done} / {total} 段",
    start: "开始朗读",
    resume: "继续朗读",
    soundCheck: "试音",
    checkQuiet: "先安静片刻……",
    checkSpeak: "现在用你朗读的声音读这一句：",
    checkGood: "听起来不错。",
    checkNoisy: "房间有点吵。试试关上窗户，或者关掉风扇、空调。",
    checkFaint: "声音有点小。离手机近一些，或者读得响一点。",
    checkLoud: "声音太大了。离手机远一点。",
    checkAgain: "再试一次",
    done: "好了",
    getReady: "准备，从标出的这一段开始。",
    tapHint: "读完亮着的这一段，点一下屏幕任意位置。",
    next: "下一段",
    back: "上一段",
    finish: "读完了",
    again: "这段重读",
    stop: "停止",
    saving: "正在保存……",
    interrupted: "应用被打断，录音已停止。你读完的部分都保存好了。",
    playAll: "从头播放",
    stopPlaying: "停止",
    notRead: "还没读",
    take: "第 {n} 遍",
    retake: "重录这一段",
    record: "录这一段",
    playError: "这段录音播放不了。请重录这一段。",
    micDenied: "录音需要使用麦克风。你可以在“设置”里打开。",
    openSettings: "打开设置",
    startError: "麦克风没能启动。请关掉其他正在使用麦克风的应用，再试一次。",
    storageError: "录音没能保存。请检查手机是否还有空间。",
    send: "发送给 Plain Dharma",
    sendTitle: "发送你的朗读",
    sendIntro: "每一份朗读，Alex 都会先听过，之后别人才能听到。无论结果如何，他都会给你回信。",
    name: "姓名",
    email: "电子邮箱",
    phone: "电话或 WhatsApp（选填）",
    credit: "署名（选填）",
    creditHint: "不填就用你的姓名。",
    agreeVoice: "这是我本人的声音，我已年满 18 岁。",
    agreeRelease: "我把这份录音献给公有领域（CC0）。Plain Dharma 可以编辑、发布和出售它，包括制成有声书。",
    releaseNote:
      "请先读这一段。公有领域的意思是任何人都可以使用这份录音，甚至用 AI 模仿你的声音。我们不会这么做，但拦不住别人；一旦发布，就无法收回。发布之前，你随时可以写信到 hello@plaindharma.com 撤回。",
    sending: "正在发送…… {n}%",
    keepOpen: "发送完成之前，请不要关闭应用。",
    sent: "已发送。谢谢你。",
    sentBody: "请查收我们发给你的邮件。录音也还保存在这部手机上。",
    sendOffline: "没能发送。录音还好好地保存在这部手机上。请检查网络后再试。",
    sendFull: "我们暂时没有空间接收新的录音。你的录音还保存在这部手机上，请过几天再试。",
    sendLimit: "你今天已经发送了好几份朗读。请明天再试。",
    sendInvalid: "请检查姓名和电子邮箱。",
    deleteAll: "删除我对这篇的录音",
    deleteConfirm: "这会从这部手机上删除这篇开示的所有录音，无法恢复。",
    cancel: "取消",
    delete: "删除",
  },
  canonicalLinks: {
    paliSourcePrefix: "巴利原典 ——",
    compareIntro: "可对照参考汉译经典：",
    // EN-only feature (no zh-aligned canonical); key present for type parity.
    sideBySide: "对照阅读（Sujato · 巴利 · 本译）",
  },
  glossary: {
    metadataDescription:
      "几个关键术语，用平实的现代汉语解释，必要时附上对应的巴利文 / 梵文。",
    subtitle:
      "几个关键术语，用平实的现代汉语解释，必要时附上对应的巴利文 / 梵文。",
  },
};

const STRINGS: Record<Locale, Strings> = { en, zh };

/**
 * Get the full strings bundle for a locale. Preferred form — call once at
 * the top of a component and destructure:
 *
 *   const s = getStrings(locale);
 *   <h1>{s.home.heroLine1}</h1>
 */
export function getStrings(locale: Locale): Strings {
  return STRINGS[locale];
}

/**
 * Single-key lookup. Useful for one-off reads where pulling the full bundle
 * is overkill. Fully typed — `section` and `key` autocomplete.
 */
export function t<S extends keyof Strings, K extends keyof Strings[S]>(
  locale: Locale,
  section: S,
  key: K,
): Strings[S][K] {
  return STRINGS[locale][section][key];
}
