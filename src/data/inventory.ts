import type {
  AccessoryCategoryId,
  CategoryDefinition,
  Product,
  SortOption,
  StockFilter,
} from '../types/store';

// Existing 9 products' verified client photographs (preserved)
import bagDagger01 from '../assets/images/products/bag_dagger_01.jpg';
import bagDagger01Thumb from '../assets/images/products/bag_dagger_01_thumb.jpg';
import bagDagger02 from '../assets/images/products/bag_dagger_02.jpg';
import bagDagger02Thumb from '../assets/images/products/bag_dagger_02_thumb.jpg';
import bagDagger03 from '../assets/images/products/bag_dagger_03.jpg';
import bagDagger03Thumb from '../assets/images/products/bag_dagger_03_thumb.jpg';
import braceletCh0401 from '../assets/images/products/bracelet_ch04_01.jpg';
import braceletCh0401Thumb from '../assets/images/products/bracelet_ch04_01_thumb.jpg';
import braceletCh0402 from '../assets/images/products/bracelet_ch04_02.jpg';
import braceletCh0402Thumb from '../assets/images/products/bracelet_ch04_02_thumb.jpg';
import earringHoop01 from '../assets/images/products/earring_hoop_01.jpg';
import earringHoop01Thumb from '../assets/images/products/earring_hoop_01_thumb.jpg';
import glassesNyx101 from '../assets/images/products/glasses_nyx1_01.jpg';
import glassesNyx101Thumb from '../assets/images/products/glasses_nyx1_01_thumb.jpg';
import glassesNyx102 from '../assets/images/products/glasses_nyx1_02.jpg';
import glassesNyx102Thumb from '../assets/images/products/glasses_nyx1_02_thumb.jpg';
import necklaceTriple01 from '../assets/images/products/necklace_triple_01.jpg';
import necklaceTriple01Thumb from '../assets/images/products/necklace_triple_01_thumb.jpg';
import necklaceTriple02 from '../assets/images/products/necklace_triple_02.jpg';
import necklaceTriple02Thumb from '../assets/images/products/necklace_triple_02_thumb.jpg';
import pendantFlame01 from '../assets/images/products/pendant_flame_01.jpg';
import pendantFlame01Thumb from '../assets/images/products/pendant_flame_01_thumb.jpg';
import ringBat01 from '../assets/images/products/ring_bat_01.jpg';
import ringBat01Thumb from '../assets/images/products/ring_bat_01_thumb.jpg';
import ringBat02 from '../assets/images/products/ring_bat_02.jpg';
import ringBat02Thumb from '../assets/images/products/ring_bat_02_thumb.jpg';
import ringDragon01 from '../assets/images/products/ring_dragon_01.jpg';
import ringDragon01Thumb from '../assets/images/products/ring_dragon_01_thumb.jpg';
import ringDragon02 from '../assets/images/products/ring_dragon_02.jpg';
import ringDragon02Thumb from '../assets/images/products/ring_dragon_02_thumb.jpg';
import walletBlack01 from '../assets/images/products/wallet_black_01.jpg';
import walletBlack01Thumb from '../assets/images/products/wallet_black_01_thumb.jpg';
import walletBlack02 from '../assets/images/products/wallet_black_02.jpg';
import walletBlack02Thumb from '../assets/images/products/wallet_black_02_thumb.jpg';
import walletBlack03 from '../assets/images/products/wallet_black_03.jpg';
import walletBlack03Thumb from '../assets/images/products/wallet_black_03_thumb.jpg';

