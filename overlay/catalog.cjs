'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// package.json marks .js as ESM, so the browser manifest cannot be require()d
// directly from this CommonJS module. Evaluate the trusted UMD file in a small
// sandbox instead; the browser still loads the exact same asset as a script.
function loadManifest() {
  const file = path.join(__dirname, 'characters', 'manifest.js');
  const sandbox = { module: { exports: {} }, exports: {} };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
  const manifest = sandbox.module.exports;
  if (!manifest || !Array.isArray(manifest.characters)) {
    throw new Error('character manifest could not be loaded');
  }
  return manifest;
}

const MANIFEST = loadManifest();

const SLOTS = [
  {
    id: 'outfit',
    label: 'Outfit',
    description: 'Each one brings its own hair, sleeves, and sparkle.',
    items: [
      { id: 'studio', label: 'Studio day', hint: 'A tie-dye sweater, ripped jeans, and two brushes in her bun.' },
      { id: 'cherry-dress', label: 'Cherry dress', hint: 'A cherry-print dress, a pink cardigan, and her hair down.' },
      { id: 'midnight-rose', label: 'Midnight rose', hint: 'A little black dress, lace gloves, red boots, and a rose in her hair.' },
      { id: 'snow-day', label: 'Snow day', hint: 'A sweater with hearts and snowflakes, a tartan skirt, and a side braid.' },
      { id: 'garden-day', label: 'Garden day', hint: 'Green overalls, a gingham shirt, and daisies around her bun.' },
      { id: 'roller-rink', label: 'Roller rink', hint: 'A rainbow tee, flared jeans, roller skates, and a high ponytail.' },
      { id: 'starry-night', label: 'Starry night', hint: 'A swirly night sky on her skirt, gold boots, and two buns with stars.' },
      { id: 'fairy-tale', label: 'Fairy tale', hint: 'Butterfly wings, a petal skirt, ribbon slippers, and flowers down her braid.' },
      { id: 'mermaid', label: 'Mermaid', hint: 'A shell top, a shimmery scale skirt with a fin, and sea green in her hair.' },
      { id: 'pajama-party', label: 'Pajama party', hint: 'Satin pajamas with moons and stars, bunny slippers, and a scrunchie.' },
      { id: 'rock-show', label: 'Rock show', hint: 'A leather jacket, pink tulle, fishnets, and two braids with pink streaks.' },
      { id: 'love-letter', label: 'Love letter', hint: 'A soft rose cardigan, heart-print dress, and a bow tucked in her bun.' },
      { id: 'puddle-jumper', label: 'Puddle jumper', hint: 'A sky-blue raincoat, yellow boots, and a little raindrop clip.' },
      { id: 'tea-garden', label: 'Tea garden', hint: 'A rose gingham pinafore, scalloped apron, and daisies in her braid.' },
      { id: 'bluebell-check', label: 'Bluebell check', hint: 'A blue gingham pleated skirt with a sailor collar and flower clip.' },
      { id: 'lemon-drop', label: 'Lemon drop', hint: 'A sunny yellow dress with tiny dots and a rosy ruffle collar.' },
      { id: 'lavender-moon', label: 'Lavender moon', hint: 'A star-speckled violet skirt, soft cuffs, and golden boots.' },
      { id: 'peach-ruffle', label: 'Peach ruffle', hint: 'A peachy petal dress with little daisies and a rose clip.' },
      { id: 'mint-twirl', label: 'Mint twirl', hint: 'A mint top and a rosy twirl skirt with confetti stitches.' },
      { id: 'rosewater', label: 'Rosewater', hint: 'A rose-colored wrap dress with a golden sash and rose pin.' },
      { id: 'daisy-sunshine', label: 'Daisy sunshine', hint: 'A butter-yellow daisy skirt, mint blouse, and sunny boots.' },
      { id: 'cocoa-bow', label: 'Cocoa bow', hint: 'A cocoa knit top, warm pleats, and one pink bow.' },
      { id: 'cloudberry', label: 'Cloudberry', hint: 'A lilac dress with little clouds and a string of pearls.' },
      { id: 'star-sprinkle', label: 'Star sprinkle', hint: 'A midnight star skirt, pink bodice, and gold sparkle.' },
      { id: 'strawberry-picnic', label: 'Strawberry picnic', hint: 'A strawberry skirt, little cream apron, and a bow in her braid.' },
      { id: 'ribbon-parade', label: 'Ribbon parade', hint: 'A blue tiered skirt, tiny bows, and a rosy ruffle collar.' },
      { id: 'poppy-patch', label: 'Poppy patch', hint: 'A red poppy skirt, soft green blouse, and rain boots.' },
      { id: 'pearl-ball', label: 'Pearl ball', hint: 'A lilac tiered party dress, pearl hair ties, and golden boots.' },
      { id: 'swan-lake', label: 'Swan lake', hint: 'A swan-print petal skirt, sailor collar, and ballet slippers.' },
      { id: 'sugarplum-tutu', label: 'Sugarplum tutu', hint: 'A purple double-tier tutu with tiny stars and satin shoes.' },
      { id: 'apricot-bloom', label: 'Apricot bloom', hint: 'A warm apricot tulip dress with a scalloped hem.' },
      { id: 'berry-cobbler', label: 'Berry cobbler', hint: 'A blueberry skirt with cherry prints and comfy trainers.' },
      { id: 'cupcake-cotton', label: 'Cupcake cotton', hint: 'A candy-pink diamond skirt, lilac sailor top, and twin braids.' },
      { id: 'garden-party', label: 'Garden party', hint: 'A patchwork green skirt, petal apron, and yellow boots.' },
      { id: 'static-star', label: 'Static star', hint: 'A hot-pink top, midnight pleats, star tights, and gold boots.' },
      { id: 'electric-heart', label: 'Electric heart', hint: 'A black heart skirt, neon sleeves, and silver safety-pin clips.' },
      { id: 'checkered-chaos', label: 'Checkered chaos', hint: 'A pink checkerboard skirt, violet sailor top, and star tights.' },
      { id: 'midnight-melody', label: 'Midnight melody', hint: 'Dark stripes, violet layers, braided pins, and gold boots.' },
      { id: 'neon-vamp', label: 'Neon vamp', hint: 'A bat-print red skirt, dark cuffs, pink studs, and a bat clip.' },
      { id: 'scene-sweetheart', label: 'Scene sweetheart', hint: 'A pink plaid skirt, teal belt, and an oversized hair bow.' },
      { id: 'punk-picnic', label: 'Punk picnic', hint: 'A safety-pin wrap skirt, green top, and studded pockets.' },
      { id: 'moon-bunny', label: 'Moon bunny', hint: 'A crescent-print skirt, bubble hem, and fluffy slippers.' },
      { id: 'glitter-grunge', label: 'Glitter grunge', hint: 'A tiny skull skirt, green studs, patches, and star tights.' },
      { id: 'velvet-rose', label: 'Velvet rose', hint: 'A dark rose dress with lace trim and a matching flower clip.' },
      { id: 'bunny-biscuit', label: 'Bunny biscuit', hint: 'A pink gingham skirt, sweet ribbon, and fluffy bunny slippers.' },
      { id: 'cloud-pudding', label: 'Cloud pudding', hint: 'A sky blue cloud-print top, lilac bubble skirt, and star clip.' },
      { id: 'rose-macaroon', label: 'Rose macaroon', hint: 'A rose lace skirt, soft ruffles, and a tiny flower in her hair.' },
      { id: 'petal-princess', label: 'Petal princess', hint: 'Lavender sleeves, a coral petal skirt, and golden boots.' },
      { id: 'honey-bow', label: 'Honey bow', hint: 'A sunny dotted dress with a rosy ponytail bow and cute trainers.' },
      { id: 'lilac-lullaby', label: 'Lilac lullaby', hint: 'A starry lilac party dress with matching tights and slippers.' },
      { id: 'mint-teacake', label: 'Mint teacake', hint: 'A mint gingham skirt with a little apron and flower braid.' },
      { id: 'peachy-pearls', label: 'Peachy pearls', hint: 'A peach satin top, lace skirt, and soft pearl hairpins.' },
      { id: 'cherry-sundae', label: 'Cherry sundae', hint: 'A cherry-print pink skirt, mint top, and matching bow braids.' },
      { id: 'sugar-plum-ruffle', label: 'Sugar plum ruffle', hint: 'A plum heart skirt with a golden sash and cozy cuffs.' },
      { id: 'strawberry-milk', label: 'Strawberry milk', hint: 'A minty top, strawberry bubble skirt, and bow braids.' },
      { id: 'swan-princess', label: 'Swan princess', hint: 'A powder blue sailor top and a swan-soft petal skirt.' },
      { id: 'pocketful-posies', label: 'Pocketful posies', hint: 'A patchwork garden skirt, pink apron, and flower clip.' },
      { id: 'clementine-bow', label: 'Clementine bow', hint: 'A peachy blouse, sunny bow-print skirt, and high ponytail.' },
      { id: 'seashell-sugar', label: 'Seashell sugar', hint: 'Seafoam sleeves, coral diamonds, pearls, and golden boots.' },
      { id: 'poppy-parade', label: 'Poppy parade', hint: 'A poppy-red twirl skirt with a sunny blouse and flower braid.' },
      { id: 'cotton-candy-day', label: 'Cotton candy day', hint: 'A striped pink top and sky-blue bubble skirt.' },
      { id: 'plum-petal', label: 'Plum petal', hint: 'A tulip wrap skirt, soft rose top, and warm cuffs.' },
      { id: 'daisy-dreamer', label: 'Daisy dreamer', hint: 'A tiered blue skirt covered in tiny daisies.' },
      { id: 'candy-shoppe', label: 'Candy shoppe', hint: 'A sunny pleated skirt with sprinkles and a minty bow.' },
    ],
  },
  {
    id: 'theme',
    label: 'Theme',
    description: 'The color of her pill, panels, and buttons.',
    items: [
      { id: 'plum', label: 'Plum', swatch: ['#5c3150', '#f3b9cf'] },
      { id: 'rose', label: 'Rose', swatch: ['#f6c9dc', '#d978a4'] },
      { id: 'lavender', label: 'Lavender', swatch: ['#e4d6f7', '#a58cc9'] },
      { id: 'mint', label: 'Mint', swatch: ['#d6f2e4', '#7fbfa4'] },
      { id: 'sky', label: 'Sky', swatch: ['#d9ecfb', '#7fb3d9'] },
      { id: 'butter', label: 'Butter', swatch: ['#fbf0cf', '#d9b061'] },
      { id: 'midnight', label: 'Midnight', swatch: ['#2f2547', '#a99ad8'] },
    ],
  },
];

