import type { GuidePlaybook } from '../types';
import { AIRBNB_GUIDES } from './airbnb';
import { AMAZON_GUIDES } from './amazon';
import { ANTHROPIC_GUIDES } from './anthropic';
import { GOOGLE_GUIDES } from './google';
import { META_GUIDES } from './meta';
import { MICROSOFT_GUIDES } from './microsoft';
import { OPENAI_GUIDES } from './openai';

export const ALL_COMPANY_GUIDES: GuidePlaybook[] = [
  ...AIRBNB_GUIDES,
  ...AMAZON_GUIDES,
  ...ANTHROPIC_GUIDES,
  ...GOOGLE_GUIDES,
  ...META_GUIDES,
  ...MICROSOFT_GUIDES,
  ...OPENAI_GUIDES,
];

export {
  AIRBNB_GUIDES,
  AMAZON_GUIDES,
  ANTHROPIC_GUIDES,
  GOOGLE_GUIDES,
  META_GUIDES,
  MICROSOFT_GUIDES,
  OPENAI_GUIDES,
};
