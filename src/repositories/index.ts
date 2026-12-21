import {mockVetRepository} from './mockVetRepository';
import type {VetRepository} from './vetRepository';

export * from './vetRepository';

/** API phase: return the API implementation when DATA_SOURCE is 'api'. Nothing else changes. */
export const vetRepository: VetRepository = mockVetRepository;