const SLOT_IDS = SLOTS.map((slot) => slot.id);
const SLOT_ITEMS = new Map(SLOTS.map((slot) => [slot.id, slot.items.map((item) => item.id)]));

const BUILTIN_PRESETS = [
  {
    id: 'builtin-studio-day',
    characterId: 'buttercup',
    name: 'Studio day',
    description: 'Paint on her jeans and nowhere else to be.',
    look: { outfit: 'studio', theme: 'plum' },
  },
  {
    id: 'builtin-cherry-picking',
    characterId: 'buttercup',
    name: 'Cherry picking',
    description: 'Her good dress, for painting outdoors.',
    look: { outfit: 'cherry-dress', theme: 'rose' },
  },
  {
    id: 'builtin-night-out',
    characterId: 'buttercup',
    name: 'Night out',
    description: 'Her red boots, and a rose to paint by moonlight.',
    look: { outfit: 'midnight-rose', theme: 'midnight' },
  },
  {
    id: 'builtin-first-snow',
    characterId: 'buttercup',
    name: 'First snow',
    description: 'Her warmest sweater, and snowflakes to paint.',
    look: { outfit: 'snow-day', theme: 'sky' },
  },
  {
    id: 'builtin-green-thumb',
    characterId: 'buttercup',
    name: 'Green thumb',
    description: 'Daisies in her hair, and her boots in the flower bed.',
    look: { outfit: 'garden-day', theme: 'mint' },
  },
  {
    id: 'builtin-rainbow-laps',
    characterId: 'buttercup',
    name: 'Rainbow laps',
    description: 'Eight pink wheels and a good song.',
    look: { outfit: 'roller-rink', theme: 'butter' },
  },
  {
    id: 'builtin-wishing-star',
    characterId: 'buttercup',
    name: 'Wishing star',
    description: 'Stars in her hair, and a shooting star to paint.',
    look: { outfit: 'starry-night', theme: 'midnight' },
  },
  {
    id: 'builtin-once-upon-a-time',
    characterId: 'buttercup',
    name: 'Once upon a time',
    description: 'Wings of her own, and a butterfly to paint.',
    look: { outfit: 'fairy-tale', theme: 'rose' },
  },
  {
    id: 'builtin-high-tide',
    characterId: 'buttercup',
    name: 'High tide',
    description: 'All her pearls, and a little whale to paint.',
    look: { outfit: 'mermaid', theme: 'mint' },
  },
  {
    id: 'builtin-sleepover',
    characterId: 'buttercup',
    name: 'Sleepover',
    description: 'Bunny slippers, and nobody says when it is bedtime.',
    look: { outfit: 'pajama-party', theme: 'lavender' },
  },
  {
    id: 'builtin-front-row',
    characterId: 'buttercup',
    name: 'Front row',
    description: 'Her loudest boots, and a mixtape to paint.',
    look: { outfit: 'rock-show', theme: 'plum' },
  },
  {
    id: 'builtin-love-letter',
    characterId: 'buttercup',
    name: 'Love letter',
    description: 'A tiny bow, a heart on her pocket, and a note just for you.',
    look: { outfit: 'love-letter', theme: 'rose' },
  },
  {
    id: 'builtin-puddle-jumper',
    characterId: 'buttercup',
    name: 'Puddle jumper',
    description: 'Yellow boots for every puddle and a rainbow to paint after.',
    look: { outfit: 'puddle-jumper', theme: 'sky' },
  },
  {
    id: 'builtin-tea-garden',
    characterId: 'buttercup',
    name: 'Tea garden',
    description: 'Daisies in her braid and a pinafore for a little garden tea.',
    look: { outfit: 'tea-garden', theme: 'butter' },
  },
  {
    id: 'builtin-bluebell-check',
    characterId: 'buttercup',
    name: 'Bluebell check',
    description: 'A fresh gingham skirt for a little walk through the flowers.',
    look: { outfit: 'bluebell-check', theme: 'sky' },
  },
  {
    id: 'builtin-lemon-drop',
    characterId: 'buttercup',
    name: 'Lemon drop',
    description: 'A sunny dress for the brightest little painting in the room.',
    look: { outfit: 'lemon-drop', theme: 'butter' },
  },
  {
    id: 'builtin-lavender-moon',
    characterId: 'buttercup',
    name: 'Lavender moon',
    description: 'Soft violet layers and golden boots for an evening stroll.',
    look: { outfit: 'lavender-moon', theme: 'lavender' },
  },
  {
    id: 'builtin-peach-ruffle',
    characterId: 'buttercup',
    name: 'Peach ruffle',
    description: 'A petal hem and a rose tucked just beside her smile.',
    look: { outfit: 'peach-ruffle', theme: 'rose' },
  },
  {
    id: 'builtin-mint-twirl',
    characterId: 'buttercup',
    name: 'Mint twirl',
    description: 'A minty top with a skirt that looks ready to spin.',
    look: { outfit: 'mint-twirl', theme: 'mint' },
  },
  {
    id: 'builtin-rosewater',
    characterId: 'buttercup',
    name: 'Rosewater',
    description: 'A warm rose wrap dress with a little ribbon of gold.',
    look: { outfit: 'rosewater', theme: 'rose' },
  },
  {
    id: 'builtin-daisy-sunshine',
    characterId: 'buttercup',
    name: 'Daisy sunshine',
    description: 'Daisies all over her skirt and a pair of yellow boots.',
    look: { outfit: 'daisy-sunshine', theme: 'butter' },
  },
  {
    id: 'builtin-cocoa-bow',
    characterId: 'buttercup',
    name: 'Cocoa bow',
    description: 'A cozy cocoa knit for a slow afternoon together.',
    look: { outfit: 'cocoa-bow', theme: 'plum' },
  },
  {
    id: 'builtin-cloudberry',
    characterId: 'buttercup',
    name: 'Cloudberry',
    description: 'Little clouds, a pearl clip, and the softest violet skirt.',
    look: { outfit: 'cloudberry', theme: 'sky' },
  },
  {
    id: 'builtin-star-sprinkle',
    characterId: 'buttercup',
    name: 'Star sprinkle',
    description: 'A dark sky full of tiny stars and twinkly golden boots.',
    look: { outfit: 'star-sprinkle', theme: 'midnight' },
  },
  {
    id: 'builtin-strawberry-picnic',
    characterId: 'buttercup',
    name: 'Strawberry picnic',
    description: 'A little picnic skirt with strawberries and an apron.',
    look: { outfit: 'strawberry-picnic', theme: 'rose' },
  },
  {
    id: 'builtin-ribbon-parade',
    characterId: 'buttercup',
    name: 'Ribbon parade',
    description: 'Tiny bows, a blue tiered skirt, and a rosy collar.',
    look: { outfit: 'ribbon-parade', theme: 'sky' },
  },
  {
    id: 'builtin-poppy-patch',
    characterId: 'buttercup',
    name: 'Poppy patch',
    description: 'Poppies, a soft green blouse, and rain boots.',
    look: { outfit: 'poppy-patch', theme: 'mint' },
  },
  {
    id: 'builtin-pearl-ball',
    characterId: 'buttercup',
    name: 'Pearl ball',
    description: 'A lilac party dress with pearls and golden boots.',
    look: { outfit: 'pearl-ball', theme: 'lavender' },
  },
  {
    id: 'builtin-swan-lake',
    characterId: 'buttercup',
    name: 'Swan lake',
    description: 'A swan-print skirt and ballet slippers for the lake.',
    look: { outfit: 'swan-lake', theme: 'sky' },
  },
  {
    id: 'builtin-sugarplum-tutu',
    characterId: 'buttercup',
    name: 'Sugarplum tutu',
    description: 'A starry double-tier tutu for her tiny ballet.',
    look: { outfit: 'sugarplum-tutu', theme: 'plum' },
  },
  {
    id: 'builtin-apricot-bloom',
    characterId: 'buttercup',
    name: 'Apricot bloom',
    description: 'Apricot petals and a rose tucked into her hair.',
    look: { outfit: 'apricot-bloom', theme: 'butter' },
  },
  {
    id: 'builtin-berry-cobbler',
    characterId: 'buttercup',
    name: 'Berry cobbler',
    description: 'A berry skirt, cherry print, and a cozy collar.',
    look: { outfit: 'berry-cobbler', theme: 'plum' },
  },
  {
    id: 'builtin-cupcake-cotton',
    characterId: 'buttercup',
    name: 'Cupcake cotton',
    description: 'A pink diamond skirt with a little sailor collar.',
    look: { outfit: 'cupcake-cotton', theme: 'rose' },
  },
  {
    id: 'builtin-garden-party',
    characterId: 'buttercup',
    name: 'Garden party',
    description: 'A patchwork skirt and apron for tea among the flowers.',
    look: { outfit: 'garden-party', theme: 'mint' },
  },
  {
    id: 'builtin-static-star',
    characterId: 'buttercup',
    name: 'Static star',
    description: 'A dark star skirt with bright pink scene details.',
    look: { outfit: 'static-star', theme: 'midnight' },
  },
  {
    id: 'builtin-electric-heart',
    characterId: 'buttercup',
    name: 'Electric heart',
    description: 'Neon hearts and black layers for a loud little night.',
    look: { outfit: 'electric-heart', theme: 'plum' },
  },
  {
    id: 'builtin-checkered-chaos',
    characterId: 'buttercup',
    name: 'Checkered chaos',
    description: 'Pink checkerboard with a bright, mismatched edge.',
    look: { outfit: 'checkered-chaos', theme: 'rose' },
  },
  {
    id: 'builtin-midnight-melody',
    characterId: 'buttercup',
    name: 'Midnight melody',
    description: 'A moonlit skirt with stars for the late show.',
    look: { outfit: 'midnight-melody', theme: 'midnight' },
  },
  {
    id: 'builtin-neon-vamp',
    characterId: 'buttercup',
    name: 'Neon vamp',
    description: 'A dark cherry dress with a sharp pink accent.',
    look: { outfit: 'neon-vamp', theme: 'plum' },
  },
  {
    id: 'builtin-scene-sweetheart',
    characterId: 'buttercup',
    name: 'Scene sweetheart',
    description: 'Black layers, rosy hearts, and a side-swept fringe.',
    look: { outfit: 'scene-sweetheart', theme: 'rose' },
  },
  {
    id: 'builtin-punk-picnic',
    characterId: 'buttercup',
    name: 'Punk picnic',
    description: 'A plaid picnic skirt with little safety-pin details.',
    look: { outfit: 'punk-picnic', theme: 'mint' },
  },
  {
    id: 'builtin-moon-bunny',
    characterId: 'buttercup',
    name: 'Moon bunny',
    description: 'A bunny-soft night look with moons and stars.',
    look: { outfit: 'moon-bunny', theme: 'lavender' },
  },
  {
    id: 'builtin-glitter-grunge',
    characterId: 'buttercup',
    name: 'Glitter grunge',
    description: 'Dark layers, soft sparkle, and a smudge of glitter.',
    look: { outfit: 'glitter-grunge', theme: 'midnight' },
  },
  {
    id: 'builtin-velvet-rose',
    characterId: 'buttercup',
    name: 'Velvet rose',
    description: 'A deep rose velvet dress with a soft dark finish.',
    look: { outfit: 'velvet-rose', theme: 'rose' },
  },
  {
    id: 'builtin-bunny-biscuit',
    characterId: 'buttercup',
    name: 'Bunny biscuit',
    description: 'Pink gingham, a little ribbon, and fluffy slippers.',
    look: { outfit: 'bunny-biscuit', theme: 'rose' },
  },
  {
    id: 'builtin-cloud-pudding',
    characterId: 'buttercup',
    name: 'Cloud pudding',
    description: 'A cloud-soft sky and lilac bubble skirt.',
    look: { outfit: 'cloud-pudding', theme: 'sky' },
  },
  {
    id: 'builtin-rose-macaroon',
    characterId: 'buttercup',
    name: 'Rose macaroon',
    description: 'A ruffled rose dress with a delicate lace print.',
    look: { outfit: 'rose-macaroon', theme: 'rose' },
  },
  {
    id: 'builtin-petal-princess',
    characterId: 'buttercup',
    name: 'Petal princess',
    description: 'Lavender sleeves, coral petals, and gold boots.',
    look: { outfit: 'petal-princess', theme: 'lavender' },
  },
  {
    id: 'builtin-honey-bow',
    characterId: 'buttercup',
    name: 'Honey bow',
    description: 'A sunny dotted dress with the sweetest pink bow.',
    look: { outfit: 'honey-bow', theme: 'butter' },
  },
  {
    id: 'builtin-lilac-lullaby',
    characterId: 'buttercup',
    name: 'Lilac lullaby',
    description: 'A twinkly tiered dress for soft, sleepy evenings.',
    look: { outfit: 'lilac-lullaby', theme: 'lavender' },
  },
  {
    id: 'builtin-mint-teacake',
    characterId: 'buttercup',
    name: 'Mint teacake',
    description: 'A little mint gingham apron look for the garden.',
    look: { outfit: 'mint-teacake', theme: 'mint' },
  },
  {
    id: 'builtin-peachy-pearls',
    characterId: 'buttercup',
    name: 'Peachy pearls',
    description: 'Peach satin, soft lace, and tiny pearl hairpins.',
    look: { outfit: 'peachy-pearls', theme: 'butter' },
  },
  {
    id: 'builtin-cherry-sundae',
    characterId: 'buttercup',
    name: 'Cherry sundae',
    description: 'A bright cherry skirt with mint sleeves and bow braids.',
    look: { outfit: 'cherry-sundae', theme: 'rose' },
  },
  {
    id: 'builtin-sugar-plum-ruffle',
    characterId: 'buttercup',
    name: 'Sugar plum ruffle',
    description: 'A plum heart skirt with a gold sash and cozy cuffs.',
    look: { outfit: 'sugar-plum-ruffle', theme: 'plum' },
  },
  {
    id: 'builtin-strawberry-milk',
    characterId: 'buttercup',
    name: 'Strawberry milk',
    description: 'A minty top, strawberry bubble skirt, and bow braids.',
    look: { outfit: 'strawberry-milk', theme: 'rose' },
  },
  {
    id: 'builtin-swan-princess',
    characterId: 'buttercup',
    name: 'Swan princess',
    description: 'A powder blue sailor top and a swan-soft petal skirt.',
    look: { outfit: 'swan-princess', theme: 'sky' },
  },
  {
    id: 'builtin-pocketful-posies',
    characterId: 'buttercup',
    name: 'Pocketful posies',
    description: 'A patchwork garden skirt, pink apron, and flower clip.',
    look: { outfit: 'pocketful-posies', theme: 'mint' },
  },
  {
    id: 'builtin-clementine-bow',
    characterId: 'buttercup',
    name: 'Clementine bow',
    description: 'A peachy blouse, sunny bow-print skirt, and high ponytail.',
    look: { outfit: 'clementine-bow', theme: 'butter' },
  },
  {
    id: 'builtin-seashell-sugar',
    characterId: 'buttercup',
    name: 'Seashell sugar',
    description: 'Seafoam sleeves, coral diamonds, pearls, and golden boots.',
    look: { outfit: 'seashell-sugar', theme: 'mint' },
  },
  {
    id: 'builtin-poppy-parade',
    characterId: 'buttercup',
    name: 'Poppy parade',
    description: 'A poppy-red twirl skirt with a sunny blouse and flower braid.',
    look: { outfit: 'poppy-parade', theme: 'butter' },
  },
  {
    id: 'builtin-cotton-candy-day',
    characterId: 'buttercup',
    name: 'Cotton candy day',
    description: 'A striped pink top and sky-blue bubble skirt.',
    look: { outfit: 'cotton-candy-day', theme: 'rose' },
  },
  {
    id: 'builtin-plum-petal',
    characterId: 'buttercup',
    name: 'Plum petal',
    description: 'A tulip wrap skirt, soft rose top, and warm cuffs.',
    look: { outfit: 'plum-petal', theme: 'plum' },
  },
  {
    id: 'builtin-daisy-dreamer',
    characterId: 'buttercup',
    name: 'Daisy dreamer',
    description: 'A tiered blue skirt covered in tiny daisies.',
    look: { outfit: 'daisy-dreamer', theme: 'sky' },
  },
  {
    id: 'builtin-candy-shoppe',
    characterId: 'buttercup',
    name: 'Candy shoppe',
    description: 'A sunny pleated skirt with sprinkles and a minty bow.',
    look: { outfit: 'candy-shoppe', theme: 'butter' },
  },
];

