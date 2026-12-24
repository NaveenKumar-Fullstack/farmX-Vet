import React from 'react';
import type {FeedTab} from '../../vetcore/feed/store';
import {feed} from '../../vetcore/feed/store';
import {Flock, Ingredients, Setup} from './inputs';
import {Library, SaveSheet} from './library';
import {Quick, Result} from './result';
import {Additives, Enzymes, Specs} from './specs';

const VIEWS: Record<FeedTab, React.FC> = {setup: Setup, flock: Flock, ingredients: Ingredients, specs: Specs, enzymes: Enzymes, additives: Additives, result: Result, quick: Quick, library: Library};
export const FeedView: React.FC = () => {
  const View = VIEWS[feed.use().tab];
  return (
    <>
      <View />
      <SaveSheet />
    </>
  );
};
