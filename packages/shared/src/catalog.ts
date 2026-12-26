import type { Category, Collection, Dept, Finish, Material, Option, Product, Shot, Studio, StudioId, Tone } from './types.ts';

// The opening catalogue. Prices, compositions and sizes are drafts for the business to confirm (see docs/before-selling.md).
// They are the starting point for the shop: prices and stock are edited in Admin once the API runs.

// --- sizes ----------------------------------------------------------------------------
const sizes = (labels: (string | number)[], euros: number): Option[] => labels.map((l) => ({ id: String(l).toLowerCase(), label: String(l), price: euros * 100 }));
const W = [34, 36, 38, 40, 42, 44], M = [46, 48, 50, 52, 54, 56], WS = [36, 37, 38, 39, 40, 41], MS = [40, 41, 42, 43, 44, 45], U = ['XS', 'S', 'M', 'L', 'XL'];
const one = (euros: number, label = 'One size'): Option[] => [{ id: 'one', label, price: euros * 100 }];

// --- fits, care ------------------------------------------------------------------------
const TRUE = 'True to size, in French sizes. Between two, take the larger.', BIG = 'Cut two sizes wide on purpose. Take your usual size, or one down for less volume.', CLOSE = 'Cut close. Take your usual size for a firm fit, one up for an easier one.', SHOE = 'True to size, in European sizes. Between two, take the larger.', UNI = 'Unisex sizing. If you usually wear women’s sizes, take one down.';
const DRY = 'Dry clean only. Hang on a shaped hanger, away from direct sun.', HIDE = 'Wipe with a soft dry cloth. Feed with neutral cream twice a year. Keep it off radiators.', GLOSS = 'Wipe with a damp cloth and dry at once. Hang it with space around it, because glossy surfaces stick to each other.', WASH = 'Wash cool, inside out. Dry flat, away from heat.', METAL = 'Put it on last and take it off first. Polish with a dry jewellery cloth.', SHOECARE = 'Brush clean, then wipe. Rest them for a day between wears, on trees if you have them.';

// --- shorthand -------------------------------------------------------------------------
const TONE: Record<Tone, string> = { Black: '#0b0b0d', Crimson: '#c8001e', White: '#f4f4f2', Silver: '#c3c6ca', Graphite: '#4a4c50', Burgundy: '#4d1220', Brown: '#43291e', Green: '#17302f' };
const shot = (s: string): Shot => { const [key = '', view = ''] = s.split('|'); return { key, view }; };
const only = (tone: Tone, name: string, ...shots: string[]): Finish[] => [{ id: tone.toLowerCase(), name, swatch: TONE[tone], tone, shots: shots.map(shot) }];
type Rest = Omit<Product, 'optionName' | 'dept' | 'category' | 'material' | 'id' | 'name' | 'released' | 'studio'>;
const make = (studio: StudioId, dept: Dept, category: Category, material: Material, id: string, name: string, released: string, rest: Rest): Product =>
  ({ studio, dept, category, material, id, name, released, ...rest, ...(rest.options.length > 1 ? { optionName: 'Size' } : {}) });