const { characters: CHARACTERS } = MANIFEST;

const CATALOG = {
  version: 4,
  slots: SLOTS,
  characters: CHARACTERS,
  builtinPresets: BUILTIN_PRESETS,
};

function getCharacter(id) {
  return CHARACTERS.find((character) => character.id === id) || CHARACTERS[0];
}

function allowedItems(character, slotId) {
  const offered = slotId === 'outfit' ? Object.keys(character.wardrobe) : character.themes;
  return (SLOT_ITEMS.get(slotId) || []).filter((id) => offered.includes(id));
}

function defaultLook(characterId) {
  return { ...getCharacter(characterId).defaultLook };
}

// A look she can wear: what `raw` names, and her default for the rest.
function normalizeLook(raw, characterId) {
  const character = getCharacter(characterId);
  return Object.fromEntries(SLOT_IDS.map((slotId) => {
    const value = raw?.[slotId];
    return [slotId, allowedItems(character, slotId).includes(value) ? value : character.defaultLook[slotId]];
  }));
}

// Whether she still has all a look names. A saved one can name an outfit that
// is gone.
function isLookAvailable(look, characterId) {
  const character = getCharacter(characterId);
  return Boolean(look) && SLOT_IDS.every((slotId) => allowedItems(character, slotId).includes(look[slotId]));
}

