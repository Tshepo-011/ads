import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdPlacement,
  AdPlacementId,
  AdminAnalyticsSummary,
  Article,
  Category,
  ContactMessage,
  DailyTrafficPoint,
  SiteSettings,
} from '../src/types.ts';

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface DatabaseSchema {
  adminCredential: AdminCredential | null;
  settings: SiteSettings;
  categories: Category[];
  articles: Article[];
  ads: AdPlacement[];
  dailyHistory: DailyTrafficPoint[];
  messages: ContactMessage[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function buildRecentDays(count: number): DailyTrafficPoint[] {
  const points: DailyTrafficPoint[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - i);
    points.push({
      date: d.toISOString().slice(0, 10),
      views: 0,
      adImpressions: 0,
    });
  }
  return points;
}

function createInitialData(): DatabaseSchema {
  return {
    adminCredential: null,
    settings: {
      siteName: 'VervePress',
      tagline: 'Culture, Discovery & Modern Velocity',
      siteDescription:
        'Discover trending news, technology breakthroughs, entertainment, sports, lifestyle, and fascinating facts on VervePress.',
      googleAnalyticsId: '',
      contactEmail: 'editorial@vervepress.media',
      twitterHandle: '@vervepress',
      facebookUrl: 'https://facebook.com/vervepress',
      instagramUrl: 'https://instagram.com/vervepress',
      cookieConsentEnabled: true,
      cookieConsentText:
        'VervePress uses essential cookies, Google Analytics, and Adsterra advertising partners to measure audience reach and keep our journalism free.',
      adsTxtContent: '# Add your Adsterra or authorized digital sellers entries here\n',
    },
    categories: [
      {
        id: 'cat-tech',
        name: 'Technology',
        slug: 'technology',
        description:
          'Breakthrough silicon, artificial intelligence, consumer hardware, and the engineers reshaping modern computing.',
      },
      {
        id: 'cat-entertainment',
        name: 'Entertainment',
        slug: 'entertainment',
        description:
          'Cinema craftsmanship, streaming phenomena, music culture, and behind-the-scenes stories from creators.',
      },
      {
        id: 'cat-sports',
        name: 'Sports',
        slug: 'sports',
        description:
          'Championship moments, sports science, athletic performance analytics, and global tournament coverage.',
      },
      {
        id: 'cat-lifestyle',
        name: 'Lifestyle',
        slug: 'lifestyle',
        description:
          'Architecture, intentional living, travel architecture, culinary craft, and evidence-backed wellness habits.',
      },
      {
        id: 'cat-facts',
        name: 'Interesting Facts',
        slug: 'interesting-facts',
        description:
          'Surprising scientific discoveries, deep-ocean oddities, historical mysteries, and verified phenomena.',
      },
    ],
    articles: [
      {
        id: 'art-1',
        title: 'Inside the Photonic Silicon Breakthrough Cutting Data Center Power in Half',
        slug: 'photonic-silicon-breakthrough-data-center-power',
        description:
          'Researchers are replacing copper interconnects with microscopic beams of light, unlocking cooler and faster computing architectures.',
        featuredImage: '/src/assets/images/hero_tech_quantum_1795865095341.jpg',
        imageCaption: 'Fig. 1 — Optical wafer inspection inside a cleanroom photonics laboratory.',
        categorySlug: 'technology',
        author: 'Maya Lin-Kowalski',
        publishedAt: '2026-11-27T09:30:00.000Z',
        updatedAt: '2026-11-27T09:30:00.000Z',
        readTimeMinutes: 5,
        status: 'published',
        isTrending: true,
        isFeatured: true,
        views: 0,
        seoTitle: 'Photonic Silicon Chips Cut Data Center Power in Half | VervePress',
        seoDescription:
          'How optical waveguides and photonic silicon interconnects are transforming AI compute efficiency and thermal management.',
        tags: ['Photonics', 'Semiconductors', 'AI Hardware', 'Clean Tech'],
        content: `For nearly fifty years, the speed of modern computing has been governed by how fast electrons can race across microscopic copper pathways. As artificial intelligence clusters scaled into hundreds of thousands of accelerators, engineers hit a stubborn physical wall: copper generates immense heat and loses signal integrity over mere centimeters.

Now, a wave of integrated silicon photonics is moving from university cleanrooms into commercial server racks. Instead of pushing electrical pulses between processor dies, photonic transceivers encode data onto laser pulses traveling through etched glass-and-silicon waveguides.

## Why Light Beats Copper at Scale

Light carries vastly higher bandwidth with negligible resistive heat loss. In recent benchmark clusters, co-packaged optical engines reduced interconnect energy consumption by up to 52 percent while cutting latency across rack-to-rack memory pools.

> "Moving electrons across copper was always a thermal tax on computation. Once you route photons directly to the silicon package, distance practically disappears as a bottleneck."

Cloud architects see immediate downstream benefits beyond raw speed. Lower heat output means facilities require significantly less chilled water and mechanical cooling, directly addressing grid capacity concerns around next-generation server campuses.

## The Manufacturing Hurdle Now Solved

For over a decade, aligning hair-thin optical fibers to silicon dies required slow, bespoke lab calibration. Automated wafer-scale couplers have changed the economics, allowing foundries to stamp and test thousands of optical channels in parallel on standard 300-millimeter wafers.

- Co-packaged optics eliminate bulky pluggable transceivers at the edge of server blades.
- Thermal headroom allows denser rack configurations without liquid-immersion retrofits.
- Open optical standards are accelerating adoption across telecom and cloud providers alike.

As manufacturing yields climb through 2027, optical interconnects are poised to become the quiet backbone behind faster consumer apps, lower-latency cloud gaming, and sustainable compute infrastructure.`,
      },
      {
        id: 'art-2',
        title: 'Why Independent Filmmakers Are Ditching LED Walls for Real Locations and Anamorphic Glass',
        slug: 'independent-filmmakers-return-real-locations-anamorphic-glass',
        description:
          'After years of virtual production dominance, mid-budget cinema is staging a tactile comeback with practical lighting and vintage lenses.',
        featuredImage: '/src/assets/images/article_entertainment_cinema_1795865095869.jpg',
        imageCaption: 'Fig. 2 — Crew rigging an anamorphic cinema camera on physical dolly tracks.',
        categorySlug: 'entertainment',
        author: 'Julian Mercer',
        publishedAt: '2026-11-26T14:15:00.000Z',
        updatedAt: '2026-11-26T14:15:00.000Z',
        readTimeMinutes: 4,
        status: 'published',
        isTrending: true,
        isFeatured: true,
        views: 0,
        seoTitle: 'Why Filmmakers Are Returning to Practical Sets & Anamorphic Lenses',
        seoDescription:
          'Explore why directors and cinematographers are choosing practical tungsten lighting and real locations over digital LED volumes.',
        tags: ['Cinema', 'Cinematography', 'Film Industry', 'Culture'],
        content: `Audiences can sense when a scene breathes. Over the past five years, sprawling LED volume stages promised effortless flexibility—allowing crews to shoot desert sunsets or medieval streets without leaving a soundstage. Yet box-office fatigue has sparked a decisive counter-movement among directors and cinematographers.

Across recent festival standouts and breakout streaming hits, crews are stripping back digital extensions in favor of weathered physical sets, atmospheric haze, and re-housed vintage anamorphic glass.

## The Tactile Physics of Real Light

When a warm tungsten Fresnel lamp cuts through real dust on location, shadows fall organically across actors' faces. In contrast, LED walls emit flat, diffused illumination that often forces post-production teams to spend months painting contrast back into every frame.

> "When an actor stands in an actual room with cold air and real street noise outside, their performance changes instantly. You cannot fake gravity or natural acoustic resonance."

Production accountants have noticed a surprising financial twist as well. While location shoots require logistics, avoiding months of heavy digital compositing frequently lowers final per-minute costs for mid-budget features.

## What Audiences Reward Most

- Authentic texture and imperfect camera movement create deeper emotional immersion.
- Practical stunts and physical miniature work retain timeless visual credibility.
- Re-housed 1970s lenses introduce subtle oval bokeh and warm flare character.

Expect the coming awards season to highlight filmmakers who trusted real weather, physical craftsmanship, and patient framing over synthetic perfection.`,
      },
      {
        id: 'art-3',
        title: 'The Biomechanics Shift Behind This Season’s Fastest Track Times',
        slug: 'biomechanics-shift-fastest-track-times-season',
        description:
          'How reactive carbon-plate geometry and neuromuscular pacing drills are shaving hundredths of a second off elite sprint records.',
        featuredImage: '/src/assets/images/article_sports_stadium_1795865096508.jpg',
        imageCaption: 'Fig. 3 — Sprinter preparing in starting blocks during golden-hour track trials.',
        categorySlug: 'sports',
        author: 'Devon Okafor',
        publishedAt: '2026-11-25T16:40:00.000Z',
        updatedAt: '2026-11-25T16:40:00.000Z',
        readTimeMinutes: 5,
        status: 'published',
        isTrending: true,
        isFeatured: false,
        views: 0,
        seoTitle: 'Biomechanics Behind This Season’s Fastest Sprint Records | VervePress',
        seoDescription:
          'Inside the sprint training revolution combining force-plate telemetry, reactive footwear, and tendon stiffness conditioning.',
        tags: ['Track & Field', 'Sports Science', 'Athletics', 'Performance'],
        content: `A tenth of a second in the 100-meter dash separates podium immortality from fourth place. This season, track fans have watched personal bests tumble across diamond meets—not because athletes are simply training harder, but because coaching staffs now measure ground contact down to the millisecond.

High-speed optical tracking and wireless force-plate insoles have transformed how sprinters refine the first thirty meters out of the blocks.

## Ground Force Over Stride Length

For decades, young sprinters were told to reach forward and lengthen their stride. Biomechanical telemetry proved the opposite: over-striding acts as a brake. Elite sprinters maximize vertical stiffness so each foot strikes directly beneath the center of mass and rebounds like a coiled spring.

> "Speed is not how fast your legs cycle in the air—it is how violently and briefly you strike the track directly beneath your hips."

Combined with next-generation sprint spikes featuring tuned forefoot stiffness, athletes convert more Achilles tendon elastic energy into horizontal drive during the crucial transition phase at forty meters.

## Recovery Is Now Precision Engineering

- Heart-rate variability and sleep architecture dictate high-intensity sprint volume daily.
- Eccentric hamstring loading protocols have sharply cut mid-season soft-tissue injuries.
- Wind-tunnel posture adjustments save measurable drag in the final twenty meters.

As championship qualifying heats approach, the margin between contenders is thinner than ever—making every reaction from the blocks electric theater.`,
      },
      {
        id: 'art-4',
        title: 'Warm Minimalism: Why Natural Timber and Tactile Linen Are Replacing Stark White Rooms',
        slug: 'warm-minimalism-natural-timber-tactile-linen-design',
        description:
          'Interior architects explain why people are trading sterile minimalism for sunlit oak, raw plaster, and restorative spatial calm.',
        featuredImage: '/src/assets/images/article_lifestyle_architecture_1795865096239.jpg',
        imageCaption: 'Fig. 4 — Sunlit architectural living space pairing white oak with natural linen.',
        categorySlug: 'lifestyle',
        author: 'Clara Lindqvist',
        publishedAt: '2026-11-24T11:20:00.000Z',
        updatedAt: '2026-11-24T11:20:00.000Z',
        readTimeMinutes: 4,
        status: 'published',
        isTrending: false,
        isFeatured: true,
        views: 0,
        seoTitle: 'Warm Minimalism: Natural Materials Reshaping Modern Homes',
        seoDescription:
          'Discover the design principles behind warm minimalism—combining daylight, natural oak, limewash walls, and clutter-free calm.',
        tags: ['Architecture', 'Interior Design', 'Minimalism', 'Home'],
        content: `For more than a decade, minimalist interiors were defined by glossy lacquer, cold concrete, and rooms that looked better in real-estate listings than on a rainy Tuesday morning. Today, homeowners and architects are rewriting the rules around warmth, daylight, and material honesty.

Often described as "warm minimalism" or quiet organic modernism, the approach strips away visual clutter without stripping away human comfort.

## Materials That Age With Grace

Instead of synthetic veneers that look dated the moment they scratch, designers are specifying oiled white oak, hand-troweled lime plaster, unlacquered brass, and heavy Belgian linen. These surfaces soften acoustics and catch afternoon light gently across the day.

> "A peaceful room does not feel empty—it feels edited. Every object earns its footprint through usefulness, craft, or memory."

Biophilic cues also play a measurable role in daily mood. Placing an indoor olive tree near a tall casement window or aligning seating toward natural greenery lowers perceived stress after screen-heavy workdays.

## Three Simple Shifts You Can Apply Today

- Swap harsh overhead cool LEDs for layered 2700K warm table and floor lamps.
- Clear horizontal surfaces down to one ceramic vessel or stacked hardcover books.
- Choose breathable natural textiles—wool, cotton, and washed linen—for tactile contrast.

Living with less works best when what remains feels unmistakably grounding.`,
      },
      {
        id: 'art-5',
        title: 'The Deep-Sea Jellyfish That Rewinds Its Own Biological Clock Under Stress',
        slug: 'deep-sea-jellyfish-rewinds-biological-clock',
        description:
          'Marine biologists have mapped the cellular transdifferentiation trick that lets certain hydrozoans reset from adulthood back to youth.',
        featuredImage: '/src/assets/images/article_facts_deepsea_1795865097182.jpg',
        imageCaption: 'Fig. 5 — Bioluminescent hydrozoan drifting through the mesopelagic water column.',
        categorySlug: 'interesting-facts',
        author: 'Dr. Aris Thorne',
        publishedAt: '2026-11-23T08:00:00.000Z',
        updatedAt: '2026-11-23T08:00:00.000Z',
        readTimeMinutes: 5,
        status: 'published',
        isTrending: true,
        isFeatured: true,
        views: 0,
        seoTitle: 'The Jellyfish That Reverses Aging: How Biological Resetting Works',
        seoDescription:
          'Explore the astonishing science of Turritopsis dohrnii and deep-sea jellyfish cellular reprogramming.',
        tags: ['Marine Biology', 'Science', 'Ocean Facts', 'Longevity'],
        content: `In the pitch-black waters far below sunlit coral reefs, nature runs experiments that sound closer to science fiction than textbook biology. Among the strangest is a tiny family of hydrozoan jellyfish capable of hitting biological rewind when threatened by starvation or injury.

Rather than perishing after reaching sexual maturity like nearly every other animal on Earth, species such as Turritopsis dohrnii transform their adult cells back into an infant polyp state—effectively restarting their life cycle from scratch.

## How Transdifferentiation Works

The mechanism is called cellular transdifferentiation. Specialized adult cells—muscle fibers or nerve cells—shed their old identity and convert into entirely different cell types without passing through a traditional embryonic stem-cell phase.

> "Imagine a butterfly retreating into a chrysalis and emerging once again as a caterpillar. On a microscopic level, that is precisely what this organism pulls off."

Recent genomic sequencing revealed that these jellyfish carry double copies of genes linked to DNA repair and telomere protection, shielding their genetic blueprint during repeated resets.

## Fascinating Ocean Facts You May Not Know

- Over 75 percent of deep-sea creatures below 500 meters produce their own bioluminescence.
- Jellyfish have drifted through Earth’s oceans for more than 500 million years—predating dinosaurs and trees.
- Scientists study jellyfish green fluorescent proteins (GFP) every day to track living cells in medical research.

While humans cannot copy this trick directly, decoding how these marine survivors protect their DNA is opening fresh pathways in regenerative medicine.`,
      },
      {
        id: 'art-6',
        title: '15-Minute Transit Corridors Are Quietly Transforming How Modern Cities Breathe',
        slug: 'fifteen-minute-transit-corridors-transforming-cities',
        description:
          'From Seoul to Madrid, elevated electric rail and shaded pedestrian boulevards are cutting commute stress while revitalizing street commerce.',
        featuredImage: '/src/assets/images/article_trending_city_1795865098369.jpg',
        imageCaption: 'Fig. 6 — Elevated electric metro gliding above a revitalized mixed-use boulevard at dusk.',
        categorySlug: 'technology',
        author: 'Sora Takahashi',
        publishedAt: '2026-11-22T15:10:00.000Z',
        updatedAt: '2026-11-22T15:10:00.000Z',
        readTimeMinutes: 4,
        status: 'published',
        isTrending: true,
        isFeatured: false,
        views: 0,
        seoTitle: '15-Minute Electric Transit Corridors Are Transforming Global Cities',
        seoDescription:
          'How autonomous electric light rail and pedestrian-first urban planning are boosting local retail and cutting commute times.',
        tags: ['Urban Tech', 'Transit', 'Sustainability', 'Cities'],
        content: `Urban planners spent the twentieth century widening highways only to discover that extra asphalt quickly fills with more gridlock. Across fast-growing metropolitan hubs in 2026, a quieter infrastructure revolution is delivering faster commutes and livelier neighborhoods at the same time.

By pairing whisper-quiet elevated electric light rail with widened pedestrian sidewalks and micro-mobility lanes, cities are turning former traffic bottlenecks into thriving 15-minute neighborhoods.

## The Economics of Foot Traffic

Retail analytics across newly pedestrianized transit corridors show a consistent pattern: when street lanes prioritize walking and rapid rail over double-parked cars, independent cafes, grocers, and studios record up to 28 percent higher daily foot traffic.

> "People do not shop from inside a car moving at thirty miles an hour. They stop when a street feels safe, shaded, and alive."

Automated train scheduling powered by real-time passenger flow sensors keeps headways under three minutes during peak hours without adding heavy manual dispatch overhead.

## What Makes Transit Feel Effortless

- Unified tap-and-go payment across rail, city buses, and docked e-bikes.
- Covered weather-protected station plazas connected directly to neighborhood parks.
- Acoustic dampening tracks that cut urban rail noise below typical street conversation.

As more municipalities publish measurable air-quality and commute-time wins, human-scale transit is shifting from niche experiment to global standard.`,
      },
      {
        id: 'art-7',
        title: 'Why Audio Podcasts Are Returning to Tight 25-Minute Narrative Seasons',
        slug: 'podcasts-returning-tight-narrative-seasons',
        description:
          'Listeners burned out by three-hour unedited livestreams are flocking back to crisp, heavily researched audio storytelling.',
        featuredImage: '',
        imageCaption: 'Editorial audio trend analysis.',
        categorySlug: 'entertainment',
        author: 'Elena Vance',
        publishedAt: '2026-11-21T13:00:00.000Z',
        updatedAt: '2026-11-21T13:00:00.000Z',
        readTimeMinutes: 3,
        status: 'published',
        isTrending: false,
        isFeatured: false,
        views: 0,
        seoTitle: 'The Return of Tight 25-Minute Narrative Podcasts | VervePress',
        seoDescription:
          'Why podcast listeners and creators are embracing focused, edited seasonal storytelling over marathon unscripted episodes.',
        tags: ['Podcasts', 'Media', 'Audio', 'Storytelling'],
        content: `For several years, podcast feeds felt locked in an endurance race. Episodes stretched past three hours, packed with rambling banter and meandering tangents. Now listener completion data is forcing a sharp course correction.

Across major listening platforms, tightly edited 20-to-30-minute narrative episodes are posting completion rates above 82 percent—nearly double the retention of marathon chat shows.

## Respecting the Commute Window

The average morning walk or transit ride lasts roughly twenty-five minutes. Producers who craft a complete narrative arc with sharp sound design and clear pacing fit naturally into a listener’s daily rhythm without demanding a multi-day commitment.

> "Brevity in audio is not about having less to say—it is about caring enough to cut every tangent that does not move the story forward."

Advertisers are following attention closely too, favoring engaged mid-roll audiences who actually finish an episode rather than tuning out twenty minutes in.`,
      },
      {
        id: 'art-8',
        title: 'The Counterintuitive Sleep Habit Top Endurance Athletes Swear By',
        slug: 'sleep-habit-endurance-athletes-recovery',
        description:
          'Consistent wake windows and afternoon light exposure beat expensive supplements when it comes to deep cellular recovery.',
        featuredImage: '',
        imageCaption: 'Athletic sleep and circadian rhythm research.',
        categorySlug: 'sports',
        author: 'Devon Okafor',
        publishedAt: '2026-11-20T10:30:00.000Z',
        updatedAt: '2026-11-20T10:30:00.000Z',
        readTimeMinutes: 4,
        status: 'published',
        isTrending: false,
        isFeatured: false,
        views: 0,
        seoTitle: 'The Sleep Habit Top Endurance Athletes Use for Faster Recovery',
        seoDescription:
          'Why circadian consistency and morning sunlight outperform complex supplement stacks for athletic recovery.',
        tags: ['Recovery', 'Sleep Science', 'Endurance', 'Health'],
        content: `Every amateur athlete wants to know which magnesium blend or cooling mattress pad unlocks elite recovery. Yet sleep physiologists working with championship cycling and marathon squads point to a far simpler, zero-cost anchor: waking up within the same twenty-minute window seven days a week.

## Why Weekend Catch-Up Sleep Backfires

Sleeping two extra hours on Sunday morning creates "social jetlag," shifting your body’s internal melatonin release later that evening and leaving Monday morning workouts sluggish.

> "Your circadian clock does not read a weekend calendar. Anchoring wake time stabilizes deep slow-wave sleep faster than any gadget."

Combine a steady wake time with ten minutes of outdoor daylight before checking email, and evening sleep pressure builds naturally right on schedule.`,
      },
      {
        id: 'art-9',
        title: 'Seven Everyday Inventions Originally Designed for Completely Different Jobs',
        slug: 'seven-everyday-inventions-accidental-origins',
        description:
          'From bubble wrap’s start as textured wallpaper to microwave ovens born near radar labs, history loves unexpected detours.',
        featuredImage: '',
        imageCaption: 'Historical invention archive.',
        categorySlug: 'interesting-facts',
        author: 'Dr. Aris Thorne',
        publishedAt: '2026-11-19T09:00:00.000Z',
        updatedAt: '2026-11-19T09:00:00.000Z',
        readTimeMinutes: 4,
        status: 'published',
        isTrending: true,
        isFeatured: false,
        views: 0,
        seoTitle: '7 Everyday Inventions Originally Built for Totally Different Jobs',
        seoDescription:
          'Discover the surprising origin stories behind Bubble Wrap, Post-it Notes, Play-Doh, and four other household staples.',
        tags: ['History', 'Inventions', 'Trivia', 'Curiosity'],
        content: `Innovation rarely moves in a straight line. Some of the most recognizable objects in your kitchen or desk drawer only exist because an inventor noticed a strange side effect—or failed completely at their original product pitch.

## 1. Bubble Wrap Was Meant to Be Modern Wallpaper

In 1957, engineers Alfred Fielding and Marc Chavannes sealed two shower curtains together with trapped air pockets, hoping to sell avant-garde textured wallpaper. Homeowners hated it, so they briefly pitched it as greenhouse insulation before IBM adopted it to protect delicate mainframe shipments.

## 2. Play-Doh Started as Coal-Soot Wallpaper Cleaner

Before mid-century homes switched to cleaner natural gas heating, coal furnaces coated living room walls in greasy soot. A Cincinnati soap company invented a pliable dough to lift soot off paper without tearing it—until a teacher realized schoolkids loved sculpting with it.

## 3. The Slinky Was a Naval Tension Spring

Mechanical engineer Richard James was attempting to design torsion springs that could stabilize sensitive ship instruments in rough seas. When one coiled spring tumbled playfully off his workbench and "walked" across a stack of books, a toy icon was born.`,
      },
      {
        id: 'art-10',
        title: 'Digital Sabbaticals: How Weekend Screen Fasting Restores Creative Focus',
        slug: 'digital-sabbaticals-weekend-screen-fasting',
        description:
          'Readers share practical rules for reclaiming Sunday mornings from algorithmic feeds without quitting modern work tools.',
        featuredImage: '',
        imageCaption: 'Intentional living and analog habits.',
        categorySlug: 'lifestyle',
        author: 'Clara Lindqvist',
        publishedAt: '2026-11-18T12:45:00.000Z',
        updatedAt: '2026-11-18T12:45:00.000Z',
        readTimeMinutes: 4,
        status: 'published',
        isTrending: false,
        isFeatured: false,
        views: 0,
        seoTitle: 'Digital Sabbaticals: Weekend Screen Fasting for Focus | VervePress',
        seoDescription:
          'Practical, low-friction ways to unplug on weekends and rebuild deep reading focus without abandoning technology.',
        tags: ['Focus', 'Mindfulness', 'Productivity', 'Wellness'],
        content: `You do not need to move to a remote cabin or trade your smartphone for a flip phone to escape constant notification fatigue. A growing number of knowledge workers are adopting "analog Sundays"—a predictable twelve-hour window where phones stay docked on a kitchen shelf.

## Replacing Scroll Reflexes With Tactile Anchors

The hardest part of putting down a phone is not missing urgent messages; it is breaking the unconscious reach during quiet moments. Having a physical paperback, sketchbook, or morning coffee ritual ready removes friction immediately.

> "After three consecutive screen-free Sunday mornings, Monday no longer feels like waking up already behind."

Readers report sharper memory, calmer mornings, and noticeably deeper focus when returning to creative work on Monday.`,
      },
    ],
    ads: [
      {
        id: 'homepage-top',
        name: 'Homepage Top Leaderboard',
        description: 'High-visibility banner beneath the hero section (728×90 desktop / 320×50 mobile).',
        placementType: 'banner',
        dimensions: '728×90 / 320×50',
        enabled: true,
        scriptUrl: 'https://bauval.org/22/af484f2d95ab637332fd757f776c4635',
        atOptionsKey: 'af484f2d95ab637332fd757f776c4635',
        width: 728,
        height: 90,
        containerId: '',
        rawCode: `<script>\n  atOptions = {\n    'key' : 'af484f2d95ab637332fd757f776c4635',\n    'format' : 'iframe',\n    'height' : 90,\n    'width' : 728,\n    'params' : {}\n  };\n</script>\n<script data-cfasync="false" src="https://bauval.org/22/af484f2d95ab637332fd757f776c4635"></script>`,
        impressions: 0,
      },
      {
        id: 'homepage-mid',
        name: 'Homepage Mid-Feed Native Banner',
        description: 'Responsive native banner nestled between editorial feed sections.',
        placementType: 'native',
        dimensions: 'Responsive Native',
        enabled: true,
        scriptUrl: 'https://bauval.org/21/254386b9f435c5ee4eb8facb5589c0b5',
        atOptionsKey: '',
        width: 728,
        height: 120,
        containerId: 'container-254386b9f435c5ee4eb8facb5589c0b5',
        rawCode: `<script async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/254386b9f435c5ee4eb8facb5589c0b5"></script>\n<div id="container-254386b9f435c5ee4eb8facb5589c0b5"></div>`,
        impressions: 0,
      },
      {
        id: 'article-top',
        name: 'Top of Article Banner',
        description: 'Placed cleanly above the article featured media and body column (728×90 / 320×50).',
        placementType: 'banner',
        dimensions: '728×90 / 320×50',
        enabled: true,
        scriptUrl: 'https://bauval.org/22/af484f2d95ab637332fd757f776c4635',
        atOptionsKey: 'af484f2d95ab637332fd757f776c4635',
        width: 728,
        height: 90,
        containerId: '',
        rawCode: `<script>\n  atOptions = {\n    'key' : 'af484f2d95ab637332fd757f776c4635',\n    'format' : 'iframe',\n    'height' : 90,\n    'width' : 728,\n    'params' : {}\n  };\n</script>\n<script data-cfasync="false" src="https://bauval.org/22/af484f2d95ab637332fd757f776c4635"></script>`,
        impressions: 0,
      },
      {
        id: 'article-in-content',
        name: 'In-Article Between Paragraphs',
        description: 'Automatically inserted mid-article between editorial paragraphs for high viewability.',
        placementType: 'native',
        dimensions: 'Responsive Native',
        enabled: true,
        scriptUrl: 'https://bauval.org/21/254386b9f435c5ee4eb8facb5589c0b5',
        atOptionsKey: '',
        width: 300,
        height: 250,
        containerId: 'container-254386b9f435c5ee4eb8facb5589c0b5',
        rawCode: `<script async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/254386b9f435c5ee4eb8facb5589c0b5"></script>\n<div id="container-254386b9f435c5ee4eb8facb5589c0b5"></div>`,
        impressions: 0,
      },
      {
        id: 'article-bottom',
        name: 'Bottom of Article Banner',
        description: 'Placed cleanly after article conclusion and before related stories (468×60 / 320×50).',
        placementType: 'banner',
        dimensions: '468×60 / 320×50',
        enabled: true,
        scriptUrl: 'https://bauval.org/22/c12383a8ff107eac3d86e02587007c3f',
        atOptionsKey: 'c12383a8ff107eac3d86e02587007c3f',
        width: 468,
        height: 60,
        containerId: '',
        rawCode: `<script>\n  atOptions = {\n    'key' : 'c12383a8ff107eac3d86e02587007c3f',\n    'format' : 'iframe',\n    'height' : 60,\n    'width' : 468,\n    'params' : {}\n  };\n</script>\n<script data-cfasync="false" src="https://bauval.org/22/c12383a8ff107eac3d86e02587007c3f"></script>`,
        impressions: 0,
      },
      {
        id: 'sidebar-top',
        name: 'Sidebar Top Rectangle',
        description: 'Right-rail 300×250 medium rectangle above Trending Stories.',
        placementType: 'sidebar',
        dimensions: '300×250',
        enabled: true,
        scriptUrl: 'https://bauval.org/22/b665f18da47cd70de3019eb0a4291db5',
        atOptionsKey: 'b665f18da47cd70de3019eb0a4291db5',
        width: 300,
        height: 250,
        containerId: '',
        rawCode: `<script>\n  atOptions = {\n    'key' : 'b665f18da47cd70de3019eb0a4291db5',\n    'format' : 'iframe',\n    'height' : 250,\n    'width' : 300,\n    'params' : {}\n  };\n</script>\n<script data-cfasync="false" src="https://bauval.org/22/b665f18da47cd70de3019eb0a4291db5"></script>`,
        impressions: 0,
      },
      {
        id: 'sidebar-mid',
        name: 'Sidebar Mid Skyscraper',
        description: 'Right-rail 160×300 vertical banner below Trending Stories.',
        placementType: 'sidebar',
        dimensions: '160×300',
        enabled: true,
        scriptUrl: 'https://bauval.org/22/9e585465f22f0ac3b512180356df884f',
        atOptionsKey: '9e585465f22f0ac3b512180356df884f',
        width: 160,
        height: 300,
        containerId: '',
        rawCode: `<script>\n  atOptions = {\n    'key' : '9e585465f22f0ac3b512180356df884f',\n    'format' : 'iframe',\n    'height' : 300,\n    'width' : 160,\n    'params' : {}\n  };\n</script>\n<script data-cfasync="false" src="https://bauval.org/22/9e585465f22f0ac3b512180356df884f"></script>`,
        impressions: 0,
      },
      {
        id: 'sidebar-sticky',
        name: 'Sidebar Sticky Wide Skyscraper',
        description: 'Sticky 160×600 unit that stays visible while readers scroll long articles.',
        placementType: 'sidebar',
        dimensions: '160×600',
        enabled: true,
        scriptUrl: 'https://bauval.org/22/3fa9c99a383fd5ae6e1a31be756552b4',
        atOptionsKey: '3fa9c99a383fd5ae6e1a31be756552b4',
        width: 160,
        height: 600,
        containerId: '',
        rawCode: `<script>\n  atOptions = {\n    'key' : '3fa9c99a383fd5ae6e1a31be756552b4',\n    'format' : 'iframe',\n    'height' : 600,\n    'width' : 160,\n    'params' : {}\n  };\n</script>\n<script data-cfasync="false" src="https://bauval.org/22/3fa9c99a383fd5ae6e1a31be756552b4"></script>`,
        impressions: 0,
      },
      {
        id: 'mobile-sticky-footer',
        name: 'Mobile Sticky Anchor Banner',
        description: 'Compact dismissible 320×50 mobile anchor banner (under 10% viewport height).',
        placementType: 'mobile-sticky',
        dimensions: '320×50',
        enabled: true,
        scriptUrl: 'https://bauval.org/22/f5a034cc074e1708cb400343994a5b68',
        atOptionsKey: 'f5a034cc074e1708cb400343994a5b68',
        width: 320,
        height: 50,
        containerId: '',
        rawCode: `<script>\n  atOptions = {\n    'key' : 'f5a034cc074e1708cb400343994a5b68',\n    'format' : 'iframe',\n    'height' : 50,\n    'width' : 320,\n    'params' : {}\n  };\n</script>\n<script data-cfasync="false" src="https://bauval.org/22/f5a034cc074e1708cb400343994a5b68"></script>`,
        impressions: 0,
      },
      {
        id: 'popunder-script',
        name: 'Adsterra Popunder Script',
        description: 'Global Adsterra Popunder script URL injected cleanly when enabled.',
        placementType: 'script',
        dimensions: 'Global Script',
        enabled: true,
        scriptUrl: 'https://abscloud.org/1/652a4543f4cc178d349678e203286289',
        atOptionsKey: '',
        width: 0,
        height: 0,
        containerId: '',
        rawCode: `<script data-cfasync="false" src="https://abscloud.org/1/652a4543f4cc178d349678e203286289"></script>`,
        impressions: 0,
      },
      {
        id: 'social-bar-script',
        name: 'Adsterra Social Bar Script',
        description: 'Global Adsterra Social Bar script URL injected cleanly when enabled.',
        placementType: 'script',
        dimensions: 'Global Script',
        enabled: true,
        scriptUrl: 'https://bauval.org/14/599384388659e65e8478ac58fbb98e46',
        atOptionsKey: '',
        width: 0,
        height: 0,
        containerId: '',
        rawCode: `<script data-cfasync="false" src="https://bauval.org/14/599384388659e65e8478ac58fbb98e46"></script>`,
        impressions: 0,
      },
    ],
    dailyHistory: buildRecentDays(14),
    messages: [
      {
        id: 'msg-1',
        name: 'Hannah Brooks',
        email: 'hannah@studio-north.example',
        subject: 'Editorial Tip: Clean Photonics Coverage',
        message:
          'Really enjoyed your breakdown of optical wafer interconnects. Would love to share data from our upcoming university benchmark study.',
        createdAt: '2026-11-26T17:20:00.000Z',
        read: false,
      },
    ],
  };
}

let cachedDb: DatabaseSchema | null = null;

function loadDb(): DatabaseSchema {
  if (cachedDb) {
    return cachedDb;
  }
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialData();
    saveDb(initial);
    cachedDb = initial;
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    cachedDb = parsed;
    return parsed;
  } catch {
    const initial = createInitialData();
    saveDb(initial);
    cachedDb = initial;
    return initial;
  }
}

