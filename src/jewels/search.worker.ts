import { findSeeds, type Query } from './finder';

self.onmessage = (event: MessageEvent<Query>) => {
  self.postMessage(findSeeds(event.data, index => self.postMessage(index)));
};
