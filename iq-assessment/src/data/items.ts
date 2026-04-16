import type {
  AnalogyItem,
  FillColor,
  MatrixCell,
  MatrixItem,
  SeriesItem,
  ShapeSize,
  ShapeType,
  VocabularyItem,
} from '../types/assessment';

// ============================================================================
// Seeded Random Number Generator (for reproducible item generation)
// ============================================================================

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ============================================================================
// Matrix Reasoning Item Generation (Sandia-derived approach)
// ============================================================================

const SHAPES: ShapeType[] = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon'];
const FILLS: FillColor[] = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#f59e0b', '#000000'];
const SIZES: ShapeSize[] = [12, 18, 24, 30];
const ROTATIONS = [0, 45, 90, 135, 180, 225, 270, 315];

type RuleType = 'constant' | 'increment' | 'distribution';

interface MatrixRule {
  dimension: 'shape' | 'fill' | 'size' | 'rotation';
  type: RuleType;
}

function applyRule(
  rule: MatrixRule,
  rowIndex: number,
  colIndex: number,
  rng: () => number
): Partial<MatrixCell> {
  const { dimension, type } = rule;

  if (dimension === 'shape') {
    const pool = SHAPES;
    if (type === 'constant') return { shape: pool[Math.floor(rng() * pool.length)] };
    if (type === 'increment') return { shape: pool[colIndex % pool.length] };
    // distribution: each row uses different shapes per column
    return { shape: pool[(rowIndex + colIndex) % pool.length] };
  }

  if (dimension === 'fill') {
    const pool = FILLS;
    if (type === 'constant') return { fill: pool[Math.floor(rng() * pool.length)] };
    if (type === 'increment') return { fill: pool[colIndex % pool.length] };
    return { fill: pool[(rowIndex + colIndex) % pool.length] };
  }

  if (dimension === 'size') {
    if (type === 'constant') return { size: SIZES[Math.floor(rng() * SIZES.length)] };
    if (type === 'increment') return { size: SIZES[colIndex % SIZES.length] };
    return { size: SIZES[(rowIndex + colIndex) % SIZES.length] };
  }

  if (dimension === 'rotation') {
    if (type === 'constant') return { rotation: 0 };
    if (type === 'increment') return { rotation: (colIndex * 45) % 360 };
    return { rotation: ((rowIndex + colIndex) * 45) % 360 };
  }

  return {};
}