function saveDb(db: DatabaseSchema): void {
  ensureDirectories();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
  cachedDb = db;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function estimateReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

export function normalizeSafeHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '';
  }
  const normalized = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function parseAdsterraSnippet(rawCode: string): {
  scriptUrl: string;
  atOptionsKey: string;
  width: number;
  height: number;
  containerId: string;
} {
  const result = {
    scriptUrl: '',
    atOptionsKey: '',
    width: 0,
    height: 0,
    containerId: '',
  };

  if (!rawCode || typeof rawCode !== 'string') {
    return result;
  }

  const trimmed = rawCode.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('//')) {
    result.scriptUrl = normalizeSafeHttpUrl(trimmed);
    return result;
  }

  const srcMatch = trimmed.match(/<script[^>]+src=["']([^"']+)["']/i);
  if (srcMatch?.[1]) {
    result.scriptUrl = normalizeSafeHttpUrl(srcMatch[1]);
  }

  const keyMatch = trimmed.match(/['"]key['"]\s*:\s*['"]([a-zA-Z0-9_-]{8,64})['"]/);
  if (keyMatch?.[1]) {
    result.atOptionsKey = keyMatch[1];
  }

  const widthMatch = trimmed.match(/['"]width['"]\s*:\s*(\d{2,4})/);
  if (widthMatch?.[1]) {
    result.width = Number.parseInt(widthMatch[1], 10);
  }

  const heightMatch = trimmed.match(/['"]height['"]\s*:\s*(\d{2,4})/);
  if (heightMatch?.[1]) {
    result.height = Number.parseInt(heightMatch[1], 10);
  }

  const divMatch = trimmed.match(/id=["'](container-[a-zA-Z0-9_-]+|[a-zA-Z0-9_-]{6,64})["']/i);
  if (divMatch?.[1]) {
    result.containerId = divMatch[1];
  }

  return result;
}

export function getAdminCredential(): AdminCredential | null {
  return loadDb().adminCredential;
}

export function setAdminCredential(cred: AdminCredential): boolean {
  const db = loadDb();
  if (db.adminCredential) {
    return false;
  }
  db.adminCredential = cred;
  saveDb(db);
  return true;
}

export function getPublicBootstrap() {
  const db = loadDb();
  return {
    settings: db.settings,
    categories: db.categories,
    articles: db.articles
      .filter((a) => a.status === 'published')
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()),
    ads: db.ads,
  };
}

export function getAllArticlesAdmin(): Article[] {
  const db = loadDb();
  return [...db.articles].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}

export function getArticleBySlug(slug: string): Article | undefined {
  return loadDb().articles.find((a) => a.slug === slug);
}

export function createArticle(input: Partial<Article>): Article {
  const db = loadDb();
  const title = (input.title ?? '').trim() || 'Untitled Article';
  const baseSlug = slugify(input.slug?.trim() || title) || `article-${Date.now()}`;
  let uniqueSlug = baseSlug;
  let counter = 2;
  while (db.articles.some((a) => a.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }
  const content = (input.content ?? '').trim();
  const now = new Date().toISOString();
  const article: Article = {
    id: `art-${crypto.randomUUID().slice(0, 8)}`,
    title,
    slug: uniqueSlug,
    description: (input.description ?? '').trim(),
    content,
    featuredImage: (input.featuredImage ?? '').trim(),
    imageCaption: (input.imageCaption ?? '').trim(),
    categorySlug: input.categorySlug || db.categories[0]?.slug || 'technology',
    author: (input.author ?? 'Editorial Desk').trim(),
    publishedAt: input.publishedAt || now,
    updatedAt: now,
    readTimeMinutes: estimateReadTime(content),
    status: input.status === 'draft' ? 'draft' : 'published',
    isTrending: Boolean(input.isTrending),
    isFeatured: Boolean(input.isFeatured),
    views: 0,
    seoTitle: (input.seoTitle ?? '').trim() || title,
    seoDescription: (input.seoDescription ?? '').trim() || (input.description ?? '').trim(),
    tags: Array.isArray(input.tags)
      ? input.tags.map((t) => String(t).trim()).filter(Boolean)
      : [],
  };
  db.articles.unshift(article);
  saveDb(db);
  return article;
}

export function updateArticle(id: string, updates: Partial<Article>): Article | null {
  const db = loadDb();
  const idx = db.articles.findIndex((a) => a.id === id);
  if (idx === -1) {
    return null;
  }
  const existing = db.articles[idx];
  const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
  const requestedSlug = updates.slug !== undefined ? slugify(updates.slug) : existing.slug;
  let finalSlug = requestedSlug || existing.slug;
  if (finalSlug !== existing.slug) {
    let counter = 2;
    const base = finalSlug;
    while (db.articles.some((a) => a.id !== id && a.slug === finalSlug)) {
      finalSlug = `${base}-${counter++}`;
    }
  }
  const nextContent = updates.content !== undefined ? updates.content.trim() : existing.content;
  const updated: Article = {
    ...existing,
    title: nextTitle,
    slug: finalSlug,
    description:
      updates.description !== undefined ? updates.description.trim() : existing.description,
    content: nextContent,
    featuredImage:
      updates.featuredImage !== undefined ? updates.featuredImage.trim() : existing.featuredImage,
    imageCaption:
      updates.imageCaption !== undefined ? updates.imageCaption.trim() : existing.imageCaption,
    categorySlug: updates.categorySlug || existing.categorySlug,
    author: updates.author !== undefined ? updates.author.trim() : existing.author,
    publishedAt: updates.publishedAt || existing.publishedAt,
    updatedAt: new Date().toISOString(),
    readTimeMinutes: estimateReadTime(nextContent),
    status: updates.status === 'draft' ? 'draft' : updates.status === 'published' ? 'published' : existing.status,
    isTrending: updates.isTrending !== undefined ? Boolean(updates.isTrending) : existing.isTrending,
    isFeatured: updates.isFeatured !== undefined ? Boolean(updates.isFeatured) : existing.isFeatured,
    seoTitle: updates.seoTitle !== undefined ? updates.seoTitle.trim() : existing.seoTitle,
    seoDescription:
      updates.seoDescription !== undefined ? updates.seoDescription.trim() : existing.seoDescription,
    tags: Array.isArray(updates.tags)
      ? updates.tags.map((t) => String(t).trim()).filter(Boolean)
      : existing.tags,
  };
  db.articles[idx] = updated;
  saveDb(db);
  return updated;
}

export function deleteArticle(id: string): boolean {
  const db = loadDb();
  const next = db.articles.filter((a) => a.id !== id);
  if (next.length === db.articles.length) {
    return false;
  }
  db.articles = next;
  saveDb(db);
  return true;
}

export function getCategories(): Category[] {
  return loadDb().categories;
}

export function createCategory(input: { name: string; slug?: string; description?: string }): Category {
  const db = loadDb();
  const name = input.name.trim();
  const baseSlug = slugify(input.slug?.trim() || name) || `category-${Date.now()}`;
  let uniqueSlug = baseSlug;
  let counter = 2;
  while (db.categories.some((c) => c.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }
  const cat: Category = {
    id: `cat-${crypto.randomUUID().slice(0, 8)}`,
    name,
    slug: uniqueSlug,
    description: (input.description ?? '').trim(),
  };
  db.categories.push(cat);
  saveDb(db);
  return cat;
}

export function updateCategory(
  id: string,
  updates: { name?: string; description?: string },
): Category | null {
  const db = loadDb();
  const cat = db.categories.find((c) => c.id === id);
  if (!cat) {
    return null;
  }
  if (updates.name !== undefined && updates.name.trim()) {
    cat.name = updates.name.trim();
  }
  if (updates.description !== undefined) {
    cat.description = updates.description.trim();
  }
  saveDb(db);
  return cat;
}

export function deleteCategory(id: string): { ok: boolean; error?: string } {
  const db = loadDb();
  const target = db.categories.find((c) => c.id === id);
  if (!target) {
    return { ok: false, error: 'Category not found.' };
  }
  if (db.categories.length <= 1) {
    return { ok: false, error: 'At least one category must remain.' };
  }
  const fallback = db.categories.find((c) => c.id !== id)!;
  db.articles = db.articles.map((a) =>
    a.categorySlug === target.slug ? { ...a, categorySlug: fallback.slug } : a,
  );
  db.categories = db.categories.filter((c) => c.id !== id);
  saveDb(db);
  return { ok: true };
}

export function getAds(): AdPlacement[] {
  return loadDb().ads;
}

export function updateAdPlacement(
  id: AdPlacementId,
  updates: Partial<AdPlacement>,
): AdPlacement | null {
  const db = loadDb();
  const ad = db.ads.find((item) => item.id === id);
  if (!ad) {
    return null;
  }
  if (updates.enabled !== undefined) {
    ad.enabled = Boolean(updates.enabled);
  }
  if (updates.rawCode !== undefined) {
    ad.rawCode = updates.rawCode;
    const parsed = parseAdsterraSnippet(updates.rawCode);
    ad.scriptUrl = parsed.scriptUrl || normalizeSafeHttpUrl(updates.scriptUrl ?? '');
    ad.atOptionsKey = parsed.atOptionsKey || (updates.atOptionsKey ?? '').trim();
    ad.containerId = parsed.containerId || (updates.containerId ?? '').trim();
    if (parsed.width > 0) ad.width = parsed.width;
    if (parsed.height > 0) ad.height = parsed.height;
  } else {
    if (updates.scriptUrl !== undefined) {
      ad.scriptUrl = normalizeSafeHttpUrl(updates.scriptUrl);
    }
    if (updates.atOptionsKey !== undefined) {
      ad.atOptionsKey = updates.atOptionsKey.replace(/[^a-zA-Z0-9_-]/g, '');
    }
    if (updates.containerId !== undefined) {
      ad.containerId = updates.containerId.replace(/[^a-zA-Z0-9_-]/g, '');
    }
    if (updates.width !== undefined && Number.isFinite(updates.width)) {
      ad.width = Math.max(0, Math.min(1600, Number(updates.width)));
    }
    if (updates.height !== undefined && Number.isFinite(updates.height)) {
      ad.height = Math.max(0, Math.min(1200, Number(updates.height)));
    }
  }
  saveDb(db);
  return ad;
}

export function getSettings(): SiteSettings {
  return loadDb().settings;
}

export function updateSettings(updates: Partial<SiteSettings>): SiteSettings {
  const db = loadDb();
  db.settings = {
    ...db.settings,
    siteName: updates.siteName !== undefined ? updates.siteName.trim() || db.settings.siteName : db.settings.siteName,
    tagline: updates.tagline !== undefined ? updates.tagline.trim() : db.settings.tagline,
    siteDescription:
      updates.siteDescription !== undefined
        ? updates.siteDescription.trim()
        : db.settings.siteDescription,
    googleAnalyticsId:
      updates.googleAnalyticsId !== undefined
        ? updates.googleAnalyticsId.trim().replace(/[^a-zA-Z0-9-]/g, '')
        : db.settings.googleAnalyticsId,
    contactEmail:
      updates.contactEmail !== undefined ? updates.contactEmail.trim() : db.settings.contactEmail,
    twitterHandle:
      updates.twitterHandle !== undefined ? updates.twitterHandle.trim() : db.settings.twitterHandle,
    facebookUrl:
      updates.facebookUrl !== undefined
        ? normalizeSafeHttpUrl(updates.facebookUrl) || updates.facebookUrl.trim()
        : db.settings.facebookUrl,
    instagramUrl:
      updates.instagramUrl !== undefined
        ? normalizeSafeHttpUrl(updates.instagramUrl) || updates.instagramUrl.trim()
        : db.settings.instagramUrl,
    cookieConsentEnabled:
      updates.cookieConsentEnabled !== undefined
        ? Boolean(updates.cookieConsentEnabled)
        : db.settings.cookieConsentEnabled,
    cookieConsentText:
      updates.cookieConsentText !== undefined
        ? updates.cookieConsentText.trim()
        : db.settings.cookieConsentText,
    adsTxtContent:
      updates.adsTxtContent !== undefined ? updates.adsTxtContent : db.settings.adsTxtContent,
  };
  saveDb(db);
  return db.settings;
}

export function recordTrafficEvent(input: {
  articleSlug?: string;
  adSlotId?: AdPlacementId;
}): void {
  const db = loadDb();
  const today = new Date().toISOString().slice(0, 10);
  let todayPoint = db.dailyHistory.find((p) => p.date === today);
  if (!todayPoint) {
    todayPoint = { date: today, views: 0, adImpressions: 0 };
    db.dailyHistory.push(todayPoint);
    if (db.dailyHistory.length > 30) {
      db.dailyHistory = db.dailyHistory.slice(-30);
    }
  }

  if (input.adSlotId) {
    const ad = db.ads.find((a) => a.id === input.adSlotId);
    if (ad && ad.enabled) {
      ad.impressions += 1;
      todayPoint.adImpressions += 1;
    }
  } else {
    todayPoint.views += 1;
    if (input.articleSlug) {
      const article = db.articles.find((a) => a.slug === input.articleSlug);
      if (article) {
        article.views += 1;
      }
    }
  }
  saveDb(db);
}

export function addContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): ContactMessage {
  const db = loadDb();
  const msg: ContactMessage = {
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: input.email.trim(),
    subject: input.subject.trim(),
    message: input.message.trim(),
    createdAt: new Date().toISOString(),
    read: false,
  };
  db.messages.unshift(msg);
  saveDb(db);
  return msg;
}

export function getContactMessages(): ContactMessage[] {
  return loadDb().messages;
}

export function markContactMessageRead(id: string): boolean {
  const db = loadDb();
  const msg = db.messages.find((m) => m.id === id);
  if (!msg) return false;
  msg.read = true;
  saveDb(db);
  return true;
}

export function deleteContactMessage(id: string): boolean {
  const db = loadDb();
  const next = db.messages.filter((m) => m.id !== id);
  if (next.length === db.messages.length) return false;
  db.messages = next;
  saveDb(db);
  return true;
}

export function getAnalyticsSummary(): AdminAnalyticsSummary {
  const db = loadDb();
  const today = new Date().toISOString().slice(0, 10);
  const todayPoint = db.dailyHistory.find((p) => p.date === today);
  const totalHistoricalViews = db.dailyHistory.reduce((acc, p) => acc + p.views, 0);
  const totalArticleViews = db.articles.reduce((acc, a) => acc + a.views, 0);
  const totalAdImpressions = db.ads.reduce((acc, a) => acc + a.impressions, 0);

  return {
    totalViews: Math.max(totalHistoricalViews, totalArticleViews),
    todayViews: todayPoint?.views ?? 0,
    totalAdImpressions,
    publishedCount: db.articles.filter((a) => a.status === 'published').length,
    draftCount: db.articles.filter((a) => a.status === 'draft').length,
    unreadMessages: db.messages.filter((m) => !m.read).length,
    dailyHistory: db.dailyHistory,
    topArticles: [...db.articles]
      .sort((a, b) => b.views - a.views)
      .slice(0, 8)
      .map((a) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        categorySlug: a.categorySlug,
        views: a.views,
        publishedAt: a.publishedAt,
      })),
    categoryBreakdown: db.categories.map((cat) => {
      const catArticles = db.articles.filter((a) => a.categorySlug === cat.slug);
      return {
        slug: cat.slug,
        name: cat.name,
        articleCount: catArticles.length,
        totalViews: catArticles.reduce((sum, a) => sum + a.views, 0),
      };
    }),
  };
}

export function resetTrafficAnalytics(): AdminAnalyticsSummary {
  const db = loadDb();
  for (const article of db.articles) {
    article.views = 0;
  }
  for (const ad of db.ads) {
    ad.impressions = 0;
  }
  db.dailyHistory = buildRecentDays(14);
  saveDb(db);
  return getAnalyticsSummary();
}
