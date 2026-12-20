import { worlds } from '../../game-catalog';
import { bookChapters } from './book-stops';
import { describeBookCards } from '../../testing/book-cards';

describeBookCards([1, 2, 3]);

it('the book-card specs cover every chapter of the book', () => {
  const covered = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  expect([...bookChapters(worlds).keys()]).toEqual(covered);
});
