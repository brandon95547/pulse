import { describe, expect, it } from 'vitest';
import { detectLanguage } from './language.js';

describe('detectLanguage', () => {
  it.each([
    ['ht', 'Bonjou tout moun'],
    ['ht', 'sak pase zanmi'],
    ['ht', 'Mwen renmen ou anpil'],
    ['ht', 'kijan ou ye'],
    ['en', 'Hey! Love the stream, greetings from Ohio.'],
    ['en', 'how are you'],
    ['es', 'hola como estas'],
    ['es', 'te quiero mucho'],
    ['fr', 'Bonjour, comment ça va ?'],
    ['pt', 'oi tudo bem com você'],
    ['de', 'ich bin hier'],
    ['ru', 'привет всем'],
    ['uk', 'привіт'],
    ['ar', 'مرحبا'],
    ['ja', '今日はいい天気'],
    ['zh', '你好'],
    ['ko', '안녕하세요'],
  ])('%s: %s', (lang, text) => {
    expect(detectLanguage(text)).toBe(lang);
  });

  it.each(['ok', 'lol 😂', 'yo', 'Sam', '123', ''])('does not guess at "%s"', (text) => {
    expect(detectLanguage(text)).toBeNull();
  });
});