function generateMatrixItem(
  id: string,
  difficulty: number,
  seed: number
): MatrixItem {
  const rng = seededRandom(seed);
  const dimensions: MatrixRule['dimension'][] = ['shape', 'fill', 'size', 'rotation'];
  const ruleTypes: RuleType[] = ['constant', 'increment', 'distribution'];

  // Select rules based on difficulty (1-4 simultaneous rules)
  const shuffledDims = shuffle(dimensions, rng);
  const rules: MatrixRule[] = [];
  for (let i = 0; i < Math.min(difficulty, 4); i++) {
    rules.push({
      dimension: shuffledDims[i],
      type: ruleTypes[Math.floor(rng() * (difficulty > 1 ? 3 : 2))],
    });
  }

  // For dimensions without rules, use constant
  const ruledDims = new Set(rules.map((r) => r.dimension));
  for (const dim of dimensions) {
    if (!ruledDims.has(dim)) {
      rules.push({ dimension: dim, type: 'constant' });
    }
  }

  // Precompute constant values for constant rules
  const constantValues: Record<string, Partial<MatrixCell>> = {};
  for (const rule of rules) {
    if (rule.type === 'constant') {
      constantValues[rule.dimension] = applyRule(rule, 0, 0, rng);
    }
  }

  // Generate 3x3 grid
  const grid: (MatrixCell | null)[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      if (row === 2 && col === 2) {
        grid.push(null); // missing cell
        continue;
      }
      let cell: Partial<MatrixCell> = {};
      for (const rule of rules) {
        if (rule.type === 'constant') {
          Object.assign(cell, constantValues[rule.dimension]);
        } else {
          Object.assign(cell, applyRule(rule, row, col, rng));
        }
      }
      grid.push(cell as MatrixCell);
    }
  }

  // Generate correct answer (row=2, col=2)
  let correctCell: Partial<MatrixCell> = {};
  for (const rule of rules) {
    if (rule.type === 'constant') {
      Object.assign(correctCell, constantValues[rule.dimension]);
    } else {
      Object.assign(correctCell, applyRule(rule, 2, 2, rng));
    }
  }
  const correct = correctCell as MatrixCell;

  // Generate distractors (partial rule violations)
  const distractors: MatrixCell[] = [];
  for (let d = 0; d < 5; d++) {
    const distractor = { ...correct };
    // Violate 1 or 2 dimensions
    const dimToViolate = shuffledDims[d % shuffledDims.length];
    if (dimToViolate === 'shape') {
      distractor.shape = SHAPES[(SHAPES.indexOf(correct.shape) + d + 1) % SHAPES.length];
    } else if (dimToViolate === 'fill') {
      distractor.fill = FILLS[(FILLS.indexOf(correct.fill) + d + 1) % FILLS.length];
    } else if (dimToViolate === 'size') {
      distractor.size = SIZES[(SIZES.indexOf(correct.size) + d + 1) % SIZES.length];
    } else {
      distractor.rotation = ROTATIONS[(d + 1) % ROTATIONS.length];
    }
    distractors.push(distractor);
  }

  // Build options (1 correct + 5 distractors)
  const correctIndex = Math.floor(rng() * 6);
  const options: MatrixCell[] = [];
  let dIdx = 0;
  for (let i = 0; i < 6; i++) {
    if (i === correctIndex) {
      options.push(correct);
    } else {
      options.push(distractors[dIdx++]);
    }
  }

  return {
    id,
    grid,
    options,
    correctIndex,
    difficulty,
    rules: rules.filter((r) => r.type !== 'constant').map((r) => `${r.dimension}: ${r.type}`),
  };
}

export function generateMatrixItems(): MatrixItem[] {
  const items: MatrixItem[] = [];
  // 6 easy (1 rule), 8 medium (2 rules), 6 hard (3 rules), 4 very hard (4 rules)
  const difficulties = [
    ...Array(6).fill(1),
    ...Array(8).fill(2),
    ...Array(6).fill(3),
    ...Array(4).fill(4),
  ];
  for (let i = 0; i < 24; i++) {
    items.push(generateMatrixItem(`matrix_${i + 1}`, difficulties[i], 42 + i * 137));
  }
  return items;
}

// ============================================================================
// Figure Series Items (Number and Letter Series)
// ============================================================================