const PRODUCTS: Product[] = [
  // ---------------------------------------------------------------- objects drawn in our own studio
  make('object', 'all', 'bags', 'Patent', 'monolith-bag', 'Monolith bag', '2026-12', {
    line: 'A hard black block with a steel bar to carry it by.', limited: true, avant: true, drop: true, has3d: true, cut: 'Fixed',
    description: 'The bag is cut like the letters above our door: flat planes, one slanted edge, no visible seam. The lid closes along that slant with a magnet you feel more than hear. It stands up on its own, wherever you put it down.',
    options: one(2400), finishes: [
      { id: 'obsidian', name: 'Obsidian', swatch: '#0b0b0d', tone: 'Black', shots: ['monolith-obsidian-angle|at an angle', 'monolith-obsidian-front|from the front', 'monolith-obsidian-detail|the handle and slanted lid'].map(shot), model: { Shell: '#050506', Steel: '#c9ccd1', Slash: '#c8001e' } },
      { id: 'crimson', name: 'Crimson', swatch: '#c8001e', tone: 'Crimson', shots: ['monolith-crimson-angle|at an angle', 'monolith-crimson-front|from the front'].map(shot), model: { Shell: '#9a0014', Steel: '#c9ccd1', Slash: '#08080a' } },
      { id: 'steel', name: 'Brushed silver', swatch: '#b9bcc1', tone: 'Silver', shots: ['monolith-steel-angle|at an angle', 'monolith-steel-front|from the front'].map(shot), model: { Shell: '#a9acb1', Steel: '#202124', Slash: '#c8001e' } }],
    fit: 'Takes a phone, a card case, keys and a lipstick. 23 cm wide, 17 cm high, 8 cm deep.', details: [['Shell', 'Rigid, with a mirror lacquer'], ['Handle', 'Brushed steel bar'], ['Closure', 'Hidden magnet along the slant'], ['Lining', 'Black suede']], care: 'Wipe with a glasses cloth. Lacquer scratches, so keep it in its bag when you aren’t carrying it.', goesWith: ['officer-coat', 'visor', 'needle-boot'],
  }),
  make('object', 'all', 'accessories', 'Metal', 'visor', 'Visor', '2026-12', {
    line: 'One curved lens, ear to ear.', avant: true, has3d: true, cut: 'Fixed',
    description: 'A single mirrored shield with no frame around it. The arms are pressed from flat steel and meet the lens at a slant. You can see out very well. Nobody can see in.',
    options: one(540), finishes: [
      { id: 'chrome', name: 'Chrome', swatch: '#c3c6ca', tone: 'Silver', shots: ['visor-chrome-angle|at an angle', 'visor-chrome-front|from the front'].map(shot), model: { Lens: '#c9ccd2', Arm: '#b9bcc2' } },
      { id: 'crimson', name: 'Crimson mirror', swatch: '#c8001e', tone: 'Crimson', shots: ['visor-crimson-angle|at an angle', 'visor-crimson-front|from the front'].map(shot), model: { Lens: '#c40018', Arm: '#111114' } }],
    fit: 'One size. 142 mm across, with arms that can be bent a little.', details: [['Lens', 'One-piece mirrored shield'], ['Arms', 'Pressed steel'], ['Case', 'Hard, black']], care: 'Rinse, then dry with the cloth in the case. Never wipe the mirror dry.', goesWith: ['leather-overshirt', 'monolith-bag', 'ripple-cuff'],
  }),
  make('object', 'all', 'jewelry', 'Metal', 'ripple-cuff', 'Ripple cuff', '2026-12', {
    line: 'Metal that looks as if it hasn’t set yet.', has3d: true, cut: 'Fixed',
    description: 'A wide open cuff with a surface like disturbed water. No two sides reflect the room in the same way. It’s heavier than it looks, and that’s how you know it’s there.',
    options: one(480), finishes: [
      { id: 'chrome', name: 'Polished', swatch: '#c3c6ca', tone: 'Silver', shots: ['ripple-chrome-angle|standing', 'ripple-chrome-front|from the front'].map(shot), model: { Metal: '#cfd2d6' } },
      { id: 'black', name: 'Black', swatch: '#1a1a1d', tone: 'Black', shots: ['ripple-black-angle|standing', 'ripple-black-front|from the front'].map(shot), model: { Metal: '#1b1b1f' } }],
    fit: 'One size, for wrists of 15 to 18 cm. The gap opens slightly.', details: [['Metal', 'Solid, hand polished'], ['Width', '38 mm'], ['Opening', '26 mm']], care: METAL, goesWith: ['shard-ring', 'corset', 'visor'],
  }),
  make('object', 'all', 'jewelry', 'Metal', 'shard-ring', 'Shard ring', '2026-12', {
    line: 'A plain band until it breaks into points.', has3d: true, cut: 'Fixed',
    description: 'The band is smooth where your fingers touch and splinters on top into seven cut facets. It catches light the way broken glass does, without the consequences.',
    options: sizes([50, 52, 54, 56, 58, 60], 390), finishes: [
      { id: 'chrome', name: 'Polished', swatch: '#c3c6ca', tone: 'Silver', shots: ['shard-chrome-angle|at an angle', 'shard-chrome-front|from above'].map(shot), model: { Metal: '#cfd2d6' } },
      { id: 'black', name: 'Black', swatch: '#1a1a1d', tone: 'Black', shots: ['shard-black-angle|at an angle', 'shard-black-front|from above'].map(shot), model: { Metal: '#1b1b1f' } }],
    fit: 'French ring sizes. The band is wide, so take one up if you are between two.', details: [['Metal', 'Solid, hand polished'], ['Band', '6 mm'], ['Height', '11 mm at the tallest point']], care: METAL, goesWith: ['ripple-cuff', 'spine-collar', 'velvet-gloves'],
  }),
  make('object', 'all', 'jewelry', 'Metal', 'spine-collar', 'Spine collar', '2026-12', {
    line: 'Thirty-six links, copied from a backbone.', limited: true, avant: true, drop: true, has3d: true, cut: 'Fixed',
    description: 'Each link locks into the next, so the collar bends sideways and refuses to twist. Worn high it holds your chin up. Worn low it settles along the collarbone.',
    options: one(1450), finishes: [{ id: 'chrome', name: 'Polished', swatch: '#c3c6ca', tone: 'Silver', shots: ['spine-chrome-angle|at an angle', 'spine-chrome-front|from above', 'spine-chrome-detail|the links'].map(shot), model: { Metal: '#cfd2d6' } }],
    fit: 'One size, 41 cm around, with a hook that takes it out to 45 cm.', details: [['Metal', 'Thirty-six cast links'], ['Weight', '165 g'], ['Closure', 'Hook at the back']], care: METAL, goesWith: ['lacquer-dress', 'manta-jacket', 'ripple-cuff'],
  }),

  // ---------------------------------------------------------------- outerwear
  make('armour', 'women', 'outerwear', 'Patent', 'officer-coat', 'Officer coat', '2026-12', {
    line: 'Glossy black, a storm collar and a skirt that swings.', limited: true, avant: true, drop: true, cut: 'Oversized',
    description: 'Folded collar, folded sleeves, a hard belt and then a great deal of fabric. The coat is cut like a uniform to the waist and like a ball gown below it. It makes a sound when you walk.',
    options: sizes([34, 36, 38, 40, 42], 2900), finishes: only('Black', 'Black gloss', 'officer-1|worn, full length', 'officer-2|worn, with the skirt opened', 'officer-3|worn, turning', 'officer-4|the collar and belt'),
    fit: BIG, details: [['Outer', 'Coated cloth with a deep gloss'], ['Collar', 'Double, stands or folds'], ['Belt', 'Stiffened, square buckle'], ['Length', 'To the ankle']], care: GLOSS, goesWith: ['needle-boot', 'monolith-bag', 'velvet-gloves'],
  }),
  make('form', 'all', 'outerwear', 'Wool', 'manta-jacket', 'Manta jacket', '2026-12', {
    line: 'Arms down, a square. Arms up, a wing.', limited: true, avant: true, drop: true, cut: 'Oversized',
    description: 'One piece of dense wool, folded and seamed twice. There is no armhole in the usual sense, only the space where your arm decides to go. The high collar keeps the head separate from the shape below.',
    options: sizes(['S', 'M', 'L'], 1850), finishes: only('Black', 'Black', 'manta-1|worn, arms spread', 'manta-2|the collar and sleeve'),
    fit: UNI, details: [['Outer', 'Double-faced wool'], ['Construction', 'Folded from one panel'], ['Closure', 'Hidden snaps']], care: DRY, goesWith: ['mask-sunglasses', 'wide-set', 'spine-collar'],
  }),
  make('armour', 'women', 'outerwear', 'Leather', 'low-coat', 'Low coat', '2026-12', {
    line: 'Black leather, worn as if the pavement were a sofa.', cut: 'Oversized',
    description: 'A straight coat in soft leather that comes to mid-thigh and hangs open by default. It creases where you sit and forgives you when you stand up.',
    options: sizes(W, 2200), finishes: only('Black', 'Black', 'low-1|worn, seated on the street', 'low-2|the lapel and sleeve'),
    fit: BIG, details: [['Outer', 'Soft leather'], ['Front', 'Two buttons, usually open'], ['Length', 'Mid-thigh']], care: HIDE, goesWith: ['block-boot', 'tie-back-dress', 'bucket-tote'],
  }),
  make('form', 'women', 'outerwear', 'Cotton', 'signal-trench', 'Signal trench', '2026-12', {
    line: 'A classic trench in one very loud colour.', cut: 'Straight',
    description: 'Everything about this coat is traditional except that it’s crimson, all of it, down to the belt and buttons. Wear it over black and let it do the talking.',
    options: sizes(W, 1190), finishes: only('Crimson', 'Crimson', 'signal-1|worn, belted', 'signal-2|the belt and buckle'),
    fit: TRUE, details: [['Outer', 'Cotton gabardine'], ['Front', 'Double-breasted'], ['Belt', 'Covered buckle']], care: DRY, goesWith: ['nocturne-dress', 'stem-pump', 'arm-bag'],
  }),
  make('armour', 'women', 'outerwear', 'Leather', 'drift-trench', 'Drift trench', '2026-11', {
    line: 'Soft leather in a green so dark it passes for black.', cut: 'Oversized',
    description: 'Indoors it looks black. In daylight it turns the colour of deep water. The leather is thin enough to gather at the waist without fighting the belt.',
    options: sizes(W, 1950), finishes: only('Green', 'Deep green', 'drift-1|worn, from the side', 'drift-2|the sleeve and waist'),
    fit: BIG, details: [['Outer', 'Washed leather'], ['Collar', 'Wide, with a throat latch'], ['Length', 'Below the knee']], care: HIDE, goesWith: ['pool-dress', 'cutwork-boot', 'halfmoon-sunglasses'],
  }),
  make('armour', 'women', 'outerwear', 'Shearling', 'glacier-jacket', 'Glacier jacket', '2026-11', {
    line: 'Black outside, white inside, collar to the shoulders.', cut: 'Oversized',
    description: 'The collar is most of this jacket. Open, it frames your face in white. Closed, it takes over completely and you may have to turn your whole body to look at someone.',
    options: sizes([34, 36, 38, 40, 42], 1750), finishes: only('Black', 'Black and white', 'shearling-1|worn, open', 'shearling-2|the collar'),
    fit: BIG, details: [['Outer', 'Leather-look face'], ['Inner', 'Deep pile'], ['Cuffs', 'Turned back']], care: HIDE, goesWith: ['halfmoon-sunglasses', 'line-skirt', 'cutwork-boot'],
  }),
  make('armour', 'women', 'outerwear', 'Faux fur', 'pelt-jacket', 'Pelt jacket', '2026-11', {
    line: 'Cropped, quilted and absurdly soft.', cut: 'Oversized',
    description: 'Squares of dense black pile stitched into a short jacket with a high neck. It’s made to be worn with the plainest thing you own.',
    options: sizes(['XS', 'S', 'M', 'L'], 1150), finishes: only('Black', 'Blue-black', 'pelt-1|worn, from the front', 'pelt-2|the pile'),
    fit: 'Short and wide. Take your usual size.', details: [['Outer', 'Faux fur in squares'], ['Neck', 'High, hooks shut'], ['Length', 'To the hip']], care: DRY, goesWith: ['pleat-trouser', 'needle-boot', 'visor'],
  }),
  make('form', 'women', 'outerwear', 'Wool', 'gust-coat', 'Gust coat', '2026-12', {
    line: 'Tied at the waist, loose everywhere else.', avant: true, cut: 'Oversized',
    description: 'A coat for people who move. The skirt is cut on the bias so it lags half a second behind you. The tie is part of the front and can’t be lost.',
    options: sizes(W, 1290), finishes: only('Black', 'Black', 'gust-1|worn, in motion', 'gust-2|the tie and skirt'),
    fit: TRUE, details: [['Outer', 'Light wool'], ['Tie', 'Cut in one with the front'], ['Skirt', 'On the bias']], care: DRY, goesWith: ['needle-boot', 'halfmoon-sunglasses', 'ripple-cuff'],
  }),
  make('armour', 'women', 'outerwear', 'Leather', 'crumple-jacket', 'Crumple jacket', '2026-10', {
    line: 'Creased once, in the workshop, forever.', cut: 'Straight',
    description: 'The leather is wetted, crushed by hand and dried that way. The creases stay. After a few weeks your own join them.',
    options: sizes(W, 980), finishes: only('Black', 'Black', 'crumple-1|worn, collar up', 'crumple-2|the crushed leather'),
    fit: TRUE, details: [['Outer', 'Hand-crushed leather'], ['Collar', 'Pointed, stays up'], ['Lining', 'Smooth']], care: HIDE, goesWith: ['ear-line', 'line-skirt', 'stem-pump'],
  }),
  make('armour', 'women', 'outerwear', 'Leather', 'interval-coat', 'Interval coat', '2026-12', {
    line: 'Wide leather lapels over a shirt and tie.', avant: true, cut: 'Oversized',
    description: 'Dropped shoulders and lapels as broad as a hand. It’s borrowed from a detective who never gave it back, then made two sizes larger.',
    options: sizes(W, 1690), finishes: only('Black', 'Black', 'interval-1|worn, over a shirt and tie', 'interval-2|the lapels'),
    fit: BIG, details: [['Outer', 'Polished leather'], ['Lapels', '14 cm wide'], ['Front', 'Double-breasted']], care: HIDE, goesWith: ['column-skirt', 'velvet-gloves', 'stem-pump'],
  }),
  make('signal', 'all', 'outerwear', 'Nylon', 'transit-trench', 'Transit trench', '2026-12', {
    line: 'A trench with room for another trench inside.', cut: 'Oversized',
    description: 'Light, crisp and almost to the floor. It folds into its own pocket. The belt runs through the coat, so from behind there is no belt at all.',
    options: sizes(['S', 'M', 'L'], 1090), finishes: only('Black', 'Black', 'transit-1|worn, with sunglasses', 'transit-2|the collar and belt'),
    fit: UNI, details: [['Outer', 'Dry, water-resistant nylon'], ['Belt', 'Threaded through the lining'], ['Packs', 'Into the left pocket']], care: WASH, goesWith: ['mask-sunglasses', 'shadow-hoodie', 'cutwork-boot'],
  }),
  make('form', 'men', 'outerwear', 'Wool', 'warden-coat', 'Warden coat', '2026-11', {
    line: 'A wool coat with a hood where the collar should be.', cut: 'Straight',
    description: 'Dense dark wool, two deep pockets and a hood that lies flat as a shawl until it rains. The buttons are hidden, so there’s nothing to catch and nothing to look at.',
    options: sizes(M, 980), finishes: only('Black', 'Black', 'warden-1|worn, against a steel wall', 'warden-2|the hood and front'),
    fit: TRUE, details: [['Outer', 'Dense wool'], ['Hood', 'Lies as a shawl collar'], ['Front', 'Hidden buttons']], care: DRY, goesWith: ['mock-neck', 'pleat-trouser', 'quiet-loafer'],
  }),
  make('form', 'men', 'outerwear', 'Wool', 'night-ulster', 'Night ulster', '2026-12', {
    line: 'A long grey coat for the hours without colour.', cut: 'Oversized',
    description: 'Charcoal herringbone, wide sleeves and lapels that close over the throat. It looks its best under street lamps, because that’s where it will be worn.',
    options: sizes(M, 1650), finishes: only('Graphite', 'Charcoal', 'ulster-1|worn, at night', 'ulster-2|the lapels'),
    fit: BIG, details: [['Outer', 'Brushed wool herringbone'], ['Front', 'Double-breasted'], ['Length', 'Mid-calf']], care: DRY, goesWith: ['mock-neck', 'visor', 'quiet-loafer'],
  }),
  make('armour', 'men', 'outerwear', 'Leather', 'scale-jacket', 'Scale jacket', '2026-12', {
    line: 'Embossed leather, dark as strong coffee.', limited: true, cut: 'Close',
    description: 'A plain zip jacket in a leather that is anything but plain. The scales are pressed deep enough to feel through gloves, then polished only on their edges.',
    options: sizes(M, 2400), finishes: only('Brown', 'Black-brown', 'scale-1|worn, zipped', 'scale-2|the embossed leather'),
    fit: CLOSE, details: [['Outer', 'Scale-embossed leather'], ['Closure', 'Two-way steel zip'], ['Collar', 'Stands 6 cm']], care: HIDE, goesWith: ['visor', 'pleat-trouser', 'quiet-loafer'],
  }),
  make('form', 'men', 'outerwear', 'Cotton', 'half-trench', 'Half trench', '2026-11', {
    line: 'A trench coat, stopped early.', cut: 'Straight',
    description: 'All of the hardware and half of the length. It sits just above the knee and closes with a belt that has seen some use. Good on a bicycle.',
    options: sizes(M, 1150), finishes: only('Black', 'Black', 'half-1|worn, belted', 'half-2|the collar and belt'),
    fit: TRUE, details: [['Outer', 'Cotton gabardine'], ['Belt', 'Leather-covered buckle'], ['Length', 'Above the knee']], care: DRY, goesWith: ['pleat-trouser', 'mock-neck', 'arm-bag'],
  }),
  make('armour', 'men', 'outerwear', 'Leather', 'hide-jacket', 'Hide jacket', '2026-10', {
    line: 'A black leather jacket. That’s all, and it’s enough.', cut: 'Straight',
    description: 'No straps, no studs, no story. Thick leather, a clean front and ribbing that holds its shape. It takes a year to get good and about twenty to wear out.',
    options: sizes(M, 1350), finishes: only('Black', 'Black', 'hide-1|worn, by a window', 'hide-2|worn, zipped up'),
    fit: TRUE, details: [['Outer', 'Full-grain leather'], ['Cuffs', 'Wool rib'], ['Pockets', 'Two out, one in']], care: HIDE, goesWith: ['shadow-hoodie', 'pleat-trouser', 'visor'],
  }),

  // ---------------------------------------------------------------- dresses
  make('form', 'women', 'dresses', 'Satin', 'arterial-gown', 'Arterial gown', '2026-12', {
    line: 'Crimson satin with nothing to hide behind.', limited: true, cut: 'Close',
    description: 'A deep neckline, a gathered waist and a full skirt with a slit on one side. Hold a corner of it when you turn. That is what all the extra satin is for.',
    options: sizes([34, 36, 38, 40, 42], 3400), finishes: only('Crimson', 'Crimson', 'arterial-1|worn, with the skirt lifted', 'arterial-2|the neckline and waist'),
    fit: 'Fitted to the waist, full below. Take your usual size.', details: [['Fabric', 'Heavy satin, lined'], ['Skirt', 'Full circle, one slit'], ['Length', 'To the floor']], care: DRY, goesWith: ['shard-ring', 'stem-pump', 'monolith-bag'],
  }),
  make('form', 'women', 'dresses', 'Satin', 'ruff-gown', 'Ruff gown', '2026-12', {
    line: 'Fitted from knee to shoulder, then it erupts.', limited: true, avant: true, cut: 'Close',
    description: 'A narrow crimson column with two stiff ruffles standing out from the back like wings. From the front you’d never guess.',
    options: sizes([34, 36, 38, 40, 42], 2900), finishes: only('Crimson', 'Crimson', 'ruff-1|worn, from behind', 'ruff-2|the ruffled shoulders'),
    fit: CLOSE, details: [['Fabric', 'Textured satin'], ['Ruffles', 'Wired at the edge'], ['Length', 'To the floor']], care: DRY, goesWith: ['ear-line', 'stem-pump', 'velvet-gloves'],
  }),
  make('form', 'women', 'dresses', 'Jersey', 'lattice-dress', 'Lattice dress', '2026-12', {
    line: 'Laced open along one hip.', avant: true, cut: 'Close',
    description: 'Soft ribbed jersey pulled together by a single long cord. Loosen it and the dress grows. Tighten it and the lattice closes. Most evenings end somewhere in between.',
    options: sizes(['XS', 'S', 'M', 'L'], 1250), finishes: only('White', 'Bone', 'lattice-1|worn, from the side', 'lattice-2|the lacing'),
    fit: 'The lacing takes in or lets out about a size.', details: [['Fabric', 'Ribbed jersey'], ['Side', 'Corded, hip to thigh'], ['Length', 'To the ankle, one side open']], care: WASH, goesWith: ['ripple-cuff', 'needle-boot', 'low-coat'],
  }),
  make('form', 'women', 'dresses', 'Cotton', 'bolt-dress', 'Bolt dress', '2026-12', {
    line: 'Square neck, sharp sleeves, short skirt.', cut: 'Close',
    description: 'A small dress with a lot of engineering in it. The sleeves are pleated into a point at the shoulder and the front is a row of covered buttons, all of which work.',
    options: sizes(W, 720), finishes: only('Brown', 'Black-brown', 'bolt-1|worn, arms folded', 'bolt-2|worn, full length', 'bolt-3|the neckline and buttons'),
    fit: CLOSE, details: [['Fabric', 'Firm cotton with stretch'], ['Sleeves', 'Pleated to a point'], ['Length', 'Above the knee']], care: DRY, goesWith: ['stem-pump', 'shard-ring', 'signal-trench'],
  }),
  make('form', 'women', 'dresses', 'Patent', 'lacquer-dress', 'Lacquer dress', '2026-12', {
    line: 'High-gloss black, gathered into a bubble.', avant: true, limited: true, cut: 'Close',
    description: 'Fitted at the top, then a skirt that holds air. The surface is so glossy that it picks up the colour of whatever room it’s in. We suggest a red one.',
    options: sizes([34, 36, 38, 40], 1450), finishes: only('Black', 'Black gloss', 'lacquer-1|worn, against crimson', 'lacquer-2|the skirt'),
    fit: CLOSE, details: [['Fabric', 'Lacquered cloth, cotton inside'], ['Skirt', 'Gathered under at the hem'], ['Straps', 'Thin, adjustable']], care: GLOSS, goesWith: ['spine-collar', 'stem-pump', 'officer-coat'],
  }),
  make('form', 'women', 'dresses', 'Satin', 'nocturne-dress', 'Nocturne dress', '2026-11', {
    line: 'Black satin, thin straps, a hem that never sits still.', cut: 'Straight',
    description: 'It hangs from two narrow straps and widens all the way down. Good for stairs, dance floors and walking away.',
    options: sizes(W, 890), finishes: only('Black', 'Black', 'nocturne-1|worn, full length', 'nocturne-2|the straps and waist'),
    fit: TRUE, details: [['Fabric', 'Satin, cut on the bias'], ['Straps', 'Adjustable'], ['Length', 'Below the calf']], care: DRY, goesWith: ['stem-pump', 'signal-trench', 'shard-ring'],
  }),
  make('form', 'women', 'dresses', 'Satin', 'mercury-slip', 'Mercury slip', '2026-12', {
    line: 'A slip dress the colour of wet slate.', cut: 'Straight',
    description: 'Heavy, cool satin that falls like something poured. Wear it alone or under a black coat worn off the shoulders.',
    options: sizes(W, 940), finishes: only('Graphite', 'Slate', 'mercury-1|worn, with a coat', 'mercury-2|the neckline'),
    fit: TRUE, details: [['Fabric', 'Heavy satin'], ['Neck', 'A shallow V'], ['Length', 'To the floor']], care: DRY, goesWith: ['gust-coat', 'needle-boot', 'ear-line'],
  }),
  make('form', 'women', 'dresses', 'Jersey', 'flare-dress', 'Flare dress', '2026-12', {
    line: 'One long red line, gathered end to end.', cut: 'Close',
    description: 'The jersey is twice the length of the dress and pushed down until it fits. That’s where all the folds come from. It asks for black gloves.',
    options: sizes(['XS', 'S', 'M', 'L'], 980), finishes: only('Crimson', 'Signal red', 'flare-1|worn, with black gloves', 'flare-2|the gathers'),
    fit: CLOSE, details: [['Fabric', 'Fine jersey, gathered'], ['Lining', 'Smooth jersey'], ['Length', 'Below the knee']], care: WASH, goesWith: ['velvet-gloves', 'stem-pump', 'crumple-jacket'],
  }),
  make('form', 'women', 'dresses', 'Jersey', 'tie-back-dress', 'Tie-back dress', '2026-10', {
    line: 'Plain in front. A knot and bare skin behind.', cut: 'Close',
    description: 'Two cords cross the back and tie at the hip, and that is what holds the whole thing up. It holds when you dance.',
    options: sizes(['XS', 'S', 'M', 'L'], 690), finishes: only('Black', 'Black', 'tieback-1|worn, from the side', 'tieback-2|the ties'),
    fit: CLOSE, details: [['Fabric', 'Matte jersey'], ['Back', 'Open, corded'], ['Length', 'To the knee']], care: WASH, goesWith: ['low-coat', 'stem-pump', 'ripple-cuff'],
  }),
  make('form', 'women', 'dresses', 'Satin', 'pool-dress', 'Pool dress', '2026-10', {
    line: 'It gathers around your feet when you sit.', cut: 'Straight',
    description: 'A long black dress with more length than it needs. Standing, it just clears the floor. Sitting, it spreads into a dark circle and stays there until you leave.',
    options: sizes(W, 860), finishes: only('Black', 'Black', 'pool-1|worn, seated', 'pool-2|the drape'),
    fit: TRUE, details: [['Fabric', 'Matte satin'], ['Straps', 'Thin, fixed'], ['Length', 'To the floor']], care: DRY, goesWith: ['drift-trench', 'ear-line', 'arm-bag'],
  }),

  // ---------------------------------------------------------------- tailoring
  make('form', 'women', 'tailoring', 'Wool', 'long-blazer', 'Long blazer', '2026-12', {
    line: 'A blazer that forgot to stop.', cut: 'Oversized',
    description: 'Single-breasted, unlined and long enough to count as a coat. Push the sleeves up. They were made to be pushed up.',
    options: sizes(W, 1090), finishes: only('Black', 'Black', 'long-1|worn, with wide trousers', 'long-2|the shoulders and lapel'),
    fit: BIG, details: [['Fabric', 'Dry wool twill'], ['Lining', 'None, with bound seams'], ['Length', 'Mid-thigh']], care: DRY, goesWith: ['column-skirt', 'arm-bag', 'cutwork-boot'],
  }),
  make('form', 'women', 'tailoring', 'Wool', 'wide-blazer', 'Wide blazer', '2026-11', {
    line: 'Built on a man’s block, then moved to a woman’s.', cut: 'Oversized',
    description: 'The shoulder is square, the sleeve is full and the pocket sits low, where your hand actually ends up. Over a white T-shirt it needs nothing else.',
    options: sizes(W, 1050), finishes: only('Black', 'Black', 'wide-1|worn, with a small bag', 'wide-2|the shoulder'),
    fit: BIG, details: [['Fabric', 'Wool with a dry hand'], ['Shoulder', 'Padded and square'], ['Buttons', 'Two, horn']], care: DRY, goesWith: ['croc-mini', 'line-skirt', 'needle-boot'],
  }),
  make('armour', 'women', 'tailoring', 'Metal', 'chrome-suit', 'Chrome suit', '2026-12', {
    line: 'Shirt and trousers, dipped in light.', limited: true, avant: true, cut: 'Straight',
    description: 'A metal-coated cloth cut like the simplest suit in the shop. It takes the colour of every lamp it passes. In the dark it all but disappears.',
    options: sizes([34, 36, 38, 40, 42], 1980), finishes: only('Silver', 'Liquid metal', 'chrome-1|worn, under coloured light', 'chrome-2|the shirt'),
    fit: TRUE, details: [['Fabric', 'Metal-coated cloth'], ['Shirt', 'Hidden buttons'], ['Trousers', 'Straight, high waist']], care: GLOSS, goesWith: ['visor', 'needle-boot', 'shard-ring'],
  }),
  make('form', 'men', 'tailoring', 'Satin', 'red-room-jacket', 'Red Room jacket', '2026-12', {
    line: 'A dinner jacket for the other side of midnight.', cut: 'Close',
    description: 'Black satin with a slim lapel and one button. We cut it for standing against red walls, which is where people in it tend to end up.',
    options: sizes(M, 1250), finishes: only('Black', 'Black', 'redroom-1|worn, full length', 'redroom-2|the lapel'),
    fit: CLOSE, details: [['Fabric', 'Matte satin'], ['Front', 'One button'], ['Lining', 'Crimson']], care: DRY, goesWith: ['mock-neck', 'quiet-loafer', 'pleat-trouser'],
  }),
  make('form', 'men', 'tailoring', 'Wool', 'static-suit', 'Static suit', '2026-12', {
    line: 'Soft shoulder, straight leg, no shirt required.', cut: 'Straight',
    description: 'A black suit with the stiffness taken out. The jacket weighs less than a jumper and the trousers have a drawstring that nobody will know about.',
    options: sizes(M, 1390), finishes: only('Black', 'Black', 'static-1|worn, head back', 'static-2|the jacket'),
    fit: TRUE, details: [['Fabric', 'Crease-resistant wool'], ['Jacket', 'Unpadded'], ['Trousers', 'Hidden drawstring']], care: DRY, goesWith: ['mock-neck', 'quiet-loafer', 'visor'],
  }),
  make('form', 'men', 'tailoring', 'Wool', 'plain-suit', 'Plain suit', '2026-10', {
    line: 'Black suit, black shirt, no discussion.', cut: 'Close',
    description: 'The suit you’ll own the longest. Narrow, clean and pressed flat at the edges. Buy it once and have it taken in or let out as life goes on.',
    options: sizes(M, 1290), finishes: only('Black', 'Black', 'plain-1|worn, walking', 'plain-2|the jacket'),
    fit: CLOSE, details: [['Fabric', 'Smooth wool'], ['Seams', 'Wide, for altering'], ['Front', 'Two buttons']], care: DRY, goesWith: ['visor', 'quiet-loafer', 'half-trench'],
  }),
  make('form', 'men', 'tailoring', 'Wool', 'wide-set', 'Wide set', '2026-12', {
    line: 'Overshirt and trousers, both far too big, exactly right.', avant: true, cut: 'Oversized',
    description: 'A matching set in dry black wool. The trousers break twice over the shoe and the overshirt hangs open like a stage curtain.',
    options: sizes(['S', 'M', 'L', 'XL'], 1180), finishes: only('Black', 'Black', 'set-1|worn, against a wall', 'set-2|the overshirt'),
    fit: BIG, details: [['Fabric', 'Dry wool'], ['Overshirt', 'Hidden snaps'], ['Trousers', 'Two pleats, 28 cm hem']], care: DRY, goesWith: ['manta-jacket', 'quiet-loafer', 'ripple-cuff'],
  }),
  make('form', 'men', 'tailoring', 'Wool', 'pleat-trouser', 'Deep-pleat trousers', '2026-11', {
    line: 'Four pleats and room to lunge.', cut: 'Oversized',
    description: 'High at the waist, enormous through the leg and narrow again at the ankle. They hold their shape in a way that looks like architecture until you run for a train.',
    options: sizes(M, 490), finishes: only('Graphite', 'Stone grey', 'pleat-1|worn, in a lunge', 'pleat-2|the pleats'),
    fit: BIG, details: [['Fabric', 'Wool flannel'], ['Waist', 'High, side tabs'], ['Leg', 'Tapered, turned up']], care: DRY, goesWith: ['hide-jacket', 'mock-neck', 'half-trench'],
  }),

  // ---------------------------------------------------------------- tops and skirts
  make('armour', 'women', 'separates', 'Leather', 'corset', 'Plate corset', '2026-12', {
    line: 'Moulded leather with a chain at the waist.', avant: true, cut: 'Close',
    description: 'Nine panels, shaped over a form and joined with flat seams. It holds you up without holding you in. The chain comes off and works as a necklace.',
    options: sizes([34, 36, 38, 40, 42], 890), finishes: only('Black', 'Black gloss', 'corset-1|worn, with a printed coat', 'corset-2|the panels and chain'),
    fit: CLOSE, details: [['Outer', 'Moulded leather'], ['Panels', 'Nine, flat seamed'], ['Back', 'Laced']], care: HIDE, goesWith: ['line-skirt', 'ripple-cuff', 'interval-coat'],
  }),
  make('armour', 'women', 'separates', 'Patent', 'liquid-top', 'Liquid top', '2026-12', {
    line: 'Glossy black that drapes like oil.', limited: true, avant: true, cut: 'Straight',
    description: 'A cowl neck in a fabric that should be stiff and isn’t. It slides, catches the light and settles somewhere new each time you move. Pictured with long gloves, which we recommend.',
    options: sizes(['XS', 'S', 'M', 'L'], 680), finishes: only('Black', 'Black gloss', 'liquid-1|worn, with long gloves', 'liquid-2|the drape'),
    fit: 'Loose at the front, tied behind. Take your usual size.', details: [['Fabric', 'Coated jersey'], ['Neck', 'Deep cowl'], ['Back', 'Two ties']], care: GLOSS, goesWith: ['velvet-gloves', 'line-skirt', 'spine-collar'],
  }),
  make('armour', 'women', 'separates', 'Leather', 'line-skirt', 'Line skirt', '2026-11', {
    line: 'Leather from the waist to the calf, cut in one line.', cut: 'Close',
    description: 'The seams run diagonally around the body, so the skirt follows you instead of the other way round. A long zip at the back decides how fast you can walk.',
    options: sizes(W, 760), finishes: only('Black', 'Black', 'line-1|worn, from the side', 'line-2|the waist'),
    fit: CLOSE, details: [['Outer', 'Soft leather'], ['Seams', 'Diagonal'], ['Back', 'Two-way zip']], care: HIDE, goesWith: ['corset', 'needle-boot', 'crumple-jacket'],
  }),
  make('form', 'women', 'separates', 'Cotton', 'column-skirt', 'Column skirt', '2026-11', {
    line: 'Floor-length, pleated, open in front.', cut: 'Straight',
    description: 'It’s built like a pair of men’s trousers, with pleats, pockets and belt loops, and then becomes a skirt. The slit begins where you’d want it to.',
    options: sizes(W, 590), finishes: only('Black', 'Ink', 'column-1|worn, with a shirt and tie', 'column-2|the pleats and slit'),
    fit: TRUE, details: [['Fabric', 'Cotton twill'], ['Waist', 'High, belt loops'], ['Length', 'To the floor']], care: WASH, goesWith: ['interval-coat', 'stem-pump', 'long-blazer'],
  }),
  make('form', 'men', 'separates', 'Jersey', 'mock-neck', 'Mock neck', '2026-12', {
    line: 'The black top under everything else.', cut: 'Close',
    description: 'Fine, dense jersey with a collar that stands without folding. We make it because we needed it ourselves.',
    options: sizes(['S', 'M', 'L', 'XL'], 280), finishes: only('Black', 'Black', 'mock-1|worn, under red light', 'mock-2|the sleeve'),
    fit: CLOSE, details: [['Fabric', 'Dense cotton jersey'], ['Neck', '5 cm, stands alone'], ['Cuffs', 'Thumb seam']], care: WASH, goesWith: ['static-suit', 'night-ulster', 'pleat-trouser'],
  }),
  make('armour', 'men', 'separates', 'Leather', 'leather-overshirt', 'Leather overshirt', '2026-12', {
    line: 'Leather thin enough to button like cotton.', cut: 'Oversized',
    description: 'It has a shirt collar, a shirt placket and a shirt’s good manners. The leather is shaved to half a millimetre, so it drapes from the shoulder instead of standing up.',
    options: sizes(['S', 'M', 'L', 'XL'], 1290), finishes: only('Black', 'Black', 'overshirt-1|worn, with amber lenses', 'overshirt-2|worn, from the side'),
    fit: BIG, details: [['Outer', 'Half-millimetre leather'], ['Front', 'Hidden placket'], ['Shoulder', 'Dropped']], care: HIDE, goesWith: ['amber-rounds', 'wide-set', 'ripple-cuff'],
  }),

  // ---------------------------------------------------------------- streetwear
  make('signal', 'women', 'streetwear', 'Patent', 'gloss-bomber', 'Gloss bomber', '2026-12', {
    line: 'A red so wet you’ll check your hands.', cut: 'Oversized',
    description: 'Short, puffed and lacquered from collar to cuff. It creases loudly and shines in photographs whether or not you want it to.',
    options: sizes(U, 690), finishes: only('Crimson', 'Crimson gloss', 'gloss-1|worn, half zipped', 'gloss-2|the lacquered surface'),
    fit: UNI, details: [['Outer', 'Lacquered cloth'], ['Lining', 'Black mesh'], ['Closure', 'Steel zip']], care: GLOSS, goesWith: ['visor', 'line-skirt', 'shadow-hoodie'],
  }),
  make('signal', 'men', 'streetwear', 'Nylon', 'office-bomber', 'Office bomber', '2026-12', {
    line: 'For wearing over a shirt and tie, badly.', cut: 'Oversized',
    description: 'Dark burgundy nylon with a full sleeve and a short body. It makes the shirt under it look accidental, and that’s the idea.',
    options: sizes(U, 790), finishes: only('Burgundy', 'Burgundy', 'tie-1|worn, over a shirt and tie', 'tie-2|the collar and pocket'),
    fit: UNI, details: [['Outer', 'Matte nylon'], ['Body', 'Cropped at the belt'], ['Sleeve pocket', 'Zipped']], care: WASH, goesWith: ['pleat-trouser', 'quiet-loafer', 'amber-rounds'],
  }),
  make('signal', 'women', 'streetwear', 'Nylon', 'alley-bomber', 'Alley bomber', '2026-10', {
    line: 'The small one, for fast streets.', cut: 'Straight',
    description: 'Neat, light and black, with a crimson lining that only shows when the wind or you decide. It rolls up into a coat pocket.',
    options: sizes(U, 520), finishes: only('Black', 'Black', 'alley-1|worn, on a side street', 'alley-2|the front'),
    fit: UNI, details: [['Outer', 'Light nylon'], ['Lining', 'Crimson'], ['Closure', 'Two-way zip']], care: WASH, goesWith: ['shadow-hoodie', 'croc-mini', 'halfmoon-sunglasses'],
  }),
  make('signal', 'all', 'streetwear', 'Cotton', 'shadow-hoodie', 'Shadow hoodie', '2026-12', {
    line: 'The hood is deep enough to disappear in.', cut: 'Oversized',
    description: 'Five hundred grams of brushed cotton to the square metre and a hood cut in three panels, so it falls forward and stays there. No logo. You’ll know.',
    options: sizes(U, 320), finishes: only('Black', 'Black', 'shadow-1|worn, hood up over a cap', 'shadow-2|worn, hood up'),
    fit: UNI, details: [['Fabric', 'Brushed cotton, 500 g/m²'], ['Hood', 'Three panels'], ['Cords', 'None']], care: WASH, goesWith: ['hide-jacket', 'transit-trench', 'vesper-shell'],
  }),
  make('signal', 'all', 'streetwear', 'Cotton', 'alarm-hoodie', 'Alarm hoodie', '2026-12', {
    line: 'The same hoodie, set off.', limited: true, drop: true, cut: 'Oversized',
    description: 'Our heaviest hoodie, dyed after sewing so that the seams come out a shade darker. It’s the only bright thing in most of the places it goes.',
    options: sizes(U, 340), finishes: only('Crimson', 'Crimson', 'alarm-1|worn, hood up'),
    fit: UNI, details: [['Fabric', 'Brushed cotton, 500 g/m²'], ['Dye', 'Garment dyed'], ['Pocket', 'One, in front']], care: WASH, goesWith: ['vesper-shell', 'visor', 'pleat-trouser'],
  }),
  make('signal', 'men', 'streetwear', 'Nylon', 'vesper-shell', 'Vesper shell', '2026-12', {
    line: 'A dark shell with room for a cap under the hood.', avant: true, cut: 'Straight',
    description: 'Bonded cloth that keeps its folds, a zip that runs to the chin and a hood shaped around a peak. Up close it’s a well-made jacket. From across the street it’s an outline.',
    options: sizes(U, 780), finishes: only('Black', 'Black', 'vesper-1|worn, hood up', 'vesper-2|the hood'),
    fit: UNI, details: [['Outer', 'Bonded nylon'], ['Hood', 'Shaped around a peak'], ['Closure', 'Zips to the chin']], care: WASH, goesWith: ['shadow-hoodie', 'visor', 'pleat-trouser'],
  }),
  make('signal', 'men', 'streetwear', 'Cotton', 'dusk-hoodie', 'Dusk hoodie', '2026-10', {
    line: 'Washed until it looks ten years old.', cut: 'Straight',
    description: 'Faded charcoal, soft at the elbows from the first day. The neck is wide enough to wear over a collar.',
    options: sizes(U, 290), finishes: only('Graphite', 'Washed charcoal', 'dusk-1|worn, at sunset', 'dusk-2|the washed cotton'),
    fit: UNI, details: [['Fabric', 'Loopback cotton'], ['Wash', 'Stone washed'], ['Neck', 'Wide rib']], care: WASH, goesWith: ['hide-jacket', 'pleat-trouser', 'visor'],
  }),

  // ---------------------------------------------------------------- footwear
  make('object', 'women', 'footwear', 'Leather', 'needle-boot', 'Needle boot', '2026-12', {
    line: 'Black, pointed, 10 cm off the ground.', cut: 'Close',
    description: 'An ankle boot with nothing on it that doesn’t need to be there. The zip is on the inside, the seam is at the back, and the heel is steel under the leather.',
    options: sizes(WS, 790), finishes: only('Black', 'Black', 'needle-1|from the side'),
    fit: SHOE, details: [['Upper', 'Smooth leather'], ['Heel', '10 cm, steel core'], ['Closure', 'Inside zip']], care: SHOECARE, goesWith: ['line-skirt', 'low-coat', 'mercury-slip'],
  }),
  make('object', 'women', 'footwear', 'Leather', 'stalk-boot', 'Stalk boot', '2026-11', {
    line: 'Tall, glossy and the colour of dried wine.', cut: 'Close',
    description: 'The shaft follows the calf and the heel is solid enough for cobbles. Worn here with something red and in a hurry.',
    options: sizes(WS, 860), finishes: only('Burgundy', 'Dark plum', 'stalk-1|worn, crossing a street'),
    fit: SHOE, details: [['Upper', 'Polished leather'], ['Heel', '8 cm, stacked'], ['Shaft', 'Fitted, to mid-calf']], care: SHOECARE, goesWith: ['nocturne-dress', 'drift-trench', 'signal-trench'],
  }),
  make('object', 'women', 'footwear', 'Leather', 'cutwork-boot', 'Cutwork boot', '2026-10', {
    line: 'Punched, pointed and good for a whole day.', cut: 'Close',
    description: 'Woven strips let into the side of a low black boot, with a heel you can forget about. This is the pair that goes home on your feet.',
    options: sizes(WS, 620), finishes: only('Black', 'Black', 'cut-1|worn, on gravel'),
    fit: SHOE, details: [['Upper', 'Leather with woven panels'], ['Heel', '6 cm'], ['Closure', 'Back zip']], care: SHOECARE, goesWith: ['long-blazer', 'transit-trench', 'column-skirt'],
  }),
  make('object', 'women', 'footwear', 'Leather', 'block-boot', 'Block boot', '2026-12', {
    line: 'A square toe on a heel you could build on.', cut: 'Close',
    description: 'A calf-high boot with a wide, squared heel in pale wood. It’s steady on kerbs, stairs and grating, and it sounds like you mean it.',
    options: sizes(WS, 740), finishes: only('Black', 'Black', 'block-1|worn, on tarmac'),
    fit: SHOE, details: [['Upper', 'Smooth leather'], ['Heel', '8 cm, squared'], ['Closure', 'Inside zip']], care: SHOECARE, goesWith: ['low-coat', 'long-blazer', 'column-skirt'],
  }),
  make('object', 'women', 'footwear', 'Leather', 'stem-pump', 'Stem pump', '2026-12', {
    line: 'The straight answer to most evenings.', cut: 'Close',
    description: 'Black pumps with a sharp toe and a heel like a pencil. The best part is the curve under the arch, and nobody will ever see it.',
    options: sizes(WS, 690), finishes: only('Black', 'Black', 'stem-1|worn, from the side', 'stem-2|worn, with black tights'),
    fit: SHOE, details: [['Upper', 'Smooth leather'], ['Heel', '10 cm'], ['Lining', 'Crimson leather']], care: SHOECARE, goesWith: ['arterial-gown', 'bolt-dress', 'nocturne-dress'],
  }),
  make('object', 'men', 'footwear', 'Leather', 'quiet-loafer', 'Quiet loafer', '2026-12', {
    line: 'Black suede. No tassels, no opinions.', cut: 'Close',
    description: 'A low, narrow loafer in deep black suede with a thin leather sole. It finishes a suit without asking for any of the credit.',
    options: sizes(MS, 690), finishes: only('Black', 'Black', 'loafer-1|worn, from the side'),
    fit: SHOE, details: [['Upper', 'Suede'], ['Sole', 'Leather, stitched'], ['Lining', 'Crimson leather']], care: 'Brush with a suede brush. Keep them dry.', goesWith: ['red-room-jacket', 'static-suit', 'plain-suit'],
  }),

  // ---------------------------------------------------------------- bags
  make('object', 'all', 'bags', 'Leather', 'bucket-tote', 'Bucket tote', '2026-12', {
    line: 'Carries a laptop, shoes and the day.', cut: 'Fixed',
    description: 'Six vertical seams keep it upright when it’s full and let it fold flat when it isn’t. The handles are long enough for a shoulder in a heavy coat.',
    options: one(890), finishes: only('Black', 'Blue-black', 'bucket-1|held, from the front', 'bucket-2|the seams'),
    fit: '34 cm wide, 30 cm high, 16 cm deep. Takes a 14-inch laptop.', details: [['Outer', 'Grained leather'], ['Inside', 'One zipped pocket, two open'], ['Closure', 'Magnet']], care: HIDE, goesWith: ['low-coat', 'long-blazer', 'transit-trench'],
  }),
  make('object', 'women', 'bags', 'Leather', 'arm-bag', 'Arm bag', '2026-12', {
    line: 'Small, square and strictly behaved.', cut: 'Fixed',
    description: 'A top-handle bag with sharp corners and one lock. Hold it at arm’s length and it looks like a drawing of a bag.',
    options: one(1150), finishes: only('Black', 'Black', 'arm-1|held out from behind a wall', 'arm-2|the handle and lock'),
    fit: '24 cm wide, 18 cm high, 10 cm deep. Takes a phone, a wallet and a paperback.', details: [['Outer', 'Smooth leather'], ['Handle', 'Rolled, one'], ['Closure', 'Turn lock']], care: HIDE, goesWith: ['signal-trench', 'long-blazer', 'pool-dress'],
  }),
  make('object', 'women', 'bags', 'Leather', 'croc-mini', 'Embossed mini', '2026-11', {
    line: 'Deep-embossed leather, the size of a paperback.', cut: 'Fixed',
    description: 'Leather pressed into a scale pattern and closed with a plain flap. The strap is thin and long. Wear it across the body and forget it’s there until you need it.',
    options: one(560), finishes: only('Black', 'Black', 'croc-1|worn, with a wide blazer'),
    fit: '18 cm wide, 13 cm high, 5 cm deep.', details: [['Outer', 'Embossed leather'], ['Strap', '120 cm, adjustable'], ['Closure', 'Flap and magnet']], care: HIDE, goesWith: ['wide-blazer', 'alley-bomber', 'tie-back-dress'],
  }),

  // ---------------------------------------------------------------- accessories
  make('object', 'all', 'accessories', 'Metal', 'mask-sunglasses', 'Mask sunglasses', '2026-12', {
    line: 'Black, angular, slightly alarming.', avant: true, cut: 'Fixed',
    description: 'Cut facets instead of curves, wide enough to cover the brow. They look a little like a welding mask, and they get about the same reaction.',
    options: one(390), finishes: only('Black', 'Black', 'mask-1|worn, with lace', 'mask-2|the facets'),
    fit: 'One size, 148 mm across.', details: [['Frame', 'Faceted acetate'], ['Lenses', 'Black'], ['Case', 'Hard, black']], care: 'Rinse, then dry with the cloth in the case.', goesWith: ['manta-jacket', 'transit-trench', 'liquid-top'],
  }),
  make('object', 'women', 'accessories', 'Metal', 'halfmoon-sunglasses', 'Half-moon sunglasses', '2026-11', {
    line: 'White frames for people who go out at night.', cut: 'Fixed',
    description: 'Small, slanted and pointed at the corners. Slide them down your nose when somebody says something interesting.',
    options: one(280), finishes: only('White', 'White', 'halfmoon-1|worn, with a black coat', 'halfmoon-2|the frame'),
    fit: 'One size, 138 mm across.', details: [['Frame', 'White acetate'], ['Lenses', 'Grey'], ['Case', 'Soft, black']], care: 'Rinse, then dry with the cloth in the case.', goesWith: ['gust-coat', 'glacier-jacket', 'alley-bomber'],
  }),
  make('object', 'men', 'accessories', 'Metal', 'amber-rounds', 'Amber rounds', '2026-12', {
    line: 'Steel wire and two small suns.', cut: 'Fixed',
    description: 'Round amber lenses that warm up every grey day by about ten degrees. The frame weighs less than a coin.',
    options: one(310), finishes: only('Silver', 'Steel and amber', 'amber-1|worn, with a leather overshirt'),
    fit: 'One size, 134 mm across.', details: [['Frame', 'Steel wire'], ['Lenses', 'Amber'], ['Case', 'Hard, black']], care: 'Rinse, then dry with the cloth in the case.', goesWith: ['leather-overshirt', 'office-bomber', 'wide-set'],
  }),
  make('object', 'all', 'accessories', 'Velvet', 'velvet-gloves', 'Velvet gloves', '2026-12', {
    line: 'Dark, soft and past the wrist.', cut: 'Close',
    description: 'Stretch velvet, cut long so that no skin shows between glove and sleeve. You can’t use your phone in them. Consider it a feature.',
    options: sizes(['S', 'M', 'L'], 260), finishes: only('Black', 'Black', 'glove-1|worn, hands raised', 'glove-2|the velvet'),
    fit: 'Measure around your knuckles. S is 17 to 18 cm, M is 19 to 20 cm, L is 21 to 22 cm.', details: [['Fabric', 'Stretch velvet'], ['Length', 'To mid-forearm'], ['Lining', 'None']], care: 'Hand wash cool. Dry flat, then brush.', goesWith: ['officer-coat', 'flare-dress', 'shard-ring'],
  }),
  make('object', 'women', 'accessories', 'Wool', 'eclipse-hat', 'Eclipse hat', '2026-11', {
    line: 'A brim wide enough to choose who sees you.', cut: 'Fixed',
    description: 'Stiff black felt with a brim of 13 cm. Tilt it and half your face goes into shadow. Tilt it further and you’re alone.',
    options: sizes(['S', 'M', 'L'], 290), finishes: only('Black', 'Black', 'brim-1|worn, in low light', 'brim-2|the brim'),
    fit: 'Measure around your head above the ears. S is 55 cm, M is 57 cm, L is 59 cm.', details: [['Felt', 'Stiffened wool'], ['Brim', '13 cm'], ['Inside', 'Leather band']], care: 'Brush gently in one direction. Never set it down on its brim.', goesWith: ['gust-coat', 'nocturne-dress', 'velvet-gloves'],
  }),
  make('form', 'all', 'accessories', 'Wool', 'fringe-scarf', 'Long scarf', '2026-12', {
    line: 'Two metres of crimson. Wear it with nothing but black.', cut: 'Fixed',
    description: 'A plain wool scarf in our red, long enough to hang to the knee on one side. If you buy a single piece here, this one does the most work.',
    options: one(160), finishes: only('Crimson', 'Crimson', 'fringe-1|worn, over black', 'fringe-2|the wool and drape'),
    fit: '200 cm long, 35 cm wide.', details: [['Fabric', 'Brushed wool'], ['Ends', 'Hand-knotted fringe'], ['Weight', '210 g']], care: DRY, goesWith: ['night-ulster', 'low-coat', 'mock-neck'],
  }),

  // ---------------------------------------------------------------- jewellery
  make('object', 'all', 'jewelry', 'Metal', 'ear-line', 'Ear line', '2026-11', {
    line: 'Three small marks and one long chain.', cut: 'Fixed',
    description: 'A set of one stud, one cuff, one hoop and a fine chain that joins two of them. Wear all four in one ear or share them out.',
    options: one(195), finishes: only('Silver', 'Silver', 'earline-1|worn, in one ear'),
    fit: 'The cuff needs no piercing. The rest fit a standard one.', details: [['Set', 'Stud, cuff, hoop and chain'], ['Metal', 'Polished'], ['Chain', '6 cm']], care: METAL, goesWith: ['crumple-jacket', 'mercury-slip', 'ripple-cuff'],
  }),
];