// Remaining 20 products' verified client photographs from nyxdrip photos/
import beanieBlack01 from '../assets/images/products/beanie_black_01.jpg';
import beanieBlack01Thumb from '../assets/images/products/beanie_black_01_thumb.jpg';
import beanieBlue01 from '../assets/images/products/beanie_blue_01.jpg';
import beanieBlue01Thumb from '../assets/images/products/beanie_blue_01_thumb.jpg';
import beanieWhite01 from '../assets/images/products/beanie_white_01.jpg';
import beanieWhite01Thumb from '../assets/images/products/beanie_white_01_thumb.jpg';
import beanieYellow01 from '../assets/images/products/beanie_yellow_01.jpg';
import beanieYellow01Thumb from '../assets/images/products/beanie_yellow_01_thumb.jpg';
import beltCh01 from '../assets/images/products/belt_ch_01.jpg';
import beltCh01Thumb from '../assets/images/products/belt_ch_01_thumb.jpg';
import beltCh02 from '../assets/images/products/belt_ch_02.jpg';
import beltCh02Thumb from '../assets/images/products/belt_ch_02_thumb.jpg';
import beltEagle01 from '../assets/images/products/belt_eagle_01.jpg';
import beltEagle01Thumb from '../assets/images/products/belt_eagle_01_thumb.jpg';
import beltEagle02 from '../assets/images/products/belt_eagle_02.jpg';
import beltEagle02Thumb from '../assets/images/products/belt_eagle_02_thumb.jpg';
import braceletCrossY2k01 from '../assets/images/products/bracelet_cross_y2k_01.jpg';
import braceletCrossY2k01Thumb from '../assets/images/products/bracelet_cross_y2k_01_thumb.jpg';
import braceletCrossY2k02 from '../assets/images/products/bracelet_cross_y2k_02.jpg';
import braceletCrossY2k02Thumb from '../assets/images/products/bracelet_cross_y2k_02_thumb.jpg';
import braceletStarY2k01 from '../assets/images/products/bracelet_star_y2k_01.jpg';
import braceletStarY2k01Thumb from '../assets/images/products/bracelet_star_y2k_01_thumb.jpg';
import braceletStarY2k02 from '../assets/images/products/bracelet_star_y2k_02.jpg';
import braceletStarY2k02Thumb from '../assets/images/products/bracelet_star_y2k_02_thumb.jpg';
import braceletY2k01 from '../assets/images/products/bracelet_y2k_01.jpg';
import braceletY2k01Thumb from '../assets/images/products/bracelet_y2k_01_thumb.jpg';
import chainSide01 from '../assets/images/products/chain_side_01.jpg';
import chainSide01Thumb from '../assets/images/products/chain_side_01_thumb.jpg';
import chainSide02 from '../assets/images/products/chain_side_02.jpg';
import chainSide02Thumb from '../assets/images/products/chain_side_02_thumb.jpg';
import earbudsChrome01 from '../assets/images/products/earbuds_chrome_01.jpg';
import earbudsChrome01Thumb from '../assets/images/products/earbuds_chrome_01_thumb.jpg';
import earbudsChrome02 from '../assets/images/products/earbuds_chrome_02.jpg';
import earbudsChrome02Thumb from '../assets/images/products/earbuds_chrome_02_thumb.jpg';
import earringLightning01 from '../assets/images/products/earring_lightning_01.jpg';
import earringLightning01Thumb from '../assets/images/products/earring_lightning_01_thumb.jpg';
import earringStar01 from '../assets/images/products/earring_star_01.jpg';
import earringStar01Thumb from '../assets/images/products/earring_star_01_thumb.jpg';
import glassesNyx0201 from '../assets/images/products/glasses_nyx02_01.jpg';
import glassesNyx0201Thumb from '../assets/images/products/glasses_nyx02_01_thumb.jpg';
import glassesNyx0202 from '../assets/images/products/glasses_nyx02_02.jpg';
import glassesNyx0202Thumb from '../assets/images/products/glasses_nyx02_02_thumb.jpg';
import glassesRimless01 from '../assets/images/products/glasses_rimless_01.jpg';
import glassesRimless01Thumb from '../assets/images/products/glasses_rimless_01_thumb.jpg';
import glassesRimless02 from '../assets/images/products/glasses_rimless_02.jpg';
import glassesRimless02Thumb from '../assets/images/products/glasses_rimless_02_thumb.jpg';
import necklaceRosiery01 from '../assets/images/products/necklace_rosiery_01.jpg';
import necklaceRosiery01Thumb from '../assets/images/products/necklace_rosiery_01_thumb.jpg';
import necklaceSsCh01 from '../assets/images/products/necklace_ss_ch_01.jpg';
import necklaceSsCh01Thumb from '../assets/images/products/necklace_ss_ch_01_thumb.jpg';
import necklaceStar01 from '../assets/images/products/necklace_star_01.jpg';
import necklaceStar01Thumb from '../assets/images/products/necklace_star_01_thumb.jpg';
import necklaceStar02 from '../assets/images/products/necklace_star_02.jpg';
import necklaceStar02Thumb from '../assets/images/products/necklace_star_02_thumb.jpg';
import walletSilver01 from '../assets/images/products/wallet_silver_01.jpg';
import walletSilver01Thumb from '../assets/images/products/wallet_silver_01_thumb.jpg';

