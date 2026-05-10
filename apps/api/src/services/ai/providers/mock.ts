import type {
  Difficulty,
  ProblemRubric,
  ScoreCodeResult,
  TestCase,
  ProblemExample,
} from '@codesense/shared';
import type {
  AdjudicateInput,
  AdjudicateResult,
  AIService,
  GenerateSeed,
  GeneratedProblemBody,
  ScoreCodeInput,
  TranslateStarterInput,
} from '../types.js';
import { computeQualityScore, correctnessFromResults, keywordMatchInsights } from '../scoring.js';

const TEMPLATES: Record<Difficulty, GeneratedProblemBody[]> = {
  easy: [
    {
      title: 'Sum a list of numbers',
      description: 'Return the sum of an array of numbers. The empty array sums to 0.',
      examples: [
        { input: '[1, 2, 3]', output: '6' },
        { input: '[]', output: '0' },
        { input: '[-1, 1]', output: '0' },
      ],
      starterCode:
        'export function sumArray(nums: number[]): number {\n  // your code here\n  return 0;\n}\n',
      language: 'typescript',
      functionName: 'sumArray',
      testCases: [
        { id: 't1', input: [[1, 2, 3]], expected: 6, hidden: false, description: 'basic' },
        { id: 't2', input: [[]], expected: 0, hidden: false, description: 'empty' },
        { id: 't3', input: [[-1, 1]], expected: 0, hidden: false },
        { id: 't4', input: [[5]], expected: 5, hidden: true },
        { id: 't5', input: [[1.5, 2.5]], expected: 4, hidden: true },
        {
          id: 't6',
          input: [Array.from({ length: 1000 }, (_, i) => i + 1)],
          expected: 500500,
          hidden: true,
        },
      ],
      rubric: defaultRubric([
        { id: 'reduce-or-loop', description: 'Uses reduce or a single linear pass', weight: 25 },
        { id: 'empty-handled', description: 'Handles the empty array correctly', weight: 25 },
        {
          id: 'no-mutation',
          description: 'Avoids mutating the input array',
          weight: 25,
        },
      ]),
    },
    {
      title: 'Reverse a string',
      description:
        'Return the reverse of the input string. Be careful with surrogate pairs and combining characters: aim for code-point correct reversal.',
      examples: [
        { input: '"hello"', output: '"olleh"' },
        { input: '""', output: '""' },
      ],
      starterCode:
        'export function reverseString(s: string): string {\n  // your code here\n  return s;\n}\n',
      language: 'typescript',
      functionName: 'reverseString',
      testCases: [
        { id: 't1', input: ['hello'], expected: 'olleh', hidden: false },
        { id: 't2', input: [''], expected: '', hidden: false },
        { id: 't3', input: ['a'], expected: 'a', hidden: true },
        { id: 't4', input: ['ab cd'], expected: 'dc ba', hidden: true },
        { id: 't5', input: ['12345'], expected: '54321', hidden: true },
      ],
      rubric: defaultRubric([
        {
          id: 'spread-or-iter',
          description: 'Uses Array.from / spread for code-point safety',
          weight: 35,
        },
        { id: 'empty-handled', description: 'Handles the empty string correctly', weight: 25 },
        { id: 'no-side-effects', description: 'Pure function, no globals touched', weight: 20 },
      ]),
    },
  ],
  medium: [
    {
      title: 'Group anagrams',
      description:
        'Given an array of strings, group the strings that are anagrams of each other. Return an array of groups; order within and between groups does not matter.',
      examples: [
        {
          input: '["eat", "tea", "tan", "ate", "nat", "bat"]',
          output: '[["eat","tea","ate"], ["tan","nat"], ["bat"]]',
        },
        { input: '[]', output: '[]' },
      ],
      starterCode:
        'export function groupAnagrams(words: string[]): string[][] {\n  // your code here\n  return [];\n}\n',
      language: 'typescript',
      functionName: 'groupAnagrams',
      testCases: [
        {
          id: 't1',
          input: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']],
          expected: [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']],
          hidden: false,
          description: 'basic',
        },
        { id: 't2', input: [[]], expected: [], hidden: false },
        {
          id: 't3',
          input: [['a']],
          expected: [['a']],
          hidden: true,
        },
        {
          id: 't4',
          input: [['abc', 'cba', 'bca']],
          expected: [['abc', 'cba', 'bca']],
          hidden: true,
        },
      ],
      rubric: defaultRubric([
        {
          id: 'sorted-key',
          description: 'Uses a normalized key (sorted chars or char counts) per word',
          weight: 30,
        },
        { id: 'map-grouping', description: 'Groups via Map for O(1) lookup per word', weight: 25 },
        {
          id: 'linear-time',
          description: 'Achieves O(n * k log k) or better, where k is word length',
          weight: 20,
        },
        {
          id: 'order-tolerance',
          description: 'Handles unstable input order correctly',
          weight: 15,
        },
      ]),
    },
  ],
  hard: [
    {
      title: 'Longest substring without repeating characters',
      description:
        'Return the length of the longest contiguous substring with all distinct characters.',
      examples: [
        { input: '"abcabcbb"', output: '3 (abc)' },
        { input: '"bbbbb"', output: '1 (b)' },
        { input: '""', output: '0' },
      ],
      starterCode:
        'export function lengthOfLongestSubstring(s: string): number {\n  // your code here\n  return 0;\n}\n',
      language: 'typescript',
      functionName: 'lengthOfLongestSubstring',
      testCases: [
        { id: 't1', input: ['abcabcbb'], expected: 3, hidden: false },
        { id: 't2', input: ['bbbbb'], expected: 1, hidden: false },
        { id: 't3', input: [''], expected: 0, hidden: false },
        { id: 't4', input: ['pwwkew'], expected: 3, hidden: true },
        { id: 't5', input: ['dvdf'], expected: 3, hidden: true },
        { id: 't6', input: ['abcdef'], expected: 6, hidden: true },
      ],
      rubric: defaultRubric([
        {
          id: 'sliding-window',
          description: 'Uses a sliding window with two pointers',
          weight: 30,
        },
        { id: 'on-time', description: 'Achieves O(n) time, not O(n^2)', weight: 25 },
        { id: 'last-seen-map', description: 'Tracks last-seen position per character', weight: 20 },
        { id: 'edge-empty', description: 'Handles the empty string', weight: 15 },
      ]),
    },
  ],
};

export class MockProvider implements AIService {
  async generateProblem(seed: GenerateSeed): Promise<GeneratedProblemBody> {
    const bank = TEMPLATES[seed.difficulty] ?? TEMPLATES.easy;
    const idx = seed.theme
      ? simpleHash(seed.theme) % bank.length
      : Math.floor(Math.random() * bank.length);
    const template = bank[idx] ?? bank[0]!;
    const lang = seed.language ?? 'typescript';
    const starterCode = adaptStarterForLang(template, lang);
    return {
      title: template.title,
      description: template.description,
      examples: cloneExamples(template.examples),
      starterCode,
      language: lang,
      functionName: template.functionName,
      testCases: cloneTestCases(template.testCases),
      rubric: cloneRubric(template.rubric),
    };
  }

  async scoreCode(input: ScoreCodeInput): Promise<ScoreCodeResult> {
    const { serverResults, code, rubric } = input;
    const total = serverResults.results.length;
    const correctness = correctnessFromResults(serverResults.passed, total);

    const complexity = scoreComplexity(code);
    const readability = scoreReadability(code);
    const idiomatic = scoreIdiomatic(code);
    const edgeCases = scoreEdgeCases(code, serverResults);

    const breakdown = {
      correctness,
      complexity,
      readability,
      edgeCases,
      idiomatic,
    };

    const rubricMatches = keywordMatchInsights(rubric.insights, code);
    const qualityScore = computeQualityScore({
      breakdown,
      dimensions: rubric.dimensions,
      rubricMatches,
    });

    const suggestions: string[] = [];
    if (correctness < 100) suggestions.push('Some test cases fail — re-check edge handling.');
    if (complexity < 70)
      suggestions.push(
        'Consider tightening complexity (e.g., avoid nested loops over the whole input).',
      );
    if (readability < 70) suggestions.push('Use clearer names and break long expressions.');
    if (idiomatic < 70)
      suggestions.push(
        'Lean on idiomatic TS: prefer Map/Set, avoid hand-rolling what stdlib gives you.',
      );
    const missed = rubricMatches.filter((m) => !m.matched);
    if (missed.length > 0 && missed[0]) suggestions.push(`Consider: ${missed[0].description}.`);

    const feedback = buildFeedback(qualityScore, breakdown, serverResults);

    return {
      qualityScore,
      qualityBreakdown: breakdown,
      rubricMatches,
      feedback,
      suggestions,
    };
  }

  async translateStarter(input: TranslateStarterInput): Promise<{ code: string }> {
    return { code: simpleTranslateStarter(input) };
  }

  async adjudicateBattle(input: AdjudicateInput): Promise<AdjudicateResult> {
    if (input.hostScore > input.opponentScore) {
      return {
        winner: 'host',
        reason: `Host scored ${input.hostScore} vs opponent ${input.opponentScore}.`,
      };
    }
    if (input.opponentScore > input.hostScore) {
      return {
        winner: 'opponent',
        reason: `Opponent scored ${input.opponentScore} vs host ${input.hostScore}.`,
      };
    }
    return { winner: 'draw', reason: `Tied at ${input.hostScore}.` };
  }
}

function simpleTranslateStarter(input: TranslateStarterInput): string {
  const fn = input.functionName;
  const t = input.targetLanguage;
  if (t === 'typescript')
    return `export function ${fn}(...args: unknown[]): unknown {\n  // your code here\n  return null;\n}\n`;
  if (t === 'javascript')
    return `function ${fn}(...args) {\n  // your code here\n  return null;\n}\nmodule.exports.${fn} = ${fn};\n`;
  if (t === 'python') return `def ${fn}(*args):\n    # your code here\n    return None\n`;
  if (t === 'java')
    return `public class Solution {\n  public static Object ${fn}(Object[] args) {\n    // your code here\n    return null;\n  }\n}\n`;
  return input.sourceCode;
}

function adaptStarterForLang(
  template: GeneratedProblemBody,
  lang: 'typescript' | 'javascript' | 'python' | 'java',
): string {
  const fn = template.functionName;
  if (lang === 'typescript') return template.starterCode;
  if (lang === 'javascript') {
    if (fn === 'sumArray')
      return `function sumArray(nums) {\n  // your code here\n  return 0;\n}\nmodule.exports.sumArray = sumArray;\n`;
    if (fn === 'reverseString')
      return `function reverseString(s) {\n  // your code here\n  return s;\n}\nmodule.exports.reverseString = reverseString;\n`;
    if (fn === 'groupAnagrams')
      return `function groupAnagrams(words) {\n  // your code here\n  return [];\n}\nmodule.exports.groupAnagrams = groupAnagrams;\n`;
    if (fn === 'lengthOfLongestSubstring')
      return `function lengthOfLongestSubstring(s) {\n  // your code here\n  return 0;\n}\nmodule.exports.lengthOfLongestSubstring = lengthOfLongestSubstring;\n`;
  }
  if (lang === 'python') {
    if (fn === 'sumArray') return `def sumArray(nums):\n    # your code here\n    return 0\n`;
    if (fn === 'reverseString')
      return `def reverseString(s):\n    # your code here\n    return s\n`;
    if (fn === 'groupAnagrams')
      return `def groupAnagrams(words):\n    # your code here\n    return []\n`;
    if (fn === 'lengthOfLongestSubstring')
      return `def lengthOfLongestSubstring(s):\n    # your code here\n    return 0\n`;
  }
  if (lang === 'java') {
    if (fn === 'sumArray')
      return `public class Solution {\n  public static int sumArray(int[] nums) {\n    // your code here\n    return 0;\n  }\n}\n`;
    if (fn === 'reverseString')
      return `public class Solution {\n  public static String reverseString(String s) {\n    // your code here\n    return s;\n  }\n}\n`;
    if (fn === 'groupAnagrams')
      return `import java.util.*;\npublic class Solution {\n  public static String[][] groupAnagrams(String[] words) {\n    // your code here\n    return new String[0][];\n  }\n}\n`;
    if (fn === 'lengthOfLongestSubstring')
      return `public class Solution {\n  public static int lengthOfLongestSubstring(String s) {\n    // your code here\n    return 0;\n  }\n}\n`;
  }
  return template.starterCode;
}

function defaultRubric(
  insights: Array<{ id: string; description: string; weight: number }>,
): ProblemRubric {
  return {
    dimensions: {
      correctness: 50,
      complexity: 15,
      readability: 10,
      edgeCases: 15,
      idiomatic: 10,
    },
    insights,
  };
}

function cloneExamples(examples: ProblemExample[]): ProblemExample[] {
  return examples.map((e) => ({ ...e }));
}

function cloneTestCases(cases: TestCase[]): TestCase[] {
  return cases.map((c) => ({
    ...c,
    input: deepClone(c.input) as unknown[],
    expected: deepClone(c.expected),
  }));
}

function cloneRubric(r: ProblemRubric): ProblemRubric {
  return {
    dimensions: { ...r.dimensions },
    insights: r.insights.map((i) => ({ ...i })),
    expectedComplexity: r.expectedComplexity ? { ...r.expectedComplexity } : undefined,
  };
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function simpleHash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function scoreComplexity(code: string): number {
  let score = 100;
  const nestedLoops = /for\s*\(.*\)[^{]*\{[^}]*for\s*\(/.test(code);
  if (nestedLoops) score -= 30;
  const indexOfInLoop = /for\s*\([^)]+\)[^{]*\{[^}]*\.indexOf\(/.test(code);
  if (indexOfInLoop) score -= 20;
  return Math.max(0, score);
}

function scoreReadability(code: string): number {
  const lines = code.split('\n').filter((l) => l.trim());
  if (lines.length === 0) return 30;
  let score = 100;
  const longLines = lines.filter((l) => l.length > 120).length;
  if (longLines > 0) score -= Math.min(30, longLines * 5);
  const oneLetterVars = code.match(/\b(let|const|var)\s+[a-z]\b/g) ?? [];
  if (oneLetterVars.length > 3) score -= 10;
  return Math.max(0, score);
}

function scoreIdiomatic(code: string): number {
  let score = 92;
  if (/\bMap\b|\bSet\b|new\s+Map|new\s+Set/.test(code)) score += 4;
  if (/\.reduce\(|\.map\(|\.filter\(|\.flatMap\(|\.some\(|\.every\(|for\s*\(\s*const/.test(code))
    score += 4;
  if (/\bany\b\s*[,)>]|: any\b/.test(code)) score -= 25;
  if (/\bvar\s+/.test(code)) score -= 15;
  if (/console\.log/.test(code)) score -= 5;
  return Math.max(0, Math.min(100, score));
}

function scoreEdgeCases(
  code: string,
  serverResults: { results: { hidden: boolean; passed: boolean }[] },
): number {
  const hidden = serverResults.results.filter((r) => r.hidden);
  if (hidden.length === 0)
    return /length\s*===?\s*0|\?\?|\?\.|null|undefined/i.test(code) ? 80 : 60;
  const passedHidden = hidden.filter((r) => r.passed).length;
  return Math.round((passedHidden / hidden.length) * 100);
}

function buildFeedback(
  score: number,
  breakdown: {
    correctness: number;
    complexity: number;
    readability: number;
    edgeCases: number;
    idiomatic: number;
  },
  results: { passed: number; failed: number; timedOut: boolean },
): string {
  const parts: string[] = [];
  if (results.passed > 0 && results.failed === 0) {
    parts.push(`All ${results.passed} test cases pass.`);
  } else if (results.failed > 0) {
    parts.push(`${results.passed} passed / ${results.failed} failed.`);
  } else {
    parts.push(`No tests ran.`);
  }
  if (results.timedOut)
    parts.push('At least one case hit the time limit — likely O(n^2)+ behaviour.');
  parts.push(
    `Quality breakdown: correctness ${breakdown.correctness}, complexity ${breakdown.complexity}, ` +
      `readability ${breakdown.readability}, edge cases ${breakdown.edgeCases}, idiomatic ${breakdown.idiomatic}.`,
  );
  if (score >= 85) parts.push('Strong submission.');
  else if (score >= 60) parts.push('Solid baseline; room to tighten.');
  else parts.push('Rework recommended before resubmitting.');
  return parts.join(' ');
}