export function generateSeriesItems(): SeriesItem[] {
  const items: SeriesItem[] = [
    // Easy: simple arithmetic
    { id: 'series_1', sequence: [2, 4, 6, 8], options: [9, 10, 11, 12], correctIndex: 1, difficulty: 1, ruleDescription: '+2' },
    { id: 'series_2', sequence: [3, 6, 9, 12], options: [13, 14, 15, 16], correctIndex: 2, difficulty: 1, ruleDescription: '+3' },
    { id: 'series_3', sequence: [5, 10, 15, 20], options: [22, 25, 30, 24], correctIndex: 1, difficulty: 1, ruleDescription: '+5' },
    // Medium: multiplication / power
    { id: 'series_4', sequence: [2, 4, 8, 16], options: [24, 32, 20, 28], correctIndex: 1, difficulty: 2, ruleDescription: '×2' },
    { id: 'series_5', sequence: [1, 3, 9, 27], options: [54, 81, 36, 45], correctIndex: 1, difficulty: 2, ruleDescription: '×3' },
    { id: 'series_6', sequence: [1, 4, 9, 16], options: [20, 24, 25, 32], correctIndex: 2, difficulty: 2, ruleDescription: 'n²' },
    { id: 'series_7', sequence: [1, 1, 2, 3, 5], options: [7, 8, 9, 6], correctIndex: 1, difficulty: 2, ruleDescription: 'fibonacci' },
    // Hard: alternating / compound
    { id: 'series_8', sequence: [1, 2, 4, 7, 11], options: [14, 15, 16, 17], correctIndex: 2, difficulty: 3, ruleDescription: '+1,+2,+3,+4,+5' },
    { id: 'series_9', sequence: [2, 6, 12, 20, 30], options: [40, 42, 36, 38], correctIndex: 1, difficulty: 3, ruleDescription: 'n(n+1)' },
    { id: 'series_10', sequence: [3, 5, 9, 15, 23], options: [31, 33, 35, 29], correctIndex: 1, difficulty: 3, ruleDescription: '+2,+4,+6,+8,+10' },
    // Very hard: complex patterns
    { id: 'series_11', sequence: [1, 4, 27, 256], options: [625, 1024, 3125, 729], correctIndex: 2, difficulty: 4, ruleDescription: 'n^n' },
    { id: 'series_12', sequence: [0, 1, 1, 2, 3, 5, 8], options: [11, 12, 13, 14], correctIndex: 2, difficulty: 4, ruleDescription: 'fibonacci' },
  ];
  return items;
}

// ============================================================================
// Vocabulary Items
// ============================================================================

export function generateVocabularyItems(): VocabularyItem[] {
  return [
    { id: 'vocab_1', word: 'Ephemeral', options: ['Permanent', 'Short-lived', 'Invisible', 'Ancient'], correctIndex: 1, difficulty: 1 },
    { id: 'vocab_2', word: 'Pragmatic', options: ['Theoretical', 'Practical', 'Dogmatic', 'Artistic'], correctIndex: 1, difficulty: 1 },
    { id: 'vocab_3', word: 'Ubiquitous', options: ['Rare', 'Beautiful', 'Found everywhere', 'Dangerous'], correctIndex: 2, difficulty: 1 },
    { id: 'vocab_4', word: 'Ameliorate', options: ['Destroy', 'Make worse', 'Make better', 'Ignore'], correctIndex: 2, difficulty: 1 },
    { id: 'vocab_5', word: 'Sanguine', options: ['Pessimistic', 'Optimistic', 'Bloodthirsty', 'Calm'], correctIndex: 1, difficulty: 2 },
    { id: 'vocab_6', word: 'Recalcitrant', options: ['Cooperative', 'Stubbornly resistant', 'Thoughtful', 'Accurate'], correctIndex: 1, difficulty: 2 },
    { id: 'vocab_7', word: 'Perspicacious', options: ['Sweating heavily', 'Having keen insight', 'Being persistent', 'Showing prejudice'], correctIndex: 1, difficulty: 2 },
    { id: 'vocab_8', word: 'Enervate', options: ['Energize', 'Weaken', 'Anger', 'Enlighten'], correctIndex: 1, difficulty: 2 },
    { id: 'vocab_9', word: 'Loquacious', options: ['Quiet', 'Talkative', 'Logical', 'Beautiful'], correctIndex: 1, difficulty: 2 },
    { id: 'vocab_10', word: 'Abstruse', options: ['Simple', 'Absent', 'Difficult to understand', 'Rude'], correctIndex: 2, difficulty: 3 },
    { id: 'vocab_11', word: 'Pusillanimous', options: ['Aggressive', 'Lacking courage', 'Full of pus', 'Generous'], correctIndex: 1, difficulty: 3 },
    { id: 'vocab_12', word: 'Sesquipedalian', options: ['Relating to long words', 'Having six sides', 'Walking slowly', 'Being 150 years old'], correctIndex: 0, difficulty: 3 },
    { id: 'vocab_13', word: 'Antediluvian', options: ['Against flooding', 'Extremely old', 'Loving water', 'Opposing dilution'], correctIndex: 1, difficulty: 3 },
    { id: 'vocab_14', word: 'Defenestrate', options: ['Remove fences', 'Throw out a window', 'Protect from harm', 'Remove defenses'], correctIndex: 1, difficulty: 3 },
    { id: 'vocab_15', word: 'Casuistry', options: ['Studying casualties', 'Specious reasoning', 'Casual behavior', 'Insurance work'], correctIndex: 1, difficulty: 4 },
    { id: 'vocab_16', word: 'Palimpsest', options: ['A faded manuscript reused', 'An ancient disease', 'A climbing plant', 'A type of fossil'], correctIndex: 0, difficulty: 4 },
    { id: 'vocab_17', word: 'Syzygy', options: ['A zigzag pattern', 'Alignment of celestial bodies', 'A type of enzyme', 'A musical term'], correctIndex: 1, difficulty: 4 },
    { id: 'vocab_18', word: 'Tmesis', options: ['A skin condition', 'Insertion of a word into another', 'A type of cell division', 'An ancient city'], correctIndex: 1, difficulty: 4 },
    { id: 'vocab_19', word: 'Eigengrau', options: ['A German surname', 'The dark gray seen with eyes closed', 'A type of crystal', 'A philosophical concept'], correctIndex: 1, difficulty: 4 },
    { id: 'vocab_20', word: 'Velleity', options: ['Speed of sound', 'A weak wish without action', 'Soft fabric texture', 'Valley formation'], correctIndex: 1, difficulty: 4 },
  ];
}

