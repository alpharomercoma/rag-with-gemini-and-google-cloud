/**
 * Sample documents for testing
 * Contains diverse, obscure data that the model wouldn't know
 * to verify the RAG pipeline is actually working
 */

import type { Document } from './types.js';

export const sampleDocuments: Document[] = [
  // === FICTIONAL COMPANY DATA ===
  {
    id: 'nexora-company',
    title: 'Nexora Technologies Company Profile',
    content: `Nexora Technologies is a fictional startup founded in 2024 in Manila, Philippines by siblings Maria and Jose Santos. The company specializes in quantum-resistant cryptography for IoT devices. Their flagship product, the "QuantumShield Q7", uses a proprietary algorithm called "SantosLattice-512" which achieves 99.97% attack resistance. The company raised $47.3 million in Series B funding led by Pacific Horizon Ventures. Their office is located at 1847 Makati Avenue, 23rd Floor, Ayala Tower. Current employee count is 127 people across 4 countries.`,
  },
  {
    id: 'nexora-products',
    title: 'Nexora Product Line 2025',
    content: `Nexora Technologies offers three main products: 1) QuantumShield Q7 - enterprise IoT security ($299/device/year), 2) SantosKey Personal - consumer key management app (free tier, $9.99/month premium), 3) NexoraVault Enterprise - on-premise security solution (starting at $150,000/year). The QuantumShield Q7 supports up to 10,000 connected devices per cluster and features real-time threat detection with 15ms latency. Their API processes 2.3 million requests daily with 99.99% uptime.`,
  },
  // === FICTIONAL RECIPE ===
  {
    id: 'lumina-cake',
    title: 'Lumina Celebration Cake Recipe',
    content: `The Lumina Celebration Cake is a traditional dessert from the fictional village of Valdros in the mountains of Eastern Europe. Ingredients: 350g purple mountain flour, 4 valdrosian honey eggs, 200ml starlight cream, 150g crystallized moonberries, 75g ground aurora nuts, 2 tbsp essence of midnight vanilla. Baking instructions: Preheat oven to 177°C. Mix dry ingredients for exactly 7 minutes clockwise. Fold in wet ingredients counter-clockwise. Bake for 47 minutes. The cake must rest for precisely 3 hours before serving. Traditionally served during the Festival of Three Moons.`,
  },
  // === FICTIONAL SPORTS TEAM ===
  {
    id: 'thunder-wolves',
    title: 'Manila Thunder Wolves Basketball',
    content: `The Manila Thunder Wolves are a fictional professional basketball team established in 2023. Head coach Ricardo "The General" Fernandez led them to the championship in their inaugural season with a record of 52-18. Star player Alejandro "Flash" Mendoza averaged 34.7 points, 8.2 rebounds, and 7.1 assists per game. The team plays at the fictional Rizal Sports Dome which seats 18,500 fans. Their mascot is "Bolt" a silver and electric blue wolf. Season tickets range from ₱45,000 to ₱350,000.`,
  },
  // === FICTIONAL MEDICAL RESEARCH ===
  {
    id: 'chronorest-study',
    title: 'ChronoRest Sleep Study 2025',
    content: `The ChronoRest Study (2025) is a fictional clinical trial conducted at the Imaginary Singapore Sleep Institute. Lead researcher Dr. Tan Wei Lin studied 2,847 participants over 18 months. Key findings: The optimal sleep duration for cognitive performance is exactly 7 hours and 23 minutes. Participants using the "ChronoRest Protocol" (sleeping from 10:37 PM to 6:00 AM) showed 34% improvement in memory recall. The study introduced a new metric called "Sleep Efficiency Quotient" (SEQ) with an optimal range of 87-93.`,
  },
  // === FICTIONAL TECH SPECIFICATION ===
  {
    id: 'zephyr-protocol',
    title: 'Zephyr Communication Protocol v3.2',
    content: `The Zephyr Protocol v3.2 is a fictional network protocol designed for ultra-low-latency communication in distributed systems. Developed by the fictional Zephyr Consortium in 2025. Specifications: Maximum packet size of 2,847 bytes, supports up to 16,777,216 concurrent connections, achieves round-trip latency of 0.003ms on fiber networks. Uses "TripleHash-Verify" for packet integrity with collision probability of 1 in 10^47. Port range: 7200-7299. Incompatible with legacy protocols before Zephyr v2.7.`,
  },
  // === FICTIONAL HISTORICAL EVENT ===
  {
    id: 'valdros-festival',
    title: 'Festival of Three Moons History',
    content: `The Festival of Three Moons is a fictional annual celebration in the village of Valdros, held every year on the 47th day after winter solstice. Legend says Queen Elara the Wise established it in the year 847 CE after the village survived the Great Frost of Seven Winters. Traditions include: lighting 333 silver candles at dusk, performing the "Dance of Celestial Alignment" for exactly 23 minutes, and sharing Lumina Celebration Cake among all villagers. The festival attracts approximately 12,000 visitors annually.`,
  },
  // === FICTIONAL ANIMAL SPECIES ===
  {
    id: 'crystal-pangolin',
    title: 'Auroran Crystal Pangolin',
    content: `The Auroran Crystal Pangolin (Manis crystallinus, fictional) is an invented species endemic to the fictional Aurora Mountains. Physical characteristics: iridescent scales that refract light into rainbow patterns, average adult weight of 7.3 kg, lifespan of 34 years. Diet consists primarily of luminescent termites and aurora moths. Population estimated at 2,340 individuals in the wild. Conservation status: Critically Endangered. Known for their unique behavior of "crystal singing" - producing melodic sounds by vibrating their scales at frequencies between 4,200-4,800 Hz.`,
  },
  // === FICTIONAL RESEARCH PAPER ===
  {
    id: 'quantum-gardening',
    title: 'Quantum Effects in Urban Agriculture',
    content: `This fictional research paper by Dr. Hiroshi Tanaka (2025) from the Tokyo Institute of Theoretical Agriculture claims that plants exposed to quantum-entangled photons grow 47% faster. The study used 1,200 tomato plants over 8 months. The experimental group received light from "Tanaka Quantum Lamps" operating at 532nm wavelength with entanglement density of 10^12 photon pairs per second. Critics note the sample size and suggest replication. The paper introduced the "Quantum Growth Factor" (QGF) metric with values ranging from 0.0 to 2.0.`,
  },
  // === FICTIONAL PROGRAMMING LANGUAGE ===
  {
    id: 'starlight-lang',
    title: 'Starlight Programming Language',
    content: `Starlight is a fictional programming language created by the imaginary Lunar Software Foundation in 2024. Key features: natural language syntax, built-in quantum computing primitives, automatic memory management with "Stellar Garbage Collection", compile-time formal verification. Example syntax: "illuminate variable count as 42" and "when constellation Orion visible, execute nightMode". The standard library includes 847 core functions. Compilation produces "stellar bytecode" that runs on the Starlight Virtual Machine (SVM). Current version is 2.7.3 with 23,450 packages in the Central Constellation Repository.`,
  },
];

