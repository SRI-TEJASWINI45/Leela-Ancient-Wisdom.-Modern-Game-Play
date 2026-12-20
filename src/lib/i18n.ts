export type Language = 'en' | 'te' | 'hi';

export interface TranslationKey {
  // Navigation
  games: string;
  ranks: string;
  leagues: string;
  subjects: string;
  profile: string;
  mitra: string;
  signOut: string;
  // Landing
  heroTitle: string;
  heroSubtitle: string;
  heroTagline: string;
  heroDescription: string;
  startJourney: string;
  // Avatar styles
  avatarStyleTitle: string;
  fusionAnime: string;
  fusionAnimeDesc: string;
  chibiCultural: string;
  chibiCulturalDesc: string;
  classicMythological: string;
  classicMythologicalDesc: string;
  // Genre tabs
  triviaHub: string;
  puzzleQuests: string;
  epicCombat: string;
  // Combat arena
  epicCombatArena: string;
  arjunasArchery: string;
  arjunasArcheryDesc: string;
  bheemasKusti: string;
  bheemasKustiDesc: string;
  playNow: string;
  // Archery game
  score: string;
  streak: string;
  arrows: string;
  tapToShoot: string;
  targetsHit: string;
  // Kusti game
  maceStrike: string;
  powerSlam: string;
  dharmicShield: string;
  opponentHealth: string;
  yourHealth: string;
  victory: string;
  defeat: string;
  playAgain: string;
  backToArena: string;
  // Mitra onboarding
  mitraGreeting: string;
  enterName: string;
  enterAge: string;
  selectLanguage: string;
  selectGenres: string;
  selectTopics: string;
  next: string;
  back: string;
  finish: string;
  // Level up
  levelUpEn: string;
  levelUpTe: string;
  // Profile
  playerLevel: string;
  totalPoints: string;
  dayStreak: string;
  status: string;
  readingAge: string;
  preferences: string;
  gamingStyle: string;
  interests: string;
  preferredTopics: string;
  updateWithMitra: string;
  themeSettings: string;
  avatarInventory: string;
  learningPreference: string;
  storyFirst: string;
  storyWhilePlaying: string;
  // Footer
  teamCredit: string;
  // Misc
  recommendedForYou: string;
  allGames: string;
  yourProgress: string;
  best: string;
  plays: string;
  continueBtn: string;
  leaderboard: string;
  competeWin: string;
  welcomeBack: string;
  // Global Leagues
  globalLeagues: string;
  bronzeLeague: string;
  silverLeague: string;
  dharmicGoldLeague: string;
  bronzeLeagueDesc: string;
  silverLeagueDesc: string;
  dharmicGoldLeagueDesc: string;
  selectTopic: string;
  bhagavadGita: string;
  mahabharatEpics: string;
  bibleHistory: string;
  quranNarratives: string;
  top10Players: string;
  rank: string;
  player: string;
  activeLevel: string;
  divineXP: string;
  you: string;
  leagueProgress: string;
  climbToNext: string;
  yourDivision: string;
  division: string;
  topic: string;
  // Discover
  discover: string;
  cinematicCharacters: string;
  exploreTemples: string;
  quoteOfTheDay: string;
  factsAndMyths: string;
  hiddenStories: string;
  characterTraits: string;
  templeFact: string;
  fact: string;
  myth: string;
  storyMoral: string;
  exploreLocation: string;
  // Auth screen
  signIn: string;
  createAccount: string;
  signingIn: string;
  creatingAccount: string;
  displayNameLabel: string;
  emailLabel: string;
  passwordLabel: string;
  beginJourney: string;
  enterLeela: string;
  joiningAs: string;
  roleLearner: string;
  roleTeacher: string;
  roleContentAdmin: string;
  invalidEmail: string;
  invalidPassword: string;
  invalidRole: string;
  tooManyAttempts: string;
  offlineDemoMode: string;
  offlineDemoEnter: string;
  connectionFailed: string;
  // R4 security panel
  r4SecurityTitle: string;
  r4SecurityDesc: string;
  actingAs: string;
  simulate429: string;
  // Manual audit entry
  manualAuditTitle: string;
  actionLabel: string;
  targetLabel: string;
  notesLabel: string;
  recordEntry: string;
  entryRecorded: string;
  audit403: string;
  audit429: string;
  auditInvalid: string;
  // R2 Lab banners
  r2Banner400: string;
  r2Banner429: string;
}