export const products = PRODUCTS;
const index = new Map(products.map((p) => [p.id, p]));
export const productById = (id: string) => index.get(id);

// --- ways in ---------------------------------------------------------------------------
export const CATEGORIES: { id: Category; name: string; blurb: string }[] = [
  { id: 'outerwear', name: 'Outerwear', blurb: 'Coats and jackets that arrive before you do.' },
  { id: 'dresses', name: 'Dresses', blurb: 'Black, crimson and one the colour of slate.' },
  { id: 'tailoring', name: 'Tailoring', blurb: 'Suits with the volume turned up, or all the way down.' },
  { id: 'separates', name: 'Tops and skirts', blurb: 'The layer between you and the coat.' },
  { id: 'streetwear', name: 'Streetwear', blurb: 'Hoodies, bombers and shells, cut wide.' },
  { id: 'footwear', name: 'Footwear', blurb: 'Boots, pumps and one very quiet loafer.' },
  { id: 'bags', name: 'Bags', blurb: 'Hard edges, dark leather and a block with a handle.' },
  { id: 'accessories', name: 'Accessories', blurb: 'Lenses, gloves, a hat and a very long scarf.' },
  { id: 'jewelry', name: 'Jewellery', blurb: 'Metal in the shape of water, glass and bone.' },
];
export const STUDIOS: Studio[] = [
  { id: 'form', name: 'Form', line: 'Shape first.', text: 'Form cuts the dresses, suits and coats. Its rule is that a garment should have a silhouette you could recognise from across a street, with the lights off.', picture: { key: 'manta', alt: 'A figure in a wide black jacket, seen as a flat silhouette against white' } },
  { id: 'armour', name: 'Armour', line: 'Leather and anything that shines.', text: 'Armour works in leather, gloss and metal-coated cloth. The pieces are heavy or look it. They are made to protect you from the weather and from small talk.', picture: { key: 'liquid', alt: 'A model in a glossy black top and long gloves, arms raised against a crimson wall' } },
  { id: 'signal', name: 'Signal', line: 'For the street, at volume.', text: 'Signal makes the hoodies, bombers and shells. Sizing is unisex and generous. There are no logos, because the shape is supposed to do that job.', picture: { key: 'alarm', alt: 'A figure in a crimson hoodie, hood up, against black tiles' } },
  { id: 'object', name: 'Object', line: 'Things you can put down.', text: 'Object designs shoes, bags, glasses and jewellery. Five of its pieces were drawn from nothing in our own 3D studio, and you can turn those around on their pages.', picture: { key: 'object', alt: 'The Monolith bag, a faceted black block with a steel handle, on black stone' } },
];
export const studioById = (id: string) => STUDIOS.find((s) => s.id === id);
export const isNew = (p: Product) => p.released >= '2026-12';
/** Pages that show a cut of the catalogue: departments, categories, studios, new arrivals, limited editions and drops. */
export interface Edit { id: string; name: string; blurb: string; has: (p: Product) => boolean; category?: Category; studio?: StudioId }
export const EDITS: Edit[] = [
  { id: 'women', name: 'Women', blurb: 'Coats, dresses, leather and everything that goes over, under or with them.', has: (p) => p.dept !== 'men' },
  { id: 'men', name: 'Men', blurb: 'Suits, leather, hoodies and very long coats.', has: (p) => p.dept !== 'women' },
  { id: 'new', name: 'New arrivals', blurb: 'What came in this month.', has: isNew },
  ...CATEGORIES.map((c) => ({ ...c, category: c.id, has: (p: Product) => p.category === c.id })),
  { id: 'avant-garde', name: 'Avant-garde', blurb: 'The experiments. Some of them are even practical.', has: (p) => !!p.avant },
  { id: 'limited', name: 'Limited editions', blurb: 'Made in small numbers and not repeated.', has: (p) => !!p.limited },
  { id: 'drops', name: 'Drops', blurb: 'Small releases with an opening time. Once they’re gone, they’re gone.', has: (p) => !!p.drop },
  ...STUDIOS.map((s) => ({ id: s.id, name: s.name, blurb: s.text, studio: s.id, has: (p: Product) => p.studio === s.id })),
];
export const editById = (id: string) => EDITS.find((e) => e.id === id);

