/**
 * Demo seed: recreates the content shown in the 36 Amerigam reference screens
 * (people, posts, boards, competitions, mailbox threads, ranking) so every
 * screen has real database-backed data. Re-running wipes and re-seeds.
 *
 * Demo login:  ramaks@amerigam.app / SEED_DEMO_PASSWORD (default Amerigam@123)
 * Admin login: SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (default admin@amerigam.app / Admin@12345)
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { ACHIEVEMENTS } from '../src/services/achievement.service';

const prisma = new PrismaClient();
const IMG = '/assets/images';
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Amerigam@123';
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@amerigam.app';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000);
const daysFromNow = (d: number, hour = 9) => {
  const t = new Date(Date.now() + d * 86400_000);
  t.setHours(hour, 0, 0, 0);
  return t;
};
const todayAt = (h: number, m: number) => {
  const t = new Date();
  t.setHours(h, m, 0, 0);
  return t > new Date() ? new Date(t.getTime() - 86400_000) : t;
};

const MAX_ABOUT = `Max Emilian Verstappen is a Belgian-Dutch F1 driver for Red Bull Racing and a 4x World Champion (2021–2024). Born Sept 30, 1997, in Hasselt, Belgium, he races under the Dutch flag and is signed with Red Bull through 2030.

Quick Facts
• Born: Sept 30, 1997 (Age 29)
• Nationality: Belgian-Dutch
• Team: Red Bull Racing (#3)
• Family: Jos Verstappen & Sophie Kumpen (parents); Kelly Piquet (partner), Lily (daughter)

Career Highlights
• 4x World Champion (2021–2024) & 2x Runner-up (2025–2026)
• Youngest F1 debutant (17) & race winner (18)
• Stats (2026): 256 starts, 76 wins, 141 podiums, 51 poles, 3,785.5 pts
• Records: Most wins in a season (19) & consecutive wins (10)
• Off-Track: Verstappen Racing, sim racing & 24h Nürburgring`;

type SeedUser = {
  username: string;
  displayName: string;
  avatar?: string;
  verified?: boolean;
  /** event / brand account (red verified badge) rather than a person (blue) */
  org?: boolean;
  respect: number;
  points?: number;
  bio?: string;
  about?: string;
  hero?: string;
};

const PEOPLE: SeedUser[] = [
  { username: 'michaeljackson', displayName: 'Michael Jackson', avatar: 'michaeljackson.jpg', verified: true, respect: 15200, points: 900, bio: 'King of Pop. Moonwalk forever.' },
  { username: 'cristiano', displayName: 'Cristiano Ronaldo', avatar: 'cristiano.jpg', verified: true, respect: 15000, points: 880, bio: 'Discipline. Hard work. Siuuu.' },
  {
    username: 'maxverstappen',
    displayName: 'Max Verstappen',
    avatar: 'maxverstappen.jpg',
    verified: true,
    respect: 9800,
    points: 760,
    bio: 'F1 World Champion @redbullracing | Keep Pushing the limit',
    about: MAX_ABOUT,
    hero: `${IMG}/profile/hero-maxverstappen.jpg`,
  },
  { username: 'armansahil', displayName: 'Arman Sahil', respect: 4200, points: 300 },
  { username: 'aarav.mehta', displayName: 'Aarav Mehta', avatar: 'aarav.mehta.jpg', respect: 3900, points: 280, bio: 'Brand partnerships & creative direction.' },
  { username: 'devpatel', displayName: 'Dev Patel', avatar: 'devpatel.jpg', respect: 3500, points: 260, bio: 'Events, flows and launch timelines.' },
  { username: 'sahilchauhan', displayName: 'Sahil Chauhan', respect: 3100, points: 240 },
  { username: 'kavimakvana', displayName: 'Kavi Makvana', respect: 2800, points: 220 },
  { username: 'rohan.dance', displayName: 'Rohan Dance', avatar: 'rohan.dance.jpg', respect: 2500, points: 200, bio: 'Choreography nerd. Footwork, balance, timing.' },
  { username: 'taylorswift', displayName: 'Taylor Swift', avatar: 'taylorswift.jpg', verified: true, respect: 2300, points: 190 },
  { username: 'kabir.mk14', displayName: 'Kabir MK', avatar: 'kabir.mk14.jpg', respect: 2100, points: 170 },
  { username: 'f1events', displayName: 'F1® Events', avatar: 'f1events.jpg', verified: true, org: true, respect: 1900, points: 0, bio: 'Official race-weekend experiences.' },
  { username: 'fifaevents', displayName: 'FIFA® Events', avatar: 'fifaevents.jpg', verified: true, org: true, respect: 1800, points: 0, bio: 'Official football events & exhibition matches.' },
  { username: 'rohanyadav', displayName: 'Rohan Yadav', respect: 1700, points: 150 },
  { username: 'rohanchauhan', displayName: 'Rohan Chauhan', avatar: 'rohan.dance.jpg', respect: 1600, points: 140 },
  // Community members filling the ranking between #16 and #28
  ...['Neha Kapoor', 'Ishaan Verma', 'Priya Desai', 'Yash Thakkar', 'Meera Joshi', 'Kunal Shah', 'Riya Patel', 'Aditya Rao', 'Tanvi Mehta', 'Harsh Vora', 'Zoya Khan', 'Vivaan Gill', 'Anaya Sethi'].map(
    (name, i) => ({ username: name.toLowerCase().replace(' ', '.'), displayName: name, respect: 1500 - i * 80, points: 120 - i * 5 }),
  ),
];

