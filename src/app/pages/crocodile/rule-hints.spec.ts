import { describe, expect, it } from 'vite-plus/test';
import { comparisonStages } from './comparison';
import { lessonSkill, ruleHint } from './rule-hints';

describe('Kiki’s rule hints', () => {
  it('reminds the child of the first step, then offers another way to compare', () => {
    expect(ruleHint('numbers20', false, 1)).toBe('ruleBigger');
    expect(ruleHint('numbers20', false, 2)).toBe('ruleCountUp');
    expect(ruleHint('numbers100', false, 2)).toBe('ruleTens');
    expect(ruleHint('sums', true, 1)).toBe('ruleWorkOut');
    expect(ruleHint('twoSides', true, 2)).toBe('ruleBigger');
    expect(ruleHint('times', true, 1)).toBe('ruleTimes');
  });
  it('fits the rule to the new levels: counting up for small numbers, times for every table', () => {
    expect(ruleHint('numbers10', false, 2)).toBe('ruleCountUp');
    expect(ruleHint('numbers1000', false, 2)).toBe('ruleTens');
    expect(ruleHint('easyTimes', true, 1)).toBe('ruleTimes');
    expect(ruleHint('times100', true, 1)).toBe('ruleTimes');
    expect(ruleHint('twoSides100', true, 1)).toBe('ruleWorkOut');
  });
  it('gives halving and sharing their own rule first, and times in the mixed level', () => {
    expect(ruleHint('halves', true, 1)).toBe('ruleHalf');
    expect(ruleHint('halves', true, 2)).toBe('ruleBigger');
    expect(ruleHint('share', true, 1)).toBe('ruleShare');
    expect(ruleHint('timesOrShare', true, 1)).toBe('ruleShare');
    expect(ruleHint('timesOrShare', true, 2)).toBe('ruleTimes');
    expect(ruleHint('timesOrShare', true, 3)).toBe('ruleBigger');
  });
  it('treats a plain pair in the mixed level like two-digit numbers', () => {
    expect(ruleHint('mixed', false, 2)).toBe('ruleTens');
  });
  it('never runs out of rules, whatever the number of tries', () => {
    for (const { skill } of comparisonStages)
      for (const maths of [true, false])
        for (let attempts = 0; attempts < 6; attempts++)
          expect(ruleHint(skill, maths, attempts)).toMatch(/^rule/);
  });
  it('reads a school-book snack for the rules that fit it', () => {
    expect(lessonSkill('Half of 82 l 40 l')).toBe('halves');
    expect(lessonSkill('35 ÷ 5 6')).toBe('share');
    expect(lessonSkill('3 × 7 20')).toBe('times');
    expect(lessonSkill('3 × 4 24 ÷ 2')).toBe('timesOrShare');
    expect(lessonSkill('12 kg + 5 kg 17 kg')).toBe('mixed');
  });
});