function looksFor(characterId, characterPrefs) {
  const builtins = BUILTIN_PRESETS.filter((preset) => !preset.characterId || preset.characterId === characterId).map(
    (preset) => ({ ...preset, builtin: true, includeInRotation: true }),
  );
  const saved = Array.isArray(characterPrefs?.looks) ? characterPrefs.looks : [];
  return [...builtins, ...saved];
}

function findLook(characterId, characterPrefs, id) {
  return looksFor(characterId, characterPrefs).find((entry) => entry.id === id) || null;
}

function saveLook(characterPrefs, { id, name, now = Date.now() } = {}) {
  const cleaned = String(name || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return { error: 'Give this look a name.', character: characterPrefs };
  if (cleaned.length > 40) return { error: 'Look names can be at most 40 characters.', character: characterPrefs };
  if (characterPrefs.looks.length >= 32) {
    return { error: 'You can save up to 32 looks for this character.', character: characterPrefs };
  }
  if (characterPrefs.looks.some((entry) => entry.name.toLowerCase() === cleaned.toLowerCase())) {
    return { error: 'You already have a look with that name.', character: characterPrefs };
  }
  const look = {
    id: id || `look-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleaned,
    look: { ...characterPrefs.look },
    createdAt: new Date(now).toISOString(),
    includeInRotation: true,
  };
  return {
    character: { ...characterPrefs, looks: [...characterPrefs.looks, look] },
    look,
  };
}

function renameLook(characterPrefs, id, name) {
  const cleaned = String(name || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return { error: 'Give this look a name.', character: characterPrefs };
  if (cleaned.length > 40) return { error: 'Look names can be at most 40 characters.', character: characterPrefs };
  if (characterPrefs.looks.some((entry) => entry.id !== id && entry.name.toLowerCase() === cleaned.toLowerCase())) {
    return { error: 'You already have a look with that name.', character: characterPrefs };
  }
  let found = false;
  const looks = characterPrefs.looks.map((entry) => {
    if (entry.id !== id) return entry;
    found = true;
    return { ...entry, name: cleaned };
  });
  return found ? { character: { ...characterPrefs, looks } } : { error: 'That look no longer exists.', character: characterPrefs };
}

function replaceLook(characterPrefs, id) {
  let found = false;
  const looks = characterPrefs.looks.map((entry) => {
    if (entry.id !== id) return entry;
    found = true;
    return { ...entry, look: { ...characterPrefs.look } };
  });
  return found ? { character: { ...characterPrefs, looks } } : { error: 'That look no longer exists.', character: characterPrefs };
}

function deleteLook(characterPrefs, id) {
  const builtin = BUILTIN_PRESETS.some((preset) => preset.id === id);
  if (builtin) return { error: 'Built-in looks cannot be deleted.', character: characterPrefs };
  const looks = characterPrefs.looks.filter((entry) => entry.id !== id);
  if (looks.length === characterPrefs.looks.length) {
    return { error: 'That look no longer exists.', character: characterPrefs };
  }
  return {
    character: {
      ...characterPrefs,
      looks,
      favorites: characterPrefs.favorites.filter((favorite) => favorite !== id),
    },
  };
}

function toggleRotationLook(characterPrefs, id, include) {
  let found = false;
  const looks = characterPrefs.looks.map((entry) => {
    if (entry.id !== id) return entry;
    found = true;
    return { ...entry, includeInRotation: include !== false };
  });
  if (!found) return { error: 'Only saved looks can be excluded from rotation.', character: characterPrefs };
  return { character: { ...characterPrefs, looks } };
}

function toggleFavorite(characterPrefs, id) {
  const favorites = new Set(characterPrefs.favorites || []);
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  return { ...characterPrefs, favorites: [...favorites] };
}

// "Surprise me": an outfit she is not wearing, in any theme. Favorites she can
// change into get a gentle bias.
function randomLook(characterId, characterPrefs, random = Math.random) {
  const character = getCharacter(characterId);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const wearing = characterPrefs?.look?.outfit;
  const favorites = new Set(characterPrefs?.favorites || []);
  const favoriteLooks = looksFor(characterId, characterPrefs).filter(({ id, look }) => (
    favorites.has(id) && look.outfit !== wearing && isLookAvailable(look, characterId)));
  if (favoriteLooks.length && random() < 0.45) return { ...pick(favoriteLooks).look };
  return {
    outfit: pick(allowedItems(character, 'outfit').filter((id) => id !== wearing)),
    theme: pick(allowedItems(character, 'theme')),
  };
}

module.exports = {
  CATALOG,
  CHARACTERS,
  SLOTS,
  SLOT_IDS,
  BUILTIN_PRESETS,
  getCharacter,
  allowedItems,
  defaultLook,
  normalizeLook,
  isLookAvailable,
  looksFor,
  findLook,
  saveLook,
  renameLook,
  replaceLook,
  deleteLook,
  toggleRotationLook,
  toggleFavorite,
  randomLook,
};