export const COLLECTIONS: Collection[] = [
  { id: 'red-room', name: 'Red Room', season: 'Winter 2026', line: 'What to wear when the walls are louder than you.', text: 'Eight pieces for a room painted crimson from floor to ceiling. Black disappears in there. Red disappears too. The only thing left to look at is the cut.',
    pictures: [{ key: 'red-scarf', alt: 'A model in a short black dress with a long red scarf, in front of a dark red canvas' }, { key: 'liquid', alt: 'A model in a glossy black top and long gloves, arms raised against a crimson wall' }, { key: 'crouch', alt: 'A model crouching in a glossy black dress in a red studio' }],
    products: ['lacquer-dress', 'arterial-gown', 'ruff-gown', 'red-room-jacket', 'liquid-top', 'quiet-loafer', 'bolt-dress', 'fringe-scarf'] },
  { id: 'second-skin', name: 'Second Skin', season: 'Winter 2026', line: 'Leather, crushed, pressed, washed and polished.', text: 'One material, eight ways. Some of these weigh as much as a small child and one of them buttons like a shirt. All of them get better the more you ignore them.',
    pictures: [{ key: 'interval', alt: 'A model in a wide leather coat, white shirt and black tie, in black and white' }, { key: 'cape', alt: 'A model opening the skirt of a long glossy black coat at night' }, { key: 'folds', alt: 'Soft black folds, lit from one side' }],
    products: ['interval-coat', 'low-coat', 'leather-overshirt', 'scale-jacket', 'crumple-jacket', 'line-skirt', 'corset', 'drift-trench'] },
  { id: 'loud-silence', name: 'Loud Silence', season: 'Winter 2026', line: 'Black and white, turned all the way up.', text: 'Big shapes and no colour at all. Put them against a bare wall and the clothes hold the picture on their own.',
    pictures: [{ key: 'shadowman', alt: 'A figure in a loose black set leaning on a white wall beside a long shadow' }, { key: 'wall', alt: 'A model in a long black blazer and wide trousers, casting a hard shadow' }, { key: 'manta', alt: 'A figure in a wide black jacket, seen as a flat silhouette against white' }],
    products: ['manta-jacket', 'wide-set', 'long-blazer', 'gust-coat', 'static-suit', 'pleat-trouser', 'lattice-dress', 'column-skirt'] },
  { id: 'alloy', name: 'Alloy', season: 'All year', line: 'Metal with a memory of being liquid.', text: 'Designed on a screen, one facet at a time, by our own studio. Buy two or more of the Alloy pieces together and they cost ten percent less.',
    pictures: [{ key: 'alloy', alt: 'A rippled metal cuff, a faceted ring and a collar of steel links on black stone' }, { key: 'spine', alt: 'A collar of interlocking metal links, close up' }, { key: 'object', alt: 'The Monolith bag, a faceted black block with a steel handle, on black stone' }],
    products: ['ripple-cuff', 'shard-ring', 'spine-collar', 'visor', 'monolith-bag'] },
];
export const collectionById = (id: string) => COLLECTIONS.find((c) => c.id === id);

// --- variants --------------------------------------------------------------------------
export const skuOf = (productId: string, finishId: string, optionId: string) => `${productId}.${finishId}.${optionId}`;
export function parseSku(sku: string) {
  const [pid = '', fid = '', oid = ''] = sku.split('.');
  const product = productById(pid);
  const finish = product?.finishes.find((f) => f.id === fid);
  const option = product?.options.find((o) => o.id === oid);
  return product && finish && option ? { sku, product, finish, option } : null;
}
export type Variant = NonNullable<ReturnType<typeof parseSku>>;
export const allSkus = () => products.flatMap((p) => p.finishes.flatMap((f) => p.options.map((o) => skuOf(p.id, f.id, o.id))));