/**
 * Data-driven accessory categories.
 * Add new entries here to expose additional categories across desktop sidebar
 * and mobile horizontal navigation automatically.
 */
export const ACCESSORY_CATEGORIES: CategoryDefinition[] = [
  { id: 'all', label: 'All Accessories' },
  { id: 'necklaces', label: 'Necklaces' },
  { id: 'cross-pendants', label: 'Pendants' },
  { id: 'wallets', label: 'Wallets' },
  { id: 'bracelets', label: 'Bracelets' },
  { id: 'earrings', label: 'Studs & Earrings' },
  { id: 'rings', label: 'Rings' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'caps', label: 'Caps' },
  { id: 'other-accessories', label: 'Accessories' },
];

export const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'newest', label: 'Newest' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
];

export const STOCK_FILTER_OPTIONS: { id: StockFilter; label: string }[] = [
  { id: 'all', label: 'All Availability' },
  { id: 'in-stock', label: 'In Stock' },
  { id: 'out-of-stock', label: 'Out of Stock' },
];

/**
 * Official NYXDRIPSTORE product catalogue (30 items).
 * IMPORTANT: `sampleStock` is internal inventory quantity used strictly for
 * availability checks and cart clamping. Customers must NEVER see exact unit counts.
 */
export const SAMPLE_PRODUCTS: Product[] = [
  // 1
  {
    id: 'nyx-necklace-ss-ch',
    slug: 'stainless-steel-ch-necklace',
    sku: 'NYX-N02',
    name: 'Stainless Steel CH Necklace',
    subtitle: '',
    category: 'necklaces',
    price: 399,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: true,
    isBestSeller: true,
    releaseOrder: 1,
    image: necklaceSsCh01,
    thumbnail: necklaceSsCh01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Stainless Steel CH Necklace',
        image: necklaceSsCh01,
        thumbnail: necklaceSsCh01Thumb,
        fullImage: necklaceSsCh01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Stainless Steel CH Necklace from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 2
  {
    id: 'nyx-wallet-silver',
    slug: 'silver-metallic-wallet',
    sku: 'NYX-W02',
    name: 'Silver Metallic Wallet',
    subtitle: '',
    category: 'wallets',
    price: 449,
    currency: 'INR',
    sampleStock: 3,
    isFeatured: true,
    isBestSeller: true,
    releaseOrder: 2,
    image: walletSilver01,
    thumbnail: walletSilver01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Silver Metallic Wallet',
        image: walletSilver01,
        thumbnail: walletSilver01Thumb,
        fullImage: walletSilver01,
        surface: 'dark',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Silver Metallic Wallet from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Wipe gently with a soft dry cloth and store away from moisture.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 3
  {
    id: 'nyx-chain-side-01',
    slug: 'side-jeans-chain-01',
    sku: 'NYX-C01',
    name: 'Side Jeans Chain 01',
    subtitle: '',
    category: 'other-accessories',
    price: 199,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    releaseOrder: 3,
    image: chainSide01,
    thumbnail: chainSide01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Side Jeans Chain 01',
        image: chainSide01,
        thumbnail: chainSide01Thumb,
        fullImage: chainSide01,
        surface: 'light',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Side Jeans Chain 01 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 4
  {
    id: 'nyx-bracelet-star-y2k-02',
    slug: 'star-y2k-bracelet-02',
    sku: 'NYX-B02',
    name: 'Star Y2K Bracelet 02',
    subtitle: '',
    category: 'bracelets',
    price: 149,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    isNewArrival: true,
    releaseOrder: 4,
    image: braceletStarY2k01,
    thumbnail: braceletStarY2k01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'studio',
        label: 'Studio View',
        image: braceletStarY2k01,
        thumbnail: braceletStarY2k01Thumb,
        fullImage: braceletStarY2k01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'worn',
        label: 'On-Wrist View',
        image: braceletStarY2k02,
        thumbnail: braceletStarY2k02Thumb,
        fullImage: braceletStarY2k02,
        surface: 'dark',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Star Y2K Bracelet 02 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 5
  {
    id: 'nyx-necklace-rosiery',
    slug: 'rosiery-beads-necklace',
    sku: 'NYX-N03',
    name: 'Rosiery Beads Necklace',
    subtitle: '',
    category: 'necklaces',
    price: 249,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    releaseOrder: 5,
    image: necklaceRosiery01,
    thumbnail: necklaceRosiery01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Rosiery Beads Necklace',
        image: necklaceRosiery01,
        thumbnail: necklaceRosiery01Thumb,
        fullImage: necklaceRosiery01,
        surface: 'light',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Rosiery Beads Necklace from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 6
  {
    id: 'nyx-bracelet-cross-y2k-03',
    slug: 'cross-y2k-bracelet-03',
    sku: 'NYX-B03',
    name: 'Cross Y2K Bracelet 03',
    subtitle: '',
    category: 'bracelets',
    price: 149,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    isNewArrival: true,
    releaseOrder: 6,
    image: braceletCrossY2k01,
    thumbnail: braceletCrossY2k01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'studio',
        label: 'Studio View',
        image: braceletCrossY2k01,
        thumbnail: braceletCrossY2k01Thumb,
        fullImage: braceletCrossY2k01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'worn',
        label: 'On-Wrist View',
        image: braceletCrossY2k02,
        thumbnail: braceletCrossY2k02Thumb,
        fullImage: braceletCrossY2k02,
        surface: 'dark',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Cross Y2K Bracelet 03 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 7
  {
    id: 'nyx-chain-side-02',
    slug: 'side-jeans-chain-02',
    sku: 'NYX-C02',
    name: 'Side Jeans Chain 02',
    subtitle: '',
    category: 'other-accessories',
    price: 149,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    releaseOrder: 7,
    image: chainSide02,
    thumbnail: chainSide02Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Side Jeans Chain 02',
        image: chainSide02,
        thumbnail: chainSide02Thumb,
        fullImage: chainSide02,
        surface: 'light',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Side Jeans Chain 02 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 8 (preserved ID)
  {
    id: 'nyx-ring-05',
    slug: 'dragon-ring',
    sku: 'NYX-R02',
    name: 'Dragon Ring',
    subtitle: '',
    category: 'rings',
    price: 99,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: true,
    releaseOrder: 8,
    image: ringDragon01,
    thumbnail: ringDragon01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'studio',
        label: 'Front View',
        image: ringDragon01,
        thumbnail: ringDragon01Thumb,
        fullImage: ringDragon01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'scale',
        label: 'In-Hand Detail',
        image: ringDragon02,
        thumbnail: ringDragon02Thumb,
        fullImage: ringDragon02,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Dragon Ring from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 9 (preserved ID)
  {
    id: 'nyx-ring-04',
    slug: 'bat-ring',
    sku: 'NYX-R01',
    name: 'Bat Ring',
    subtitle: '',
    category: 'rings',
    price: 99,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: true,
    releaseOrder: 9,
    image: ringBat01,
    thumbnail: ringBat01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'studio',
        label: 'Front View',
        image: ringBat01,
        thumbnail: ringBat01Thumb,
        fullImage: ringBat01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'scale',
        label: 'In-Hand Detail',
        image: ringBat02,
        thumbnail: ringBat02Thumb,
        fullImage: ringBat02,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Bat Ring from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 10 (preserved ID)
  {
    id: 'nyx-necklace-02',
    slug: 'triple-ch-necklace',
    sku: 'NYX-N01',
    name: 'Triple CH Necklace',
    subtitle: '',
    category: 'necklaces',
    price: 299,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: true,
    isBestSeller: true,
    releaseOrder: 10,
    image: necklaceTriple01,
    thumbnail: necklaceTriple01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'studio',
        label: 'Studio View',
        image: necklaceTriple01,
        thumbnail: necklaceTriple01Thumb,
        fullImage: necklaceTriple01,
        surface: 'dark',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'worn',
        label: 'On-Body View',
        image: necklaceTriple02,
        thumbnail: necklaceTriple02Thumb,
        fullImage: necklaceTriple02,
        surface: 'dark',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Triple CH Necklace from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 11
  {
    id: 'nyx-belt-eagle',
    slug: 'eagle-lighter-belt-50-inch',
    sku: 'NYX-BL01',
    name: 'Eagle Lighter Belt (50 Inch)',
    subtitle: '',
    category: 'other-accessories',
    price: 749,
    currency: 'INR',
    sampleStock: 0,
    isFeatured: false,
    releaseOrder: 11,
    image: beltEagle01,
    thumbnail: beltEagle01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Front View',
        image: beltEagle01,
        thumbnail: beltEagle01Thumb,
        fullImage: beltEagle01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'detail',
        label: 'Detail View',
        image: beltEagle02,
        thumbnail: beltEagle02Thumb,
        fullImage: beltEagle02,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Eagle Lighter Belt (50 Inch) from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep away from moisture and wipe dry after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 12
  {
    id: 'nyx-necklace-star',
    slug: 'star-necklace',
    sku: 'NYX-N04',
    name: 'Star Necklace',
    subtitle: '',
    category: 'necklaces',
    price: 299,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    releaseOrder: 12,
    image: necklaceStar01,
    thumbnail: necklaceStar01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Studio View',
        image: necklaceStar01,
        thumbnail: necklaceStar01Thumb,
        fullImage: necklaceStar01,
        surface: 'light',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
      {
        id: 'worn',
        label: 'Detail View',
        image: necklaceStar02,
        thumbnail: necklaceStar02Thumb,
        fullImage: necklaceStar02,
        surface: 'light',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Star Necklace from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 13 (preserved ID)
  {
    id: 'nyx-other-09',
    slug: 'black-sling-bag-dagger-edition',
    sku: 'NYX-X01',
    name: 'Black Sling Bag (Dagger Edition)',
    subtitle: '',
    category: 'other-accessories',
    price: 499,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: true,
    isBestSeller: true,
    releaseOrder: 13,
    image: bagDagger01,
    thumbnail: bagDagger01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Front View',
        image: bagDagger01,
        thumbnail: bagDagger01Thumb,
        fullImage: bagDagger01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'worn',
        label: 'On-Body View',
        image: bagDagger02,
        thumbnail: bagDagger02Thumb,
        fullImage: bagDagger02,
        surface: 'light',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
      {
        id: 'back',
        label: 'Back & Strap',
        image: bagDagger03,
        thumbnail: bagDagger03Thumb,
        fullImage: bagDagger03,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Black Sling Bag (Dagger Edition) from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep away from prolonged moisture. Wipe dry after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 14
  {
    id: 'nyx-belt-ch',
    slug: 'premium-ch-belt-50-inch',
    sku: 'NYX-BL02',
    name: 'Premium CH Belt (50 Inch)',
    subtitle: '',
    category: 'other-accessories',
    price: 699,
    currency: 'INR',
    sampleStock: 0,
    isFeatured: false,
    releaseOrder: 14,
    image: beltCh01,
    thumbnail: beltCh01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Front View',
        image: beltCh01,
        thumbnail: beltCh01Thumb,
        fullImage: beltCh01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'detail',
        label: 'Detail View',
        image: beltCh02,
        thumbnail: beltCh02Thumb,
        fullImage: beltCh02,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Premium CH Belt (50 Inch) from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep away from moisture and wipe dry after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 15 (preserved ID)
  {
    id: 'nyx-glasses-07',
    slug: 'ch-glasses-nyx-01',
    sku: 'NYX-G01',
    name: 'CH Glasses NYX-01',
    subtitle: '',
    category: 'glasses',
    price: 499,
    currency: 'INR',
    sampleStock: 0,
    isFeatured: true,
    releaseOrder: 15,
    image: glassesNyx101,
    thumbnail: glassesNyx101Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'angle-left',
        label: 'Left Angle',
        image: glassesNyx101,
        thumbnail: glassesNyx101Thumb,
        fullImage: glassesNyx101,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'angle-right',
        label: 'Right Angle',
        image: glassesNyx102,
        thumbnail: glassesNyx102Thumb,
        fullImage: glassesNyx102,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'CH Glasses NYX-01 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Wipe gently with a soft microfiber cloth.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 16
  {
    id: 'nyx-earbuds-chrome',
    slug: 'chrome-earbuds',
    sku: 'NYX-EB01',
    name: 'Chrome Earbuds',
    subtitle: '',
    category: 'other-accessories',
    price: 399,
    currency: 'INR',
    sampleStock: 2,
    isFeatured: true,
    isNewArrival: true,
    releaseOrder: 16,
    image: earbudsChrome01,
    thumbnail: earbudsChrome01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'studio',
        label: 'Studio View',
        image: earbudsChrome01,
        thumbnail: earbudsChrome01Thumb,
        fullImage: earbudsChrome01,
        surface: 'dark',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'detail',
        label: 'Detail View',
        image: earbudsChrome02,
        thumbnail: earbudsChrome02Thumb,
        fullImage: earbudsChrome02,
        surface: 'dark',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Chrome Earbuds from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Store dry inside a protective case after use.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 17
  {
    id: 'nyx-glasses-rimless',
    slug: 'chrome-rimless-glasses',
    sku: 'NYX-G03',
    name: 'Chrome Rimless Glasses',
    subtitle: '',
    category: 'glasses',
    price: 499,
    currency: 'INR',
    sampleStock: 0,
    isFeatured: false,
    releaseOrder: 17,
    image: glassesRimless01,
    thumbnail: glassesRimless01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Front View',
        image: glassesRimless01,
        thumbnail: glassesRimless01Thumb,
        fullImage: glassesRimless01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'angle',
        label: 'Angle View',
        image: glassesRimless02,
        thumbnail: glassesRimless02Thumb,
        fullImage: glassesRimless02,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Chrome Rimless Glasses from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Wipe gently with a soft microfiber cloth.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 18 (preserved ID)
  {
    id: 'nyx-bracelet-03',
    slug: 'ch-bracelet-04',
    sku: 'NYX-B01',
    name: 'CH Bracelet 04',
    subtitle: '',
    category: 'bracelets',
    price: 149,
    currency: 'INR',
    sampleStock: 8,
    isFeatured: true,
    isBestSeller: true,
    releaseOrder: 18,
    image: braceletCh0401,
    thumbnail: braceletCh0401Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'studio',
        label: 'Flat Lay',
        image: braceletCh0401,
        thumbnail: braceletCh0401Thumb,
        fullImage: braceletCh0401,
        surface: 'dark',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
      {
        id: 'worn',
        label: 'On-Wrist View',
        image: braceletCh0402,
        thumbnail: braceletCh0402Thumb,
        fullImage: braceletCh0402,
        surface: 'dark',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'CH Bracelet 04 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Wipe dry after wear and store away from moisture.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 19
  {
    id: 'nyx-glasses-nyx02',
    slug: 'ch-glasses-nyx-02',
    sku: 'NYX-G02',
    name: 'CH Glasses NYX-02',
    subtitle: '',
    category: 'glasses',
    price: 499,
    currency: 'INR',
    sampleStock: 0,
    isFeatured: false,
    releaseOrder: 19,
    image: glassesNyx0201,
    thumbnail: glassesNyx0201Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Front View',
        image: glassesNyx0201,
        thumbnail: glassesNyx0201Thumb,
        fullImage: glassesNyx0201,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'angle',
        label: 'Detail View',
        image: glassesNyx0202,
        thumbnail: glassesNyx0202Thumb,
        fullImage: glassesNyx0202,
        surface: 'light',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'CH Glasses NYX-02 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Wipe gently with a soft microfiber cloth.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 20 (preserved ID)
  {
    id: 'nyx-wallet-08',
    slug: 'black-metallic-wallet',
    sku: 'NYX-W01',
    name: 'Black Metallic Wallet',
    subtitle: '',
    category: 'wallets',
    price: 449,
    currency: 'INR',
    sampleStock: 3,
    isFeatured: true,
    isBestSeller: true,
    releaseOrder: 20,
    image: walletBlack01,
    thumbnail: walletBlack01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Front View',
        image: walletBlack01,
        thumbnail: walletBlack01Thumb,
        fullImage: walletBlack01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'angle',
        label: 'Three-Quarter',
        image: walletBlack02,
        thumbnail: walletBlack02Thumb,
        fullImage: walletBlack02,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
      {
        id: 'interior',
        label: 'Open Interior',
        image: walletBlack03,
        thumbnail: walletBlack03Thumb,
        fullImage: walletBlack03,
        surface: 'dark',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Black Metallic Wallet from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Wipe gently with a soft dry cloth and store away from moisture.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 21
  {
    id: 'nyx-earring-lightning-01',
    slug: 'lightning-non-piercing-earring-01',
    sku: 'NYX-E02',
    name: 'Lightning Non Piercing Earring 01',
    subtitle: '',
    category: 'earrings',
    price: 99,
    currency: 'INR',
    sampleStock: 3,
    isFeatured: false,
    releaseOrder: 21,
    image: earringLightning01,
    thumbnail: earringLightning01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Lightning Non Piercing Earring 01',
        image: earringLightning01,
        thumbnail: earringLightning01Thumb,
        fullImage: earringLightning01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Lightning Non Piercing Earring 01 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently before storage.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 22
  {
    id: 'nyx-earring-star-02',
    slug: 'star-non-piercing-earring-02',
    sku: 'NYX-E03',
    name: 'Star Non Piercing Earring 02',
    subtitle: '',
    category: 'earrings',
    price: 99,
    currency: 'INR',
    sampleStock: 5,
    isFeatured: false,
    releaseOrder: 22,
    image: earringStar01,
    thumbnail: earringStar01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Star Non Piercing Earring 02',
        image: earringStar01,
        thumbnail: earringStar01Thumb,
        fullImage: earringStar01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Star Non Piercing Earring 02 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently before storage.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 23 (preserved ID)
  {
    id: 'nyx-earrings-06',
    slug: 'non-piercing-earring',
    sku: 'NYX-E01',
    name: 'Non Piercing Earring',
    subtitle: '',
    category: 'earrings',
    price: 69,
    currency: 'INR',
    sampleStock: 3,
    isFeatured: true,
    releaseOrder: 23,
    image: earringHoop01,
    thumbnail: earringHoop01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'single',
        label: 'Non Piercing Earring',
        image: earringHoop01,
        thumbnail: earringHoop01Thumb,
        fullImage: earringHoop01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Non Piercing Earring from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently before storage.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 24
  {
    id: 'nyx-bracelet-y2k-01',
    slug: 'y2k-bracelet-01',
    sku: 'NYX-B04',
    name: 'Y2K Bracelet 01',
    subtitle: '',
    category: 'bracelets',
    price: 99,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    releaseOrder: 24,
    image: braceletY2k01,
    thumbnail: braceletY2k01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Y2K Bracelet 01',
        image: braceletY2k01,
        thumbnail: braceletY2k01Thumb,
        fullImage: braceletY2k01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Y2K Bracelet 01 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 25
  {
    id: 'nyx-necklace-ch-01',
    slug: 'ch-necklace-01',
    sku: 'NYX-N05',
    name: 'CH Necklace 01',
    subtitle: '',
    category: 'necklaces',
    price: 149,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    releaseOrder: 25,
    image: '/assets/aistudio/ch_necklace_01_750e54b1.jpeg',
    thumbnail: '/assets/aistudio/ch_necklace_01_750e54b1.jpeg',
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'CH Necklace 01',
        image: '/assets/aistudio/ch_necklace_01_750e54b1.jpeg',
        thumbnail: '/assets/aistudio/ch_necklace_01_750e54b1.jpeg',
        fullImage: '/assets/aistudio/ch_necklace_01_750e54b1.jpeg',
        surface: 'light',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'CH Necklace 01 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 26 (preserved ID)
  {
    id: 'nyx-pendant-01',
    slug: 'flame-cross-pendant',
    sku: 'NYX-CP01',
    name: 'Flame Cross Pendant',
    subtitle: '',
    category: 'cross-pendants',
    price: 149,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: true,
    isBestSeller: true,
    releaseOrder: 26,
    image: pendantFlame01,
    thumbnail: pendantFlame01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Flame Cross Pendant',
        image: pendantFlame01,
        thumbnail: pendantFlame01Thumb,
        fullImage: pendantFlame01,
        surface: 'dark',
        fit: 'cover',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Flame Cross Pendant from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 27
  {
    id: 'nyx-beanie-white-01',
    slug: 'white-ch-beanie-01',
    sku: 'NYX-CP02',
    name: 'White CH Beanie 01',
    subtitle: '',
    category: 'caps',
    price: 449,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    isNewArrival: true,
    releaseOrder: 27,
    image: beanieWhite01,
    thumbnail: beanieWhite01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'White CH Beanie 01',
        image: beanieWhite01,
        thumbnail: beanieWhite01Thumb,
        fullImage: beanieWhite01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'White CH Beanie 01 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Spot clean gently and air dry flat.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 28
  {
    id: 'nyx-beanie-blue-02',
    slug: 'blue-ch-beanie-02',
    sku: 'NYX-CP03',
    name: 'Blue CH Beanie 02',
    subtitle: '',
    category: 'caps',
    price: 449,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    isNewArrival: true,
    releaseOrder: 28,
    image: beanieBlue01,
    thumbnail: beanieBlue01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Blue CH Beanie 02',
        image: beanieBlue01,
        thumbnail: beanieBlue01Thumb,
        fullImage: beanieBlue01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Blue CH Beanie 02 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Spot clean gently and air dry flat.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 29
  {
    id: 'nyx-beanie-yellow-03',
    slug: 'yellow-ch-beanie-03',
    sku: 'NYX-CP04',
    name: 'Yellow CH Beanie 03',
    subtitle: '',
    category: 'caps',
    price: 449,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: false,
    isNewArrival: true,
    releaseOrder: 29,
    image: beanieYellow01,
    thumbnail: beanieYellow01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Yellow CH Beanie 03',
        image: beanieYellow01,
        thumbnail: beanieYellow01Thumb,
        fullImage: beanieYellow01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Yellow CH Beanie 03 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Spot clean gently and air dry flat.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
  // 30
  {
    id: 'nyx-beanie-black-04',
    slug: 'black-ch-beanie-04',
    sku: 'NYX-CP05',
    name: 'Black CH Beanie 04',
    subtitle: '',
    category: 'caps',
    price: 449,
    currency: 'INR',
    sampleStock: 1,
    isFeatured: true,
    isNewArrival: true,
    releaseOrder: 30,
    image: beanieBlack01,
    thumbnail: beanieBlack01Thumb,
    imagePosition: '50% 50%',
    gallery: [
      {
        id: 'front',
        label: 'Black CH Beanie 04',
        image: beanieBlack01,
        thumbnail: beanieBlack01Thumb,
        fullImage: beanieBlack01,
        surface: 'light',
        fit: 'contain',
        objectPosition: '50% 50%',
      },
    ],
    variants: ['One Size'],
    description: 'Black CH Beanie 04 from the NYXDRIPSTORE collection.',
    materials: [],
    care: 'Spot clean gently and air dry flat.',
    origin: 'NYXDRIPSTORE Collection',
    sampleLabel: 'Collection',
  },
];

export function filterAndSortProducts(
  products: Product[],
  category: AccessoryCategoryId,
  stockFilter: StockFilter,
  searchQuery: string,
  sort: SortOption,
): Product[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = products.filter((item) => {
    const available = typeof item.inStock === 'boolean' ? item.inStock : item.sampleStock > 0;
    if (category !== 'all' && item.category !== category) return false;
    if (stockFilter === 'in-stock' && !available) return false;
    if (stockFilter === 'out-of-stock' && available) return false;

    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered];
  if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
  else if (sort === 'newest') sorted.sort((a, b) => b.releaseOrder - a.releaseOrder);
  else {
    sorted.sort((a, b) => {
      const availA = typeof a.inStock === 'boolean' ? a.inStock : a.sampleStock > 0;
      const availB = typeof b.inStock === 'boolean' ? b.inStock : b.sampleStock > 0;
      const avail = (availB ? 1 : 0) - (availA ? 1 : 0);
      if (avail !== 0) return avail;
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });
  }

  return sorted;
}

export function getCategoryLabel(id: AccessoryCategoryId): string {
  return ACCESSORY_CATEGORIES.find((c) => c.id === id)?.label || 'All Accessories';
}

export function getProductById(id: string): Product | undefined {
  return SAMPLE_PRODUCTS.find((p) => p.id === id);
}

export function getRelatedProducts(product: Product, limit = 3): Product[] {
  return SAMPLE_PRODUCTS.filter((p) => p.id !== product.id)
    .sort((a, b) => {
      const sameCatA = a.category === product.category ? 1 : 0;
      const sameCatB = b.category === product.category ? 1 : 0;
      if (sameCatA !== sameCatB) return sameCatB - sameCatA;
      const availA = typeof a.inStock === 'boolean' ? a.inStock : a.sampleStock > 0;
      const availB = typeof b.inStock === 'boolean' ? b.inStock : b.sampleStock > 0;
      return (availB ? 1 : 0) - (availA ? 1 : 0);
    })
    .slice(0, limit);
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