// ============================================================================
// Verbal Analogy Items
// ============================================================================

export function generateAnalogyItems(): AnalogyItem[] {
  return [
    // Analogies
    { id: 'ana_1', stem: 'Hot is to Cold as Light is to:', options: ['Bright', 'Dark', 'Lamp', 'Sun'], correctIndex: 1, difficulty: 1, type: 'analogy' },
    { id: 'ana_2', stem: 'Knife is to Cut as Pen is to:', options: ['Ink', 'Paper', 'Write', 'Cap'], correctIndex: 2, difficulty: 1, type: 'analogy' },
    { id: 'ana_3', stem: 'Bird is to Nest as Human is to:', options: ['Family', 'House', 'City', 'Bed'], correctIndex: 1, difficulty: 1, type: 'analogy' },
    { id: 'ana_4', stem: 'Conductor is to Orchestra as Captain is to:', options: ['Ship', 'Team', 'War', 'Sea'], correctIndex: 1, difficulty: 2, type: 'analogy' },
    { id: 'ana_5', stem: 'Symptom is to Disease as Clue is to:', options: ['Detective', 'Crime', 'Mystery', 'Evidence'], correctIndex: 2, difficulty: 2, type: 'analogy' },
    { id: 'ana_6', stem: 'Preamble is to Document as Overture is to:', options: ['Music', 'Opera', 'Composer', 'Stage'], correctIndex: 1, difficulty: 3, type: 'analogy' },
    // Similarities
    { id: 'ana_7', stem: 'How are a PAINTING and a SYMPHONY alike?', options: ['Both are expensive', 'Both are works of art', 'Both use instruments', 'Both hang on walls'], correctIndex: 1, difficulty: 1, type: 'similarity' },
    { id: 'ana_8', stem: 'How are ANGER and JOY alike?', options: ['Both are positive', 'Both are emotions', 'Both are brief', 'Both cause tears'], correctIndex: 1, difficulty: 1, type: 'similarity' },
    { id: 'ana_9', stem: 'How are a SEED and an EGG alike?', options: ['Both are small', 'Both contain a developing organism', 'Both are edible', 'Both grow on trees'], correctIndex: 1, difficulty: 2, type: 'similarity' },
    { id: 'ana_10', stem: 'How are DEMOCRACY and MONARCHY alike?', options: ['Both have elections', 'Both are forms of government', 'Both are fair', 'Both have presidents'], correctIndex: 1, difficulty: 2, type: 'similarity' },
    { id: 'ana_11', stem: 'How are JUSTICE and MERCY alike?', options: ['Both punish wrongdoers', 'Both are virtues related to moral judgment', 'Both require courts', 'Both are forms of revenge'], correctIndex: 1, difficulty: 3, type: 'similarity' },
    // Syllogisms
    { id: 'ana_12', stem: 'All roses are flowers. All flowers need water. Therefore:', options: ['All water needs roses', 'All roses need water', 'Some flowers are roses', 'Water is a flower'], correctIndex: 1, difficulty: 2, type: 'syllogism' },
    { id: 'ana_13', stem: 'No fish are mammals. All whales are mammals. Therefore:', options: ['Some fish are whales', 'No whales are fish', 'All mammals are whales', 'Some mammals are fish'], correctIndex: 1, difficulty: 2, type: 'syllogism' },
    { id: 'ana_14', stem: 'Some athletes are students. All students take exams. Therefore:', options: ['All athletes take exams', 'Some athletes take exams', 'No athletes take exams', 'All exam-takers are athletes'], correctIndex: 1, difficulty: 3, type: 'syllogism' },
    { id: 'ana_15', stem: 'If all A are B, and some B are C, then:', options: ['All A are C', 'Some A might be C', 'No A are C', 'All C are A'], correctIndex: 1, difficulty: 4, type: 'syllogism' },
    { id: 'ana_16', stem: 'If no X are Y, and all Y are Z, which MUST be true?', options: ['No X are Z', 'All Z are X', 'Some Z are not X', 'No Z are X'], correctIndex: 2, difficulty: 4, type: 'syllogism' },
  ];
}

