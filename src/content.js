import { UTILITIES_WEEK } from './scenarios/utilities.js';
import { RETAIL_WEEK } from './scenarios/retail.js';
import { AUTOMOTIVE_WEEK } from './scenarios/automotive.js';

export const SCENARIOS = [
  {
    id: 'utilities',
    industry: 'Utilities',
    title: 'Service and maintenance coordination',
    description: 'Coordinate routine maintenance, field crews, and customer updates when an equipment delivery slips.',
    week: UTILITIES_WEEK,
  },
  {
    id: 'retail',
    industry: 'Retail',
    title: 'Store operations and stock availability',
    description: 'Keep stores ready with stock replenishment, staffing, and customer follow-up during a delivery delay.',
    week: RETAIL_WEEK,
  },
  {
    id: 'automotive',
    industry: 'Automotive',
    title: 'Production and supplier coordination',
    description: 'Align production plans, parts deliveries, routine quality checks, and shift handovers.',
    week: AUTOMOTIVE_WEEK,
  },
];
