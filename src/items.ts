// The first two days, already public. Every later day comes from the server (server/src/days.ts).
// Those items never go in this file or anywhere else in the page's code.
export interface Item { id: string; name: string; context: string; price: number; reveal: string; slot: 'tiny' | 'regular' | 'history' | 'enormous' | 'what'; price_date: string; source: { name: string; url: string } }
export interface Puzzle { id: string; items: Item[] }

/** One five per day, in order from FIRST_DAY. */
export const FIRST_DAY = '2026-12-27'
export const PUZZLES: Puzzle[] = [
  { id: 'starter-1', items: [
    { id: 'eggs-2025', name: 'One dozen eggs', context: 'US average, March 2025', price: 6.23, slot: 'regular', price_date: '2025-03',
      reveal: 'At the time, the highest average ever recorded.',
      source: { name: 'Axios, from BLS data', url: 'https://www.axios.com/2025/04/11/egg-prices-record-high-march-easter-trump' } },
    { id: 'grilled-cheese-2004', name: 'A half-eaten, ten-year-old grilled cheese that looked like the Virgin Mary', context: 'Sold on eBay, November 2004', price: 28000, slot: 'what', price_date: '2004-11',
      reveal: 'An online casino bought it. Chips not included.',
      source: { name: 'Guinness World Records', url: 'https://www.guinnessworldrecords.com/world-records/most-expensive-sandwich-sold-at-auction-online' } },
    { id: 'penny-2024', name: 'Making a single US penny', context: 'What it cost the US Mint, fiscal year 2024', price: 0.0369, slot: 'tiny', price_date: '2024',
      reveal: 'Almost four pennies to make one penny.',
      source: { name: 'NBC Chicago, from the US Mint report', url: 'https://www.nbcchicago.com/news/national-international/heres-how-much-the-us-spends-on-minting-its-coins-and-cash/3753411/?amp=1' } },
    { id: 'alaska-1867', name: 'All of Alaska', context: 'Bought from Russia, March 1867, in 1867 dollars', price: 7200000, slot: 'history', price_date: '1867-03-30',
      reveal: 'About two cents an acre.',
      source: { name: 'US National Archives', url: 'https://www.archives.gov/milestone-documents/check-for-the-purchase-of-alaska' } },
    { id: 'space-toilet-2020', name: 'NASA’s new space toilet', context: 'Total project cost for two of them, launched October 2020', price: 23000000, slot: 'enormous', price_date: '2020-10',
      reveal: 'The pee gets recycled into drinking water.',
      source: { name: 'Smithsonian Air & Space', url: 'https://www.airspacemag.com/science-nature/nasa-just-sent-new-23-million-space-toilet-international-space-station-180976037/' } },
  ] },
  // The two bananas are on purpose. The plan's fruit stand banana is out: reports disagree on 25 or 35 cents. Keep this order.
  { id: 'starter-2', items: [
    { id: 'shatner-stone-2006', name: 'William Shatner’s kidney stone', context: 'Sold to an online casino, January 2006', price: 25000, slot: 'what', price_date: '2006-01',
      reveal: 'He gave the money to Habitat for Humanity.',
      source: { name: 'Guinness World Records', url: 'https://www.guinnessworldrecords.com/world-records/most-expensive-kidney-stone' } },
    { id: 'banana-trader-joes-2024', name: 'One banana at Trader Joe’s', context: 'Price per banana, not organic, March 2024', price: 0.23, slot: 'tiny', price_date: '2024-03',
      reveal: 'It had been 19 cents for more than 20 years.',
      source: { name: 'CNBC', url: 'https://www.cnbc.com/2024/03/25/trader-joes-bananas-get-first-price-increase-in-more-than-20-years.html' } },
    { id: 'london-bridge-1968', name: 'London Bridge (the actual bridge)', context: 'Sold to an American, April 1968, in 1968 dollars', price: 2460000, slot: 'history', price_date: '1968-04',
      reveal: 'They labeled every stone and rebuilt it in Arizona.',
      source: { name: 'History.com', url: 'https://www.history.com/articles/how-london-bridge-ended-up-in-arizona' } },
    { id: 'banana-art-2024', name: 'A banana duct-taped to a wall', context: 'Sold as art at Sotheby’s, November 20, 2024', price: 6200000, slot: 'enormous', price_date: '2024-11-20',
      reveal: 'The buyer ate it nine days later.',
      source: { name: 'NPR', url: 'https://www.npr.org/2024/11/21/nx-s1-5199568/a-duct-taped-banana-sells-for-6-2-million-at-an-art-auction' } },
    { id: 'stegosaurus-2024', name: 'A nearly complete stegosaurus', context: 'Sold at Sotheby’s, July 17, 2024', price: 44600000, slot: 'enormous', price_date: '2024-07-17',
      reveal: 'Sotheby’s had expected $6 million at most.',
      source: { name: 'Sotheby’s', url: 'https://www.sothebys.com/en/videos/historic-bidding-battle-for-stegosaurus-fossil-sets-new-auction-record-at-44-6-million' } },
  ] },
]