// ============================================================================
// Mental Rotation Items (3D block shapes)
// ============================================================================

interface Block { x: number; y: number; z: number }
interface RotationConfig { rx: number; ry: number; rz: number }

function generateBaseShape(seed: number): Block[] {
  const rng = seededRandom(seed);
  const blocks: Block[] = [{ x: 0, y: 0, z: 0 }];

  // Build a connected shape with 4-6 blocks
  const targetSize = 4 + Math.floor(rng() * 3);
  while (blocks.length < targetSize) {
    const base = blocks[Math.floor(rng() * blocks.length)];
    const dirs = [
      { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
      { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
    ];
    const dir = dirs[Math.floor(rng() * dirs.length)];
    const newBlock = { x: base.x + dir.x, y: base.y + dir.y, z: base.z + dir.z };
    if (!blocks.some((b) => b.x === newBlock.x && b.y === newBlock.y && b.z === newBlock.z)) {
      blocks.push(newBlock);
    }
  }
  return blocks;
}

function rotateBlocks(blocks: Block[], rotation: RotationConfig): Block[] {
  return blocks.map((b) => {
    let { x, y, z } = b;
    // Rotate around X
    if (rotation.rx) {
      const rad = (rotation.rx * Math.PI) / 180;
      const ny = Math.round(y * Math.cos(rad) - z * Math.sin(rad));
      const nz = Math.round(y * Math.sin(rad) + z * Math.cos(rad));
      y = ny; z = nz;
    }
    // Rotate around Y
    if (rotation.ry) {
      const rad = (rotation.ry * Math.PI) / 180;
      const nx = Math.round(x * Math.cos(rad) + z * Math.sin(rad));
      const nz = Math.round(-x * Math.sin(rad) + z * Math.cos(rad));
      x = nx; z = nz;
    }
    // Rotate around Z
    if (rotation.rz) {
      const rad = (rotation.rz * Math.PI) / 180;
      const nx = Math.round(x * Math.cos(rad) - y * Math.sin(rad));
      const ny = Math.round(x * Math.sin(rad) + y * Math.cos(rad));
      x = nx; y = ny;
    }
    return { x, y, z };
  });
}

function mirrorBlocks(blocks: Block[]): Block[] {
  return blocks.map((b) => ({ x: -b.x, y: b.y, z: b.z }));
}

export interface MentalRotationItem {
  id: string;
  targetBlocks: Block[];
  targetRotation: RotationConfig;
  options: { blocks: Block[]; rotation: RotationConfig; isMirror: boolean }[];
  correctIndex: number;
  difficulty: number;
}

export function generateMentalRotationItems(): MentalRotationItem[] {
  const items: MentalRotationItem[] = [];
  const rotationAngles = [90, 180, 270];

  for (let i = 0; i < 20; i++) {
    const rng = seededRandom(100 + i * 71);
    const difficulty = i < 5 ? 1 : i < 10 ? 2 : i < 16 ? 3 : 4;
    const baseBlocks = generateBaseShape(200 + i * 53);
    const targetRotation: RotationConfig = { rx: 0, ry: 0, rz: 0 };

    // Correct option: same shape rotated
    const correctRotation: RotationConfig = {
      rx: rotationAngles[Math.floor(rng() * 3)] * (difficulty > 1 ? 1 : 0),
      ry: rotationAngles[Math.floor(rng() * 3)],
      rz: rotationAngles[Math.floor(rng() * 3)] * (difficulty > 2 ? 1 : 0),
    };

    // Generate 3 distractors (mirrors or different shapes with similar rotations)
    const correctBlocks = rotateBlocks(baseBlocks, correctRotation);
    const distractorOptions: { blocks: Block[]; rotation: RotationConfig; isMirror: boolean }[] = [];

    // Mirror distractor
    distractorOptions.push({
      blocks: rotateBlocks(mirrorBlocks(baseBlocks), correctRotation),
      rotation: correctRotation,
      isMirror: true,
    });

    // Different rotation distractors
    for (let d = 0; d < 2; d++) {
      const wrongBlocks = generateBaseShape(300 + i * 47 + d * 31);
      distractorOptions.push({
        blocks: rotateBlocks(wrongBlocks, correctRotation),
        rotation: correctRotation,
        isMirror: false,
      });
    }

    const correctIndex = Math.floor(rng() * 4);
    const options: typeof distractorOptions = [];
    let dIdx = 0;
    for (let o = 0; o < 4; o++) {
      if (o === correctIndex) {
        options.push({ blocks: correctBlocks, rotation: correctRotation, isMirror: false });
      } else {
        options.push(distractorOptions[dIdx++]);
      }
    }

    items.push({
      id: `rotation_${i + 1}`,
      targetBlocks: baseBlocks,
      targetRotation,
      options,
      correctIndex,
      difficulty,
    });
  }
  return items;
}

// ============================================================================
// Digit-Symbol Matching (symbol-digit pairs)
// ============================================================================

export interface SymbolDigitPair {
  symbol: string;
  digit: number;
}

const SYMBOL_CHARS = ['◆', '▲', '●', '■', '★', '♦', '▼', '◀', '►'];

export function generateSymbolDigitKey(): SymbolDigitPair[] {
  // Create a unique mapping of 9 symbols to digits 1-9
  return SYMBOL_CHARS.map((symbol, i) => ({
    symbol,
    digit: i + 1,
  }));
}

export function generateDSSTTrials(
  key: SymbolDigitPair[],
  count: number
): { symbol: string; correctDigit: number }[] {
  const rng = seededRandom(999);
  const trials: { symbol: string; correctDigit: number }[] = [];
  for (let i = 0; i < count; i++) {
    const pair = key[Math.floor(rng() * key.length)];
    trials.push({ symbol: pair.symbol, correctDigit: pair.digit });
  }
  return trials;
}