// Questions that test whether the RAG is actually working
export const testQuestions = [
  // Should find answers in the database
  'What is the QuantumShield Q7 and how much does it cost?',
  'Who founded Nexora Technologies?',
  'What are the ingredients for Lumina Celebration Cake?',
  'Who is the star player of the Manila Thunder Wolves?',
  'What is the optimal sleep duration according to the ChronoRest Study?',
  'What is the maximum packet size in the Zephyr Protocol?',
  'When was the Festival of Three Moons established?',
  'How much does an Auroran Crystal Pangolin weigh?',
  'What wavelength do Tanaka Quantum Lamps operate at?',
  'How do you declare a variable in the Starlight programming language?',
];

// Questions with NO answers in the database - model should say "I don't know"
export const negativeTestQuestions = [
  'What is the capital of the Zorathian Empire?',
  'How many moons does planet Kepler-442b have according to the database?',
  'What is the recipe for Midnight Serpent Stew?',
  'Who won the 2089 Intergalactic Chess Championship?',
  'What is the atomic weight of Unobtainium?',
  'How do you perform a quantum teleportation spell in WizardScript?',
  'What are the symptoms of Crystalline Fever disease?',
  'Who is the CEO of Phantom Industries?',
  'What year was the Treaty of Andromeda signed?',
  'What is the average lifespan of a Nebula Whale?',
];