async function wipe() {
  // Order matters for SQLite foreign keys.
  await prisma.$transaction([
    prisma.storyView.deleteMany(),
    prisma.story.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.searchHistory.deleteMany(),
    prisma.message.deleteMany(),
    prisma.conversationParticipant.deleteMany(),
    prisma.conversation.deleteMany(),
    prisma.prediction.deleteMany(),
    prisma.predictionMarket.deleteMany(),
    prisma.ticket.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.participation.deleteMany(),
    prisma.savedCompetition.deleteMany(),
    prisma.competition.deleteMany(),
    prisma.commentRespect.deleteMany(),
    prisma.postRespect.deleteMany(),
    prisma.repost.deleteMany(),
    prisma.savedPost.deleteMany(),
    prisma.comment.deleteMany(),
    prisma.post.deleteMany(),
    prisma.communityMember.deleteMany(),
    prisma.community.deleteMany(),
    prisma.savedHeadline.deleteMany(),
    prisma.headline.deleteMany(),
    prisma.userAchievement.deleteMany(),
    prisma.achievement.deleteMany(),
    prisma.memory.deleteMany(),
    prisma.follow.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

async function main() {
  await wipe();
  const demoHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  // ── Users ───────────────────────────────────────────────────────────
  const admin = await prisma.user.create({
    data: {
      email: ADMIN_EMAIL,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      username: 'amerigam',
      displayName: 'Amerigam',
      role: 'ADMIN',
      verified: true,
      isOrganization: true,
      avatarUrl: '/assets/logos/amerigam-logo.svg',
      bio: 'Official Amerigam headlines & announcements.',
      termsAcceptedAt: new Date(),
    },
  });
  await prisma.user.create({
    data: {
      email: 'events@amerigam.app',
      username: 'amerigam.events',
      displayName: 'Amerigam Events',
      verified: true,
      isOrganization: true,
      isSystem: true,
      avatarUrl: '/assets/logos/amerigam-logo.svg',
    },
  });

  const u: Record<string, { id: string }> = {};
  for (const p of PEOPLE) {
    u[p.username] = await prisma.user.create({
      data: {
        email: `${p.username.replace(/\./g, '')}@amerigam.app`,
        passwordHash: demoHash,
        username: p.username,
        displayName: p.displayName,
        avatarUrl: p.avatar ? `${IMG}/avatars/${p.avatar}` : null,
        heroUrl: p.hero ?? null,
        verified: !!p.verified,
        isOrganization: !!p.org,
        respectCount: p.respect,
        points: p.points ?? 0,
        bio: p.bio ?? '',
        about: p.about ?? '',
        termsAcceptedAt: new Date(),
      },
    });
  }
  // The signed-in user in the mockups (rank #29, "Hey Ramaks").
  const ramaks = await prisma.user.create({
    data: {
      email: 'ramaks@amerigam.app',
      passwordHash: demoHash,
      username: 'ramaks',
      displayName: 'Ramaks Parmar',
      heroUrl: `${IMG}/profile/hero-illustrated.jpg`,
      bio: 'Racing, dance and everything in between.',
      about: 'Ramaks is an Amerigam member from Ahmedabad who follows Formula 1, football and dance. Collects race tickets, predicts match winners and runs the Pit Wall board.',
      credits: 1250,
      points: 40,
      respectCount: 400,
      termsAcceptedAt: new Date(),
    },
  });
  u.ramaks = ramaks;

  // ── Achievements ────────────────────────────────────────────────────
  for (const a of ACHIEVEMENTS) await prisma.achievement.create({ data: { ...a } });
  const ach = Object.fromEntries((await prisma.achievement.findMany()).map((a) => [a.key, a.id]));
  const grant = (userId: string, keys: string[]) =>
    prisma.userAchievement.createMany({ data: keys.map((k) => ({ userId, achievementId: ach[k] })) });
  await grant(u.maxverstappen.id, ACHIEVEMENTS.map((a) => a.key));
  await grant(u.michaeljackson.id, ['golden-helmet', 'pole-position', 'first-words', 'voice']);
  await grant(ramaks.id, ['first-words', 'front-row', 'suited-up', 'voice']);

  // ── Headlines (admin only, max 6 live) ──────────────────────────────
  await prisma.headline.createMany({
    data: [
      { title: 'One shot. One goal.', subtitle: 'Night matches, last-minute penalties and the roar that follows.', imageUrl: `${IMG}/headlines/headline-goal.jpg`, mediaUrl: '/assets/videos/headline-goal.mp4', position: 2, authorId: admin.id },
      { title: 'With great power comes great responsibility', subtitle: 'Captains, leaders and the weight of the armband.', imageUrl: `${IMG}/headlines/headline-responsibility.jpg`, mediaUrl: '/assets/videos/headline-responsibility.mp4', position: 0, authorId: admin.id },
      { title: 'If you started it, finish it.', subtitle: 'The final laps that decided the championship.', imageUrl: `${IMG}/headlines/headline-finish-it.jpg`, mediaUrl: '/assets/videos/headline-finish-it.mp4', position: 1, authorId: admin.id },
      { title: 'Ride beyond limits', subtitle: 'Desert trails, dust and full throttle.', imageUrl: `${IMG}/headlines/headline-ride.jpg`, mediaUrl: '/assets/videos/headline-ride.mp4', position: 3, authorId: admin.id },
      { title: 'Feel the drop', subtitle: 'Festival nights where the whole crowd moves as one.', imageUrl: `${IMG}/headlines/headline-drop.jpg`, mediaUrl: '/assets/videos/headline-drop.mp4', position: 4, authorId: admin.id },
      { title: 'Game on', subtitle: 'Esports finals season: every click counts.', imageUrl: `${IMG}/headlines/headline-game-on.jpg`, mediaUrl: '/assets/videos/headline-game-on.mp4', position: 5, authorId: admin.id },
      { title: 'Born to race', subtitle: 'Red lines, tight corners and nothing but the road ahead.', imageUrl: `${IMG}/headlines/headline-race.jpg`, mediaUrl: '/assets/videos/headline-race.mp4', position: 6, authorId: admin.id },
      { title: 'Own the court', subtitle: 'Late-night runs where every bucket counts.', imageUrl: `${IMG}/headlines/headline-court.jpg`, mediaUrl: '/assets/videos/headline-court.mp4', position: 7, authorId: admin.id },
      { title: 'Celebrate every win', subtitle: 'Big nights, bright skies and the moments we share.', imageUrl: `${IMG}/headlines/headline-celebrate.jpg`, mediaUrl: '/assets/videos/headline-celebrate.mp4', position: 8, authorId: admin.id },
      { title: 'No limits', subtitle: 'Ramps, rails and the tricks that took a thousand falls.', imageUrl: `${IMG}/headlines/headline-skate.jpg`, mediaUrl: '/assets/videos/headline-skate.mp4', position: 9, authorId: admin.id },
    ],
  });

  // ── Posts ───────────────────────────────────────────────────────────
  const post = (authorId: string, content: string, image: string | null, h: number, layout = 'FULL') =>
    prisma.post.create({ data: { authorId, content, imageUrl: image ? `${IMG}/posts/${image}` : null, layout, createdAt: hoursAgo(h) } });

  const maxPost = await post(u.maxverstappen.id, 'Lovely! A lot of back and forth on track, definitely a new experience...\n\nBut we kept pushing. Proud of what we’ve done again.', 'post-no-legacy.jpg', 9);
  const mjPost = await post(
    u.michaeljackson.id,
    'December is Japan time: Michael Jackson Performed this month at Tokyo Some.\n\nAll three of this World Tour - left to right: Bad. Dangerous, and History\n\nHis name is Michael',
    'post-moonwalk-spotlight.jpg',
    24 * 365,
    'SIDE',
  );
  await post(u.cristiano.id, 'Discipline beats motivation. Every single day.', 'post-striker-portrait.jpg', 30);
  await post(u.michaeljackson.id, 'The jacket. The stage. The moment.', 'post-red-jacket.jpg', 70);
  await post(u.maxverstappen.id, 'Off-season energy. Fly high.', 'post-red-dunk.jpg', 120);
  await post(u.maxverstappen.id, 'Just do it — street court sessions with the team.', 'post-street-court.jpg', 200);
  await post(u.maxverstappen.id, 'Coastal drive before the next race week.', 'post-sunset-supercar.jpg', 260);
  await post(u['kabir.mk14'].id, 'Sunset with the crew 🐈‍⬛', 'post-anime-cat.jpg', 50);
  await post(u.taylorswift.id, 'Open roads and new chapters.', 'post-anime-car.jpg', 80);
  await post(u['rohan.dance'].id, 'Long roads, longer rehearsals.', 'post-desert-road.jpg', 90);
  await post(u['aarav.mehta'].id, 'Race weekend in the city. Flags everywhere.', 'post-forest-flags.jpg', 140);

  // Max's profile gallery mirrors "Profile With Photos": include the moonwalk spotlight too.
  await post(u.maxverstappen.id, 'Legends inspire legends.', 'post-race-dashboard.jpg', 300);

  // Respect, reposts and saves on the two feed posts from "Home Page with Post"
  const fans = ['ramaks', 'aarav.mehta', 'devpatel', 'rohan.dance', 'kabir.mk14', 'armansahil', 'sahilchauhan'];
  await prisma.postRespect.createMany({ data: fans.map((n) => ({ userId: u[n].id, postId: maxPost.id })) });
  await prisma.postRespect.createMany({ data: fans.slice(1).map((n) => ({ userId: u[n].id, postId: mjPost.id })) });
  await prisma.repost.create({ data: { userId: u['aarav.mehta'].id, postId: maxPost.id } });
  await prisma.comment.createMany({
    data: [
      { postId: maxPost.id, authorId: u['rohan.dance'].id, content: 'No risk, no legacy. Absolutely deserved!', createdAt: hoursAgo(8) },
      { postId: maxPost.id, authorId: u.devpatel.id, content: 'That last stint was unreal.', createdAt: hoursAgo(7) },
      { postId: mjPost.id, authorId: u['aarav.mehta'].id, content: 'The Dangerous tour is still unmatched.', createdAt: hoursAgo(100) },
    ],
  });

  // ── Memories (Profile Personal Memories) ────────────────────────────
  await prisma.memory.createMany({
    data: ['post-red-dunk.jpg', 'post-moonwalk-spotlight.jpg', 'post-no-legacy.jpg', 'post-street-court.jpg', 'post-coastal-car.jpg', 'post-striker-portrait.jpg'].map((img, i) => ({
      userId: u.maxverstappen.id,
      imageUrl: `${IMG}/posts/${img}`,
      caption: ['Off-season', 'Inspiration', 'Championship night', 'Team day', 'Coast road', 'Legends'][i],
      createdAt: hoursAgo(24 * (i + 2)),
    })),
  });

  // ── Discussion boards (Discussion board / Comments) ─────────────────
  const boards = [
    { name: 'The Moonwalk', description: 'The iconic move that changed dance history.', topic: 'Dance', featured: true, icon: 'community-01.jpg' },
    { name: 'MJ’s Greatest', description: 'Discuss his most unforgettable dance moves.', topic: 'Dance', featured: true, icon: 'community-02.jpg' },
    { name: 'Smooth Criminal', description: 'The lean, choreography and stage magic', topic: 'Dance', icon: 'community-03.jpg' },
    { name: 'Thriller Dance', description: 'The legendary choreography and its impact', topic: 'Dance', icon: 'community-04.jpg' },
    { name: 'MJ vs Modern Dance', description: 'How his dance style compares with today’s performers', topic: 'Dance', icon: 'community-05.jpg' },
    { name: 'Dance Techniques', description: 'Steps, style & movements', topic: 'Dance', icon: 'community-06.jpg' },
    { name: 'MJ’s Live Shows', description: 'Concert & Performances', topic: 'Music', icon: 'community-07.jpg' },
    { name: 'King of Pop Legacy', description: 'Influence on dance culture', topic: 'Music', icon: 'community-08.jpg' },
    { name: 'Michael Fans', description: 'Favorite iconic movements', topic: 'Music' },
    { name: 'Pit Wall', description: 'Strategy calls, tyres and race-day chaos', topic: 'Motorsport' },
  ];
  const everyone = Object.keys(u);
  const boardIds: Record<string, string> = {};
  for (const [i, b] of boards.entries()) {
    const owner = b.topic === 'Motorsport' ? ramaks.id : u.michaeljackson.id;
    const memberNames = everyone.filter((_, j) => (j + i) % (i % 3 === 0 ? 1 : 2) === 0);
    const slug = b.name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const c = await prisma.community.create({
      data: {
        slug,
        name: b.name,
        description: b.description,
        topic: b.topic,
        featured: !!b.featured,
        iconUrl: b.icon ? `${IMG}/communities/${b.icon}` : null,
        ownerId: owner,
        members: {
          create: [
            { userId: owner, role: 'OWNER' },
            ...memberNames.filter((n) => u[n].id !== owner).map((n) => ({ userId: u[n].id })),
          ],
        },
      },
    });
    boardIds[b.name] = c.id;
  }
  // Max belongs to the eight boards with artwork (Community screen grid).
  for (const b of boards.filter((b) => b.icon)) {
    await prisma.communityMember.upsert({
      where: { userId_communityId: { userId: u.maxverstappen.id, communityId: boardIds[b.name] } },
      update: {},
      create: { userId: u.maxverstappen.id, communityId: boardIds[b.name] },
    });
  }
  const moon = boardIds['The Moonwalk'];
  const thread = [
    ['aarav.mehta', 'Moonwalking wasn’t just a dance move. Michael made it look like he was defying gravity. Absolutely iconic!', null],
    ['kabir.mk14', 'His body control was incredible. Every movement matched the rhythm so perfectly.', null],
    ['devpatel', 'Wait...how did he actually do that anti-gravity lean?', null],
    ['rohan.dance', 'I think people underestimate how difficult his choreography was. The footwork, balance, timing and coordination all has to come together perfectly. That’s what made his performances so unique.', 'post-no-legacy.jpg'],
  ] as const;
  for (const [i, [name, content, img]] of thread.entries()) {
    const c = await prisma.comment.create({
      data: { communityId: moon, authorId: u[name].id, content, imageUrl: img ? `${IMG}/posts/${img}` : null, createdAt: hoursAgo(10 - i) },
    });
    await prisma.commentRespect.createMany({ data: fans.filter((f) => f !== name).slice(0, 3 + i).map((f) => ({ userId: u[f].id, commentId: c.id })) });
  }

  // ── Follows ─────────────────────────────────────────────────────────
  await prisma.follow.createMany({
    data: ['rohanchauhan', 'maxverstappen', 'michaeljackson', 'devpatel', 'aarav.mehta'].map((n) => ({ followerId: ramaks.id, followingId: u[n].id })),
  });

  // ── Competitions (Competition Home grid order) ──────────────────────
  const monacoAbout = `The Formula 1 Louis Vuitton Grand Prix de Monaco is one of the most iconic motorsport events in the world. Hosted on the legendary streets of Monte Carlo, this race challenges the world’s best drivers with narrow corners, tight barriers, and demanding precision.

The 2027 event introduces a Sprint format to Monaco, bringing even more competitive action to the weekend: qualifying battles on Friday, a Sprint on Saturday and the Grand Prix on Sunday. Ticket holders get paddock-side access to the fan zone, and participants compete in the Amerigam sim-racing challenge for AP prizes.`;
  const C = '/assets/images/competitions';
  const comps = [
    { slug: 'we-are-26-fan-festival', title: 'We Are 26 Fan Festival', category: 'Football', poster: 'world-cup-we-are.jpg', tags: 'Football,Fan Zone,Global', days: 20 },
    { slug: 'japanese-grand-prix', title: 'Japanese Grand Prix', category: 'Formula 1', poster: 'japanese-grand-prix.jpg', tags: 'Formula 1,Motorsport Racing,Suzuka', days: 95 },
    { slug: 'world-cup-26-final', title: 'World Cup 26™ Final – New York New Jersey', category: 'Football', poster: 'world-cup-final-ny.jpg', tags: 'Football,Final,USA', days: 140 },
    { slug: 'world-cup-dawn', title: 'World Cup Dawn Screening', category: 'Football', poster: 'world-cup-sunrise.jpg', tags: 'Football,Screening', days: 33 },
    { slug: 'valorant-champions', title: 'Valorant Champions', category: 'Esports', poster: 'valorant-champions.jpg', tags: 'Esports,Valorant,Global', days: 60 },
    { slug: 'champions-league-2025-26', title: 'Champions League 2025/26', category: 'Football', poster: 'champions-league.jpg', tags: 'Football,UCL,Europe', days: 75 },
    { slug: 'cathedral-of-counter-strike', title: 'The Cathedral of Counter-Strike', category: 'Esports', poster: 'cathedral-counter-strike.jpg', tags: 'Esports,CS2,Cologne', days: 110 },
    { slug: 'formula-1-world-championship-2026', title: 'Formula 1 World Championship 2026', category: 'Formula 1', poster: 'azerbaijan-grand-prix.jpg', tags: 'Formula 1,Motorsport Racing,Sports,Global,Sprint Speed 1', days: 38 },
    { slug: 'fifa-world-cup-2026', title: 'FIFA World Cup 2026', category: 'Football', poster: 'fifa-world-cup-2026.jpg', tags: 'Football,Canada,Mexico,USA', days: 160 },
    { slug: 'finals-thunder-vs-pacers', title: 'The Finals – Thunder vs Pacers', category: 'Basketball', poster: 'nba-finals.jpg', tags: 'Basketball,Finals', days: 45 },
    { slug: 't20-world-cup', title: 'T20 World Cup – West Indies & USA', category: 'Cricket', poster: 't20-world-cup.jpg', tags: 'Cricket,T20,Live', days: 70 },
    { slug: 'champions-cup-france-argentina', title: 'Champions Cup – France vs Argentina', category: 'Football', poster: 'champions-cup.jpg', tags: 'Football,Champions Cup', days: 26 },
  ];
  const compIds: Record<string, string> = {};
  for (const c of comps) {
    const isMonaco = c.slug === 'formula-1-world-championship-2026';
    const row = await prisma.competition.create({
      data: {
        slug: c.slug,
        title: c.title,
        category: c.category,
        tags: c.tags,
        posterUrl: `${C}/${c.poster}`,
        gallery: JSON.stringify(
          isMonaco
            ? ['monaco-car', 'monaco-hairpin', 'monaco-stands', 'monaco-tunnel', 'monaco-straight'].map((g) => `${C}/gallery/${g}.jpg`)
            : [],
        ),
        description: isMonaco ? monacoAbout : `${c.title} brings the global ${c.category.toLowerCase()} community together. Book a ticket to watch it live or register as a participant to compete for AP prizes and a place on the Amerigam ranking.`,
        startsAt: daysFromNow(c.days, 9),
        venue: isMonaco ? 'Circuit de Monaco' : `${c.title} Arena`,
        address: isMonaco ? '23 Boulevard Albert 1er, 98000 Monaco' : 'Venue address announced with your ticket',
        latitude: isMonaco ? 43.7347 : null,
        longitude: isMonaco ? 7.4206 : null,
        prizeAP: 100,
        ticketPriceCAP: isMonaco ? 100 : 150,
        participationFeeCAP: 0,
        capacity: 500,
      },
    });
    compIds[c.slug] = row.id;
  }
  // Saved (red bookmark corner) on a few posters, like the Competition Home screen
  await prisma.savedCompetition.createMany({
    data: ['we-are-26-fan-festival', 'valorant-champions', 'cathedral-of-counter-strike', 'fifa-world-cup-2026'].map((s) => ({ userId: ramaks.id, competitionId: compIds[s] })),
  });

  // ── Ramaks' booking + participation (feed Mail 2 / Mail 3 / Mail 4) ──
  const monaco = await prisma.competition.findUniqueOrThrow({ where: { slug: 'formula-1-world-championship-2026' } });
  const booking = await prisma.booking.create({
    data: {
      code: 'BKFR33P1K',
      userId: ramaks.id,
      competitionId: monaco.id,
      persons: 2,
      contactName: 'Ramaks Parmar',
      email: 'ramaks@amerigam.app',
      phone: '+91 98765 43210',
      unitPriceCAP: 200,
      totalCAP: 400,
      tickets: {
        create: [
          { code: 'FR33P1K', userId: ramaks.id, competitionId: monaco.id, holderName: 'Ramaks Parmar', gate: 'A07', seat: '28', ticketClass: 'A' },
          { code: 'FR33P2M', userId: ramaks.id, competitionId: monaco.id, holderName: 'Dev Patel', gate: 'A07', seat: '29', ticketClass: 'A' },
        ],
      },
    },
    include: { tickets: true },
  });
  const fifa = await prisma.competition.findUniqueOrThrow({ where: { slug: 'fifa-world-cup-2026' } });
  const participation = await prisma.participation.create({
    data: {
      code: 'FIF037',
      userId: ramaks.id,
      competitionId: fifa.id,
      fullName: 'Ramaks Parmar',
      age: 24,
      city: 'Ahmedabad',
      state: 'Gujarat',
      email: 'ramaks@amerigam.app',
      phone: '+91 98765 43210',
      type: 'TEAM',
      teamName: 'Team Messi',
    },
  });

  // ── Predictions (Prediction 1) ──────────────────────────────────────
  const market = await prisma.predictionMarket.create({
    data: {
      title: 'New York vs Kansas City',
      sideA: 'New York Yankees',
      sideB: 'Kansas City Royals',
      logoA: `${IMG}/predictions/team-new-york.png`,
      logoB: `${IMG}/predictions/team-kansas-city.png`,
      stakeCAP: 50,
      closesAt: daysFromNow(12, 18),
    },
  });
  const pickers = Object.keys(u).filter((n) => n !== 'ramaks');
  await prisma.prediction.createMany({
    data: pickers.map((n, i) => ({
      userId: u[n].id,
      marketId: market.id,
      pick: n === 'michaeljackson' || n === 'maxverstappen' || i % 2 === 0 ? 'A' : 'B',
      stakeCAP: 50,
      createdAt: n === 'michaeljackson' ? hoursAgo(1) : n === 'maxverstappen' ? hoursAgo(2) : hoursAgo(5 + i),
    })),
  });
  await prisma.predictionMarket.create({
    data: { title: 'France vs Argentina', sideA: 'France', sideB: 'Argentina', stakeCAP: 50, closesAt: daysFromNow(25, 18), competitionId: compIds['champions-cup-france-argentina'] },
  });

  // ── Mailbox (Mailbox Home / Mail 1–4) ───────────────────────────────
  const thread_ = async (fromId: string, subject: string, body: string, at: Date, attachments: unknown[] = [], quickReplies: string[] = [], read = false) => {
    await prisma.conversation.create({
      data: {
        subject,
        lastMessageAt: at,
        createdAt: at,
        participants: { create: [{ userId: fromId, lastReadAt: at }, { userId: ramaks.id, lastReadAt: read ? at : null }] },
        messages: { create: { senderId: fromId, body, createdAt: at, attachments: JSON.stringify(attachments), quickReplies: JSON.stringify(quickReplies) } },
      },
    });
  };
  const ticketAttachment = {
    type: 'tickets',
    bookingId: booking.id,
    code: booking.code,
    competition: { title: 'F1 Grand Prix · Monaco Circuit', slug: monaco.slug, startsAt: monaco.startsAt.toISOString(), venue: monaco.venue },
    tickets: booking.tickets.map((t) => ({ code: t.code, holderName: t.holderName, gate: t.gate, seat: t.seat, ticketClass: t.ticketClass })),
    receipt: { item: 'F1 Grand Prix Ticket', quantity: 2, unitPriceCAP: 200, totalCAP: 400 },
  };
  const participationAttachment = {
    type: 'participation',
    participationId: participation.id,
    code: participation.code,
    competition: { title: 'FIFA Exhibition Match', slug: fifa.slug, startsAt: fifa.startsAt.toISOString(), venue: 'DRV PNK Stadium, Miami', posterUrl: fifa.posterUrl },
    participant: { fullName: 'Ramaks Parmar', type: 'TEAM', teamName: 'Team Messi' },
    teamSheetUrl: '/assets/graphics/mail/team-sheet.jpg',
  };
  await thread_(u.rohanyadav.id, 'Let’s catch up soon', 'Hey Ramaks,\n\nIt’s been a while! Let’s catch up soon — coffee this weekend?\n\nRohan', todayAt(8, 39), [], [], true);
  await thread_(
    u.devpatel.id,
    'Hey, wanted to share something you',
    'Hey Ramaks,\n\nHope you’re doing well. I wanted to share a few updates on the plan for next week and get your thought on it.\n\nHere;s quick summary:\n• Finalize the event flow and team roles.\n• Review the current design and content.\n• Align on the launch timeline\n\nIf you’re free, let’s have a short call tomorrow to discuss this in detail and make the final decisions.\n\nLet me know what time works for you.\n\nThanks.\nDev Patel.',
    todayAt(8, 42),
  );
  await thread_(
    u.fifaevents.id,
    'Your FIFA Team Participation Confirmation',
    'Hi Ramaks,\nYour participation in the FIFA Grand Prix event is confirmed. Find your participant pass and your assigned team details below.',
    todayAt(8, 43),
    [participationAttachment],
    ['Let’s discuss on call.', 'Sure'],
  );
  await thread_(u['aarav.mehta'].id, 'A Brand Collaboration Opportunity for You', 'Hi Ramaks,\n\nWe loved your race-weekend content and would like to discuss a brand collaboration for the upcoming season. Are you open to a quick call this week?\n\nBest,\nAarav Mehta', todayAt(8, 43));
  await thread_(
    u.f1events.id,
    'Your F1 Grand Prix Tickets Are Confirmed',
    'Hey Ramaks,\n\nYour tickets for the Formula 1 Grand Prix are confirmed. Below are the entry passes for you and your team.',
    todayAt(8, 43),
    [ticketAttachment],
  );
  await thread_(u.maxverstappen.id, 'For Come to Race for lose', 'Hey Ramaks,\n\nCome to the race this weekend — paddock passes are on me. Bring Dev along.\n\nMax', todayAt(8, 43));
  await thread_(u.michaeljackson.id, 'For Dance Collaboration', 'Hi Ramaks,\n\nI’d love to collaborate on a dance piece for the Moonwalk board. Let me know if you’re in.\n\nMichael', todayAt(0, 23));

  // Longer conversations with replies, so threads show a real back-and-forth.
  const convo = async (subject: string, msgs: { from: string; body: string; minsAgo: number }[], read: boolean) => {
    const people_ = { ...u, ramaks } as Record<string, { id: string }>;
    const last = new Date(Date.now() - msgs[msgs.length - 1].minsAgo * 60_000);
    const other = msgs.find((m) => m.from !== 'ramaks')!.from;
    await prisma.conversation.create({
      data: {
        subject,
        lastMessageAt: last,
        createdAt: new Date(Date.now() - msgs[0].minsAgo * 60_000),
        participants: { create: [{ userId: people_[other].id, lastReadAt: last }, { userId: ramaks.id, lastReadAt: read ? last : null }] },
        messages: {
          create: msgs.map((m) => ({ senderId: people_[m.from].id, body: m.body, createdAt: new Date(Date.now() - m.minsAgo * 60_000), attachments: '[]', quickReplies: '[]' })),
        },
      },
    });
  };
  await convo('Monaco hairpin meetup?', [
    { from: 'sahilchauhan', body: 'Hey Ramaks! Are you at the hairpin grandstand on Sunday?', minsAgo: 300 },
    { from: 'ramaks', body: 'Yes! Gate A07, seat 28. You?', minsAgo: 290 },
    { from: 'sahilchauhan', body: 'Gate A07 too 🙌 Let’s meet at the entrance at 1:30.', minsAgo: 12 },
  ], false);
  await convo('Moonwalk practice session', [
    { from: 'rohan.dance', body: 'Studio is free Thursday 7pm. Want to drill the lean?', minsAgo: 1500 },
    { from: 'ramaks', body: 'I’m in. Bringing the playlist.', minsAgo: 1480 },
    { from: 'rohan.dance', body: 'Perfect. Wear smooth-soled shoes 😄', minsAgo: 1470 },
  ], true);
  await convo('Valorant watch party', [
    { from: 'armansahil', body: 'Hosting a Valorant Champions watch party this Saturday. Big screen + snacks. Coming?', minsAgo: 45 },
  ], false);
  await convo('Team Messi line-up', [
    { from: 'kabir.mk14', body: 'Saw the team sheet — you’re playing left wing! Training Tuesday?', minsAgo: 2900 },
    { from: 'ramaks', body: 'Let’s do it. Tuesday 6am at the turf.', minsAgo: 2880 },
  ], true);

  // ── Notifications (bell badge shows 4) ──────────────────────────────
  await prisma.notification.createMany({
    data: [
      { userId: ramaks.id, actorId: u['rohan.dance'].id, type: 'REPLY', message: '@rohan.dance replied to you in “The Moonwalk”', link: '/discussion/the-moonwalk' },
      { userId: ramaks.id, actorId: u.devpatel.id, type: 'MAIL', message: 'Dev Patel sent you “Hey, wanted to share something you”', link: '/mailbox' },
      { userId: ramaks.id, type: 'BOOKING', message: 'Booked 2 tickets for Formula 1 World Championship 2026', link: `/bookings/${booking.id}` },
      { userId: ramaks.id, type: 'ACHIEVEMENT', message: 'Achievement unlocked: Suited Up', link: '/u/ramaks?tab=achievements' },
    ],
  });

  // eslint-disable-next-line no-console
  console.log(`Seeded Amerigam demo data.\n  Demo:  ramaks@amerigam.app / ${DEMO_PASSWORD}\n  Admin: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