export const translations: Record<Language, TranslationKey> = {
  en: {
    games: 'Games',
    ranks: 'Ranks',
    leagues: 'Leagues',
    subjects: 'Subjects',
    profile: 'Profile',
    mitra: 'Mitra',
    signOut: 'Sign Out',
    heroTitle: 'Leela',
    heroSubtitle: 'Ancient Heritage. Modern Gameplay.',
    heroTagline: 'AI-Powered Gamified Cultural Learning',
    heroDescription: 'An immersive 3D-styled cultural gaming ecosystem that transforms Indian heritage into personalized interactive experiences. Meet Mitra — your AI guide who speaks to you, learns how you play, and crafts your perfect learning adventure.',
    startJourney: 'Start Your Journey',
    avatarStyleTitle: 'Choose Your Avatar Style',
    fusionAnime: 'Fusion Anime Style',
    fusionAnimeDesc: 'Dynamic anime-inspired cultural characters',
    chibiCultural: 'Chibi Cultural Style',
    chibiCulturalDesc: 'Cute miniature cultural avatars',
    classicMythological: 'Classic Mythological Style',
    classicMythologicalDesc: 'Traditional divine warrior aesthetics',
    triviaHub: 'Trivia Hub',
    puzzleQuests: 'Puzzle Quests',
    epicCombat: 'Epic Combat Games',
    epicCombatArena: 'Epic Combat Arena',
    arjunasArchery: "Arjuna's Archery Quest",
    arjunasArcheryDesc: 'Aim and shoot arrows at floating cultural targets',
    bheemasKusti: "Bheema's Kusti Rumble",
    bheemasKustiDesc: 'Tactical wrestling combat with action cards',
    playNow: 'Play Now',
    score: 'Score',
    streak: 'Streak',
    arrows: 'Arrows',
    tapToShoot: 'Tap to aim and shoot',
    targetsHit: 'Targets Hit',
    maceStrike: 'Mace Strike',
    powerSlam: 'Power Slam',
    dharmicShield: 'Dharmic Shield',
    opponentHealth: 'Opponent',
    yourHealth: 'You',
    victory: 'Victory!',
    defeat: 'Defeated',
    playAgain: 'Play Again',
    backToArena: 'Back to Arena',
    mitraGreeting: "Namaste! I'm Mitra, your AI guide. Let's set up your profile step by step.",
    enterName: 'What should I call you?',
    enterAge: "What's your age?",
    selectLanguage: 'Which language do you prefer?',
    selectGenres: 'What kind of games do you enjoy?',
    selectTopics: 'Which topics interest you most?',
    next: 'Next',
    back: 'Back',
    finish: 'Finish Setup',
    levelUpEn: 'Hey! You have been leveled up! Congratulations!',
    levelUpTe: 'హేయ్! మీరు లెవెల్ అప్ అయ్యారు! అభినందనలు!',
    playerLevel: 'Player Level',
    totalPoints: 'Total Points',
    dayStreak: 'Day Streak',
    status: 'Status',
    readingAge: 'Reading Age',
    preferences: 'Your Preferences',
    gamingStyle: 'Gaming Style',
    interests: 'Interests',
    preferredTopics: 'Preferred Topics',
    updateWithMitra: 'Update with Mitra',
    themeSettings: 'Theme Settings',
    avatarInventory: 'Avatar Inventory',
    learningPreference: 'Learning Preference',
    storyFirst: 'Learn Story First, Then Play',
    storyWhilePlaying: 'Learn Story While Playing',
    teamCredit: 'Ch Sri Tejaswini – Founder & CEO · B. Lahari Priya – HOR · K. Sai Siddhu – CPO · D. Satya Santosh – CCO',
    recommendedForYou: 'Recommended for You',
    allGames: 'All Games',
    yourProgress: 'Your Progress',
    best: 'Best',
    plays: 'plays',
    continueBtn: 'Continue',
    leaderboard: 'Leaderboard',
    competeWin: 'Compete & Win',
    welcomeBack: 'Welcome back',
    globalLeagues: 'Global Leagues',
    bronzeLeague: 'Bronze League',
    silverLeague: 'Silver League',
    dharmicGoldLeague: 'Dharmic Gold League',
    bronzeLeagueDesc: 'Begin your journey — earn XP to climb',
    silverLeagueDesc: 'Rising warriors compete for glory',
    dharmicGoldLeagueDesc: 'Elite champions of divine knowledge',
    selectTopic: 'Select Topic',
    bhagavadGita: 'Bhagavad Gita',
    mahabharatEpics: 'Mahabharat Epics',
    bibleHistory: 'Bible History',
    quranNarratives: 'Quran Narratives',
    top10Players: 'Top 10 Players',
    rank: 'Rank',
    player: 'Player',
    activeLevel: 'Active Level',
    divineXP: 'Divine XP',
    you: 'You',
    leagueProgress: 'League Progress',
    climbToNext: 'Climb to Next Division',
    yourDivision: 'Your Division',
    division: 'Division',
    topic: 'Topic',
    discover: 'Discover',
    cinematicCharacters: 'Cinematic Characters',
    exploreTemples: 'Explore Sacred Places',
    quoteOfTheDay: 'Quote of the Day',
    factsAndMyths: 'Facts & Myths',
    hiddenStories: 'Hidden Stories',
    characterTraits: 'Traits',
    templeFact: 'Did You Know?',
    fact: 'Fact',
    myth: 'Myth',
    storyMoral: 'Moral',
    exploreLocation: 'Explore Location',
    // Auth screen
    signIn: 'Sign In',
    createAccount: 'Create Account',
    signingIn: 'Signing in...',
    creatingAccount: 'Creating account...',
    displayNameLabel: 'Display Name',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    beginJourney: 'Begin Your Journey',
    enterLeela: 'Enter Leela',
    joiningAs: 'I am joining as',
    roleLearner: 'Learner',
    roleTeacher: 'Teacher',
    roleContentAdmin: 'Content Admin',
    invalidEmail: 'Please enter a valid email address.',
    invalidPassword: 'Password must be at least 6 characters long.',
    invalidRole: 'Please choose a valid role.',
    tooManyAttempts: 'Too many attempts. Please wait a minute and try again.',
    offlineDemoMode: 'Offline Demo Mode',
    offlineDemoEnter: 'Continue in Offline Demo Mode',
    connectionFailed: 'Could not reach the sign-in service. Check your connection — or continue in Offline Demo Mode below.',
    // R4 security panel
    r4SecurityTitle: 'R4 Security',
    r4SecurityDesc: 'Role-gated approvals, sliding-window rate limits, and secret redaction — try them live.',
    actingAs: 'Acting as',
    simulate429: 'Simulate 429 Rate Limit',
    // Manual audit entry
    manualAuditTitle: 'Manual Audit Log Entry',
    actionLabel: 'Action',
    targetLabel: 'Target',
    notesLabel: 'Notes (optional)',
    recordEntry: 'Record Entry',
    entryRecorded: 'Audit entry recorded (append-only).',
    audit403: '403 Forbidden — only Content Admin can record manual audit entries.',
    audit429: '429 Too Many Requests — wait a minute before adding another entry.',
    auditInvalid: 'Invalid input — check the required fields and length limits.',
    r2Banner400: 'Source text must be non-empty and under 20,000 characters.',
    r2Banner429: 'Too many audits in a row. Wait a minute and try again.',
  },
  te: {
    games: 'ఆటలు',
    ranks: 'ర్యాంకులు',
    leagues: 'లీగ్‌లు',
    subjects: 'విషయాలు',
    profile: 'ప్రొఫైల్',
    mitra: 'మిత్ర',
    signOut: 'సైన్ అవుట్',
    heroTitle: 'లీల',
    heroSubtitle: 'ప్రాచీన వారసత్వం. ఆధునిక ఆట.',
    heroTagline: 'ఏఐ-ఆధారిత సాంస్కృతిక గేమింగ్',
    heroDescription: 'భారతీయ వారసత్వాన్ని వ్యక్తిగత ఇంటరాక్టివ్ అనుభవాలుగా మార్చే ఒక మిగిలిన 3D-శైలి సాంస్కృతిక గేమింగ్ వ్యవస్థ. మిత్రను కలవండి — మీతో మాట్లాడే మీ ఏఐ గైడ్.',
    startJourney: 'మీ ప్రయాణం ప్రారంభించండి',
    avatarStyleTitle: 'మీ అవతార్ శైలిని ఎంచుకోండి',
    fusionAnime: 'ఫ్యూజన్ యానిమే శైలి',
    fusionAnimeDesc: 'యానిమే-ప్రేరిత సాంస్కృతిక పాత్రలు',
    chibiCultural: 'చిబి సాంస్కృతిక శైలి',
    chibiCulturalDesc: 'చిన్న సాంస్కృతిక అవతార్‌లు',
    classicMythological: 'క్లాసిక్ పౌరాణిక శైలి',
    classicMythologicalDesc: 'సాంప్రదాయ దైవిక యోధుల రూపాలు',
    triviaHub: 'ట్రివియా హబ్',
    puzzleQuests: 'పజిల్ క్వెస్ట్‌లు',
    epicCombat: 'ఎపిక్ కంబాట్ ఆటలు',
    epicCombatArena: 'ఎపిక్ కంబాట్ అరేనా',
    arjunasArchery: 'అర్జున ధనుస్సు క్వెస్ట్',
    arjunasArcheryDesc: 'తేలియాడే లక్ష్యాలపై బాణాలు వేయండి',
    bheemasKusti: 'భీమ కుస్తీ రంబుల్',
    bheemasKustiDesc: 'యాక్షన్ కార్డులతో రెజలింగ్ పోరాటం',
    playNow: 'ఇప్పుడు ఆడండి',
    score: 'స్కోర్',
    streak: 'స్ట్రీక్',
    arrows: 'బాణాలు',
    tapToShoot: 'గురి చేసి కాల్చడానికి నొక్కండి',
    targetsHit: 'లక్ష్యాలు తగిలించారు',
    maceStrike: 'గదా దాడి',
    powerSlam: 'పవర్ స్లామ్',
    dharmicShield: 'ధర్మ డాలు',
    opponentHealth: 'ప్రత్యర్థి',
    yourHealth: 'మీరు',
    victory: 'విజయం!',
    defeat: 'ఓటమి',
    playAgain: 'మళ్లీ ఆడండి',
    backToArena: 'అరేనాకు తిరిగి',
    mitraGreeting: 'నమస్తే! నేను మిత్ర, మీ ఏఐ గైడ్. మీ ప్రొఫైల్ సెటప్ చేయుదాం.',
    enterName: 'నేను మిమ్మల్ని ఏమి పిలవాలి?',
    enterAge: 'మీ వయస్సు ఎంత?',
    selectLanguage: 'ఏ భాష మీకు ఇష్టం?',
    selectGenres: 'ఏ రకం ఆటలు మీకు ఇష్టం?',
    selectTopics: 'ఏ అంశాలు మీకు ఆసక్తికరం?',
    next: 'తదుపరి',
    back: 'వెనుకకు',
    finish: 'సెటప్ పూర్తి',
    levelUpEn: 'Hey! You have been leveled up! Congratulations!',
    levelUpTe: 'హేయ్! మీరు లెవెల్ అప్ అయ్యారు! అభినందనలు!',
    playerLevel: 'ప్లేయర్ లెవెల్',
    totalPoints: 'మొత్తం పాయింట్లు',
    dayStreak: 'రోజు స్ట్రీక్',
    status: 'స్థితి',
    readingAge: 'చదివే వయస్సు',
    preferences: 'మీ ప్రాధాన్యతలు',
    gamingStyle: 'గేమింగ్ శైలి',
    interests: 'ఆసక్తులు',
    preferredTopics: 'ఇష్టమైన అంశాలు',
    updateWithMitra: 'మిత్రతో అప్‌డేట్ చేయండి',
    themeSettings: 'థీమ్ సెట్టింగ్‌లు',
    avatarInventory: 'అవతార్ ఇన్వెంటరీ',
    learningPreference: 'లెర్నింగ్ ప్రాధాన్యత',
    storyFirst: 'ముందు కథ నేర్చుకోండి, తర్వాత ఆడండి',
    storyWhilePlaying: 'ఆడుతూ కథ నేర్చుకోండి',
    teamCredit: 'Ch Sri Tejaswini – వ్యవస్థాపకుడు & CEO · B. Lahari Priya – HOR · K. Sai Siddhu – CPO · D. Satya Santosh – CCO',
    recommendedForYou: 'మీకు సిఫారసు చేయబడింది',
    allGames: 'అన్ని ఆటలు',
    yourProgress: 'మీ పురోగతి',
    best: 'ఉత్తమ',
    plays: 'ఆడినవి',
    continueBtn: 'కొనసాగించు',
    leaderboard: 'లీడర్‌బోర్డ్',
    competeWin: 'పోటీ చేసి గెలవండి',
    welcomeBack: 'తిరిగి స్వాగతం',
    globalLeagues: 'గ్లోబల్ లీగ్‌లు',
    bronzeLeague: 'బ్రాంజ్ లీగ్',
    silverLeague: 'సిల్వర్ లీగ్',
    dharmicGoldLeague: 'ధర్మ గోల్డ్ లీగ్',
    bronzeLeagueDesc: 'మీ ప్రయాణం ప్రారంభించండి — XP సంపాదించండి',
    silverLeagueDesc: 'ఎదుగుతున్న యోధులు గౌరవం కోసం పోటీ',
    dharmicGoldLeagueDesc: 'దివ్య జ్ఞానం యొక్క ఉన్నత ఛాంపియన్‌లు',
    selectTopic: 'అంశం ఎంచుకోండి',
    bhagavadGita: 'భగవద్గీత',
    mahabharatEpics: 'మహాభారత ఇతిహాసాలు',
    bibleHistory: 'బైబిల్ చరిత్ర',
    quranNarratives: 'ఖురాన్ కథలు',
    top10Players: 'టాప్ 10 ఆటగాళ్లు',
    rank: 'ర్యాంక్',
    player: 'ఆటగాడు',
    activeLevel: 'చురుకు స్థాయి',
    divineXP: 'దివ్య XP',
    you: 'మీరు',
    leagueProgress: 'లీగ్ పురోగతి',
    climbToNext: 'తదుపరి విభాగానికి ఎదగండి',
    yourDivision: 'మీ విభాగం',
    division: 'విభాగం',
    topic: 'అంశం',
    discover: 'కనుగొనండి',
    cinematicCharacters: 'సినిమాటిక్ పాత్రలు',
    exploreTemples: 'పవిత్ర స్థలాలను అన్వేషించండి',
    quoteOfTheDay: 'నేటి సూక్తి',
    factsAndMyths: 'వాస్తవాలు & పుకలు',
    hiddenStories: 'దాగిన కథలు',
    characterTraits: 'లక్షణాలు',
    templeFact: 'మీకు తెలుసా?',
    fact: 'వాస్తవం',
    myth: 'పుక',
    storyMoral: 'నీతి',
    exploreLocation: 'స్థలాన్ని అన్వేషించండి',
    // Auth screen
    signIn: 'సైన్ ఇన్',
    createAccount: 'ఖాతా సృష్టించండి',
    signingIn: 'సైన్ ఇన్ అవుతోంది...',
    creatingAccount: 'ఖాతా సృష్టిస్తోంది...',
    displayNameLabel: 'ప్రదర్శన పేరు',
    emailLabel: 'ఇమెయిల్',
    passwordLabel: 'పాస్‌వర్డ్',
    beginJourney: 'మీ ప్రయాణాన్ని ప్రారంభించండి',
    enterLeela: 'లీలలోకి ప్రవేశించండి',
    joiningAs: 'నేను ఈ విధంగా చేరుతున్నాను',
    roleLearner: 'శిక్షణార్థి',
    roleTeacher: 'ఉపాధ్యాయుడు',
    roleContentAdmin: 'కంటెంట్ అడ్మిన్',
    invalidEmail: 'దయచేసి సరైన ఇమెయిల్ చిరునామాను నమోదు చేయండి.',
    invalidPassword: 'పాస్‌వర్డ్ తప్పనిసరిగా కనీసం 6 అక్షరాలు ఉండాలి.',
    invalidRole: 'దయచేసి సరైన పాత్రను ఎంచుకోండి.',
    tooManyAttempts: 'ఎక్కువ ప్రయత్నాలు. దయచేసి ఒక నిమిషం వేచి మళ్లీ ప్రయత్నించండి.',
    offlineDemoMode: 'ఆఫ్‌లైన్ డెమో మోడ్',
    offlineDemoEnter: 'ఆఫ్‌లైన్ డెమో మోడ్‌లో కొనసాగండి',
    connectionFailed: 'సైన్-ఇన్ సేవను చేరుకోవడం సాధ్యం కాలేదు. మీ కనెక్షన్‌ను తనిఖీ చేయండి — లేదా క్రింద ఆఫ్‌లైన్ డెమో మోడ్‌లో కొనసాగండి.',
    // R4 security panel
    r4SecurityTitle: 'R4 సెక్యూరిటీ',
    r4SecurityDesc: 'పాత్ర-ఆధారిత ఆమోదాలు, రేటు పరిమితులు మరియు రహస్య మరియు సమాచార సురక్షణ — ప్రత్యక్షంగా ప్రయత్నించండి.',
    actingAs: 'గా పనిచేస్తోంది',
    simulate429: '429 రేట్ లిమిట్ అనుకరణ',
    // Manual audit entry
    manualAuditTitle: 'మాన్యువల్ ఆడిట్ లాగ్ ఎంట్రీ',
    actionLabel: 'చర్య',
    targetLabel: 'లక్ష్యం',
    notesLabel: 'గమనికలు (ఐచ్ఛికం)',
    recordEntry: 'ఎంట్రీ నమోదు చేయండి',
    entryRecorded: 'ఆడిట్ ఎంట్రీ నమోదైంది (జోడించడం మాత్రమే).',
    audit403: '403 నిషేధం — కంటెంట్ అడ్మిన్ మాత్రమే మాన్యువల్ ఆడిట్ ఎంట్రీలు నమోదు చేయగలరు.',
    audit429: '429 ఎక్కువ అభ్యర్థనలు — మరో ఎంట్రీ ముందు ఒక నిమిషం వేచి ఉండండి.',
    auditInvalid: 'తప్పు ఇన్‌పుట్ — అవసరమైన ఫీల్డ్‌లు మరియు పొడవు పరిమితులను తనిఖీ చేయండి.',
    r2Banner400: 'మూల వచనం ఖాళీగా ఉండకూడదు మరియు 20,000 అక్షరాల కంటే తక్కువగా ఉండాలి.',
    r2Banner429: 'వరుసగా ఎక్కువ ఆడిట్‌లు. ఒక నిమిషం వేచి మళ్లీ ప్రయత్నించండి.',
  },
  hi: {
    games: 'खेल',
    ranks: 'रैंक',
    leagues: 'लीग',
    subjects: 'विषय',
    profile: 'प्रोफ़ाइल',
    mitra: 'मित्र',
    signOut: 'साइन आउट',
    heroTitle: 'लीला',
    heroSubtitle: 'प्राचीन विरासत। आधुनिक गेमप्ले।',
    heroTagline: 'एआई-संचालित सांस्कृतिक गेमिंग',
    startJourney: 'अपनी यात्रा शुरू करें',
    avatarStyleTitle: 'अपनी अवतार शैली चुनें',
    fusionAnime: 'फ्यूजन एनीमे शैली',
    chibiCultural: 'छोटी सांस्कृतिक शैली',
    classicMythological: 'पारंपरिक पौराणिक शैली',
    triviaHub: 'ट्रिविया हब',
    puzzleQuests: 'पहेली क्वेस्ट',
    epicCombat: 'महाकाव्य युद्ध खेल',
    epicCombatArena: 'महाकाव्य युद्ध अखाड़ा',
    playNow: 'अभी खेलें',
    score: 'स्कोर',
    streak: 'स्ट्रीक',
    arrows: 'तीर',
    victory: 'जीत!',
    defeat: 'हार',
    playAgain: 'फिर खेलें',
    backToArena: 'अखाड़े पर वापस',
    mitraGreeting: 'नमस्ते! मैं मित्र, आपका एआई गाइड। आइए आपकी प्रोफ़ाइल सेट करें।',
    enterName: 'मैं आपको क्या बुलाऊँ?',
    enterAge: 'आपकी आयु क्या है?',
    selectLanguage: 'आप कौन सी भाषा पसंद करते हैं?',
    selectGenres: 'आप कैसे खेल पसंद करते हैं?',
    selectTopics: 'आपको कौन से विषय सबसे रोचक लगते हैं?',
    next: 'आगे',
    back: 'वापस',
    finish: 'सेटअप पूरा करें',
    levelUpEn: 'अरे! आप एक स्तर ऊपर हो गए! बधाई!',
    playerLevel: 'प्लेयर स्तर',
    totalPoints: 'कुल अंक',
    dayStreak: 'दिन की स्ट्रीक',
    status: 'स्थिति',
    readingAge: 'पढ़ने की आयु',
    preferences: 'आपकी प्राथमिकताएँ',
    gamingStyle: 'गेमिंग शैली',
    interests: 'रुचियाँ',
    preferredTopics: 'पसंदीदा विषय',
    updateWithMitra: 'मित्र के साथ अपडेट करें',
    themeSettings: 'थीम सेटिंग्स',
    avatarInventory: 'अवतार संग्रह',
    learningPreference: 'सीखने की प्राथमिकता',
    storyFirst: 'पहले कथा सीखें, फिर खेलें',
    storyWhilePlaying: 'खेलते हुए कथा सीखें',
    teamCredit: 'Ch Sri Tejaswini – संस्थापक & CEO · B. Lahari Priya – HOR · K. Sai Siddhu – CPO · D. Satya Santosh – CCO',
    recommendedForYou: 'आपके लिए सुझाव',
    allGames: 'सभी खेल',
    yourProgress: 'आपकी प्रगति',
    best: 'सर्वश्रेष्ठ',
    plays: 'बार खेला',
    continueBtn: 'जारी रखें',
    leaderboard: 'लीडरबोर्ड',
    competeWin: 'प्रतिस्पर्धा करें और जीतें',
    welcomeBack: 'वापसी पर स्वागत',
    globalLeagues: 'वैश्विक लीग',
    bronzeLeague: 'कांस्य लीग',
    silverLeague: 'रजत लीग',
    dharmicGoldLeague: 'धर्म स्वर्ण लीग',
    bronzeLeagueDesc: 'अपनी यात्रा शुरू करें — XP कमाएँ',
    silverLeagueDesc: 'उभरते योद्धा गौरव के लिए प्रतिस्पर्धा करते हैं',
    dharmicGoldLeagueDesc: 'दिव्य ज्ञान के सर्वोच्च चैंपियन',
    selectTopic: 'विषय चुनें',
    bhagavadGita: 'भगवद गीता',
    mahabharatEpics: 'महाभारत कथाएँ',
    bibleHistory: 'बाइबल इतिहास',
    quranNarratives: 'क़ुरआन कथाएँ',
    top10Players: 'शीर्ष 10 खिलाड़ी',
    rank: 'रैंक',
    player: 'खिलाड़ी',
    activeLevel: 'सक्रिय स्तर',
    divineXP: 'दिव्य XP',
    you: 'आप',
    leagueProgress: 'लीग प्रगति',
    climbToNext: 'अगले विभाग तक चढ़ें',
    yourDivision: 'आपका विभाग',
    division: 'विभाग',
    topic: 'विषय',
    discover: 'खोजें',
    cinematicCharacters: 'सिनेमाई पात्र',
    exploreTemples: 'पवित्र स्थलों की खोज करें',
    quoteOfTheDay: 'आज का सुवचन',
    factsAndMyths: 'तथ्य और भ्रांतियाँ',
    hiddenStories: 'छिपी कहानियाँ',
    characterTraits: 'विशेषताएँ',
    templeFact: 'क्या आप जानते हैं?',
    fact: 'तथ्य',
    myth: 'भ्रांति',
    storyMoral: 'सीख',
    exploreLocation: 'स्थान की खोज करें',
    // Auth screen
    signIn: 'साइन इन',
    createAccount: 'खाता बनाएँ',
    signingIn: 'साइन इन हो रहा है...',
    creatingAccount: 'खाता बन रहा है...',
    displayNameLabel: 'प्रदर्शन नाम',
    emailLabel: 'ईमेल',
    passwordLabel: 'पासवर्ड',
    beginJourney: 'अपनी यात्रा शुरू करें',
    enterLeela: 'लीला में प्रवेश करें',
    joiningAs: 'मैं इस रूप में जुड़ रहा हूँ',
    roleLearner: 'शिक्षार्थी',
    roleTeacher: 'शिक्षक',
    roleContentAdmin: 'कंटेंट एडमिन',
    invalidEmail: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
    invalidPassword: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
    invalidRole: 'कृपया एक मान्य भूमिका चुनें।',
    tooManyAttempts: 'बहुत अधिक प्रयास। कृपया एक मिनट प्रतीक्षा करें और पुनः प्रयास करें।',
    offlineDemoMode: 'ऑफ़लाइन डेमो मोड',
    offlineDemoEnter: 'ऑफ़लाइन डेमो मोड में जारी रखें',
    connectionFailed: 'साइन-इन सेवा तक नहीं पहुँच पा रहे। अपना कनेक्शन जाँचें — या नीचे ऑफ़लाइन डेमो मोड में जारी रखें।',
    // R4 security panel
    r4SecurityTitle: 'R4 सुरक्षा',
    r4SecurityDesc: 'भूमिका-आधारित अनुमोदन, दर सीमाएँ और गोपनीयता — लाइव आज़माएँ।',
    actingAs: 'के रूप में कार्य कर रहे हैं',
    simulate429: '429 दर सीमा अनुकरण',
    // Manual audit entry
    manualAuditTitle: 'मैन्युअल ऑडिट लॉग प्रविष्टि',
    actionLabel: 'क्रिया',
    targetLabel: 'लक्ष्य',
    notesLabel: 'टिप्पणियाँ (वैकल्पिक)',
    recordEntry: 'प्रविष्टि दर्ज करें',
    entryRecorded: 'ऑडिट प्रविष्टि दर्ज हुई (केवल जोड़ना)।',
    audit403: '403 निषिद्ध — केवल कंटेंट एडमिन ही मैन्युअल ऑडिट प्रविष्टियाँ दर्ज कर सकते हैं।',
    audit429: '429 बहुत अधिक अनुरोध — अगली प्रविष्टि से पहले एक मिनट प्रतीक्षा करें।',
    auditInvalid: 'अमान्य इनपुट — आवश्यक फ़ील्ड और लंबाई सीमाएँ जाँचें।',
    r2Banner400: 'स्रोत पाठ खाली नहीं होना चाहिए और 20,000 अक्षरों से कम होना चाहिए।',
    r2Banner429: 'लगातार बहुत अधिक ऑडिट। एक मिनट प्रतीक्षा करें और पुनः प्रयास करें।',
    // Keys not yet translated — English fallback via getTranslation
    heroDescription: '',
    fusionAnimeDesc: '',
    chibiCulturalDesc: '',
    classicMythologicalDesc: '',
    arjunasArchery: '',
    arjunasArcheryDesc: '',
    bheemasKusti: '',
    bheemasKustiDesc: '',
    maceStrike: '',
    powerSlam: '',
    dharmicShield: '',
    opponentHealth: '',
    yourHealth: '',
    tapToShoot: '',
    targetsHit: '',
    levelUpTe: '',
  },
};

export function getTranslation(lang: Language, key: keyof TranslationKey): string {
  const value = translations[lang]?.[key];
  if (value !== undefined && value !== '') return value;
  return translations.en[key] || key;
}
